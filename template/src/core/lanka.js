// Lanka Dahan kit: characters (Hanuman, Ravana, Sita, guards), sets (golden Lanka by the sea, Ashoka grove, Ravana's
// court) and effects (fire, embers, steam, light-rope). Everything is a pure function of time through each set's update().
import * as THREE from 'three';
import { capsule, ellipsoid, rbox, sphere, smin, smax, noise3, mesh, rgb } from './sdf.js';
import { Human } from './human.js';

const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sh = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
const std = (color, rough = 0.7, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
export const GOLD = (c = '#E2AC3F', r = 0.3) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.85, roughness: r });
export function canvasTex(w, h, draw, rep = [1, 1]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t; }
function skyTex(stops) { return canvasTex(16, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); }

// ═════════════════════════ EFFECTS ═════════════════════════
let FLAME, SOFT;
export function flameTex() {
  return (FLAME ||= canvasTex(128, 256, (g) => {
    const gr = g.createRadialGradient(64, 200, 4, 64, 170, 120);
    gr.addColorStop(0, 'rgba(255,252,225,1)'); gr.addColorStop(0.22, 'rgba(255,214,96,0.95)'); gr.addColorStop(0.5, 'rgba(255,120,24,0.7)'); gr.addColorStop(1, 'rgba(190,30,0,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(64, 4); g.bezierCurveTo(116, 96, 126, 180, 64, 252); g.bezierCurveTo(2, 180, 12, 96, 64, 4); g.fill();
  }));
}
export function softTex() { return (SOFT ||= canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); })); }

/** a cluster of flickering flame sprites + rising embers. set(level 0..1, t) */
export class Fire {
  constructor(parent, { n = 5, size = 1, spread = 0.5, seed = 0, embers = 18, emberH = 3 } = {}) {
    this.g = new THREE.Group(); parent.add(this.g); this.size = size; this.sp = [];
    for (let i = 0; i < n; i++) {
      const m = new THREE.SpriteMaterial({ map: flameTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
      const s = new THREE.Sprite(m); s.center.set(0.5, 0.04); this.g.add(s);
      const a = rnd(seed * 31 + i) * 6.28, r = (i === 0 ? 0 : 0.4 + 0.6 * rnd(seed * 17 + i)) * spread;
      this.sp.push({ s, m, ox: Math.cos(a) * r, oz: Math.sin(a) * r, ph: rnd(seed * 7 + i * 3), k: i === 0 ? 1.25 : 0.6 + 0.5 * rnd(seed + i * 11) });
    }
    this.emb = null;
    if (embers) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(embers * 3), 3));
      this.emb = new THREE.Points(geo, new THREE.PointsMaterial({ map: softTex(), color: '#FFB050', size: 0.09 * size + 0.03, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      this.g.add(this.emb); this.eseed = Array.from({ length: embers }, (_, i) => [rnd(seed * 13 + i * 5) * 6.28, rnd(seed * 3 + i * 7), 0.5 + rnd(seed + i * 9)]); this.emberH = emberH * size;
    }
  }
  set(level, t) {
    this.g.visible = level > 0.01; if (!this.g.visible) return;
    for (const p of this.sp) {
      const f = 0.78 + 0.16 * Math.sin(t * 9 + p.ph * 40) + 0.1 * Math.sin(t * 23 + p.ph * 13), h = this.size * level * f * p.k;
      p.s.scale.set(h * 0.62, h, 1); p.s.position.set(p.ox * (0.6 + 0.4 * level), 0, p.oz * (0.6 + 0.4 * level)); p.m.opacity = 0.7 * clamp(level * 1.6);
    }
    if (this.emb) {
      const a = this.emb.geometry.attributes.position;
      this.eseed.forEach(([ang, ph, sp], i) => { const u = (ph + t * 0.35 * sp) % 1, r = this.size * 0.4 * (0.3 + u); a.setXYZ(i, Math.cos(ang + t * 0.5) * r, this.size * 0.3 + u * this.emberH, Math.sin(ang + t * 0.5) * r); });
      a.needsUpdate = true; this.emb.material.opacity = clamp(level * 1.4);
    }
  }
}

/** white steam puffs rising from a point. set(k, t) */
export class Steam {
  constructor(parent, n = 14) { this.g = new THREE.Group(); parent.add(this.g); this.p = []; for (let i = 0; i < n; i++) { const m = new THREE.SpriteMaterial({ map: softTex(), color: '#E8EEF5', transparent: true, depthWrite: false }); const s = new THREE.Sprite(m); this.g.add(s); this.p.push({ s, m, ph: rnd(i * 5.3), a: rnd(i * 2.1) * 6.28 }); } }
  set(k, t) { this.g.visible = k > 0.01; this.p.forEach(({ s, m, ph, a }) => { const u = (ph + t * 0.45) % 1; s.position.set(Math.cos(a) * 0.3 * u, u * 2.4, Math.sin(a) * 0.3 * u); s.scale.setScalar(0.25 + u * 0.8); m.opacity = k * 0.14 * Math.sin(u * Math.PI); }); }
}

/** glowing golden rope coiled around a body (Brahmastra binding). set(progress 0..1) reveals it from the bottom up */
export class LightRope {
  constructor(parent, { r = 0.27, y0 = 0.55, y1 = 1.55, turns = 5 } = {}) {
    const pts = []; for (let i = 0; i <= 200; i++) { const u = i / 200, a = u * turns * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r * (1 + 0.08 * Math.sin(u * 30)), y0 + (y1 - y0) * u, Math.sin(a) * r * 0.82)); }
    this.geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.015, 8, false);
    this.mat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFD36A').multiplyScalar(1.15), transparent: true });
    this.mesh = new THREE.Mesh(this.geo, this.mat); this.g = new THREE.Group(); this.g.add(this.mesh); parent.add(this.g); this.total = this.geo.index.count;
  }
  set(p, opacity = 1) { this.g.visible = p > 0.005 && opacity > 0.01; this.geo.setDrawRange(0, Math.floor(this.total * clamp(p) / 48) * 48); this.mat.opacity = opacity; }
}

