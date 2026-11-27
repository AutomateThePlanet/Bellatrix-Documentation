/*
 * BELLATRIX docs page behaviour, same as the bellatrix.solutions /agent/ docs (AgentDocsPage.astro):
 *  - in-page anchors in the sidebar: the section nearest the top of the viewport gets the arrow
 *  - a copy button on every code block
 *  - the "Jump to" select (narrow screens) navigates on change
 *  - the sidebar scrolls the current page into view
 */
(function () {
  'use strict';
  var links = Array.prototype.slice.call(document.querySelectorAll('.bx2-docs-anchors a[data-anchor]'));
  var secs = links.map(function (a) { return document.getElementById(a.getAttribute('data-anchor')); });
  function mark() {
    var cur = 0;
    secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= 140) cur = i; });
    links.forEach(function (a, i) { if (i === cur) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
  }
  if (links.length) {
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; mark(); }); }
    }, { passive: true });
    mark();
  }

  function addCopy(host, text) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bx2-copy';
    btn.setAttribute('aria-label', 'Copy code');
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11v14z"/></svg><span class="bx2-copy-status" role="status" aria-live="polite"></span>';
    host.appendChild(btn);
    btn.addEventListener('click', function () {
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(text()).then(function () {
        btn.classList.add('is-copied');
        btn.querySelector('.bx2-copy-status').textContent = 'Copied';
        setTimeout(function () { btn.classList.remove('is-copied'); btn.querySelector('.bx2-copy-status').textContent = ''; }, 2000);
      });
    });
  }
  document.querySelectorAll('.docs-content pre').forEach(function (pre) {
    if (pre.parentNode.classList.contains('bx2-code-wrap')) return;
    var wrap = document.createElement('div');
    wrap.className = 'bx2-code-wrap';
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(pre);
    addCopy(wrap, function () { return pre.textContent.replace(/\r\n?/g, '\n').replace(/\n$/, ''); });
  });

  var jump = document.getElementById('page-nav-mobile');
  if (jump) jump.addEventListener('change', function () { window.location.href = jump.value; });

  var current = document.querySelector('.docs-nav a[aria-current="page"]');
  var inner = document.querySelector('.bx2-docs-aside-inner');
  if (current && inner && inner.scrollHeight > inner.clientHeight) {
    inner.scrollTop = Math.max(0, current.offsetTop - inner.clientHeight / 3);
  }
})();
