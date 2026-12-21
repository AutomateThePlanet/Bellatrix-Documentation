/*
 * Cookie consent + consent-gated Google Analytics 4. Shared byte-identical by the BELLATRIX docs, bellatrix.solutions,
 * automatetheplanet.com and the SPECTRA docs; change it in every repo together.
 * Library: vanilla-cookieconsent 3.3.1 (MIT, self-hosted in vendor/cookieconsent/). Nothing is requested from Google
 * until the visitor accepts the "analytics" category.
 * Configured only by the inline object each site renders before this script:
 *   window.consentConfig = { gaId: 'G-XXXXXXXXXX', cookieDomain: '.example.com', privacyPolicyUrl: 'https://...' };
 * After consent: GA4 is loaded on the first scroll / pointerdown / keydown / touchstart or after 5 s, whichever is first.
 * On withdrawal: no further loading, _ga and _ga_* cookies are deleted.
 * Hosts outside cookieDomain (localhost, previews): the consent cookie is stored on the current host and GA is NOT
 * requested; window.__gaWouldLoad = gaId and a console.info line say what production would do.
 * window.showCookieSettings() reopens the preferences; any [data-cookie-settings] element does the same on click.
 */
(function () {
  'use strict';
  var cfg = window.consentConfig;
  var cc = window.CookieConsent;
  if (!cfg || !cfg.gaId || !cc) return;

  var gaId = String(cfg.gaId);
  var cookieDomain = String(cfg.cookieDomain || '');
  var policyUrl = String(cfg.privacyPolicyUrl || '');
  var host = location.hostname.toLowerCase();
  var bare = cookieDomain.replace(/^\./, '').toLowerCase();
  var onCookieDomain = !!bare && (host === bare || host.slice(-(bare.length + 1)) === '.' + bare);
  var TRIGGERS = ['scroll', 'pointerdown', 'keydown', 'touchstart'];
  var DELAY_MS = 5000;
  var waiting = false, loaded = false, timer = 0;

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function ensureGtag() {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
  }

  function loadGa() {
    window['ga-disable-' + gaId] = false;
    ensureGtag();
    if (loaded) { window.gtag('config', gaId); return; }
    loaded = true;
    if (onCookieDomain) {
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(gaId);
      document.head.appendChild(s);
    } else {
      window.__gaWouldLoad = gaId;
      if (window.console && console.info) console.info('[consent] GA4 would load: ' + gaId);
    }
    window.gtag('js', new Date());
    window.gtag('config', gaId);
  }

  function stopWaiting() {
    if (!waiting) return;
    waiting = false;
    clearTimeout(timer);
    TRIGGERS.forEach(function (t) { window.removeEventListener(t, fire, true); });
  }

  function fire() {
    if (!waiting) return;
    stopWaiting();
    loadGa();
  }

  function scheduleGa() {
    if (waiting) return;
    if (loaded) { loadGa(); return; }
    waiting = true;
    TRIGGERS.forEach(function (t) { window.addEventListener(t, fire, { passive: true, capture: true }); });
    timer = setTimeout(fire, DELAY_MS);
  }

  function deleteGaCookies() {
    var names = document.cookie.split(';').map(function (c) { return c.split('=')[0].trim(); })
      .filter(function (n) { return /^_ga($|_)/.test(n); });
    if (!names.length) return;
    var domains = ['', host, '.' + host];
    if (bare) { domains.push(bare, '.' + bare); }
    names.forEach(function (n) {
      domains.forEach(function (d) {
        document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0; path=/' + (d ? '; domain=' + d : '');
      });
    });
  }

  function withdrawGa() {
    stopWaiting();
    window['ga-disable-' + gaId] = true;
    window.gtag = undefined;
    window.__gaWouldLoad = undefined;
    deleteGaCookies();
  }

  function apply() {
    if (cc.acceptedCategory('analytics')) scheduleGa(); else withdrawGa();
  }

  var link = policyUrl
    ? '<a href="' + esc(policyUrl) + '"' + (/^https?:/i.test(policyUrl) ? ' target="_blank" rel="noopener"' : '') + '>Privacy Policy</a>'
    : '';

  var sections = [
    {
      title: 'Your choice',
      description: 'We use Google Analytics to count visits and see which pages and searches are used. It only runs if you accept analytics cookies. You can change your mind at any time with \u201cCookie settings\u201d in the footer.'
    },
    {
      title: 'Strictly necessary',
      description: 'Remembers your cookie choice. It is always on.',
      linkedCategory: 'necessary'
    },
    {
      title: 'Analytics',
      description: 'Google Analytics 4 sets the cookies _ga and _ga_*. Nothing is loaded from Google until you accept.',
      linkedCategory: 'analytics'
    }
  ];
  if (link) sections.push({ title: 'More information', description: 'See our ' + link + ' for details.' });

  var cookie = { expiresAfterDays: 182 };
  if (onCookieDomain) cookie.domain = cookieDomain;

  cc.run({
    revision: 1,
    cookie: cookie,
    categories: {
      necessary: { enabled: true, readOnly: true },
      analytics: {}
    },
    guiOptions: {
      consentModal: { layout: 'box', position: 'bottom right', equalWeightButtons: true, flipButtons: false },
      preferencesModal: { layout: 'box', equalWeightButtons: true, flipButtons: false }
    },
    onConsent: apply,
    onChange: apply,
    language: {
      default: 'en',
      translations: {
        en: {
          consentModal: {
            title: 'Cookies',
            description: 'We would like to use analytics cookies to understand how this site is used. Nothing is sent to Google unless you accept.',
            acceptAllBtn: 'Accept all',
            acceptNecessaryBtn: 'Reject all',
            showPreferencesBtn: 'Manage preferences',
            footer: link
          },
          preferencesModal: {
            title: 'Cookie preferences',
            acceptAllBtn: 'Accept all',
            acceptNecessaryBtn: 'Reject all',
            savePreferencesBtn: 'Save preferences',
            closeIconLabel: 'Close',
            sections: sections
          }
        }
      }
    }
  });

  window.showCookieSettings = function () { cc.showPreferences(); };
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest && e.target.closest('[data-cookie-settings]');
    if (!t) return;
    e.preventDefault();
    window.showCookieSettings();
  });
})();