// ═════════════════════════ CHARACTERS ═════════════════════════
function ornaments(h, gold, { neckR = 0.125, belt = true, arm = true } = {}) {
  const nk = new THREE.Mesh(new THREE.TorusGeometry(neckR, 0.013, 10, 48), gold); nk.position.set(0, 0.48, 0.015); nk.rotation.x = Math.PI / 2 + 0.55; h.spine.add(nk);
  const nk2 = new THREE.Mesh(new THREE.TorusGeometry(neckR + 0.03, 0.009, 10, 48), gold); nk2.position.set(0, 0.45, 0.03); nk2.rotation.x = Math.PI / 2 + 0.75; h.spine.add(nk2);
  if (belt) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.02, 10, 48), gold); b.scale.set(1, 0.68, 1); b.rotation.x = Math.PI / 2; b.position.set(0, 0.0, 0.0); b.scale.set(1, 0.7, 1); h.spine.add(b); }
  if (arm) for (const k of ['L', 'R']) { const a = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.011, 8, 32), gold); a.rotation.x = Math.PI / 2; a.position.y = -0.1; h.arm[k].sh.add(a); const w = a.clone(); w.scale.setScalar(0.7); w.position.y = -0.2; h.arm[k].el.add(w); }
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.006, 8, 24), gold); e.position.set(s * 0.113, 0.06, 0.0); e.rotation.y = Math.PI / 2; h.head.add(e); }
}
function crown(gold, { r = 0.123, tall = 0.17, spikes = 0 } = {}) {
  const g = new THREE.Group();
  const band = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.006, 0.075, 40, 1, true), gold); band.material.side = THREE.DoubleSide; g.add(band);
  const t1 = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r, 0.07, 40), gold); t1.position.y = 0.07; g.add(t1);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 0.62, tall, 32), gold); cone.position.y = 0.105 + tall / 2; g.add(cone);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), gold); knob.position.y = 0.11 + tall; g.add(knob);
  const jewel = new THREE.Mesh(new THREE.SphereGeometry(0.018, 16, 12), new THREE.MeshPhysicalMaterial({ color: '#C8102E', emissive: '#7A0010', emissiveIntensity: 0.6, roughness: 0.1, clearcoat: 1 })); jewel.position.set(0, 0.005, r + 0.005); g.add(jewel);
  for (let i = 0; i < spikes; i++) { const a = (i / spikes) * Math.PI * 2, s = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.09, 12), gold); s.position.set(Math.sin(a) * r * 0.9, 0.08, Math.cos(a) * r * 0.9); g.add(s); }
  return g;
}

/** Hanuman: saffron body, cream muzzle, gold crown + ornaments, maroon dhoti, tail (with oil-cloth wrap + tip fire), gada */
export function makeHanuman(o = {}) {
  const SK = o.skin || '#E07A2E';
  const h = new Human({ skin: SK, shirt: SK, pants: o.pants || '#9C2A1E', shoes: SK, hair: '#4A2410', iris: '#3A2410', scale: o.scale || 1 });
  const gold = GOLD();
  const cream = new THREE.MeshPhysicalMaterial({ color: '#F4D2A0', roughness: 0.55, sheen: 0.3, sheenColor: new THREE.Color('#fff0d8') });
  const mz = sh(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), cream)); mz.scale.set(0.06, 0.047, 0.052); mz.position.set(0, 0.052, 0.086); h.head.add(mz);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.014, 16, 12), std('#5A2A14', 0.4)); nose.position.set(0, 0.078, 0.137); h.head.add(nose);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0035, 8, 24, Math.PI * 0.8), std('#5A2A14', 0.5)); mouth.position.set(0, 0.045, 0.132); mouth.rotation.set(0.25, 0, Math.PI * 1.1); h.head.add(mouth);
  if (o.crown !== false) { const cr = crown(gold); cr.position.set(0, 0.248, -0.008); h.head.add(cr); ornaments(h, gold); }
  // tail: tapered tube on the hips, rising behind in an S with a curl
  const pts = [[0, 0, 0], [0, -0.22, -0.18], [0.02, -0.18, -0.48], [0.03, 0.2, -0.68], [0.02, 0.66, -0.66], [0, 1.0, -0.46], [0, 1.1, -0.24], [0, 1.02, -0.1]].map((p) => new THREE.Vector3(...p));
  const curve = new THREE.CatmullRomCurve3(pts), S = 90, R = 12;
  const tube = (rad, taper) => { const g = new THREE.TubeGeometry(curve, S, rad, R, false), a = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i <= S; i++) { const c = curve.getPointAt(i / S), k = taper(i / S); for (let j = 0; j <= R; j++) { const id = i * (R + 1) + j; v.fromBufferAttribute(a, id).sub(c).multiplyScalar(k).add(c); a.setXYZ(id, v.x, v.y, v.z); } } g.computeVertexNormals(); return g; };
  const tail = new THREE.Group(); tail.position.set(0, -0.04, -0.1); h.hips.add(tail);
  const tmesh = sh(new THREE.Mesh(tube(0.034, (u) => 1 - 0.45 * u), std(SK, 0.55))); tail.add(tmesh);
  const clothTex = canvasTex(64, 256, (g, w, hh) => { g.fillStyle = '#EFE2C4'; g.fillRect(0, 0, w, hh); for (let y = 0; y < hh; y += 16) { g.fillStyle = 'rgba(120,90,50,0.35)'; g.fillRect(0, y, w, 3); } }, [1, 18]);
  const cloth = new THREE.Mesh(tube(0.044, (u) => 1 - 0.4 * u), std('#ffffff', 0.85, { map: clothTex })); cloth.castShadow = true; tail.add(cloth);
  const clothTotal = cloth.geometry.index.count, seg0 = Math.floor(S * 0.3);
  const tipFire = new Fire(tail, { n: 6, size: 0.55, spread: 0.08, seed: 3, embers: 22, emberH: 2.2 }); tipFire.g.position.copy(curve.getPointAt(1));
  // gada (mace) in the left hand
  const gada = new THREE.Group(); gada.position.set(0, -0.35, 0.03); h.arm.L.el.add(gada); gada.visible = o.gada !== false;
  const handle = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.62, 16), gold)); handle.position.y = -0.16; gada.add(handle);
  const headG = sh(new THREE.Mesh(new THREE.SphereGeometry(0.12, 32, 24), gold)); headG.position.y = -0.52; headG.scale.set(1, 1.12, 1); gada.add(headG);
  for (const y of [-0.45, -0.52, -0.59]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(y === -0.52 ? 0.122 : 0.1, 0.012, 8, 40), GOLD('#C98F22')); ring.rotation.x = Math.PI / 2; ring.position.y = y; gada.add(ring); }
  const tipK = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.08, 16), gold); tipK.position.y = -0.68; tipK.rotation.x = Math.PI; gada.add(tipK);
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), gold); pommel.position.y = 0.16; gada.add(pommel);
  h.tail = tail; h.gada = gada; h.tipFire = tipFire; h.tailCurve = curve;
  /** wrap 0..1 = how much oil-cloth covers the tail (from the base out) · fire 0..1 at the tip */
  h.tailState = (wrap, fire, t) => { cloth.visible = wrap > 0.005; cloth.geometry.setDrawRange(seg0 * R * 6, Math.floor((S - seg0) * clamp(wrap)) * R * 6); tipFire.set(fire, t); };
  h.tailState(0, 0, 0);
  h.tipWorld = () => tail.localToWorld(curve.getPointAt(1).clone());
  return h;
}

