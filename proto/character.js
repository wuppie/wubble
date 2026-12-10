/*!
 * Dees — animated 3D character (Mixamo FBX) for hero + bottom section.
 * ES module. Webflow: <script type="module" src=".../dees-character.js"></script> (after GSAP).
 *
 * Hooks (all editable as custom attributes):
 *  [data-character="hero"]  data-anim-preload="…hiphop.fbx" (also the skinned model) data-anim-idle="…idle.fbx"
 *  [data-character="cta"]   data-anim-walk="…walk.fbx" data-anim-kick="…kick.fbx" (model = data-model or hero preload file)
 *  [data-character-poster]  fallback image inside each, hidden once the 3D model is on screen.
 * Talks to the preloader in dees-site.js via window events: dees:char-progress {p:0..1}, dees:preloader-exit.
 */
import * as THREE from 'https://esm.sh/three@0.186.1';
import { FBXLoader } from 'https://esm.sh/three@0.186.1/examples/jsm/loaders/FBXLoader.js';
import * as SkeletonUtils from 'https://esm.sh/three@0.186.1/examples/jsm/utils/SkeletonUtils.js';
import { GLTFLoader } from 'https://esm.sh/three@0.186.1/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'https://esm.sh/three@0.186.1/examples/jsm/environments/RoomEnvironment.js';
import { DRACOLoader } from 'https://esm.sh/three@0.186.1/examples/jsm/loaders/DRACOLoader.js';
import { RoundedBoxGeometry } from 'https://esm.sh/three@0.186.1/examples/jsm/geometries/RoundedBoxGeometry.js';
const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(new DRACOLoader().setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/'));   // models are Draco-compressed (v6+)
const texLoader = new THREE.TextureLoader();

const loader = new FBXLoader();
const cache = {};
// Asset base: [data-asset-base] on the page wrapper (e.g. jsDelivr on your GitHub repo).
// Relative paths are tried on the base first, then locally — so the design preview keeps working before upload.
const assetBase = () => { const el = document.querySelector('[data-asset-base]'); return el ? el.getAttribute('data-asset-base') || '' : ''; };
const candidates = url => {
  if (!url) return [];
  if (/^(https?:)?\/\//.test(url)) return [url];
  const b = assetBase(); if (!b) return [url];
  const root = b.replace(/\/?$/, '/'), clean = url.replace(/^\.?\//, ''), file = clean.split('/').pop();
  return [...new Set([root + file, root + clean, url])];
};
// .json = AnimationClip (tiny), .glb/.gltf = model, anything else = FBX
const loadOne = (u, onProg) => {
  const pr = e => { if (e && e.total && onProg) onProg(e.loaded / e.total); };
  if (/\.json(\?|#|$)/i.test(u)) return fetch(u).then(r => { if (!r.ok) throw new Error(r.status + ' ' + u); return r.json(); })
    .then(js => { onProg && onProg(1); return { animations: [THREE.AnimationClip.parse(js)] }; });
  if (/\.(glb|gltf)(\?|#|$)/i.test(u)) return new Promise((ok, no) => gltfLoader.load(u, g => { g.scene.animations = g.animations || []; ok(g.scene); }, pr, no));
  return new Promise((ok, no) => loader.load(u, ok, pr, no));
};
const texCache = {};
const loadTex = (url, flip, linear) => {
  if (!url) return Promise.resolve(null);
  if (!texCache[url]) texCache[url] = (async () => {
    let err; for (const u of candidates(url)) { try { const t = await texLoader.loadAsync(u); t.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.flipY = flip; t.anisotropy = 8; t.needsUpdate = true; return t; } catch (e) { err = e; } }
    throw err;
  })();
  return texCache[url];
};
const applyTex = (obj, tex, nrm, ns) => { if (!tex && !nrm) return; obj.traverse(o => { if (!o.isMesh) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
  if (tex) { m.map = tex; m.color && m.color.set(0xffffff); }
  if (nrm && 'normalMap' in m) { m.normalMap = nrm; m.normalScale && m.normalScale.set(ns, ns); }
  m.needsUpdate = true; }); }); };
const normalOpts = el => ({ url: el && el.getAttribute('data-normal-map'), scale: el && el.hasAttribute('data-normal-scale') ? parseFloat(el.getAttribute('data-normal-scale')) : 1 });
const loadFBX = (url, onProg) => {
  if (!cache[url]) cache[url] = (async () => {
    let err; for (const u of candidates(url)) { try { return await loadOne(u, onProg); } catch (e) { err = e; } }
    throw err || new Error('no url');
  })();
  return cache[url];
};
const emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));
const heroWarm = () => { if (window.__deesHeroWarm) return; window.__deesHeroWarm = true; emit('dees:warm'); emit('dees:hero-warm'); };
const wait = (test, ms = 15000) => new Promise(res => { const t0 = performance.now(); const i = setInterval(() => { const v = test(); if (v || performance.now() - t0 > ms) { clearInterval(i); res(v); } }, 50); });

// keep animations in place: lock Hips X/Z to their first-frame value
// + match Hips height to the target model's bind pose and drop scale tracks (unit mismatch = size jump)
function clipOf(fbx, target) {
  const src = fbx.animations && fbx.animations[0];
  if (!src) return null;
  const c = src.clone();
  let hipsY = null;
  if (target) target.traverse(o => { if (hipsY === null && o.isBone && /Hips$/.test(o.name)) hipsY = o.position.y; });
  c.tracks = c.tracks.filter(t => !/\.scale$/.test(t.name));
  c.tracks.forEach(t => {
    if (/Hips\.position$/.test(t.name)) {
      const v = t.values, x0 = v[0], z0 = v[2], y0 = v[1];
      const k = (hipsY && y0 && Math.abs(hipsY / y0 - 1) > .15) ? hipsY / y0 : 1;
      for (let i = 0; i < v.length; i += 3) { v[i] = x0 * k; v[i + 1] *= k; v[i + 2] = z0 * k; }
    } else if (/\.position$/.test(t.name) && !/Hips/.test(t.name)) t.__drop = true;
  });
  c.tracks = c.tracks.filter(t => !t.__drop);
  return c;
}
// smooth normals welded by position (UV seams no longer show as hard edges)
function smoothNormals(g) {
  const p = g.attributes.position, n = p.count, idx = g.index ? g.index.array : null;
  const key = new Int32Array(n), map = new Map(); let k = 0;
  for (let i = 0; i < n; i++) { const s = Math.round(p.getX(i) * 1e3) + ',' + Math.round(p.getY(i) * 1e3) + ',' + Math.round(p.getZ(i) * 1e3); let v = map.get(s); if (v === undefined) { v = k++; map.set(s, v); } key[i] = v; }
  const acc = new Float32Array(k * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const tri = idx ? idx.length : n;
  for (let t = 0; t < tri; t += 3) {
    const i0 = idx ? idx[t] : t, i1 = idx ? idx[t + 1] : t + 1, i2 = idx ? idx[t + 2] : t + 2;
    a.fromBufferAttribute(p, i0); b.fromBufferAttribute(p, i1); c.fromBufferAttribute(p, i2);
    c.sub(b); a.sub(b); c.cross(a); // area-weighted face normal
    for (const i of [i0, i1, i2]) { const q = key[i] * 3; acc[q] += c.x; acc[q + 1] += c.y; acc[q + 2] += c.z; }
  }
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const q = key[i] * 3, x = acc[q], y = acc[q + 1], z = acc[q + 2], l = Math.hypot(x, y, z) || 1; out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l; }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
}
// measure the SKINNED bounds (bind pose), put feet on y=0 and centre x/z; returns height
function fit(obj) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3();
  obj.traverse(o => { if (o.isSkinnedMesh) { o.computeBoundingBox(); box.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld)); } else if (o.isMesh) box.expandByObject(o); });
  if (box.isEmpty()) return 180;
  const c = box.getCenter(new THREE.Vector3());
  obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= box.min.y;
  return box.max.y - box.min.y;
}
// v20 (Pixar look, 2026-12-01). One body material; orm map = ao, roughness, skin mask. The masks steer: warm light that creeps past the shadow
// edge on skin, a soft (not wet) shine on the hair, hardly any shine on the knit. Tuned in prototype/test-v8.html.
const KEY_DIR = new THREE.Vector3(-1.7, 1.9, 2.4).normalize();
// blinking (hero only): 0 = open, 1 = shut. One uniform object for every renderer; the hero sets it around its own draw, so the others stay at 0.
// d = place in the open eye (rest pose, Meshy units), same lid arc as the bake (render10.py)
const BLINK = { value: 0 };
const LID = `uniform float blink; vec3 eyeAt(vec3 p) { vec3 q = p / 94.7; return vec3(q.xy - (q.x > 0. ? vec2(.0604, .6782) : vec2(-.062, .6745)), q.x > 0. ? 1. : -1.); }
float lidOpen(vec3 d) { return .0222 + d.x * .10 * d.z - 12. * d.x * d.x; } float lidShut(vec3 d) { return -.0262 + 7. * d.x * d.x; }
`;
function lookV20(m) {
  if (m.userData.v20) return; m.userData.v20 = true;
  if (m.name === 'dees-v20-lash') m.onBeforeCompile = s => {   // the lash hairs ride on the lid edge and tip over
    s.uniforms.blink = BLINK;
    s.vertexShader = LID + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    if (blink > 0.) { vec3 d = eyeAt(position), c = vec3(clamp(d.x, -.033, .033), d.yz); float up = d.y - lidOpen(c);
      transformed.y += 94.7 * (mix(lidOpen(c), lidShut(c), blink) + up * mix(1., -.6, blink) - d.y); transformed.z += .6 * blink; }`);
  };
  if (m.name !== 'dees-v20') { m.side = THREE.DoubleSide; return; }
  m.metalness = 0; m.metalnessMap = null; m.roughness = 1; m.aoMapIntensity = .8; m.side = THREE.FrontSide;
  if (m.map) { m.map.anisotropy = 8; if (matchMedia('(pointer: coarse)').matches) halve(m.map); }   // phones: 2048 instead of 4096 (GPU memory)
  m.onBeforeCompile = s => {
    s.uniforms.keyDir = { value: KEY_DIR }; s.uniforms.blink = BLINK;
    s.vertexShader = 'varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = position;');
    s.fragmentShader = 'uniform vec3 keyDir; varying vec3 vRest;\n' + LID + s.fragmentShader
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
    float lidA = 0., lidSkin = 0.;
    if (blink > 0. && vRest.z > 12.) {   // only the painted eye (no skin in the mask) inside the eye opening
      vec3 d = eyeAt(vRest); float lid = mix(lidOpen(d), lidShut(d), blink);
      float inEye = (1. - smoothstep(.75, .95, texture2D(roughnessMap, vRoughnessMapUv).b / .42)) * (1. - smoothstep(.044, .047, abs(d.x))) * step(d.y, lidOpen(d)) * step(-.034, d.y);
      float up = d.y - lidOpen(d); inEye = max(inEye, smoothstep(-.0022, -.0012, up) * (1. - smoothstep(.0105, .0125, up)) * (1. - smoothstep(.040, .046, abs(d.x))) * (1. - smoothstep(.3, .6, diffuseColor.r)));   // the open lash line is baked as skin
      float over = inEye * max(smoothstep(-.0005, .0005, d.y - lid), smoothstep(.85, 1., blink)), w = mix(.0034, .0024, blink) * (1. - smoothstep(.030, .041, abs(d.x)));
      float edge = (1. - smoothstep(w, w + .0009, abs(d.y - lid - .0014))) * step(.0001, w) * inEye;
      diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(.92, .50, .36), over), vec3(.004, .003, .003), edge);
      lidA = max(over, edge); lidSkin = over * (1. - edge); roughnessFactor = mix(roughnessFactor, .5, lidA);
    }`)
    .replace('#include <normal_fragment_maps>', `vec3 smoothN = normal;
    #include <normal_fragment_maps>
    vec3 masks = texture2D(roughnessMap, vRoughnessMapUv).rgb;   // ao, roughness, skin
    float hairMask = (1. - smoothstep(.018, .05, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)))) * smoothstep(.34, .39, masks.g) * (1. - smoothstep(.78, .86, masks.g)) * (1. - smoothstep(.03, .1, masks.b));
    normal = normalize(mix(normal, smoothN, hairMask * .55));   // calms the small scratches`)
    .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
    material.roughness = mix(material.roughness, .56, hairMask * .75); material.specularColor *= 1. - .42 * hairMask; material.specularF90 *= 1. - .55 * hairMask;
    float cloth = smoothstep(.86, .93, texture2D(roughnessMap, vRoughnessMapUv).g);   // knit: hardly any shine, so it stays black
    material.specularColor *= 1. - .9 * cloth; material.specularF90 *= 1. - .9 * cloth;`)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    float skinMask = mix(texture2D(roughnessMap, vRoughnessMapUv).b / .42, lidSkin, lidA);   // baked as subsurface weight (max .42)
    float ndl = dot(normal, normalize((viewMatrix * vec4(keyDir, 0.)).xyz)), fres = pow(1. - max(0., dot(normal, normalize(vViewPosition))), 3.);
    float wrap = max(0., (ndl + .6) / 1.6) - max(0., ndl);
    reflectedLight.directDiffuse += skinMask * diffuseColor.rgb * (vec3(.60, .25, .19) * wrap * .8 + vec3(.45, .22, .18) * fres * .35);
    reflectedLight.directSpecular += hairMask * vec3(.022, .014, .012) * (fres * .7 + .2 * max(0., ndl));   // a soft brown glow instead of a wet shine
    reflectedLight.directSpecular += cloth * vec3(.05, .045, .05) * fres;`);
  };
  m.customProgramCacheKey = () => 'dees-v20';
}
function halve(t) { const i = t.image, c = document.createElement('canvas'); if (!i || i.width < 4096) return; c.width = i.width / 2; c.height = i.height / 2; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); t.image = c; t.needsUpdate = true; }
// soft boxes the figure reflects (made once per renderer)
function studioEnv(r) {
  const s = new THREE.Scene(); s.background = new THREE.Color(.40, .37, .37);
  const box = (c, i, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(0xffead8, 4.2, 6, 6, -5, 4, 6); box(0xffeee8, 1.2, 5, 5, 6, 1.5, 4); box(0xfff6f0, 1.5, 8, 5, 0, 8, 0); box(0xffe4d2, 2.6, 2.5, 7, 6, 3, -5); box(0xdfe8ff, 2.4, 2.5, 7, -6, 3, -5); box(0xffd2bd, .8, 8, 4, 0, -5, 4);
  const p = new THREE.PMREMGenerator(r), t = p.fromScene(s, .06).texture; p.dispose(); return t;
}
// a Studio model on the hero is used by every figure on the page, with its own textures and look
const studioOf = h => { const u = h && h.getAttribute('data-model'); return u && /studio-v[0-9]+/.test(u) ? u : null; };
// SkeletonUtils.clone shares materials, and patching one twice breaks its shader: each figure gets its own copy
const ownMats = o => { o.traverse(m => { if (m.isMesh) m.material = Array.isArray(m.material) ? m.material.map(x => x.clone()) : m.material.clone(); }); return o; };
const studioLook = (h, st, o) => h.hasAttribute('data-look') ? import('../js/dees-look.js').then(m => m.applyDeesLook(THREE, RoomEnvironment, st.r, st.scene, ownMats(o))).catch(e => console.warn('[dees-character] look failed', e)) : null;
function prep(obj, studio) {
  obj.traverse(o => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    o.frustumCulled = false;
    if (!o.geometry.attributes.normal && !o.geometry.userData.smoothed) { smoothNormals(o.geometry); o.geometry.userData.smoothed = true; }
    if (o.material.name && o.material.name.startsWith('dees-v20')) { lookV20(o.material); return; }
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
      m.side = THREE.DoubleSide; // source asset is double-sided (hair shells are single faces)
      m.transparent = false; m.opacity = 1; m.depthWrite = true; m.depthTest = true; m.alphaTest = 0; // no sorting artefacts in the hair
      if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
      // embedded GLB textures: a softer normal map, so the hair no longer sparkles
      // anisotropy only on the normal map: on the colour atlas (black hair islands right next to white ones, no gutters) it pulled white into
      // the hair's silhouette at grazing angles (white rims); the colour map keeps the default filtering
      if (m.normalMap) { m.normalMap.anisotropy = 4; m.normalMap.needsUpdate = true; }
      if (m.normalMap && m.normalScale && !o.userData.nsSoft) { m.normalScale.multiplyScalar(.6); o.userData.nsSoft = true; }
      if ('shininess' in m) { m.shininess = 12; m.specular && m.specular.set(0x161616); }
      // white rims on the black hair: the Fresnel specular of the direct lights flares up at every grazing curl edge. Keep a quarter of it
      // (a soft sheen) and make the surface a bit more matte; diffuse light and colours stay as they are.
      if (!studio && m.isMeshStandardMaterial && !m.userData.softSpec) {
        m.userData.softSpec = true; m.roughness = Math.max(m.roughness, .85);
        const prev = m.onBeforeCompile;
        m.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= 0.25;'); };
        const key = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => '';
        m.customProgramCacheKey = () => key() + '|softspec';
      }
    });
    // inner "backing" shell: same skinned mesh pushed slightly inward, dark hair colour — fills the gaps between hair curls
    if (!studio && o.isSkinnedMesh && !o.userData.backed) {
      o.userData.backed = true;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      o.userData.backInset = (o.geometry.boundingBox.max.y - o.geometry.boundingBox.min.y) * 0.0035;
      const back = new THREE.MeshBasicMaterial({ color: 0x0d0b0b, side: THREE.DoubleSide });
      back.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n  transformed -= normalize(objectNormal) * ' + o.userData.backInset.toFixed(5) + ';'); };
      back.customProgramCacheKey = () => 'dees-hair-back';
      const sh = new THREE.SkinnedMesh(o.geometry, back);
      sh.bind(o.skeleton, o.bindMatrix); sh.frustumCulled = false; sh.renderOrder = -1; sh.userData.backed = true; sh.castShadow = false;
      sh.position.copy(o.position); sh.quaternion.copy(o.quaternion); sh.scale.copy(o.scale);
      o.parent.add(sh);
    }
  });
}
// render scale: desktop supersamples (1.5x the screen, max 2.5) so hair curls and outlines stay smooth; phones stay capped (GPU memory)
const DPR = () => matchMedia('(pointer: coarse)').matches ? Math.min(1.5, window.devicePixelRatio || 1) : Math.min(2.5, (window.devicePixelRatio || 1) * 1.5);
function stage(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(DPR()); r.debug.checkShaderErrors = false;   // reading the shader log blocks the page for 0.2-0.3 s
  r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.environment = studioEnv(r); scene.environmentIntensity = .68;
  const light = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scene.add(l); };
  light(0xffe8d6, 1.8, -1.7, 1.9, 2.4); light(0xffe6dc, .28, 2.4, .6, 1.8); light(0xffd9c0, 1.5, 1.9, 1.5, -1.5); light(0xdde6ff, 1.1, -1.9, 1.3, -1.6);   // warm key, fill, warm and cool rim
  scene.add(new THREE.HemisphereLight(0xfff4ec, canvas.className.startsWith('hero') ? 0x3a52ff : 0xffe9e0, .34));   // hero: the blue page reflects from below
  const cam = new THREE.PerspectiveCamera(30, 1, 1, 10000);
  return { r, scene, cam };
}
// frame a character of height h: frac = share of canvas height, feet = feet position from top (0..1)
function frame(st, canvas, h, frac, feet) {
  const w = canvas.clientWidth || 1, hh = canvas.clientHeight || 1;
  const pr = capDPR(w, hh, 2.6e6); if (canvas.width !== Math.floor(w * pr) || canvas.height !== Math.floor(hh * pr)) { st.r.setPixelRatio(pr); st.r.setSize(w, hh, false); }
  st.cam.aspect = w / hh;
  const H = h / frac, dist = (H / 2) / Math.tan(THREE.MathUtils.degToRad(st.cam.fov / 2));
  const cy = feet * H - H / 2;
  st.cam.position.set(0, cy, dist); st.cam.lookAt(0, cy, 0); st.cam.updateProjectionMatrix();
  return { H, halfW: H / 2 * st.cam.aspect };
}
// iPhone (graphite, 3-lens camera) in the right hand. Sized in model units (h = figure height ≈ 160 cm):
// placed in the hand bone's local space, so it follows every animation. Tweak live via el.deesProp.
function attachPhone(model, h, el) {
  let hand = null; model.traverse(o => { if (!hand && o.isBone && /RightHand$/.test(o.name)) hand = o; });
  if (!hand) return;
  const u = h / 160;   // 1 cm
  const body = new THREE.MeshStandardMaterial({ color: 0x3a3c40, metalness: .6, roughness: .35 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x08090b, metalness: .2, roughness: .08 });
  const lens = new THREE.MeshStandardMaterial({ color: 0x050506, metalness: .4, roughness: .15 });
  const phone = new THREE.Group();
  phone.add(new THREE.Mesh(new RoundedBoxGeometry(7.2 * u, 14.6 * u, .8 * u, 4, .9 * u), body));
  const screen = new THREE.Mesh(new RoundedBoxGeometry(6.8 * u, 14.2 * u, .05 * u, 4, .8 * u), glass); screen.position.z = .41 * u; phone.add(screen);
  const bump = new THREE.Mesh(new RoundedBoxGeometry(3.2 * u, 3.2 * u, .25 * u, 3, .7 * u), body); bump.position.set(-1.7 * u, 5.4 * u, -.5 * u); phone.add(bump);
  [[-2.4, 6.1], [-2.4, 4.7], [-1.0, 5.4]].forEach(([x, y]) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(.6 * u, .6 * u, .25 * u, 24), lens); l.rotation.x = Math.PI / 2; l.position.set(x * u, y * u, -.7 * u); phone.add(l); });
  phone.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  // undo the bone's world scale so the cm sizes above hold
  model.updateMatrixWorld(true);
  const k = 1 / hand.getWorldScale(new THREE.Vector3()).x;
  phone.scale.setScalar(k);
  // grip: fingers along the bone's +Y, screen toward the palm (offsets in cm, converted to bone-local units)
  phone.position.set(-1.5 * u * k, 7 * u * k, 2.5 * u * k);
  phone.rotation.set(0, Math.PI / 2, 0);
  hand.add(phone);
  el.deesProp = phone;
  el.deesPhoneArm = phoneArm(model);
}
// Phone at the ear: the clip keeps the hand at jaw height (made for a normal-sized head). While the hand is up, the arm is bent (two-bone IK)
// so the hand sits at one fixed spot + orientation relative to the head. Because it is fixed to the head it can never move into it:
// the phone keeps 1.9 units clear of head and hair (measured on v19). Returns { before, after }: call around mixer.update.
function phoneArm(model) {
  const b = {}; model.traverse(o => { const m = o.isBone && /(RightArm|RightForeArm|RightHand|Head)$/.exec(o.name); if (m && !b[m[1]]) b[m[1]] = o; });
  if (!b.RightArm || !b.RightForeArm || !b.RightHand || !b.Head) return null;
  const chain = [b.RightArm, b.RightForeArm, b.RightHand], saved = chain.map(o => o.quaternion.clone());
  const SPOT = new THREE.Vector3(-22.49, -2.52, 13.9), TURN = new THREE.Quaternion(-.1703, .6422, .0147, .7472).normalize();   // head-bone-local
  const A = new THREE.Vector3(), F = new THREE.Vector3(), H = new THREE.Vector3(), T = new THREE.Vector3(), ax = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  const q = new THREE.Quaternion(), qp = new THREE.Quaternion(), qw = new THREE.Quaternion(), qt = new THREE.Quaternion(), qh = new THREE.Quaternion();
  const turn = (bone, dq) => { bone.getWorldQuaternion(qw).premultiply(dq); bone.parent.getWorldQuaternion(qp).invert(); bone.quaternion.copy(qp.multiply(qw)); bone.updateMatrixWorld(true); };
  const read = () => { A.setFromMatrixPosition(b.RightArm.matrixWorld); F.setFromMatrixPosition(b.RightForeArm.matrixWorld); H.setFromMatrixPosition(b.RightHand.matrixWorld); };
  return {
    before() { chain.forEach((o, i) => o.quaternion.copy(saved[i])); },   // the mixer skips bones whose clip value did not change: undo our bend first
    after() {
      chain.forEach((o, i) => saved[i].copy(o.quaternion));
      model.updateMatrixWorld(true); read();
      T.copy(H); b.Head.worldToLocal(T);
      const w = THREE.MathUtils.smoothstep(T.y, -45, -22); if (w <= 0) return;   // hand down: leave the clip alone
      T.lerp(SPOT, w); b.Head.localToWorld(T);
      b.RightHand.getWorldQuaternion(qt); b.Head.getWorldQuaternion(qh); qt.slerp(qh.multiply(TURN), w);
      const l1 = A.distanceTo(F), l2 = F.distanceTo(H), d = Math.min(Math.max(A.distanceTo(T), Math.abs(l1 - l2) + .01), l1 + l2 - .01);
      v1.subVectors(A, F).normalize(); v2.subVectors(H, F).normalize(); ax.crossVectors(v1, v2); if (ax.lengthSq() < 1e-6) return; ax.normalize();
      turn(b.RightForeArm, q.setFromAxisAngle(ax, Math.acos(THREE.MathUtils.clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1)) - v1.angleTo(v2)));
      read(); turn(b.RightArm, q.setFromUnitVectors(v1.subVectors(H, A).normalize(), v2.subVectors(T, A).normalize()));
      b.RightForeArm.getWorldQuaternion(qp).invert(); b.RightHand.quaternion.copy(qp.multiply(qt)); b.RightHand.updateMatrixWorld(true);
    } };
}
// Cape flutter ([data-cape]): the model carries a vertex colour mask (0 at the shoulders -> 1 at the hem, cape only, baked in Blender).
// The skinned position is pushed along its normal by a travelling wave, stronger towards the hem; the dark inner shell moves with it.
const capeTime = { value: 0 };
function capeFlutter(model) {
  model.traverse(o => { if (o.isMesh && o.material && o.material.isMeshBasicMaterial && o.userData.backed) o.visible = false; });
  model.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    const g = o.geometry;
    if (g.attributes.color && !g.attributes.capeMask) { g.setAttribute('capeMask', g.attributes.color); g.deleteAttribute('color'); }   // own name: 'color' clashes with three's vertex-colour attribute
    if (!g.attributes.capeMask) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const gh = o.geometry.boundingBox.max.y - o.geometry.boundingBox.min.y || 1;   // geometry units differ per export: scale the wave by the mesh height
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
      m.vertexColors = false;   // GLTFLoader switches vertex colours on for COLOR_0: the mask would multiply the texture to black
      const prev = m.onBeforeCompile;
      m.onBeforeCompile = (sh, r) => {
        if (prev) prev(sh, r);
        sh.uniforms.capeTime = capeTime; sh.uniforms.capeH = { value: gh };
        sh.vertexShader = 'uniform float capeTime;\nuniform float capeH;\nattribute vec3 capeMask;\n' + sh.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>
  { float k = capeMask.r * capeMask.r;
    float w = sin(capeTime * 7.0 - capeMask.r * 9.0 + position.x / capeH * 8.0) + .45 * sin(capeTime * 11.3 - capeMask.r * 14.0 + position.x / capeH * 14.0);
    transformed += vec3(.35 * w, .1 * w, -w) * k * capeH * .03; }`);
      };
      const key = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => '';
      m.customProgramCacheKey = () => key() + '|cape';
      m.needsUpdate = true;
    });
  });
}
const SHADOW = 'drop-shadow(-3.47vw 3.47vw 1.65vw rgba(0,0,0,0.25))';
// React (Design preview) or Webflow interactions may replace nodes: always resolve the live element
const liveEl = (sel, el) => (el && el.isConnected) ? el : (document.querySelector(sel) || el);
const visible = (el, cb) => { const io = new IntersectionObserver(es => cb(es[0].isIntersecting)); io.observe(el); return io; };

// Shadow, blur and the melting shoulders are drawn inside the canvas. They used to be CSS filters over a big canvas that changes every frame:
// 20-40 ms per frame on an integrated GPU (Iris Xe), which made the whole page scroll in jerks (measured 2026-11-30).
// The figure is also drawn small into a texture; that is blurred for the shadow (alpha only) and for the blurred looks (colour).
// render({ w, h, boxH, shadow: { x, y, blur, a }, blur, alpha, melt, rect }) : sizes in css px; rect [x, y from bottom, w, h] = only draw there (figure + shadow)
const FLAT = new THREE.MeshBasicMaterial({ color: 0x000000 });
function softLayer(st) {
  const rt = () => new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
  const A = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType }), B = rt(), C = rt(), D = rt();
  const geo = new THREE.PlaneGeometry(2, 2), cam = new THREE.Camera(), mesh = new THREE.Mesh(geo), sc = new THREE.Scene(); mesh.frustumCulled = false; sc.add(mesh);
  const vs = 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const mat = (uniforms, fs, src, dst) => new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: 'varying vec2 v; uniform sampler2D t;' + fs, depthTest: false, depthWrite: false, transparent: true,
    blending: src === undefined ? THREE.NoBlending : THREE.CustomBlending, blendSrc: src || THREE.OneFactor, blendDst: dst || THREE.OneMinusSrcAlphaFactor });
  const gauss = mat({ t: { value: null }, d: { value: new THREE.Vector2() } }, 'uniform vec2 d; void main() { vec4 s = vec4(0.); float w = 0.; for (int i = -12; i <= 12; i++) { float x = float(i) * .25, g = exp(-.5 * x * x); s += texture2D(t, v + d * x) * g; w += g; } gl_FragColor = s / w; }');
  // y = distance from the top as a share of the whole figure box (k = visible share of it)
  const MELT = 'uniform float k, melt; float y() { return (1. - v.y) * k; } float soft() { float q = y(); return melt < .5 ? 1. : smoothstep(.343, .375, q) * (1. - .45 * smoothstep(.375, .39, q)) * (1. - smoothstep(.385, .413, q)); } float body() { float q = y(); return melt < .5 ? 1. : (1. - .45 * smoothstep(.375, .39, q)) * (1. - smoothstep(.385, .413, q)); }';   // v21 (chibi v4): +.025 vs v20 so the chin stays whole
  const shadowM = mat({ t: { value: null }, off: { value: new THREE.Vector2() }, a: { value: 0 }, k: { value: 1 }, melt: { value: 0 } }, MELT + 'uniform vec2 off; uniform float a; void main() { gl_FragColor = vec4(0., 0., 0., texture2D(t, v - off).a * a * body()); }', THREE.OneFactor);
  const blurM = mat({ t: { value: null }, a: { value: 1 }, k: { value: 1 }, melt: { value: 0 }, only: { value: 0 } }, MELT + 'uniform float a, only; void main() { vec4 c = texture2D(t, v); vec3 l = c.rgb / max(c.a, 1e-4); l = mix(l * 12.92, 1.055 * pow(max(l, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, l)); gl_FragColor = vec4(clamp(l, 0., 1.) * c.a, c.a) * a * (only > .5 ? soft() : body()); }', THREE.OneFactor);
  const wipeM = mat({ t: { value: null }, k: { value: 1 }, melt: { value: 1 } }, MELT + 'void main() { gl_FragColor = vec4(0., 0., 0., 1. - smoothstep(.363, .391, y())); }', THREE.ZeroFactor, THREE.SrcAlphaFactor);
  const pass = (m, target) => { mesh.material = m; st.r.setRenderTarget(target); st.r.render(sc, cam); };
  const clip = (t, o) => { const q = o.rect; t.scissorTest = !!q; if (q) { const x = t.width / o.w, y = t.height / o.h; t.scissor.set(Math.floor(q[0] * x), Math.floor(q[1] * y), Math.ceil(q[2] * x), Math.ceil(q[3] * y)); } };
  const blurTo = (target, px, o) => { gauss.uniforms.t.value = A.texture; gauss.uniforms.d.value.set(px / o.w, 0); pass(gauss, B); gauss.uniforms.t.value = B.texture; gauss.uniforms.d.value.set(0, px / o.h); pass(gauss, target); };
  let key = '';
  return o => {
    const id = o.w + 'x' + o.h; if (id !== key) { key = id; const a = Math.min(1024, Math.round(o.w)), b = Math.min(640, Math.round(o.w)); A.setSize(a, Math.max(2, Math.round(a * o.h / o.w))); [B, C, D].forEach(t => t.setSize(b, Math.max(2, Math.round(b * o.h / o.w)))); }
    const r = st.r, k = o.h / (o.boxH || o.h), blur = o.blur || 0, alpha = o.alpha === undefined ? 1 : o.alpha, melt = o.melt ? 1 : 0, soft = blur > 3 || alpha < .97;
    r.setClearColor(0x000000, 0); r.autoClear = true;
    [A, B, C, D].forEach(t => { if (o.rect) { t.scissorTest = false; r.setRenderTarget(t); r.clear(); } clip(t, o); });
    st.scene.overrideMaterial = soft || melt ? null : FLAT;   // only the outline is needed for the shadow
    r.setRenderTarget(A); r.render(st.scene, o.cam || st.cam); st.scene.overrideMaterial = null;
    blurTo(C, Math.hypot(o.shadow.blur, blur), o);
    if (soft || melt) blurTo(D, soft ? Math.max(blur, 1) : .009 * o.w, o);
    r.setRenderTarget(null); r.clear(); r.autoClear = false; if (o.rect) { r.setScissor(...o.rect); r.setScissorTest(true); }
    let u = shadowM.uniforms; u.t.value = C.texture; u.off.value.set(o.shadow.x / o.w, -o.shadow.y / o.h); u.a.value = o.shadow.a * alpha; u.k.value = k; u.melt.value = melt; pass(shadowM, null);
    if (!soft) { r.render(st.scene, o.cam || st.cam); if (melt) { /* the wipe also thins the shadow there, which is wanted */ wipeM.uniforms.k.value = k; pass(wipeM, null); } }
    if (soft || melt) { u = blurM.uniforms; u.t.value = D.texture; u.a.value = alpha; u.k.value = k; u.melt.value = melt; u.only.value = soft ? 0 : 1; pass(blurM, null); }
    r.autoClear = true; if (o.rect) r.setScissorTest(false);
  };
}
const vw = n => innerWidth * n / 100;
const capDPR = (w, h, px) => { const d = window.devicePixelRatio || 1; return Math.max(Math.min(1, d), Math.min(DPR(), Math.sqrt(px * Math.max(1, d) / (w * h)))); };   // pixel budget
// upload the model and build the shaders while the page loads: doing it at first sight stopped the scroll for 0.3-2 s. Then leave the canvas empty.
function warm(st, obj, paint) { setTimeout(() => emit('dees:warm')); const v = obj.visible; obj.visible = true; st.scene.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); paint(); obj.visible = false; paint(); obj.visible = v; }
const HERO_SHADOW = () => ({ x: -vw(3.47), y: vw(3.47), blur: vw(1.65), a: .4 });
// hero canvas: only the part of the (very tall) box that can be on screen, at a pixel count the GPU can keep up with
function heroFrame(st, canvas, el, h, frac, feet) {
  const w = el.clientWidth || 1, boxH = el.clientHeight || 1, ch = Math.round(Math.min(boxH, Math.max(boxH * (el.deesFx?.full ? .85 : .47), innerHeight * 1.06 - el.offsetTop)));
  if (st.w !== w || st.ch !== ch || st.boxH !== boxH) {
    Object.assign(st, { w, ch, boxH });
    st.r.setPixelRatio(capDPR(w, ch, 3.2e6));
    st.r.setSize(w, ch, false); canvas.style.height = ch + 'px'; el.style.setProperty('--dees-h', boxH + 'px');
  }
  st.cam.aspect = w / boxH;
  const H = h / frac, dist = (H / 2) / Math.tan(THREE.MathUtils.degToRad(st.cam.fov / 2)), cy = feet * H - H / 2;
  st.cam.position.set(0, cy, dist); st.cam.lookAt(0, cy, 0);
  st.cam.setViewOffset(w, boxH, 0, 0, w, ch);   // (also updates the projection)
}

// preloader: head and shoulders fill the frame. The figure box has its head at .14 of the height (frac .66, feet .80), crop centre .29.
// k = 1 framed portrait, 0 free; clip is in unscaled canvas px
function clipTo(canvas, w, h, side, k) {
  const x = Math.max(0, (w - side) / 2) * k, y = (.29 * h - side / 2) * k, b = (h - .29 * h - side / 2) * k;
  canvas.style.clipPath = k ? `inset(${y}px ${x}px ${b}px ${x}px)` : 'none';
}
function portrait(canvas, w, h) {
  const f = document.querySelector('[data-preloader-frame]'); if (!f) return;
  const r = f.getBoundingClientRect(), side = .3 * h, s = r.width / side;
  window.gsap.set(canvas, { left: r.left + r.width / 2, top: r.top + r.height / 2 + .21 * h * s, scale: s });
  clipTo(canvas, w, h, side, 1);
}

// ---------------- HERO ----------------
const LOOK = { yaw: .6, pitch: .35 };   // max head turn toward the mouse (radians, neck + head together); signs measured on the Mixamo bones
async function hero(el) {
  const heroSel = '[data-character="hero"]';
  const gsap = await wait(() => window.gsap);
  const preloadUrl = el.getAttribute('data-anim-preload'), idleUrl = el.getAttribute('data-anim-idle');
  let poster = el.querySelector('[data-character-poster]');
  const pl = document.querySelector('[data-preloader]');
  const inPreloader = pl && !window.__deesPreloaderDone && getComputedStyle(pl).display !== 'none';
  const canvas = document.createElement('canvas');
  canvas.className = 'hero_character-canvas'; canvas.setAttribute('aria-hidden', 'true');
  const innerCss = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:2;';
  if (inPreloader) {
    // same size as the hero slot from the first frame, so landing only moves it (no scale jump)
    const sizeToHero = () => {
      const r = liveEl(heroSel, el).getBoundingClientRect();
      const w = r.width > 10 ? r.width : Math.min(innerHeight, innerWidth) * .78, hh = r.height > 10 ? r.height : w;
      canvas.style.width = w + 'px'; canvas.style.height = hh + 'px';
      portrait(canvas, w, hh);
    };
    canvas.style.cssText = 'position:fixed;left:50%;top:50%;display:block;pointer-events:none;z-index:1000;opacity:0;';
    document.body.appendChild(canvas);
    gsap.set(canvas, { xPercent: -50, yPercent: -50 });
    sizeToHero();
    const onRs = () => { if (!window.__deesPreloaderDone) sizeToHero(); else removeEventListener('resize', onRs); };
    addEventListener('resize', onRs);
  } else { canvas.style.cssText = innerCss + 'opacity:0;'; el.appendChild(canvas); }

  const st = stage(canvas), draw = softLayer(st);
  const modelUrl = el.getAttribute('data-model') || preloadUrl;
  const studio = /studio-v[0-9]+/.test(modelUrl);
  const texUrl = studio ? null : el.getAttribute('data-texture'), flip = el.getAttribute('data-texture-flip') !== 'false';
  let pm = 0, pc = 0, pt = texUrl ? 0 : 1, p2 = 0;
  const prog = () => emit('dees:char-progress', { p: Math.min(1, pm * .55 + pc * .15 + pt * .12 + p2 * .18) });
  let base, danceSrc, tex;
  try {
    [base, danceSrc, tex] = await Promise.all([
      loadFBX(modelUrl, p => { pm = p; prog(); }).then(v => { pm = 1; prog(); return v; }),
      modelUrl === preloadUrl ? null : loadFBX(preloadUrl, p => { pc = p; prog(); }).then(v => { pc = 1; prog(); return v; }),
      loadTex(texUrl, flip).then(v => { pt = 1; prog(); return v; }).catch(() => { pt = 1; prog(); return null; })
    ]);
  } catch (e) { console.warn('[dees-character] hero model failed', e); heroWarm(); emit('dees:char-progress', { p: 1 }); canvas.remove(); return; }
  pc = 1; prog();
  el = liveEl(heroSel, el); poster = el.querySelector('[data-character-poster]');
  if (!inPreloader && canvas.parentNode !== el) el.appendChild(canvas);
  prep(base, studio); applyTex(base, tex); st.scene.add(base);
  const no = normalOpts(studio ? null : el); loadTex(no.url, flip, true).then(n => applyTex(base, null, n, no.scale)).catch(() => {});
  el.__deesBase = base; el.__deesTex = tex;
  const h = fit(base) || 180;
  // data-look: after prep + fit; a failed import keeps the standard lights
  if (el.hasAttribute('data-look')) await import('../js/dees-look.js').then(m => m.applyDeesLook(THREE, RoomEnvironment, st.r, st.scene, base)).catch(e => console.warn('[dees-character] look failed', e));
  const mixer = new THREE.AnimationMixer(base);
  const dance = mixer.clipAction(clipOf(danceSrc || base, base));
  if (!inPreloader) dance.play();
  let idle = null, landed = !inPreloader, switched = false;
  const shade = { k: inPreloader ? 0 : 1 };   // no shadow in the preloader: the crop would cut it into a visible square
  const toIdle = () => { if (!idle || switched) return; switched = true; idle.reset().play(); if (dance.isRunning()) dance.crossFadeTo(idle, .9, false); };
  const idleLoaded = loadFBX(idleUrl, p => { p2 = p; prog(); }).then(f => { idle = mixer.clipAction(clipOf(f, base)); p2 = 1; prog(); if (inPreloader || landed || window.__deesPreloaderDone) toIdle(); })
    .catch(() => { p2 = 1; prog(); dance.play(); });
  if (inPreloader) await idleLoaded;   // she is first seen idling

  // wave: optional one-shot clip (data-anim-wave, e.g. a Mixamo "Waving" FBX/JSON). Triggered by window event 'dees:wave'
  // once the hero is idle: idle -> wave -> idle.
  let wave = null, waving = false;
  const waveUrl = el.getAttribute('data-anim-wave');
  if (waveUrl) loadFBX(waveUrl).then(f => { const cl = clipOf(f, base); if (!cl) return; wave = mixer.clipAction(cl); wave.setLoop(THREE.LoopOnce, 1); }).catch(e => console.warn('[dees-character] wave clip failed', e));
  addEventListener('dees:wave', () => {
    if (!wave || !idle || !switched || waving) return;
    waving = true;
    wave.reset().setEffectiveWeight(1).play(); idle.crossFadeTo(wave, .35, false);
    setTimeout(() => { idle.reset().setEffectiveWeight(1).play(); wave.crossFadeTo(idle, .5, false); setTimeout(() => { waving = false; }, 600); },
      Math.max(.8, wave.getClip().duration - .5) * 1000);
  });

  mixer.update(0); base.updateMatrixWorld(true);
  gsap.to(canvas, { opacity: 1, duration: .8, delay: .05, ease: 'power2.out' });
  if (!inPreloader && poster) gsap.to(poster, { autoAlpha: 0, duration: .8 });

  const land = () => {
    el = liveEl('[data-character="hero"]', el); poster = el.querySelector('[data-character-poster]');
    const r = el.getBoundingClientRect();
    if (poster) poster.style.visibility = 'hidden';
    toIdle();
    gsap.set(canvas, { width: r.width, height: r.height });   // left/top stay the centre (xPercent -50)
    const frameK = { k: 1 };   // the crop opens while she zooms out
    gsap.to(shade, { k: 1, duration: .9, delay: .5 });
    gsap.to(frameK, { k: 0, duration: 1.4, ease: 'power3.inOut', onUpdate: () => clipTo(canvas, r.width, r.height, .3 * r.height, frameK.k) });
    gsap.to(canvas, { left: r.left + r.width / 2, top: r.top + r.height / 2, scale: 1, duration: 1.4, ease: 'power3.inOut',
      onComplete: () => { el = liveEl('[data-character="hero"]', el); poster = el.querySelector('[data-character-poster]'); el.appendChild(canvas); canvas.style.cssText = innerCss; gsap.set(canvas, { clearProps: 'transform' }); landed = true; if (poster) poster.style.visibility = 'hidden'; } });
  };
  if (inPreloader) {
    if (window.__deesPreloaderDone) land(); else window.addEventListener('dees:preloader-exit', land, { once: true });
  }

  let on = true; visible(el, v => { on = v || !landed; });
  // head follows the mouse (like the looking head): aim from her head's real spot on screen, eased; back to neutral without a pointer
  const look = {}; base.traverse(o => { if (o.isBone && /Neck$/.test(o.name)) look.neck = o; if (o.isBone && /Head$/.test(o.name)) look.head = o; });
  const aim = { x: 0, y: 0 }, cur = { x: 0, y: 0 }, hv = new THREE.Vector3();
  if (look.head) window.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return;
    const rc = canvas.getBoundingClientRect(); hv.setFromMatrixPosition(look.head.matrixWorld).project(st.cam);
    const hx = rc.left + (hv.x + 1) / 2 * rc.width, hy = rc.top + (1 - hv.y) / 2 * rc.height;
    aim.x = THREE.MathUtils.clamp((e.clientX - hx) / (innerWidth / 2), -1, 1); aim.y = THREE.MathUtils.clamp((e.clientY - hy) / (innerHeight / 2), -1, 1); }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => { aim.x = aim.y = 0; });
  const clock = new THREE.Clock();
  const calm = matchMedia('(prefers-reduced-motion: reduce)'); let bt = -2, shut = 0;   // blink clock in seconds: below 0 = waiting
  (function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(.05, clock.getDelta());
    if (landed && !el.isConnected) {
      el = liveEl(heroSel, el); poster = el.querySelector('[data-character-poster]');
      if (el.isConnected) { el.appendChild(canvas); canvas.style.cssText = innerCss; if (poster) poster.style.visibility = 'hidden'; visible(el, v => { on = v; }); }
    }
    const fx = el.deesFx || {};   // { blur, alpha, melt } from the page
    if (!on || fx.alpha === 0 || (el.style.visibility === 'hidden' && !fx.full)) return;   // nothing to see: cost nothing
    mixer.update(dt);
    if (look.head) { const e = Math.min(1, dt * 4); cur.x += (aim.x - cur.x) * e; cur.y += (aim.y - cur.y) * e;
      look.head.rotation.y += cur.x * LOOK.yaw * .6; look.neck.rotation.y += cur.x * LOOK.yaw * .4;
      look.head.rotation.x += cur.y * LOOK.pitch * .6; look.neck.rotation.x += cur.y * LOOK.pitch * .4; }
    base.rotation.y = (el.__spin || 0) * Math.PI * 2;   // page can spin her (turns), e.g. on scroll
    if (landed) heroFrame(st, canvas, el, h, .66, .80); else frame(st, canvas, h, .66, .80);
    const o = { w: canvas.clientWidth || 1, h: canvas.clientHeight || 1, boxH: landed ? st.boxH : 0, shadow: HERO_SHADOW() };
    if (!st.warm) { st.warm = true; draw({ ...o, blur: 10, alpha: .5 }); draw({ ...o, melt: true }); setTimeout(heroWarm); }   // build the blur shaders now, not on the first scroll
    bt += dt; if (bt >= .18) bt = Math.random() < .15 ? -.08 : -3 - 4 * Math.random();   // now and then straight again
    shut = calm.matches ? 0 : Math.min(1, 1.2 * Math.sin(Math.PI * Math.max(0, bt) / .18) ** 2);
    BLINK.value = el.__blink ?? shut;   // __blink: dev only, freezes the lids
    draw({ ...o, shadow: { ...o.shadow, a: o.shadow.a * shade.k }, blur: fx.blur, alpha: fx.alpha, melt: fx.melt });
    BLINK.value = 0;
  })();
  return base;
}

// ---------------- BOTTOM SECTION: walk in from the left, then kick ----------------
async function cta(el, heroEl) {
  const gsap = await wait(() => window.gsap);
  const ctaSel = '[data-character="cta"]';
  let poster = el.querySelector('[data-character-poster]');
  const studio = studioOf(heroEl);
  const modelUrl = studio || el.getAttribute('data-model') || (heroEl && (heroEl.getAttribute('data-model') || heroEl.getAttribute('data-anim-preload')));
  const texUrl = el.getAttribute('data-texture') || (heroEl && heroEl.getAttribute('data-texture'));
  const flip = (el.getAttribute('data-texture-flip') || (heroEl && heroEl.getAttribute('data-texture-flip'))) !== 'false';
  const walkUrl = el.getAttribute('data-anim-walk'), kickUrl = el.getAttribute('data-anim-kick');
  let sec = el.closest('[data-cta]') || el;
  const canvas = document.createElement('canvas');
  canvas.className = 'cta_character-canvas'; canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:2;';
  el.appendChild(canvas);
  const st = stage(canvas), draw = softLayer(st), sheet = document.querySelector('.s-page');
  let on = true, started0 = false;
  function reattach() {
    if (el.isConnected) return;
    const n = liveEl(ctaSel, el); if (!n.isConnected) return;
    el = n; poster = el.querySelector('[data-character-poster]'); sec = el.closest('[data-cta]') || el;
    el.appendChild(canvas); if (started0 && poster) poster.style.visibility = 'hidden';
    visible(sec, v => { on = v; });
  }

  // lazy-load when the section gets close
  const liveSec = () => { reattach(); return sec; };
  const inView = (margin, share) => new Promise(res => { const t = setInterval(() => { const r = liveSec().getBoundingClientRect(), vh = window.innerHeight;
    if (r.height && r.top < vh - share * Math.min(vh, r.height) + margin && r.bottom > -margin) { clearInterval(t); res(); } }, 120); });
  // load + warm on approach, after the hero (hero first: it preps the shared model)
  if (heroEl && !window.__deesHeroWarm) await new Promise(r => addEventListener('dees:hero-warm', r, { once: true }));
  // the sticky footer is always 'in view' while the page lies over it, so there the page's bottom edge decides
  await whenNear(() => { const s = liveSec(); return near(s) && (!sheet || sheet.contains(s) || sheet.getBoundingClientRect().bottom < innerHeight * 2.5); });
  let base; try { base = await loadFBX(modelUrl); } catch (e) { console.warn('[dees-character] cta model failed', e); emit('dees:warm'); canvas.remove(); return; }
  const model = SkeletonUtils.clone(base); prep(model, !!studio);
  if (el.hasAttribute('data-cape')) capeFlutter(model);
  model.position.set(0, 0, 0);
  const pivot = new THREE.Group(); pivot.add(model); st.scene.add(pivot);
  if (studio) await studioLook(heroEl, st, model);
  if (!studio) loadTex(texUrl, flip).then(t => applyTex(model, t)).catch(() => {});
  const no = normalOpts(studio ? null : el.hasAttribute('data-normal-map') ? el : heroEl); loadTex(no.url, flip, true).then(n => applyTex(model, null, n, no.scale)).catch(() => {});
  const h = fit(model) || 180;
  const mixer = new THREE.AnimationMixer(model);
  const useFly = el.hasAttribute('data-anim-fly');
  const [walkF, kickF] = useFly ? [null, null] : await Promise.all([walkUrl ? loadFBX(walkUrl).catch(() => null) : null, kickUrl ? loadFBX(kickUrl).catch(() => null) : null]);
  const walk = walkF ? mixer.clipAction(clipOf(walkF, model)) : null;
  const kick = kickF ? mixer.clipAction(clipOf(kickF, model)) : null;
  pivot.visible = false;
  let started = false, fr = frame(st, canvas, h, .66, .86);
  const reattach2 = () => {
    if (el.isConnected) return;
    el = liveEl(ctaSel, el); if (!el.isConnected) return;
    poster = el.querySelector('[data-character-poster]'); sec = el.closest('[data-cta]') || el;
    el.appendChild(canvas); if (started && poster) poster.style.visibility = 'hidden';
    visible(sec, v => { on = v; });
  };

  // flying: hovering in place, seen from above (camera tilted down at the figure)
  const flyUrl = el.getAttribute('data-anim-fly');
  let flyF = flyUrl ? await loadFBX(flyUrl).catch(() => null) : null;
  // hosted file missing → try the local copy, then fall back to the idle clip (never a T-pose)
  if (!flyF && flyUrl) flyF = await fetch(flyUrl.replace(/^.*\//, 'models/')).then(r => r.ok ? r.json() : null).then(js => js ? { animations: [THREE.AnimationClip.parse(js)] } : null).catch(() => null);
  const idleUrl = heroEl && heroEl.getAttribute('data-anim-idle');
  const idleF = (!flyF && useFly && idleUrl) ? await loadFBX(idleUrl).catch(() => null) : null;
  const fly = flyF ? mixer.clipAction(clipOf(flyF, model)) : null;
  // data-anim-loop: one clip on repeat while she stands (e.g. talking on the phone in the footer)
  const loopUrl = el.getAttribute('data-anim-loop');
  const loopF = loopUrl ? await loadFBX(loopUrl).catch(() => null) : null;
  const loopAct = loopF ? mixer.clipAction(clipOf(loopF, model)) : null;
  if (el.getAttribute('data-prop') === 'phone') attachPhone(model, h, el);
  const idleFallback = idleF ? mixer.clipAction(clipOf(idleF, model)) : null;
  const tilt = THREE.MathUtils.degToRad(parseFloat(el.getAttribute('data-camera-tilt') || '38'));
  const aimFly = () => {
    const w = canvas.clientWidth || 1, hh = canvas.clientHeight || 1;
    if (canvas.width !== Math.floor(w * st.r.getPixelRatio()) || canvas.height !== Math.floor(hh * st.r.getPixelRatio())) st.r.setSize(w, hh, false);
    st.cam.aspect = w / hh;
    const H = h / parseFloat(el.getAttribute('data-fly-size') || '.62'), dist = (H / 2) / Math.tan(THREE.MathUtils.degToRad(st.cam.fov / 2));
    const ty = h * .5;
    st.cam.position.set(0, ty + Math.sin(tilt) * dist, Math.cos(tilt) * dist);
    st.cam.lookAt(0, ty, 0); st.cam.updateProjectionMatrix();
  };
  const startShow = () => {
    if (started) return; started = true; started0 = true;
    reattach(); poster = el.querySelector('[data-character-poster]');
    pivot.visible = true;
    if (poster) gsap.to(poster, { autoAlpha: 0, duration: .4 });
    if (fly) {
      fly.play();
      if (!pivot.userData.flyRig) {
        const rig = new THREE.Group(); pivot.add(rig); rig.add(model);
        model.position.y = -h * .55; rig.position.y = h * .5;
        rig.rotation.x = -Math.PI / 2 + THREE.MathUtils.degToRad(parseFloat(el.getAttribute('data-fly-lean') || '22'));
        pivot.userData.flyRig = rig;
      }
      pivot.position.y = -h * .25; pivot.scale.setScalar(.85);
      gsap.to(pivot.position, { y: 0, duration: 1.4, ease: 'power3.out' });
      gsap.to(pivot.scale, { x: 1, y: 1, z: 1, duration: 1.4, ease: 'power3.out' });
      gsap.to(pivot.position, { y: h * .03, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.4 });
      return;
    }
    if (loopAct) { loopAct.play(); return; }
    if (idleFallback) { idleFallback.play(); return; }
    const arrive = () => {
      gsap.to(pivot.rotation, { y: 0, duration: .7, ease: 'power2.inOut' });
      if (kick) { kick.reset().play(); if (walk) walk.crossFadeTo(kick, .6, false); }
    };
    if (walk) {
      pivot.position.x = -(fr.halfW + h * .45); pivot.rotation.y = Math.PI / 2;
      walk.play();
      const dist = -pivot.position.x, dur = dist / (h * .78);
      let fired = false;
      gsap.to(pivot.position, { x: 0, duration: dur, ease: 'none',
        onUpdate() { if (!fired && this.progress() > .93) { fired = true; arrive(); } } });
    } else { pivot.position.x = 0; arrive(); }
  };
  inView(0, .35).then(startShow);

  visible(sec, v => { on = v; });
  warm(st, pivot, () => { frame(st, canvas, h, .66, .86); draw({ w: canvas.clientWidth || 1, h: canvas.clientHeight || 1, shadow: HERO_SHADOW() }); });
  const clock = new THREE.Clock();
  (function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(.05, clock.getDelta());
    reattach();
    if (!on || (sheet && sheet.getBoundingClientRect().bottom > innerHeight + 80)) return;   // the sticky footer is always 'in view', but the page lies over it
    if (el.deesPhoneArm) el.deesPhoneArm.before();
    mixer.update(dt);
    if (el.deesPhoneArm) el.deesPhoneArm.after();
    capeTime.value = performance.now() / 1000;
    if (fly) aimFly(); else fr = frame(st, canvas, h, .66, .86);
    draw({ w: canvas.clientWidth || 1, h: canvas.clientHeight || 1, shadow: { ...HERO_SHADOW(), a: .25 } });
  })();
}

// figures lower on the page are only built once the visitor is within 1.5 screens of them (hidden = never)
const near = el => { const r = el.getBoundingClientRect(), m = innerHeight * 1.5; return r.height > 0 && r.top < innerHeight + m && r.bottom > -m; };
const whenNear = test => new Promise(res => { const t = () => test() ? res() : setTimeout(t, 200); t(); });

// ---------------- CLIMBER ([data-character="climber"]) ----------------
// A canvas over its element; the page script steers it through el.deesPos = { x, y, state }
// (x/y in CSS px from the element's top-left = where the feet go; state 'walk' | 'idle' | 'dance').
// Optional: data-anim-walk / data-anim-idle / data-anim-dance, data-height (share of element height, default .24).
async function climber(el, heroEl) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;';
  el.appendChild(canvas);
  const st = stage(canvas);
  const cam = new THREE.OrthographicCamera(0, 1, 0, -1, -5000, 5000); cam.position.z = 1000;
  const draw = softLayer(st), src = heroEl || el;
  let base; try { base = await loadFBX(studioOf(src) || el.getAttribute('data-model') || src.getAttribute('data-model') || src.getAttribute('data-anim-preload')); }
  catch (e) { console.warn('[dees-character] climber model failed', e); canvas.remove(); return; }
  const studio = !!studioOf(src);
  const model = SkeletonUtils.clone(base); prep(model, studio);
  const flip = (src.getAttribute('data-texture-flip') || '') !== 'false';
  if (!studio) loadTex(el.getAttribute('data-texture') || src.getAttribute('data-texture'), flip).then(t => applyTex(model, t)).catch(() => {});
  const h = fit(model) || 180;
  const body = new THREE.Group(); body.add(model); st.scene.add(body); el.__deesModel = model;
  if (studio) await studioLook(src, st, model);
  const mixer = new THREE.AnimationMixer(model);
  const clip = async url => { if (!url) return null; try { return mixer.clipAction(clipOf(await loadFBX(url), model)); } catch (e) { return null; } };
  const [walk, idle, dance, jump] = await Promise.all([clip(el.getAttribute('data-anim-walk')), clip(el.getAttribute('data-anim-idle') || src.getAttribute('data-anim-idle')), clip(el.getAttribute('data-anim-dance')), clip(el.getAttribute('data-anim-jump'))]);
  // data-anim-jump: one-shot clip (e.g. Mixamo 'Jumping Down'), played each time the page sets state 'jump'; holds its last frame until the state changes
  if (jump) { jump.setLoop(THREE.LoopOnce, 1); jump.clampWhenFinished = true; }
  let current = null;
  const play = a => { if (!a || a === current) return; a.reset().setEffectiveWeight(1).play(); if (current) current.crossFadeTo(a, .45, false); current = a; };
  play(idle || walk);
  let on = true; visible(el, v => { on = v; });
  const stance = parseFloat(el.getAttribute('data-stance')) || 0, legs = {}; let stanceW = 1;
  model.traverse(o => { if (o.isBone && /LeftUpLeg$/.test(o.name)) legs.L = o; if (o.isBone && /RightUpLeg$/.test(o.name)) legs.R = o;
    if (o.isBone && /LeftToeBase$/.test(o.name)) legs.TL = o; if (o.isBone && /RightToeBase$/.test(o.name)) legs.TR = o; });
  // grounding: the clips hold the feet a little higher than the bind pose that fit() measured, so she floated above the steps.
  // sole = toe-bone height above the soles in the bind pose (fit() put the soles on y = 0); each frame the lower toe is put back on the ground.
  const tv = new THREE.Vector3(); model.updateMatrixWorld(true);
  const sole = legs.TL && legs.TR ? Math.min(legs.TL.getWorldPosition(tv).y, legs.TR.getWorldPosition(tv).y) : null;
  let face = Math.PI / 2 - .35, lastX = null, dir = 1, sv = 0, moving = false, ts = 1;
  warm(st, body, () => { const W = canvas.clientWidth || 1, H = canvas.clientHeight || 1; st.r.setPixelRatio(capDPR(W, H, 2.6e6)); st.r.setSize(W, H, false); cam.left = 0; cam.right = W; cam.top = 0; cam.bottom = -H; cam.updateProjectionMatrix(); body.position.set(W / 2, -H, 0);
    draw({ cam, w: W, h: H, shadow: { x: 0, y: 0, blur: vw(.9), a: .28 } }); });
  const clock = new THREE.Clock();
  (function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(.05, clock.getDelta());
    if (!on) return;
    const W = canvas.clientWidth || 1, H = canvas.clientHeight || 1;
    const pr = capDPR(W, H, 2.6e6); if (canvas.width !== Math.floor(W * pr) || canvas.height !== Math.floor(H * pr)) { st.r.setPixelRatio(pr); st.r.setSize(W, H, false); }
    cam.left = 0; cam.right = W; cam.top = 0; cam.bottom = -H; cam.updateProjectionMatrix();
    const pos = el.deesPos; if (!pos) return;
    const k = (parseFloat(el.getAttribute('data-height')) || .24) * H / h;
    body.scale.setScalar(k);
    body.position.set(pos.x, -pos.y, 0);
    // walk speed follows how fast the scroll moves her; turn to the camera to dance
    // smoothed velocity + hysteresis: scroll ticks are uneven, so raw speed would flip walk/idle (and facing) every frame
    const vel = lastX === null ? 0 : (pos.x - lastX) / Math.max(dt, .001); lastX = pos.x;
    sv += (vel - sv) * Math.min(1, dt * 6);
    const speed = Math.abs(sv);
    moving = moving ? speed > 8 : speed > 30;
    if (moving && speed > 30) dir = Math.sign(sv);
    const state = pos.state || (moving ? 'walk' : 'idle');
    if (state === 'jump' && jump) play(jump); else if (state === 'dance') play(dance || idle); else if (state === 'walk') play(walk || idle); else play(idle || walk);
    ts += (Math.min(1.6, Math.max(.7, speed / (h * k * .9))) - ts) * Math.min(1, dt * 3);
    if (current === walk && walk) walk.timeScale = ts;
    const want = state === 'dance' ? 0 : dir * (el.hasAttribute('data-face') ? parseFloat(el.getAttribute('data-face')) : Math.PI / 2 - .35);   // data-face = yaw in radians (0 = towards camera)
    face += (want - face) * Math.min(1, dt * 5); body.rotation.y = face;
    mixer.update(dt);
    // data-stance (radians): pulls the legs in while she stands (the idle clip has a wide, square stance); off during walk / jump / dance
    // eased in/out with the clip crossfade (an on/off switch made the feet snap when she jumps or lands); z = adduction for these leg bones (measured)
    if (stance) { stanceW += ((current === idle ? 1 : 0) - stanceW) * Math.min(1, dt * 5); legs.L.rotation.z -= stance * stanceW; legs.R.rotation.z += stance * stanceW; }
    if (sole !== null && current !== jump) {   // not while jumping: then the feet are meant to leave the ground
      body.updateMatrixWorld(true);
      const low = Math.min(legs.TL.getWorldPosition(tv).y, legs.TR.getWorldPosition(tv).y);
      body.position.y += -pos.y + sole * k - low;
    }
    const fig = k * h, m = vw(4.2), x0 = Math.max(0, pos.x - fig * .75 - m), x1 = Math.min(W, pos.x + fig * .75), yb = Math.max(0, H - (body.position.y * -1) - fig * .2 - m), yt = Math.min(H, H + body.position.y + fig * 1.45);   // room for jumps and arms
    if (x1 > x0 && yt > yb) draw({ cam, w: W, h: H, rect: [x0, yb, x1 - x0, yt - yb], shadow: { x: -vw(1.2), y: vw(1.4), blur: vw(.9), a: .28 } }); else st.r.clear();
  })();
}
(async function bootClimbers() {
  const first = await wait(() => document.querySelector('[data-character="climber"]'), 20000);
  if (!first) return;
  const heroEl = document.querySelector('[data-character="hero"]');
  document.querySelectorAll('[data-character="climber"]').forEach(e => whenNear(() => near(e)).then(() => climber(e, heroEl)).catch(er => console.warn('[dees] climber', er)));
})();

// ---------------- LOOKING HEAD ([data-head-model]) ----------------
// Attributes: data-head-model="dees-head.glb" · data-head-eyes="false" (keep baked eyes) · data-head-turn="0.55" (max turn, radians)
// Child [data-head-poster] = fallback image, faded out once the 3D head is on screen.
const HEAD_EYES = [[.218, .313], [-.237, .317]];
async function lookingHead(el) {
  if (el.__deesHead) return; el.__deesHead = true;
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
  el.appendChild(canvas);
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  r.setPixelRatio(DPR()); r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9c4bc, 2.0));
  scene.add(new THREE.AmbientLight(0xffffff, .45));
  const d = new THREE.DirectionalLight(0xffffff, 2.0); d.position.set(-2.5, 3, 4.5); scene.add(d);
  const fill = new THREE.DirectionalLight(0xfff4ee, 1.1); fill.position.set(1.2, -.6, 6); scene.add(fill);
  const cam = new THREE.PerspectiveCamera(28, 4 / 3, .05, 50);
  let model = null, err;
  for (const u of candidates(el.getAttribute('data-head-model') || 'dees-head.glb')) { try { model = (await gltfLoader.loadAsync(u)).scene; break; } catch (e) { err = e; } }
  if (!model) { console.warn('[dees] head model', err); canvas.remove(); r.dispose(); return; }
  const aniso = r.capabilities.getMaxAnisotropy();   // keeps the painted glasses/hair sharp when the head turns
  model.traverse(o => { if (!o.isMesh) return; const m = o.material; m.side = THREE.DoubleSide; m.metalnessMap = null; m.metalness = 0; m.roughness = .85; if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
    [m.map, m.normalMap].forEach(t => { if (t) { t.anisotropy = aniso; t.needsUpdate = true; } }); });
  const lids = [];
  if (el.getAttribute('data-head-eyes') !== 'false') {
    const env = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture;
    const R = .079, DEPTH = .5, Z = .474 - R * DEPTH;
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: .12, metalness: 0, envMap: env, envMapIntensity: 1 });
    const lidMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#fdc08a'), roughness: .85, metalness: 0 });
    const eyeGeo = new THREE.SphereGeometry(R, 48, 32), lidGeo = new THREE.SphereGeometry(R * 1.035, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
    HEAD_EYES.forEach(([x, y]) => {
      const g = new THREE.Group(); g.position.set(x, y, Z); g.scale.z = DEPTH; model.add(g);
      g.add(new THREE.Mesh(eyeGeo, eyeMat));
      const lid = new THREE.Mesh(lidGeo, lidMat); lid.visible = false; g.add(lid); lids.push(lid);
    });
  }
  const box = new THREE.Box3().setFromObject(model), ctr = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
  model.position.sub(ctr);
  const pivot = new THREE.Group(); pivot.add(model); scene.add(pivot);
  const size = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h;
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), dist = Math.max(sz.y * 1.08 / (2 * t), sz.x * 1.08 / (2 * t * cam.aspect));
    cam.position.set(0, 0, dist + sz.z / 2); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(el); size();
  const poster = el.querySelector('[data-head-poster]'); if (poster) poster.style.opacity = '0';
  const turn = parseFloat(el.getAttribute('data-head-turn')) || .55;
  const aim = { x: 0, y: 0 }, cur = { x: 0, y: 0 }; let pointer = false;
  window.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; pointer = true; const rc = el.getBoundingClientRect();
    aim.x = THREE.MathUtils.clamp((e.clientX - (rc.left + rc.width / 2)) / (window.innerWidth / 2), -1, 1);
    aim.y = THREE.MathUtils.clamp((e.clientY - (rc.top + rc.height * .4)) / (window.innerHeight / 2), -1, 1); }, { passive: true });
  const intro = { v: 1 };
  if (window.gsap && window.ScrollTrigger) { intro.v = 0; window.gsap.to(intro, { v: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 95%', end: 'center 55%', scrub: 1 } }); }
  let on = false; visible(el, v => { on = v; });
  let nextBlink = performance.now() + 1500, blinkT = -1;
  el.addEventListener('pointerdown', () => { blinkT = performance.now(); });
  (function loop(now) {
    requestAnimationFrame(loop);
    if (!on) return;
    now = now || performance.now();
    if (!pointer) { aim.x = Math.sin(now / 1600) * .35; aim.y = Math.sin(now / 2300) * .2; }
    cur.x += (aim.x - cur.x) * .08; cur.y += (aim.y - cur.y) * .08;
    const k0 = 1 - intro.v;
    pivot.rotation.y = cur.x * turn - k0 * 1.1 + (el.__spin || 0) * Math.PI * 2;   // page can spin it (turns)
    pivot.rotation.x = cur.y * turn * .5;
    pivot.position.y = -k0 * sz.y * .18; pivot.scale.setScalar(.8 + .2 * intro.v);
    if (now > nextBlink) { blinkT = now; nextBlink = now + 2400 + Math.random() * 3200; if (Math.random() < .2) nextBlink = now + 260; }
    const p = blinkT > 0 ? (now - blinkT) / 180 : 9, k = p < 1 ? Math.sin(p * Math.PI) : 0;
    lids.forEach(l => { l.visible = k > .01; l.rotation.x = k * Math.PI / 2; });
    r.render(scene, cam);
  })();
}

(async function boot() {
  if (window.__deesCharacterBooted) return; window.__deesCharacterBooted = true;
  const heroEl = await wait(() => document.querySelector('[data-character="hero"]'), 15000);
  const ctaEl = document.querySelector('[data-character="cta"]');
  if (!heroEl) emit('dees:char-progress', { p: 1 });
  try { if (heroEl) hero(heroEl); } catch (e) { console.warn(e); emit('dees:char-progress', { p: 1 }); }
  const ctaFound = ctaEl || await wait(() => document.querySelector('[data-character="cta"]'), 15000);
  if (ctaFound) cta(ctaFound, heroEl);
})();

// heads boot on their own — never blocked by the hero/cta characters
(async function bootHeads() {
  if (window.__deesHeadsBooted) return; window.__deesHeadsBooted = true;
  const first = await wait(() => document.querySelector('[data-head-model]'), 20000);
  if (!first) return;
  const scan = () => document.querySelectorAll('[data-head-model]').forEach(e => { if (!e.isConnected || e.__deesHead || !near(e)) return; lookingHead(e).catch(er => console.warn('[dees] head', er)); });
  scan(); setInterval(scan, 300);
})();
