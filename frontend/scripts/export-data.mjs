// Snapshot the public API into public/data/*.json for the static build.
//
//   1. start the backend (backend: npm start)
//   2. npm run export:data          (or API_URL=http://host/api/v1 npm run export:data)
//   3. npm run build:static
//
// Only public read endpoints are exported, the same ones the site calls,
// so nothing from the admin (messages, accounts) ends up in the files.
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const API = (process.env.API_URL || 'http://localhost:8000/api/v1').replace(/\/$/, '');
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'data');

// file name -> [endpoint, how to pull the payload out of apiResponse.data]
const SOURCES = {
    hero: ['/hero/getHero', (d) => d],
    about: ['/about/getAbout', (d) => d],
    footer: ['/footer/getFooter', (d) => d],
    services: ['/service/getService', (d) => d?.services ?? []],
    clients: ['/client/getClient', (d) => d?.clients ?? []],
    projects: ['/project/getProject?limit=0', (d) => d?.projects ?? []],
    experience: ['/experience/getExperience?limit=0', (d) => d?.experience ?? []],
    education: ['/education/getEducation', (d) => d?.education ?? []],
    testimonials: ['/testimonial/getTestimonial?limit=0', (d) => d?.testimonials ?? []],
    headings: ['/sectionHeading/getSectionHeading', (d) => d?.headings ?? {}],
};

await mkdir(OUT, { recursive: true });

for (const [name, [path, pick]] of Object.entries(SOURCES)) {
    const res = await fetch(API + path);
    if (!res.ok) throw new Error(`${path} answered ${res.status} — is the backend running at ${API}?`);
    const payload = pick((await res.json())?.data);
    await writeFile(join(OUT, `${name}.json`), JSON.stringify(payload, null, 2) + '\n');
    const size = Array.isArray(payload) ? `${payload.length} items` : 'object';
    console.log(`data/${name}.json  ${size}`);
}
