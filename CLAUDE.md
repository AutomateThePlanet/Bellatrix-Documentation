# BELLATRIX C# Documentation

Jekyll site in `docs/`, published by GitHub Pages (legacy build, branch `master`, folder `/docs`) at
https://docs.bellatrix.solutions. GitHub Pages builds with its own Jekyll 3.x: keep Liquid Jekyll-3 compatible,
no plugins.

## Commits

Never add Co-Authored-By, Claude-Session or "Generated with Claude Code" lines to commits, tags, releases or PR
descriptions. Commits are authored only by Anton (Anton Angelov <aangelov@automatetheplanet.com>, author and
committer). `.claude/settings.json` sets `includeCoAuthoredBy: false` and empty `attribution`.
Check before pushing: `git log origin/master..HEAD --format=%B | grep -ciE "^Co-Authored-By:.*Claude|^Claude-Session:|Generated with \[?Claude Code"` must print 0.

## Run locally

```
cd docs
jekyll serve --force_polling        # http://localhost:4000 (Ruby 3.3 + jekyll 4.x gem)
jekyll build                        # output in docs/_site
```

## Shared with the Java and JavaScript docs

`docs/_includes/`, `docs/_layouts/`, `docs/assets/site/`, `docs/assets/docs/` and `tools/` are identical in
Bellatrix-Documentation, Bellatrix-Java-Documentation and Bellatrix-JavaScript-Documentation. Change them in one
repo and copy them to the other two. Per-site values live in `docs/_config.yml` (`title`, `url`, `docs_label`,
`navigation`).

- Site chrome = bellatrix.solutions: `node tools/sync-site-chrome.mjs [path-to-Bellatrix-Website-v2]` regenerates
  `_includes/site-header.html` / `site-footer.html` from the website's Header.astro / Footer.astro and copies its
  CSS, JS (`interactive.js`), fonts and theme images to `assets/site/`. Never edit those files by hand.
- Page layout (`_layouts/default.html`) = the production layout of docs.bellatrix.solutions, styled by the theme
  in `assets/site/css/bellatrix-combined.css`: green heading band, `#page-nav` on the right starting inside the band
  (kept in view by interactive.js initPageNav), built from `_config.yml` `navigation` + front matter `anchors`.
  `assets/docs/css/docs.css` + `docs.js` only add: current page highlighted (never grey), 24px gap when the nav is
  stuck, callout, skip link, search dropdown. Verify against production with computed styles, not by eye.
- Code blocks = the shared `assets/docs/{css,js}/codeblock.*` (identical on automatetheplanet.com,
  bellatrix.solutions and the SPECTRA docs: monospace, AA colours mapped onto Rouge classes, copy, "Show more" over
  20 lines). Change them in every repo together.
  Fences: every block has a language, in lower case (Rouge is case-sensitive: `JSON` renders as unhighlighted
  text). Shell commands: `bash` (`powershell`, `cmd`); shell and terminal blocks are plain monospace, no
  token colours (owner decision): colouring is for real code only.
  A sentence the reader says to an AI agent is ```` ```prompt ````: codeblock.js renders it as the shared prompt
  block ("You → agent", body font, copy button), not as code.
- Code-block test (fails when any page has a code block without that behaviour, at 1440 and 390 px):
  `cd docs && jekyll build`, then `cd ../tools/code-blocks && npm ci && npx playwright install chromium &&
  node check-code-blocks.mjs ../../docs/_site` (a representative page per section and block kind, ~20 s; add `--full`
  for every page, several minutes). `codeblock-check.mjs` is the same file in the ATP and
  bellatrix.solutions test suites.
- Search: one client-side search in the header (`assets/docs/js/docs-search.js`, lunr in `assets/docs/js/vendor/`).
  The index `assets/docs/zzzz-search-data.json` (served at `/assets/docs/search-data.json`) is built by Jekyll;
  the zzzz name makes Jekyll render it after every page. No Google Custom Search.
- AI / search visibility (no plugins, Jekyll 3 and 4): `_includes/head-seo.html` (shared) writes title, meta
  description, canonical, Open Graph, Twitter card and one JSON-LD `@graph` (WebSite on the home page; TechArticle,
  SoftwareSourceCode and BreadcrumbList on every page; per-site `code_repository`, `programming_language`,
  `social_image` in `_config.yml`: `/images/og-docs.png`, 1200x630, rebuilt by
  `node tools/og-image/build-og-image.mjs` from the website logo and the site `title`; front matter `noindex: true` adds robots noindex and drops the JSON-LD).
  A page not in `navigation` gets robots "noindex, follow" and only a WebPage node. `/` has the same content as
  `/overview/`: index.md `canonical_url: /overview/` points canonical and og:url there.
  `sitemap.xml` and `0000-llms-full.txt` (shared) and `llms.txt` (per site) are built from `navigation`, so a page
  not in the navigation (and `/`) is in none of them. `robots.txt` (per site) allows all crawlers, AI crawlers by name.
- Titles, descriptions, cross-language links (`_includes/head-seo.html`): the three docs must not share titles or
  descriptions. Title = `<page title> in <Platform> Tests - <site.title>` (platform = the section: Web, Android,
  iOS, Desktop, API; shortened step by step towards 60 characters, a few long Extensibility/Troubleshooting titles
  stay above); description = the page's `excerpt`, then only claims
  that are true for the page: "Includes <language> code examples." only when the page has a code block in the site's
  language (`seo_language`), otherwise the section sentence ("From the <section> section of the BELLATRIX <docs_label>.")
  or "Part of the BELLATRIX <docs_label>."; no fixed language/platform suffix. A description still under 120
  characters gets "Covers <its own H2/H3 headings>." from `docs/_data/seo_covers.json` (build all three sites, then `node
  tools/gen-seo-covers.mjs [dir-containing-the-three-repos]` and build again). Max 160 characters; nothing the page does not contain. Front matter `seo_title` / `seo_description` override one page (used for
  `/`, `/overview/` and where excerpts are copy-pasted; the excerpt itself is visible text, so do not edit it for SEO).
  The same page on the other language docs is linked with `<link rel="alternate" href=... title="BELLATRIX Java docs
  (same page)">` (no hreflang: not natural languages), from `docs/_data/seo_alternates.json` (paths in each site's
  navigation; `seo_site` in `_config.yml` names the current site). After adding, removing or renaming pages in any of
  the three repos: build all three (`jekyll build` in each `docs/`), then
  `node tools/gen-seo-alternates.mjs [dir-containing-the-three-repos]` (default: the parent of this repo) rewrites
  `seo_alternates.json` in all three; commit it in each.

## Content conventions

- Every page: front matter `title`, `excerpt`, `parent` (navigation key), `permalink: /<parent>/<slug>/`, `anchors`
  (heading id → sidebar label). Add new pages to `navigation` in `_config.yml`.
- Images: `../images/<file>` relative to the page's permalink folder.
- Links to bellatrix.solutions / automatetheplanet.com use the final URL (no redirect hop).
