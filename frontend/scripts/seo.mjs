// After `vite build`: give every public route its own HTML file with the right
// <title>, description, canonical link and social-preview tags, plus the page's
// text inside #root so crawlers that don't run JavaScript still read it (React
// replaces it on load). Also writes sitemap.xml and robots.txt.
//
// SITE_URL sets the canonical domain (default: the live Cloudflare domain).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

const SITE = (process.env.SITE_URL || 'https://arbinbabuthapamagar.com.np').replace(/\/$/, '');
const NAME = 'Arbeen Thapa Magar';
const ALT_NAMES = ['Arbin Thapa Magar', 'Arbin Babu Thapa Magar', 'Arbeen Babu Thapa Magar'];
const OG_IMAGE = `${SITE}/og.jpg`;

const data = async (name) => JSON.parse(await readFile(`public/data/${name}.json`, 'utf8'));
const [hero, about, footer, projects, experience, education] = await Promise.all(
    ['hero', 'about', 'footer', 'projects', 'experience', 'education'].map(data),
);

const esc = (s = '') => String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clip = (s = '', n = 158) => {
    const t = String(s).replace(/\s+/g, ' ').trim();
    return t.length > n ? `${t.slice(0, n - 1).replace(/\s+\S*$/, '')}…` : t;
};
const abs = (url) => (!url ? '' : /^https?:/.test(url) ? url : `${SITE}${url}`);

const intro = hero.subtitle || 'Software developer building agentic AI, RAG systems and web platforms.';
const sameAs = [footer.githubUrl, footer.linkedinUrl, footer.twitterUrl, footer.facebookUrl, footer.instagramUrl]
    .filter((u) => u && !/linkedin\.com\/feed/.test(u));
const current = experience.find((e) => e.current) || experience[0];

const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: NAME,
    alternateName: ALT_NAMES,
    url: `${SITE}/`,
    image: abs(hero.photo) || OG_IMAGE,
    jobTitle: current?.title || 'Software Developer',
    worksFor: current?.company ? { '@type': 'Organization', name: current.company, url: current.companyUrl || undefined } : undefined,
    alumniOf: education
        .filter((e) => e.institution)
        .map((e) => ({ '@type': 'EducationalOrganization', name: e.institution, url: e.institutionUrl || undefined })),
    address: { '@type': 'PostalAddress', addressLocality: 'Kathmandu', addressCountry: 'NP' },
    email: footer.email ? `mailto:${footer.email}` : undefined,
    description: intro,
    knowsAbout: [...new Set(projects.flatMap((p) => p.stack || []))].slice(0, 25),
    sameAs,
};

const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: `${NAME} — Portfolio`,
    url: `${SITE}/`,
    author: { '@type': 'Person', name: NAME },
};

const list = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
const projectLink = (p) => `<a href="/project/${p._id}">${esc(p.title)}</a> — ${esc(clip(p.description, 140))}`;
const jobLink = (e) => `<a href="/experience/${e._id}">${esc(e.title)} at ${esc(e.company)}</a> (${esc(e.period || '')})`;
const nav = '<nav><a href="/">Home</a> · <a href="/about">About</a> · <a href="/skills">Skills</a> · <a href="/projects">Projects</a> · <a href="/experience">Experience</a> · <a href="/contact">Contact</a></nav>';

