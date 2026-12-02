document.head.insertAdjacentHTML("beforeend", "<link rel=stylesheet href=\"" + document.currentScript.src.replace("site.js", "wf.css") + "\">");   // Webflow: helper css next to this file
const __l=document.createElement("link");__l.rel="stylesheet";__l.href=document.currentScript.src.replace("site.js","dees.css");window.__deesCss=new Promise(r=>{__l.onload=__l.onerror=r;setTimeout(r,4000)});document.head.appendChild(__l);   // Webflow layout css; text splitting waits for it
if(document.querySelector("[data-steps]")){const h=document.createElement("script");h.src=document.currentScript.src.replace("site.js","home.js");document.body.appendChild(h);}   // Home-only animations
/* Shared motion for the Dees subpages (services.html, service.html) — same language as the homepage.
   Everything is attribute-driven so the Webflow build can reuse it:
   [data-split]        text slides up line by line out of its own mask
   [data-reveal]       element rises + fades in
   [data-stagger]      children rise in one after another
   [data-img-reveal]   image wipes up into view while it settles from a slight zoom
   [data-grow]         block opens from a narrow strip to full width (like the home About card)
   [data-line]         rule draws from left to right
   [data-scroll-speed] Locomotive-style parallax (N × 10% of the viewport), data-scroll-direction="horizontal" for x
   .s-hero_card / .s-hero_head  page-load entrance                                                            */
