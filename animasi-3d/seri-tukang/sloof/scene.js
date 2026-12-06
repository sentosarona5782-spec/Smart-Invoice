// Merakit besi sloof 15x15, 4 Ø10, sengkang Ø8-15. Waktu dari events.json (sama dengan sfx.py).
import { THREE, setup, seg, eio, back, cl } from '../common.js';
const C = await setup({
  title: 'Merakit Besi Sloof', sub: '15 × 15 cm · 4 Ø10 · sengkang Ø8-15', shadow: 3,
  steps: [[0, ''], [1.0, '<b>1</b> · Pasang ganjal beton'], [3.0, '<b>2</b> · Besi utama 4 Ø10'], [7.6, '<b>3</b> · Pasang sengkang Ø8'],
    [15.3, '<b>4</b> · Ikat kawat bendrat'], [19.8, '<b>5</b> · Sambungan overlap'], [25.4, '']],
  cams: [[0, [0, 0.05, 0], 3.0, 0.9, 0.5, 0], [2.9, [0, 0.1, 0], 3.3, 0.85, 0.42, 0.01], [7.5, [-0.3, 0.1, 0], 1.6, 0.6, 0.35, 0.03],
    [15.2, [0, 0.1, 0], 1.2, 0.5, 0.45, 0.04], [19.7, [1.0, 0.1, 0], 1.8, 1.1, 0.4, 0.02], [25.2, [0.4, 0.1, 0], 3.6, 0.95, 0.5, -0.09]],
});
const { E, scene, mats, tube, rrect, L, show, box } = C;
const Y = 0.10, B = 0.038;
// ganjal beton
const DX = [-0.9, -0.3, 0.3, 0.9];
const decks = DX.map(x => box(0.06, 0.05, 0.12, mats.concrete, x, 0.025, 0));
// besi utama
const barPos = [[Y - B, -B], [Y - B, B], [Y + B, -B], [Y + B, B]];
const bars = barPos.map(([y, z]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 2.4, 8).rotateZ(Math.PI / 2), mats.steel); m.castShadow = true; m.position.set(0, y, z); scene.add(m); return m; });
// sengkang
const NS = E.stirrups[2], SX = [...Array(NS)].map((_, i) => -1.125 + 0.15 * i);
const stir = SX.map(x => { const p = rrect(0.092, 0.092, 0.012, 6, 0.03); const m = tube(p.map(([u, v], j) => new THREE.Vector3(x + (j >= p.length - 2 ? 0.009 : 0), Y + v, u)), 0.004, 120); scene.add(m); return m; });
// ikatan kawat
const tieG = new THREE.SphereGeometry(0.008, 10, 8); const ties = [];
for (const x of SX) for (const [sy, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const m = new THREE.Mesh(tieG, mats.tie); m.position.set(x, Y + sy * 0.042, sz * 0.042); scene.add(m); ties.push(m); }
// sambungan overlap 40 cm
const laps = barPos.map(([y, z]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 1.6, 8).rotateZ(Math.PI / 2), mats.steel); m.castShadow = true; m.position.set(1.6, y, z - Math.sign(z) * 0.011); scene.add(m); return m; });
const lapTies = []; for (const x of [0.85, 1.0, 1.15]) for (const [y, z] of barPos) { const m = new THREE.Mesh(tieG, mats.tie); m.scale.setScalar(1.1); m.position.set(x, y, z - Math.sign(z) * 0.0055); scene.add(m); lapTies.push(m); }
const hl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.14), new THREE.MeshBasicMaterial({ color: 0xffc94a, transparent: true, opacity: 0, depthWrite: false })); hl.position.set(1.0, Y, 0); scene.add(hl);

L('Ganjal beton', 1.2, 3.0, 0.3, 0.12, 0, 'gold');
L('Besi utama 4 Ø10', 3.4, 7.4, -0.6, 0.22, 0);
L('Sengkang 10 × 10 cm', 8.0, 10.8, -1.125, 0.24, 0, 'gold');
L('Jarak 15 cm', 11.0, 14.8, 0.075, 0.22, 0);
L('Ikat kawat bendrat', 15.6, 19.4, 0, 0.22, 0, 'red');
L('Overlap 40 cm (40 × Ø)', 22.3, 25.3, 1.0, 0.25, 0, 'gold');
L('Sloof 15 × 15 · 4 Ø10 · Ø8-15', 25.8, 30, 0.4, 0.35, 0, 'green');

C.run(t => {
  decks.forEach((m, i) => { const a = E.deck[i], k = seg(t, a, a + E.deck_dur); show(m, k); m.position.y = 0.025 + 0.4 * (1 - k * k); });
  bars.forEach((m, i) => { const a = E.bars[i], k = eio(seg(t, a, a + E.bar_dur)); show(m, k); m.position.x = -3.4 * (1 - k); });
  stir.forEach((m, i) => { const a = E.stirrups[0] + i * E.stirrups[1], k = back(seg(t, a, a + 0.3)); show(m, k); m.position.y = (1 - k) * 0.25; });
  ties.forEach((m, i) => { const a = E.ties[0] + i * E.ties[1], k = back(seg(t, a, a + 0.2)); show(m, k); m.scale.setScalar(Math.max(k, 1e-3)); });
  laps.forEach((m, i) => { const a = E.lap[i], k = eio(seg(t, a, a + E.lap_dur)); show(m, k); m.position.x = 1.6 + 2.6 * (1 - k); });
  lapTies.forEach((m, i) => { const a = E.lapties[0] + i * E.lapties[1], k = back(seg(t, a, a + 0.2)); show(m, k); m.scale.setScalar(1.1 * Math.max(k, 1e-3)); });
  hl.material.opacity = 0.3 * Math.min(seg(t, 22.2, 22.6), 1 - seg(t, 25.0, 25.5));
});
