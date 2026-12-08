// Cara hitung atap pelana & limas, rumah 6×12 m, kemiringan 30°, tritis 60 cm. Waktu dari events.json (sama dengan sfx.py).
import { THREE, setup, seg, eio, back, cl, lerp, pulse } from '../common.js';
const EV = await (await fetch('events.json')).json(), PI = Math.PI;
const C = await setup({
  title: 'Hitung Atap Rumah 6×12', sub: 'Pelana vs limas · luas & jumlah genteng', shadow: 12, noProg: true,
  steps: [[0, ''], [EV.dims, 'Rumah <b>6 × 12 m</b>'], [EV.roof, '<b>1</b> · Atap pelana'], [EV.limas, '<b>2</b> · Atap limas'], [EV.summary, '']],
  cams: EV.cams,
});
const { scene, cam, sun, floor, M, L, show, box } = C;
cam.setViewOffset(1080, 1920, 0, 170, 1080, 1920); cam.far = 200; cam.updateProjectionMatrix();
sun.position.set(-8, 18, 11); Object.assign(sun.shadow.camera, { far: 60 }); sun.shadow.camera.updateProjectionMatrix();
floor.scale.set(5, 5, 1); floor.material.map.repeat.set(30, 30);
const $ = id => document.getElementById(id);

// ---------- rumah 6×12 (x = panjang, z = lebar) ----------
const wallM = M(0xe8e2d6), HW = 3.0;
const walls = [box(12, HW, 0.15, wallM, 0, HW / 2, 2.925), box(12, HW, 0.15, wallM, 0, HW / 2, -2.925), box(0.15, HW, 6, wallM, 5.925, HW / 2, 0), box(0.15, HW, 6, wallM, -5.925, HW / 2, 0)];
const deco = [box(1.0, 2.1, 0.04, M(0x6b4423), 1.5, 1.05, 3.0), box(1.4, 1.1, 0.04, M(0x6f8fa8, { roughness: .3 }), -2.5, 1.75, 3.0), box(1.4, 1.1, 0.04, M(0x6f8fa8, { roughness: .3 }), 4.0, 1.75, 3.0),
  box(0.04, 1.1, 1.4, M(0x6f8fa8, { roughness: .3 }), 6.02, 1.75, 0)];

// ---------- atap: x ±HX, z ±HZ, nok setengah panjang r ----------
const HX = 6.6, HZ = 3.6, T30 = Math.tan(PI / 6), EY = 2.76, RISE = HZ * T30, RY = EY + RISE;
const tileTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#b4532e'; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) { const y = r * 64; const gr = g.createLinearGradient(0, y, 0, y + 64); gr.addColorStop(0, '#c4643a'); gr.addColorStop(1, '#93411f'); g.fillStyle = gr; g.fillRect(0, y, 256, 62);
    g.fillStyle = 'rgba(60,20,5,.55)'; g.fillRect(0, y + 60, 256, 4); for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(60,20,5,.25)'; g.fillRect(k * 64 + (r % 2) * 32, y, 3, 62); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
const roofM = () => new THREE.MeshStandardMaterial({ color: 0xffffff, map: tileTex, roughness: .7, side: THREE.DoubleSide });
function mkFace(n) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.setIndex(n === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]); const m = new THREE.Mesh(g, roofM()); m.castShadow = m.receiveShadow = true; scene.add(m); return m; }
// tiap bidang: titik [x,y,z] + uv dari (posisi sepanjang tepi, jarak miring dari tritis)/1.2 m
function setFace(m, pts, uvs) { const p = m.geometry.attributes.position, u = m.geometry.attributes.uv; pts.forEach((q, i) => { p.setXYZ(i, ...q); u.setXY(i, uvs[i][0] / 1.2, uvs[i][1] / 1.2); });
  p.needsUpdate = u.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere(); }
const fF = mkFace(4), fB = mkFace(4), fR = mkFace(3), fL = mkFace(3);
function roofAt(h, r) { const ry = EY + h, sl = Math.hypot(HZ, h);
  setFace(fF, [[-HX, EY, HZ], [HX, EY, HZ], [r, ry, 0], [-r, ry, 0]], [[-HX, 0], [HX, 0], [r, sl], [-r, sl]]);
  setFace(fB, [[HX, EY, -HZ], [-HX, EY, -HZ], [-r, ry, 0], [r, ry, 0]], [[HX, 0], [-HX, 0], [-r, sl], [r, sl]]);
  const se = Math.hypot(HX - r, h);
  setFace(fR, [[HX, EY, -HZ], [HX, EY, HZ], [r, ry, 0]], [[-HZ, 0], [HZ, 0], [0, se]]);
  setFace(fL, [[-HX, EY, HZ], [-HX, EY, -HZ], [-r, ry, 0]], [[-HZ, 0], [HZ, 0], [0, se]]); }
