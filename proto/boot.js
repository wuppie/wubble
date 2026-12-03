/* Loads the prototype's CSS + JS literally, in the prototype's own order (route A). Base = folder of this file. */
(() => {
  const base = document.currentScript.src.replace(/[^/]*$/, '');
  const css = n => new Promise(r => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = /^https:/.test(n) ? n : base + n; l.onload = l.onerror = r; document.head.appendChild(l); });
  const js = n => new Promise(r => { const s = document.createElement('script'); s.async = false; s.src = base + n; s.onload = s.onerror = r; document.body.appendChild(s); });
  // start the heavy downloads at once (same URLs the loaders ask for later)
  const hint = (rel, href, as) => { const l = document.createElement('link'); l.rel = rel; if (as) l.as = as; l.crossOrigin = 'anonymous'; l.href = href; document.head.appendChild(l); };
  const h3d = document.querySelector('[data-character="hero"]');
  if (h3d) { ['data-model', 'data-anim-idle', 'data-anim-preload'].forEach(a => h3d.getAttribute(a) && hint('preload', h3d.getAttribute(a), 'fetch')); hint('modulepreload', 'https://esm.sh/three@0.186.1'); }
  const pre = js('preload.js');
  // prototype <head>: Inter (opsz 14..32) from Google Fonts
  [['preconnect','https://fonts.googleapis.com'],['preconnect','https://fonts.gstatic.com','anonymous']].forEach(([r,h,c]) => { const l = document.createElement('link'); l.rel = r; l.href = h; if (c) l.crossOrigin = c; document.head.appendChild(l); });
  // extra/combo classes travel as data-cls (Webflow cannot set them on build)
  document.querySelectorAll('[data-cls]').forEach(e => e.classList.add(...e.dataset.cls.split(' ')));
  // Webflow drops data-* on image elements: restore the poster marker (hides the poster once the 3D model shows)
  document.querySelectorAll('[data-character] > img').forEach(i => i.setAttribute('data-character-poster', ''));
  const has = s => document.querySelector(s);
  const page = has('.v3-services') ? 'services' : has('.ab-cloth') ? 'about' : has('.sv-process') ? 'service' : 'home';
  if (page === 'service' && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.classList.add('js-reveal');
  Promise.all(['https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,500;14..32,600;14..32,700&display=swap', page + '.css', 'footer.css', 'overlay.css', 'wf-patch.css'].map(css)).then(() => document.fonts && document.fonts.ready).then(async () => {
    window.__deesCss = true;
    if (page === 'about' || page === 'service') await new Promise(r => { const s = document.createElement('script'); s.src = base + 'build.js'; s.dataset.base = base; s.onload = s.onerror = r; document.body.appendChild(s); });
    // Webflow image elements cannot point at external URLs: the prototype's picsum placeholders are set here (same URLs as index.html)
    ['zen','plus','gamma','wijchen','sticky','foedsie','euromaxx','pyra','zen2','plus2','gamma2','wijchen2','sticky2','foedsie2'].forEach((k, i) => { const im = document.querySelectorAll('.h-wheel_card img')[i]; if (im) im.src = 'https://picsum.photos/seed/dees-' + k + '/480/480'; });
    // the prototype's service page has no footer stagger
    if (page === 'service') document.querySelectorAll('.v3-footer_top, .v3-footer_bottom, .footer_legal').forEach(e => e.removeAttribute('data-stagger'));
    // btn-hover is `defer` in the prototype, so it runs last: overlay.js buttons must exist
    await pre;
    await Promise.all(['site.js', 'footer.js', page + '.js', 'overlay.js', 'btn-hover.js', 'transition.js'].map(js));   // parallel download, run in order
    const mods = [import(base + 'character.js')];
    if (page === 'about') mods.push(import(base + 'cloth.js'));
    Promise.allSettled(mods).then(() => { window.__deesScripts = true; });
  });
})();
