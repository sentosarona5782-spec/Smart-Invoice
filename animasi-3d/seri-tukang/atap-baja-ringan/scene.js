// Pasang atap pelana: kuda-kuda baja ringan → aluminium foil → reng baja ringan → genteng morando → nok.
// Waktu dari events.json (sama dengan sfx.py).
import { THREE, setup, seg, eio, back, cl, lerp } from '../common.js';
const EV = await (await fetch('events.json')).json(), CM = EV.cam_moves, PI = Math.PI;
const C = await setup({
  title: 'Pasang Atap Baja Ringan', sub: 'Foil peredam panas · reng · genteng morando', shadow: 5,
  steps: [[0, ''], [CM[0], '<b>1</b> · Kuda-kuda baja ringan'], [CM[1], '<b>2</b> · Aluminium foil'], [CM[3], '<b>3</b> · Reng baja ringan'],
    [CM[5] + 0.6, '<b>4</b> · Genteng morando'], [CM[7], '<b>5</b> · Nok / bubungan'], [CM[8], '']],
  cams: [[0, [0, 2.2, 0], 14, 0.6, 0.25, 0], [CM[0], [0, 3.2, 0], 8.5, 0.7, 0.3, 0.01], [CM[1], [0, 3.4, 1.2], 6.0, 0.35, 0.55, 0.02],
    [CM[2], [0, 3.4, -1.2], 6.0, PI - 0.35, 0.55, 0.02], [CM[3], [0.5, 3.5, 1.2], 4.2, 0.5, 0.5, 0.02], [CM[4], [0.5, 3.5, -1.2], 4.2, PI - 0.5, 0.5, 0.02],
    [CM[5], [0.6, 3.4, 1.3], 3.4, 0.45, 0.45, 0.03], [CM[6], [0, 3.5, -1.2], 5.5, PI - 0.4, 0.5, 0.03], [CM[7], [0, 4.0, 0], 4.5, PI - 0.9, 0.45, -0.04],
    [CM[8], [0, 2.3, 0], 11.5, PI - 1.0, 0.3, -0.12]],
});
const { E, scene, mats, M, L, show, box } = C;
// rumah: dinding, ring balok, pintu, jendela, dinding sopi-sopi
const wallM = M(0xe8e2d6), Y0 = 2.95;
box(3.75, 2.8, 0.15, wallM, 0, 1.4, 1.925); box(3.75, 2.8, 0.15, wallM, 0, 1.4, -1.925);
box(0.15, 2.8, 4.0, wallM, 1.875, 1.4, 0); box(0.15, 2.8, 4.0, wallM, -1.875, 1.4, 0);
for (const z of [1.925, -1.925]) box(3.75, 0.15, 0.16, mats.concrete, 0, 2.875, z);
for (const x of [1.875, -1.875]) box(0.16, 0.15, 4.0, mats.concrete, x, 2.875, 0);
box(0.8, 2.0, 0.03, M(0x6b4423), 0.7, 1.0, 2.0); box(1.0, 0.9, 0.03, M(0x6f8fa8, { roughness: .3, metalness: .2 }), -0.8, 1.6, 2.0);
{ const sh = new THREE.Shape(); sh.moveTo(-1.95, 0); sh.lineTo(1.95, 0); sh.lineTo(0, 1.0); sh.lineTo(-1.95, 0);
  for (const x of [1.95, -1.8]) { const g = new THREE.ExtrudeGeometry(sh, { depth: 0.15, bevelEnabled: false }); g.rotateY(PI / 2); const m = new THREE.Mesh(g, wallM); m.position.set(x - 0.15, Y0, 0); m.castShadow = m.receiveShadow = true; scene.add(m); } }

