/* Menu (Figma 304:6613) + contact popup (297:6062), shared by every page. The menu is the Webflow component "Menu popup" (built here only on a page without it); the popup is the Webflow component "Contact popup" (texts, fields and sending are Webflow's). Needs GSAP.
   Opening: the veil fades in, the menu panel drops from the top / the contact panel scales up, contents rise in.
   Every link to #contact (Let's talk, Krijgen, Book a meeting) opens the popup instead of scrolling. Esc / veil / "sluiten" close. */
(() => {
  if (!window.gsap) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, T = reduce ? 0 : 1;
  const POSTER = 'https://cdn.prod.website-files.com/6b0fb849ee89abb7bbcc3cbf/6b1012920112ddc6e566ac17_about-head-p-800.png';
  document.body.insertAdjacentHTML('beforeend', '<div class="ov-veil" data-ov-close></div>');
  if (!document.querySelector('[data-menu-popup]')) document.body.insertAdjacentHTML('beforeend', `
<nav class="ov-menu" aria-label="Menu" aria-hidden="true">
  <div class="ov-menu_nav"><span>Dees</span><span>Kun je</span><span>Krijgen</span></div>
  <button class="ov-close" type="button" data-ov-close>sluiten</button>
  <div class="ov-menu_links"><a href="/"><span>Home</span></a><a href="/diensten"><span>Diensten</span></a><a href="/over-dees"><span>Over Dees</span></a><a href="#contact"><span>Contact</span></a></div>
  <div class="ov-menu_btns"><a class="ov-pill" href="mailto:hallo@deeskunjekrijgen.online">hallo@deeskunjekrijgen.online</a><a class="ov-pill is-green" href="#contact"><i></i>Plan een afspraak</a></div>
  <div class="ov-menu_dees" aria-hidden="true"><img src="${POSTER}" alt=""></div>
</nav>
`);
  if (!document.querySelector('.h-menu')) document.body.insertAdjacentHTML('beforeend', '<button class="ov-menu-btn" type="button">Menu</button>');

  const own = document.querySelector('[data-menu-popup]');
  if (own) {   // Webflow cannot hold the spans, the dot or <nav>: add what the CSS and animations expect
    own.classList.add('ov-menu');
    own.setAttribute('role', 'navigation'); own.setAttribute('aria-label', 'Menu'); own.setAttribute('aria-hidden', 'true');
    own.querySelector('.ov-close')?.setAttribute('data-ov-close', '');
    own.querySelectorAll('.ov-menu_links a').forEach(a => { const s = document.createElement('span'); s.append(...a.childNodes); a.append(s); });
    own.querySelector('.ov-pill.is-green')?.prepend(document.createElement('i'));
    document.body.appendChild(own);
  }
  const veil = document.querySelector('.ov-veil'), menu = document.querySelector('.ov-menu'), contact = document.querySelector('[data-contact-popup]');
  if (contact) {
    contact.classList.add('ov-contact');
    document.body.appendChild(contact);   // out of the page flow, so no transformed parent can trap the fixed panel
    // the Designer's own Placeholder field wins; data-placeholder is the fallback (the API cannot set placeholder)
    contact.querySelectorAll('[data-placeholder]').forEach(f => { f.placeholder ||= f.dataset.placeholder; });
    contact.querySelectorAll('textarea').forEach(t => { t.rows = 1; });
  }
  let open = null;
  // with Lenis, stopping it blocks the scroll and the scrollbar stays (no sideways jump); only without Lenis hide the overflow
  const lock = on => { if (window.lenis) on ? lenis.stop() : lenis.start(); else document.documentElement.style.overflow = on ? 'hidden' : ''; };
  const show = el => {
    if (open === el) return; if (open) hide(true);
    open = el; lock(true); el.setAttribute('aria-hidden', 'false');
    gsap.to(veil, { autoAlpha: 1, duration: .5 * T, ease: 'power2.out', overwrite: true });
    if (el === menu) {
      gsap.fromTo(menu, { autoAlpha: 1, yPercent: -105 }, { yPercent: 0, duration: 1 * T, ease: 'expo.out', overwrite: true });
      gsap.fromTo(menu.querySelectorAll('.ov-menu_links span'), { yPercent: 110 }, { yPercent: 0, duration: .9 * T, ease: 'expo.out', stagger: .06, delay: .2 * T });
      gsap.fromTo(menu.querySelectorAll('.ov-pill'), { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .8 * T, ease: 'expo.out', stagger: .08, delay: .4 * T });
      gsap.fromTo(menu.querySelector('.ov-menu_dees'), { yPercent: 40 }, { yPercent: 0, duration: 1.2 * T, ease: 'expo.out', delay: .25 * T });
    } else {
      const form = contact.querySelector('form');
      if (form.style.display === 'none') {   // sent earlier: show an empty form again
        form.reset(); form.style.display = '';
        contact.querySelectorAll('.w-form-done, .w-form-fail').forEach(m => { m.style.display = ''; });
        const send = form.querySelector('[type="submit"]'); send.disabled = false;
      }
      gsap.fromTo(contact, { autoAlpha: 0, scale: .92, clipPath: 'inset(50% 0% 50% 0%)' }, { autoAlpha: 1, scale: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: .9 * T, ease: 'expo.out', overwrite: true });
      gsap.fromTo(contact.querySelectorAll('h2, .ov-contact_intro, form > *'), { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .8 * T, ease: 'expo.out', stagger: .05, delay: .2 * T });
      setTimeout(() => contact.querySelector('input').focus({ preventScroll: true }), 400);
    }
  };
  const hide = quick => {
    if (!open) return; const el = open; open = null; el.setAttribute('aria-hidden', 'true');
    const d = quick ? 0 : T;
    if (el === menu) {   // smooth close: links and Dees ease out first, then the panel glides up (was .7 s expo.in: a snap)
      gsap.to(menu.querySelectorAll('.ov-menu_links span'), { yPercent: -110, duration: .5 * d, ease: 'power3.in', stagger: .04, overwrite: true });
      gsap.to(menu.querySelector('.ov-menu_dees'), { yPercent: 30, duration: .8 * d, ease: 'power3.in', overwrite: true });
      gsap.to(menu, { yPercent: -105, duration: 1.1 * d, ease: 'power4.inOut', delay: .15 * d, overwrite: true, onComplete: () => gsap.set(menu, { autoAlpha: 0 }) });
    }
    else gsap.to(contact, { autoAlpha: 0, scale: .95, duration: .45 * d, ease: 'power2.in', overwrite: true });
    if (!quick) { gsap.to(veil, { autoAlpha: 0, duration: .8 * d, delay: (el === menu ? .5 : .15) * d, ease: 'power2.inOut', overwrite: true }); lock(false); }
  };

  // links to #contact open the popup (capture phase: before site.js' smooth scroll on the same anchors)
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href="#contact"], [data-contact]');
    if (a && contact) { e.preventDefault(); e.stopPropagation(); show(contact); return; }
    if (e.target.closest('.h-menu, .ov-menu-btn')) { e.preventDefault(); e.stopPropagation(); open === menu ? hide() : show(menu); return; }
    if (e.target.closest('[data-ov-close]')) { e.preventDefault(); hide(); }
  }, true);
  addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
})();

