/* Loads the prototype's CSS + JS literally, in the prototype's own order (route A). Base = folder of this file. */
(() => {
  const base = document.currentScript.src.replace(/[^/]*$/, '');
  const css = n => new Promise(r => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = base + n; l.onload = l.onerror = r; document.head.appendChild(l); });
  const js = n => new Promise(r => { const s = document.createElement('script'); s.src = base + n; s.onload = s.onerror = r; document.body.appendChild(s); });
  Promise.all(['home.css', 'footer.css', 'overlay.css'].map(css)).then(() => document.fonts && document.fonts.ready).then(async () => {
    window.__deesCss = true;
    for (const n of ['btn-hover.js', 'site.js', 'footer.js', 'home.js', 'overlay.js']) await js(n);
    import(base + 'character.js');
  });
})();
