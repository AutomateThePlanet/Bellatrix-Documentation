/*
 * BELLATRIX docs page behaviour on top of the production layout (interactive.js initPageNav keeps #page-nav in
 * view: class "scrolled" = position:fixed at the theme's top 3.5rem, "stop" = parked at the end of the page).
 *  - the "Jump to" select (narrow screens) navigates on change
 *  - while stuck, the nav's top eases from the production 56px to 24px as the page scrolls, so it never jumps,
 *    and its max-height follows (docs.css), so a tall nav scrolls inside with the same 24px gap
 * Code blocks (copy, "Show more"): codeblock.js. Shared by the C#, Java and JavaScript docs.
 */
(function () {
  'use strict';
  var jump = document.getElementById('page-nav-mobile');
  if (jump) jump.addEventListener('change', function () { window.location.href = jump.value; });

  var nav = document.getElementById('page-nav');
  if (!nav) return;
  var START = 56, END = 24, STICK_AT = 96; // theme top (3.5rem) and initPageNav's scrollMin
  var ticking = false;
  function place() {
    ticking = false;
    var stuck = nav.classList.contains('scrolled') && !nav.classList.contains('stop') && window.matchMedia('(min-width: 80em)').matches;
    if (!stuck) {
      nav.style.removeProperty('top');
      document.documentElement.style.removeProperty('--docs-nav-top');
      return;
    }
    var top = Math.max(END, START - (window.scrollY - STICK_AT));
    nav.style.top = top + 'px';
    document.documentElement.style.setProperty('--docs-nav-top', top + 'px');
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(place); }
  }, { passive: true });
  window.addEventListener('resize', place);
  // initPageNav toggles the classes in its own scroll handler; re-place after it ran
  new MutationObserver(place).observe(nav, { attributes: true, attributeFilter: ['class'] });
  place();
})();