// dinding sopi-sopi (pelana)
const gables = [6, -6].map(x => { const sh = new THREE.Shape(); sh.moveTo(-3, 0); sh.lineTo(3, 0); sh.lineTo(0, RY - 0.12 - HW); sh.lineTo(-3, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.15, bevelEnabled: false }); g.rotateY(PI / 2); const m = new THREE.Mesh(g, wallM); m.position.set(x - 0.075, HW, 0); m.castShadow = m.receiveShadow = true; scene.add(m); return m; });
// pelat denah tritis (sebelum atap naik)
const planM = new THREE.MeshStandardMaterial({ color: 0x4f9fe0, transparent: true, opacity: .35, side: THREE.DoubleSide, depthWrite: false });
const plan = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), planM); plan.rotation.x = -PI / 2; plan.position.y = HW + 0.02; scene.add(plan);

// ---------- garis ukur ----------
const goldM = new THREE.MeshBasicMaterial({ color: 0xf0a020 }), redM = new THREE.MeshBasicMaterial({ color: 0xe0392b }), whiteM = new THREE.MeshBasicMaterial({ color: 0xffffff }), blueM = new THREE.MeshBasicMaterial({ color: 0x1f6fb5 });
function seg3(a, b, mat = goldM, w = 0.07) { const m = new THREE.Mesh(new THREE.CylinderGeometry(w, w, 1, 8), mat); m.userData = { a: new THREE.Vector3(...a), b: new THREE.Vector3(...b) }; scene.add(m); return m; }
function place(m, k = 1) { const { a, b } = m.userData; const e = a.clone().lerp(b, k), v = e.clone().sub(a), l = v.length(); show(m, k); if (l < 1e-4) { m.visible = false; return; }
  m.position.copy(a).addScaledVector(v, 0.5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); }
function dim(a, b, tick, mat = goldM) { const g = [seg3(a, b, mat)]; for (const p of [a, b]) g.push(seg3(p.map((v, i) => v - tick[i]), p.map((v, i) => v + tick[i]), mat)); return g; }
function showDim(g, k) { place(g[0], eio(k)); g.slice(1).forEach(m => place(m, k > 0.02 ? 1 : 0)); }
const dL = dim([-6, 0.05, 4.3], [6, 0.05, 4.3], [0, 0, 0.35]), dW = dim([7.3, 0.05, -3], [7.3, 0.05, 3], [0.35, 0, 0]);
const dL2 = dim([-6.6, HW + 0.05, 4.4], [6.6, HW + 0.05, 4.4], [0, 0, 0.35]), dW2 = dim([7.4, HW + 0.05, -3.6], [7.4, HW + 0.05, 3.6], [0.35, 0, 0]);
// segitiga siku di ujung atap pelana
const GX = HX + 0.12, triBase = seg3([GX, EY, HZ], [GX, EY, 0], blueM, 0.08), triHyp = seg3([GX, EY, HZ], [GX, RY, 0], redM, 0.09), triV = seg3([GX, EY, 0], [GX, RY, 0], whiteM, 0.05);
// garis tinggi miring di bidang limas
const nF = new THREE.Vector3(0, HZ, RISE).normalize().multiplyScalar(0.06);
const slF = seg3([0, EY + nF.y, HZ + nF.z], [0, RY + nF.y, nF.z], redM, 0.08), slE = seg3([HX + 0.06, EY + 0.06, 0], [3.06, RY + 0.06, 0], redM, 0.08);
const nok = dim([-3, RY + 0.35, 0], [3, RY + 0.35, 0], [0, 0.25, 0]);
const jurai = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz]) => seg3([sx * HX, EY + 0.05, sz * HZ], [sx * 3, RY + 0.05, 0], redM, 0.09));
// kotak 1 m² di bidang depan
const sq = new THREE.Group(); { const up = new THREE.Vector3(0, RISE, -HZ).normalize(), n = new THREE.Vector3(0, HZ, RISE).normalize();
  sq.matrixAutoUpdate = false; sq.matrix.makeBasis(new THREE.Vector3(1, 0, 0), up, n).setPosition(new THREE.Vector3(2, EY, HZ).addScaledVector(up, 1.9).addScaledVector(n, 0.05));
  for (const [w, h, x, y] of [[1.1, .1, 0, .5], [1.1, .1, 0, -.5], [.1, 1.1, .5, 0], [.1, 1.1, -.5, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .04), goldM); m.position.set(x, y, 0); sq.add(m); }
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffc94a, transparent: true, opacity: .35, depthWrite: false })); sq.add(fill); scene.add(sq); }

