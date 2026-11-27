/**
 * BELLATRIX site interactions — ports of the WP theme's `tat` helpers (bellatrix-parent base.js)
 * without jQuery/CF7, in the shape of ATP's public/js/interactive.js.
 *   - .js-tab          tabs (data-tab / data-menu / data-wrap)
 *   - .js-toggle       toggles (mobile menu: #menu-open -> #menu)
 *   - .js-dropdown     Download disclosure buttons (header + hero): aria-expanded + .is-open on the
 *                      wrapper (li.menu-download / .collapsible); header also opens on hover (wide desktop)
 *   - .js-modal        modal (Contact Us -> #contactform), Esc / backdrop / × to close
 *   - form[data-netlify] client-side validation with CF7-style tips
 *   - .js-yt           YouTube click-to-load facade
 *   - [data-lottie]    lazy Lottie init (IntersectionObserver), honours prefers-reduced-motion
 *   - video[data-inview-video]  former GIFs: play only while in view, poster only on reduced motion
 *   - #page-nav        feature/release side nav: sticky (.js-moving-nav), in-page anchors (.js-scroll),
 *                      section in-view highlighting, mobile <select> (.js-nav-select)
 *   - pre > 750px      collapsed behind an "Expand" button (theme rule; ATP uses 400px)
 */
