(() => {
  const clock = document.querySelector('[data-clock]');
  const tick = () => { clock.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Europe/Amsterdam' }).format(new Date()).toUpperCase(); };
  tick(); setInterval(tick, 15000);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // the fixed Dees is only needed until How we work covers her (she must not show through further down or above the footer)
  if (innerWidth >= 768) ScrollTrigger.create({ trigger: '.s-how', start: 'top bottom', refreshPriority: -1,   // fade her out as soon as How we work comes in, so the curve above it is one clean shape
    onEnter: () => gsap.to('.v3-hero_dees', { autoAlpha: 0, duration: .5, ease: 'power2.out', overwrite: true }),
    onLeaveBack: () => gsap.to('.v3-hero_dees', { autoAlpha: 1, duration: .5, ease: 'power2.out', overwrite: true }) });

  // hero Dees leans a little towards the mouse (rotate + shift, eased)
  const tilt = document.querySelector('[data-hero-tilt]');
  if (tilt && matchMedia('(hover: hover)').matches) {
    const rx = gsap.quickTo(tilt, 'rotation', { duration: .9, ease: 'power3.out' }), mx = gsap.quickTo(tilt, 'x', { duration: .9, ease: 'power3.out' }), my = gsap.quickTo(tilt, 'y', { duration: .9, ease: 'power3.out' });
    addEventListener('pointermove', e => { const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5; rx(nx * 4); mx(nx * innerWidth * .02); my(ny * innerHeight * .015); }, { passive: true });
  }

  // footer stickers: footer.js (shared with service.html)

  if (innerWidth >= 768) {   // phones: the cards are simply stacked (no pin, no sideways scroll)
  // Locomotive-style scroll motion (scrubbed with the scroll):
  // cards rise in from below, each at its own speed (further right = starts lower), so they arrive staggered
  gsap.utils.toArray('.v3-card').forEach((c, i) => gsap.fromTo(c, { y: () => innerHeight * (.22 + i * .09), rotation: 1.5 + i * .6 }, { y: 0, rotation: 0, ease: 'none',
    scrollTrigger: { trigger: '.v3-cards', start: 'top bottom', end: 'top 35%', scrub: 1.2, invalidateOnRefresh: true } }));

  // the cards stick and scroll sideways 1:1 with the page, hold a moment on the last one, then let go
  const row = document.querySelector('[data-drag]'), stage = row.parentElement, track = stage.parentElement, MOVE = .85;   // the last 15% is the hold
  track.classList.add('is-pinned');
  const dist = () => Math.max(1, stage.getBoundingClientRect().left + row.offsetWidth - document.documentElement.clientWidth);
  const size = () => { track.style.height = stage.offsetHeight + dist() / MOVE + 'px'; };
  size(); ScrollTrigger.addEventListener('refreshInit', size);
  const cardsTl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: track, scrub: true, start: 'top top', end: 'bottom bottom', invalidateOnRefresh: true,
    onToggle: t => track.classList.toggle('is-done', t.progress === 1), onRefresh: t => track.classList.toggle('is-done', t.progress === 1) } });
  cardsTl.to(row, { x: () => -dist(), duration: MOVE }).to({}, { duration: 1 - MOVE });
  const pin = cardsTl.scrollTrigger, goTo = (y, o) => lenis.scrollTo(gsap.utils.clamp(pin.start, pin.end, y), o);
  // drag with the mouse = the same movement; a drag never counts as a click
  let down = false, sx = 0, sy = 0, moved = false;
  row.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; moved = false; if (!pin.isActive) return; down = true; sx = e.clientX; sy = scrollY; row.classList.add('is-drag'); });
  addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; if (moved) goTo(sy - dx, { immediate: true }); });
  addEventListener('pointerup', () => { down = false; row.classList.remove('is-drag'); });
  row.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } }, true);
  row.addEventListener('dragstart', e => e.preventDefault());
  // keyboard: tabbing to a card brings it into view
  row.addEventListener('focusin', e => { const c = e.target.closest('.v3-card'); if (c && c.matches(':focus-visible')) goTo(pin.start + Math.min(dist(), c.offsetLeft - row.querySelector('.v3-card').offsetLeft)); });

  }

  if (innerWidth < 768) gsap.utils.toArray('.s-step').forEach(el => gsap.from(el, { y: 60, autoAlpha: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } }));   // phones: stacked, each rises in

  if (innerWidth < 768) gsap.utils.toArray('.v3-card').forEach((c, i) => gsap.fromTo(c, { y: 140, x: i % 2 ? 40 : -40, rotation: i % 2 ? 5 : -5, autoAlpha: 0 }, { y: 0, x: 0, rotation: 0, autoAlpha: 1, ease: 'none',   // phones: the desktop's scrubbed rise, per stacked card
    scrollTrigger: { trigger: c, start: 'top bottom', end: 'top 62%', scrub: .6, invalidateOnRefresh: true } }));

  // client names loop (track holds 2 copies -> move half)
  gsap.to('[data-marquee]', { xPercent: -50, duration: 22, ease: 'none', repeat: -1 });

  // How we work (trionn): the panel pins; while you scroll the line draws and step 1, 2, 3 slide in one after another, each with its + marker
  const how = document.querySelector('[data-how]');
  // Section pins (title to line centred) for 1.5 screens of scroll, linear scrub; a step every .5, each lasting .4.
  // Dees walks behind the + and pushes it along the line; the line draws under her, each step's texts rise in as she passes.
  if (how) {
    const box = how.querySelector('.s-how_steps'), steps = [...how.querySelectorAll('.s-step')], line = how.querySelector('.s-how_line'),
      ball = how.querySelector('.s-how_ball'), dees = how.querySelector('[data-character="climber"]');
    const off = () => dees.offsetWidth - box.offsetWidth;               // canvas starts this far left of the line
    const stepX = i => i < steps.length ? steps[i].offsetLeft : box.offsetWidth;
    const pos = { x: 0 }, behind = () => ball.offsetWidth * (innerWidth < 768 ? 1.7 : .8);   // phones: she stays clear of the asterisk        // her hands touch the asterisk
    const sync = () => { dees.deesPos = { x: off() + pos.x - behind(), y: dees.offsetHeight }; gsap.set(ball, { x: pos.x }); };
    sync(); gsap.ticker.add(sync);
    gsap.set(steps.map(s => s.querySelector('.s-step_plus')), { autoAlpha: .15 });
    gsap.set(line, { scaleX: 0 });
    const tl = gsap.timeline({ defaults: { ease: 'none' },
      scrollTrigger: { trigger: innerWidth < 768 ? box : how, pin: innerWidth >= 768, scrub: true,   // phones: no pin, she walks under the steps while you scroll invalidateOnRefresh: true,
        start: innerWidth < 768 ? 'bottom 95%' : 'top top',   // phones: from the moment her lane (bottom of the list) is on screen   // full-screen panel: pins at the top, content is centred in it (CSS)
        end: () => innerWidth < 768 ? 'bottom 35%' : '+=' + innerHeight * 1.5 } });
    // one continuous walk (no stops between steps, so she never flips to idle mid-scroll); steps light up as she reaches them
    const walkEnd = .5 * (steps.length - 1) + .4;
    tl.fromTo(pos, { x: () => innerWidth < 768 ? 90 : 0 }, { x: () => box.offsetWidth - (innerWidth < 768 ? 26 : 0), duration: walkEnd }, 0)
      .fromTo(ball, { rotation: 0 }, { rotation: 720 * steps.length, duration: walkEnd }, 0)
      .fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: walkEnd }, 0);
    if (innerWidth >= 768) steps.forEach((st, i) => {   // phones: the texts are always readable
      const t = .5 * i;
      tl.set(st.querySelector('.s-step_plus'), { autoAlpha: 1 }, t)
        .fromTo(st.querySelector('.s-step_num'), { autoAlpha: .15 }, { autoAlpha: 1, duration: .2 }, t)
        .fromTo(st.querySelector('.s-step_title'), { autoAlpha: .15 }, { autoAlpha: 1, duration: .2 }, t + .1)
        .fromTo(st.querySelector('.s-step_text'), { autoAlpha: .15 }, { autoAlpha: 1, duration: .25 }, t + .15);
    });
  }


})();
