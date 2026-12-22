import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Writes one HTML file per route, so opening, refreshing or sharing a link such as
 * /projects/my-project works on a static host without rewrite rules. Each page gets
 * its own title, description and share image.
 */
function staticRoutes(): Plugin {
  let outDir = 'dist';
  const readJson = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
  const escape = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  return {
    name: 'static-routes',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      const site: string = readJson('src/data/profile.json').website;
      const projects: { slug: string; title: string; shortDescription: string; thumbnail: string }[] =
        readJson('src/data/projects.json');
      const base = readFileSync(join(outDir, 'index.html'), 'utf8');

      const setMeta = (html: string, key: string, value: string) =>
        html.replace(new RegExp(`(<meta (?:name|property)="${key}" content=")[^"]*`), (_, start) => start + escape(value));

      const page = (route: string, title: string, description?: string, image?: string) => {
        const fullTitle = `${title} | Praful Kumar`;
        let html = base.replace(/<title>[^<]*/, () => `<title>${escape(fullTitle)}`);
        for (const key of ['og:title', 'twitter:title']) html = setMeta(html, key, fullTitle);
        if (description) {
          for (const key of ['description', 'og:description', 'twitter:description']) html = setMeta(html, key, description);
        }
        // Share previews don't show SVG images, so those pages keep the default one
        if (image && !image.endsWith('.svg')) {
          const url = new URL(image, site).href;
          for (const key of ['og:image', 'twitter:image']) html = setMeta(html, key, url);
        }
        html = setMeta(html, 'og:url', `${site}/${route}`);
        mkdirSync(join(outDir, route), { recursive: true });
        writeFileSync(join(outDir, route, 'index.html'), html);
      };

      page('projects', 'Projects');
      page('about', 'About');
      page('contact', 'Contact');
      for (const p of projects) page(`projects/${p.slug}`, p.title, p.shortDescription, p.thumbnail);
      writeFileSync(join(outDir, '404.html'), base);
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), staticRoutes()],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
