// Bekisting & cor kolom praktis 15x15, 4 Ø10. Waktu dari events.json (sama dengan sfx.py).
import { THREE, setup, seg, eio, back, cl, lerp } from '../common.js';
const C = await setup({
  title: 'Bekisting & Cor Kolom', sub: 'Kolom praktis 15 × 15 cm · 4 Ø10', shadow: 2,
  steps: [[0, ''], [1.0, '<b>1</b> · Pasang beton decking'], [3.0, '<b>2</b> · Pasang bekisting'], [9.1, '<b>3</b> · Cek tegak'],
    [11.6, '<b>4</b> · Cor & padatkan'], [19.8, '<b>5</b> · Bongkar bekisting'], [23.6, '<b>6</b> · Siram beton'], [25.8, '']],
  cams: [[0, [0, 1.0, 0], 3.4, 0.6, 0.25, 0], [0.9, [0, 0.85, 0], 1.7, 0.7, 0.3, 0.03], [2.9, [0, 1.0, 0], 3.4, 0.7, 0.25, 0.02],
    [9.0, [0, 1.2, 0], 2.8, 0.35, 0.15, 0], [11.5, [0, 1.1, 0], 3.0, 0.25, 0.3, 0.01], [19.6, [0, 1.0, 0], 3.4, 0.6, 0.25, 0.03],
    [25.6, [0, 1.0, 0], 3.8, 0.8, 0.2, 0.3]],
});
const { E, scene, mats, M, L, show, box, tube, rrect, hemi, sun } = C;
box(1.2, 0.15, 0.15, mats.concrete, 0, 0.075, 0); // sloof
const Y0 = 0.15, HC = 1.5, B = 0.038;
// rangka kolom (sudah jadi)
for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 1.95, 8), mats.steel); m.position.set(sx * B, 1.025, sz * B); m.castShadow = true; scene.add(m); }
for (let y = 0.2; y <= 1.86; y += 0.15) { const p = rrect(0.092, 0.092, 0.012, 6, 0.03); scene.add(tube(p.map(([u, v], j) => new THREE.Vector3(u, y + (j >= p.length - 2 ? 0.008 : 0), v)), 0.004, 120)); }
// beton decking
const dk = []; for (const h of [0.55, 1.25]) for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const m = box(dx ? 0.025 : 0.03, 0.03, dz ? 0.025 : 0.03, M(0x8d8d88), dx * 0.0625, h, dz * 0.0625); dk.push(m); }
// bekisting multipleks
const plyM = M(0xb8834a, { roughness: .8 }), frontM = M(0xb8834a, { roughness: .8, transparent: true, opacity: 1 });
const PD = [[0, -1], [-1, 0], [1, 0], [0, 1]]; // urutan pasang: belakang, kiri, kanan, depan
const panels = PD.map(([dx, dz], i) => { const m = box(dx ? 0.018 : 0.186, HC, dx ? 0.15 : 0.018, i === 3 ? frontM : plyM, dx * 0.084, Y0 + HC / 2, dz * 0.084); return { m, dx, dz }; });
// kayu pengaku (3 level)
const woodM = M(0x8a5a2b); const yokes = [0.4, 0.9, 1.4].map(h => { const g = new THREE.Group(); const y = Y0 + h;
  for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.05, 0.04), woodM); a.position.set(0, 0, s * 0.113); const b = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.30), woodM); b.position.set(s * 0.113, 0, 0); a.castShadow = b.castShadow = true; g.add(a, b); }
  g.position.y = y; g.userData.y = y; scene.add(g); return g; });
// unting-unting
const plumb = new THREE.Group(); plumb.position.set(0, Y0 + HC + 0.03, 0.15); scene.add(plumb);
const str = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 1, 4), M(0xd23b2b)); plumb.add(str);
const bob = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 12).rotateX(Math.PI), M(0xc9a227, { metalness: .7, roughness: .3 })); plumb.add(bob);
// beton cor
const conc = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1, 0.15), M(0x7f7f7a, { roughness: .9 })); conc.castShadow = conc.receiveShadow = true; scene.add(conc);
// ember + aliran
const bucket = new THREE.Group(); { const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.2, 20, 1, true), M(0x2b2b2b, { side: THREE.DoubleSide })); bucket.add(wall);
  const bot = new THREE.Mesh(new THREE.CircleGeometry(0.085, 20).rotateX(Math.PI / 2), M(0x2b2b2b, { side: THREE.DoubleSide })); bot.position.y = -0.1; bucket.add(bot);
  const fill = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20).rotateX(-Math.PI / 2), M(0x7f7f7a)); fill.position.y = 0.06; bucket.add(fill); bucket.traverse(o => o.castShadow = true); }
const bucketPivot = new THREE.Group(); bucketPivot.position.set(0, Y0 + HC + 0.3, 0.2); bucketPivot.add(bucket); bucket.position.set(0, 0.1, 0); scene.add(bucketPivot);
const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.012, 1, 10), M(0x7f7f7a)); scene.add(stream);
const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 1.0, 8), mats.steel); rod.castShadow = true; scene.add(rod);
const drops = []; for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), new THREE.MeshBasicMaterial({ color: 0x6fb7ff })); m.userData.r = [Math.random(), Math.random(), Math.random()]; scene.add(m); drops.push(m); }