// ---------- label 3D ----------
L('12 m', 2.8, 5.4, 0, 0.6, 4.3, 'gold'); L('6 m', 2.9, 5.4, 7.3, 0.6, 0, 'gold');
L('Tritis 60 cm', 5.6, 10.0, 6.6, HW + 0.4, 3.6, 'gold'); L('7,2 m', 7.0, 10.0, 7.4, HW + 0.6, 0, 'gold'); L('13,2 m', 8.2, 10.0, 0, HW + 0.6, 4.4, 'gold');
L('30°', 12.8, 18.2, GX, EY + 0.25, HZ - 1.1, 'gold'); L('3,6 m', 14.0, 18.2, GX, EY - 0.45, HZ / 2); L('4,16 m', 16.6, 18.2, GX, EY + RISE / 2 + 0.45, HZ / 2 + 0.3, 'red');
L('13,2 × 4,16', 18.8, 21.0, 0, EY + RISE / 2, HZ / 2, 'gold'); L('× 2 bidang', 21.2, 23.8, 0, RY + 0.8, 0, 'gold');
L('1 m² ≈ 14 genteng', 24.2, 30.2, 2, EY + 2.6, HZ - 1.4, 'gold');
L('Nok 6,0 m', 33.2, 35.4, 0, RY + 1.0, 0, 'gold'); L('Trapesium', 35.8, 40.4, 0, EY + RISE * 0.35, HZ * 0.65, 'gold'); L('4,16 m', 37.0, 40.4, 0.9, EY + RISE * 0.65, HZ * 0.4, 'red');
L('Segitiga', 40.8, 45.2, 5.4, EY + RISE * 0.25, 1.4, 'gold'); L('4,16 m', 42.0, 45.2, 4.8, EY + RISE * 0.6, -0.6, 'red');
L('Jurai: genteng dipotong miring', 49.4, 53.8, 4.8, EY + RISE * 0.5 + 0.6, 1.8, 'red');

// ---------- kartu hitungan & ringkasan ----------
const st = document.createElement('style'); st.textContent = `
.calc{position:absolute;left:50px;right:50px;top:1525px;background:#fff;border-radius:30px;padding:22px 36px;box-shadow:0 8px 24px rgba(0,0,0,.22);color:#1d2b3a;font-size:42px;font-weight:700;opacity:0}
.calc .ln{line-height:1.45;white-space:nowrap}.calc .ln b{color:#1f6fb5}.calc .big{font-size:54px;font-weight:900}.calc .big b{color:#c0392b}.calc .g{color:#2fa65a;font-weight:900;font-size:50px}
#sum{position:absolute;left:50px;right:50px;top:1380px;background:#fff;border-radius:30px;padding:26px 34px;box-shadow:0 8px 24px rgba(0,0,0,.22);color:#1d2b3a;opacity:0}
#sum table{width:100%;border-collapse:collapse;font-size:42px;font-weight:800}#sum th{font-size:44px;padding:6px 8px;color:#fff}#sum th.p{background:#1f6fb5;border-radius:16px 0 0 0}#sum th.l{background:#c0392b;border-radius:0 16px 0 0}
#sum td{padding:12px 8px;border-bottom:3px solid #e4e8ec;text-align:center}#sum td.k{text-align:left;color:#3a6a8f}#sum .nt{font-size:27px;color:#5d6b78;margin-top:14px;text-align:center;font-weight:700}`;
document.head.appendChild(st);
const cards = EV.cards.map(([a, b, lines]) => { const d = document.createElement('div'); d.className = 'calc';
  d.innerHTML = lines.map(([, h, c]) => `<div class="ln ${c}">${h}</div>`).join(''); document.body.appendChild(d); return { d, a, b, lines: [...d.children].map((e, i) => ({ e, t: lines[i][0] })) }; });
document.body.insertAdjacentHTML('beforeend', `<div id="sum"><table><tr><th></th><th class="p">Pelana</th><th class="l">Limas</th></tr>
<tr><td class="k">Luas atap</td><td>109,8 m²</td><td>109,8 m²</td></tr><tr><td class="k">Cadangan</td><td>5%</td><td>10%</td></tr>
<tr><td class="k">Genteng</td><td>± 1.614</td><td>± 1.691</td></tr></table>
<div class="nt">6×12 · miring 30° · tritis 60 cm · contoh 14 genteng/m²<br>Cek isi per m² sesuai genteng pilihanmu</div></div>`);

