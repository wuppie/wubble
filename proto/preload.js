/* Page preloader: hard loads only (page switches keep the curtain). Counter + the idle hero model centred (character.js sees
   [data-preloader]), then dees:preloader-exit moves/zooms that same canvas into the hero. Waits for CSS/scripts, fonts, images,
   every clip and every figure's shader warm-up. */
(() => {
  const root = document.documentElement, hero = document.querySelector('[data-character="hero"]');
  const done = () => root.classList.remove('is-preload');
  if (!hero || root.classList.contains('is-curtain') || matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
  const el = document.createElement('div');
  el.setAttribute('data-preloader', ''); el.setAttribute('role', 'status'); el.setAttribute('aria-label', 'Loading');
  el.style.cssText = 'position:fixed;inset:0;z-index:999;background:#001be5;color:#0fea59;display:flex;align-items:flex-end;justify-content:flex-end;padding:4vw;font:600 clamp(48px,9vw,140px)/1 Inter,sans-serif;font-variant-numeric:tabular-nums';
  el.textContent = '0';
  document.body.appendChild(el); done();
  history.scrollRestoration = 'manual'; scrollTo(0, 0);
  const stop = e => e.preventDefault(), opt = { passive: false };
  addEventListener('wheel', stop, opt); addEventListener('touchmove', stop, opt);

  let total = 0, ready = 0, model = 0, warm = 0;
  const track = p => { total++; return Promise.resolve(p).catch(() => {}).then(() => { ready++; }); };
  const when = test => new Promise(r => { const t = () => test() ? r() : setTimeout(t, 50); t(); });
  addEventListener('dees:char-progress', e => { model = e.detail.p; });
  addEventListener('dees:warm', () => { warm++; });
  const figures = [...document.querySelectorAll('[data-character]')];
  const clips = new Set(figures.flatMap(e => [...e.attributes].filter(a => /^data-anim-/.test(a.name)).map(a => a.value)));
  const jobs = [
    track(when(() => window.__deesScripts).then(() => document.fonts.ready)),
    ...[...document.images].map(i => { i.loading = 'eager'; return track(i.decode()); }),
    ...[...clips].map(u => track(fetch(u).then(r => r.blob()))),
    ...figures.map((_, i) => track(when(() => warm > i)))
  ];
  let shown = 0;
  const t0 = performance.now();
  const tick = setInterval(() => {
    shown += (Math.floor(Math.min((ready / total) * .5 + model * .5, .99) * 100) - shown) * .25;
    el.textContent = Math.round(shown);
  }, 40);
  // shortcut: hard cap of 30 s so a stalled asset never traps the visitor
  Promise.race([Promise.all(jobs), new Promise(r => setTimeout(r, 30000))])
    .then(() => new Promise(r => setTimeout(r, Math.max(500, 1800 - (performance.now() - t0)))))
    .then(() => {
      clearInterval(tick); el.textContent = '100';
      scrollTo(0, 0);
      window.__deesPreloaderDone = true; dispatchEvent(new CustomEvent('dees:preloader-exit'));
      el.style.transition = 'opacity .9s ease .2s'; el.style.opacity = '0'; el.style.pointerEvents = 'none';
      setTimeout(() => { el.remove(); removeEventListener('wheel', stop, opt); removeEventListener('touchmove', stop, opt); window.ScrollTrigger && ScrollTrigger.refresh(); }, 1500);
    });
})();