(function () {
  function initTabs() {
    document.querySelectorAll('.js-tab').forEach(function (tab) {
      if (tab.dataset.menu) document.getElementById(tab.dataset.menu)?.setAttribute('role', 'tablist');
      tab.setAttribute('role', 'tab');
      tab.setAttribute('tabindex', '0');
      tab.setAttribute('aria-selected', tab.classList.contains('active') ? 'true' : 'false');
      function activate(e) {
        e.preventDefault();
        document.querySelectorAll('#' + tab.dataset.menu + ' .js-tab.active').forEach(function (t) {
          t.classList.remove('active');
          t.setAttribute('aria-selected', 'false');
        });
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');
        document.querySelectorAll('#' + tab.dataset.wrap + ' .tab.active').forEach(function (t) {
          t.classList.remove('active');
        });
        var target = document.getElementById(tab.dataset.tab);
        if (target) target.classList.add('active');
      }
      tab.addEventListener('click', activate);
      tab.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') activate(e);
      });
    });
  }

  function initToggles() {
    document.querySelectorAll('.js-toggle').forEach(function (trigger) {
      var target = document.getElementById(trigger.dataset.toggle);
      if (!target) return;
      trigger.setAttribute('role', 'button');
      trigger.setAttribute('tabindex', '0');
      trigger.setAttribute('aria-expanded', 'false');
      if (trigger.id === 'menu-open') trigger.setAttribute('aria-label', 'Toggle menu');
      function toggle(e) {
        e.preventDefault();
        trigger.classList.toggle('toggled');
        var open = target.classList.toggle('opened');
        trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (trigger.dataset.bodyClass) document.body.classList.toggle(trigger.dataset.bodyClass);
      }
      trigger.addEventListener('click', toggle);
      trigger.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') toggle(e);
      });
    });
  }

  // Download dropdowns. Wrapper = closest li.menu-download (header) or .collapsible (hero); its list is
  // aria-controls. Click / Enter / Space toggle, Escape and outside click close. In the wide desktop
  // header (horizontal menu from 90em, site.css) the list also opens on hover, so aria-expanded follows hover there.
  // Any other wrapper can opt in with .js-dropdown-wrap (homepage v2 hero).
  function initDropdowns() {
    var wide = window.matchMedia('(min-width: 90em)');
    var all = [];
    document.querySelectorAll('.js-dropdown').forEach(function (btn) {
      var wrap = btn.closest('.menu-download') || btn.closest('.collapsible') || btn.closest('.js-dropdown-wrap');
      if (!wrap) return;
      function set(open) {
        wrap.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      }
      all.push({ btn: btn, wrap: wrap, set: set });
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        set(btn.getAttribute('aria-expanded') !== 'true');
      });
      wrap.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); }
      });
      if (wrap.classList.contains('menu-download')) {
        wrap.addEventListener('mouseenter', function () { if (wide.matches) set(true); });
        wrap.addEventListener('mouseleave', function () { if (wide.matches) set(false); });
      }
    });
    document.addEventListener('click', function (e) {
      all.forEach(function (d) { if (!d.wrap.contains(e.target)) d.set(false); });
    });
  }

  // Header search between 90em and 102em (site.css): the field is collapsed to .menu-search-toggle.
  // Click expands the existing GET form over the menu and focuses the input; Escape, or focus leaving
  // the form while the field is empty, collapses it (Escape returns focus to the toggle).
  function initSearchToggle() {
    var btn = document.querySelector('.menu-search-toggle');
    if (!btn) return;
    var li = btn.closest('.menu-search');
    var form = document.getElementById(btn.getAttribute('aria-controls'));
    var input = form && form.querySelector('input');
    if (!li || !form || !input) return;
    function set(open, refocus) {
      li.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) input.focus();
      else if (refocus) btn.focus();
    }
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      set(btn.getAttribute('aria-expanded') !== 'true');
    });
    form.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && li.classList.contains('is-open')) { e.preventDefault(); set(false, true); }
    });
    form.addEventListener('focusout', function (e) {
      if (!li.classList.contains('is-open') || form.contains(e.relatedTarget) || input.value.trim()) return;
      set(false, !e.relatedTarget);
    });
  }

  // Theme modal: .modal > .modal-content (+ .modal-close). The source element's children are
  // MOVED into the modal (not copied) so form state and listeners survive, and moved back on close.
  function initModals() {
    var source = null, opener = null;

    function close() {
      var modal = document.querySelector('.modal');
      if (!modal) return;
      var content = modal.querySelector('.modal-content');
      if (source) {
        Array.prototype.slice.call(content.childNodes).forEach(function (n) {
          if (!(n.classList && n.classList.contains('modal-close'))) source.appendChild(n);
        });
      }
      modal.classList.remove('fade-in');
      modal.classList.add('fade-out');
      document.body.classList.remove('modal-open');
      setTimeout(function () { modal.remove(); }, 500);
      document.removeEventListener('keydown', onKey);
      if (opener) opener.focus();
      source = opener = null;
    }
    function onKey(e) { if (e.key === 'Escape') close(); }

    document.querySelectorAll('.js-modal').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        source = document.getElementById(link.dataset.modalGet);
        if (!source) return;
        opener = link;
        var modal = document.createElement('div');
        modal.className = 'modal';
        modal.id = link.dataset.modal || '';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        var content = document.createElement('div');
        content.className = 'modal-content';
        var x = document.createElement('div');
        x.className = 'modal-close js-modal-close';
        x.setAttribute('role', 'button');
        x.setAttribute('tabindex', '0');
        x.setAttribute('aria-label', 'Close');
        content.appendChild(x);
        while (source.firstChild) content.appendChild(source.firstChild);
        modal.appendChild(content);
        document.body.prepend(modal);
        document.body.classList.add('modal-open');
        modal.classList.add('fade-in');
        modal.addEventListener('click', function (ev) { if (ev.target === modal) close(); });
        x.addEventListener('click', close);
        x.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') close(); });
        document.addEventListener('keydown', onKey);
        var first = content.querySelector('input:not([type=hidden]):not([name=bot-field]), textarea');
        if (first) first.focus();
      });
    });
  }

  function initFormValidation() {
    document.querySelectorAll('form[data-netlify]').forEach(function (form) {
      form.setAttribute('novalidate', '');
      form.addEventListener('submit', function (e) {
        // page the form was sent from -> netlify/functions/submission-created.mjs (subscriber sources)
        if (form.elements['page-source']) form.elements['page-source'].value = location.pathname;
        form.querySelectorAll('.wpcf7-not-valid-tip').forEach(function (t) { t.remove(); });
        var firstInvalid = null;
        form.querySelectorAll('input[required], textarea[required]').forEach(function (field) {
          if (field.validity.valid) return;
          if (!firstInvalid) firstInvalid = field;
          var msg = field.type === 'checkbox'
            ? 'You must accept the Privacy Policy before sending your message.'
            : field.validity.valueMissing
            ? 'Please fill out this field.'
            : field.validity.typeMismatch && field.type === 'email'
            ? 'Please enter an email address.'
            : field.validationMessage;
          var tip = document.createElement('span');
          tip.className = 'wpcf7-not-valid-tip';
          tip.setAttribute('role', 'alert');
          tip.textContent = msg;
          field.setAttribute('aria-invalid', 'true');
          var wrap = field.closest('.wpcf7-form-control-wrap') || field.parentNode;
          wrap.appendChild(tip);
        });
        if (firstInvalid) {
          e.preventDefault();
          firstInvalid.focus();
        }
      });
      form.addEventListener('input', function (e) {
        var field = e.target;
        if (!field.validity || !field.validity.valid) return;
        field.setAttribute('aria-invalid', 'false');
        var wrap = field.closest('.wpcf7-form-control-wrap') || field.parentNode;
        var tip = wrap.querySelector('.wpcf7-not-valid-tip');
        if (tip) tip.remove();
      });
    });
  }

  // Lottie (replaces wp-bodymovin). The player (/js/lottie.min.js, ~300 KB) and the animation JSON
  // (/lottie/{id}.json) are both fetched the first time a container nears the viewport; it plays when
  // visible and pauses when it leaves (wp-bodymovin autoplay_viewport / autostop_viewport). Hidden tab
  // panes are not intersecting, so their animations start when the tab is opened.
  function initLottie() {
    var containers = document.querySelectorAll('[data-lottie]');
    if (!containers.length) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var cache = {};
    var player = null;
    function getPlayer() {
      if (!player) player = window.lottie ? Promise.resolve(window.lottie) : new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = '/js/lottie.min.js';
        s.onload = function () { resolve(window.lottie); };
        s.onerror = reject;
        document.head.appendChild(s);
      });
      return player;
    }
    function getData(id) {
      if (!cache[id]) cache[id] = fetch('/lottie/' + id + '.json').then(function (r) { return r.json(); });
      return cache[id];
    }
    function load(el) {
      if (el._lottieLoading) return el._lottieLoading;
      el._lottieLoading = Promise.all([getPlayer(), getData(el.dataset.lottie)]).then(function (res) {
        var data = res[1];
        var ph = el.querySelector('[data-lottie-placeholder]');
        if (ph) ph.remove();
        var anim = window.lottie.loadAnimation({
          container: el,
          renderer: 'svg',
          loop: false,
          autoplay: false,
          // each container gets its own copy: lottie mutates the data object
          animationData: JSON.parse(JSON.stringify(data)),
        });
        el._anim = anim;
        if (reduce) anim.goToAndStop(0, true);
        return anim;
      });
      return el._lottieLoading;
    }
    if (!('IntersectionObserver' in window)) {
      containers.forEach(function (el) { load(el).then(function (a) { if (!reduce) a.play(); }); });
      return;
    }
    var preload = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { load(en.target); preload.unobserve(en.target); }
      });
    }, { rootMargin: '300px 0px' });
    var play = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (reduce) return;
        if (en.isIntersecting) load(en.target).then(function (a) { a.play(); });
        else if (en.target._anim) en.target._anim.pause();
      });
    }, { threshold: 0.25 });
    containers.forEach(function (el) {
      // wp-bodymovin autoplay_onload without autoplay_viewport: play once (first time it is in view) and
      // stay on the last frame — never paused.
      if (el.hasAttribute('data-lottie-onload')) {
        var once = new IntersectionObserver(function (entries) {
          if (!entries.some(function (en) { return en.isIntersecting; })) return;
          once.disconnect();
          load(el).then(function (a) { if (!reduce) a.play(); });
        }, { rootMargin: '300px 0px' });
        once.observe(el);
        return;
      }
      preload.observe(el);
      play.observe(el);
    });
  }

  // Animated feature recordings (former GIFs): muted looping <video preload="none" data-inview-video>.
  // Same pattern as Lottie: start loading 300px before the viewport, play while >= 25% visible, pause
  // when out of view. prefers-reduced-motion: never play — the poster (first frame) stays.
  function initVideos() {
    var videos = document.querySelectorAll('video[data-inview-video]');
    if (!videos.length) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    function play(v) {
      if (v.preload !== 'auto') v.preload = 'auto';
      var p = v.play();
      if (p && p.catch) p.catch(function () { /* autoplay blocked: poster stays */ });
    }
    if (!('IntersectionObserver' in window)) {
      videos.forEach(play);
      return;
    }
    var preload = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.preload = 'auto'; preload.unobserve(en.target); }
      });
    }, { rootMargin: '300px 0px' });
    var view = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) play(en.target);
        else en.target.pause();
      });
    }, { threshold: 0.25 });
    videos.forEach(function (v) {
      v.muted = true; // required for autoplay; the attribute alone is not reflected in every browser
      preload.observe(v);
      view.observe(v);
    });
  }

  // YouTube facade: swap the thumbnail link for the privacy-enhanced player on click.
  // stopPropagation: the facade sits inside .feature-link cards whose onclick navigates away.
  function initYouTube() {
    document.querySelectorAll('.js-yt').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var f = document.createElement('iframe');
        f.src = 'https://www.youtube-nocookie.com/embed/' + a.dataset.yt + '?autoplay=1';
        f.width = a.offsetWidth;
        f.height = a.offsetHeight;
        f.title = a.dataset.ytTitle || 'YouTube video';
        f.style.display = 'block';
        f.style.border = '0';
        f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture';
        f.allowFullscreen = true;
        a.replaceWith(f);
      });
    });
  }

  // Feature / release side navigation (theme base.js: menuScrollListeners, menuWinScrollListener,
  // tat.scrollTo, tat.inview). #page-nav sticks (.scrolled) between 96px and the footer (.stop).
  function initPageNav() {
    var nav = document.getElementById('page-nav');
    if (!nav) return;

    var select = nav.querySelector('.js-nav-select');
    if (select) select.addEventListener('change', function () { window.location.href = select.value; });

    // keep the current item visible inside the (scrollable) nav: scroll only when it is below the visible part, so a
    // current item that is already visible (e.g. the 2nd release) does not cut off the items above it
    var current = nav.querySelector('.current-menu-item');
    if (current && current.offsetTop + current.offsetHeight > nav.clientHeight) nav.scrollTop = current.offsetTop - 40;

    function selectAnchor(a) {
      nav.querySelectorAll('.sub-anchor.current-menu-item').forEach(function (li) { li.classList.remove('current-menu-item'); });
      a.parentNode.classList.add('current-menu-item');
    }
    document.querySelectorAll('.js-scroll').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var target = document.getElementById(a.dataset.scrollto);
        if (!target) return;
        e.preventDefault();
        var offset = a.dataset.offset !== undefined ? +a.dataset.offset : 60;
        window.scrollTo({ top: target.getBoundingClientRect().top + window.pageYOffset - offset, behavior: 'smooth' });
        if (history.replaceState) history.replaceState(null, '', '#' + target.id);
        if (a.closest('.sub-anchor')) setTimeout(function () { selectAnchor(a); }, 100);
      });
    });

    // In-view sections: the lowest section overlapping the viewport selects its nav anchor.
    // feature pages: section#subfeature_*
    var sections = Array.prototype.slice.call(document.querySelectorAll('.feature-section[id^="subfeature_"]'));
    var scrollMin = 96;
    var scrollMax = 0;
    function measure() {
      scrollMax = document.body.scrollHeight - window.innerHeight - 467 + (window.innerHeight - (56 + nav.clientHeight));
    }
    measure();
    setTimeout(measure, 1000);
    window.addEventListener('resize', measure);
    var ticking = false;
    function onScroll() {
      ticking = false;
      var y = window.scrollY;
      if (nav.classList.contains('js-moving-nav')) {
        nav.classList.toggle('scrolled', y > scrollMin && (y < scrollMax || nav.classList.contains('scrolled')));
        nav.classList.toggle('stop', y >= scrollMax);
      }
      var vh = window.innerHeight;
      sections.forEach(function (s) {
        var top = s.getBoundingClientRect().top + y;
        if (y > top - vh && y < top + s.offsetHeight) {
          s.classList.add('in-viewport');
          var a = nav.querySelector('.sub-anchor [data-scrollto="' + s.id + '"]');
          if (a) selectAnchor(a);
        }
      });
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
    }, { passive: true });
  }

  // Long code samples collapse behind an "Expand" button (theme base.js codeListener).
  function initCodeExpand() {
    document.querySelectorAll('#page-content pre').forEach(function (pre) {
      if (pre.offsetHeight <= 750) return;
      pre.classList.add('expand');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'expand-button';
      btn.textContent = 'Expand';
      pre.parentNode.insertBefore(btn, pre.nextSibling);
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        pre.classList.remove('expand');
        btn.remove();
      });
    });
  }

  function init() {
    initYouTube();
    initTabs();
    initToggles();
    initDropdowns();
    initSearchToggle();
    initModals();
    initFormValidation();
    initLottie();
    initVideos();
    initPageNav();
    initCodeExpand();
  }

  document.readyState === 'loading'
    ? document.addEventListener('DOMContentLoaded', init)
    : init();
})();