/* Menu button over something green: it turns blue with green type (smooth, overlay.css), only while it touches it */
(() => {
  const green = c => /^rgba?\(15, 234, 89(, (1|0?\.[5-9]\d*))?\)$/.test(c);
  setInterval(() => {
    const btn = document.querySelector('.h-menu, .ov-menu-btn'); if (!btn || document.hidden) return;
    const r = btn.getBoundingClientRect();
    const hit = [[4, 4], [r.width - 4, 4], [r.width / 2, r.height / 2], [4, r.height - 4], [r.width - 4, r.height - 4]].some(([x, y]) => {
      for (const e of document.elementsFromPoint(r.left + x, r.top + y)) {
        if (btn.contains(e)) continue;
        const s = getComputedStyle(e), c = e instanceof SVGPathElement ? s.fill : s.backgroundColor;
        if (c !== 'rgba(0, 0, 0, 0)') return green(c);   // the first painted thing under the button decides
      }
      return false;
    });
    btn.classList.toggle('is-on-green', hit);
  }, 120);
})();

/* Phones: the top bar slides away on the way down and back on the way up (Leroy 2026-12-14) */
(() => {
  let last = scrollY;
  addEventListener('scroll', () => {
    const y = Math.max(0, scrollY), d = y - last;
    if (Math.abs(d) < 6) return;   // ignore jitter
    last = y;
    document.documentElement.classList.toggle('is-nav-away', d > 0 && y > 80);
  }, { passive: true });
})();
