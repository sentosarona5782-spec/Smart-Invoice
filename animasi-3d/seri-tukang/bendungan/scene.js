// Cara kerja bendungan untuk irigasi & air baku. Waktu dari events.json (sama dengan sfx.py).
import { THREE, setup, seg, eio, back, cl, lerp, pulse } from '../common.js';
const EV = await (await fetch('events.json')).json(), PI = Math.PI;
const C = await setup({
  title: 'Cara Kerja Bendungan', sub: 'Untuk irigasi sawah & air baku', shadow: 16,
  steps: [[0, ''], [2.0, '<b>1</b> · Musim hujan: waduk terisi'], [9.0, '<b>2</b> · Air masuk menara pengambilan'], [15.6, '<b>3</b> · Irigasi ke sawah'],
    [29.6, '<b>4</b> · Air baku jadi air bersih'], [40.6, '<b>5</b> · Musim kemarau'], [EV.summary, '']],
  cams: EV.cams,
});
const { scene, cam, sun, hemi, floor, M, L, show, box } = C;
cam.setViewOffset(1080, 1920, 0, 170, 1080, 1920); cam.far = 300; cam.updateProjectionMatrix();
sun.position.set(-10, 22, 14); Object.assign(sun.shadow.camera, { far: 80 }); sun.shadow.camera.updateProjectionMatrix();
floor.visible = false;
const $ = id => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- tanah, bukit ----------
const grassM = M(0x8fb26a), hillM = M(0x6f9a52), soilM = M(0x8a6a48), concM = M(0xb9b6ad, { roughness: .9 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), grassM); ground.rotation.x = -PI / 2; ground.receiveShadow = true; scene.add(ground);
const bed = new THREE.Mesh(new THREE.PlaneGeometry(20, 12), soilM); bed.rotation.x = -PI / 2; bed.position.set(0, 0.01, -10); scene.add(bed);
for (const [x, z, r, h] of [[-11.5, -9, 6, 3.6], [11.5, -9, 6, 3.4], [0, -19, 9, 4.2], [-7, -17, 6, 3.4], [7, -17, 6, 3.6], [-17, 5, 5, 2.4], [14, 2, 5, 2.6]]) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), hillM); m.scale.set(r, h, r); m.position.set(x, 0, z); m.receiveShadow = m.castShadow = true; scene.add(m); }

// ---------- waduk ----------
const resM = new THREE.MeshStandardMaterial({ color: 0x3f86c4, roughness: .25, metalness: .1, transparent: true, opacity: .9 });
const res = new THREE.Mesh(new THREE.BoxGeometry(22, 1, 14), resM); res.position.set(0, 0, -11); scene.add(res);
const setLevel = h => { res.scale.y = h; res.position.y = h / 2; };

// ---------- bendungan urugan (melintang sumbu x di z = -4) ----------
const DH = 2.8, CREST = 0.8, BASE = 4.4, DZ = -4;
const damU = M(0x9a968c), damD = M(0x7fa65a), damC = M(0x8c8c8c);
const damMats = [damU, damD, damC];
function quad(a, b, c, d, mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; mat.side = THREE.DoubleSide; scene.add(m); return m; }
const XC = -2.25, damR = [];
for (const [X0, X1] of [[-9.5, XC], [XC, 9.5]]) { const g = [
  quad([X0, 0, DZ - BASE / 2], [X1, 0, DZ - BASE / 2], [X1, DH, DZ - CREST / 2], [X0, DH, DZ - CREST / 2], damU),
  quad([X0, DH, DZ + CREST / 2], [X1, DH, DZ + CREST / 2], [X1, 0, DZ + BASE / 2], [X0, 0, DZ + BASE / 2], damD),
  quad([X0, DH, DZ - CREST / 2], [X1, DH, DZ - CREST / 2], [X1, DH, DZ + CREST / 2], [X0, DH, DZ + CREST / 2], damC)]; if (X1 === XC) damR.push(...g); }