/** Ravana: ten crowned heads, royal purple, gold ornaments, black moustache */
export function makeRavana() {
  const h = new Human({ skin: '#B67C58', shirt: '#4E1838', pants: '#C9962E', shoes: '#C9962E', hair: '#120B08', iris: '#2A0E08', scale: 1.14 });
  const gold = GOLD();
  const ink = std('#140C08', 0.5);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.045, 4, 10), ink); m.position.set(s * 0.026, 0.06, 0.122); m.rotation.z = s * (Math.PI / 2 - 0.35); h.head.add(m); const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.02, 4, 8), ink); c.position.set(s * 0.055, 0.072, 0.11); c.rotation.z = s * 0.4; h.head.add(c); }
  const cr = crown(gold, { r: 0.126, tall: 0.2, spikes: 8 }); cr.position.set(0, 0.25, -0.008); h.head.add(cr);
  ornaments(h, gold, { neckR: 0.13 });
  for (const s of [-1, 1]) { const pad = sh(new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), gold)); pad.position.set(s * 0.2, 0.455, -0.005); pad.rotation.z = -s * 0.35; h.spine.add(pad); }
  h.heads = [];
  for (const k of [-5, -4, -3, -2, -1, 1, 2, 3, 4]) {
    const hc = h.head.clone(); const a = Math.abs(k);
    hc.position.set(k * 0.2, 0.585 - a * 0.012, -0.035 - a * 0.022); hc.rotation.y = -k * 0.07; hc.scale.setScalar(0.9 - a * 0.02); h.spine.add(hc); h.heads.push(hc);
  }
  return h;
}

/** Sita: marigold sari, deep red pallu, long braid, bindi */
export function makeSita() {
  const h = new Human({ skin: '#E9B596', shirt: '#E9A23B', pants: '#D98A2A', shoes: '#E9B596', hair: '#1C120C', iris: '#2E1E12' });
  const hairM = std('#1C120C', 0.6);
  const braid = sh(new THREE.Mesh(mesh((p) => { let d = 1e9; for (let i = 0; i < 9; i++) { const y = 0.1 - i * 0.06; d = smin(d, ellipsoid(p, [0, y, -0.125 - i * 0.004], [0.034 - i * 0.002, 0.04, 0.03]), 0.02); } return d; }, [[-0.06, -0.48, -0.2], [0.06, 0.18, -0.05]], 0.006), hairM)); h.head.add(braid);
  const bindi = new THREE.Mesh(new THREE.SphereGeometry(0.006, 12, 8), new THREE.MeshBasicMaterial({ color: '#B0101E' })); bindi.position.set(0, 0.163, 0.113); h.head.add(bindi);
  const pallu = sh(new THREE.Mesh(mesh((p) => capsule(p, [0.15, 0.47, 0.04], [-0.12, -0.02, 0.085], 0.05, 0.06), [[-0.22, -0.12, -0.06], [0.24, 0.56, 0.2]], 0.008), std('#B8382A', 0.6))); h.spine.add(pallu);
  const border = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.012, 8, 48), GOLD()); border.rotation.x = Math.PI / 2; border.scale.set(1, 0.7, 1); h.spine.add(border);
  return h;
}

/** rakshasa guard: dark blue-grey skin, armour, spear */
export function makeGuard(seed = 0) {
  const h = new Human({ skin: '#5E6A86', shirt: '#2C2440', pants: '#3A2A1E', shoes: '#2A1E14', hair: '#0A0808', iris: '#6A0E0E', scale: 1.05 });
  const gold = GOLD('#B8862E', 0.4);
  const spear = new THREE.Group(); spear.position.set(0, -0.34, 0.03); h.arm.R.el.add(spear);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 2.2, 10), std('#3A2616', 0.6)); shaft.position.y = 0.5; spear.add(shaft);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.2, 12), gold); tip.position.y = 1.7; spear.add(tip);
  const helm = crown(gold, { r: 0.122, tall: 0.08 }); helm.position.set(0, 0.25, -0.008); h.head.add(helm);
  return h;
}

