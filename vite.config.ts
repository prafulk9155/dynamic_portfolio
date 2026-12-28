import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build as viteBuild, defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import profile from './src/data/profile.json';
import { PAGES, type PageMeta } from './src/utils/seo';

const DEFAULT_IMAGE = '/og.jpg';

const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function headTags({ path, title, description, image = DEFAULT_IMAGE, jsonLd }: PageMeta): string {
  const url = new URL(path, profile.website).href;
  const imageUrl = new URL(image, profile.website).href;
  const meta = (kind: 'name' | 'property', key: string, value: string) => `<meta ${kind}="${key}" content="${escape(value)}" />`;
  return [
    `<title>${escape(title)}</title>`,
    meta('name', 'description', description),
    `<link rel="canonical" href="${url}" />`,
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('property', 'og:url', url),
    meta('property', 'og:image', imageUrl),
    meta('property', 'og:image:alt', title),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', imageUrl),
    `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': jsonLd }).replace(/</g, '\\u003c')}</script>`,
  ].join('\n    ');
}

/**
 * Writes one HTML file per page, with its content and its own title, description, share image and structured data.
 * Search engines and link previews can read a page without running JavaScript, and links such as
 * /projects/my-project work on a static host without rewrite rules. Also writes sitemap.xml and 404.html.
 */
function staticPages(): Plugin {
  let outDir = 'dist';
  return {
    name: 'static-pages',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    async closeBundle() {
      const base = readFileSync(join(outDir, 'index.html'), 'utf8');
      for (const marker of ['<!--seo-->', '<!--app-->']) {
        if (!base.includes(marker)) throw new Error(`index.html needs ${marker}`);
      }
      const fill = (head: string, app: string) => base.replace('<!--seo-->', () => head).replace('<!--app-->', () => app);

      // Bundle the app for Node, and render each page with it
      const serverDir = join('node_modules', '.cache', 'static-pages');
      await viteBuild({
        configFile: false,
        logLevel: 'warn',
        plugins: [react()],
        publicDir: false,
        ssr: { noExternal: true },
        build: { ssr: 'src/entry-server.tsx', outDir: serverDir, emptyOutDir: true, rollupOptions: { output: { entryFileNames: 'entry.mjs' } } },
      });
      const { render } = await import(`${pathToFileURL(resolve(serverDir, 'entry.mjs')).href}?t=${Date.now()}`);
      for (const page of PAGES) {
        mkdirSync(join(outDir, page.path), { recursive: true });
        writeFileSync(join(outDir, page.path, 'index.html'), fill(headTags(page), render(page.path)));
      }
      writeFileSync(
        join(outDir, '404.html'),
        fill('<title>Page not found | Praful Kumar</title>\n    <meta name="robots" content="noindex" />', render('/404'))
      );

      const urls = PAGES.map((page) => `  <url><loc>${new URL(page.path, profile.website).href}</loc></url>`);
      writeFileSync(
        join(outDir, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
      );
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), staticPages()],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