// potongan melintang (tampak saat bagian kanan bendungan disembunyikan)
const cutG = new THREE.BufferGeometry(); cutG.setAttribute('position', new THREE.Float32BufferAttribute([XC, 0, DZ - BASE / 2, XC, 0, DZ + BASE / 2, XC, DH, DZ + CREST / 2, XC, 0, DZ - BASE / 2, XC, DH, DZ + CREST / 2, XC, DH, DZ - CREST / 2], 3)); cutG.computeVertexNormals();
const cut = new THREE.Mesh(cutG, M(0xa07c55, { side: THREE.DoubleSide })); scene.add(cut);
// menara pengambilan + jembatan + pintu
const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 3.4, 24), concM); tower.position.set(-2.5, 1.7, -7); tower.castShadow = true; scene.add(tower);
const tHouse = box(1.0, 0.5, 1.0, M(0xd9d4c8), -2.5, 3.65, -7);
box(0.35, 0.08, 2.6, concM, -2.5, DH + 0.35, -5.4);
const stem = box(0.08, 1.2, 0.08, M(0x404850, { metalness: .5 }), -2.5, 3.9, -7);
const gateIn = box(0.9, 0.7, 0.12, M(0x4d545b, { metalness: .5 }), -2.5, 0.45, -6.42);
// bangunan keluaran (outlet) di kaki hilir
box(1.2, 0.8, 0.8, concM, -2.5, 0.4, -1.5); box(0.5, 0.25, 0.25, M(0x2f6fa8, { metalness: .4 }), -2.5, 0.95, -1.5);
// sungai hilir
const riverM = new THREE.MeshStandardMaterial({ color: 0x4a90c8, roughness: .3 });
const river = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 16), riverM); river.rotation.x = -PI / 2; river.position.set(0, 0.03, 6); scene.add(river);

// ---------- sawah ----------
const plots = EV.plots.map(([x0, x1, z0, z1]) => { const w = x1 - x0, d = z1 - z0;
  const s = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), M(0x9a7550)); s.position.set((x0 + x1) / 2, 0.05, (z0 + z1) / 2); s.receiveShadow = true; scene.add(s);
  const wm = new THREE.MeshStandardMaterial({ color: 0x6aa7d6, roughness: .15, transparent: true, opacity: 0 }); const wtr = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, d - 0.1), wm);
  wtr.rotation.x = -PI / 2; wtr.position.set((x0 + x1) / 2, 0.11, (z0 + z1) / 2); scene.add(wtr);
  // pematang
  for (const [bw, bd, bx, bz] of [[w, 0.12, (x0 + x1) / 2, z0], [w, 0.12, (x0 + x1) / 2, z1], [0.12, d, x0, (z0 + z1) / 2], [0.12, d, x1, (z0 + z1) / 2]]) box(bw, 0.16, bd, M(0x7d9a4e), bx, 0.08, bz);
  return { s, wm, x0, x1, z0, z1 }; });
const riceG = new THREE.ConeGeometry(0.07, 0.4, 5).translate(0, 0.2, 0), riceM = M(0x5fae3a);
const RP = []; plots.forEach(p => { for (let x = p.x0 + 0.25; x < p.x1 - 0.1; x += 0.3) for (let z = p.z0 + 0.25; z < p.z1 - 0.1; z += 0.3) RP.push([x, z, Math.random()]); });
const rice = new THREE.InstancedMesh(riceG, riceM, RP.length); rice.frustumCulled = false; rice.castShadow = true; scene.add(rice);

