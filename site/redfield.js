// Test (2026-11-23), after accentboissons.com: the hero red (#ff003d) against light grey-pink, with one big soft, slowly
// moving wave as the edge; the bands drift with scroll; film grain. Canvas sits fixed behind the .s-page content.
// Text that reads its background: the edge is computed with the same formula in JS (same scroll + time, same frame), so every
// line / title letter knows how much red is behind it and eases to white on red and to red on light.
(() => {
  const page = document.querySelector('.s-page');
  if (!page) return;
  const c = document.createElement('canvas'); c.className = 's-redfield'; c.setAttribute('aria-hidden', 'true'); page.prepend(c);
  const gl = c.getContext('webgl', { antialias: false });
  if (!gl) return;

  // ---- the field: keep GLSL and JS in sync (smooth sines only, so GPU and CPU give the same edge) ----
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `precision highp float;
    uniform vec2 r; uniform float t, s;
    float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }   // even, pattern-free grain
    float field(float x, float y, float asp){
      float warp = .45 * sin(x * asp * 1.6 + s * 1.3 + t * .10) + .35 * sin(x * asp * .9 - y * 1.2 - s * .7 - t * .07);   // one big slow wave
      float dome = .06 - .5 * (x - .5) * (x - .5);                                           // red arches up in the middle
      float f = .5 - .5 * cos((y + dome + s) * 3.14159 * .95 + warp);                         // light above, red below; scroll shifts the bands
      return smoothstep(.12, .88, f);                                                         // wide misty transition
    }
    void main(){
      vec2 uv = gl_FragCoord.xy / r; float y = 1. - uv.y;
      float red = field(uv.x, y, r.x / r.y);
      vec3 rd = mix(vec3(1., 0., .239), vec3(.89, 0., .2), uv.x * .4 + (1. - uv.y) * .6);    // hero red #ff003d, a touch deeper low/right
      vec3 col = mix(vec3(.925, .906, .910), rd, red);                                        // light #ece7e8
      col += (ign(gl_FragCoord.xy + floor(t * 24.) * 5.588) - .5) * .07;                      // fine film grain
      gl_FragColor = vec4(col, 1.);
    }`;
  const smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
  const field = (x, y, asp, s, t) => {
    const warp = .45 * Math.sin(x * asp * 1.6 + s * 1.3 + t * .10) + .35 * Math.sin(x * asp * .9 - y * 1.2 - s * .7 - t * .07);
    const dome = .06 - .5 * (x - .5) * (x - .5);
    const f = .5 - .5 * Math.cos((y + dome + s) * Math.PI * .95 + warp);
    return smooth(.12, .88, f);
  };

  const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn('[redfield]', gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const ur = gl.getUniformLocation(pr, 'r'), ut = gl.getUniformLocation(pr, 't'), us = gl.getUniformLocation(pr, 's');
  const dpr = Math.min(matchMedia('(pointer: coarse)').matches ? 1 : 1.5, devicePixelRatio || 1);   // phone GPU budget
  const size = () => { c.width = Math.round(innerWidth * dpr); c.height = Math.round(innerHeight * dpr); gl.viewport(0, 0, c.width, c.height); };
  size(); addEventListener('resize', size);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- text units: split lines and title letters where they exist, otherwise the element itself ----
  const SKIP = '.s-hero_card, .s-hero_head, .button, .s-how_dees, canvas';
  let units = [];
  const scan = () => {
    const out = [];
    page.querySelectorAll('h1, h2, h3, p, li, .s-clients_track > span, .nav_component a').forEach(el => {
      if (el.closest(SKIP)) return;
      const lines = el.querySelectorAll('.split-line');
      const chars = el.hasAttribute('data-letter') ? [...el.querySelectorAll('div')].filter(d => !d.querySelector('div')) : [];
      (chars.length ? chars : lines.length ? [...lines] : [el]).forEach(u => out.push(u));
    });
    units = out.map(el => units.find(o => o.el === el) || { el, k: -1 });
  };
  scan(); let scans = 0; const rescan = setInterval(() => { scan(); if (++scans > 8) clearInterval(rescan); }, 700);   // SplitText splits after the fonts load
  addEventListener('resize', scan);
  const RED = [255, 0, 61];
  const paint = (u, k) => { u.el.style.color = `rgb(${Math.round(RED[0] + (255 - RED[0]) * k)},${Math.round(RED[1] + (255 - RED[1]) * k)},${Math.round(RED[2] + (255 - RED[2]) * k)})`; };

  let sm = 0, last = 0;
  (function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
    sm += (scrollY / innerHeight * .55 - sm) * .08;   // eased scroll, so the bands drift smoothly
    const t = still ? 0 : now / 1000, W = innerWidth, H = innerHeight, asp = W / H;
    gl.uniform2f(ur, c.width, c.height); gl.uniform1f(ut, t); gl.uniform1f(us, sm);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // read every position first, then write colours (no layout thrash)
    const rects = units.map(u => u.el.getBoundingClientRect());
    const ease = 1 - Math.exp(-dt * 5);   // ~0.2 s to settle, frame-rate independent
    units.forEach((u, i) => {
      const b = rects[i]; if (b.bottom < 0 || b.top > H || !b.width) return;
      // white from ~35% red behind it: red text on the pink mist reads badly
      const target = smooth(.22, .48, field((b.left + b.width / 2) / W, (b.top + b.height / 2) / H, asp, sm, t));
      const k = u.k < 0 ? target : u.k + (target - u.k) * ease;
      if (Math.abs(k - u.k) > .002) { u.k = k; paint(u, k); }
    });
  })(0);
})();
