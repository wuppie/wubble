/* Loads the prototype's CSS + JS literally, in the prototype's own order (route A). Base = folder of this file. */
(() => {
  const base = document.currentScript.src.replace(/[^/]*$/, '');
  const css = n => new Promise(r => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = /^https:/.test(n) ? n : base + n; l.onload = l.onerror = r; document.head.appendChild(l); });
  const js = n => new Promise(r => { const s = document.createElement('script'); s.async = false; s.src = base + n; s.onload = s.onerror = r; document.body.appendChild(s); });
  // start the heavy downloads at once (same URLs the loaders ask for later)
  const hint = (rel, href, as) => { const l = document.createElement('link'); l.rel = rel; if (as) l.as = as; l.crossOrigin = 'anonymous'; l.href = href; document.head.appendChild(l); };
  // Draco copy of the studio model with smaller textures; remove this line to go back
  document.querySelectorAll('[data-model*="studio-v12.glb"]').forEach(e => e.setAttribute('data-model', base.replace(/proto\/$/, 'models/') + 'dees-model-studio-v12-draco-lite.glb'));
  const h3d = document.querySelector('[data-character="hero"]');
  if (h3d) { ['data-model', 'data-anim-idle', 'data-anim-preload'].forEach(a => h3d.getAttribute(a) && hint('preload', h3d.getAttribute(a), 'fetch')); hint('modulepreload', 'https://esm.sh/three@0.186.1');
    // 3D code + Draco decoder download alongside CSS/fonts/scripts (character.js still runs after them)
    hint('modulepreload', base + 'character.js');
    ['loaders/FBXLoader', 'utils/SkeletonUtils', 'loaders/GLTFLoader', 'environments/RoomEnvironment', 'loaders/DRACOLoader', 'geometries/RoundedBoxGeometry'].forEach(m => hint('modulepreload', 'https://esm.sh/three@0.186.1/examples/jsm/' + m + '.js'));
    ['draco_wasm_wrapper.js', 'draco_decoder.wasm'].forEach(f => hint('preload', 'https://www.gstatic.com/draco/versioned/decoders/1.5.7/' + f, 'fetch')); }
  const pre = js('preload.js');
  // counter on the green page-transition curtain (preloader style). On <html>: body is still hidden on arrival.
  window.__deesCounter = (from) => {
    const el = document.createElement('div'); el.setAttribute('aria-hidden', 'true');
    el.style.cssText = '--f:min(24vw,200px);position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;gap:calc(var(--f)*.1);pointer-events:none;color:#001be5;fill:#001be5;opacity:0;transition:opacity .35s';
    const paren = flip => `<svg viewBox="0 0 68 224" style="height:var(--f);${flip ? 'transform:scaleX(-1)' : ''}"><path d="M38 0H68C45 33 33 71 33 112S45 191 68 224H38C13 191 0 153 0 112S13 33 38 0Z"/></svg>`;
    el.innerHTML = `<svg viewBox="-50 -50 100 100" style="width:calc(var(--f)*.38)">${[0, 60, 120, 180, 240, 300].map(d => `<path d="M-6 0L-11-48H11L6 0Z" transform="rotate(${d})"/>`).join('')}</svg>${paren()}<span style="min-width:3.2em;text-align:center;font:600 calc(var(--f)*.2)/1 Inter,sans-serif;font-variant-numeric:tabular-nums">${from}%</span>${paren(true)}`;
    document.documentElement.appendChild(el);
    const n = el.querySelector('span'); let v = from, goal = from < 50 ? 50 : 99;
    const t = setInterval(() => { v += (goal - v) * (goal === 100 ? .4 : .08); n.textContent = Math.round(v) + '%'; }, 40);
    requestAnimationFrame(() => { el.style.opacity = '1'; });
    return { done() { goal = 100; setTimeout(() => { el.style.opacity = '0'; setTimeout(() => { clearInterval(t); el.remove(); }, 400); }, 250); }, drop() { clearInterval(t); el.remove(); } };
  };
  if (document.documentElement.classList.contains('is-curtain')) window.__deesCount = window.__deesCounter(50);
  // prototype <head>: Inter (opsz 14..32) from Google Fonts
  [['preconnect','https://fonts.googleapis.com'],['preconnect','https://fonts.gstatic.com','anonymous']].forEach(([r,h,c]) => { const l = document.createElement('link'); l.rel = r; l.href = h; if (c) l.crossOrigin = c; document.head.appendChild(l); });
  // extra/combo classes travel as data-cls (Webflow cannot set them on build)
  document.querySelectorAll('[data-cls]').forEach(e => e.classList.add(...e.dataset.cls.split(' ')));
  // Webflow drops data-* on image elements: restore the poster marker (hides the poster once the 3D model shows)
  document.querySelectorAll('[data-character] > img').forEach(i => i.setAttribute('data-character-poster', ''));
  const has = s => document.querySelector(s);
  const page = has('.v3-services') ? 'services' : has('.ab-cloth') ? 'about' : has('.sv-process') ? 'service' : 'home';
  if (page === 'service' && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.classList.add('js-reveal');
  Promise.all(['https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,500;14..32,600;14..32,700&display=swap', page + '.css', 'footer.css', 'overlay.css', 'wf-patch.css', 'mobile.css'].map(css)).then(() => document.fonts && document.fonts.ready).then(async () => {
    window.__deesCss = true;
    if (page === 'about' || page === 'service') await new Promise(r => { const s = document.createElement('script'); s.src = base + 'build.js'; s.dataset.base = base; s.onload = s.onerror = r; document.body.appendChild(s); });
    // Webflow image elements cannot point at external URLs: the prototype's picsum placeholders are set here (same URLs as index.html), only on images without an own asset
    ['zen','plus','gamma','wijchen','sticky','foedsie','euromaxx','pyra','zen2','plus2','gamma2','wijchen2','sticky2','foedsie2'].forEach((k, i) => { const im = document.querySelectorAll('.h-wheel_card img')[i]; if (im && /^$|\/placeholder\.[\w.]*svg/.test(im.getAttribute('src') || '')) im.src = 'https://picsum.photos/seed/dees-' + k + '/480/480'; });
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