// ═════════════════════════ ASHOKA TREE ═════════════════════════
let TREE_GEO = [];
function treeGeo(v) {
  if (TREE_GEO[v]) return TREE_GEO[v];
  const lean = v ? 0.15 : -0.1, blobs = [];
  for (let i = 0; i < 9; i++) { const a = i * 2.39 + v, r = 0.55 + 0.35 * rnd(i + v * 9); blobs.push([[Math.cos(a) * r + lean, 2.45 + 0.55 * rnd(i * 3 + v) + (i === 0 ? 0.5 : 0), Math.sin(a) * r], 0.55 + 0.25 * rnd(i * 7 + v)]); }
  const f = (p) => {
    let d = capsule(p, [0, -0.1, 0], [lean * 0.6, 1.9, 0], 0.17, 0.1);
    d = smin(d, capsule(p, [lean * 0.5, 1.6, 0], [lean + 0.55, 2.3, 0.2], 0.07, 0.05), 0.08); d = smin(d, capsule(p, [lean * 0.5, 1.5, 0], [lean - 0.5, 2.2, -0.2], 0.07, 0.05), 0.08);
    let c = 1e9; for (const [q, r] of blobs) c = smin(c, sphere(p, q, r), 0.35);
    c += 0.06 * noise3(p[0] * 4, p[1] * 4, p[2] * 4);
    return Math.min(d, c);
  };
  const BARK = rgb('#4A3020'), LEAF = rgb('#1F4D26'), LEAF2 = rgb('#2F6B33'), FLOW = rgb('#F0602A');
  TREE_GEO[v] = mesh(f, [[-1.7, -0.12, -1.7], [1.9, 4.0, 1.7]], 0.055, (p) => {
    if (p[1] < 1.75 && Math.abs(p[0]) < 0.3) return BARK;
    const n = noise3(p[0] * 6, p[1] * 6, p[2] * 6), fl = noise3(p[0] * 11 + 5, p[1] * 11, p[2] * 11);
    if (fl > 0.5) return FLOW; return n > 0 ? LEAF2 : LEAF;
  });
  return TREE_GEO[v];
}
export function ashokaTree(v = 0, mat) { const g = new THREE.Group(); g.add(sh(new THREE.Mesh(treeGeo(v), mat))); return g; }

