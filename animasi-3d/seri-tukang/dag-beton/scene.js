// Penulangan dag beton 3×3 m, tebal 12 cm, Ø10-150 dua lapis + kebutuhan material. Waktu dari events.json (sama dengan sfx.py).
import { THREE, setup, seg, eio, back, cl, lerp, pulse } from '../common.js';
const EV = await (await fetch('events.json')).json(), PI = Math.PI;
const C = await setup({
  title: 'Penulangan Dag Beton 3×3', sub: 'Ø10-150 dua lapis · tebal 12 cm',  shadow: 4,
  steps: [[0, ''], [1.8, '<b>1</b> · Perancah & bekisting'], [11.0, '<b>2</b> · Beton decking'], [13.0, '<b>3</b> · Tulangan bawah'], [21.0, '<b>4</b> · Kaki ayam'],
    [23.0, '<b>5</b> · Tulangan atas'], [30.6, '<b>6</b> · Cor beton'], [35.0, '<b>7</b> · Kebutuhan material'], [EV.summary, '']],
  cams: EV.cams,
});
const { scene, cam, sun, floor, mats, M, L, show, box } = C;
cam.setViewOffset(1080, 1920, 0, 120, 1080, 1920); cam.updateProjectionMatrix();
sun.position.set(-3, 8, 4); Object.assign(sun.shadow.camera, { far: 25 }); sun.shadow.camera.updateProjectionMatrix();
const $ = id => document.getElementById(id);
const Y0 = 2.6, ST = [...Array(21)].map((_, i) => -1.5 + 0.15 * i);
const tmp = new THREE.Object3D(), Z0 = new THREE.Matrix4().makeScale(0, 0, 0);
const drop = (o, k, y, h = 1.2) => { show(o, k); o.position.y = y + h * (1 - eio(k)); };

// perancah, suri, kaso, multiplek, papan tepi
const bambooM = M(0xc9a55a), kasoM = M(0xb98a52), plyM = M(0xd8b98a), tepiM = M(0xc8a878);
const G = [-1.5, -0.5, 0.5, 1.5];
const ySuri = Y0 - 0.012 - 0.07 - 0.035, yKaso = Y0 - 0.012 - 0.035;
const tiang = []; G.forEach(x => G.forEach(z => { const h = ySuri - 0.035; const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, h, 12), bambooM); m.castShadow = true; m.userData.y = h / 2; m.position.set(x, h / 2, z); scene.add(m); tiang.push(m); }));
const suri = G.map(x => { const m = box(0.05, 0.07, 3.2, kasoM, x, ySuri, 0); m.userData.y = ySuri; return m; });
const kaso = [...Array(7)].map((_, i) => { const m = box(3.2, 0.07, 0.05, kasoM, 0, yKaso, -1.5 + 0.5 * i); m.userData.y = yKaso; return m; });
const ply = [[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]].map(([x, z]) => { const m = box(1.495, 0.012, 1.495, plyM, x, Y0 - 0.006, z); m.userData.y = Y0 - 0.006; return m; });
const tepi = [[3.06, 0.2, 0.012, 0, 1.524], [3.06, 0.2, 0.012, 0, -1.524], [0.012, 0.2, 3.06, 1.524, 0], [0.012, 0.2, 3.06, -1.524, 0]].map(([w, h, d, x, z]) => { const m = box(w, h, d, tepiM, x, Y0 + 0.088, z); m.userData.y = Y0 + 0.088; return m; });
// beton decking
const deckM = mats.concrete; const DK = [-1.125, -0.375, 0.375, 1.125];
const decks = []; DK.forEach(x => DK.forEach(z => { const m = box(0.05, 0.02, 0.05, deckM, x, Y0 + 0.01, z); m.userData.y = Y0 + 0.01; decks.push(m); }));
// tulangan: InstancedMesh per lapis/arah
const R = 0.0075, barG = new THREE.CylinderGeometry(R, R, 3.0, 8);
function layer(dir, y) { const im = new THREE.InstancedMesh(barG, mats.steel, 21); im.castShadow = true; im.frustumCulled = false; scene.add(im); return { im, dir, y }; }
const LB = { bx: layer('x', Y0 + 0.0275), bz: layer('z', Y0 + 0.0425), tx: layer('x', Y0 + 0.0825), tz: layer('z', Y0 + 0.0975) };
function setLayer(o, [a, gap, dur], t) { for (let i = 0; i < 21; i++) { const k = eio(seg(t, a + i * gap, a + i * gap + dur)); if (k <= 0.002) { o.im.setMatrixAt(i, Z0); continue; }
    const off = 3.2 * (1 - k); if (o.dir === 'x') { tmp.position.set(-off, o.y, ST[i]); tmp.rotation.set(0, 0, PI / 2); } else { tmp.position.set(ST[i], o.y, -off); tmp.rotation.set(PI / 2, 0, 0); }
    tmp.scale.setScalar(1); tmp.updateMatrix(); o.im.setMatrixAt(i, tmp.matrix); } o.im.instanceMatrix.needsUpdate = true; }
