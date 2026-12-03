/* Page preloader: hard loads only (page switches keep the curtain). Counter + the idle hero model centred (character.js sees
   [data-preloader]), then dees:preloader-exit moves/zooms that same canvas into the hero. Waits for CSS/scripts, fonts, images,
   every clip and every figure's shader warm-up. */
(() => {
  const root = document.documentElement, hero = document.querySelector('[data-character="hero"]');
  const done = () => root.classList.remove('is-preload');
  if (!hero || root.classList.contains('is-curtain') || matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
  const el = document.createElement('div');
  el.setAttribute('data-preloader', ''); el.setAttribute('role', 'status'); el.setAttribute('aria-label', 'Loading');
  // layout after foyer-loader: asterisk ( frame ) percent
  const F = 'var(--f)', paren = flip => `<svg viewBox="0 0 68 224" style="height:${F};margin:0 calc(${F}*.08);${flip ? 'transform:scaleX(-1)' : ''}"><path d="M38 0H68C45 33 33 71 33 112S45 191 68 224H38C13 191 0 153 0 112S13 33 38 0Z"/></svg>`;
  el.style.cssText = '--f:min(24vw,200px);position:fixed;inset:0;z-index:999;background:#0d0d0d;color:#f4f3ef;fill:#f4f3ef';
  const side = 'position:absolute;top:50%;display:flex;align-items:center;transform:translateY(-50%)';
  el.innerHTML = `<div style="${side};right:calc(50% + ${F}/2)"><svg viewBox="-50 -50 100 100" style="width:calc(${F}*.38);margin-right:calc(${F}*.08)">${[0, 60, 120, 180, 240, 300].map(d => `<path d="M-6 0L-11-48H11L6 0Z" transform="rotate(${d})"/>`).join('')}</svg>${paren()}</div>
    <div data-preloader-frame style="position:absolute;left:calc(50% - ${F}/2);top:calc(50% - ${F}/2);width:${F};height:${F};background:#001be5;border-radius:4px"></div>
    <div style="${side};left:calc(50% + ${F}/2)">${paren(true)}<span style="margin-left:calc(${F}*.08);font:600 max(14px,calc(${F}*.15))/1 Inter,sans-serif;font-variant-numeric:tabular-nums;min-width:3.2em">0%</span></div>`;
  const count = el.querySelector('span');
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
    count.textContent = Math.round(shown) + '%';
  }, 40);
  // shortcut: hard cap of 30 s so a stalled asset never traps the visitor
  Promise.race([Promise.all(jobs), new Promise(r => setTimeout(r, 30000))])
    .then(() => new Promise(r => setTimeout(r, Math.max(500, 1800 - (performance.now() - t0)))))
    .then(() => {
      clearInterval(tick); count.textContent = '100%';
      el.querySelector('[data-preloader-frame]').style.visibility = 'hidden';   // the canvas carries the frame from here
      scrollTo(0, 0);
      window.__deesPreloaderDone = true; dispatchEvent(new CustomEvent('dees:preloader-exit'));
      el.style.transition = 'opacity .9s ease .2s'; el.style.opacity = '0'; el.style.pointerEvents = 'none';
      setTimeout(() => { el.remove(); removeEventListener('wheel', stop, opt); removeEventListener('touchmove', stop, opt); window.ScrollTrigger && ScrollTrigger.refresh(); }, 1500);
    });
})();