// ---------- IPA & rumah ----------
const ipaWall = M(0xd7d9dc);
const tank1 = box(1.6, 0.8, 1.6, ipaWall, 3.0, 0.4, 0.3), tank2 = box(1.4, 0.8, 1.4, ipaWall, 4.9, 0.4, 0.3);
const resv = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.4, 28, 1, true), ipaWall); resv.position.set(4.5, 0.7, 2.3); resv.castShadow = true; ipaWall.side = THREE.DoubleSide; scene.add(resv);
const ipaWaterM = [0x7a6a3c, 0x5c8fb0, 0x4aa8e8].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .2 }));
const ipaW = [new THREE.Mesh(new THREE.BoxGeometry(1.45, 1, 1.45), ipaWaterM[0]), new THREE.Mesh(new THREE.BoxGeometry(1.25, 1, 1.25), ipaWaterM[1]), new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1, 28), ipaWaterM[2])];
ipaW[0].position.set(3.0, 0, 0.3); ipaW[1].position.set(4.9, 0, 0.3); ipaW[2].position.set(4.5, 0, 2.3); ipaW.forEach(m => scene.add(m));
const IPAH = [0.7, 0.7, 1.3];
const wallH = M(0xf1e6cf), roofH = M(0xb4532e);
const drops = EV.houses.map(([x, z]) => { box(1.1, 0.8, 0.9, wallH, x, 0.4, z);
  const r = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.5, 4).rotateY(PI / 4), roofH); r.scale.set(1, 1, 0.85); r.position.set(x, 1.05, z); r.castShadow = true; scene.add(r);
  const d = new THREE.Group(); const dm = new THREE.MeshStandardMaterial({ color: 0x3aa0ff, emissive: 0x1060c0, emissiveIntensity: .5, roughness: .2 });
  d.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 12), dm)); const c = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.32, 18), dm); c.position.y = 0.24; d.add(c);
  d.position.set(x, 1.9, z); scene.add(d); return d; });

// ---------- saluran & pipa + partikel aliran ----------
const canalW = M(0xa9a59c), waterC = new THREE.MeshStandardMaterial({ color: 0x3f8fd0, roughness: .2, emissive: 0x0a3060, emissiveIntensity: .3 });
const pipeM = new THREE.MeshStandardMaterial({ color: 0xcfd6dc, transparent: true, opacity: .45, roughness: .3, depthWrite: false });
const P = EV.paths.map(([name, kind, pts, t0, t1]) => { const v = pts.map(p => V(...p)); const segs = []; let L = 0;
  for (let i = 0; i < v.length - 1; i++) { const l = v[i].distanceTo(v[i + 1]); segs.push({ a: v[i], b: v[i + 1], l, s0: L }); L += l; }
  const o = { name, kind, segs, L, t0, t1, w: [] };
  segs.forEach(({ a, b, l }) => { const dir = b.clone().sub(a).normalize(), ang = Math.atan2(dir.x, dir.z);
    if (kind === 'canal') { for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, l + 0.1), canalW); m.rotation.y = ang;
        m.position.copy(a).add(b).multiplyScalar(0.5).add(V(Math.cos(ang) * 0.22 * s, 0.11, -Math.sin(ang) * 0.22 * s)); m.castShadow = true; scene.add(m); }
      const bt = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, l + 0.1), canalW); bt.rotation.y = ang; bt.position.copy(a).add(b).multiplyScalar(0.5).setY(0.02); scene.add(bt);
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 1), waterC); w.rotation.y = ang; scene.add(w); o.w.push(w);
    } else { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, l + 0.14, 14).rotateX(PI / 2), pipeM); m.rotation.y = ang; m.position.copy(a).add(b).multiplyScalar(0.5); scene.add(m); o.tube = m; } });
  return o; });