// ikatan kawat
const tieG = new THREE.SphereGeometry(0.011, 6, 4), tieM = mats.tie;
function ties(y) { const im = new THREE.InstancedMesh(tieG, tieM, 441); im.frustumCulled = false; scene.add(im); return { im, y }; }
const TB = ties(Y0 + 0.035), TT = ties(Y0 + 0.09);
function setTies(o, [a, b], t) { let n = 0; for (const x of ST) for (const z of ST) { const r = Math.hypot(x + 1.5, z + 1.5) / 4.25, k = seg(t, a + r * (b - a - 0.2), a + r * (b - a - 0.2) + 0.2);
    if (k <= 0) { o.im.setMatrixAt(n++, Z0); continue; } tmp.position.set(x, o.y, z); tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(back(k)); tmp.updateMatrix(); o.im.setMatrixAt(n++, tmp.matrix); } o.im.instanceMatrix.needsUpdate = true; }
// kaki ayam (bentuk Π dari Ø10)
const kaki = []; DK.forEach(x => DK.forEach(z => { const g = new THREE.Group(); const legG = new THREE.CylinderGeometry(R, R, 0.05, 6), topG = new THREE.CylinderGeometry(R, R, 0.16, 6).rotateZ(PI / 2);
  for (const dx of [-0.08, 0.08]) { const l = new THREE.Mesh(legG, mats.steel); l.position.set(dx, 0.025, 0); g.add(l); const f = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.08, 6).rotateX(PI / 2), mats.steel); f.position.set(dx, 0, 0.04); g.add(f); }
  const tp = new THREE.Mesh(topG, mats.steel); tp.position.y = 0.05; g.add(tp); g.position.set(x + 0.075, Y0 + 0.0425, z + 0.075); g.rotation.y = PI / 4; g.userData.y = g.position.y; scene.add(g); kaki.push(g); }));
// beton cor
const conM = M(0x9d9d97, { roughness: .95 }); const con = box(3.0, 1, 3.0, conM, 0, Y0, 0);

// label
L('Tiang penyangga ± 1 m', 2.6, 5.2, -1.5, 1.2, 1.5, 'gold');
L('Kaso 5/7 jarak 50 cm', 6.4, 8.2, 1.0, yKaso, 1.5, 'gold');
L('Multiplek 12 mm', 8.4, 10.6, 0, Y0 + 0.1, 0.4, 'gold');
L('Beton decking 2 cm', 11.2, 12.8, 0.375, Y0 + 0.08, 0.375, 'gold');
L('Ø10 jarak 15 cm', 14.0, 16.0, 0, Y0 + 0.12, 0.9, 'gold');
L('Dua arah', 17.0, 19.0, 0.3, Y0 + 0.12, -0.6, 'gold');
L('Ikat kawat bendrat', 19.2, 20.8, 0.6, Y0 + 0.14, 0.6, '');
L('Kaki ayam penahan tulangan atas', 21.2, 22.8, 0.45, Y0 + 0.16, 0.45, 'gold');
L('Tulangan atas Ø10-150', 24.0, 27.0, 0, Y0 + 0.2, 0.9, 'gold');
L('Ikat semua persilangan', 29.0, 30.4, 0.6, Y0 + 0.2, 0.6, '');
L('Tebal 12 cm', 32.6, 34.8, 1.5, Y0 + 0.25, 1.5, 'gold');

