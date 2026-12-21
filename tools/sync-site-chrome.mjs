// Copies the bellatrix.solutions site chrome (header/footer markup, CSS, JS, fonts, theme images) (CSS, JS, fonts, theme images) from the
// Bellatrix-Website-v2 repo into docs/assets/site/, rewriting root-absolute asset URLs
// (/images/…, /fonts/…) to /assets/site/…. Re-run after the website's CSS/JS change:
//   node tools/sync-site-chrome.mjs [path-to-Bellatrix-Website-v2]
// The same docs/_includes, docs/_layouts and docs/assets/{site,docs} are shared by the
// C#, Java and JavaScript documentation repos; copy them as-is between the three.
import fs from 'node:fs';
import path from 'node:path';

const site = path.resolve(process.argv[2] || 'C:/SourceCode/Bellatrix-Website-v2', 'public');
const out = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', 'docs', 'assets', 'site');
const rewrite = s => s.replace(/(["'(])\/(images|fonts)\//g, '$1/assets/site/$2/');

fs.rmSync(out, { recursive: true, force: true });
const copy = (rel, transform) => {
  const src = path.join(site, rel), dst = path.join(out, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  if (transform) fs.writeFileSync(dst, transform(fs.readFileSync(src, 'utf8')));
  else fs.copyFileSync(src, dst);
};
for (const f of ['fonts.css', 'bellatrix-combined.css', 'site.css', 'design-tokens.css']) copy(`css/${f}`, rewrite);
copy('js/interactive.js', rewrite);
for (const f of fs.readdirSync(path.join(site, 'fonts'))) if (f.endsWith('.woff2')) copy(`fonts/${f}`);
// theme images referenced by the copied CSS/JS
const refs = new Set();
for (const f of ['css/bellatrix-combined.css', 'css/site.css', 'css/design-tokens.css', 'js/interactive.js']) {
  for (const m of fs.readFileSync(path.join(site, f), 'utf8').matchAll(/\/images\/(theme(?:-parent)?\/[\w.-]+\.(?:svg|png|gif|webp))/g)) refs.add(m[1]);
}
for (const r of refs) if (fs.existsSync(path.join(site, 'images', r))) copy(`images/${r}`); else console.warn('missing', r);
console.log(`synced to ${out}: 5 css/js files, fonts, ${refs.size} theme images`);

// ---------------------------------------------------------------------------------------------
// Header + footer includes, GENERATED from the website's transplanted Header.astro / Footer.astro
// (plain HTML). Changes for the docs subdomains:
//  - root-relative links point to https://bellatrix.solutions (the docs live on docs.*.bellatrix.solutions)
//  - the header search posts nowhere: it is the docs' own client-side search (assets/docs/js/docs-search.js)
//  - the footer "Contact Us" modal (Netlify form, only works on bellatrix.solutions) becomes a link
//  - the copyright year is rendered by Jekyll
const repoRoot = path.resolve(out, '..', '..', '..');
const comp = f => fs.readFileSync(path.join(site, '..', 'src', 'components', 'layout', f), 'utf8').replace(/^---[\s\S]*?---\s*/, '');
const absolutize = s => s.replace(/(href|action)="\/(?!\/)/g, '$1="https://bellatrix.solutions/').replace(/ data-pagefind-ignore/g, '');
const SEARCH_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>';
const docsSearch =
  '<li id="menu-item-2689" class="menu-item menu-item-type-post_type menu-item-object-page menu-item-2689 menu-search docs-search">' +
  `<button type="button" class="menu-search-toggle" aria-label="Search the documentation" aria-expanded="false" aria-controls="menu-search-form">${SEARCH_ICON}</button>` +
  '<form role="search" class="menu-search-form" id="menu-search-form" action="#">' +
  '<label for="menu-search-q" class="sr-only">Search the documentation</label>' +
  '<input type="search" id="menu-search-q" name="q" placeholder="Search docs" autocomplete="off" enterkeyhint="search" role="combobox" aria-expanded="false" aria-controls="docs-search-results" aria-autocomplete="list">' +
  `<button type="submit" aria-label="Search">${SEARCH_ICON}</button>` +
  '</form>' +
  '<div id="docs-search-results" class="docs-search-results" role="listbox" aria-label="Search results" hidden></div>' +
  '</li>';
let header = absolutize(comp('Header.astro'));
const searchLi = /<li id="menu-item-2689"[^>]*menu-search[^>]*>[\s\S]*?<\/form><\/li>/;
if (!searchLi.test(header)) throw new Error('Header.astro: search <li> not found');
header = header.replace(searchLi, docsSearch);
let footer = absolutize(comp('Footer.astro'));
const contact = /<div id="contactform"[\s\S]*?<a href="#" class="button js-modal"[^>]*>Contact Us<\/a>/;
if (!contact.test(footer)) throw new Error('Footer.astro: contact modal not found');
footer = footer.replace(contact, '<a href="https://www.automatetheplanet.com/contact-us/" class="button">Contact Us</a>');
footer = footer.replace('{new Date().getFullYear()}', "{{ site.time | date: '%Y' }}");
// "Cookie settings" (separator + button) only where the consent banner is loaded: production builds with google_analytics set (_includes/head-seo.html)
const cookieLink = /<span aria-hidden="true">&nbsp;·<\/span> <button type="button" class="cookie-settings-link" data-cookie-settings>Cookie settings<\/button>/;
if (!cookieLink.test(footer)) throw new Error('Footer.astro: Cookie settings button not found');
footer = footer.replace(cookieLink, m => "{%- if site.google_analytics and site.google_analytics.size > 0 and jekyll.environment == 'production' %}" + m + '{%- endif %}');
if (/[{]\s*[A-Za-z]/.test(footer.replace("{{ site.time | date: '%Y' }}", ''))) throw new Error('Footer.astro: unhandled Astro expression');
const banner = src => `{% comment %}GENERATED by tools/sync-site-chrome.mjs from Bellatrix-Website-v2/src/components/layout/${src}. Edit the website, then re-run the script; never edit this file.{% endcomment %}\n`;
fs.writeFileSync(path.join(repoRoot, 'docs', '_includes', 'site-header.html'), banner('Header.astro') + header.trim() + '\n');
fs.writeFileSync(path.join(repoRoot, 'docs', '_includes', 'site-footer.html'), banner('Footer.astro') + footer.trim() + '\n');
console.log('wrote docs/_includes/site-header.html and site-footer.html');
