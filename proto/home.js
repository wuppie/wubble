(() => {
  const clock = document.querySelector('[data-clock]');
  const tick = () => { clock.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Europe/Amsterdam' }).format(new Date()).toUpperCase(); };
  tick(); setInterval(tick, 15000);
  if (!window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const U = () => innerWidth / 1728;

  // marquee: two copies, endless loop; it speeds up and leans with the scroll velocity
  const track = document.querySelector('[data-marquee]');
  const loop = gsap.to(track, { xPercent: -50, duration: 26, ease: 'none', repeat: -1 });
  ScrollTrigger.create({ trigger: '.h-hero', start: 'top top', end: 'bottom top', onUpdate: s => {
    const v = gsap.utils.clamp(-3, 3, s.getVelocity() / 600);
    gsap.to(loop, { timeScale: 1 + Math.abs(v) * 2, duration: .3, overwrite: true }); gsap.to(loop, { timeScale: 1, duration: 1.2, delay: .3 });
    gsap.to(track, { skewX: -v * 4, duration: .4, overwrite: 'auto' }); } });

  // hero entrance: Dees rises, the icons pop in with a spring, the marquee slides in; icons then float and drift with the mouse
  gsap.from('.h-dees', { yPercent: 12, autoAlpha: 0, duration: 1.6, ease: 'expo.out', delay: .1 });
  gsap.from('.h-marquee', { xPercent: 30, autoAlpha: 0, duration: 1.8, ease: 'expo.out', delay: .2 });
  // 'Digitale impact' always fills the screen width exactly: measure at 100px, scale to the width (fonts loaded, every resize)
  const big = document.querySelector('.h-big'), bigSpan = big.querySelector('span');
  const fitBig = () => { big.style.fontSize = '100px'; big.style.fontSize = 100 * document.documentElement.clientWidth / bigSpan.getBoundingClientRect().width + 'px'; };
  fitBig(); document.fonts.ready.then(fitBig); addEventListener('resize', fitBig);
  gsap.from('.h-big', { yPercent: 40, autoAlpha: 0, duration: 1.6, ease: 'expo.out', delay: .15 });
  const model = document.querySelector('.h-dees'), icons = gsap.utils.toArray('[data-float]');
  const HEAD = { y: .25, rx: .17, ry: .17 };
  ScrollTrigger.create({ trigger: '[data-clients]', start: 'top bottom', refreshPriority: -1,   // as on services: gone before the next section's curve shows what is behind it
    onEnter: () => gsap.to(model, { autoAlpha: 0, duration: .5, ease: 'power2.out', overwrite: 'auto' }),
    onLeaveBack: () => gsap.to(model, { autoAlpha: 1, duration: .5, ease: 'power2.out', overwrite: 'auto' }) });   // her head inside the 2060 box (share of the box): hover zone + where the icons fly from
  let floats = [];
  const toCenter = ic => { const m = model.getBoundingClientRect(), r = ic.getBoundingClientRect(), g = gsap.getProperty;
    return { x: m.left + m.width / 2 - (r.left + r.width / 2 - g(ic, 'x')), y: m.top + m.height * HEAD.y - (r.top + r.height / 2 - g(ic, 'y')) }; };
  const killFloats = () => { floats.forEach(f => f.kill()); floats = []; };
  icons.forEach(ic => gsap.set(ic, { ...toCenter(ic), scale: .3, autoAlpha: 0 }));
  // hover = the pointer over her head (an ellipse), not the whole box: the box is wider than the screen, so mouseleave never fired
  const iconsIn = () => { killFloats();
    icons.forEach((ic, i) => gsap.to(ic, { x: 0, y: 0, scale: 1, rotation: 0, autoAlpha: 1, duration: 1.3, ease: 'expo.out', delay: i * .07, overwrite: true, onComplete: () => {
      const r = model.offsetWidth * .018;
      floats.push(gsap.to(ic, { x: r * (i % 2 ? -1 : 1), duration: 2.4 + i * .35, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
      floats.push(gsap.to(ic, { y: -r * 1.3, rotation: i % 2 ? 6 : -6, duration: 1.8 + i * .25, ease: 'sine.inOut', yoyo: true, repeat: -1 })); } })); };
  const iconsOut = () => { killFloats();
    icons.forEach((ic, i) => gsap.to(ic, { ...toCenter(ic), scale: .3, rotation: 0, autoAlpha: 0, duration: .9, ease: 'power3.inOut', delay: i * .04, overwrite: true })); };
  const onHead = e => { const m = model.getBoundingClientRect(), dx = (e.clientX - m.left - m.width / 2) / (m.width * HEAD.rx), dy = (e.clientY - m.top - m.height * HEAD.y) / (m.height * HEAD.ry);
    return dx * dx + dy * dy < 1 && gsap.getProperty(model, 'autoAlpha') > .5; };
  let over = false;
  addEventListener('pointermove', e => { const v = onHead(e); if (v !== over) { over = v; v ? iconsIn() : iconsOut(); } }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => { if (over) { over = false; iconsOut(); } });
  const tilt = model;
  if (matchMedia('(hover: hover)').matches) {
    const rx = gsap.quickTo(tilt, 'rotation', { duration: .9, ease: 'power3.out' }), mx = gsap.quickTo(tilt, 'x', { duration: .9, ease: 'power3.out' });
    addEventListener('pointermove', e => { const nx = e.clientX / innerWidth - .5; rx(nx * 4); mx(nx * innerWidth * .02); }, { passive: true });
  }

  // clients wheel (previous homepage): photos on a big circle over the top; scrolling through the sticky stage turns it,
  // photos grow and straighten near the top, scroll speed adds a lean; on the way in they rise and fan out from the top centre
  (() => {
    const sec = document.querySelector('[data-clients]'), stage = sec.querySelector('.h-clients_stage'), cards = gsap.utils.toArray('[data-client-card]', sec);
    const step = 360 / cards.length, turn = 200;
    let target = 0, angle = 0, lean = 0, intro = 0, introT = 0;
    ScrollTrigger.create({ trigger: sec, start: 'top 85%', end: 'top top', onUpdate: st => { introT = st.progress; } });
    ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', onUpdate: st => { target = -st.progress * turn; } });
    gsap.ticker.add(() => {
      const sr = sec.getBoundingClientRect(); if (sr.top > innerHeight || sr.bottom < 0) return;   // off screen
      angle += (target - angle) * .08; intro += (introT - intro) * .08;
      lean += (((window.lenis && lenis.velocity) || 0) * .35 - lean) * .1;
      const W = stage.clientWidth, H = stage.clientHeight, cw = cards[0].offsetWidth, R = W * .62, cx = W / 2, cy = H * .24 + R;   // top photo at 24% of the screen (was 16%): room above it
      cards.forEach((c, i) => {
        let a = ((i * step + angle) % 360 + 540) % 360 - 180;
        const k = gsap.utils.clamp(0, 1, (intro - Math.abs(a) / 100 * .35) / .65), e = 1 - Math.pow(1 - k, 4);
        a *= .25 + .75 * e;
        const rad = a * Math.PI / 180, near = Math.max(0, Math.cos(rad)), scale = (.72 + .4 * Math.pow(near, 6)) * (.6 + .4 * e);
        const x = cx + R * Math.sin(rad) - cw / 2, y = cy - R * Math.cos(rad) - cw / 2 + (1 - e) * H * .6;
        c.style.opacity = e; c.style.zIndex = Math.round(near * 100);
        c.style.visibility = Math.abs(a) > 100 ? 'hidden' : 'visible';
        c.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) rotate(' + (a + lean * (1 - near)) + 'deg) rotateX(' + (a * .15) + 'deg) scale(' + scale + ')';
      });
    });
  })();

  // About: the hero Dees (same canvas, still fixed) fades back in with the section, whole body, small enough for the gap between text and columns.
  (() => {
    const about = document.querySelector('.h-about'), next = document.querySelector('.h-steps');
    about.classList.add('has-dees'); model.classList.add('hero-zoom-model');   // the is-about styles hang on this class (site.js does not add it on phones)
    let shown = false;
    // .h-about is its own stacking layer: only inside it can she sit between its blue and its text
    const spot = document.createComment('dees'); model.before(spot);
    gsap.ticker.add(() => {
      // she sits in the gap below the text and moves in with the section (so she never covers the text), then stands still where it pins
      const top = about.getBoundingClientRect().top, t = gsap.utils.clamp(0, 1, (innerHeight * .8 - top) / (innerHeight * .5)), e = t * t * (3 - 2 * t);
      const on = t > 0 && next.getBoundingClientRect().top > 0;
      if (on !== shown) { shown = on; model.classList.toggle('is-about', on); on ? about.prepend(model) : spot.after(model); if (!on) model.deesFx = { blur: 0, alpha: innerWidth < 768 ? 1 : scrollY < innerHeight ? 1 - scrollY / innerHeight : 0 }; }   // phones: no hero zoom to restore her afterwards
      if (!on) return;
      model.style.setProperty('--as', .42 * (1.15 - .15 * e)); model.style.setProperty('--ay', top + 30 * U() + 'px');
      model.deesFx = { alpha: e, full: true };   // full: draw down to her feet
    });
  })();

  // about: 19 and 88 count up when the section comes in
  gsap.utils.toArray('[data-count]').forEach(el => { const o = { v: 0 }, to = +el.dataset.count; el.style.width = el.offsetWidth + 'px';   // keep the final width while it counts
    gsap.to(o, { v: to, duration: 2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 80%', once: true }, onUpdate: () => { el.textContent = Math.round(o.v); } }); });

  // staircase: the stage is sticky while the section is held; Dees walks from step to step and climbs up each one, the step she stands on turns blue
  const sec = document.querySelector('[data-steps]'), steps = [...sec.querySelectorAll('.h-step')], climber = sec.querySelector('[data-character="climber"]');
  const SU = () => Math.min(innerWidth / (innerWidth < 768 ? 900 : 1728), innerHeight / 1184);   // phones: taller steps, bigger Dees   // the staircase's own unit (see .h-steps)
  const size = () => climber.setAttribute('data-height', (SU() * 380 / climber.offsetHeight).toFixed(4));   // Dees ~380 tall (was 290; Leroy: a bit bigger)
  size(); addEventListener('resize', size);
  // scroll behaviour of the v2 staircase (index-v2-old.html), without its WebGL background:
  // the steps rise in one after another during the first 15%, Dees walks over the tops from the first step to the middle of the last
  // (hopping up at each gap), every step she reaches turns blue and stays blue, and on the top step she dances
  let target = 0, p = 0, lastStep = -2, enterT = 0, enter = 0;
  ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', invalidateOnRefresh: true, onUpdate: st => { target = st.progress; } });
  // the steps rise while the section scrolls in, so they stand at full height by the time the stage is held
  ScrollTrigger.create({ trigger: sec, start: 'top 85%', end: 'top top', invalidateOnRefresh: true, onUpdate: st => { enterT = st.progress; } });
  const smooth = t => t * t * (3 - 2 * t), clamp = gsap.utils.clamp(0, 1), last = steps.length - 1;
  const full = st => parseFloat(getComputedStyle(st).getPropertyValue('--h')) * SU();
  gsap.ticker.add(() => {
    p += (target - p) * .1; if (Math.abs(target - p) < .0004) p = target;
    enter += (enterT - enter) * .1; if (Math.abs(enterT - enter) < .0004) enter = enterT;
    const cr = climber.getBoundingClientRect(), rects = steps.map(s => s.getBoundingClientRect());
    if (innerWidth < 768) {   // phones: one step per screen, the row slides sideways while the section is held; same heights, same climb
      const q = clamp((p - .05) / .85) * last, k = Math.min(last - 1, Math.floor(q)), f = q - k, s = smooth(clamp((f - .55) / .45));
      const w = steps[0].offsetWidth, stride = w + 24, off = (k + s) * stride, left = rects[0].left - cr.left - (parseFloat(steps[0].style.translate) || 0);
      steps.forEach(st => { st.style.height = full(st) + 'px'; st.style.setProperty('--t', 1); st.style.translate = -off + 'px'; });
      const walk = clamp(f / .55), on = left + w * (.25 + .5 * walk), next = left + w * .25;
      const y0 = rects[k].bottom - cr.top - full(steps[k]), y1 = rects[k + 1].bottom - cr.top - full(steps[k + 1]);
      climber.deesPos = { x: on + (next - on) * s, y: y0 + (y1 - y0) * s - Math.sin(Math.PI * s) * 60, state: p > .93 ? 'dance' : null };
      const at = p > .02 ? k + (s > .5 ? 1 : 0) : -1;
      if (at !== lastStep) { lastStep = at; steps.forEach((el, j) => el.classList.toggle('is-lit', j <= at)); }
      return;
    }
    const xA = rects[0].left - cr.left + rects[0].width * (innerWidth < 768 ? .55 : .3), xB = rects[last].left - cr.left + rects[last].width * .5;
    const x = xA + (xB - xA) * clamp((p - .05) / .85);
    // the first step rises as the section comes in; every next step grows while Dees walks towards it (from the middle of the
    // step she is on to the point where she hops), so it is up just in time
    steps.forEach((st, i) => {
      const from = rects[Math.max(0, i - 1)].left - cr.left + rects[Math.max(0, i - 1)].width * .3, to = i ? rects[i - 1].right - cr.left - rects[i - 1].width * .18 : 0;
      const t = i ? smooth(clamp((x - from) / Math.max(1, to - from))) : smooth(clamp(enter));
      st.style.height = full(st) * (.15 + .85 * t) + 'px'; st.style.setProperty('--t', t);
    });
    let i = 0; while (i < last && x > rects[i].right - cr.left) i++;
    let y = rects[i].top - cr.top;
    if (i < last) { const gapL = rects[i].right - cr.left - rects[i].width * .18, gapR = rects[i + 1].left - cr.left + rects[i + 1].width * .05;   // hop up onto the next step
      if (x > gapL) { const s2 = smooth(clamp((x - gapL) / (gapR - gapL))); y = rects[i].top + (rects[i + 1].top - rects[i].top) * s2 - cr.top - Math.sin(Math.PI * s2) * 70 * SU(); } }
    if (i > 0 && x < rects[i].left - cr.left + rects[i].width * .05 && x > rects[i - 1].right - cr.left) y = rects[i].top - cr.top;
    climber.deesPos = { x, y, state: p > .93 ? 'dance' : null };
    const at = p > .02 ? i : -1;
    if (at !== lastStep) { lastStep = at; steps.forEach((s, k) => s.classList.toggle('is-lit', k <= at)); }
  });
})();
