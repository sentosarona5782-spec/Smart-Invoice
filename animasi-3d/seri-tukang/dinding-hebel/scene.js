// Pasang dinding bata ringan (hebel) 60x20x10. Waktu dari events.json; aturan jadwal blok sama dengan sfx.py.
import { THREE, setup, seg, eio, back, cl, lerp } from '../common.js';
const C = await setup({
  title: 'Pasang Dinding Hebel', sub: 'Bata ringan 60 × 20 × 10 cm', shadow: 2.5,
  steps: [[0, ''], [1.0, '<b>1</b> · Adukan dasar'], [3.3, '<b>2</b> · Baris pertama'], [5.9, '<b>3</b> · Cek waterpass'],
    [7.9, '<b>4</b> · Perekat & susun'], [18.7, '<b>5</b> · Cek tegak'], [21.8, '']],
  cams: [[0, [0, 0.15, 0], 2.2, 0.5, 0.4, 0], [3.2, [0, 0.3, 0], 2.6, 0.4, 0.3, 0], [5.8, [0, 0.35, 0], 1.6, 0.3, 0.45, 0],
    [7.7, [0, 0.55, 0], 3.9, 0.45, 0.25, -0.01], [18.6, [0.3, 0.7, 0], 2.4, 0.15, 0.1, 0], [21.6, [0, 0.6, 0], 4.3, 0.55, 0.3, -0.12]],
});
const { E, scene, mats, M, L, show, box } = C;
box(2.0, 0.15, 0.15, mats.concrete, 0, 0.075, 0); // sloof beton
const mortar = box(1.81, 0.015, 0.11, M(0x8c8c86), 0, 0.1575, 0);
const BH = 0.2, BT = 0.1, J = 0.003, Y0 = 0.165;
const hebelM = M(0xe2dfd6, { roughness: .95 }), edgeM = new THREE.LineBasicMaterial({ color: 0x9a978f });
const rowY = r => Y0 + r * (BH + J) + BH / 2;
const layout = r => r % 2 === 0 ? [[-0.603, 0.6], [0, 0.6], [0.603, 0.6]] : [[-0.7515, 0.3], [-0.3015, 0.6], [0.3015, 0.6], [0.7515, 0.3]];
// jadwal blok (sama dengan sfx.py)
const blocks = [], knocks = [], glues = [];
for (let r = 0; r < E.rows; r++) {
  layout(r).forEach(([x, w], j) => {
    let a, d; if (r === 0) { a = E.row0[j]; d = E.row0_dur; } else { const S = E.row_start + (r - 1) * E.row_gap; a = S + E.glue_dur + 0.2 + j * E.blk_gap; d = E.blk_dur; }
    const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(w - 0.002, BH, BT), hebelM); m.castShadow = m.receiveShadow = true; g.add(m);
    g.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), edgeM)); g.position.set(x, rowY(r), 0); scene.add(g);
    blocks.push({ g, a, d, y: rowY(r) });
    const land = a + d; (r === 0 ? [land + 0.15, land + 0.32] : [land + 0.12]).forEach(k => knocks.push({ k, x, y: rowY(r) + BH / 2 }));
  });
  if (r > 0) { const S = E.row_start + (r - 1) * E.row_gap; glues.push({ m: box(1.8, 0.004, 0.1, M(0x8f8f8a), 0, Y0 + r * (BH + J) - 0.001, 0), a: S }); }
}
// waterpass
function level() { const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.035, 0.025), M(0xf2c230, { metalness: .3, roughness: .5 })); body.castShadow = true; g.add(body);
  const vial = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.016, 0.027), new THREE.MeshStandardMaterial({ color: 0x9be37a, transparent: true, opacity: .8 })); g.add(vial);
  const bub = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); bub.position.z = 0.014; g.add(bub); g.userData.bub = bub; scene.add(g); return g; }
const lvH = level(), lvV = level(); lvV.rotation.z = Math.PI / 2; lvV.rotation.y = 0;
// palu karet
const mallet = new THREE.Group(); { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.11, 16), M(0x1a1a1a, { roughness: .6 })); h.castShadow = true; mallet.add(h);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.3, 8).rotateX(Math.PI / 2), M(0xb07a43)); s.position.set(0, 0.02, 0.16); mallet.add(s); } scene.add(mallet);

L('Adukan dasar · rata air', 1.1, 3.2, 0, 0.3, 0, 'gold');
L('Hebel 60 × 20 × 10 cm', 3.6, 5.8, 0, 0.55, 0);
L('Cek rata · waterpass', 6.1, 7.8, 0, 0.55, 0, 'gold');
L('Perekat instan ± 3 mm', 8.0, 10.4, 0, 0.75, 0, 'gold');
L('Selang-seling ½ blok', 10.6, 13.2, 0.75, 0.95, 0);
L('Ketuk palu karet', 13.4, 16.0, 0, 1.25, 0, 'red');
L('Cek tegak', 18.9, 21.0, 0.3, 1.25, 0, 'gold');
L('1 m² ≈ 8,3 blok hebel', 22.2, 27, 0, 1.35, 0, 'green');

C.run(t => {
  const km = seg(t, E.mortar[0], E.mortar[1]); show(mortar, km); mortar.scale.x = Math.max(km, 1e-3); mortar.position.x = -0.905 * (1 - km);
  for (const b of blocks) { const k = seg(t, b.a, b.a + b.d); b.g.visible = t > b.a; b.g.position.y = b.y + 0.45 * (1 - k * k); }
  for (const g of glues) { const k = seg(t, g.a, g.a + E.glue_dur); show(g.m, k); g.m.scale.x = Math.max(k, 1e-3); g.m.position.x = -0.9 * (1 - k); }
  // waterpass datar di baris pertama
  const [l0, l1] = E.level; lvH.visible = t > l0 && t < l1; lvH.position.set(0, Y0 + BH + 0.0175 + 0.2 * (1 - eio(seg(t, l0, l0 + 0.35))), 0);
  lvH.userData.bub.position.x = lerp(0.022, 0, eio(seg(t, l0 + 0.4, E.level_ding)));
  const [p0, p1] = E.plumb; lvV.visible = t > p0 && t < p1; lvV.position.set(0.3, Y0 + 0.5, BT / 2 + 0.013 + 0.2 * (1 - eio(seg(t, p0, p0 + 0.35))));
  lvV.userData.bub.position.x = lerp(-0.022, 0, eio(seg(t, p0 + 0.4, E.plumb_ding)));
  // palu karet: muncul di sekitar tiap ketukan
  let kn = null; for (const q of knocks) if (Math.abs(t - q.k) < 0.16) kn = q;
  mallet.visible = !!kn; if (kn) { const u = t - kn.k; mallet.position.set(kn.x + 0.05, kn.y + 0.055 + (u < 0 ? -u * 1.1 : u * 0.5), 0); mallet.rotation.x = 0.15; }
});