// kartu hitungan & ringkasan
const st = document.createElement('style'); st.textContent = `
.calc{position:absolute;left:40px;right:40px;top:1515px;background:#fff;border-radius:30px;padding:20px 32px;box-shadow:0 8px 24px rgba(0,0,0,.22);color:#1d2b3a;font-size:38px;font-weight:700;opacity:0}
.calc .ln{line-height:1.42;white-space:nowrap}.calc .ln b{color:#1f6fb5}.calc .big{font-size:42px;font-weight:900}.calc .big b{color:#c0392b}
.calc .hd{font-size:30px;font-weight:900;color:#fff;background:#1d2b3a;display:inline-block;padding:4px 18px;border-radius:12px;margin-bottom:6px}
#sum{position:absolute;left:40px;right:40px;top:1090px;background:#fff;border-radius:30px;padding:24px 30px;box-shadow:0 8px 24px rgba(0,0,0,.22);color:#1d2b3a;opacity:0}
#sum h3{margin:0 0 10px;font-size:44px;text-align:center}#sum table{width:100%;border-collapse:collapse;font-size:33px;font-weight:800}
#sum td{padding:7px 6px;border-bottom:3px solid #e4e8ec}#sum td.v{text-align:right;color:#1f6fb5;white-space:nowrap}#sum tr.g td{background:#eef3f7;color:#3a6a8f;font-size:30px;padding:6px 10px}
#sum .nt{font-size:25px;color:#5d6b78;margin-top:12px;text-align:center;font-weight:700}`;
document.head.appendChild(st);
const HD = ['Besi & kawat', 'Beton', 'Bekisting & perancah'];
const cards = EV.cards.map(([a, b, lines], ci) => { const d = document.createElement('div'); d.className = 'calc';
  d.innerHTML = `<div class="hd">${HD[ci]}</div>` + lines.map(([, h, c]) => `<div class="ln ${c}">${h}</div>`).join(''); document.body.appendChild(d);
  return { d, a, b, lines: [...d.querySelectorAll('.ln')].map((e, i) => ({ e, t: lines[i][0] })) }; });
document.body.insertAdjacentHTML('beforeend', `<div id="sum"><h3>Kebutuhan Material Dag 3×3 m</h3><table>
<tr class="g"><td colspan="2">Besi & kawat</td></tr><tr><td>Besi Ø10 (12 m)</td><td class="v">± 22 batang</td></tr><tr><td>Kawat bendrat</td><td class="v">± 3 kg</td></tr>
<tr class="g"><td colspan="2">Beton K-225 ± 1,13 m³</td></tr><tr><td>Semen 40 kg</td><td class="v">± 11 sak</td></tr><tr><td>Pasir · Kerikil</td><td class="v">± 0,6 · 0,9 m³</td></tr><tr><td>Air</td><td class="v">± 245 L</td></tr>
<tr class="g"><td colspan="2">Bekisting & perancah</td></tr><tr><td>Multiplek 12 mm</td><td class="v">4 lembar</td></tr><tr><td>Kaso 5/7</td><td class="v">11 batang</td></tr><tr><td>Tiang perancah</td><td class="v">16 batang</td></tr></table>
<div class="nt">*Perkiraan, sudah termasuk cadangan. Ikuti gambar & hitungan struktur.</div></div>`);

C.run(t => {
  const grp = (arr, [a, gap, dur], h) => arr.forEach((m, i) => drop(m, seg(t, a + i * gap, a + i * gap + dur), m.userData.y, h));
  tiang.forEach((m, i) => { const [a, gap, dur] = EV.tiang, k = eio(seg(t, a + i * gap, a + i * gap + dur)); show(m, k); m.scale.y = Math.max(k, 1e-3); m.position.y = m.userData.y * k; });
  grp(suri, EV.suri, 0.8); grp(kaso, EV.kaso, 0.8); grp(ply, EV.ply, 1.0); grp(tepi, EV.tepi, 0.6); grp(decks, EV.deck, 0.5); grp(kaki, EV.kaki, 0.5);
  setLayer(LB.bx, EV.bx, t); setLayer(LB.bz, EV.bz, t); setLayer(LB.tx, EV.tx, t); setLayer(LB.tz, EV.tz, t);
  setTies(TB, EV.tieB, t); setTies(TT, EV.tieT, t);
  const kc = eio(seg(t, EV.cor[0], EV.cor[1])), h = Math.max(0.001, 0.12 * kc); con.scale.y = h; con.position.y = Y0 + h / 2; show(con, kc);
  cards.forEach(c => { c.d.style.opacity = pulse(t, c.a, c.b, .3); c.lines.forEach(l => { const k = seg(t, l.t, l.t + 0.3); l.e.style.opacity = k; l.e.style.transform = `translateX(${(1 - eio(k)) * 40}px)`; }); });
  const ks = seg(t, EV.summary, EV.summary + 0.5); $('sum').style.opacity = ks; $('sum').style.transform = `scale(${lerp(0.85, 1, back(ks))})`;
});