L('Beton decking (selimut)', 1.2, 3.0, 0.0, 0.9, 0.07, 'gold');
L('Bekisting multipleks', 3.3, 6.3, 0, 1.3, 0.09, 'gold');
L('Kayu pengaku', 6.8, 8.9, 0.15, 1.05, 0.12);
L('Cek tegak · unting-unting', 9.3, 11.3, 0.14, 1.0, 0.14, 'gold');
L('Cor beton 1 : 2 : 3', 11.9, 14.0, 0, 1.8, 0, 'gold');
L('Tusuk & ketuk biar padat', 14.2, 18.0, 0.1, 1.2, 0.1, 'red');
L('Tunggu beton mengeras', 19.9, 21.4, 0, 1.2, 0);
L('Bongkar bekisting', 21.6, 23.5, 0, 1.2, 0, 'gold');
L('Siram air (perawatan)', 23.8, 25.6, 0, 1.2, 0, 'gold');
L('Kolom praktis 15 × 15', 26.2, 30, 0, 2.05, 0, 'green');

const P = E.pours;
const cWet = new THREE.Color(0x7f7f7a), cDry = new THREE.Color(0xa9a9a4), cDamp = new THREE.Color(0x85857f);
C.run(t => {
  dk.forEach((m, i) => { const a = E.decking[0] + i * E.decking[1], k = back(seg(t, a, a + 0.25)); show(m, k); m.scale.setScalar(Math.max(k, 1e-3)); });
  // bekisting masuk / dibongkar
  panels.forEach((p, i) => { const a = E.panels[i], k = eio(seg(t, a, a + E.panel_dur)); const s = seg(t, E.strip_panels + i * 0.25, E.strip_panels + i * 0.25 + 0.5);
    const off = 0.9 * (1 - k) + 0.6 * s; p.m.visible = k > 0.002 && s < 1; p.m.position.set(p.dx * (0.084 + off), Y0 + HC / 2 - 0.4 * s * s, p.dz * (0.084 + off));
    p.m.rotation.set(p.dz * 0.9 * s * s, 0, -p.dx * 0.9 * s * s); });
  frontM.opacity = lerp(1, 0.28, seg(t, 11.0, 11.6)); frontM.depthWrite = frontM.opacity > 0.99;
  yokes.forEach((g, i) => { const a = E.yokes[i], k = seg(t, a, a + E.yoke_dur); const s = seg(t, E.strip_yokes + i * 0.15, E.strip_yokes + i * 0.15 + 0.35);
    g.visible = k > 0.002 && s < 1; g.position.y = g.userData.y + 0.4 * (1 - k * k) + 0.5 * s; g.position.x = 0.5 * s; });
  // unting-unting: turun lalu berayun makin kecil
  const [p0, p1] = E.plumb; plumb.visible = t > p0 && t < p1; const len = 1.3 * eio(seg(t, p0, p0 + 0.6)) + 0.01;
  str.scale.y = len; str.position.y = -len / 2; bob.position.y = -len - 0.025; const u = Math.max(0, t - p0 - 0.6); plumb.rotation.x = 0.1 * Math.exp(-3 * u) * Math.sin(10 * u);
  // cor beton bertahap
  let level = 0, pouring = null; P.forEach(([a, b], i) => { level += (HC / P.length) * seg(t, a + 0.25, b); if (t > a - 0.4 && t < b + 0.35) pouring = [a, b]; });
  show(conc, level); conc.scale.y = Math.max(level, 1e-3); conc.position.y = Y0 + level / 2;
  bucketPivot.visible = !!pouring; stream.visible = false;
  if (pouring) { const [a, b] = pouring; const tilt = eio(seg(t, a - 0.1, a + 0.25)) * (1 - eio(seg(t, b, b + 0.3))); bucketPivot.rotation.x = -1.6 * tilt;
    bucketPivot.position.y = Y0 + HC + 0.3 + 0.4 * (1 - eio(seg(t, a - 0.4, a - 0.1))) + 0.4 * seg(t, b + 0.15, b + 0.35);
    if (t > a + 0.2 && t < b) { const top = Y0 + HC + 0.2, bot = Y0 + level; stream.visible = true; stream.scale.y = top - bot; stream.position.set(0, (top + bot) / 2, 0.02); } }
  // tusuk-tusuk (pemadatan) + bekisting bergetar sedikit
  let pk = null; for (const [a, b] of E.pokes) if (t > a && t < b) pk = [a, b];
  rod.visible = !!pk; if (pk) { const ph = (t - pk[0]) * 5; rod.position.set(0.03, Y0 + level + 0.5 - 0.18 * (0.5 - 0.5 * Math.cos(2 * Math.PI * ph)), 0.03); }
  const shake = pk ? 0.002 * Math.sin(t * 90) : 0; panels.forEach(p => { if (seg(t, E.strip_panels, 99) === 0) p.m.position.x += shake; });
  // tunggu mengeras: cahaya meredup seperti malam lalu terang
  const [w0, w1] = E.wait; const night = Math.sin(Math.PI * seg(t, w0, w1)); hemi.intensity = 1.25 * (1 - 0.55 * night); scene.background.setHex(0xe9edf0).lerp(new THREE.Color(0x1f2a3a), 0.75 * night); sun.intensity = 2.3 * (1 - 0.75 * night);
  const dry = seg(t, w0, w1), damp = Math.min(seg(t, E.cure[0], E.cure[0] + 0.8), 1 - 0.6 * seg(t, E.cure[1] + 0.5, E.cure[1] + 3));
  conc.material.color.copy(cWet).lerp(cDry, dry).lerp(cDamp, damp);
  // siram air
  const [c0, c1] = E.cure; drops.forEach(m => { const [a, b, c] = m.userData.r; const f = (t * 1.8 + a) % 1; m.visible = t > c0 && t < c1;
    m.position.set(0.55 - 0.5 * f + (b - 0.5) * 0.06, 1.9 - 0.2 * f - 1.0 * f * f + c * 0.1, 0.45 - 0.38 * f + (c - 0.5) * 0.06); });
});
