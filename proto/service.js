(() => {
  const clock = document.querySelector('[data-clock]');
  const tick = () => { clock.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Europe/Amsterdam' }).format(new Date()).toUpperCase(); };
  tick(); setInterval(tick, 15000);

  // process (trionn services list): pin for 1.2 screens per step; step i slides up over step i-1 (yPercent 100 -> 0) while the content of
  // step i-1 moves up out of it (yPercent 0 -> -100, under the incoming panel); linear, scrub .6 (trionn). Hairlines + list dividers draw in.
  // Dees stands in front of the card on a fixed layer and hops each time a new step takes over.
  const proc = document.querySelector('[data-process]'), rows = [...proc.querySelectorAll('.sv-row')], climber = proc.querySelector('[data-character="climber"]');
  const pos = { lift: 0 }, U = () => innerWidth / 1728;
  const size = () => climber.setAttribute('data-height', ((innerWidth < 768 ? 170 : U() * 500) / climber.offsetHeight).toFixed(4));   // Dees 500 tall (was 430; Leroy: slightly bigger)
  size(); addEventListener('resize', size);
  // (2026-11-26, Figma 239:3706) Dees stands in the middle of the page, on the centre line between the step and its text, vertically
  // centred in the current panel; positions come from the real panel rects every frame (they slide and scale). She waits while the next
  // panel slides up and jumps (arc) as soon as its top edge reaches her legs, landing in the middle of the new panel.
  const feet = row => { const r = row.getBoundingClientRect(), k = row.querySelector('.sv-card').getBoundingClientRect(), c = climber.getBoundingClientRect();
    return { x: k.right - c.left - 40 * U(), y: r.top - c.top + r.height / 2 + 250 * U() }; };   // feet half her height (500) below the panel's middle   // left of the centre line: she stands over the card's right edge and covers part of it
  // phones: the climber layer is the screen itself (CSS: fixed); she stands on the card of the step in view and jumps to the next one
  const m = { cur: -1 };
  const phone = pr => {
    const on = pr.top < innerHeight * .5 && pr.bottom > innerHeight * .6, v = on ? '' : 'hidden';
    if (climber.style.visibility !== v) climber.style.visibility = v;
    if (!on) return;
    let cur = 0; rows.forEach((r, i) => { if (r.getBoundingClientRect().top < innerHeight * .5) cur = i; });
    const k = rows[cur].querySelector('.sv-card').getBoundingClientRect(), to = { x: k.right - 60, y: k.bottom + 14 }, now = performance.now();
    if (cur !== m.cur) { m.from = m.at || to; m.t = now; m.cur = cur; }
    const e = Math.min(1, (now - m.t) / 800), s = e * e * (3 - 2 * e);
    m.at = { x: m.from.x + (to.x - m.from.x) * s, y: m.from.y + (to.y - m.from.y) * s - Math.sin(s * Math.PI) * 90 };
    climber.deesPos = { x: m.at.x, y: m.at.y, state: e < 1 ? 'jump' : 'idle' };
  };
  (function sync() {
    requestAnimationFrame(sync);
    const pr = proc.getBoundingClientRect(); if (innerWidth < 768) return phone(pr); if (pr.top > innerHeight || pr.bottom < 0) return;   // off screen
    let cur = 0, k = 1;
    while (k < rows.length && rows[k].getBoundingClientRect().top <= 1) cur = k++;
    rows.forEach((r, i) => { const v = i < cur ? 'hidden' : ''; if (r.style.visibility !== v) r.style.visibility = v; });   // fully covered panels need no drawing
    let at = feet(rows[cur]);
    if (k < rows.length) {
      const t = rows[k].getBoundingClientRect().top;
      // the jump starts the moment the incoming panel's top edge reaches her feet/legs, and she lands while it covers the next 60% of that distance
      const legs = climber.getBoundingClientRect().top + at.y;   // her feet: first contact
      if (t < legs) {
        const e = Math.max(0, Math.min(1, (legs - t) / (legs * .6))), to = feet(rows[k]);
        const s = e * e * (3 - 2 * e); at = { x: at.x + (to.x - at.x) * s, y: at.y + (to.y - at.y) * s - Math.sin(s * Math.PI) * U() * 160 };
        if (!rows[k]._jumped) { rows[k]._jumped = true; if (window.hopDees) window.hopDees(); }
      } else rows[k]._jumped = false;
    }
    climber.deesPos = { x: at.x, y: at.y - pos.lift, state: pos.state || 'idle' };
  })();
  if (window.gsap && window.ScrollTrigger && innerWidth >= 768 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    // Mixamo 'Jumping Down' (one-shot, ~3 s) each time a new step takes over; back to idle after it
    let jumpT; const hop = window.hopDees = () => { pos.state = 'jump'; clearTimeout(jumpT); jumpT = setTimeout(() => { pos.state = 'idle'; }, 1800); };
    const drawList = row => row.querySelectorAll('.sv-list li').forEach((li, i) => gsap.to(li, { '--draw': 1, duration: .8, delay: .15 + i * .08, ease: 'power3.out', overwrite: true }));
    gsap.set(rows.slice(1), { yPercent: 100 });
    gsap.set(proc.querySelectorAll('.sv-row_line i'), { scaleX: 0 });
    gsap.set('.sv-divider', { scaleY: 0 });
    // entering the section: the centre line grows down, the first hairline draws out from the centre, the list dividers draw in
    ScrollTrigger.create({ trigger: proc, start: 'top 60%', once: true, onEnter: () => {
      gsap.to('.sv-divider', { scaleY: 1, duration: 1.4, ease: 'power3.inOut' });
      gsap.to(rows[0].querySelector('.sv-row_line i'), { scaleX: 1, duration: 1.2, ease: 'power3.inOut' });
      drawList(rows[0]);
    } });
    let step = 0;
    const takeOver = self => { if (!self.animation) return; const n = Math.min(rows.length - 1, Math.floor(self.progress * self.animation.duration() + .7));   // a step takes over once it is 30% in
      if (n !== step && proc._stepIn) { step = n; drawList(rows[n]); proc._stepIn && proc._stepIn(rows[n]); } };
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: proc, start: 'top top', end: 'bottom bottom',   // whole sticky run; the last screen is the idle tail while the result slides over (margin-top -100vh, trionn)
      scrub: .6, invalidateOnRefresh: true,
      onUpdate: self => takeOver(self), onRefresh: self => takeOver(self) } });   // onRefresh too: a reload mid-section must still show the current step's card
    rows.slice(1).forEach((r, i) => {
      tl.to(r, { yPercent: 0, duration: 1 }, i)
        .to(rows[i].querySelector('.sv-row_in'), { scale: .94, transformOrigin: '50% 0%', duration: 1 }, i)   // stacked: the step underneath stays put and sinks back a little
        .fromTo(r.querySelector('.sv-row_line i'), { scaleX: 0 }, { scaleX: 1, duration: .6 }, i + .2);
    });
    tl.to({}, { duration: 1 / 1.2 });   // the last screen of the pin: nothing moves while the result slides over
    proc._recheck = () => takeOver(tl.scrollTrigger);
  }

  // the fixed hero Dees is only needed until the process section covers her
  if (window.ScrollTrigger && innerWidth >= 768) ScrollTrigger.create({ trigger: '.sv-process', start: 'top bottom', refreshPriority: -1,
    onEnter: () => gsap.to('.v3-hero_dees', { autoAlpha: 0, duration: .5, ease: 'power2.out', overwrite: true }),
    onLeaveBack: () => gsap.to('.v3-hero_dees', { autoAlpha: 1, duration: .5, ease: 'power2.out', overwrite: true }) });

  // hero Dees leans a little towards the mouse (rotate + shift, eased), as on services.html
  const tilt = document.querySelector('[data-hero-tilt]');
  if (window.gsap && tilt && matchMedia('(hover: hover)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const rx = gsap.quickTo(tilt, 'rotation', { duration: .9, ease: 'power3.out' }), mx = gsap.quickTo(tilt, 'x', { duration: .9, ease: 'power3.out' }), my = gsap.quickTo(tilt, 'y', { duration: .9, ease: 'power3.out' });
    addEventListener('pointermove', e => { const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5; rx(nx * 4); mx(nx * innerWidth * .02); my(ny * innerHeight * .015); }, { passive: true });
  }

  // faq: one open at a time (height animates via grid rows in CSS)
  const items = [...document.querySelectorAll('[data-faq] .sv-item')];
  items.forEach(it => it.querySelector('.sv-q').addEventListener('click', () => {
    const on = !it.classList.contains('is-open');
    items.forEach(o => { const x = o === it && on; o.classList.toggle('is-open', x); o.querySelector('.sv-q').setAttribute('aria-expanded', x); });
    setTimeout(() => window.ScrollTrigger && ScrollTrigger.refresh(), 750);
  }));

  // ===== reveals (awwwards-style, one language): masked lines/chars rise with expo easing; long statements fill word by word on scroll =====
  const R = document.documentElement.classList.contains('js-reveal') && window.gsap && window.SplitText;
  if (R) document.fonts.ready.then(() => {
    gsap.registerPlugin(SplitText);
    const EASE = 'expo.out', U = () => innerWidth / 1728;
    const lines = (el, o = {}) => new SplitText(el, { type: 'lines', mask: 'lines', linesClass: 'rv-line', ...o });
    const chars = el => new SplitText(el, { type: 'chars,words', mask: 'chars', charsClass: 'rv-char' });
    const once = (trigger, start, fn) => ScrollTrigger.create({ trigger, start, once: true, onEnter: fn });

    // HERO (page load): the green card opens from its centre, the big words come up letter by letter, Dees rises in front, side texts follow
    const card = document.querySelector('.v3-hero_card'), bigs = gsap.utils.toArray('.v3-hero_big'), smalls = gsap.utils.toArray('.v3-hero_text');
    const heroTl = gsap.timeline({ delay: .15 });
    heroTl.fromTo(card, { clipPath: 'inset(50% 50% 50% 50%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut' }, 0)
      .fromTo('.v3-hero_dees', { autoAlpha: 0, scale: .82 }, { autoAlpha: 1, scale: 1, duration: 1.8, ease: EASE }, .7);
    bigs.forEach((b, i) => heroTl.from(chars(b).chars, { yPercent: 115, rotate: 8, duration: 1.3, ease: EASE, stagger: .035 }, .85 + i * .15));
    smalls.forEach((t, i) => heroTl.from(lines(t).lines, { yPercent: 105, duration: 1.1, ease: EASE, stagger: .08 }, 1.2 + i * .1));

    // INTRO: label types up, the statement rises line by line out of tilted masks, the button pops
    const intro = document.querySelector('.v3-intro');
    const iLab = chars(intro.querySelector('.v3-label')), iSt = lines(intro.querySelector('.v3-statement')), iBtn = intro.querySelector('.v3-btn');
    gsap.set(iLab.chars, { yPercent: 110 }); gsap.set(iSt.lines, { yPercent: 120, rotate: 3, transformOrigin: '0 0' }); gsap.set(iBtn, { scale: 0, rotate: -12 });
    once(intro, 'top 70%', () => gsap.timeline()
      .to(iLab.chars, { yPercent: 0, duration: 1, ease: EASE, stagger: .02 })
      .to(iSt.lines, { yPercent: 0, rotate: 0, duration: 1.5, ease: EASE, stagger: .09 }, .1)
      .to(iBtn, { scale: 1, rotate: 0, duration: 1.2, ease: 'elastic.out(1, .55)', clearProps: 'transform' }, .7));

    // PROCESS: each step's content builds up when it takes over (card wipes up, number + title rise, lead lines, list items slide in)
    const stepIn = row => {
      if (row._in) return; row._in = true;
      const t = gsap.timeline();
      t.fromTo(row.querySelector('.sv-card'), { clipPath: 'inset(100% 0% 0% 0% round 20px)' }, { clipPath: 'inset(0% 0% 0% 0% round 20px)', duration: 1.3, ease: 'expo.inOut' }, 0)
       .from(chars(row.querySelector('.sv-num')).chars, { yPercent: 110, duration: 1.2, ease: EASE, stagger: .06 }, .45)
       .from(chars(row.querySelector('.sv-title')).chars, { yPercent: 110, duration: 1, ease: EASE, stagger: .012 }, .25)
       .from(lines(row.querySelector('.sv-lead')).lines, { yPercent: 105, duration: 1.1, ease: EASE, stagger: .08 }, .45)
       .from(chars(row.querySelector('.sv-kicker')).chars, { yPercent: 110, duration: .9, ease: EASE, stagger: .015 }, .15);
    };
    const proc2 = document.querySelector('[data-process]'), procRows = [...proc2.querySelectorAll('.sv-row')];
    procRows.forEach(r => gsap.set(r.querySelector('.sv-card'), { clipPath: 'inset(100% 0% 0% 0% round 20px)' }));
    once(proc2, 'top 55%', () => stepIn(procRows[0]));
    if (innerWidth < 768) procRows.slice(1).forEach(r => once(r, 'top 70%', () => stepIn(r)));   // phones: no process timeline, each step builds up as it scrolls in
    proc2._stepIn = stepIn;   // the process timeline calls this when a step takes over
    proc2._recheck && proc2._recheck();   // the reveals load after the fonts: catch up if the page opened mid-section

    // RESULT: the big statement fills word by word with the scroll (scrubbed), the rest rises in after it
    const res = document.querySelector('.v3-result');
    const lead = new SplitText(res.querySelector('.v3-result_lead'), { type: 'words' });
    gsap.fromTo(lead.words, { opacity: .14 }, { opacity: 1, ease: 'none', stagger: .1, scrollTrigger: { trigger: res, start: 'top 65%', end: 'top 5%', scrub: true } });
    const rLab = chars(res.querySelector('.v3-result_label')), rTitle = chars(res.querySelector('.v3-result_title'));
    const rTexts = gsap.utils.toArray(res.querySelectorAll('.v3-result_text')).map(t => lines(t).lines);
    once(res, 'top 70%', () => gsap.from(rLab.chars, { yPercent: 110, duration: 1, ease: EASE, stagger: .02 }));
    gsap.set(rTitle.chars, { yPercent: 110 }); rTexts.forEach(l => gsap.set(l, { yPercent: 105 }));
    gsap.set(res.querySelectorAll('.v3-buttons .v3-btn'), { yPercent: 60, autoAlpha: 0 });
    once(res.querySelector('.v3-result_text'), 'top 85%', () => gsap.timeline()
      .to(rTexts[0], { yPercent: 0, duration: 1.1, ease: EASE, stagger: .07 })
      .to(rTitle.chars, { yPercent: 0, duration: 1, ease: EASE, stagger: .015 }, .2)
      .to(rTexts[1], { yPercent: 0, duration: 1.1, ease: EASE, stagger: .07 }, .4)
      .to(res.querySelectorAll('.v3-buttons .v3-btn'), { yPercent: 0, autoAlpha: 1, duration: 1, ease: EASE, stagger: .1, clearProps: 'transform' }, .55));

    // FAQ: questions rise out of their masks one by one, the open answer's rule draws, the side button pops
    const faq = document.querySelector('.sv-faq');
    const qs = gsap.utils.toArray(faq.querySelectorAll('.sv-q')).map(q => lines(q).lines);
    const fLab = chars(faq.querySelector('.sv-faq_label')), fBtn = faq.querySelector('.sv-faq_side .v3-btn'), fOpen = faq.querySelector('.sv-item.is-open');
    gsap.set(qs, { yPercent: 110 }); gsap.set(fBtn, { scale: 0, rotate: -12 }); gsap.set(faq.querySelectorAll('.sv-a p'), { autoAlpha: 0, y: 20 });
    once(faq, 'top 65%', () => gsap.timeline()
      .from(fLab.chars, { yPercent: 110, duration: 1, ease: EASE, stagger: .03 })
      .to(qs, { yPercent: 0, duration: 1.2, ease: EASE, stagger: .1 }, .1)
      .fromTo(fOpen, { borderBottomColor: 'rgba(0,27,229,0)' }, { borderBottomColor: 'rgba(0,27,229,1)', duration: .8, clearProps: 'borderBottomColor' }, .5)
      .to(faq.querySelectorAll('.sv-a p'), { autoAlpha: 1, y: 0, duration: 1, ease: EASE, clearProps: 'transform,opacity,visibility' }, .5)
      .to(fBtn, { scale: 1, rotate: 0, duration: 1.2, ease: 'elastic.out(1, .55)', clearProps: 'transform' }, .6));

    // FOOTER (uncovered from under the page): the title rises letter by letter, lead lines and the bottom row follow
    const fTitle = chars(document.querySelector('.v3-footer_title')), fLead = lines(document.querySelector('.v3-footer_lead'));
    gsap.set(fTitle.chars, { yPercent: 115, rotate: 6 }); gsap.set(fLead.lines, { yPercent: 105 }); gsap.set('.v3-footer_bottom > *', { y: () => 40 * U(), autoAlpha: 0 });
    once(faq, 'bottom 75%', () => gsap.timeline()
      .to(fTitle.chars, { yPercent: 0, rotate: 0, duration: 1.4, ease: EASE, stagger: .03 })
      .to(fLead.lines, { yPercent: 0, duration: 1.2, ease: EASE, stagger: .08 }, .25)
      .to('.v3-footer_bottom > *', { y: 0, autoAlpha: 1, duration: 1, ease: EASE, stagger: .1 }, .45));
    ScrollTrigger.refresh();
  });
})();