// ═════════════════════════ GOLDEN LANKA BY THE SEA ═════════════════════════
export function lankaCity(E) {
  const scene = new THREE.Scene(); scene.environment = E.envMap; scene.environmentIntensity = 0.22;
  scene.background = skyTex([[0, '#03061A'], [0.55, '#111B44'], [0.8, '#2C2A5E'], [1, '#4A3466']]);
  scene.fog = new THREE.FogExp2('#1A2048', 0.0055);
  // stars + moon
  const sp = []; for (let i = 0; i < 900; i++) { const a = rnd(i) * 6.28, e = 0.08 + rnd(i * 3.3) * 1.3, r = 600; sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#DDE6FF', size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8 })));
  const moon = new THREE.Mesh(new THREE.SphereGeometry(16, 32, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFF4D6').multiplyScalar(1.6), fog: false })); moon.position.set(-170, 190, -520); scene.add(moon);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: '#B9C6FF', transparent: true, opacity: 0.35, fog: false, depthWrite: false })); halo.scale.setScalar(150); halo.position.copy(moon.position); scene.add(halo);
  // lights
  const moonL = new THREE.DirectionalLight('#9DB0FF', 1.6); moonL.position.set(-40, 60, 30); moonL.target.position.set(0, 0, -5); moonL.castShadow = true;
  moonL.shadow.mapSize.set(2048, 2048); Object.assign(moonL.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 200 }); moonL.shadow.bias = -0.0006; moonL.shadow.camera.updateProjectionMatrix();
  scene.add(moonL, moonL.target);
  const hemi = new THREE.HemisphereLight('#4A5A9A', '#120C10', 0.7); scene.add(hemi);
  const fireL = new THREE.PointLight('#FF7A2A', 0, 220, 1.1); fireL.position.set(0, 20, 5); scene.add(fireL);
  const fireL2 = new THREE.PointLight('#FF5A1A', 0, 120, 1.2); fireL2.position.set(10, 12, 30); scene.add(fireL2);
  // ocean
  const oGeo = new THREE.PlaneGeometry(1400, 1400, 150, 150); oGeo.rotateX(-Math.PI / 2);
  const ocean = new THREE.Mesh(oGeo, new THREE.MeshStandardMaterial({ color: '#0C1A36', metalness: 0.55, roughness: 0.2 })); ocean.receiveShadow = true; scene.add(ocean);
  const o0 = Float32Array.from(oGeo.attributes.position.array);
  // island, beach, mountain
  const land = sh(new THREE.Mesh(new THREE.CylinderGeometry(66, 80, 4, 72), std('#3B3324', 0.95))); land.position.y = -0.5; scene.add(land);
  const beach = sh(new THREE.Mesh(new THREE.CylinderGeometry(80, 86, 1.2, 72), std('#B9A67A', 0.95))); beach.position.y = -0.4; scene.add(beach);
  const mtn = sh(new THREE.Mesh(mesh((p) => { let d = ellipsoid(p, [0, 0, 0], [70, 52, 40]); d = smin(d, ellipsoid(p, [45, -8, 5], [40, 38, 30]), 12); d = smin(d, ellipsoid(p, [-48, -12, 0], [36, 32, 28]), 12); return d + 3.5 * noise3(p[0] * 0.08, p[1] * 0.08, p[2] * 0.08); }, [[-90, -2, -45], [90, 56, 45]], 2.2), std('#18261F', 0.95))); mtn.position.set(0, 0, -95); scene.add(mtn);
  // buildings
  const winTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { if (rnd(x * 7 + y * 13) < 0.25) continue; g.fillStyle = rnd(x + y * 3) < 0.5 ? '#FFB347' : '#FFC870'; g.beginPath(); g.roundRect(x * 64 + 20, y * 64 + 14, 24, 40, [12, 12, 0, 0]); g.fill(); } }, [2, 3]);
  const goldA = new THREE.MeshStandardMaterial({ color: '#D9A23A', metalness: 0.75, roughness: 0.32, emissiveMap: winTex, emissive: new THREE.Color('#FFA040'), emissiveIntensity: 1.1 });
  const goldB = GOLD('#E8B84A', 0.25), goldC = GOLD('#C98E2A', 0.4), white = std('#E9DCC0', 0.6);
  const city = new THREE.Group(); scene.add(city);
  const B = [];
  function building(x, z, s, kind, i) {
    const g = new THREE.Group(); g.position.set(x, 1.5, z); g.rotation.y = (rnd(i * 5) - 0.5) * 0.5; city.add(g);
    let top = 0, w = 0;
    if (kind === 0) { // mansion + dome
      w = 3.6 * s; const h = (4 + 4 * rnd(i * 3)) * s; const b = sh(new THREE.Mesh(new THREE.BoxGeometry(w, h, w * 0.9), goldA)); b.position.y = h / 2; g.add(b);
      const c = sh(new THREE.Mesh(new THREE.BoxGeometry(w * 1.12, 0.35 * s, w * 1.02), goldC)); c.position.y = h; g.add(c);
      const d = sh(new THREE.Mesh(new THREE.SphereGeometry(w * 0.38, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), goldB)); d.position.y = h + 0.15 * s; d.scale.y = 1.25; g.add(d);
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.16 * s, 1.4 * s, 10), goldB); sp.position.y = h + w * 0.47 + 0.7 * s; g.add(sp);
      for (const sx of [-1, 1]) { const cd = sh(new THREE.Mesh(new THREE.SphereGeometry(w * 0.13, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), goldB)); cd.position.set(sx * w * 0.4, h + 0.15 * s, w * 0.36); g.add(cd); }
      top = h + 0.2 * s;
    } else if (kind === 1) { // stepped shikhara tower
      w = 3.2 * s; let y = 0, ww = w; const tiers = 3 + Math.floor(rnd(i * 9) * 2);
      for (let k = 0; k < tiers; k++) { const h = (2.6 - k * 0.3) * s; const b = sh(new THREE.Mesh(new THREE.BoxGeometry(ww, h, ww), k === 0 ? goldA : goldC)); b.position.y = y + h / 2; g.add(b); const r = new THREE.Mesh(new THREE.BoxGeometry(ww * 1.08, 0.22 * s, ww * 1.08), goldB); r.position.y = y + h; g.add(r); y += h; ww *= 0.76; }
      const cap = sh(new THREE.Mesh(new THREE.SphereGeometry(ww * 0.7, 20, 12), goldB)); cap.position.y = y + ww * 0.3; cap.scale.y = 0.7; g.add(cap);
      const kal = new THREE.Mesh(new THREE.ConeGeometry(0.12 * s, 1.0 * s, 8), goldB); kal.position.y = y + ww * 0.8 + 0.4 * s; g.add(kal); top = y;
    } else { // round tower
      w = 2.6 * s; const h = (6 + 5 * rnd(i * 4)) * s; const b = sh(new THREE.Mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.56, h, 24), goldA)); b.position.y = h / 2; g.add(b);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.62, w * 0.62, 0.3 * s, 24), goldC); ring.position.y = h; g.add(ring);
      const d = sh(new THREE.Mesh(new THREE.SphereGeometry(w * 0.5, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), goldB)); d.position.y = h + 0.15 * s; d.scale.y = 1.5; g.add(d);
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.12 * s, 1.2 * s, 8), goldB); sp.position.y = h + w * 0.75 + 0.6 * s; g.add(sp); top = h + 0.2 * s;
    }
    const fire = new Fire(g, { n: 6, size: w * 1.5, spread: w * 0.35, seed: i, embers: 16, emberH: 2.2 }); fire.g.position.y = top;
    const b = { g, x, z, top: top + 1.5, w, fire, burnAt: Infinity, i }; B.push(b); return b;
  }
  // main palace in the centre-back
  const palace = new THREE.Group(); palace.position.set(0, 1.5, -18); city.add(palace);
  { const base = sh(new THREE.Mesh(new THREE.BoxGeometry(22, 8, 12), goldA)); base.position.y = 4; palace.add(base);
    const steps = sh(new THREE.Mesh(new THREE.BoxGeometry(26, 1.2, 15), white)); steps.position.y = 0.6; palace.add(steps);
    const mid = sh(new THREE.Mesh(new THREE.BoxGeometry(14, 6, 9), goldA)); mid.position.y = 11; palace.add(mid);
    const dome = sh(new THREE.Mesh(new THREE.SphereGeometry(5.2, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), goldB)); dome.position.y = 14; dome.scale.y = 1.45; palace.add(dome);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.45, 4, 12), goldB); sp.position.y = 23.5; palace.add(sp);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const t = sh(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 16, 20), goldA)); t.position.set(sx * 10, 8, sz * 5); palace.add(t); const d = sh(new THREE.Mesh(new THREE.SphereGeometry(1.5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), goldB)); d.position.set(sx * 10, 16, sz * 5); d.scale.y = 1.6; palace.add(d); }
    for (const sx of [-1, 1]) { const d = sh(new THREE.Mesh(new THREE.SphereGeometry(2.4, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), goldB)); d.position.set(sx * 5.5, 8, 2); d.scale.y = 1.3; palace.add(d); }
  }
  const pFire = new Fire(palace, { n: 10, size: 13, spread: 7, seed: 99, embers: 40, emberH: 2.5 }); pFire.g.position.set(0, 14, 0);
  const palaceB = { g: palace, x: 0, z: -18, top: 23, w: 20, fire: pFire, burnAt: Infinity, i: 99 }; B.push(palaceB);
  let n = 0;
  for (let gx = -6; gx <= 6; gx++) for (let gz = -5; gz <= 6; gz++) {
    const x = gx * 9.5 + (rnd(n * 3 + 1) - 0.5) * 3.5, z = gz * 9.5 + (rnd(n * 5 + 2) - 0.5) * 3.5; n++;
    const r = Math.hypot(x, z * 1.1); if (r > 60 || (Math.abs(x) < 15 && z > -27 && z < -9)) continue;
    if (rnd(n * 11) < 0.1) continue;
    const s = 1.1 + (1 - r / 60) * 0.9 + rnd(n * 2) * 0.4; building(x, z, s, Math.floor(rnd(n * 17) * 3), n);
  }
  // shore palms
  const trunkM = std('#4A3622', 0.8), palmM = std('#1E4A2A', 0.7);
  for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2 + 0.1, r = 70 + rnd(i) * 6, g = new THREE.Group(); g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); scene.add(g); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 7, 8), trunkM); t.position.y = 3.5; t.rotation.z = (rnd(i * 3) - 0.5) * 0.3; g.add(t); for (let k = 0; k < 6; k++) { const l = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), palmM); l.scale.set(2.2, 0.15, 0.5); l.position.set(Math.cos(k) * 1.6, 7, Math.sin(k) * 1.6); l.rotation.y = -k; l.rotation.z = -0.3; g.add(l); } }
  return {
    scene, B, palace: palaceB, moonL, hemi,
    /** burn(b, t) -> level 0..1 for building b; default = from b.burnAt */
    update(t, { burn = (b) => clamp((t - b.burnAt) / 1.4), glow = null } = {}) {
      const a = oGeo.attributes.position;
      for (let i = 0; i < a.count; i++) { const x = o0[i * 3], z = o0[i * 3 + 2]; a.setY(i, -0.6 + 0.32 * Math.sin(x * 0.07 + t * 0.9) + 0.24 * Math.sin(z * 0.1 - t * 1.1) + 0.1 * Math.sin((x + z) * 0.25 + t * 1.8)); }
      a.needsUpdate = true; oGeo.computeVertexNormals();
      let tot = 0; for (const b of B) { const l = burn(b); b.fire.set(l, t + b.i * 0.37); tot += l * (b === palaceB ? 6 : 1); }
      const k = clamp(glow ?? tot / 18);
      fireL.intensity = 1500 * k * (0.9 + 0.1 * Math.sin(t * 11)); fireL2.intensity = 600 * k;
      hemi.color.set('#4A5A9A').lerp(new THREE.Color('#C8642A'), k * 0.6); scene.fog.color.set('#1A2048').lerp(new THREE.Color('#4A2418'), k * 0.7);
      goldA.emissiveIntensity = 1.1 + k * 0.6;
    },
  };
}

