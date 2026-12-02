/* Footer stickers (matter.js), shared by services.html and service.html (index.html has its own copy in its page script).
   The stickers drop in once the footer is being uncovered and can be pushed with the mouse; padded static walls around
   the title, texts and buttons keep them off the copy. Needs GSAP + ScrollTrigger + Matter. */
(() => {
  const foot = document.querySelector('footer[data-curve]'), scene = foot && foot.querySelector('.footer_scene');
  // shortcut: for now 10x the green asterisk (Leroy 2026-11-26) instead of the [data-particle-src] stickers; back to those when the new icon set is chosen
  const srcs = scene ? Array(10).fill('https://cdn.prod.website-files.com/6b0fb849ee89abb7bbcc3cbf/6b10129333a78180fb91082e_asterisk-green.svg') : [];
  if (!window.Matter || !window.gsap || !window.ScrollTrigger || !srcs.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const { Engine, Bodies, Body, Composite } = Matter;
  const engine = Engine.create(); engine.gravity.y = 1;
  const layer = document.createElement('div'); layer.className = 'footer_physics'; scene.appendChild(layer);
  let walls = [], items = [], pusher = null, started = false;
  const rel = el => { const a = el.getBoundingClientRect(), f = foot.getBoundingClientRect(); return { x: a.left - f.left, y: a.top - f.top, w: a.width, h: a.height }; };
  const buildWalls = () => {
    Composite.remove(engine.world, walls); walls = [];
    const w = foot.clientWidth, hh = foot.clientHeight, t = 200, pad = Math.max(18, w * .014);
    walls.push(Bodies.rectangle(w / 2, hh + t / 2, w * 2, t, { isStatic: true }),
               Bodies.rectangle(-t / 2, hh / 2, t, hh * 4, { isStatic: true }), Bodies.rectangle(w + t / 2, hh / 2, t, hh * 4, { isStatic: true }));
    foot.querySelectorAll('.footer_title, .footer_lead, .footer_label, .footer_time, .footer_social > *, .footer_bottom > .button, .footer_legal > *').forEach(el => {
      const b = rel(el); if (!b.w) return;
      walls.push(Bodies.rectangle(b.x + b.w / 2, b.y + b.h / 2, b.w + pad * 2, b.h + pad * 2, { isStatic: true, chamfer: { radius: pad } }));
    });
    Composite.add(engine.world, walls);
  };
  const spawn = () => {
    if (started) return; started = true; buildWalls();
    const w = foot.clientWidth, size = Math.max(64, w * .055);
    srcs.forEach((src, i) => {
      const el = new Image(); el.src = src; el.alt = ''; el.style.width = el.style.height = size + 'px'; layer.appendChild(el);
      const b = Bodies.rectangle(w * (.08 + Math.random() * .84), -size * (1 + i * .9), size * .86, size * .86,
        { restitution: .45, friction: .15, frictionAir: .012, density: .002, chamfer: { radius: size * .22 }, angle: Math.random() * Math.PI * 2 });
      items.push({ b, el, size }); Composite.add(engine.world, b);
    });
    pusher = Bodies.circle(-999, -999, size * .7, { isStatic: true }); Composite.add(engine.world, pusher);
  };
  // the page sheet scrolls away over the sticky footer: drop them in when its bottom is a little over halfway up
  ScrollTrigger.create({ trigger: [...document.querySelectorAll('[data-stack]')].pop(), start: 'bottom 55%', refreshPriority: -1, onEnter: spawn });
  let last = null;
  foot.addEventListener('pointermove', e => {
    if (!pusher) return; const f = foot.getBoundingClientRect(), x = e.clientX - f.left, y = e.clientY - f.top;
    Body.setPosition(pusher, { x, y });
    if (last) items.forEach(({ b }) => { const dx = b.position.x - x, dy = b.position.y - y, d = Math.hypot(dx, dy);
      if (d < pusher.circleRadius * 2.2) Body.applyForce(b, b.position, { x: (e.clientX - last.x) * .0009 * b.mass, y: ((e.clientY - last.y) * .0009 - .002) * b.mass }); });
    last = { x: e.clientX, y: e.clientY };
  });
  foot.addEventListener('pointerleave', () => { if (pusher) Body.setPosition(pusher, { x: -999, y: -999 }); last = null; });
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => started && buildWalls(), 200); });
  gsap.ticker.add((time, dt) => {
    if (!started) return;
    Engine.update(engine, Math.min(dt, 33));
    items.forEach(({ b, el, size }) => { el.style.transform = 'translate(' + (b.position.x - size / 2) + 'px,' + (b.position.y - size / 2) + 'px) rotate(' + b.angle + 'rad)'; });
  });
})();
