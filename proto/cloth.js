/* Cloth carousel (about page), rebuilt after tympanus.net/Demos/ClothCarousel (Jesper Landberg) in Dees' colours and type.
   - Endless diagonal strip of posters in 3D perspective, driven by the page scroll through the sticky section and by drag
     (with momentum). On first view the strip slides in from the right.
   - Each poster is a cloth sheet: a particle grid joined by distance constraints (position-based dynamics), its middle pinned
     to the poster's slot. No gravity; air drag acts along the surface normal and a weak spring pulls it back to flat. The speed
     a sheet feels from its pin is capped, so a fast drag cannot fold it through itself. A sheet at rest stops simulating.
   - Drawn with a soft shadow, a weave texture and a sheen on the folds.
   - Background: the project titles in a big column that follows the strip and bends with its speed, with a lens warp and a
     colour split / blur near the top and bottom.
   - Click a poster: it is lifted by the point that was clicked (that point moves first, the rest trails) to the front, and a
     blue info sheet (also cloth) flies in next to it. Click, Esc or scrolling closes it.
   Poster data comes from the [data-cloth-item] elements (editable in Webflow): img + [data-cloth-title|lede|dienst|jaar]. */
import * as THREE from 'https://esm.sh/three@0.186.1';

const el = document.querySelector('[data-cloth]');
if (el && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const BLUE = '#001be5', GREEN = '#0fea59', HND = '"Helvetica Now Display", "Helvetica Neue", Helvetica, Arial, sans-serif', INTER = 'Inter, system-ui, sans-serif';
  // empty Webflow image elements keep the old picsum placeholder; a photo chosen in the Designer replaces it
  const SEEDS = ['zen', 'plus', 'gamma', 'wijchen', 'sticky', 'foedsie', 'euromaxx', 'pyra'];
  const data = [...el.querySelectorAll('[data-cloth-item]')].map((it, n) => {
    const text = k => it.querySelector(`[data-cloth-${k}]`)?.textContent.trim() || '';
    const src = it.querySelector('img')?.getAttribute('src') || '', title = text('title');
    return { src: !src || src.includes('placeholder') ? `https://picsum.photos/seed/dees-${SEEDS[n % 8]}/840/1120` : src, title, lede: text('lede'),
      facts: [['Klant', title], ['Dienst', text('dienst')], ['Jaar', text('jaar')]].filter(f => f[1]) };
  });
  el.querySelectorAll('[data-cloth-item]').forEach(i => i.remove());
  const coarse = matchMedia('(pointer: coarse)').matches;
  const r = new THREE.WebGLRenderer({ antialias: !coarse });
  r.setPixelRatio(Math.min(coarse ? 1.25 : 2, devicePixelRatio || 1));               // phone GPU budget
  r.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
  el.appendChild(r.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, 10, 20000);
  const strip = new THREE.Group(); scene.add(strip);                                   // tilted strip; posters run along its x axis
  const ROLL_WIDE = 0.56, ROLL_TALL = 0.34, TURN = -0.65;                              // demo: strip rolled into a diagonal, posters turned in depth
  const qTurn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), TURN);
  const NX = 15, NY = 20, N = NX * NY, PIN = [];                                       // grid 15 x 20 (3:4); pinned middle patch
  for (let j = 9; j <= 10; j++) for (let i = 6; i <= 8; i++) PIN.push(j * NX + i);
  const DRAG = 0.1, DAMP = 0.97, SPRING = 0.05, ITER = 12;

  // constraint pairs: structural, shear, bend (skip one) with their stiffness
  const pairs = [];
  const add = (i, j, di, dj, k) => { const a = i + di, b = j + dj; if (a >= 0 && a < NX && b < NY) pairs.push(j * NX + i, b * NX + a, k); };
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { add(i, j, 1, 0, 1); add(i, j, 0, 1, 1); add(i, j, 1, 1, 1); add(i, j, -1, 1, 1); add(i, j, 2, 0, .9); add(i, j, 0, 2, .9); }
  const C = pairs.length / 3, ca = new Int32Array(C), cb = new Int32Array(C), ck = new Float32Array(C), cl = new Float32Array(C);
  for (let n = 0; n < C; n++) { ca[n] = pairs[3 * n]; cb[n] = pairs[3 * n + 1]; ck[n] = pairs[3 * n + 2]; }

  // ---- background: title column (canvas texture) drawn full screen behind everything
  const tc = document.createElement('canvas'), LINE = 230; tc.width = 2600; tc.height = LINE * data.length;
  const ttex = new THREE.CanvasTexture(tc); ttex.generateMipmaps = false; ttex.minFilter = THREE.LinearFilter;
  const drawTitles = () => { const g = tc.getContext('2d'); g.clearRect(0, 0, tc.width, tc.height); g.fillStyle = '#fff';
    g.font = `700 200px ${HND}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    data.forEach((d, i) => g.fillText(d.title, tc.width / 2, LINE * (i + .5), tc.width - 40)); ttex.needsUpdate = true; };
  drawTitles(); document.fonts?.ready.then(drawTitles);
  const bgU = { uTex: { value: ttex }, uOff: { value: 0 }, uVel: { value: 0 }, uAsp: { value: 1 }, uLine: { value: .15 }, uRows: { value: data.length },
    uTexW: { value: tc.width / LINE }, uInk: { value: new THREE.Color(BLUE) } };
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: bgU, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.999, 1.0); }',
    fragmentShader: `uniform sampler2D uTex; uniform float uOff, uVel, uAsp, uLine, uRows, uTexW; uniform vec3 uInk; varying vec2 vUv;
      float ink(vec2 c){ float t = -c.y / uLine + uOff; vec2 st = vec2(c.x / (uTexW * uLine) + .5, 1. - fract(t / uRows));
        return st.x < 0. || st.x > 1. ? 0. : texture2D(uTex, st).a; }
      void main(){ vec2 c = vUv - .5; c.x *= uAsp;
        c *= 1. + .18 * dot(c, c);                                                  // lens warp
        c.x += uVel * c.y * c.y * .02;                                              // bends with the strip's speed
        float e = smoothstep(.18, .5, abs(c.y)), s = e * .018;                      // colour split + blur towards top and bottom
        vec3 a = vec3(0.);
        for (int k = -2; k <= 2; k++) { float o = float(k) * s * .5; a += vec3(ink(c + vec2(0., o + s)), ink(c + vec2(0., o)), ink(c + vec2(0., o - s))); }
        a = a / 5. * (.13 - .05 * e);
        gl_FragColor = vec4(mix(vec3(1.), uInk, a), 1.);
        #include <colorspace_fragment>
      }` }));
  bg.frustumCulled = false; bg.renderOrder = -1; scene.add(bg);

  // ---- sheets (posters + the info sheet)
  const shTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.filter = 'blur(12px)'; g.fillStyle = '#000'; g.fillRect(26, 22, 76, 84); return new THREE.CanvasTexture(c); })();
  const vert = `varying vec2 vUv; varying vec3 vN, vV;
    void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.); vV = mv.xyz; gl_Position = projectionMatrix * mv; }`;
  const frag = `uniform sampler2D uTex; uniform vec4 uCover; uniform vec3 uN0; uniform float uDim, uHas; varying vec2 vUv; varying vec3 vN, vV;
    void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
      vec3 c = uHas > .5 ? texture2D(uTex, vUv * uCover.xy + uCover.zw).rgb : vec3(.9);
      vec3 L = normalize(vec3(.35, .55, 1.)), V = normalize(-vV);
      float fold = clamp(length(n - uN0) * 1.6, 0., 1.);
      c *= 1. + 1.1 * (dot(n, L) - dot(uN0, L));                                    // light relative to the flat sheet: flat = true colour
      c += pow(1. - abs(dot(n, V)), 3.) * .12 * fold;                               // sheen on the folds
      c *= 1. - .035 * sin(vUv.x * 520.) * sin(vUv.y * 693.);                       // weave
      gl_FragColor = vec4(mix(c, vec3(1.), uDim), 1.);
      #include <colorspace_fragment>
    }`;
  const loader = new THREE.TextureLoader(); loader.setCrossOrigin('anonymous');
  const cover = (m, ia) => { const s = 3 / 4; m.uniforms.uCover.value.set(...(ia > s ? [s / ia, 1, (1 - s / ia) / 2, 0] : [1, ia / s, 0, (1 - ia / s) / 2])); };
  const makeSheet = () => {
    const geo = new THREE.PlaneGeometry(1, 1, NX - 1, NY - 1);
    const mat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide,
      uniforms: { uTex: { value: null }, uHas: { value: 0 }, uCover: { value: new THREE.Vector4(1, 1, 0, 0) }, uN0: { value: new THREE.Vector3(0, 0, 1) }, uDim: { value: 0 } } });
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; strip.add(mesh);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, opacity: .2, depthWrite: false }));
    shadow.frustumCulled = false; strip.add(shadow);
    const s = { mesh, geo, mat, shadow, pos: geo.attributes.position.array, prev: new Float32Array(N * 3), base: null, rest: new Float32Array(N * 3), w: new Float32Array(N),
      P: new THREE.Vector3(), L: new THREE.Vector3(), Q: qTurn.clone(), q0: new THREE.Quaternion(), cx: 0, still: 0, cap: 14, dim: 0 };
    setPins(s, PIN); return s;
  };
  const setPins = (s, list) => { s.w.fill(1); list.forEach(k => { s.w[k] = 0; }); s.still = 0; };
  const posters = data.map(d => { const s = makeSheet(); s.data = d;
    loader.load(d.src, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; s.mat.uniforms.uTex.value = t; s.mat.uniforms.uHas.value = 1; r.initTexture(t); cover(s.mat, t.image.width / t.image.height); });
    return s; });
  const info = makeSheet(); info.mesh.visible = info.shadow.visible = false;
  const ic = document.createElement('canvas'); ic.width = 900; ic.height = 1200;
  const itex = new THREE.CanvasTexture(ic); itex.colorSpace = THREE.SRGBColorSpace; itex.anisotropy = 4;
  info.mat.uniforms.uTex.value = itex; info.mat.uniforms.uHas.value = 1;
  const drawInfo = (d, i) => {                                                          // the info sheet: blue, white type, green details
    const g = ic.getContext('2d'), W2 = ic.width, P = 72; g.fillStyle = BLUE; g.fillRect(0, 0, W2, ic.height);
    g.font = `500 24px ${INTER}`; g.fillStyle = GREEN; g.textBaseline = 'top';
    g.fillText('NR. ' + String(i + 1).padStart(2, '0'), P, P); g.textAlign = 'right'; g.fillText('WERK VAN DEES', W2 - P, P); g.textAlign = 'left';
    g.fillStyle = '#fff'; g.font = `700 104px ${HND}`; g.fillText(d.title, P, 150, W2 - 2 * P);
    g.font = `500 34px ${INTER}`; let y = 300, line = '';
    for (const word of d.lede.split(' ')) { const t = line ? line + ' ' + word : word;
      if (g.measureText(t).width > W2 - 2 * P) { g.fillText(line, P, y); y += 46; line = word; } else line = t; }
    if (line) g.fillText(line, P, y);
    y = 640; g.font = `500 24px ${INTER}`;
    d.facts.forEach(([k, v]) => { g.fillStyle = GREEN; g.fillRect(P, y, W2 - 2 * P, 2); g.fillText(k.toUpperCase(), P, y + 22);
      g.fillStyle = '#fff'; g.textAlign = 'right'; g.fillText(v, W2 - P, y + 22); g.textAlign = 'left'; y += 76; });
    g.save(); g.beginPath(); g.rect(0, 960, W2, 240); g.clip(); g.globalAlpha = .22; g.fillStyle = GREEN;    // big ghost title, cut off at the bottom
    g.font = `700 330px ${HND}`; g.fillText(d.title.toUpperCase(), P - 10, 930, W2 * 3); g.restore();
    itex.needsUpdate = true;
  };

  // ---- layout (CSS px; at z = 0 one unit is one CSS px)
  let W = 1, H = 1, cw = 1, ch = 1, step = 1, span = 1, roll = ROLL_WIDE, D = 1;
  const qStripInv = new THREE.Quaternion(), tmp = new THREE.Vector3();
  const setRest = s => { for (let k = 0; k < N; k++) { tmp.set(s.base[3 * k], s.base[3 * k + 1], 0).applyQuaternion(s.Q); s.rest[3 * k] = tmp.x; s.rest[3 * k + 1] = tmp.y; s.rest[3 * k + 2] = tmp.z; } s.q0.copy(s.Q); };
  const flat = s => { setRest(s); s.L.copy(s.P);
    for (let k = 0; k < N; k++) for (let a = 0; a < 3; a++) { const o = 3 * k + a; s.pos[o] = s.prev[o] = s.P.getComponent(a) + s.rest[o]; } };
  const size = () => {
    W = el.clientWidth; H = el.clientHeight; r.setSize(W, H, false);
    D = (H / 2) / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)); cam.aspect = W / H; cam.position.set(0, 0, D); cam.updateProjectionMatrix();
    const u = Math.min(W / 1728, H / 1080, 1) * (W < 768 ? 1.6 : 1);
    cw = 380 * u; ch = cw * 4 / 3; step = cw + 50 * u; span = posters.length * step;
    roll = H > W ? ROLL_TALL : ROLL_WIDE; strip.rotation.z = roll; strip.updateMatrixWorld(); qStripInv.copy(strip.quaternion).invert();
    const base = new THREE.PlaneGeometry(cw, ch, NX - 1, NY - 1).attributes.position.array;
    [...posters, info].forEach(s => { s.base = base; s.shadow.scale.set(cw * 1.3, ch * 1.25, 1); });
    posters.forEach((s, i) => { s.cx = i * step - span / 2 + step / 2 + pos; s.P.set(s.cx, 0, 0); s.Q.copy(qTurn); flat(s); });
    info.Q.copy(qTurn); flat(info);
    for (let n = 0; n < C; n++) { const a = 3 * ca[n], b = 3 * cb[n]; cl[n] = Math.hypot(base[a] - base[b], base[a + 1] - base[b + 1], base[a + 2] - base[b + 2]); }
    bgU.uAsp.value = W / H; bgU.uLine.value = W < 768 ? .1 : .15;
  };

  // ---- one simulation step for a sheet whose pin frame (P, Q) may have moved
  const step1 = s => {
    if (!s.Q.equals(s.q0)) { setRest(s); s.still = 0; }
    const p = s.pos, q = s.prev, R = s.rest, w = s.w, P = s.P;
    const dx = P.x - s.L.x, dy = P.y - s.L.y, dz = P.z - s.L.z, m = Math.hypot(dx, dy, dz); s.L.copy(P);
    if (m > s.cap) { const f = (m - s.cap) / m;                                         // speed above the cap moves the sheet rigidly
      for (let k = 0; k < N; k++) { const o = 3 * k; p[o] += dx * f; q[o] += dx * f; p[o + 1] += dy * f; q[o + 1] += dy * f; p[o + 2] += dz * f; q[o + 2] += dz * f; } }
    if (m > .01) s.still = 0; else if (s.still > 90) return false;                    // a sheet at rest stops simulating
    const nrm = s.geo.attributes.normal.array; let e = 0;
    for (let k = 0; k < N; k++) { const o = 3 * k, tx = P.x + R[o], ty = P.y + R[o + 1], tz = P.z + R[o + 2];
      if (!w[k]) { p[o] = q[o] = tx; p[o + 1] = q[o + 1] = ty; p[o + 2] = q[o + 2] = tz; continue; }
      let vx = (p[o] - q[o]) * DAMP, vy = (p[o + 1] - q[o + 1]) * DAMP, vz = (p[o + 2] - q[o + 2]) * DAMP;
      const vn = (vx * nrm[o] + vy * nrm[o + 1] + vz * nrm[o + 2]) * DRAG;               // air drag along the surface normal
      vx -= nrm[o] * vn; vy -= nrm[o + 1] * vn; vz -= nrm[o + 2] * vn;
      q[o] = p[o]; q[o + 1] = p[o + 1]; q[o + 2] = p[o + 2];
      p[o] += vx + (tx - p[o]) * SPRING; p[o + 1] += vy + (ty - p[o + 1]) * SPRING; p[o + 2] += vz + (tz - p[o + 2]) * SPRING;
      e += vx * vx + vy * vy + vz * vz;
    }
    for (let it = 0; it < ITER; it++) for (let n = 0; n < C; n++) {
      const a = ca[n], b = cb[n], wa = w[a], wb = w[b], ws = wa + wb; if (!ws) continue;
      const A = 3 * a, B = 3 * b, ex = p[B] - p[A], ey = p[B + 1] - p[A + 1], ez = p[B + 2] - p[A + 2];
      const len = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1,   // not Math.hypot: 5x slower, this runs ~150k times a frame
        f = (len - cl[n]) / len / ws * ck[n];
      p[A] += ex * f * wa; p[A + 1] += ey * f * wa; p[A + 2] += ez * f * wa;
      p[B] -= ex * f * wb; p[B + 1] -= ey * f * wb; p[B + 2] -= ez * f * wb;
    }
    s.still = e < N * .002 ? s.still + 1 : 0;
    return true;
  };
  const drawSheet = (s, live) => {
    if (live) { s.geo.attributes.position.needsUpdate = true; s.geo.computeVertexNormals(); }
    s.mat.uniforms.uN0.value.set(0, 0, 1).applyQuaternion(s.Q).applyQuaternion(strip.quaternion);   // flat normal in view space
    s.mat.uniforms.uDim.value = s.dim;
    s.shadow.position.set(16, -24, -50).applyQuaternion(s.Q).add(s.P); s.shadow.quaternion.copy(s.Q); s.shadow.material.opacity = .2 * (1 - s.dim);
  };

  // ---- input: page scroll through the sticky section, drag along the strip's axis with momentum, click to open
  const sec = el.closest('section');
  let pos = 0, last = 0, dragT = 0, drag = 0, down = false, sx = 0, sy = 0, px = 0, py = 0, flick = 0, vel = 0, intro = -1;
  size(); addEventListener('resize', size);
  el.addEventListener('pointerdown', e => { down = true; sx = px = e.clientX; sy = py = e.clientY; flick = 0; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; });
  el.addEventListener('pointermove', e => { if (!down || open.s) return;
    const d = (e.clientX - px) * Math.cos(roll) - (e.clientY - py) * Math.sin(roll); dragT += d; flick = d; px = e.clientX; py = e.clientY; });
  const up = e => { if (!down) return; down = false; el.style.cursor = 'grab';
    if (Math.hypot(e.clientX - sx, e.clientY - sy) < 6) click(e); else dragT += flick * 14; };       // a flick keeps going
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);

  // open / close
  const open = { s: null, u: 0, T: 0, k: 0, y: 0, from: { p: new THREE.Vector3(), q: new THREE.Quaternion() } };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const front = (side, p, q) => {                                                       // where a sheet sits when open, in strip space
    const s = Math.min(.74 * H / ch, .43 * W / cw), z = D - D / s, x = side * (cw / 2 + 24 / s);
    p.set(x, 0, z).applyQuaternion(qStripInv); q.copy(qStripInv);
  };
  const click = e => {
    if (open.s) { if (open.T === 1) close(); return; }
    const rc = el.getBoundingClientRect(); ndc.set((e.clientX - rc.left) / rc.width * 2 - 1, -(e.clientY - rc.top) / rc.height * 2 + 1);
    ray.setFromCamera(ndc, cam); posters.forEach(s => s.geo.computeBoundingSphere());
    const hit = ray.intersectObjects(posters.map(s => s.mesh))[0]; if (!hit) return;
    const s = posters.find(x => x.mesh === hit.object), i = posters.indexOf(s);
    open.s = s; open.T = 1; open.y = scrollY; open.k = Math.round((1 - hit.uv.y) * (NY - 1)) * NX + Math.round(hit.uv.x * (NX - 1));
    setPins(s, [open.k]); s.cap = 60;                                                    // lifted by the clicked point; the rest trails
    drawInfo(s.data, i); info.mesh.visible = info.shadow.visible = true;
    info.P.set(W * .9, -H * .8, -200).applyQuaternion(qStripInv); info.Q.copy(qTurn); flat(info); info.cap = 60;
    open.from.p.copy(info.P); open.from.q.copy(info.Q);
  };
  const close = () => { if (!open.s || open.T === 0) return; open.T = 0; setPins(open.s, [open.k]); };
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  const fp = new THREE.Vector3(), fq = new THREE.Quaternion(), slotQ = qTurn;
  const runOpen = dt => {
    const o = open, s = o.s; if (!s) return;
    if (Math.abs(scrollY - o.y) > 80) close();
    o.u = Math.max(0, Math.min(1, o.u + (o.T ? dt : -dt) / 1.1)); const e = ease(o.u), e2 = ease(Math.max(0, Math.min(1, o.u * 1.25 - .25)));
    front(-1, fp, fq); s.P.set(s.cx, 0, 0).lerp(fp, e); s.Q.copy(slotQ).slerp(fq, e);
    front(1, fp, fq); info.P.copy(o.from.p).lerp(fp, e2); info.Q.copy(o.from.q).slerp(fq, e2);
    posters.forEach(x => { x.dim = x === s ? 0 : .78 * e; if (x !== s) x.still = Math.min(x.still, 80); });
    if (o.u === 1 && o.T === 1 && s.w[PIN[0]]) { setPins(s, PIN); }                   // landed: hold it by the middle again
    if (o.u === 0) { setPins(s, PIN); s.cap = 14; info.mesh.visible = info.shadow.visible = false; o.s = null; }
  };

  // ---- loop
  r.debug.checkShaderErrors = false; r.render(scene, cam);   // build the shaders at load, not at first sight (that stopped the scroll)
  const clock = new THREE.Clock();
  (function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(.05, clock.getDelta());
    const rr = sec.getBoundingClientRect();
    if (rr.bottom < 0 || rr.top > innerHeight) return;
    if (intro < 0) intro = 0;                                                           // first view: slide in from the right
    intro = Math.min(1, intro + dt / 1.8);
    const p = Math.min(1, Math.max(0, -rr.top / Math.max(1, rr.height - innerHeight)));
    if (!open.s) { drag += (dragT - drag) * .1; pos += (-p * span * .6 + drag + (1 - ease(intro)) * W * 1.6 - pos) * .09; }
    const d = pos - last; last = pos; vel += (d - vel) * .15;
    bgU.uVel.value = THREE.MathUtils.clamp(vel, -60, 60); bgU.uOff.value = (-pos - posters[0].cx0) / step + .5;
    posters.forEach(s => {
      s.cx += d;                                                                        // endless strip centred on the screen
      const wrap = s.cx > span / 2 ? -span : s.cx < -span / 2 ? span : 0;
      if (wrap) { s.cx += wrap; s.L.x += wrap; if (s !== open.s) s.P.x += wrap; for (let k = 0; k < N; k++) { s.pos[3 * k] += wrap; s.prev[3 * k] += wrap; } }
      if (s !== open.s) s.P.set(s.cx, 0, 0);
    });
    runOpen(dt);
    posters.forEach(s => drawSheet(s, step1(s)));
    if (info.mesh.visible) drawSheet(info, step1(info));
    r.render(scene, cam);
  })();
  posters.forEach(s => { s.cx0 = s.cx; });                                             // slot of each poster at pos 0: the title column lines up with it
}