// ═════════════════════════ ASHOKA GROVE (night garden) ═════════════════════════
export function grove(E) {
  const scene = new THREE.Scene(); scene.environment = E.envMap; scene.environmentIntensity = 0.18;
  const night = skyTex([[0, '#050A20'], [0.6, '#16244E'], [1, '#2E3A66']]), fireSky = skyTex([[0, '#0A0A1E'], [0.45, '#3A1A30'], [0.75, '#A8401E'], [1, '#FF8A3A']]);
  scene.background = night; scene.fog = new THREE.Fog('#16224A', 9, 30);
  const grass = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#24402A'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${40 + rnd(i) * 40},${80 + rnd(i * 2) * 60},${40 + rnd(i * 3) * 30},0.5)`; g.fillRect(rnd(i * 5) * w, rnd(i * 7) * h, 2, 6); } }, [10, 10]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), std('#ffffff', 0.95, { map: grass })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const moonL = new THREE.DirectionalLight('#A9BCFF', 2.2); moonL.position.set(-4, 7, 5); moonL.target.position.set(0, 1, -1); moonL.castShadow = true; moonL.shadow.mapSize.set(2048, 2048);
  Object.assign(moonL.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.5, far: 30 }); moonL.shadow.bias = -0.0005; moonL.shadow.camera.updateProjectionMatrix(); moonL.shadow.radius = 5; scene.add(moonL, moonL.target);
  const hemi = new THREE.HemisphereLight('#5A6CB0', '#14200F', 1.0); scene.add(hemi);
  const warm = new THREE.PointLight('#FFB066', 4, 9, 1.4); warm.position.set(1.4, 1.6, 0.8); scene.add(warm);
  const fill = new THREE.DirectionalLight('#FFD9B0', 0.6); fill.position.set(3, 3, 6); scene.add(fill);
  const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  const trees = [];
  const spots = [[-0.3, -1.4, 0, 1.15], [-3.2, -2.6, 1, 1.0], [3.0, -3.2, 0, 1.05], [-5.5, -6, 1, 1.1], [5.6, -6.5, 0, 1.0], [0.8, -8, 1, 1.2], [-2.2, 3.5, 0, 0.9], [4.2, 1.5, 1, 0.95]];
  spots.forEach(([x, z, v, s], i) => { const t = ashokaTree(v, leafMat); t.position.set(x, 0, z); t.scale.setScalar(s); t.rotation.y = i * 1.3; scene.add(t); trees.push(t); });
  const stone = std('#8C8478', 0.85);
  const bench = sh(new THREE.Mesh(mesh((p) => rbox(p, [0, 0.23, 0], [0.7, 0.23, 0.32], 0.08) + 0.01 * noise3(p[0] * 9, p[1] * 9, p[2] * 9), [[-0.8, -0.02, -0.42], [0.8, 0.52, 0.42]], 0.02), stone)); bench.position.set(-0.25, 0, -0.55); scene.add(bench);
  const lamps = [];
  for (const [x, z] of [[1.9, -1.7], [-2.4, -0.6], [2.6, -2.0]]) { const p = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.0, 12), stone)); p.position.set(x, 0.5, z); scene.add(p); const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), GOLD()); bowl.position.set(x, 1.05, z); scene.add(bowl); const f = new Fire(scene, { n: 2, size: 0.28, spread: 0.02, seed: x * 10, embers: 0 }); f.g.position.set(x, 1.05, z); lamps.push(f); }
  // fireflies + falling leaves + drifting embers
  const mkPts = (n, col, size) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map: softTex(), color: col, size, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(p); return p; };
  const flies = mkPts(40, '#E8FF9A', 0.08), embers = mkPts(120, '#FFA040', 0.07);
  const leavesG = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.09, 0.05), new THREE.MeshStandardMaterial({ color: '#3A7A3A', side: THREE.DoubleSide, roughness: 0.7 }), 160); leavesG.count = 0; scene.add(leavesG);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Eu = new THREE.Euler(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
  return {
    scene, trees, bench, moonL, warm,
    /** fall[i] 0..1 topples tree i · leaves 0..1 · ember 0..1 (final shot: fire glow + embers) */
    update(t, { fall = [], leaves = 0, ember = 0, leafT = 0 } = {}) {
      trees.forEach((tr, i) => { const k = fall[i] || 0; tr.rotation.x = 0; tr.rotation.z = (i % 2 ? 1 : -1) * k * 1.45; tr.position.y = 0; });
      lamps.forEach((f, i) => f.set(1, t + i));
      const fa = flies.geometry.attributes.position; for (let i = 0; i < 40; i++) fa.setXYZ(i, Math.sin(t * 0.4 + i * 2.1) * 4 + Math.sin(i * 7) * 2, 0.6 + 1.6 * rnd(i) + Math.sin(t * 0.9 + i) * 0.25, -3 + Math.cos(t * 0.3 + i * 1.7) * 3); fa.needsUpdate = true;
      flies.material.opacity = 0.5 + 0.3 * Math.sin(t * 3);
      const ea = embers.geometry.attributes.position; for (let i = 0; i < 120; i++) { const u = (rnd(i * 3) + t * 0.06 * (0.6 + rnd(i))) % 1; ea.setXYZ(i, -5 + 10 * rnd(i * 7) + Math.sin(t + i) * 0.4, 4.5 - u * 4.5, -5 + 7 * rnd(i * 11)); } ea.needsUpdate = true;
      embers.visible = ember > 0.01; embers.material.opacity = ember;
      scene.background = ember > 0.01 ? fireSky : night; scene.fog.color.set('#16224A').lerp(new THREE.Color('#5A2A28'), ember * 0.7);
      leavesG.count = Math.floor(160 * clamp(leaves));
      for (let i = 0; i < leavesG.count; i++) { const u = clamp(leafT * (0.6 + 0.6 * rnd(i)) - rnd(i * 5) * 0.3); V.set(-3 + 6 * rnd(i * 2) + Math.sin(leafT * 3 + i) * 0.3, 3.2 - u * 3.2 + 0.03, -3 + 4 * rnd(i * 9)); Eu.set(leafT * 4 + i, leafT * 3 + i * 2, i); Q.setFromEuler(Eu); M4.compose(V, Q, S1); leavesG.setMatrixAt(i, M4); }
      leavesG.instanceMatrix.needsUpdate = true;
    },
  };
}

