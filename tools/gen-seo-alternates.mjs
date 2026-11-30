// Regenerates docs/_data/seo_alternates.json in the C#, Java and JavaScript docs repos.
// The file lists, per site, the URL paths that exist (and are indexable) on that site, so _includes/head-seo.html
// can emit <link rel="alternate"> to the same page on the other language sites.
//
// Usage (build all three sites first: cd docs && jekyll build):
//   node tools/gen-seo-alternates.mjs [dir-with-the-three-repos]      (default: the parent of this repo)
// Paths come from each site's built docs/_site/sitemap.xml (= pages in the navigation), so a page that only exists
// as a file but is not in the navigation (noindex) is never offered as an alternate.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'));
const sites = {
  cs: { repo: 'Bellatrix-Documentation', url: 'https://docs.bellatrix.solutions', label: 'BELLATRIX C# docs' },
  java: { repo: 'Bellatrix-Java-Documentation', url: 'https://docs.java.bellatrix.solutions', label: 'BELLATRIX Java docs' },
  js: { repo: 'Bellatrix-JavaScript-Documentation', url: 'https://docs.javascript.bellatrix.solutions', label: 'BELLATRIX JavaScript docs' },
};

const out = { sites: {}, paths: {} };
for (const [key, s] of Object.entries(sites)) {
  const file = path.join(root, s.repo, 'docs', '_site', 'sitemap.xml');
  if (!fs.existsSync(file)) throw new Error(`Missing ${file}: run "jekyll build" in ${s.repo}/docs first`);
  const xml = fs.readFileSync(file, 'utf8');
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(s.url, ''));
  for (const p of paths) if (!p.startsWith('/')) throw new Error(`Unexpected loc in ${file}: ${p}`);
  out.sites[key] = { url: s.url, label: s.label };
  out.paths[key] = paths.sort();
}
const json = JSON.stringify(out, null, 1) + '\n';
for (const s of Object.values(sites)) {
  const dir = path.join(root, s.repo, 'docs', '_data');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'seo_alternates.json'), json);
}
console.log(Object.entries(out.paths).map(([k, v]) => `${k}: ${v.length}`).join(', '));
