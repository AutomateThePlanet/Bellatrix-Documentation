// Builds the 1200x630 social preview image of this docs site: docs/images/og-docs.png (BELLATRIX navy, white
// BELLATRIX logo, "<language> Docs" from _config.yml `title`, the site host). Used as `social_image` in _config.yml.
//   cd tools/code-blocks && npm ci && npx playwright install chromium   (once; the same Playwright as the code-block test)
//   node tools/og-image/build-og-image.mjs [path-to-Bellatrix-Website-v2]
// The logo comes from the website (public/images/bellatrix-logo-white.svg), the font from docs/assets/site/fonts.
// Shared by the C#, Java and JavaScript docs repos (like the rest of tools/); each repo writes its own image.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const repo = path.resolve(here, '..', '..');
const site = path.resolve(process.argv[2] || 'C:/SourceCode/Bellatrix-Website-v2');
const { chromium } = createRequire(path.join(here, '..', 'code-blocks', 'package.json'))('playwright');

const config = fs.readFileSync(path.join(repo, 'docs', '_config.yml'), 'utf8');
const title = (config.match(/^title:\s*(.+)$/m) || [])[1]?.trim().replace(/^["']|["']$/g, '');
const url = (config.match(/^url:\s*"([^"]+)"/m) || [])[1];
if (!title || !url) throw new Error('_config.yml: title / url not found');
const label = title.replace(/^BELLATRIX\s+/, ''); // "C# Docs", "Java Docs", "JavaScript Docs"
const host = new URL(url).host;

const logo = fs.readFileSync(path.join(site, 'public', 'images', 'bellatrix-logo-white.svg'), 'utf8');
const font = (w) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(repo, 'docs', 'assets', 'site', 'fonts', `nunito-latin-${w}-normal.woff2`)).toString('base64');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Nunito; font-weight: 700; src: url(${font(700)}) format('woff2'); }
html, body { margin: 0; width: 1200px; height: 630px; }
body { background: #14234c; font-family: Nunito, sans-serif; color: #fff; display: flex; flex-direction: column;
  align-items: center; justify-content: center; }
.logo svg { width: 760px; height: auto; display: block; }
h1 { font-weight: 700; font-size: 84px; line-height: 1; margin: 64px 0 0; letter-spacing: .5px; }
p { font-weight: 700; font-size: 34px; margin: 26px 0 0; color: #a9bdf5; }
</style></head><body><div class="logo">${logo}</div><h1>${esc(label)}</h1><p>${esc(host)}</p></body></html>`;

const out = path.join(repo, 'docs', 'images', 'og-docs.png');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(html);
await page.evaluate(() => Promise.all([document.fonts.load('700 84px Nunito')]).then(() => document.fonts.ready));
await page.screenshot({ path: out, type: 'png' });
await browser.close();
console.log(`${path.relative(repo, out)}: 1200x630, "${label}" / ${host}`);
