// Regenerates docs/_data/seo_covers.json in the C#, Java and JavaScript docs repos.
// For every indexable page: "Covers <h2/h3 headings>." sentences, longest first, built from the headings the page
// renders. _includes/head-seo.html appends one only when the page's description would be under 120 characters, so
// a short description is extended with what the page itself covers, never with generic text.
// Generic headings (Example, Explanations, Overview, Introduction, Usage, Coming Soon, ...) are skipped: they say
// nothing about the topic. Words are lowercased unless they are names (a list, or the prose capitalises them mid-sentence).
//
// Usage (build all three sites first: cd docs && jekyll build, then build again after running this):
//   node tools/gen-seo-covers.mjs [dir-with-the-three-repos]      (default: the parent of this repo)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'));
const repos = ['Bellatrix-Documentation', 'Bellatrix-Java-Documentation', 'Bellatrix-JavaScript-Documentation'];
const GENERIC = /^(overview|introduction|examples?|explanations?|coming soon|usage|summary|conclusion|next steps|benefits|getting started|full example|code|notes?)$/i;
const MAX_HEADINGS = 4, MAX_HEADING_CHARS = 50;
const decode = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const article = (html) => { const i = html.indexOf('id="documentation-content"'); return i < 0 ? html : html.slice(i); };

for (const repo of repos) {
  const site = path.join(root, repo, 'docs', '_site');
  const sitemap = path.join(site, 'sitemap.xml');
  if (!fs.existsSync(sitemap)) throw new Error(`Missing ${sitemap}: run "jekyll build" in ${repo}/docs first`);
  const urls = [...fs.readFileSync(sitemap, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  const pages = urls.map((u) => ({ u, html: article(fs.readFileSync(path.join(site, u, 'index.html'), 'utf8')) }));
  // how the site's prose writes each word: "Create" mid-sentence vs "create" (code and headings left out)
  const counts = new Map();
  for (const { html } of pages) {
    const prose = html.replace(/<(pre|code|h[1-6]|script|style)[\s\S]*?<\/\1>/g, ' ');
    for (const m of decode(prose).matchAll(/\b([a-z][a-z]+)\b/g)) counts.set(m[1], (counts.get(m[1]) || 0) + 1);
  }
  // proper nouns the prose also writes in lowercase as package or folder names
  const PROPER = new Set('Allure Playwright Selenium Appium Healenium Jira Azure DevOps Android Windows Chrome Firefox Edge Safari Lighthouse Docker Jenkins GitHub Maven Gradle Java JavaScript TypeScript Excel Slack Zephyr Testimize Spectra Cucumber SpecFlow Gherkin Visual Studio Rider IntelliJ Eclipse NUnit MSTest JUnit TestNG AWS Kubernetes LambdaTest BrowserStack Sauce Labs Healenium Kotlin Python Node Linux Mac Ubuntu'.split(' '));
  const mid = new Map();
  for (const { html } of pages) {
    const prose = html.replace(/<(pre|code|h[1-6]|script|style)[\s\S]*?<\/\1>/g, ' ');
    for (const m of decode(prose).matchAll(/(?<=[a-z,;] )([A-Z][a-z]+)\b/g)) mid.set(m[1], (mid.get(m[1]) || 0) + 1);
  }
  const word = (tok) => {
    const [, pre, w, post] = tok.match(/^([^A-Za-z0-9]*)(.*?)([^A-Za-z0-9+]*)$/);
    if (/^bellatrix$/i.test(w)) return pre + 'BELLATRIX' + post;
    if (!/^[A-Z][a-z]+$/.test(w) || PROPER.has(w)) return tok;
    // a word the prose capitalises mid-sentence more often than it writes it in lowercase is a name
    return (mid.get(w) || 0) > (counts.get(w.toLowerCase()) || 0) ? tok : pre + w.toLowerCase() + post;
  };
  const phrase = (h) => {
    let p = h.split(' ').map((t) => t.split('-').map(word).join('-')).join(' ');
    p = p.replace(/^what is (.+)\?$/i, 'what $1 is').replace(/\?$/, '');
    return p;
  };
  const out = {};
  const PLATFORMS = { web: /\bweb\b/i, android: /\bandroid\b/i, ios: /\bios\b/i, desktop: /\bdesktop\b/i };
  for (const { u, html } of pages) {
    // a heading that names another platform than the page's section is a copy from another section: not used
    const own = (u.match(/^\/(web|android|ios|desktop)-automation\//) || [])[1];
    const foreign = (h) => own && Object.entries(PLATFORMS).some(([p, re]) => p !== own && re.test(h));
    const title = decode((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [, ''])[1]).toLowerCase();
    const seen = new Set(), heads = [];
    let skipH3 = false;
    for (const m of html.matchAll(/<h([23])[^>]*>([\s\S]*?)<\/h\1>/g)) {
      // h3s under a "Full list of ..." h2 are the list's items (control names), not topics
      if (m[1] === '2') skipH3 = /^(full )?list of/i.test(decode(m[2]));
      else if (skipH3) continue;
      const h = decode(m[2]).replace(/[:.]$/, '').replace(/\s+Explanations?$/i, '').trim();
      const key = h.toLowerCase();
      if (!h || GENERIC.test(h) || h.length > MAX_HEADING_CHARS || key === title || seen.has(key) || foreign(h)) continue;
      seen.add(key);
      heads.push(phrase(h));
      if (heads.length === MAX_HEADINGS) break;
    }
    if (!heads.length) continue;
    const list = (hs) => (hs.length === 1 ? hs[0] : hs.slice(0, -1).join(', ') + ' and ' + hs[hs.length - 1]);
    out[u] = heads.map((_, i) => 'Covers ' + list(heads.slice(0, heads.length - i)) + '.');
  }
  const file = path.join(root, repo, 'docs', '_data', 'seo_covers.json');
  fs.writeFileSync(file, JSON.stringify(out, null, 1) + '\n');
  console.log(`${repo}: ${Object.keys(out).length} of ${pages.length} pages -> ${path.relative(root, file)}`);
}
