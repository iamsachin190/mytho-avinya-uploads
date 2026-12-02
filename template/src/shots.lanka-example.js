// THE ONE MISTAKE THAT BURNED LANKA : the shot list (Deep Dive 3D look, mythological sets from core/lanka.js).
// cut(i) = just before line i, Wd('word', i) = when that word is said. Every shot moves the camera.
import * as THREE from 'three';
import { W, H, clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import { L, Wd } from './core/timing.js';
import { pill } from './core/look2d.js';
import * as K from './core/lanka.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, k) => a.clone().lerp(b, k);
const hash = (i) => { const x = Math.sin(i * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };

export function buildShots(E) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 1500);
  const aim = (from, look, fov = 30) => { if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.position.copy(from); cam.lookAt(look); return cam.position.distanceTo(look); };
  const CITY_LOOK = { aperture: 0, bloom: 0.32, bloomThreshold: 0.75, exposure: 0.95, vignette: 0.45, warm: 0.02 };
  const GROVE_LOOK = { aperture: 0.0035, maxblur: 0.01, bloom: 0.3, bloomThreshold: 0.8, vignette: 0.45, exposure: 1.05 };
  const COURT_LOOK = { aperture: 0.003, maxblur: 0.01, bloom: 0.3, bloomThreshold: 0.82, vignette: 0.5, warm: 0.03, exposure: 0.8 };
  const place = (scene, obj) => { if (obj.parent !== scene) scene.add(obj); };

  // ── the world ──────────────────────────────────────────────────────────
  const C = K.lankaCity(E), G = K.grove(E), CT = K.court(E);
  const han = K.makeHanuman(), rav = K.makeRavana(), sita = K.makeSita(), guards = [K.makeGuard(1), K.makeGuard(2)];
  const flyer = new THREE.Group();                                                   // container for flight (heading + scale)
  const ring = new THREE.Group(); { const r = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 12, 32), K.GOLD('#FFD36A', 0.2)); ring.add(r); const gem = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 8), new THREE.MeshBasicMaterial({ color: '#FFF4C0' })); gem.position.y = 0.03; ring.add(gem); const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.softTex(), color: '#FFD36A', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.setScalar(0.3); ring.add(glow); ring.glow = glow; }
  const ropeG = new K.LightRope(G.scene), ropeC = new K.LightRope(CT.scene);          // the Brahmastra binding (grove, court)
  const steam = new K.Steam(C.scene);
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2, 1), new THREE.MeshStandardMaterial({ color: '#3A3A40', roughness: 0.9 })); rock.scale.set(1.4, 0.55, 1.2); rock.position.set(22, -0.2, 104); rock.castShadow = rock.receiveShadow = true; C.scene.add(rock);
  sita.group.position.set(-0.25, 0, -0.5); G.scene.add(sita.group);
  rav.group.position.set(0, 0.75, CT.throneZ + 0.08); CT.scene.add(rav.group);
  guards[0].group.position.set(-1.6, 0, -9.6); guards[1].group.position.set(1.6, 0, -9.6); guards.forEach((g) => CT.scene.add(g.group));

  const reset = () => { ropeG.set(0); ropeC.set(0); ropeC.g.scale.set(1, 1, 1); ropeC.g.position.y = 0; steam.set(0, 0); ring.visible = false; sita.group.visible = true; han.tailState(0, 0, 0); };
  // poses
  const HAN0 = () => { if (han.group.parent === flyer) flyer.remove(han.group); han.group.scale.setScalar(1); han.group.position.set(0, 0, 0); han.group.rotation.set(0, 0, 0); han.hips.position.y = 0.93; han.tail.rotation.set(0, 0, 0); };
  const bound = (t, ex = {}) => han.pose({ head: [-4, Math.sin(t * 0.6) * 2, 0], shL: [0, 0, 3], elL: 8, shR: [0, 0, 3], elR: 8, lid: 0.15, ...ex });
  const flyPose = (t) => { han.pose({ head: [-62, 0, 0], shR: [172, 0, 6], elR: 4, shL: [12, 0, 14], elL: 18, hipL: [-6, 0, 3], knL: 12 + 6 * Math.sin(t * 3), hipR: [14, 0, 3], knR: 55, lid: 0.0 }); han.tail.rotation.set(3.75 + 0.12 * Math.sin(t * 2.4), 0, 0.1 * Math.sin(t * 1.7)); };
  const setFlight = (pos, heading, pitch = 1.38, scale = 1) => { HAN0(); flyer.add(han.group); place(C.scene, flyer); flyer.position.copy(pos); flyer.rotation.set(0, heading, 0); flyer.scale.setScalar(scale); han.group.rotation.x = pitch; han.group.position.set(0, -0.15, -0.9); };
  const noFlyer = () => { if (flyer.parent) flyer.parent.remove(flyer); };
  const ravPose = (t, ex = {}) => { rav.hips.position.y = 0.62; rav.pose({ hipL: [88, 0, 6], knL: 88, hipR: [88, 0, 6], knR: 88, shL: [28, 0, 18], elL: 55, shR: [28, 0, 18], elR: 55, head: [4, Math.sin(t * 0.5) * 4, 0], lid: 0.2, ...ex }); rav.heads.forEach((h, i) => (h.rotation.z = 0.03 * Math.sin(t * 0.8 + i))); };
  const sitaPose = (t, ex = {}) => { sita.hips.position.y = 0.58; sita.pose({ hipL: [86, 0, 4], knL: 86, hipR: [86, 0, 4], knR: 86, shL: [22, 0, 8], elL: 70, shR: [30, 0, 8], elR: 85, head: [6, 0, 0], lid: 0.2, ...ex }); };
  const FELL = [0, 1, 1, 1, 1, 0, 1, 1];                                              // grove trees he tore down (Sita's tree, #0, stands)
  const topPill = (txt, lt) => pill(txt, 540, 250, eob(seg(lt, 0.15, 0.45)) * (1 - seg(lt, 2.4, 2.7)), '#FFD43B', 'rgba(12,10,20,0.75)', 50);

  // the rooftop chain he leaps along, and when every building catches
  const chain = C.B.filter((b) => b.z > 12 && b.z < 36 && Math.abs(b.x) < 32 && b !== C.palace).sort((a, b) => a.x - b.x);
  const hops = []; for (const b of chain) if (!hops.length || b.x - hops[hops.length - 1].x > 9) hops.push(b);
  hops.splice(5);
  const tLeap = Wd('leapt', 8) - 0.08, hopD = (L(9) - 0.08 - tLeap) / hops.length;
  hops.forEach((b, i) => (b.burnAt = tLeap + (i + 1) * hopD - 0.05));
  const tSpread = cut(9), cx = hops.reduce((a, b) => a + b.x, 0) / hops.length, cz = hops.reduce((a, b) => a + b.z, 0) / hops.length;
  for (const b of C.B) if (!hops.includes(b)) b.burnAt = tSpread + 0.1 + Math.hypot(b.x - cx, b.z - cz) * 0.028 + 0.3 * hash(b.i);
  C.palace.burnAt = Wd('sea', 9) - 0.7;
  const fore = C.B.filter((b) => b.z > 20 && Math.abs(b.x) < 14 && b !== C.palace)[0];   // the one glowing roof in the opening shot

  // 1 · HOOK: golden Lanka at night, one roof already glowing
  { const st = cut(0);
    add({ id: 'S01', at: st, note: 'night crane over golden Lanka; one roof glows', draw(lt, d, t, blit) { reset();
      noFlyer(); C.update(t, { burn: (b) => (b === fore ? 0.22 + 0.06 * Math.sin(t * 5) : 0), glow: 0.05 });
      const k = eio(lt / d); aim(lerpV(V3(30, 34, 175), V3(14, 20, 92), k), lerpV(V3(0, 12, -10), V3(0, 9, -6), k), 42);
      E.render(C.scene, cam, { ...CITY_LOOK, t }); blit();
      topPill('LANKA · THE GOLDEN CITY', lt);
    } });
    cue(st + 0.05, 'slide', { dur: 2.5, gain: 0.5 }); cue(Wd('golden', 0), 'sparkle', { gain: 0.6 }); }

  // 2 · Hanuman leaps across the ocean toward Lanka
  { const st = cut(1);
    add({ id: 'S02', at: st, note: 'Hanuman flies over moonlit ocean, Lanka ahead', draw(lt, d, t, blit) { reset();
      C.update(t, { burn: () => 0, glow: 0.03 });
      const P = V3(6, 7 + Math.sin(lt * 2) * 0.25, 250 - lt * 14); setFlight(P, Math.PI, 1.38); flyPose(t); han.tailState(0, 0, t);
      const a = lerp(0.9, 2.55, eio(lt / d)), r = 3.4;
      aim(V3(P.x + Math.sin(a) * r, P.y + 0.6 + 0.6 * eio(lt / d), P.z - Math.cos(a) * r), V3(P.x, P.y + 0.1, P.z - 0.3), 38);
      E.render(C.scene, cam, { ...CITY_LOOK, t }); blit();
    } });
    cue(st, 'whoosh'); cue(st + 0.2, 'slide', { dur: cut(2) - st - 0.2, gain: 0.6 }); }

  // 3 · He finds Sita in the Ashoka grove and gives her Rama's ring
  { const st = cut(2), rg = Wd('ring', 2) - st;
    add({ id: 'S03', at: st, note: 'grove: Sita on stone bench, Hanuman kneels, ring glows', draw(lt, d, t, blit) { reset();
      noFlyer(); G.update(t, {}); HAN0(); place(G.scene, han.group); sita.group.visible = true; han.tailState(0, 0, t);
      han.group.position.set(0.35, 0, 0.75); han.group.rotation.y = Math.PI + 0.25; han.hips.position.y = 0.62;
      const ext = eo(seg(lt, rg - 0.9, rg - 0.1));
      han.pose({ hipL: [85, 0, 4], knL: 90, hipR: [-12, 0, 4], knR: 100, spine: [8, 0, 0], head: [4, 0, 0], shR: [20 + 45 * ext, 0, 10], elR: 40 - 20 * ext, shL: [5, 0, 12], elL: 20, lid: 0.15 });
      sitaPose(t, { head: [8 - 8 * ext, 10 * ext, 0], lid: 0.25 - 0.3 * ext });
      place(G.scene, ring); const hand = han.arm.R.el.localToWorld(V3(0, -0.38, 0.06)); ring.position.copy(hand).add(V3(0, 0.03, 0)); ring.rotation.set(1.2, t, 0);
      const gl = eob(seg(lt, rg, rg + 0.35)); ring.glow.scale.setScalar(0.12 + 0.55 * gl); ring.glow.material.opacity = 0.3 + 0.7 * gl; ring.visible = ext > 0.05;
      const k = eio(lt / d), f = aim(lerpV(V3(4.6, 1.5, 0.3), V3(3.8, 1.35, 0.25), k), lerpV(V3(0.05, 0.75, 0.1), V3(0.1, 0.8, 0.15), k), 34);
      E.render(G.scene, cam, { ...GROVE_LOOK, focus: f, t, bloom: 0.3 + 0.4 * gl, bloomThreshold: 0.7 }); blit();
      topPill('THE ASHOKA GROVE', lt);
    } });
    cue(st, 'whoosh'); cue(Wd('ring', 2), 'sparkle'); }

  // 4 · On his way out he tears the garden apart (trees topple, leaves fly; no one hurt)
  { const st = cut(3), tr = Wd('tore', 3) - st;
    const falls = [[1, 0], [2, 0.35], [3, 0.7], [4, 1.1], [6, 0.5], [7, 0.9]];
    add({ id: 'S04', at: st, note: 'Hanuman swings his mace, Ashoka trees topple', draw(lt, d, t, blit) { reset();
      HAN0(); place(G.scene, han.group); sita.group.visible = false; ring.visible = false; han.tailState(0, 0, t);
      const fall = []; falls.forEach(([i, o]) => (fall[i] = eio(seg(lt, tr + o - 0.2, tr + o + 0.7))));
      G.update(t, { fall, leaves: seg(lt, tr - 0.3, tr + 0.5), leafT: Math.max(0, lt - tr + 0.3) * 0.7 });
      han.group.position.set(0.1, 0, 2.2); han.group.rotation.y = 0.2;
      const up = Math.sin(((lt * 2.2) % 1) * Math.PI);
      han.pose({ shL: [40 + 120 * up, -20, 20], elL: 30, shR: [20, 0, 25], elR: 50, spine: [6 - 8 * up, 15 * Math.sin(lt * 4.4), 0], hipL: [20, 0, 8], knL: 20, hipR: [-10, 0, 8], knR: 10, head: [-4, 0, 0], lid: -0.05 });
      han.hips.position.y = 0.88;
      const k = eio(lt / d); aim(lerpV(V3(0.6, 1.0, 9.0), V3(1.3, 1.6, 6.8), k), lerpV(V3(0, 1.4, 0), V3(0.2, 1.5, 0.8), k), 40);
      E.render(G.scene, cam, { ...GROVE_LOOK, aperture: 0.0015, focus: cam.position.distanceTo(han.group.position), t }); blit();
    } });
    cue(st, 'whoosh'); falls.forEach(([, o]) => cue(st + tr + o + 0.6, 'thud', { gain: 0.6 })); }

  // 5a · Ravana's son binds him with the Brahmastra (golden light rope coils around him)
  const dragged = Wd('dragged', 4) - 0.1;
  { const st = cut(4), cp = Wd('captured', 4) - st;
    add({ id: 'S05', at: st, note: 'golden light-rope coils around Hanuman in the ruined grove', draw(lt, d, t, blit) { reset();
      HAN0(); place(G.scene, han.group); sita.group.visible = false; ring.visible = false; han.tailState(0, 0, t);
      G.update(t, { fall: FELL });
      han.group.position.set(0, 0, 2.2); const k = eo(seg(lt, cp - 0.4, cp + 0.7));
      bound(t, { shL: [lerp(30, 0, k), 0, lerp(25, 3, k)], elL: lerp(40, 8, k), shR: [lerp(20, 0, k), 0, lerp(25, 3, k)], elR: lerp(30, 8, k), head: [-4, 10 * Math.sin(lt * 1.5) * (1 - k), 0], lid: lerp(-0.2, 0.15, k) });
      ropeG.g.position.set(0, 0, 2.2); ropeG.set(k);
      const kk = eio(lt / d), f = aim(lerpV(V3(-1.8, 1.3, 6.4), V3(-0.8, 1.35, 4.6), kk), V3(0, 1.25, 2.2), 34);
      E.render(G.scene, cam, { ...GROVE_LOOK, focus: f, bloom: 0.45, bloomThreshold: 0.7, t }); blit();
    } });
    cue(st + cp - 0.3, 'zip', { gain: 0.6 }); cue(st + cp, 'sparkle'); }
  // 5b · … and dragged to Ravana's court
  add({ id: 'S05b', at: dragged, note: 'court: bound Hanuman walked up the carpet between guards', draw(lt, d, t, blit) { reset();
    ropeG.set(0); HAN0(); place(CT.scene, han.group); han.tailState(0, 0, t); CT.update(t); ravPose(t);
    const z = 2.5 - lt * 1.1, ph = lt * 6.5, s = Math.sin(ph) * 0.8; han.group.position.set(0, 0, z); han.group.rotation.y = Math.PI;
    bound(t, { hipL: [s * 24, 0, 2], hipR: [-s * 24, 0, 2], knL: Math.max(0, -Math.sin(ph + 0.6)) * 32 + 4, knR: Math.max(0, Math.sin(ph + 0.6)) * 32 + 4 }); han.hips.position.y = 0.93 - Math.abs(Math.cos(ph)) * 0.01;
    ropeC.g.position.set(0, 0, z); ropeC.g.scale.set(1, 1, 1); ropeC.set(1);
    guards.forEach((g, i) => { g.group.position.set(i ? 0.95 : -0.95, 0, z + 0.4); g.group.rotation.y = Math.PI; g.walk(ph + i * 0.4, 0.8); });
    aim(V3(0.15, 1.75, z + 3.6), V3(0, 1.5, z - 6), 38);
    E.render(CT.scene, cam, { ...COURT_LOOK, focus: 4.2, t }); blit();
    topPill("RAVANA'S COURT", lt);
  } });
  cue(dragged, 'whoosh');

  // 6a · Ravana wants him dead: push in on the ten-headed king
  const msg = Wd('messenger', 5) - 0.12;
  const courtStand = () => { guards[0].group.position.set(-1.7, 0, -9.4); guards[1].group.position.set(1.7, 0, -9.4); guards.forEach((g, i) => { g.group.rotation.y = i ? -0.3 : 0.3; g.pose({ shR: [20, 0, 10], elR: 70 }); g.hips.position.y = 0.93; }); han.group.position.set(0, 0, -6); han.group.rotation.y = Math.PI; ropeC.g.position.set(0, 0, -6); ropeC.g.scale.set(1, 1, 1); };
  { const st = cut(5);
    add({ id: 'S06', at: st, note: 'push-in on ten-headed Ravana on his throne', draw(lt, d, t, blit) { reset();
      HAN0(); place(CT.scene, han.group); ropeC.set(1); han.tailState(0, 0, t); CT.update(t); courtStand(); bound(t);
      const k = eio(lt / d); ravPose(t, { head: [6 - 4 * k, 0, 0], lid: 0.2 + 0.15 * k, spine: [4 * k, 0, 0] });
      const f = aim(lerpV(V3(0.3, 1.9, -6.2), V3(0.1, 2.15, -8.9), k), lerpV(V3(0, 1.95, -12.4), V3(0, 2.05, -12.5), k), 36);
      E.render(CT.scene, cam, { ...COURT_LOOK, focus: f, t }); blit();
    } });
    cue(st, 'whoosh'); cue(Wd('dead', 5), 'thud', { gain: 0.8 }); }
  // 6b · … but you can't kill a messenger: Hanuman stands calm, unafraid
  add({ id: 'S06b', at: msg, note: 'low angle: bound Hanuman stands calm before the throne', draw(lt, d, t, blit) { reset();
    HAN0(); place(CT.scene, han.group); CT.update(t); ravPose(t); han.tailState(0, 0, t); courtStand(); ropeC.set(1); bound(t, { head: [-6, 0, 0], lid: 0.1 });
    const k = eio(lt / d), f = aim(lerpV(V3(-0.9, 1.0, -9.2), V3(-0.5, 1.1, -8.4), k), V3(0, 1.55, -6), 34);
    E.render(CT.scene, cam, { ...COURT_LOOK, focus: f, t }); blit();
  } });
  cue(msg, 'whoosh', { gain: 0.6 });

  // 7 · his tail is wrapped in oiled cloth and set on fire
  { const st = cut(6), wr = Wd('wrapped', 6) - st, fi = Wd('fire', 6) - st;
    add({ id: 'S07', at: st, note: 'close on the tail: cloth wraps on, flame catches at the tip', draw(lt, d, t, blit) { reset();
      HAN0(); place(CT.scene, han.group); CT.update(t); ravPose(t); courtStand(); ropeC.set(1); bound(t);
      han.tailState(eio(seg(lt, wr - 0.1, fi - 0.35)), eo(seg(lt, fi - 0.05, fi + 0.5)) * 0.8, t); han.tail.rotation.z = 0.05 * Math.sin(t * 1.3);
      const tip = han.tipWorld(), mid = han.tail.localToWorld(han.tailCurve.getPointAt(0.55).clone());
      const k = eio(lt / d), f = aim(lerpV(V3(4.3, 1.3, -4.6), V3(3.5, 1.45, -4.9), k), lerpV(mid, tip, eio(seg(lt, fi - 0.9, fi))).add(V3(0, -0.15, -0.3)), 34);
      E.render(CT.scene, cam, { ...COURT_LOOK, focus: f, aperture: 0.004, t }); blit();
    } });
    cue(st + wr, 'zip', { gain: 0.5 }); cue(st + fi, 'sizzle', { dur: 1.0 }); }

  // 8 · "Big mistake." Hanuman's eyes open, the flame flares behind him
  { const st = cut(7);
    add({ id: 'S08', at: st, note: 'face close-up: eyes open, tail flame flares behind the head', draw(lt, d, t, blit) { reset();
      HAN0(); place(CT.scene, han.group); CT.update(t); ravPose(t); courtStand(); ropeC.set(1);
      const k = eo(seg(lt, 0.05, 0.4));
      bound(t, { head: [lerp(6, -4, k), 0, 0], lid: lerp(0.55, -0.15, k), look: [0, -2] });
      han.tailState(1, 0.8 + 1.4 * eob(seg(lt, 0.1, 0.5)), t); han.tail.rotation.z = 0.25;
      const face = V3(0, 1.68, -6.06), kk = eio(lt / d);
      const f = aim(lerpV(V3(0.25, 1.62, -7.75), V3(0.12, 1.66, -7.4), kk), face.clone().add(V3(0, -0.12, 0)), 34);
      E.render(CT.scene, cam, { ...COURT_LOOK, focus: f, aperture: 0.005, bloom: 0.3 + 0.3 * k, t }); blit();
    } });
    cue(st + 0.02, 'slam'); }

  // 9a · he shrinks, the rope falls away
  { const st = cut(8), sr = Wd('shrank', 8) - st, fr = Wd('free', 8) - st;
    add({ id: 'S09', at: st, note: 'Hanuman shrinks, the light-rope drops to the floor', draw(lt, d, t, blit) { reset();
      noFlyer(); HAN0(); place(CT.scene, han.group); CT.update(t); ravPose(t, { spine: [-6, 0, 0], lid: -0.2 }); courtStand();
      han.group.scale.setScalar(lerp(1, 0.42, eio(seg(lt, sr - 0.1, sr + 0.45)))); bound(t, { lid: -0.1 }); han.tailState(1, 1, t);
      const drop = eio(seg(lt, fr - 0.35, fr + 0.3)); ropeC.g.position.set(0, -0.5 * drop, -6); ropeC.g.scale.set(1 + 0.3 * drop, 1 - 0.6 * drop, 1 + 0.3 * drop); ropeC.set(1, 1 - 0.85 * seg(lt, fr, d));
      const k = eio(lt / d), f = aim(lerpV(V3(1.6, 1.5, -3.3), V3(1.1, 0.9, -3.9), k), V3(0, lerp(1.3, 0.7, k), -6), 36);
      E.render(CT.scene, cam, { ...COURT_LOOK, focus: f, t }); blit();
    } });
    cue(st + sr, 'slide', { dur: 0.6, gain: 0.5 }); cue(st + fr, 'whoosh'); }
  // 9b · … and leaps from roof to roof, each one catching fire
  add({ id: 'S09b', at: tLeap, note: 'Hanuman (giant-size) leaps across golden rooftops, each catches fire', draw(lt, d, t, blit) { reset();
    ropeC.set(0); C.update(t);
    const i = Math.min(hops.length - 1, Math.floor(lt / hopD)), u = clamp(lt / hopD - i);
    const A = i === 0 ? V3(hops[0].x - 9, hops[0].top - 2, hops[0].z + 6) : V3(hops[i - 1].x, hops[i - 1].top, hops[i - 1].z), Bp = V3(hops[i].x, hops[i].top, hops[i].z);
    const P = lerpV(A, Bp, u); P.y += Math.sin(u * Math.PI) * 6;
    setFlight(P, Math.atan2(Bp.x - A.x, Bp.z - A.z), lerp(0.6, 1.2, Math.sin(u * Math.PI)), 4.2); flyPose(t); han.tailState(1, 1.2, t);
    const k = eio(lt / d), mx = lerp(hops[0].x - 6, hops[hops.length - 1].x, k);
    aim(V3(mx - 6, 22, cz + 30), V3(P.x * 0.6 + mx * 0.4, P.y * 0.5 + 6, cz), 42);
    E.render(C.scene, cam, { ...CITY_LOOK, t }); blit();
  } });
  hops.forEach((b) => { cue(b.burnAt, 'thud', { gain: 0.55 }); cue(b.burnAt + 0.05, 'sizzle', { dur: 0.6, gain: 0.7 }); });

  // 10 · the city of gold becomes a sea of flames (aerial pull-back)
  { const st = cut(9);
    add({ id: 'S10', at: st, note: 'aerial pull-back over burning Lanka, embers rising', draw(lt, d, t, blit) { reset();
      noFlyer(); C.update(t);
      const k = eio(lt / d); aim(lerpV(V3(26, 40, 96), V3(45, 78, 175), k), lerpV(V3(0, 6, -4), V3(0, 8, -15), k), 44);
      E.render(C.scene, cam, { ...CITY_LOOK, bloom: 0.4, t }); blit();
    } });
    cue(st, 'whoosh'); cue(st + 0.1, 'sizzle', { dur: cut(10) - st, gain: 0.9 }); }

  // 11 · he cools his tail in the ocean, then flies home to Rama
  const flew = Wd('flew', 10) - 0.1;
  { const st = cut(10), oc = Wd('ocean', 10) - st;
    add({ id: 'S11', at: st, note: 'on a sea rock: tail dips into the waves, steam; Lanka burns behind', draw(lt, d, t, blit) { reset();
      noFlyer(); C.update(t); HAN0(); place(C.scene, han.group);
      han.group.position.set(22, 0.85, 104); han.group.rotation.y = 0.3; han.hips.position.y = 0.6;
      han.pose({ hipL: [80, 0, 8], knL: 95, hipR: [-15, 0, 8], knR: 105, spine: [10, 0, 0], head: [8, -25, 0], shL: [10, 0, 14], elL: 30, shR: [35, 0, 10], elR: 60, lid: 0.25 });
      const dip = eio(seg(lt, oc - 0.8, oc)); han.tail.rotation.set(lerp(0, 1.9, dip), 0, 0.4 * dip);
      han.tailState(1, 1 - dip, t);
      const tip = han.tipWorld(); steam.g.position.set(tip.x, -0.3, tip.z); steam.set(seg(lt, oc - 0.1, oc + 0.3), t);
      const k = eio(lt / d), f = aim(lerpV(V3(25.5, 1.4, 109.5), V3(24.3, 1.2, 108.0), k), lerpV(V3(22, 1.6, 103.5), V3(21.5, 1.5, 103.5), k), 38);
      E.render(C.scene, cam, { ...CITY_LOOK, aperture: 0.0015, focus: f, maxblur: 0.008, t }); blit();
    } });
    cue(st + oc, 'sizzle', { dur: 1.1 }); cue(st + oc + 0.1, 'bubbles', { dur: 0.9, gain: 0.6 }); }
  add({ id: 'S11b', at: flew, note: 'Hanuman rises off the rock and flies away over the sea', draw(lt, d, t, blit) { reset();
    C.update(t); steam.set(1 - seg(lt, 0, 0.6), t + 3);
    const k = eio(seg(lt, 0, d)), P = V3(lerp(22, 46, k), lerp(1.4, 18, k), lerp(104, 128, k));
    setFlight(P, Math.atan2(46 - 22, 128 - 104), lerp(0.5, 1.35, eo(seg(lt, 0, 0.6))), 1.4); flyPose(t); han.tailState(1, 0, t);
    aim(P.clone().add(V3(-5, 1.2 - 0.8 * k, 9 + 4 * k)), P.clone().add(V3(0, 0.2, -1)), 40);
    E.render(C.scene, cam, { ...CITY_LOOK, t }); blit();
  } });
  cue(flew, 'whoosh'); cue(flew + 0.3, 'slide', { dur: 1.0, gain: 0.5 });

  // 12 · Sita is safe: her tree untouched, embers drifting, the sky glowing orange
  { const st = cut(11), un = Wd('untouched', 11) - st;
    add({ id: 'S12', at: st, note: 'grove: Sita safe under her green tree, embers drift, orange sky', draw(lt, d, t, blit) { reset();
      noFlyer(); HAN0(); if (han.group.parent) han.group.parent.remove(han.group); ring.visible = false; ropeG.set(0); sita.group.visible = true;
      G.update(t, { fall: FELL, ember: 0.9 });
      sitaPose(t, { head: [-4, 6 * Math.sin(t * 0.4), 0], lid: 0.1, shR: [40, 0, -8], elR: 110 });
      const k = eio(lt / d), f = aim(lerpV(V3(0.5, 1.3, 1.9), V3(1.6, 2.0, 5.2), k), lerpV(V3(-0.25, 0.98, -0.5), V3(-0.25, 1.6, -1.0), k), 34);
      E.render(G.scene, cam, { ...GROVE_LOOK, focus: f, t }); blit();
    } });
    cue(st, 'whoosh', { gain: 0.5 }); cue(st + un, 'sparkle', { gain: 0.5 }); }

  return { shots: S, cues: CUES };
}
