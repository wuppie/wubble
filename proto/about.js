(() => {
  const clock = document.querySelector('[data-clock]');
  const tick = () => { clock.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Europe/Amsterdam' }).format(new Date()).toUpperCase(); };
  tick(); setInterval(tick, 15000);
  // faq: one open at a time
  const items = [...document.querySelectorAll('[data-faq] .sv-item')];
  items.forEach(it => it.querySelector('.sv-q').addEventListener('click', () => {
    const on = !it.classList.contains('is-open');
    items.forEach(o => { const x = o === it && on; o.classList.toggle('is-open', x); o.querySelector('.sv-q').setAttribute('aria-expanded', x); });
    setTimeout(() => window.ScrollTrigger && ScrollTrigger.refresh(), 750);
  }));
  if (!window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // hero: the card opens from its centre, Dees rises; the fixed hero Dees fades once the carousel covers her
  gsap.from('.v3-hero_card', { scaleX: .6, scaleY: .4, autoAlpha: 0, duration: 1.4, ease: 'expo.out' });
  gsap.from('.v3-hero_dees', { yPercent: 10, autoAlpha: 0, duration: 1.6, ease: 'expo.out', delay: .2 });
  if (innerWidth >= 768) ScrollTrigger.create({ trigger: '.ab-cloth', start: 'top bottom', onEnter: () => gsap.to('.v3-hero_dees', { autoAlpha: 0, duration: .5, overwrite: true }),
    onLeaveBack: () => gsap.to('.v3-hero_dees', { autoAlpha: 1, duration: .5, overwrite: true }) });
  // stats: the blocks fly in from different sides and settle into the grid while the section scrolls up (scrubbed), the asterisks spin in
  const statsTl = gsap.timeline({ scrollTrigger: { trigger: '.ab-stats', start: 'top bottom', end: 'top 25%', scrub: 1.2 } });
  statsTl.from('.ab-stat.is-a', { xPercent: -60, yPercent: 40, rotation: -8, autoAlpha: 0, ease: 'power3.out' }, 0)
    .from('.ab-stat.is-c', { xPercent: 60, yPercent: 50, rotation: 7, autoAlpha: 0, ease: 'power3.out' }, .1)
    .from('.ab-stat.is-free', { yPercent: 80, autoAlpha: 0, ease: 'power3.out' }, .2)
    .from('.ab-stat.is-b', { yPercent: 90, rotation: -5, autoAlpha: 0, ease: 'power3.out' }, .3)
    .from('.ab-stat img', { rotation: -180, scale: 0, ease: 'back.out(2)', stagger: .1 }, .4);
  const tilt = document.querySelector('[data-hero-tilt]');
  if (matchMedia('(hover: hover)').matches) {
    const rx = gsap.quickTo(tilt, 'rotation', { duration: .9, ease: 'power3.out' }), mx = gsap.quickTo(tilt, 'x', { duration: .9, ease: 'power3.out' });
    addEventListener('pointermove', e => { const nx = e.clientX / innerWidth - .5; rx(nx * 4); mx(nx * innerWidth * .02); }, { passive: true });
  }
  // numbers count up when they come into view (fixed width, so nothing next to them moves)
  gsap.utils.toArray('[data-count]').forEach(el => { const o = { v: 0 }, to = +el.dataset.count, suf = el.dataset.suffix || '';
    el.style.minWidth = el.offsetWidth + 'px';
    gsap.to(o, { v: to, duration: 2, ease: 'expo.out', delay: el.closest('.v3-hero') ? .6 : 0, scrollTrigger: { trigger: el, start: 'top 85%', once: true }, onUpdate: () => { el.textContent = Math.round(o.v) + suf; } }); });
})();
