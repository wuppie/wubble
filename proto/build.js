/* Webflow-only: rebuild what Webflow cannot hold (real tags, images, CMS rich text -> prototype markup). Runs before the prototype's scripts. */
(base => {
  const $ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
  const img = (src, o = {}) => { const i = new Image(); i.src = base + 'img/' + src; i.alt = o.alt || ''; if (o.w) { i.width = o.w; i.height = o.w; } return i; };
  // <div data-img="file.svg"> -> <img>
  $('[data-img]').forEach(d => { const i = img(d.dataset.img, { alt: d.dataset.alt, w: d.dataset.w }); if ('poster' in d.dataset) i.setAttribute('data-character-poster', ''); d.replaceWith(i); });
  // <div data-tag="button"> -> real <button>
  $('[data-tag]').forEach(d => { const n = el(d.dataset.tag, d.className, ...d.childNodes); [...d.attributes].forEach(a => { if (a.name !== 'data-tag' && a.name !== 'class') n.setAttribute(a.name, a.value); }); d.replaceWith(n); });
  // about: carousel photos (placeholders, literal from about.html)
  const cloth = document.querySelector('[data-cloth]');
  if (cloth) cloth.innerHTML = "<img src=\"https://picsum.photos/seed/dees-zen/840/1120\" alt=\"Zen Lifestyle\" data-lede=\"Placeholder: korte omschrijving van wat Dees voor Zen Lifestyle deed.\" data-facts=\"Klant|Zen Lifestyle;Dienst|volgt;Jaar|volgt\"><img src=\"https://picsum.photos/seed/dees-plus/840/1120\" alt=\"Plus\" data-lede=\"Placeholder: korte omschrijving van wat Dees voor Plus deed.\" data-facts=\"Klant|Plus;Dienst|volgt;Jaar|volgt\"><img src=\"https://picsum.photos/seed/dees-gamma/840/1120\" alt=\"Gamma\" data-lede=\"Placeholder: korte omschrijving van wat Dees voor Gamma deed.\" data-facts=\"Klant|Gamma;Dienst|volgt;Jaar|volgt\"><img src=\"https://picsum.photos/seed/dees-wijchen/840/1120\" alt=\"Woonboulevard Wijchen\" data-lede=\"Placeholder: korte omschrijving van wat Dees voor Woonboulevard Wijchen deed.\" data-facts=\"Klant|Woonboulevard Wijchen;Dienst|volgt;Jaar|volgt\"><img src=\"https://picsum.photos/seed/dees-sticky/840/1120\" alt=\"Sticky Stuff\" data-lede=\"Placeholder: korte omschrijving van wat Dees voor Sticky Stuff deed.\" data-facts=\"Klant|Sticky Stuff;Dienst|volgt;Jaar|volgt\"><img src=\"https://picsum.photos/seed/dees-foedsie/840/1120\" alt=\"Foedsie\" data-lede=\"Placeholder: korte omschrijving van wat Dees voor Foedsie deed.\" data-facts=\"Klant|Foedsie;Dienst|volgt;Jaar|volgt\"><img src=\"https://picsum.photos/seed/dees-euromaxx/840/1120\" alt=\"Euromaxx\" data-lede=\"Placeholder: korte omschrijving van wat Dees voor Euromaxx deed.\" data-facts=\"Klant|Euromaxx;Dienst|volgt;Jaar|volgt\"><img src=\"https://picsum.photos/seed/dees-pyra/840/1120\" alt=\"Pyranello\" data-lede=\"Placeholder: korte omschrijving van wat Dees voor Pyranello deed.\" data-facts=\"Klant|Pyranello;Dienst|volgt;Jaar|volgt\">";
  // service: CMS rich text (one H3 per item, text under it) -> process rows and faq items
  const pairs = sel => $(sel + ' h3').map(h => [h.textContent.trim(), h.nextElementSibling ? h.nextElementSibling.textContent.trim() : '']);
  const pin = document.querySelector('.sv-pin');
  if (pin) pairs('.sv-src-steps').forEach(([head, text], i) => {
    const [label, ...rest] = head.split(' – '), nr = '0' + (i + 1);
    const line = el('div', 'sv-row_line', el('i'), img('asterisk-green-70.svg', { w: 20 })); line.setAttribute('aria-hidden', 'true');
    pin.append(el('article', 'sv-row', line, el('div', 'sv-row_in',
      el('div', 'sv-media', el('div', 'sv-card', el('span', 'sv-num', nr))),
      el('div', 'sv-content', el('p', 'sv-kicker', nr + '. ' + label), el('h3', 'sv-title', rest.join(' – ') || label), el('p', 'sv-lead inter', text)))));
  });
  const list = document.querySelector('.sv-faq_list');
  if (list) pairs('.sv-src-faq').forEach(([q, a], i) => {
    const b = el('button', 'sv-q', q); b.type = 'button'; b.setAttribute('aria-expanded', !i);
    list.append(el('div', i ? 'sv-item' : 'sv-item is-open', b, el('div', 'sv-a', el('div', '', el('p', 'inter', a)))));
  });
  // service hero: screen readers get the second big word inside the h1
  const h1 = pin && document.querySelector('h1.v3-hero_big'), right = document.querySelector('.v3-hero_big.is-right');
  if (h1 && right) { h1.append(' ', el('span', 'sr-only', right.textContent.toLowerCase())); right.setAttribute('aria-hidden', 'true'); }
})(document.currentScript.dataset.base);