const WH = new THREE.Color(0xffffff), DK = new THREE.Color(0x707070);
const hl = (m, c, k, dk = 0) => { m.material.emissive.setHex(c); m.material.emissiveIntensity = (dk ? 0.75 : 0.38) * k; m.material.color.copy(WH).lerp(DK, dk * k); };
C.run(t => {
  // dinding naik
  walls.forEach((w, i) => { const k = eio(seg(t, EV.walls + i * 0.25, EV.walls + i * 0.25 + 0.8)); w.scale.y = Math.max(k, 1e-3); w.position.y = HW / 2 * k; show(w, k); });
  deco.forEach(d => show(d, seg(t, 1.9, 2.0)));
  showDim(dL, seg(t, EV.dims, EV.dims + 0.8) * (1 - seg(t, 5.4, 5.6))); showDim(dW, seg(t, EV.dims + 0.2, EV.dims + 1.0) * (1 - seg(t, 5.4, 5.6)));
  // pelat tritis tumbuh dari 6×12 ke 7,2×13,2
  const kp = eio(seg(t, 5.8, 7.0)); plan.visible = t > 5.5 && t < EV.roof + 0.4; plan.scale.set(lerp(12, 2 * HX, kp), lerp(6, 2 * HZ, kp), 1); planM.opacity = .4 * seg(t, 5.5, 5.8);
  showDim(dW2, seg(t, 7.0, 7.6) * (1 - seg(t, 10.0, 10.2))); showDim(dL2, seg(t, 8.2, 8.8) * (1 - seg(t, 10.0, 10.2)));
  // atap: naik (pelana) lalu berubah jadi limas
  const kr = eio(seg(t, EV.roof, EV.roof + 1.6)), km = eio(seg(t, EV.morph[0], EV.morph[1]));
  const roofOn = t >= EV.roof; [fF, fB].forEach(f => f.visible = roofOn); const r = lerp(HX, 3.0, km); [fR, fL].forEach(f => f.visible = km > 0.01);
  roofAt(Math.max(0.001, RISE * kr), r);
  gables.forEach(g => { const k = kr * (1 - seg(t, EV.limas + 0.4, EV.morph[0])); g.scale.y = Math.max(k, 1e-3); show(g, k); });
  // segitiga siku pelana
  const [g0, g1] = EV.gable; place(triBase, seg(t, 14.0, 14.6) * (1 - seg(t, g1, g1 + 0.2))); place(triV, seg(t, 12.8, 13.4) * (1 - seg(t, g1, g1 + 0.2))); place(triHyp, seg(t, 15.4, 16.4) * (1 - seg(t, g1, g1 + 0.2)));
  // sorotan bidang
  const pF = pulse(t, EV.face1, 23.8, .3), pB = pulse(t, EV.face2, 23.8, .3), pT = pulse(t, EV.trap, 40.4, .3), pS = pulse(t, EV.tri, 45.2, .3), pAll = pulse(t, 46.6, 49.0, .3);
  hl(fF, 0xffc020, Math.max(pF, pT, pAll)); hl(fB, 0xffc020, Math.max(pB, pT, pAll)); hl(fR, 0x1f78ff, Math.max(pS, pAll), 1); hl(fL, 0x1f78ff, Math.max(pS, pAll), 1);
  // kotak 1 m²
  sq.visible = pulse(t, EV.tiles + 0.2, 30.2, .3) > 0.01; sq.children.forEach(c => c.scale.setScalar(Math.max(1e-3, back(seg(t, 24.2, 24.7)))));
  // limas: nok, garis miring, jurai
  showDim(nok, seg(t, 33.2, 33.9) * (1 - seg(t, 35.4, 35.6))); place(slF, seg(t, 37.0, 37.7) * (1 - seg(t, 40.4, 40.6))); place(slE, seg(t, 42.0, 42.7) * (1 - seg(t, 45.2, 45.4)));
  jurai.forEach((j, i) => place(j, eio(seg(t, EV.jurai + 0.2 + i * 0.2, EV.jurai + 0.8 + i * 0.2)) * (1 - seg(t, 53.8, 54.0))));
  // kartu
  cards.forEach(c => { c.d.style.opacity = pulse(t, c.a, c.b, .3); c.lines.forEach(l => { const k = seg(t, l.t, l.t + 0.3); l.e.style.opacity = k; l.e.style.transform = `translateX(${(1 - eio(k)) * 40}px)`; }); });
  const ks = seg(t, EV.summary, EV.summary + 0.5); $('sum').style.opacity = ks; $('sum').style.transform = `scale(${lerp(0.85, 1, back(ks))})`;
});
