// लंका दहन (Hindi, 16:9, ~4 min): one shot per script line, built from reusable scene "kinds" with camera variants.
import * as THREE from 'three';
import { W, H, ctx, clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import { L, Le, T } from './core/timing.js';
import { pill } from './core/look2d.js';
import * as K from './core/lanka.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, k) => a.clone().lerp(b, k);
const hash = (i) => { const x = Math.sin(i * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };
const seal = new Image(); seal.src = 'assets/seal.png';

export function buildShots(E) {
  const S = [], CUES = [], cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const cam = new THREE.PerspectiveCamera(32, W / H, 0.1, 2000);
  const aim = (from, look, fov = 32) => { if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.position.copy(from); cam.lookAt(look); return cam.position.distanceTo(look); };
  const CITY = { aperture: 0, bloom: 0.32, bloomThreshold: 0.75, exposure: 0.95, vignette: 0.45 };
  const GROVE = { aperture: 0.003, maxblur: 0.008, bloom: 0.3, bloomThreshold: 0.8, vignette: 0.45, exposure: 1.05 };
  const COURT = { aperture: 0.0025, maxblur: 0.008, bloom: 0.3, bloomThreshold: 0.82, vignette: 0.5, warm: 0.03, exposure: 0.8 };
  const place = (scene, obj) => { if (obj.parent !== scene) scene.add(obj); };
  const unplace = (obj) => { if (obj.parent) obj.parent.remove(obj); };

  // ── world + cast ─────────────────────────────────────────────────────
  const C = K.lankaCity(E), G = K.grove(E), CT = K.court(E), M = K.mainland(C);
  const han = K.makeHanuman(), rav = K.makeRavana(), sita = K.makeSita(), rama = K.makeRama(), megh = K.makeMeghnad(), vib = K.makeVibhishana();
  const guards = [1, 2, 3, 4].map((i) => K.makeGuard(i));
  const vanaras = [0, 1, 2, 3, 4, 5].map((i) => K.makeHanuman({ skin: ['#8A5A34', '#9A6A3E', '#7A4E2E'][i % 3], pants: ['#6A3A20', '#3E5A2A', '#5A2A2A'][i % 3], crown: false, gada: false }));
  const flyer = new THREE.Group();
  const ring = new THREE.Group(); { const r = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 12, 32), K.GOLD('#FFD36A', 0.2)); ring.add(r); const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.softTex(), color: '#FFD36A', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); ring.add(glow); ring.glow = glow; }
  const gem = K.jewel();
  const tinka = new THREE.Mesh(new THREE.CapsuleGeometry(0.004, 0.22, 4, 8), new THREE.MeshStandardMaterial({ color: '#9ACD5A' })); tinka.rotation.z = Math.PI / 2; tinka.position.set(-0.25, 0.02, 0.15); G.scene.add(tinka);
  const astra = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFD36A').multiplyScalar(2) })); G.scene.add(astra);
  const ropeG = new K.LightRope(G.scene), ropeC = new K.LightRope(CT.scene), steam = new K.Steam(C.scene);
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2, 1), new THREE.MeshStandardMaterial({ color: '#3A3A40', roughness: 0.9 })); rock.scale.set(1.4, 0.55, 1.2); rock.position.set(22, -0.2, 104); rock.castShadow = rock.receiveShadow = true; C.scene.add(rock);
  sita.group.position.set(-0.25, 0, -0.5); G.scene.add(sita.group);

  // ── burn timeline (absolute time) ─────────────────────────────────────
  const chain = C.B.filter((b) => b.z > 12 && b.z < 36 && Math.abs(b.x) < 32 && b !== C.palace).sort((a, b) => a.x - b.x);
  const hops = []; for (const b of chain) if (!hops.length || b.x - hops[hops.length - 1].x > 9) hops.push(b); hops.splice(5);
  const tHop = cut(71), hopD = (cut(73) - tHop) / hops.length;
  hops.forEach((b, i) => (b.burnAt = tHop + (i + 1) * hopD - 0.05));
  const cx = hops.reduce((a, b) => a + b.x, 0) / hops.length, cz = hops.reduce((a, b) => a + b.z, 0) / hops.length;
  const spared = C.B.filter((b) => b.x < -30 && b !== C.palace).sort((a, b) => a.z - b.z)[0];   // Vibhishana's house
  for (const b of C.B) if (!hops.includes(b)) b.burnAt = cut(73) + 0.1 + Math.hypot(b.x - cx, b.z - cz) * 0.03 + 0.3 * hash(b.i);
  if (spared) spared.burnAt = Infinity;
  C.palace.burnAt = cut(73) + 2.0;
  const burnLive = (t) => (b) => clamp((t - b.burnAt) / 1.4);
  const burnAll = () => (b) => (b === spared ? 0 : 1);
  const burnNone = () => () => 0;

  // ── poses + resets ───────────────────────────────────────────────────
  const HAN0 = () => { if (han.group.parent === flyer) flyer.remove(han.group); han.group.scale.setScalar(1); han.group.position.set(0, 0, 0); han.group.rotation.set(0, 0, 0); han.hips.position.y = 0.93; han.tail.rotation.set(0, 0, 0); han.gada.visible = true; };
  const reset = () => {
    HAN0(); unplace(flyer); unplace(han.group); [rav, rama, megh, vib, ...guards, ...vanaras].forEach((p) => { unplace(p.group); p.group.rotation.set(0, 0, 0); p.group.scale.setScalar(p.o.scale || 1); p.hips.position.y = 0.93; p.pose({}); });
    ropeG.set(0); ropeC.set(0); ropeC.g.scale.set(1, 1, 1); ropeC.g.position.set(0, 0, 0); ropeG.g.scale.set(1, 1, 1); steam.set(0, 0);
    unplace(ring); unplace(gem); sita.group.visible = true; tinka.visible = false; astra.visible = false; han.tailState(0, 0, 0);
  };
  const bound = (t, ex = {}) => han.pose({ head: [-4, Math.sin(t * 0.6) * 2, 0], shL: [0, 0, 3], elL: 8, shR: [0, 0, 3], elR: 8, lid: 0.15, ...ex });
  const flyPose = (t) => { han.pose({ head: [-62, 0, 0], shR: [172, 0, 6], elR: 4, shL: [12, 0, 14], elL: 18, hipL: [-6, 0, 3], knL: 12 + 6 * Math.sin(t * 3), hipR: [14, 0, 3], knR: 55 }); han.tail.rotation.set(3.75 + 0.12 * Math.sin(t * 2.4), 0, 0.1 * Math.sin(t * 1.7)); };
  const setFlight = (pos, heading, pitch = 1.38, scale = 1) => { HAN0(); flyer.add(han.group); place(C.scene, flyer); flyer.position.copy(pos); flyer.rotation.set(0, heading, 0); flyer.scale.setScalar(scale); han.group.rotation.x = pitch; han.group.position.set(0, -0.15, -0.9); };
  const seat = (p, y = 0.6) => { p.hips.position.y = y; };
  const sitPose = (t, ex = {}) => ({ hipL: [86, 0, 4], knL: 86, hipR: [86, 0, 4], knR: 86, ...ex });
  const sitaPose = (t, ex = {}) => { seat(sita, 0.58); sita.pose({ ...sitPose(t), shL: [22, 0, 8], elL: 70, shR: [30, 0, 8], elR: 85, head: [10, 0, 0], lid: 0.3, ...ex }); };
  const ravThrone = (t, ex = {}) => { place(CT.scene, rav.group); rav.group.position.set(0, 0.75, CT.throneZ + 0.08); seat(rav, 0.62); rav.pose({ ...sitPose(t, { hipL: [88, 0, 6], hipR: [88, 0, 6], knL: 88, knR: 88 }), shL: [28, 0, 18], elL: 55, shR: [28, 0, 18], elR: 55, head: [4, Math.sin(t * 0.5) * 4, 0], lid: 0.2, ...ex }); rav.heads.forEach((h, i) => (h.rotation.z = 0.03 * Math.sin(t * 0.8 + i))); };
  const courtHan = (t, ex) => { place(CT.scene, han.group); han.group.position.set(0, 0, -6); han.group.rotation.y = Math.PI; bound(t, ex); ropeC.g.position.set(0, 0, -6); ropeC.set(1); };
  const courtGuards = () => guards.slice(0, 2).forEach((g, i) => { place(CT.scene, g.group); g.group.position.set(i ? 1.7 : -1.7, 0, -9.4); g.group.rotation.y = i ? -0.3 : 0.3; g.pose({ shR: [20, 0, 10], elR: 70 }); });
  const facing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
  const topPill = (txt, lt) => pill(txt, W / 2, 96, eob(seg(lt, 0.15, 0.45)) * (1 - seg(lt, 2.6, 2.9)), '#FFD43B', 'rgba(12,10,20,0.75)', 40);
  const CLIFF = V3(55, M.TOP, 322), LANKA = V3(0, 0, 0);
  const cliffCast = (t) => { // Rama + vanara army on the mainland cliff
    place(C.scene, rama.group); rama.group.position.set(63, M.TOP, 327); rama.group.rotation.y = facing(V3(63, 0, 327), LANKA) + 0.4; rama.pose({ shL: [10, 0, 10], elL: 20, head: [0, 0, 0], lid: 0.1 });
    vanaras.forEach((v, i) => { place(C.scene, v.group); v.group.position.set(48 + (i % 3) * 5 + hash(i) * 2, M.TOP, 332 + Math.floor(i / 3) * 4); v.group.rotation.y = facing(v.group.position, LANKA) + (hash(i * 3) - 0.5) * 0.6; v.pose({ head: [0, (hash(i) - 0.5) * 30, 0], shL: [10 * Math.sin(t + i), 0, 10], shR: [5, 0, 10] }); v.tail.rotation.z = 0.15 * Math.sin(t * 1.3 + i); });
  };
  const sitaFrame = (lt, d, from, to, look1, look2, fov = 32, extra = {}) => { const k = eio(lt / d); const f = aim(lerpV(from, to, k), lerpV(look1, look2, k), fov); return f; };

  // ── scene kinds: each draws one shot; v = variant (camera / mood) ────────
  const KIND = {
    cityNight(c) { const { lt, d, t, v } = c, k = eio(lt / d); C.update(t, { burn: burnNone(), glow: 0.04 }); M.update(t);
      const P = [[V3(40, 40, 190), V3(18, 22, 110), V3(0, 12, -10)], [V3(-90, 30, 120), V3(-50, 18, 80), V3(0, 10, -10)], [V3(10, 6, 230), V3(6, 8, 170), V3(0, 10, 0)]][v % 3];
      aim(lerpV(P[0], P[1], k), P[2], 34); E.render(C.scene, cam, { ...CITY, t }); c.blit(); },
    cityGold(c) { const { lt, d, t, v } = c, k = eio(lt / d); C.update(t, { burn: burnNone(), glow: 0.04 });
      const P = [[V3(26, 18, 46), V3(14, 14, 30), V3(0, 12, -18)], [V3(-20, 5, 40), V3(10, 5, 38), V3(0, 7, 0)], [V3(8, 20, 2), V3(4, 19, -2), V3(0, 18, -18)]][v % 3];
      aim(lerpV(P[0], P[1], k), P[2], 34); E.render(C.scene, cam, { ...CITY, t }); c.blit(); },
    cityBurn(c) { const { lt, d, t, v } = c, k = eio(lt / d); C.update(t, { burn: v === 9 ? burnAll() : burnLive(t) }); M.update(t);
      const P = [[V3(30, 40, 96), V3(48, 70, 170), V3(0, 6, -6)], [V3(-40, 14, 70), V3(-20, 10, 52), V3(0, 9, -10)], [V3(70, 22, 300), V3(62, 20, 316), V3(0, 8, 0)], [V3(40, 12, 92), V3(30, 10, 78), V3(0, 8, -5)]][v === 9 ? 0 : v % 4];
      aim(lerpV(P[0], P[1], k), P[2], v % 4 === 2 ? 26 : 40); E.render(C.scene, cam, { ...CITY, bloom: 0.42, t }); c.blit(); },
    ravanaThrone(c) { const { lt, d, t, v } = c, k = eio(lt / d); CT.update(t); courtGuards(); ravThrone(t, v === 2 ? { lid: 0.35, spine: [4 * k, 0, 0] } : { lid: 0.2 + 0.1 * k });
      const P = [[V3(0.3, 1.9, -6.2), V3(0.1, 2.15, -8.9), V3(0, 1.95, -12.4)], [V3(-3.5, 1.4, -4), V3(-2.4, 1.7, -6.5), V3(0, 1.9, -12.5)], [V3(0.4, 2.2, -9.6), V3(0.1, 2.25, -10.1), V3(0, 2.25, -12.5)], [V3(2.8, 2.6, -8.5), V3(1.6, 2.3, -9.5), V3(0, 2.1, -12.5)], [V3(0, 2.35, -10.4), V3(0, 2.35, -10.9), V3(0, 2.35, -12.5)]][v % 5];
      const f = aim(lerpV(P[0], P[1], k), P[2], 34); E.render(CT.scene, cam, { ...COURT, focus: f, t }); c.blit(); },
    ravanaAngry(c) { KIND.ravanaThrone({ ...c, v: [2, 4, 0][c.v % 3] }); const p = 0.5 + 0.5 * Math.sin(c.t * 9); ctx.fillStyle = `rgba(160,10,10,${0.12 + 0.08 * p})`; ctx.fillRect(0, 0, W, H); },
    sitaSad(c) { const { lt, d, t, v } = c; G.update(t, { fall: c.fall || [] }); sitaPose(t, { head: [12, -8 + 4 * Math.sin(t * 0.4), 0], lid: 0.45 });
      const P = [[V3(1.2, 1.1, 2.2), V3(0.7, 1.05, 1.5), V3(-0.25, 0.95, -0.5)], [V3(-1.6, 1.2, 1.6), V3(-1.1, 1.1, 1.0), V3(-0.25, 0.98, -0.5)], [V3(0.5, 1.6, 0.9), V3(0.25, 1.5, 0.6), V3(-0.25, 1.15, -0.45)]][v % 3];
      const f = sitaFrame(lt, d, P[0], P[1], P[2], P[2]); E.render(G.scene, cam, { ...GROVE, focus: f, t }); c.blit(); },
    shoreArmy(c) { const { lt, d, t, v } = c, k = eio(lt / d); C.update(t, { burn: burnLive(t), glow: 0.04 }); M.update(t); cliffCast(t);
      place(C.scene, han.group); han.group.position.set(CLIFF.x, CLIFF.y, CLIFF.z); han.group.rotation.y = facing(CLIFF, LANKA); han.pose({ shL: [8, 0, 12], elL: 25, head: [-6, 0, 0] });
      const P = [[V3(80, 18, 352), V3(74, 16, 346), V3(57, 13.5, 326)], [V3(58, 15, 344), V3(57, 14.5, 340), V3(40, 10, 260)], [V3(64, 13.4, 318), V3(62, 13.6, 316), V3(57, 13.4, 324)]][v % 3];
      aim(lerpV(P[0], P[1], k), P[2], 34); E.render(C.scene, cam, { ...CITY, t }); c.blit(); },
    oceanVast(c) { const { lt, d, t } = c, k = eio(lt / d); C.update(t, { burn: burnNone(), glow: 0.03 }); M.update(t); cliffCast(t);
      aim(lerpV(V3(52, 16, 312), V3(50, 30, 290), k), lerpV(V3(30, 8, 200), V3(10, 6, 60), k), 40); E.render(C.scene, cam, { ...CITY, t }); c.blit(); },
    hanCliff(c) { const { lt, d, t, v } = c, k = eio(lt / d); C.update(t, { burn: burnNone(), glow: 0.03 }); M.update(t); cliffCast(t);
      place(C.scene, han.group); han.group.position.copy(CLIFF); han.group.rotation.y = facing(CLIFF, LANKA);
      let s = 1; if (v === 0) { seat(han, 0.5); han.pose({ hipL: [80, 0, 30], knL: 120, hipR: [80, 0, -10], knR: 120, head: [14, 0, 0], shL: [30, 0, 10], elL: 90, shR: [20, 0, 10], elR: 60, lid: 0.4 }); }
      else if (v === 1) { han.pose({ head: [-10, 0, 0], shL: [8, 0, 14], elL: 30, shR: [20, 0, 20], elR: 30, lid: lerp(0.3, -0.15, k) }); }
      else { s = lerp(1, 3.6, eio(seg(lt, 0.1, d * 0.8))); han.group.scale.setScalar(s); han.pose({ head: [-14, 0, 0], shR: [lerp(20, 170, eo(seg(lt, 0.3, d * 0.7))), 0, 10], elR: 5, shL: [10, 0, 16], elL: 25, lid: -0.15 }); }
      const face = V3(CLIFF.x, CLIFF.y + 1.65 * s, CLIFF.z), dir = LANKA.clone().sub(CLIFF).setY(0).normalize();
      const front = face.clone().add(dir.clone().multiplyScalar(2.6 * s + 1)).add(V3(1.2 * s, -0.3 * s, 0));
      const P = v === 3 ? [front.clone().add(V3(0, -1.2 * s, 0)), front.clone().add(V3(-1, -1.6 * s, 1)), face] : [front.clone().add(V3(0.6, 0.2, 0.6)), front, face.clone().add(V3(0, -0.25 * s, 0))];
      const f = aim(lerpV(P[0], P[1], k), P[2], v === 3 ? 40 : 30); E.render(C.scene, cam, { ...CITY, aperture: 0.001, focus: f, maxblur: 0.006, t }); c.blit(); },
    leapOff(c) { const { lt, d, t } = c, k = eio(lt / d); C.update(t, { burn: burnNone(), glow: 0.03 }); M.update(t); cliffCast(t);
      const P = V3(lerp(CLIFF.x, 40, k), CLIFF.y + 2 + Math.sin(k * Math.PI * 0.6) * 22, lerp(CLIFF.z, 250, k));
      setFlight(P, facing(CLIFF, LANKA), lerp(0.3, 1.35, eo(k)), 3.6); flyPose(t);
      aim(V3(78, 20, 345), P, 40); E.render(C.scene, cam, { ...CITY, t }); c.blit(); },
    flight(c) { const { lt, d, t, v } = c, k = eio(lt / d); C.update(t, { burn: burnNone(), glow: 0.03 }); M.update(t);
      const z = [240, 205, 170, 135][v % 4] - lt * 12, P = V3(-10 + z * 0.1, 18 + Math.sin(lt * 2) * 0.4, z);
      setFlight(P, Math.PI - 0.1, 1.38, 3); flyPose(t);
      const off = [[8, 3, -6], [-9, 1, 2], [3, 2, -12], [-6, 6, 9]][v % 4];
      aim(P.clone().add(V3(off[0], off[1] + k, off[2])), P.clone().add(V3(0, 0.4, -1.5)), 36); E.render(C.scene, cam, { ...CITY, t }); c.blit(); },
    approach(c) { const { lt, d, t } = c, k = eio(lt / d); C.update(t, { burn: burnNone(), glow: 0.04 });
      const P = V3(6, 14 - 4 * k, 120 - 26 * k); setFlight(P, Math.PI, 1.3, 2.4); flyPose(t);
      aim(P.clone().add(V3(4, 3, 12)), P.clone().add(V3(-1, -3, -30)), 40); E.render(C.scene, cam, { ...CITY, t }); c.blit(); },
    roofTiny(c) { const { lt, d, t, v } = c, k = eio(lt / d); C.update(t, { burn: burnNone(), glow: 0.04 });
      const b0 = hops[1], b1 = hops[2], e0 = V3(b0.x + b0.w * 0.46, b0.top, b0.z + b0.w * 0.42), e1 = V3(b1.x + b1.w * 0.46, b1.top, b1.z + b1.w * 0.42);
      place(C.scene, han.group); han.gada.visible = false; han.group.scale.setScalar(0.9);
      if (v === 1) { const u = clamp((lt % 1.4) / 1.0), A = e0, B = e1; const P = lerpV(A, B, (Math.floor(lt / 1.4) % 2 ? 1 - u : u)); P.y += Math.sin(u * Math.PI) * 3; han.group.position.copy(P); han.group.rotation.y = facing(A, B); han.pose({ hipL: [40, 0, 6], knL: 60, hipR: [-20, 0, 6], knR: 40, shL: [60, 0, 20], shR: [-30, 0, 20], spine: [20, 0, 0] }); aim(P.clone().add(V3(-3, 2.5, 9)), P.clone().add(V3(0, 0.8, 0)), 34); }
      else { han.group.position.copy(e0); han.group.rotation.y = 0.4 + 0.6 * Math.sin(t * 0.5); han.hips.position.y = 0.7; han.pose({ hipL: [60, 0, 10], knL: 100, hipR: [60, 0, 10], knR: 100, spine: [20, 0, 0], head: [-10, 30 * Math.sin(t * 0.8), 0], shR: [70, 0, 10], elR: 40 }); aim(lerpV(e0.clone().add(V3(3.5, 1.6, 6)), e0.clone().add(V3(2.6, 1.3, 4.4)), k), e0.clone().add(V3(0, 0.7, 0)), 32); }
      E.render(C.scene, cam, { ...CITY, aperture: 0.001, focus: 6, maxblur: 0.006, t }); c.blit(); },
    street(c) { const { lt, d, t } = c, k = eio(lt / d); C.update(t, { burn: burnNone(), glow: 0.04 }); const b0 = hops[3];
      place(C.scene, han.group); han.gada.visible = false; han.group.position.set(b0.x + b0.w * 0.46, b0.top, b0.z + b0.w * 0.42); han.group.scale.setScalar(1.6); han.group.rotation.y = -0.6; han.pose({ head: [-5, 20 * Math.sin(t), 0], shR: [60, 0, 10], elR: 50 });
      aim(V3(lerp(b0.x - 16, b0.x - 6, k), b0.top + 6, b0.z + 26), V3(b0.x, b0.top + 1, b0.z), 36); E.render(C.scene, cam, { ...CITY, t }); c.blit(); },
    groveWide(c) { const { lt, d, t, v } = c, k = eio(lt / d); G.update(t, { fall: c.fall || [] }); sitaPose(t, { lid: 0.4 });
      if (v === 1) { place(G.scene, rav.group); rav.group.position.set(1.2 + 3 * k, 0, 0.6 + 2 * k); rav.group.rotation.y = 0.6; rav.walk(lt * 5, 0.8); }
      const P = [[V3(5, 2.6, 7), V3(3.2, 2.0, 5.2), V3(-0.4, 1.2, -1)], [V3(-4, 1.8, 6), V3(-2.6, 1.6, 4.6), V3(0.5, 1.1, 0)]][v % 2];
      const f = aim(lerpV(P[0], P[1], k), P[2], 34); E.render(G.scene, cam, { ...GROVE, focus: f, t }); c.blit(); },
    groveGuards(c) { const { lt, d, t } = c, k = eio(lt / d); G.update(t, {}); sitaPose(t, { lid: 0.45, head: [14, 0, 0] });
      [[-2.4, -2.2], [2.3, -2.0], [2.6, 1.1], [-2.2, 1.4]].forEach(([x, z], i) => { const g = guards[i]; place(G.scene, g.group); g.group.position.set(x, 0, z); g.group.rotation.y = facing(V3(x, 0, z), V3(-0.25, 0, -0.5)); g.pose({ shR: [20, 0, 10], elR: 70, head: [0, 10 * Math.sin(t + i), 0] }); });
      const f = aim(lerpV(V3(4.6, 3.4, 5.6), V3(3.8, 3.0, 4.6), k), V3(-0.2, 1.0, -0.4), 36); E.render(G.scene, cam, { ...GROVE, focus: f, t }); c.blit(); },
    ravanaGrove(c) { const { lt, d, t, v } = c, k = eio(lt / d); G.update(t, {}); sitaPose(t, { lid: 0.5, head: [16, -15, 0] });
      place(G.scene, rav.group); const rp = V3(lerp(v === 0 ? 3 : 1.2, 1.2, v === 0 ? eo(k) : 1), 0, lerp(v === 0 ? 2.5 : 0.5, 0.5, v === 0 ? eo(k) : 1)); rav.group.position.copy(rp); rav.group.rotation.y = facing(rp, V3(-0.25, 0, -0.5));
      if (v === 0) rav.walk(lt * 5, 0.8 * (1 - k)); else rav.pose({ shR: [lerp(20, 80, eo(seg(lt, 0, 0.6))), 0, 12], elR: 10, head: [6, 0, 0], lid: 0.2, spine: [6, 0, 0] });
      const P = [[V3(-1.4, 1.4, 3.4), V3(-1.1, 1.5, 2.6), V3(0.6, 1.6, 0.2)], [V3(-1.6, 1.2, 1.4), V3(-1.3, 1.3, 1.1), V3(1.0, 1.9, 0.4)], [V3(-0.4, 2.0, -0.3), V3(-0.2, 2.15, -0.15), V3(1.1, 2.2, 0.45)]][v % 3];
      const f = aim(lerpV(P[0], P[1], k), P[2], 34); E.render(G.scene, cam, { ...GROVE, focus: f, t }); c.blit(); },
    sitaTinka(c) { const { lt, d, t } = c; G.update(t, {}); tinka.visible = true; sitaPose(t, { lid: 0.55, head: [22, 0, 0] }); place(G.scene, rav.group); rav.group.position.set(1.2, 0, 0.5); rav.group.rotation.y = facing(V3(1.2, 0, 0.5), V3(-0.25, 0, -0.5)); rav.pose({ shR: [70, 0, 12], elR: 10 });
      const f = sitaFrame(lt, d, V3(-1.5, 1.05, 2.4), V3(-1.3, 1.05, 2.1), V3(-0.25, 0.6, -0.2), V3(-0.25, 0.7, -0.35), 38); E.render(G.scene, cam, { ...GROVE, focus: f, aperture: 0.005, t }); c.blit(); },
    hanTree(c) { const { lt, d, t } = c, k = eio(lt / d); G.update(t, {}); sitaPose(t, { head: [-12, 30, 0], lid: 0.1 });
      place(G.scene, han.group); han.group.scale.setScalar(0.5); han.gada.visible = false; han.group.position.set(0.75, 1.55, -0.85); han.group.rotation.y = -0.7; seat(han, 0.62); han.pose({ ...sitPose(t), shR: [40 + 20 * Math.sin(t * 2), 0, 20], elR: 60, head: [10, 0, 0], lid: 0.1 });
      const f = aim(lerpV(V3(2.4, 1.2, 1.6), V3(1.9, 1.3, 1.2), k), V3(0.3, 1.45, -0.7), 36); E.render(G.scene, cam, { ...GROVE, focus: f, t }); c.blit(); },
    giveItem(c) { const { lt, d, t, v } = c; G.update(t, {}); sita.group.visible = true;
      place(G.scene, han.group); han.gada.visible = false; han.group.position.set(0.35, 0, 0.75); han.group.rotation.y = Math.PI + 0.25; seat(han, 0.62);
      const ext = eo(seg(lt, 0.2, 1.0)), item = v === 0 ? ring : gem;
      if (v === 0) { han.pose({ hipL: [85, 0, 4], knL: 90, hipR: [-12, 0, 4], knR: 100, spine: [8, 0, 0], shR: [20 + 45 * ext, 0, 10], elR: 40 - 20 * ext, lid: 0.15 }); sitaPose(t, { head: [8 - 8 * ext, 10 * ext, 0], lid: 0.25 - 0.3 * ext }); place(G.scene, item); item.position.copy(han.arm.R.el.localToWorld(V3(0, -0.38, 0.06))).add(V3(0, 0.03, 0)); }
      else { han.pose({ hipL: [85, 0, 4], knL: 90, hipR: [-12, 0, 4], knR: 100, spine: [8, 0, 0], shR: [55, 0, 10], elR: 25, head: [-4, 0, 0], lid: 0.1 }); sitaPose(t, { shR: [lerp(30, 70, ext), 0, 8], elR: lerp(85, 20, ext), head: [6, 10, 0], lid: 0.2 }); place(G.scene, item); item.position.copy(sita.arm.R.el.localToWorld(V3(0, -0.38, 0.06))).add(V3(0, 0.03, 0)); }
      item.rotation.set(1.2, t, 0); const gl = eob(seg(lt, 0.8, 1.2)); item.glow.scale.setScalar(0.14 + 0.5 * gl); item.glow.material.opacity = 0.4 + 0.6 * gl;
      const k = eio(lt / d), f = aim(lerpV(V3(4.2, 1.5, 0.3), V3(3.5, 1.35, 0.25), k), V3(0.05, 0.8, 0.12), 32); E.render(G.scene, cam, { ...GROVE, focus: f, bloom: 0.45, bloomThreshold: 0.7, t }); c.blit(); },
    itemClose(c) { const { lt, d, t, v } = c; G.update(t, {}); place(G.scene, han.group); han.group.position.set(0.35, 0, 0.75); han.group.rotation.y = Math.PI + 0.25; seat(han, 0.62); han.gada.visible = false;
      han.pose({ hipL: [85, 0, 4], knL: 90, hipR: [-12, 0, 4], knR: 100, spine: [8, 0, 0], shR: [60, 0, 10], elR: 30, head: [10, 0, 0], lid: 0.2 }); sitaPose(t, { head: [6, 10, 0], lid: v === 0 ? 0.5 : 0.25 });
      const item = v === 1 ? gem : ring; place(G.scene, item); const p = han.arm.R.el.localToWorld(V3(0, -0.38, 0.06)).add(V3(0, 0.04, 0)); item.position.copy(p); item.rotation.set(1.2, t, 0); item.glow.scale.setScalar(0.16 + 0.03 * Math.sin(t * 4)); item.glow.material.opacity = 0.8;
      const look = v === 0 ? V3(-0.25, 1.15, -0.45) : p, k = eio(lt / d), off = v === 0 ? V3(0.9, 0.1, 1.0) : V3(0.9, 0.25, -0.35); const f = aim(lerpV(look.clone().add(off), look.clone().add(off.clone().multiplyScalar(0.7)), k), look, 32); E.render(G.scene, cam, { ...GROVE, focus: f, aperture: 0.006, bloom: 0.5, bloomThreshold: 0.65, t }); c.blit(); },
    hanThink(c) { const { lt, d, t, v } = c, k = eio(lt / d); G.update(t, { fall: c.fall || [] }); sita.group.visible = false;
      place(G.scene, han.group); han.group.position.set(0.1, 0, 2.2); han.group.rotation.y = 0.2; han.pose({ head: [-8, 15 * Math.sin(t * 0.7), 0], shL: [v === 2 ? 150 : 10, 0, 14], elL: 25, shR: [v === 2 ? 30 : 60, 0, 20], elR: v === 2 ? 30 : 110, lid: v === 1 ? -0.1 : 0.15 });
      const face = V3(0.1, 1.68, 2.2), f = aim(lerpV(face.clone().add(V3(0.8, 0.0, 2.6)), face.clone().add(V3(0.4, -0.1, 1.6)), k), face.clone().add(V3(0, -0.15 - (v === 2 ? 0.4 : 0), 0)), v === 2 ? 40 : 30);
      E.render(G.scene, cam, { ...GROVE, focus: f, t }); c.blit(); },
    trees(c) { const { lt, d, t } = c; sita.group.visible = false; const falls = [[1, 0], [2, 0.35], [3, 0.7], [4, 1.1], [6, 0.5], [7, 0.9]];
      const fall = []; falls.forEach(([i, o]) => (fall[i] = eio(seg(lt, o, o + 0.8)))); G.update(t, { fall, leaves: seg(lt, 0, 0.6), leafT: lt * 0.7 });
      place(G.scene, han.group); han.group.position.set(0.1, 0, 2.2); han.group.rotation.y = 0.2; const up = Math.sin(((lt * 2.2) % 1) * Math.PI);
      han.pose({ shL: [40 + 120 * up, -20, 20], elL: 30, shR: [20, 0, 25], elR: 50, spine: [6 - 8 * up, 15 * Math.sin(lt * 4.4), 0], hipL: [20, 0, 8], knL: 20, hipR: [-10, 0, 8], knR: 10, lid: -0.05 }); han.hips.position.y = 0.88;
      const k = eio(lt / d); aim(lerpV(V3(1.6, 1.3, 9), V3(2.4, 1.8, 7.2), k), V3(0, 1.6, 0), 40); E.render(G.scene, cam, { ...GROVE, aperture: 0.0012, focus: 7, t }); c.blit(); },
    guardsFight(c) { const { lt, d, t, v } = c, k = eio(lt / d); G.update(t, { fall: c.fall }); sita.group.visible = false;
      place(G.scene, han.group); han.group.position.set(0.1, 0, 2.2); han.group.rotation.y = 0.9; const up = Math.sin(((lt * 1.8) % 1) * Math.PI);
      han.pose({ shL: [v === 0 ? 30 : 40 + 120 * up, -20, 20], elL: 30, shR: [20, 0, 25], elR: 50, spine: [4, 10 * Math.sin(lt * 3.6), 0], hipL: [20, 0, 8], knL: 20, hipR: [-10, 0, 8], knR: 10, lid: -0.1 });
      guards.forEach((g, i) => { place(G.scene, g.group); const a = i * 0.6 + 0.3, r = v === 0 ? lerp(6, 2.2, k) : 1.9; const p = V3(0.1 + Math.sin(a) * r * 1.3, 0, 2.2 + Math.cos(a) * r - 0.5); g.group.position.copy(p); g.group.rotation.y = facing(p, V3(0.1, 0, 2.2));
        if (v === 0) g.walk(lt * 6 + i, 0.9); else { const fk = eio(seg(lt, 0.2 + i * 0.25, 0.7 + i * 0.25)); g.group.rotation.x = 0; g.group.rotateX(-fk * 1.45); g.pose({ shR: [lerp(40, 120, fk), 0, 30], shL: [lerp(20, 120, fk), 0, 30] }); } });
      aim(lerpV(V3(5.5, 2.4, 7.5), V3(4.6, 2.0, 6.4), k), V3(0.6, 1.0, 1.6), 38); E.render(G.scene, cam, { ...GROVE, aperture: 0.001, focus: 7, t }); c.blit(); },
    meghnad(c) { const { lt, d, t, v } = c, k = eio(lt / d); G.update(t, { fall: c.fall }); sita.group.visible = false;
      place(G.scene, megh.group); const mp = V3(-3.2, 0, 6.5); megh.group.position.copy(mp); megh.group.rotation.y = facing(mp, V3(0.1, 0, 2.2)); megh.pose({ shL: [85, 0, 0], elL: 5, shR: [80, 0, -20], elR: lerp(20, 120, v === 1 ? eo(seg(lt, 0, 0.4)) : 0), head: [0, 0, 0], lid: 0.25 });
      place(G.scene, han.group); han.group.position.set(0.1, 0, 2.2); han.group.rotation.y = facing(V3(0.1, 0, 2.2), mp); han.pose({ shL: [30, 0, 20], elL: 30, head: [-4, 0, 0] });
      if (v === 1) { const u = eio(seg(lt, 0.4, 1.2)); const A = megh.arm.L.el.localToWorld(V3(0, -0.36, 0.1)), B = V3(0.1, 1.2, 2.2); const P = lerpV(A, B, u); astra.visible = u < 1; astra.position.copy(lerpV(A, P, 0.5)); astra.scale.set(1, A.distanceTo(P) + 0.01, 1); astra.lookAt(B); astra.rotateX(Math.PI / 2); }
      const P = v === 0 ? [V3(-4.6, 1.5, 9.2), V3(-4.1, 1.7, 8.4), V3(-3.2, 1.8, 6.5)] : [V3(4.5, 2.2, 6.5), V3(4.0, 2.0, 6.0), V3(-1.5, 1.3, 4.3)];
      const f = aim(lerpV(P[0], P[1], k), P[2], v === 1 ? 40 : 34); E.render(G.scene, cam, { ...GROVE, focus: f, bloom: 0.5, bloomThreshold: 0.6, t }); c.blit(); },
    bind(c) { const { lt, d, t, v } = c; G.update(t, { fall: c.fall }); sita.group.visible = false; place(G.scene, han.group); han.group.position.set(0, 0, 2.2);
      const kk = v === 0 ? eo(seg(lt, 0, d)) : 1; bound(t, { lid: v >= 1 ? lerp(0.2, 0.9, eio(seg(lt, 0, 1))) : 0.1, head: [v >= 1 ? 6 : -4, 0, 0] }); ropeG.g.position.set(0, 0, 2.2); ropeG.set(kk);
      const k = eio(lt / d), face = V3(0, 1.62, 2.2); const P = [[V3(-1.8, 1.3, 6.4), V3(-0.8, 1.35, 4.6), V3(0, 1.25, 2.2)], [face.clone().add(V3(0.5, 0, 1.6)), face.clone().add(V3(0.3, 0, 1.2)), face], [V3(2.4, 2.4, 5.4), V3(2.0, 2.2, 4.8), V3(0, 1.2, 2.2)]][v % 3];
      const f = aim(lerpV(P[0], P[1], k), P[2], 34); E.render(G.scene, cam, { ...GROVE, focus: f, bloom: 0.45, bloomThreshold: 0.7, t }); c.blit(); },
    courtWalk(c) { const { lt, t } = c; CT.update(t); ravThrone(t); place(CT.scene, han.group);
      const z = 2.5 - lt * 1.1, ph = lt * 6.5, s = Math.sin(ph) * 0.8; han.group.position.set(0, 0, z); han.group.rotation.y = Math.PI;
      bound(t, { hipL: [s * 24, 0, 2], hipR: [-s * 24, 0, 2], knL: Math.max(0, -Math.sin(ph + 0.6)) * 32 + 4, knR: Math.max(0, Math.sin(ph + 0.6)) * 32 + 4 }); ropeC.g.position.set(0, 0, z); ropeC.set(1);
      guards.slice(0, 2).forEach((g, i) => { place(CT.scene, g.group); g.group.position.set(i ? 0.95 : -0.95, 0, z + 0.4); g.group.rotation.y = Math.PI; g.walk(ph + i * 0.4, 0.8); });
      aim(V3(0.6, 1.8, z + 3.8), V3(0, 1.5, z - 6), 38); E.render(CT.scene, cam, { ...COURT, focus: 4, t }); c.blit(); },
    hanCalm(c) { const { lt, d, t, v } = c, k = eio(lt / d); CT.update(t); ravThrone(t); courtGuards(); courtHan(t, { head: [-6, 0, 0], lid: 0.1, shR: v === 1 ? [10, 0, 6] : [0, 0, 3] });
      const P = [[V3(-0.9, 1.0, -9.2), V3(-0.5, 1.1, -8.4), V3(0, 1.55, -6)], [V3(0.6, 1.7, -7.4), V3(0.4, 1.7, -7.1), V3(0, 1.66, -6.05)], [V3(3.4, 1.6, -5.2), V3(2.8, 1.6, -5.6), V3(0, 1.4, -6.3)]][v % 3];
      const f = aim(lerpV(P[0], P[1], k), P[2], v === 1 ? 30 : 34); E.render(CT.scene, cam, { ...COURT, focus: f, t }); c.blit(); },
    vibhishana(c) { const { lt, d, t, v } = c, k = eio(lt / d); CT.update(t); ravThrone(t, { head: [0, 25, 0] }); courtGuards(); courtHan(t);
      place(CT.scene, vib.group); vib.group.position.set(-2.3, 0, -8.6); vib.group.rotation.y = Math.PI / 2 + 0.5; vib.pose({ shR: [lerp(10, 50, eo(seg(lt, 0.2, 0.8))), 0, 10], elR: 40, head: [-4, 0, 0], lid: 0.1 });
      const P = v === 0 ? [V3(-0.4, 1.8, -6.4), V3(-0.8, 1.8, -6.9), V3(-2.3, 1.75, -8.6)] : [V3(-0.4, 1.65, -8.2), V3(-0.7, 1.7, -8.3), V3(-2.3, 1.75, -8.6)];
      const f = aim(lerpV(P[0], P[1], k), P[2], 34); E.render(CT.scene, cam, { ...COURT, focus: f, t }); c.blit(); },
    tail(c) { const { lt, d, t, v } = c; CT.update(t); ravThrone(t); courtGuards(); courtHan(t);
      han.tailState(v === 0 ? eio(seg(lt, 0.1, d * 0.85)) : 1, v === 1 ? eo(seg(lt, 0.3, 1.0)) * 0.9 : 0, t);
      const tip = han.tipWorld(), mid = han.tail.localToWorld(han.tailCurve.getPointAt(0.55).clone()), k = eio(lt / d);
      const f = aim(lerpV(V3(4.3, 1.3, -4.6), V3(3.5, 1.45, -4.9), k), (v === 1 ? tip : mid).clone().add(V3(0, -0.15, -0.3)), 32); E.render(CT.scene, cam, { ...COURT, focus: f, aperture: 0.004, t }); c.blit(); },
    face(c) { const { lt, d, t } = c; CT.update(t); ravThrone(t); courtGuards(); const k = eo(seg(lt, 0.05, 0.4)); courtHan(t, { head: [lerp(6, -4, k), 0, 0], lid: lerp(0.55, -0.15, k), look: [0, -2] });
      han.tailState(1, 0.8 + 1.4 * eob(seg(lt, 0.1, 0.5)), t); han.tail.rotation.z = 0.25; const face = V3(0, 1.68, -6.06), kk = eio(lt / d);
      const f = aim(lerpV(V3(0.25, 1.62, -7.75), V3(0.12, 1.66, -7.4), kk), face.clone().add(V3(0, -0.06, 0)), 30); E.render(CT.scene, cam, { ...COURT, focus: f, aperture: 0.005, bloom: 0.3 + 0.3 * k, t }); c.blit(); },
    shrink(c) { const { lt, d, t, v } = c; CT.update(t); ravThrone(t, { spine: [-6, 0, 0], lid: -0.2 }); courtGuards(); courtHan(t, { lid: -0.1 }); han.tailState(1, 1, t);
      if (v === 0) han.group.scale.setScalar(lerp(1, 0.42, eio(seg(lt, 0.1, 0.8)))); else han.group.scale.setScalar(0.42);
      const drop = v === 1 ? eio(seg(lt, 0, 0.6)) : 0; ropeC.g.position.set(0, -0.5 * drop, -6); ropeC.g.scale.set(1 + 0.3 * drop, 1 - 0.6 * drop, 1 + 0.3 * drop); ropeC.set(1, 1 - 0.85 * seg(lt, 0.6, d));
      const k = eio(lt / d), f = aim(lerpV(V3(1.6, 1.5, -3.3), V3(1.1, 0.9, -3.9), k), V3(0, lerp(1.2, 0.7, k), -6), 36); E.render(CT.scene, cam, { ...COURT, focus: f, t }); c.blit(); },
    giant(c) { const { lt, d, t, v } = c, k = eio(lt / d); C.update(t, { burn: burnLive(t) }); const b = hops[0];
      place(C.scene, han.group); han.group.scale.setScalar(v === 0 ? lerp(1.5, 4.5, eio(seg(lt, 0, d * 0.8))) : 4.5); han.group.position.set(b.x - 2, b.top, b.z); han.group.rotation.y = 0.5; han.tailState(1, 1.3, t);
      han.pose({ head: [-8, 0, 0], shL: [20, 0, 20], elL: 30, shR: [30, 0, 30], elR: 40, lid: -0.1 }); han.tail.rotation.z = 0.2 * Math.sin(t);
      const s = han.group.scale.x; const P = v === 0 ? [V3(b.x + 10, b.top + 2, b.z + 22), V3(b.x + 8, b.top + 1, b.z + 18), V3(b.x - 2, b.top + 1.1 * s, b.z)] : [V3(b.x + 6, b.top + 9, b.z - 6), V3(b.x + 5, b.top + 8, b.z - 3), han.tipWorld()];
      aim(lerpV(P[0], P[1], k), P[2], 36); E.render(C.scene, cam, { ...CITY, t }); c.blit(); },
    leaps(c) { const { lt, d, t, v } = c; C.update(t, { burn: burnLive(t) }); const tt = t - tHop;
      const i = clamp(Math.floor(tt / hopD), 0, hops.length - 1), u = clamp(tt / hopD - i);
      const A = i === 0 ? V3(hops[0].x - 2, hops[0].top, hops[0].z) : V3(hops[i - 1].x, hops[i - 1].top, hops[i - 1].z), B = V3(hops[i].x, hops[i].top, hops[i].z);
      const P = lerpV(A, B, u); P.y += Math.sin(u * Math.PI) * 6; setFlight(P, facing(A, B), lerp(0.6, 1.2, Math.sin(u * Math.PI)), 4.2); flyPose(t); han.tailState(1, 1.2, t);
      const k = eio(lt / d), mx = lerp(hops[0].x - 6, hops[hops.length - 1].x, clamp(tt / (hopD * hops.length)));
      aim(v === 0 ? V3(mx - 6, 22, cz + 30) : V3(mx + 20, 30, cz + 40), V3(P.x * 0.6 + mx * 0.4, P.y * 0.5 + 6, cz), 42); E.render(C.scene, cam, { ...CITY, t }); c.blit(); },
    seaRock(c) { const { lt, d, t, v } = c, k = eio(lt / d); C.update(t, { burn: burnLive(t) }); place(C.scene, han.group);
      han.group.position.set(22, 0.85, 104); han.group.rotation.y = 0.3; seat(han, 0.6);
      han.pose({ hipL: [80, 0, 8], knL: 95, hipR: [-15, 0, 8], knR: 105, spine: [10, 0, 0], head: [8, v === 2 ? 160 : -25, 0], shL: [10, 0, 14], elL: 30, shR: [35, 0, 10], elR: 60, lid: v === 2 ? 0.35 : 0.25 });
      const dip = v === 0 ? eio(seg(lt, 0.3, d)) : 1; han.tail.rotation.set(lerp(0, 1.9, dip), 0, 0.4 * dip); han.tailState(1, 1 - dip, t);
      const tip = han.tipWorld(); steam.g.position.set(tip.x, -0.3, tip.z); steam.set(v === 2 ? 0.3 : seg(lt, 0.2, 0.8) * (v === 0 ? 1 : 1), t);
      const P = v === 2 ? [V3(19.5, 2.2, 101), V3(20, 2.1, 101.6), V3(22, 2.2, 104)] : [V3(25.5, 1.4, 109.5), V3(24.3, 1.2, 108.0), V3(21.8, 1.5, 103.5)];
      const f = aim(lerpV(P[0], P[1], k), P[2], v === 2 ? 30 : 38); E.render(C.scene, cam, { ...CITY, aperture: 0.0015, focus: f, maxblur: 0.008, t }); c.blit(); },
    flyHome(c) { const { lt, d, t } = c; C.update(t, { burn: burnLive(t) }); M.update(t); steam.set(0, t);
      const k = eio(seg(lt, 0, d)), P = V3(lerp(22, 40, k), lerp(1.4, 20, k), lerp(104, 160, k)); setFlight(P, facing(V3(22, 0, 104), V3(55, 0, 322)), lerp(0.5, 1.35, eo(seg(lt, 0, 0.6))), 1.6); flyPose(t); han.tailState(1, 0, t);
      aim(P.clone().add(V3(-5, 1.2 - 0.8 * k, 9 + 4 * k)).add(V3(0, 0, 0)), P.clone().add(V3(0, 0.2, -1)), 40); E.render(C.scene, cam, { ...CITY, t }); c.blit(); },
    ramaReturn(c) { const { lt, d, t, v } = c, k = eio(lt / d); C.update(t, { burn: burnLive(t) }); M.update(t); cliffCast(t);
      const RP = rama.group.position.clone(); rama.group.rotation.y = facing(RP, V3(RP.x - 1.6, 0, RP.z - 1.2)); rama.pose({ shL: [10, 0, 10], elL: 20, shR: [v === 1 ? 50 : 30, 0, 10], elR: v === 1 ? 40 : 60, head: [8, 0, 0], lid: 0.05 });
      place(C.scene, han.group); const HP = V3(RP.x - 1.4, M.TOP, RP.z - 1.1); han.group.position.copy(HP); han.group.rotation.y = facing(HP, RP); seat(han, 0.62); han.gada.visible = false;
      han.pose({ hipL: [85, 0, 4], knL: 90, hipR: [-12, 0, 4], knR: 100, spine: [16, 0, 0], shR: [60, 0, 10], elR: 30, shL: [60, 0, 10], elL: 30, head: [-6, 0, 0], lid: 0.1 });
      place(C.scene, gem); gem.position.copy(han.arm.R.el.localToWorld(V3(0, -0.38, 0.06))).add(V3(0, 0.04, 0)); gem.glow.scale.setScalar(0.5); gem.glow.material.opacity = 1;
      const mid = lerpV(RP, HP, 0.5).add(V3(0, 1.1, 0)), side = V3(-(HP.z - RP.z), 0, HP.x - RP.x).normalize();
      const P = [[mid.clone().add(side.clone().multiplyScalar(4.2)).add(V3(0, 0.3, 0)), mid.clone().add(side.clone().multiplyScalar(3.2)), mid], [RP.clone().add(V3(0, 1.7, 0)).add(side.clone().multiplyScalar(1.6)).add(V3(-1, 0, -1)), RP.clone().add(V3(0, 1.7, 0)).add(side.clone().multiplyScalar(1.2)).add(V3(-0.8, 0, -0.8)), RP.clone().add(V3(0, 1.62, 0))], [mid.clone().add(V3(4.2, 2.2, 4.2)), mid.clone().add(V3(3.4, 1.8, 3.4)), mid]][v % 3];
      const f = aim(lerpV(P[0], P[1], k), P[2], v === 2 ? 40 : 32); E.render(C.scene, cam, { ...CITY, aperture: v === 2 ? 0 : 0.001, focus: f, maxblur: 0.006, t }); c.blit(); },
    jaiShriRam(c) { const { lt, d, t } = c, k = eio(lt / d); C.update(t, { burn: burnLive(t) }); M.update(t); cliffCast(t); place(C.scene, han.group); han.group.position.copy(CLIFF); han.group.rotation.y = facing(CLIFF, LANKA) + Math.PI;
      han.pose({ shL: [70, 0, -25], elL: 80, shR: [70, 0, -25], elR: 80, head: [-6, 0, 0], lid: 0.3 });
      const face = CLIFF.clone().add(V3(0, 1.6, 0)), f = aim(lerpV(face.clone().add(V3(-1.5, 0.1, 3.2)), face.clone().add(V3(-1.0, 0.0, 2.2)), k), face.clone().add(V3(0, -0.3, 0)), 32); E.render(C.scene, cam, { ...CITY, aperture: 0.0015, focus: f, maxblur: 0.006, t }); c.blit(); },
    sitaSafe(c) { const { lt, d, t } = c; G.update(t, { fall: [0, 1, 1, 1, 1, 0, 1, 1], ember: 0.9 }); sitaPose(t, { head: [-4, 6 * Math.sin(t * 0.4), 0], lid: 0.1, shR: [40, 0, -8], elR: 110 });
      const k = eio(lt / d), f = aim(lerpV(V3(0.5, 1.3, 1.9), V3(1.6, 2.0, 5.2), k), lerpV(V3(-0.25, 0.98, -0.5), V3(-0.25, 1.6, -1.0), k), 34); E.render(G.scene, cam, { ...GROVE, focus: f, t }); c.blit(); },
    endCard(c) { const { lt, t } = c; C.update(t, { burn: burnLive(t) }); aim(V3(60, 40, 220), V3(0, 6, 0), 40); E.render(C.scene, cam, { ...CITY, exposure: 0.5, t }); c.blit();
      ctx.fillStyle = 'rgba(6,4,18,0.55)'; ctx.fillRect(0, 0, W, H); const s = eob(seg(lt, 0, 0.5)), sz = 520 * s; if (seal.complete && sz > 1) ctx.drawImage(seal, W / 2 - sz / 2, 130, sz, sz);
      pill('सब्सक्राइब करें · Mytho Avinya', W / 2, 760, eob(seg(lt, 0.5, 0.9)), '#FFD43B', 'rgba(12,10,20,0.85)', 46); },
  };

  // ── line → shot ──────────────────────────────────────────────────────
  const F = [0, 1, 1, 1, 1, 0, 1, 1];
  const plan = [
    ['cityNight', 0, 'लंका · सोने की नगरी'], ['cityGold', 0], ['cityBurn', 9], ['ravanaThrone', 0], ['cityNight', 1], ['sitaSad', 0], ['cityNight', 2],
    ['shoreArmy', 0, 'दक्षिण का समुद्र तट'], ['shoreArmy', 1], ['oceanVast', 0], ['hanCliff', 0], ['hanCliff', 1], ['hanCliff', 2], ['hanCliff', 3], ['leapOff', 0],
    ['flight', 0], ['flight', 1], ['flight', 2], ['approach', 0], ['cityGold', 1], ['cityGold', 2], ['roofTiny', 0], ['roofTiny', 1], ['street', 0],
    ['groveWide', 0, 'अशोक वाटिका'], ['sitaSad', 1], ['sitaSad', 2], ['sitaSad', 0], ['groveGuards', 0], ['ravanaGrove', 0], ['ravanaGrove', 1], ['ravanaGrove', 2], ['sitaTinka', 0], ['sitaSad', 2],
    ['groveWide', 1], ['hanTree', 0], ['giveItem', 0], ['itemClose', 0], ['giveItem', 1], ['itemClose', 1], ['hanThink', 0], ['hanThink', 1],
    ['trees', 0], ['guardsFight', 0, null, F], ['guardsFight', 1, null, F], ['guardsFight', 1, null, F], ['hanThink', 2, null, F], ['meghnad', 0, null, F], ['meghnad', 1, null, F],
    ['bind', 0, null, F], ['bind', 1, null, F], ['bind', 2, null, F], ['courtWalk', 0, 'रावण की सभा'], ['ravanaThrone', 1], ['ravanaThrone', 3], ['hanCalm', 0], ['hanCalm', 1], ['hanCalm', 2],
    ['ravanaAngry', 0], ['ravanaAngry', 1], ['vibhishana', 0], ['vibhishana', 1], ['ravanaThrone', 2], ['ravanaAngry', 2], ['tail', 0], ['tail', 1], ['face', 0],
    ['shrink', 0], ['shrink', 1], ['giant', 0], ['giant', 1], ['leaps', 0], ['leaps', 1], ['cityBurn', 0], ['cityBurn', 1], ['sitaSafe', 0],
    ['seaRock', 0], ['seaRock', 1], ['seaRock', 2], ['sitaSafe', 0], ['flyHome', 0], ['ramaReturn', 0], ['ramaReturn', 1],
    ['cityBurn', 2], ['ravanaThrone', 4], ['cityBurn', 3], ['ramaReturn', 2], ['jaiShriRam', 0], ['endCard', 0],
  ];
  if (plan.length !== T.lines.length) throw new Error(`plan has ${plan.length} shots for ${T.lines.length} lines`);
  const sound = { cityBurn: 'sizzle', trees: 'thud', guardsFight: 'thud', giveItem: 'sparkle', itemClose: 'sparkle', bind: 'sparkle', meghnad: 'zip', leaps: 'thud', seaRock: 'sizzle', face: 'slam', shrink: 'slide', tail: 'zip', ravanaAngry: 'thud' };
  plan.forEach(([kind, v, label, fall], i) => {
    const at = cut(i), fn = KIND[kind];
    S.push({ id: `L${String(i).padStart(2, '0')}-${kind}`, at, note: `${kind} v${v}`, draw(lt, d, t, blit) { reset(); fn({ lt, d, t, v, blit, fall }); if (label) topPill(label, lt); } });
    if (i > 0 && plan[i - 1][0] !== kind) cue(at, 'whoosh', { gain: 0.45 });
    if (sound[kind]) cue(at + 0.3, sound[kind], sound[kind] === 'sizzle' ? { dur: 1.2, gain: 0.6 } : { gain: 0.55 });
  });
  hops.forEach((b) => cue(b.burnAt, 'thud', { gain: 0.5 }));
  return { shots: S, cues: CUES };
}
