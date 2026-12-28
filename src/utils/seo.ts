import profile from '../data/profile.json';
import projects from '../data/projects.json';

export interface PageMeta {
  path: string;
  title: string;
  description: string;
  image?: string;
  /** schema.org data, written into the page at build time */
  jsonLd: object[];
}

const SITE = profile.website;
const url = (path: string) => new URL(path, SITE).href;
const personId = url('/#person');
const siteId = url('/#website');

const breadcrumb = (...items: [name: string, path: string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url(path) })),
});

const [job] = profile.experience;

const person = {
  '@type': 'Person',
  '@id': personId,
  name: profile.name,
  url: url('/'),
  image: url(profile.avatar),
  jobTitle: 'Full Stack Engineer',
  description: profile.bio,
  worksFor: { '@type': 'Organization', name: job.company },
  alumniOf: profile.education.map((e) => ({ '@type': 'CollegeOrUniversity', name: e.institution })),
  address: { '@type': 'PostalAddress', addressLocality: 'New Delhi', addressCountry: 'IN' },
  knowsAbout: profile.skills.flatMap((group) => group.items.slice(0, 5)),
  sameAs: Object.values(profile.social).filter(Boolean),
};

/** Every page of the site: the source for titles, descriptions, the sitemap and structured data. */
export const PAGES: PageMeta[] = [
  {
    path: '/',
    title: 'Praful Kumar | Full Stack Engineer in New Delhi: React, Node.js, AI Apps',
    description:
      'Praful Kumar is a Full Stack Engineer in New Delhi, India, with 4 years of experience in React, Angular, Node.js, Python and AI/LLM apps. See projects and get in touch.',
    jsonLd: [person, { '@type': 'WebSite', '@id': siteId, name: profile.name, url: url('/'), publisher: { '@id': personId } }],
  },
  {
    path: '/projects',
    title: 'Projects: React, Node.js, Python and AI Apps | Praful Kumar',
    description: `${projects.length} projects by Praful Kumar: full stack web apps, AI agents, chatbots, search tools, MCP servers and developer tools, with tech, features and screenshots.`,
    jsonLd: [
      {
        '@type': 'CollectionPage',
        name: 'Projects',
        url: url('/projects'),
        isPartOf: { '@id': siteId },
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: projects.map((p, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: p.title,
            url: url(`/projects/${p.slug}`),
          })),
        },
      },
      breadcrumb(['Home', '/'], ['Projects', '/projects']),
    ],
  },
  {
    path: '/about',
    title: 'About: Experience, Skills and Services | Praful Kumar',
    description:
      'Experience, skills and services of Praful Kumar, Full Stack Engineer in New Delhi: React, Angular, Node.js, FastAPI, AI integration, cloud hosting and databases.',
    jsonLd: [
      { '@type': 'ProfilePage', url: url('/about'), isPartOf: { '@id': siteId }, mainEntity: person },
      breadcrumb(['Home', '/'], ['About', '/about']),
    ],
  },
  {
    path: '/contact',
    title: 'Contact | Praful Kumar, Full Stack Engineer',
    description: 'Contact Praful Kumar about a full stack, API or AI project. Send a message through the form or by email. Based in New Delhi, India.',
    jsonLd: [
      { '@type': 'ContactPage', url: url('/contact'), isPartOf: { '@id': siteId }, about: { '@id': personId } },
      breadcrumb(['Home', '/'], ['Contact', '/contact']),
    ],
  },
  ...projects.map((p): PageMeta => {
    const path = `/projects/${p.slug}`;
    return {
      path,
      title: `${p.title} | Praful Kumar`,
      description: p.shortDescription,
      // Link previews don't show SVG images, so those pages use the site's default image
      image: p.thumbnail.endsWith('.svg') ? undefined : p.thumbnail,
      jsonLd: [
        {
          '@type': 'CreativeWork',
          name: p.title,
          url: url(path),
          description: p.fullDescription,
          keywords: p.techStack.join(', '),
          author: { '@type': 'Person', '@id': personId, name: profile.name, url: url('/') },
          ...(p.screenshots.length > 0 && { image: p.screenshots.map(url) }),
        },
        breadcrumb(['Home', '/'], ['Projects', '/projects'], [p.title, path]),
      ],
    };
  }),
];

export const findPage = (pathname: string) => PAGES.find((p) => p.path === (pathname.replace(/\/+$/, '') || '/'));