(() => {
  if (!window.gsap) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  gsap.registerPlugin(ScrollTrigger, ...(window.SplitText ? [SplitText] : []));

  // One motion language for every section. Values read from the live code of noth.in/studio and trionn.com (2026-11-23).
  const M = window.DEES_MOTION = {
    text:  { duration: 1, ease: 'power4.inOut', stagger: .05, start: 'top 95%' },   // noth: lines slide up out of a mask
    chars: { duration: 1, ease: 'power4.inOut', stagger: .03, start: 'top 95%' },   // noth: big titles per character
    fade:  { y: 20, duration: .8, ease: 'power2.out', stagger: .08, start: 'top 90%' }, // trionn FadeInOnScroll
    image: { duration: 1.2, ease: 'power3.inOut', start: 'top 95%' },               // noth: clip-path wipe
    scrub: { ease: 'none' },                                                        // trionn: scrubbed timelines are linear, Lenis does the smoothing
  };

  const lenis = new Lenis({ lerp: .105, wheelMultiplier: .85 });   // trionn
  window.lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const t = document.querySelector(a.getAttribute('href')); if (t) { e.preventDefault(); lenis.scrollTo(t); } }));

  // page-load entrance: card scales up from the centre, Dees rises into it, side lines and title follow
  const card = document.querySelector('.s-hero_card'), head = document.querySelector('.s-hero_head');
  if (card || head) {
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    if (card) tl.from(card, { scale: .6, opacity: 0, duration: 1.4 }, 0);
    if (head) tl.from(head, { yPercent: 25, opacity: 0, duration: 1.4 }, .15);
    tl
      .from('.s-hero_text', { y: 40, opacity: 0, duration: 1.1, stagger: .1 }, .35);
  }

  // wait for both weights: bold titles load lazily, and splitting lines before they arrive leaves ragged line breaks
  Promise.all([window.__deesCss, ...['500 1em Inter', '700 1em Inter'].map(f => document.fonts.load(f))]).catch(() => {}).then(() => document.fonts.ready).then(() => {
    // line reveals
    if (window.SplitText) document.querySelectorAll('[data-split]').forEach(el => {
      new SplitText(el, { type: 'lines', mask: 'lines', autoSplit: true, linesClass: 'split-line',
        onSplit: self => gsap.from(self.lines, { yPercent: 100, duration: M.text.duration, ease: M.text.ease, stagger: M.text.stagger,
          scrollTrigger: { trigger: el, start: M.text.start, once: true } }) });
    });
    // [data-letter]: big titles come in per character (noth/trionn)
    if (window.SplitText) document.querySelectorAll('[data-letter]').forEach(el => {
      new SplitText(el, { type: 'chars', mask: 'chars', autoSplit: true,
        onSplit: self => gsap.from(self.chars, { yPercent: 100, duration: M.chars.duration, ease: M.chars.ease, stagger: M.chars.stagger, scrollTrigger: { trigger: el, start: M.chars.start, once: true } }) });
    });
    ScrollTrigger.refresh();
  });

  document.querySelectorAll('[data-reveal]').forEach(el => gsap.from(el, { opacity: 0, y: M.fade.y, duration: M.fade.duration, ease: M.fade.ease, scrollTrigger: { trigger: el, start: M.fade.start, once: true } }));

  document.querySelectorAll('[data-stagger]').forEach(el => gsap.from(el.children, { opacity: 0, y: M.fade.y, duration: M.fade.duration, ease: M.fade.ease, stagger: M.fade.stagger,
    scrollTrigger: { trigger: el, start: M.fade.start, once: true } }));

  document.querySelectorAll('[data-img-reveal]').forEach(el => {
    const img = el.querySelector('img');
    gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: M.image.duration, ease: M.image.ease, scrollTrigger: { trigger: el, start: M.image.start, once: true } });
  });

  document.querySelectorAll('[data-grow]').forEach(el => {
    const side = () => Math.max(0, (el.offsetWidth - Math.min(el.offsetWidth, 628 * innerWidth / 1728)) / 2);
    gsap.fromTo(el, { clipPath: () => 'inset(0px ' + side() + 'px 0px ' + side() + 'px round 20px)' },
      { clipPath: 'inset(0px 0px 0px 0px round 20px)', ease: M.scrub.ease, scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 30%', scrub: 1, invalidateOnRefresh: true } });
  });

  document.querySelectorAll('[data-line]').forEach(el => gsap.from(el, { scaleX: 0, transformOrigin: '0 50%', duration: M.image.duration, ease: M.image.ease, scrollTrigger: { trigger: el, start: M.image.start, once: true } }));

  // [data-stack] (Figma v3): every section pins once it has been read and the next one slides over it. The incoming section
  // has a curved top (a wide ellipse in its own colour) that flattens to a straight edge as it covers the one below (dennissnellenberg-style).
  // Sections with their own pin (How we work, the process) only get the curve.
  // Curved section edges (GreenSock "Footer Bounce Based on Scroll Speed"): the top edge of an incoming section sags in the middle and, when the
  // section comes in, springs flat with an elastic ease that bounces more the faster you scroll.
  // Sections: the edge is a clip-path on the section itself, so the dip shows exactly what is behind it (the pinned section, e.g. Dees' legs).
  // The flattening follows the scroll (dennissnellenberg): full sag when the section appears at the bottom, flat when its top is a quarter down
  // the screen; scrub 1.2 smooths it. (A time-based elastic spring snapped flat in ~0.1 s, so the curve was hardly ever visible.)
  // refreshPriority -1: measured last, after pins that are created later (How we work) have added their scroll distance.
  // One-way (Leroy 2026-11-27): scrolling down the curve follows the scroll and flattens; scrolling back up the edge stays flat
  // (a scrubbed curve bent back and seemed to hang). Once the section is fully below the screen again, the curve is reset for next time.
  const curve = (trigger, draw, st, start, end) => {
    const to = v => gsap.to(st, { d: v, duration: .6, ease: 'power3.out', overwrite: true, onUpdate: draw });   // (quickTo did not call onUpdate)
    ScrollTrigger.create({ trigger, start, end, refreshPriority: -1, invalidateOnRefresh: true,
      onUpdate: s => to(s.direction > 0 ? Math.min(st.d, 1 - s.progress) : 0),
      onLeave: () => to(0),
      onLeaveBack: () => { gsap.killTweensOf(st); st.d = 1; draw(); } });
  };
  const springIn = (trigger, draw, st) => curve(trigger, draw, st, 'top bottom', 'top 25%');
  const clipEdge = sec => {
    const st = { d: 1 };
    const draw = () => { const W = sec.offsetWidth, H = sec.offsetHeight + 2, sag = innerWidth / 1728 * 160 * st.d;   // 160 design px deep; overshoot bulges up a little
      const top = Math.max(0, -sag);
      sec.style.clipPath = `path('M0,${top} C0,${top} ${W * .2},${top + sag} ${W / 2},${top + sag} S${W},${top} ${W},${top} L${W},${H} L0,${H} Z')`; };
    draw(); addEventListener('resize', draw); springIn(sec, draw, st);
  };
  // Footer: nothing sits behind it, so the bottom of the page above hangs into it as an SVG in that section's colour and springs flat.
  const NS = 'http://www.w3.org/2000/svg';
  const bgOf = el => el.dataset.bg || (el.dataset.bg = getComputedStyle(el).backgroundColor);
  const isClear = c => /^rgba\(0, 0, 0, 0\)|transparent/.test(c);
  // edge(into, color): the bottom of the section above, as a bulge in its colour, hanging over the top of `into`.
  // below = true: the bulge hangs under `into` itself (the last section over the footer, which is uncovered from underneath).
  const edge = (into, color, below = false) => {
    const svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
    svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('viewBox', '0 0 1000 100'); path.setAttribute('fill', color);
    Object.assign(svg.style, { position: 'absolute', left: '0', width: '100%', zIndex: '3', pointerEvents: 'none', overflow: 'visible' },
      below ? { top: 'calc(100% - 2px)' } : { top: '-2px' });   // 2px overlap: no hairline gap between the section and its bulge
    svg.append(path); into.prepend(svg);
    const size = () => { svg.style.height = Math.round(innerWidth / 1728 * 160) + 'px'; }; size(); addEventListener('resize', size);
    const st = { d: 1 };
    const draw = () => { const y = Math.max(0, st.d) * 100 + 2;
      path.setAttribute('d', `M0,0 H1000 V2 C1000,2 800,${y} 500,${y} S0,2 0,2 Z`); };
    draw();
    if (!below) springIn(into, draw, st);
    else curve(into, draw, st, 'bottom bottom', 'bottom 35%');   // flattens while the footer is uncovered, stays flat on the way back
  };

  const stack = [...document.querySelectorAll('[data-stack]')];
  stack.forEach((sec, i) => {
    sec.style.position = 'relative'; sec.style.zIndex = i + 1;
    // the incoming section's own top edge is clipped into a curve, so the real content behind it (the section it covers) shows in the
    // dip; a painted bulge in the colour above hid that content behind a flat colour (Leroy 2026-11-26). See-through sections keep a straight edge.
    if (i > 0 && !isClear(bgOf(sec))) clipEdge(sec);
    const next = stack[i + 1];
    if (next && !sec.hasAttribute('data-own-pin'))   // data-pin-top: pin from the top even when taller than the screen (content stays put while the next slides over)
      ScrollTrigger.create({ trigger: sec, start: () => sec.offsetHeight <= innerHeight || sec.hasAttribute('data-pin-top') ? 'top top' : 'bottom bottom',
        endTrigger: next, end: 'top top', pin: true, pinSpacing: false, invalidateOnRefresh: true });
  });

  // Hero on scroll (after reddottours.com/destinations): the model zooms to 1.5 and blurs 40px over one screen, the words zoom to 1.1 and blur
  // 20px over half a screen; everything fades and keeps its place on screen. Values go to CSS variables (.hero-zoom in overlay.css).
  const heroEl = document.querySelector('.section_hero, [data-hero]');
  if (heroEl) {
    const heroModel = document.querySelector('[data-hero-tilt], .section_hero [data-character="hero"]'), maxBlur = matchMedia('(pointer: coarse)').matches ? .35 : 1;   // phones: less blur (GPU)
    const words = [...heroEl.querySelectorAll('.hero_title, .hero_marquee, .hero_side, .hero_icon, [data-hero-word]')];
    words.forEach(w => w.classList.add('hero-zoom')); if (heroModel) heroModel.classList.add('hero-zoom-model');
    const put = (e, p, zoom, blur, hy) => { const v = { hz: 1 + zoom * p, hb: blur * maxBlur * p + 'px', ho: 1 - p, hy: hy + 'px' };
      for (const k in v) e.style.setProperty('--' + k, v[k]);
      e.classList.toggle('is-zooming', p > 0); e.classList.toggle('hero-done', p >= 1); };
    let last = -1;
    gsap.ticker.add(() => {   // after Lenis and ScrollTrigger, so the pin position is settled
      const y = Math.max(0, window.scrollY); if (y === last) return; last = y;
      const p = y / innerHeight, hy = Math.min(0, heroEl.getBoundingClientRect().top) * -1;   // while the hero is pinned its top stays put, so this follows the real offset
      if (heroModel) { const q = Math.min(1, p); put(heroModel, q, .5, 40, 0); if (!heroModel.deesFx || !heroModel.deesFx.melt) heroModel.deesFx = { blur: 40 * maxBlur * q, alpha: 1 - q }; }   // melt = homepage About is using her
      words.forEach(w => put(w, Math.min(1, p * 2), .1, 20, hy));
    });
  }

  // the page sheet's bottom (last section) hangs into the footer and springs flat as the footer is uncovered
  const foot = document.querySelector('footer[data-curve]');
  if (foot && stack.length) { const last = stack[stack.length - 1]; edge(last, bgOf(last), true); last.style.overflow = 'visible'; }

  // nav (as on the homepage / Webflow build): on scroll the three words slide left into one line "Dees Kun je Krijgen"
  const navBar = document.querySelector('[data-nav]');
  if (navBar) {
    const words = gsap.utils.toArray('[data-nav-word]', navBar);
    const navTl = gsap.timeline({ scrollTrigger: { start: 0, end: parseFloat(navBar.dataset.navDistance) || 400, scrub: 1.4, invalidateOnRefresh: true } });
    words.forEach((w, i) => {
      if (!i) return;
      navTl.to(w, { x: () => {
        const gap = parseFloat(getComputedStyle(w).fontSize) * .28;
        let target = words[0].getBoundingClientRect().left;
        for (let j = 0; j < i; j++) target += words[j].offsetWidth + gap;
        return target - (w.getBoundingClientRect().left - gsap.getProperty(w, 'x'));
      }, ease: 'power3.inOut' }, 0);
    });
  }

  // nav colour follows the section under it (v3: white over blue, blue over white)
  const nav = document.querySelector('.nav_component');
  if (nav && stack.length) {
    let navOn = null, navN = 0;
    const navTick = () => {
      if (navN++ % 6) return;   // ~10x a second is plenty; the hit test forces layout
      const el = document.elementsFromPoint(innerWidth / 2, Math.max(8, nav.getBoundingClientRect().bottom - 4)).find(e => e.closest('[data-stack]'));
      const sec = el && el.closest('[data-stack]'); if (!sec) return;
      const m = (sec.dataset.bg || getComputedStyle(sec).backgroundColor).match(/\d+/g), light = m && (+m[0] + +m[1] + +m[2]) > 600;
      if (light !== navOn) { navOn = light; nav.querySelectorAll('a').forEach(l => { l.style.color = light ? '#001be5' : '#fff'; }); }
    };
    gsap.ticker.add(navTick);
  }

  document.querySelectorAll('[data-scroll-speed]').forEach(el => {
    const speed = parseFloat(el.dataset.scrollSpeed) || 0, hor = el.dataset.scrollDirection === 'horizontal';
    const dist = () => speed * (hor ? innerWidth : innerHeight) * .1;
    gsap.fromTo(el, { [hor ? 'x' : 'y']: () => dist() }, { [hor ? 'x' : 'y']: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
  });
})();