// ═════════════════════════ RAVANA'S COURT ═════════════════════════
export function court(E) {
  const scene = new THREE.Scene(); scene.environment = E.envMap; scene.environmentIntensity = 0.12;
  scene.background = new THREE.Color('#120608'); scene.fog = new THREE.Fog('#160709', 10, 34);
  const marble = canvasTex(512, 512, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#3A1216' : '#5A2A22'; g.fillRect(x * 128, y * 128, 128, 128); } g.strokeStyle = 'rgba(220,170,80,0.5)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); } }, [8, 10]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 40), new THREE.MeshStandardMaterial({ map: marble, roughness: 0.22, metalness: 0.15 })); floor.rotation.x = -Math.PI / 2; floor.position.z = -4; floor.receiveShadow = true; scene.add(floor);
  const carpet = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.02, 26), std('#8A1820', 0.9)); carpet.position.set(0, 0.01, -1); carpet.receiveShadow = true; scene.add(carpet);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 26), GOLD()); b.position.set(s * 1.05, 0.012, -1); scene.add(b); }
  const gold = GOLD(), goldD = GOLD('#B8862E', 0.38), wallM = std('#3E1418', 0.85);
  const pillars = [];
  for (const sx of [-1, 1]) for (let z = -13; z <= 9; z += 3.6) {
    const g = new THREE.Group(); g.position.set(sx * 3.4, 0, z); scene.add(g);
    const base = sh(new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 1), goldD)); base.position.y = 0.25; g.add(base);
    const col = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 7, 28), gold)); col.position.y = 4; g.add(col);
    for (let k = 0; k < 4; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 8, 32), goldD); r.rotation.x = Math.PI / 2; r.position.y = 1.2 + k * 1.6; g.add(r); }
    const cap = sh(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 1.1), goldD)); cap.position.y = 7.6; g.add(cap);
    const torch = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.05, 0.3, 12), goldD); torch.position.set(-sx * 0.45, 2.6, 0); g.add(torch);
    const f = new Fire(g, { n: 3, size: 0.6, spread: 0.06, seed: z * 3 + sx, embers: 6, emberH: 1.5 }); f.g.position.set(-sx * 0.45, 2.75, 0); pillars.push(f);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(9, 0.6, 26), wallM); beam.position.set(0, 8.1, -2); scene.add(beam);
  const back = sh(new THREE.Mesh(new THREE.BoxGeometry(16, 10, 0.4), wallM)); back.position.set(0, 5, -16); scene.add(back);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.25, 12, 48, Math.PI), gold); arch.position.set(0, 5.2, -15.7); scene.add(arch);
  const archIn = new THREE.Mesh(new THREE.CircleGeometry(3.0, 48, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#5A1A10', emissive: '#7A2A10', emissiveIntensity: 0.25 })); archIn.position.set(0, 5.2, -15.75); scene.add(archIn);
  for (const s of [-1, 1]) { const w = sh(new THREE.Mesh(new THREE.BoxGeometry(0.4, 10, 32), wallM)); w.position.set(s * 7, 5, -2); scene.add(w); }
  // dais + throne
  for (let k = 0; k < 3; k++) { const st = sh(new THREE.Mesh(new THREE.BoxGeometry(6 - k * 1.2, 0.25, 4.2 - k * 0.8), k % 2 ? goldD : std('#5A2A22', 0.4))); st.position.set(0, 0.125 + k * 0.25, -12.2 - k * 0.3); scene.add(st); }
  const throne = sh(new THREE.Mesh(mesh((p) => {
    let d = rbox(p, [0, 0.25, 0], [0.62, 0.25, 0.42], 0.05);
    d = Math.min(d, rbox(p, [0, 1.1, -0.36], [0.62, 1.05, 0.09], 0.05));
    d = smin(d, ellipsoid(p, [0, 2.1, -0.36], [0.72, 0.55, 0.1]), 0.1);
    for (const s of [-1, 1]) d = Math.min(d, rbox(p, [s * 0.62, 0.62, -0.02], [0.08, 0.15, 0.42], 0.04));
    return d;
  }, [[-0.85, -0.02, -0.55], [0.85, 2.75, 0.5]], 0.02), gold)); throne.position.set(0, 0.75, -12.7); scene.add(throne);
  const cushion = sh(new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.12, 0.72), std('#A0182A', 0.6))); cushion.position.set(0, 1.31, -12.62); scene.add(cushion);
  const jewel = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), new THREE.MeshPhysicalMaterial({ color: '#C8102E', emissive: '#A0001A', emissiveIntensity: 1.2, clearcoat: 1 })); jewel.position.set(0, 3.0, -13.0); scene.add(jewel);
  // lights: warm torches + a key from above the throne
  const key = new THREE.DirectionalLight('#FFC890', 1.3); key.position.set(3, 9, 4); key.target.position.set(0, 0, -6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -10, right: 10, top: 12, bottom: -12, near: 1, far: 30 }); key.shadow.bias = -0.0005; key.shadow.camera.updateProjectionMatrix(); scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight('#B0703A', '#200808', 0.55));
  const tl = [[-3, 3, -10], [3, 3, -10], [-3, 3, -2], [3, 3, -2], [0, 4, 3]].map((p) => { const l = new THREE.PointLight('#FF9A40', 10, 12, 1.5); l.position.set(...p); scene.add(l); return l; });
  const seatY = 1.37;
  return {
    scene, seatY, throneZ: -12.62, tl,
    update(t) { pillars.forEach((f, i) => f.set(1, t + i * 0.7)); tl.forEach((l, i) => (l.intensity = 10 * (0.85 + 0.15 * Math.sin(t * 13 + i * 2) * Math.sin(t * 7.3 + i)))); },
  };
}


