/* Page transition "curtain" (after interlude.crnacura.workers.dev/transitions/curtain, Codrops): on an internal link a green panel rises from
   the bottom while the page drifts up and fades; it stays while the next page loads, then carries on off the top as the new page rises in.
   Browser back/forward: the reveal runs top to bottom. The panel is html::before (overlay.css), so the inline script in <head> can paint it
   before the first frame. The page moves with `top`, never a transform: a transform would drag the fixed hero model and the pins along. */
(() => {
  const root = document.documentElement, KEY = 'curtain', time = 1000;
  const count = () => { window.__deesCount && window.__deesCount.drop(); window.__deesCount = null; };
  const clear = () => root.classList.remove('is-curtain', 'is-leaving', 'is-opening', 'is-back', 'no-foot');
  // the sticky footer lies under the page: hide it while the page fades, unless it is in view
  const foot = () => { const p = document.querySelector('.s-page'); root.classList.toggle('no-foot', !!p && p.getBoundingClientRect().bottom >= innerHeight); };
  const store = on => { try { on ? sessionStorage.setItem(KEY, '1') : sessionStorage.removeItem(KEY); } catch (e) {} };
  if (root.classList.contains('is-curtain')) {
    store(false);
    const model = new Promise(r => document.querySelector('[data-character="hero"]') ? addEventListener('dees:hero-warm', r, { once: true }) : r());   // stay covered until the hero model can be drawn
    Promise.race([Promise.all([document.fonts.ready, model]), new Promise(r => setTimeout(r, 6000))]).then(() => { window.__deesCount && window.__deesCount.done(); foot(); root.classList.add('is-opening'); setTimeout(() => { clear(); window.ScrollTrigger && ScrollTrigger.refresh(); }, time + 50); });   // the page slid in with `top`: pins measured meanwhile start too late and jump
  }
  let going = false;
  addEventListener('pageshow', e => { if (!e.persisted) return; going = false; store(false); count(); clear(); window.lenis && lenis.start(); });   // back/forward cache: never come back covered
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || going || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download')) return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || /\.[a-z0-9]+$/i.test(u.pathname) ||(u.pathname === location.pathname && u.hash)) return;
    e.preventDefault(); going = true; window.lenis && lenis.stop(); store(true);
    foot(); root.classList.add('is-leaving'); window.__deesCount = window.__deesCounter(0);
    setTimeout(() => { location.href = u.href; }, time);
  });
})();