const routes = [
    {
        path: '/',
        title: `${NAME} — Software Developer in Kathmandu, Nepal`,
        description: clip(`${NAME} (Arbin) — ${intro}`),
        jsonld: [person, website],
        body: `<h1>${esc(NAME)}</h1><p>${esc(intro)}</p><p>${esc(about.description || '')}</p>
<h2>Projects</h2>${list(projects.map(projectLink))}
<h2>Experience</h2>${list(experience.map(jobLink))}`,
    },
    {
        path: '/about',
        title: `About — ${NAME}`,
        description: clip(about.description || intro),
        body: `<h1>About ${esc(NAME)}</h1><p>${esc(about.title || '')}</p><p>${esc(about.description || '')}</p>
<h2>Education</h2>${list(education.map((e) => `${esc(e.title)} — ${esc(e.institution)} (${esc(e.period || '')})`))}`,
    },
    {
        path: '/skills',
        title: `Skills — ${NAME}`,
        description: clip(`Languages, frameworks and tools ${NAME} works with: ${person.knowsAbout.join(', ')}.`),
        body: `<h1>Skills</h1>${list(person.knowsAbout.map(esc))}`,
    },
    {
        path: '/projects',
        title: `Projects — ${NAME}`,
        description: clip(`Projects by ${NAME}: ${projects.map((p) => p.title.split(' — ')[0]).join(', ')}.`),
        body: `<h1>Projects</h1>${list(projects.map(projectLink))}`,
    },
    {
        path: '/experience',
        title: `Experience — ${NAME}`,
        description: clip(`Work experience of ${NAME}: ${experience.map((e) => `${e.title} at ${e.company}`).join('; ')}.`),
        body: `<h1>Experience</h1>${list(experience.map(jobLink))}`,
    },
    {
        path: '/contact',
        title: `Contact — ${NAME}`,
        description: clip(`Get in touch with ${NAME}, software developer in ${footer.location || 'Kathmandu, Nepal'}.`),
        body: `<h1>Contact ${esc(NAME)}</h1><p>${esc(footer.location || '')}</p>${footer.email ? `<p><a href="mailto:${esc(footer.email)}">${esc(footer.email)}</a></p>` : ''}`,
    },
    ...projects.map((p) => ({
        path: `/project/${p._id}`,
        title: `${p.title} — ${NAME}`,
        description: clip(p.description),
        image: abs(p.screenshots?.[0]?.url),
        type: 'article',
        jsonld: [{
            '@context': 'https://schema.org',
            '@type': 'CreativeWork',
            name: p.title,
            description: clip(p.description, 300),
            author: { '@type': 'Person', name: NAME, url: `${SITE}/` },
            image: abs(p.screenshots?.[0]?.url) || undefined,
            keywords: (p.stack || []).join(', '),
            url: `${SITE}/project/${p._id}`,
        }],
        body: `<h1>${esc(p.title)}</h1><p>${esc(p.description)}</p>
${p.problemSolved ? `<h2>Problem solved</h2><p>${esc(p.problemSolved)}</p>` : ''}
${p.role ? `<h2>My role</h2><p>${esc(p.role)}</p>` : ''}
<h2>Stack</h2>${list((p.stack || []).map(esc))}`,
    })),
    ...experience.map((e) => ({
        path: `/experience/${e._id}`,
        title: `${e.title} at ${e.company} — ${NAME}`,
        description: clip(e.description),
        type: 'article',
        body: `<h1>${esc(e.title)} — ${esc(e.company)}</h1><p>${esc(e.period || '')} · ${esc(e.location || '')}</p><p>${esc(e.description)}</p>
${list((e.highlights || []).map(esc))}`,
    })),
];

const template = await readFile('dist/index.html', 'utf8');
if (!template.includes('<!--seo:start-->')) throw new Error('index.html is missing the <!--seo:start--> block');

const head = (r) => {
    const url = `${SITE}${r.path === '/' ? '/' : r.path}`;
    const image = r.image || OG_IMAGE;
    return `<!--seo:start-->
    <title>${esc(r.title)}</title>
    <meta name="description" content="${esc(r.description)}" />
    <meta name="author" content="${NAME}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="${r.type || 'website'}" />
    <meta property="og:site_name" content="${NAME}" />
    <meta property="og:title" content="${esc(r.title)}" />
    <meta property="og:description" content="${esc(r.description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:locale" content="en_US" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(r.title)}" />
    <meta name="twitter:description" content="${esc(r.description)}" />
    <meta name="twitter:image" content="${image}" />
${(r.jsonld || []).map((j) => `    <script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('\n')}
    <!--seo:end-->`;
};

const render = (r) => template
    .replace(/<!--seo:start-->[\s\S]*?<!--seo:end-->/, head(r))
    .replace('<div id="root"></div>', `<div id="root"><main class="seo-fallback">${nav}${r.body}</main></div>`);

for (const r of routes) {
    // /about → about.html, /project/x → project/x.html: Cloudflare and GitHub
    // Pages both serve these for the extensionless URL
    const file = r.path === '/' ? 'dist/index.html' : `dist${r.path}.html`;
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, render(r));
}

const today = new Date().toISOString().slice(0, 10);
const lastmod = (r) => {
    const item = [...projects, ...experience].find((x) => r.path.endsWith(x._id));
    return (item?.updatedAt || today).slice(0, 10);
};
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map((r) => `  <url><loc>${SITE}${r.path}</loc><lastmod>${lastmod(r)}</lastmod><priority>${r.path === '/' ? '1.0' : r.path.split('/').length > 2 ? '0.6' : '0.8'}</priority></url>`).join('\n')}
</urlset>
`);
await writeFile('dist/robots.txt', `User-agent: *
Allow: /
Disallow: /admin

Sitemap: ${SITE}/sitemap.xml
`);

console.log(`seo: ${routes.length} pages, sitemap.xml and robots.txt written for ${SITE}`);