// bidang atap: frame lokal x = sepanjang bubungan, y = naik lereng (dari tritisan), z = tegak lurus atap
const A = PI / 6, OV = 2.35, Lr = OV / Math.cos(A), EY = Y0 + 1.95 * Math.tan(A) - OV * Math.tan(A);
function frame(side, parent = scene) { const o = new THREE.Group(); o.rotation.y = side > 0 ? 0 : PI; const f = new THREE.Group(); f.position.set(0, EY, OV); f.rotation.x = -(PI / 2 - A); o.add(f); parent.add(o); return f; }
const steelL = M(0xd2d8dd, { metalness: .4, roughness: .42 });
// kuda-kuda
const TX = [-1.5, -0.5, 0.5, 1.5];
function strut(g, a, b, s = 0.03) { const v = new THREE.Vector3().subVectors(b, a); const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, v.length()), steelL);
  m.position.copy(a).addScaledVector(v, 0.5); m.lookAt(b); m.castShadow = true; g.add(m); }
const yTop = z => Y0 + 1.95 * Math.tan(A) - Math.abs(z) * Math.tan(A) - 0.09;
const trusses = TX.map(x => { const g = new THREE.Group(); scene.add(g);
  for (const s of [1, -1]) { const f = frame(s, g); const c = new THREE.Mesh(new THREE.BoxGeometry(0.04, Lr, 0.075), steelL); c.position.set(0, Lr / 2, -0.0375); c.castShadow = true; f.add(c); }
  const bc = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.075, 3.9), steelL); bc.position.set(0, Y0 + 0.04, 0); bc.castShadow = true; g.add(bc);
  const V = (z, y) => new THREE.Vector3(0, y, z);
  for (const z of [0, 0.65, -0.65, 1.3, -1.3]) strut(g, V(z, Y0 + 0.07), V(z, yTop(z)));
  for (const s of [1, -1]) { strut(g, V(s * 0.65, Y0 + 0.07), V(s * 1.3, yTop(1.3))); strut(g, V(0, Y0 + 0.07), V(s * 0.65, yTop(0.65))); strut(g, V(s * 1.3, Y0 + 0.07), V(s * 1.9, yTop(1.9))); }
  g.position.x = x; g.userData.x = x; return g; });
// aluminium foil (2 lajur per sisi, overlap 10 cm)
const foilM = new THREE.MeshStandardMaterial({ color: 0xeef1f4, metalness: .35, roughness: .38, emissive: 0x1c2024, side: THREE.DoubleSide });
const SR_ = [[0, 1.42], [1.32, Lr]];
const foils = EV.foil.map(([a, b, side, idx]) => { const f = frame(side); const [s0, s1] = SR_[idx]; const h = s1 - s0;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4.0, h), foilM); m.position.set(0, (s0 + s1) / 2, 0.003 + idx * 0.002); m.receiveShadow = true; f.add(m);
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, h, 16), foilM); roll.position.set(0, (s0 + s1) / 2, 0.055); f.add(roll); return { m, roll, a, b }; });
// reng
const RS = [...Array(EV.reng_n)].map((_, i) => 0.05 + 0.25 * i);
const rengM = M(0x7d868e, { metalness: .45, roughness: .4 });
const rengs = []; EV.reng.forEach(([a0, side]) => { const f = frame(side); RS.forEach((s, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.04, 0.03), rengM); m.castShadow = m.receiveShadow = true;
  m.position.set(0, s, 0.018); f.add(m); rengs.push({ m, a: a0 + i * EV.reng_gap }); }); });
// genteng morando (instanced)
const tileM = M(0xb4532e, { roughness: .6 });
const NT = 2 * EV.rows * EV.cols;
const bodyG = new THREE.BoxGeometry(0.2, 0.28, 0.012), rollG = new THREE.CylinderGeometry(0.012, 0.012, 0.28, 8).translate(0.085, 0, 0.01);
const iBody = new THREE.InstancedMesh(bodyG, tileM, NT), iRoll = new THREE.InstancedMesh(rollG, tileM, NT); iBody.castShadow = iRoll.castShadow = true; iBody.receiveShadow = true; iBody.frustumCulled = iRoll.frustumCulled = false; scene.add(iBody, iRoll);
const tiles = []; EV.tiles.forEach(([a0, side]) => { const f = frame(side);
  for (let r = 0; r < EV.rows; r++) for (let j = 0; j < EV.cols; j++) { const o = new THREE.Object3D(); o.position.set(-1.9 + 0.2 * j, RS[r] + 0.11, 0.047); o.rotation.x = -0.05; f.add(o);
    tiles.push({ o, z: 0.047, a: a0 + r * EV.row_gap + j * EV.tile_gap }); } });
