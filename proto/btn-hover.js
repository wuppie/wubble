/* Button hover (all pages): a green fill (white on green buttons) grows from where the cursor enters (and shrinks to where it leaves),
   the label rolls up letter by letter into blue text, and the button leans toward the cursor (magnetic).
   Colours come from --green / --blue on :root, so blue, green and white buttons all stay visible. Mouse only; off for reduced motion. */
(() => {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const SEL = '.button, .v3-btn, .h-btn, .v3-footer_social a, .s-footer_social a, .footer_social a, .h-menu, .ov-menu-btn, .ov-close, .ov-pill, .ov-send';   // overlay.js runs before this deferred script, so its buttons exist
  const root = getComputedStyle(document.documentElement), GREEN = root.getPropertyValue('--green').trim() || '#0fea59', BLUE = root.getPropertyValue('--blue').trim() || '#001be5';
  const ROLL ='cubic-bezier(.7,0,.2,1)', OUT = 'cubic-bezier(.19,1,.22,1)';
  document.head.insertAdjacentHTML('beforeend', `<style>
.bh { overflow: hidden; isolation: isolate; transition: none !important; will-change: transform; }
.bh-fill { position: absolute; z-index: -1; border-radius: 50%; background: var(--bh-fg); pointer-events: none; transform: translate(-50%, -50%) scale(0); transition: transform .7s ${OUT}; }
.bh.is-in .bh-fill { transform: translate(-50%, -50%) scale(1); }
.bh-l { display: inline-block; overflow: hidden; white-space: pre; vertical-align: top; padding: .08em 0; margin: -.08em 0; }
.bh-l > span { display: inline-block; text-shadow: 0 1.3em var(--bh-bg); transition: transform .55s ${ROLL}; transition-delay: calc(var(--i) * 14ms); }
.bh.is-in .bh-l > span { transform: translateY(-1.3em); }
</style>`);

  document.querySelectorAll(SEL).forEach(b => {
    // never a blue fill (it vanishes on the blue sections; Leroy): fill green, a green button fills white; text always blue
    const [cr, cg] = getComputedStyle(b).backgroundColor.match(/\d+/g).map(Number), isGreen = cg > 180 && cr < 120;
    b.style.setProperty('--bh-fg', isGreen ? '#fff' : GREEN);
    b.style.setProperty('--bh-bg', BLUE);
    b.classList.add('bh');
    if (getComputedStyle(b).position === 'static') b.style.position = 'relative';   // the fill needs a positioned parent; fixed/absolute buttons keep theirs
    [...b.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()).forEach(n => {
      const l = document.createElement('span'); l.className = 'bh-l'; l.setAttribute('aria-label', n.textContent.trim());
      [...n.textContent.trim()].forEach((c, i) => { const s = document.createElement('span'); s.textContent = c; s.style.setProperty('--i', i); s.setAttribute('aria-hidden', 'true'); l.append(s); });
      n.replaceWith(l);
    });
    const fill = document.createElement('span'); fill.className = 'bh-fill'; b.prepend(fill);
    const at = e => { const r = b.getBoundingClientRect(), d = Math.hypot(r.width, r.height) * 2.1;
      Object.assign(fill.style, { left: e.clientX - r.left + 'px', top: e.clientY - r.top + 'px', width: d + 'px', height: d + 'px' }); };
    const g = window.gsap, mx = g && g.quickTo(b, 'x', { duration: .5, ease: 'power3' }), my = g && g.quickTo(b, 'y', { duration: .5, ease: 'power3' });
    b.addEventListener('mouseenter', e => { at(e); b.classList.add('is-in'); });
    b.addEventListener('mousemove', e => { if (!mx) return; const r = b.getBoundingClientRect();
      mx((e.clientX - r.left - r.width / 2) * .22); my((e.clientY - r.top - r.height / 2) * .3); });
    b.addEventListener('mouseleave', e => { at(e); b.classList.remove('is-in');
      if (g) g.to(b, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, .4)', overwrite: true }); });
  });
})();