// ═════════════════════════ MORE CAST (Lanka Dahan, Hindi long-form) ═════════════════════════
function bow(gold) {
  const g = new THREE.Group();
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.018, 8, 48, Math.PI * 0.85), gold); arc.rotation.z = Math.PI / 2 - Math.PI * 0.425; g.add(arc);
  const a = Math.PI * 0.425, str = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 2 * 0.62 * Math.sin(a), 6), new THREE.MeshBasicMaterial({ color: '#F4E8C8' })); str.position.x = 0.62 * Math.cos(a); g.add(str);
  return g;
}
/** Shri Rama: blue-grey skin, yellow pitambar, crown, bow in the left hand */
export function makeRama() {
  const SK = '#5A7FB4';
  const h = new Human({ skin: SK, shirt: SK, pants: '#E8B23A', shoes: SK, hair: '#14100C', iris: '#2A1E14' });
  const gold = GOLD(); const cr = crown(gold, { r: 0.124, tall: 0.15 }); cr.position.set(0, 0.248, -0.008); h.head.add(cr); ornaments(h, gold);
  const sash = new THREE.Mesh(mesh((p) => capsule(p, [0.15, 0.47, 0.04], [-0.12, -0.02, 0.085], 0.035, 0.04), [[-0.22, -0.12, -0.06], [0.24, 0.56, 0.2]], 0.008), std('#E8B23A', 0.6)); h.spine.add(sash);
  const b = bow(gold); b.position.set(0, -0.36, 0.03); b.rotation.set(0, Math.PI / 2, 0); h.arm.L.el.add(b);
  return h;
}
/** Meghnad (Indrajit): dark violet armour, crown, bow */
export function makeMeghnad() {
  const h = new Human({ skin: '#8A6A5A', shirt: '#2E1A3E', pants: '#1E1226', shoes: '#C9962E', hair: '#0A0808', iris: '#5A0A0A', scale: 1.08 });
  const gold = GOLD('#C99A3A', 0.35); const cr = crown(gold, { r: 0.124, tall: 0.12, spikes: 6 }); cr.position.set(0, 0.248, -0.008); h.head.add(cr); ornaments(h, gold);
  const b = bow(gold); b.position.set(0, -0.36, 0.03); b.rotation.set(0, Math.PI / 2, 0); h.arm.L.el.add(b);
  return h;
}
/** Vibhishana: calm, white and green robes, small crown */
export function makeVibhishana() {
  const h = new Human({ skin: '#A87A5E', shirt: '#EDE4D0', pants: '#2F6B4A', shoes: '#C9962E', hair: '#1A120C', iris: '#2A1E14', scale: 1.05 });
  const gold = GOLD(); const cr = crown(gold, { r: 0.123, tall: 0.09 }); cr.position.set(0, 0.248, -0.008); h.head.add(cr); ornaments(h, gold, { belt: false, arm: false });
  return h;
}
/** a glowing jewel (chudamani) */
export function jewel() {
  const g = new THREE.Group();
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.03, 1), new THREE.MeshPhysicalMaterial({ color: '#FF4060', emissive: '#C0103A', emissiveIntensity: 1.4, clearcoat: 1, roughness: 0.1 })); gem.scale.set(1, 1.3, 1); g.add(gem);
  const set = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.008, 8, 24), GOLD('#FFD36A', 0.2)); g.add(set);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: '#FF7A8A', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.setScalar(0.35); g.add(glow); g.glow = glow;
  return g;
}
/** mainland cliff (Rama's side of the ocean) + Mainaka peak, added to the city scene */
export function mainland(C) {
  const rock = std('#4A4038', 0.95), grass = std('#2E4A2A', 0.9);
  const cliff = sh(new THREE.Mesh(mesh((p) => { const d = rbox(p, [0, 6, 0], [22, 6.5, 16], 3); return d + 1.2 * noise3(p[0] * 0.15, p[1] * 0.15, p[2] * 0.15); }, [[-26, -2, -20], [26, 15, 20]], 0.8), rock)); cliff.position.set(60, -1, 330); C.scene.add(cliff);
  const top = sh(new THREE.Mesh(new THREE.CylinderGeometry(17, 19, 0.6, 40), grass)); top.position.set(60, 11.8, 330); top.scale.set(1.05, 1, 0.75); C.scene.add(top);
  const TOP = 12.1;
  const mainaka = sh(new THREE.Mesh(mesh((p) => { const d = Math.max(Math.hypot(p[0], p[2]) * 0.55 - (34 - p[1]) * 0.36, -p[1]); return d + 1.5 * noise3(p[0] * 0.12, p[1] * 0.12, p[2] * 0.12); }, [[-22, -1, -22], [22, 36, 22]], 0.9), std('#3A4A3A', 0.9))); mainaka.position.set(-28, -2, 200); C.scene.add(mainaka);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(4.2, 7, 24), GOLD('#E8B84A', 0.3)); cap.position.set(-28, 29, 200); C.scene.add(cap);
  const torches = []; for (const [x, z] of [[50, 324], [70, 336], [56, 340]]) { const f = new Fire(C.scene, { n: 3, size: 0.9, spread: 0.1, seed: x, embers: 6, emberH: 1.5 }); f.g.position.set(x, TOP, z); torches.push(f); }
  return { cliff, TOP, mainaka, torches, update(t) { torches.forEach((f, i) => f.set(1, t + i)); } };
}