// nok
const [n0, ndt, nn] = EV.nok; const ridgeY = EY + Lr * Math.sin(A) + 0.02;
const noks = [...Array(nn)].map((_, k) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.4, 18).rotateZ(PI / 2), tileM); m.castShadow = true; m.position.set(-1.8 + 0.4 * k, ridgeY, 0); scene.add(m); return { m, a: n0 + k * ndt }; });
scene.updateMatrixWorld(true);

L('Kuda-kuda baja ringan', 2.2, 5.5, 0.5, Y0 + 0.7, 0);
L('Angkur ke ring balok', 5.6, 8.0, 1.5, Y0, 1.95, 'red');
L('Jarak kuda-kuda ± 1–1,2 m', 8.2, 10.2, 0, Y0 + 0.35, 0.6, 'gold');
L('Aluminium foil peredam panas', 10.8, 13.0, 0, 3.1, 1.74, 'gold');
L('Sambungan overlap', 13.1, 14.9, 0.8, 3.45, 1.18);
L('Di atas kuda-kuda, di bawah reng', 15.4, 19.4, 0, 3.4, -1.2, 'gold');
L('Reng baja ringan', 20.5, 23.0, 0, 3.2, 1.6);
L('Jarak reng ± 21–25 cm (sesuai genteng)', 23.2, 25.3, 0, 3.5, 1.1, 'gold');
L('Foil terjepit reng', 26.0, 29.8, 0.5, 3.3, -1.5, 'red');
L('Genteng morando', 32.3, 35.0, 0, 3.1, 1.8, 'gold');
L('Pasang dari bawah ke atas', 35.2, 38.2, 0.6, 3.6, 0.9);
L('Saling mengunci', 39.0, 44.0, 0, 3.4, -1.2, 'gold');
L('Nok / bubungan', 45.2, 47.6, 0, 4.3, 0, 'gold');
L('Atap pelana selesai', 48.5, 53, 0, 4.7, 0, 'green');

const tmp = new THREE.Matrix4();
C.run(t => {
  trusses.forEach((g, i) => { const a = EV.truss[i], k = seg(t, a, a + EV.truss_dur); g.visible = k > 0.002; g.position.y = 1.8 * (1 - k * k); });
  foils.forEach(({ m, roll, a, b }) => { const k = eio(seg(t, a, b)); show(m, k); m.scale.x = Math.max(k, 1e-3); m.position.x = -2 + 2 * k; roll.visible = t > a - 0.3 && t < b + 0.1; roll.position.x = -2 + 4 * k; });
  rengs.forEach(({ m, a }) => { const k = eio(seg(t, a, a + EV.reng_dur)); show(m, k); m.position.x = 4.5 * (1 - k); });
  tiles.forEach(({ o, z, a }, i) => { const k = seg(t, a, a + EV.tile_dur);
    if (k <= 0.002) { tmp.makeScale(0, 0, 0); } else { o.position.z = z + 0.25 * (1 - k) * (1 - k); o.scale.setScalar(lerp(0.6, 1, back(k))); o.updateMatrixWorld(); tmp.copy(o.matrixWorld); }
    iBody.setMatrixAt(i, tmp); iRoll.setMatrixAt(i, tmp); });
  iBody.instanceMatrix.needsUpdate = iRoll.instanceMatrix.needsUpdate = true;
  noks.forEach(({ m, a }) => { const k = seg(t, a, a + 0.2); show(m, k); m.position.y = ridgeY + 0.35 * (1 - k * k); });
});