const at = (o, s) => { for (const g of o.segs) if (s <= g.s0 + g.l + 1e-6) return g.a.clone().lerp(g.b, (s - g.s0) / g.l); const g = o.segs.at(-1); return g.b.clone(); };
const NP = P.reduce((n, o) => n + Math.ceil(o.L / 0.35) + 1, 0);
const parts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial({ color: 0xbfe6ff }), NP); parts.frustumCulled = false; scene.add(parts);
// hujan
const NR = 420, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.5, 0.03), new THREE.MeshBasicMaterial({ color: 0xdfeaf5, transparent: true, opacity: .7 }), NR); rain.frustumCulled = false; scene.add(rain);
const RD = [...Array(NR)].map((_, i) => [(Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1, (Math.sin(i * 78.233) * 12345.678 % 1 + 1) % 1, (Math.sin(i * 3.7) * 9876.5 % 1 + 1) % 1]);

// ---------- label ----------
L('Waduk menampung air hujan', 4.0, 8.8, 0, 3.0, -9, 'gold');
L('Bendungan urugan', 6.2, 8.8, 5.5, DH + 0.5, DZ, '');
L('Menara pengambilan (intake)', 9.2, 11.0, -2.5, 4.4, -7, 'gold');
L('Pintu air dibuka', 10.0, 12.0, -2.5, 2.6, -6.4, 'red');
L('Terowongan di dalam bendungan', 12.0, 13.8, -2.5, 1.0, -4.0, 'gold');
L('Debit diatur sesuai kebutuhan', 13.6, 15.4, -2.5, 1.6, -1.5, '');
L('Saluran primer (induk)', 16.6, 19.0, -2.5, 0.6, 0.5, 'gold');
L('Pintu bagi', 19.0, 20.6, -2.5, 0.7, 2.5, 'red');
L('Saluran sekunder', 20.0, 22.0, -6.0, 0.6, 2.5, 'gold');
L('Saluran tersier', 22.0, 24.4, -4.8, 0.6, 8.3, 'gold');
L('Sawah terairi teratur', 25.4, 29.4, -5.0, 1.2, 4.6, 'green');
L('Air baku', 30.6, 32.8, 0.5, 0.9, -1.6, 'gold');
L('Diolah di IPA (pengolahan air)', 32.8, 35.4, 4.0, 1.8, 0.8, 'gold');
L('Air bersih ke rumah warga', 36.8, 40.4, 4.5, 2.6, 6.8, 'green');
L('Cadangan air di musim kemarau', 42.0, 47.4, 0, 2.6, -9, 'gold');
L('Sawah & rumah tetap dapat air', 44.0, 47.4, 0, 1.6, 6.5, 'green');

// ---------- ringkasan ----------
const st = document.createElement('style'); st.textContent = `
#sum{position:absolute;left:50px;right:50px;top:1360px;background:#fff;border-radius:30px;padding:26px 34px;box-shadow:0 8px 24px rgba(0,0,0,.22);color:#1d2b3a;opacity:0;font-weight:800}
#sum .f{font-size:38px;text-align:center;margin-bottom:16px}#sum .f b{color:#1f6fb5}
#sum .c{display:flex;gap:18px}#sum .c>div{flex:1;border-radius:20px;padding:16px 18px;font-size:33px;line-height:1.45}
#sum .i{background:#e6f2df}#sum .i h{color:#3d8a2a}#sum .a{background:#e1eefa}#sum .a h{color:#1f6fb5}#sum h{display:block;font-size:38px;font-weight:900}`;
document.head.appendChild(st);
document.body.insertAdjacentHTML('beforeend', `<div id="sum"><div class="f"><b>Waduk</b> → menara intake → terowongan</div><div class="c">
<div class="i"><h>Irigasi</h>Saluran primer<br>→ sekunder<br>→ tersier<br>→ sawah</div><div class="a"><h>Air baku</h>Pipa air baku<br>→ diolah di IPA<br>→ air bersih<br>→ rumah warga</div></div></div>`);

const tmp = new THREE.Object3D(), Z0 = new THREE.Matrix4().makeScale(0, 0, 0);
const SKY = [new THREE.Color(0xdfe8ee), new THREE.Color(0xaeb9c4), new THREE.Color(0xcfe6f5), new THREE.Color(0xf3e2bf)];
const G1 = new THREE.Color(0x8fb26a), G2 = new THREE.Color(0xb9b06a), H1 = new THREE.Color(0x6f9a52), H2 = new THREE.Color(0xa59a58);
C.run(t => {
  // langit & cuaca
  const kr = pulse(t, EV.rain[0], EV.rain[1], 0.8), kd = seg(t, EV.dry[0], EV.dry[0] + 1.5);
  const bg = SKY[0].clone().lerp(SKY[2], seg(t, 8.5, 10)).lerp(SKY[1], kr).lerp(SKY[3], kd); scene.background = bg;
  hemi.intensity = 1.25 - 0.4 * kr + 0.15 * kd; sun.intensity = 2.3 - 1.2 * kr + 0.4 * kd;
  grassM.color.copy(G1).lerp(G2, kd * 0.7); hillM.color.copy(H1).lerp(H2, kd * 0.7);
  for (let i = 0; i < NR; i++) { const [a, b, c] = RD[i]; if (kr < 0.02) { rain.setMatrixAt(i, Z0); continue; }
    const y = 9 - ((t * 9 + c * 9) % 9); tmp.position.set(-10 + 20 * a, y, -16 + 12 * b); tmp.scale.setScalar(kr); tmp.rotation.set(0, 0, 0); tmp.updateMatrix(); rain.setMatrixAt(i, tmp.matrix); }
  rain.instanceMatrix.needsUpdate = true;
  // muka air waduk
  setLevel(lerp(lerp(0.35, 2.3, eio(seg(t, EV.fill[0], EV.fill[1]))), 1.55, eio(seg(t, EV.dry[0], EV.dry[1]))));
  // pintu & tembus pandang bendungan
  const kg = eio(seg(t, EV.gate[0], EV.gate[1])); stem.position.y = 3.9 + 0.6 * kg; gateIn.position.y = 0.45 + 0.75 * kg;
  const kx = pulse(t, EV.xray[0], EV.xray[1], 0.6); damR.forEach(m => m.visible = kx < 0.5); cut.visible = kx >= 0.5;
  const wx = kx >= 0.5; res.scale.x = wx ? 14.2 / 22 : 1; res.position.x = wx ? (-3.2 + 11) / 2 : 0;
  tower.material.transparent = kx > 0.01; tower.material.opacity = 1 - 0.55 * kx; resM.opacity = 0.9 - 0.45 * kx;
  // aliran
  let n = 0; for (const o of P) { const kf = eio(seg(t, o.t0, o.t1)), fl = o.L * kf;
    if (o.kind === 'canal') o.segs.forEach((g, i) => { const w = o.w[i], l = cl(fl - g.s0); const dir = g.b.clone().sub(g.a).normalize(); show(w, l > 0.01 ? 1 : 0);
      w.scale.z = Math.max(l, 1e-3); w.position.copy(g.a).addScaledVector(dir, l / 2).setY(0.09); });
    const N = Math.ceil(o.L / 0.35) + 1; const y0 = o.kind === 'canal' ? 0.16 : 0;
    for (let i = 0; i < N; i++) { const s = ((t * 1.6 + i * 0.35) % (N * 0.35)); if (kf <= 0 || s > fl) { parts.setMatrixAt(n++, Z0); continue; }
      const p = at(o, s); tmp.position.set(p.x, p.y + y0, p.z); tmp.scale.setScalar(1); tmp.updateMatrix(); parts.setMatrixAt(n++, tmp.matrix); } }
  parts.instanceMatrix.needsUpdate = true;
  // sawah basah & padi tumbuh
  const kw = seg(t, EV.wet[0], EV.wet[1]); plots.forEach(p => { p.wm.opacity = 0.75 * kw; });
  RP.forEach(([x, z, r], i) => { const k = eio(seg(t, EV.grow[0] + r * 1.2, EV.grow[1] - 1.2 + r * 1.2)); if (k <= 0.01) { rice.setMatrixAt(i, Z0); return; }
    tmp.position.set(x, 0.1, z); tmp.scale.set(1, k * (0.8 + 0.4 * r), 1); tmp.rotation.set(0, r * 6, 0); tmp.updateMatrix(); rice.setMatrixAt(i, tmp.matrix); });
  rice.instanceMatrix.needsUpdate = true;
  // IPA terisi
  EV.ipa_fill.forEach(([a, b], i) => { const h = Math.max(0.001, IPAH[i] * eio(seg(t, a, b))); ipaW[i].scale.y = h; ipaW[i].position.y = h / 2 + 0.02; show(ipaW[i], h > 0.01 ? 1 : 0); });
  // tetes air di rumah
  drops.forEach((d, i) => { const a = EV.houses[i][2], k = seg(t, a, a + 0.5); show(d, k); d.scale.setScalar(Math.max(1e-3, back(k)) * (1 - seg(t, 47.4, 48))); d.position.y = 1.9 + 0.12 * Math.sin(t * 4 + i); });
  const ks = seg(t, EV.summary, EV.summary + 0.5); $('sum').style.opacity = ks; $('sum').style.transform = `scale(${lerp(0.85, 1, back(ks))})`;
});
