// Benar vs Salah: pondasi cakar ayam. Layar terbagi: atas = SALAH, bawah = BENAR.
// Tiga babak: besi menempel tanah · tanpa lantai kerja · besi kolom tanpa kaki. Waktu dari events.json (sama dengan sfx.py).
import { THREE, setup, seg, eio, back, cl, lerp, pulse, W, H } from '../common.js';
const EV = await (await fetch('events.json')).json(), R = EV.rel, PH = EV.phases, PL = 15;
document.head.insertAdjacentHTML('beforeend', `<style>
 #step{top:1090px;transform:translate(-50%,-50%);font-size:44px;padding:16px 42px;z-index:5;box-shadow:0 6px 18px rgba(0,0,0,.3)}
 #prog,#done{display:none} #top{padding-top:60px}
 #divider{position:absolute;left:0;right:0;top:1070px;height:40px;background:#1d2b3a}
 .tag{position:absolute;left:28px;font-size:42px;font-weight:900;color:#fff;padding:10px 28px;border-radius:18px;box-shadow:0 4px 12px rgba(0,0,0,.25)}
 .stamp{position:absolute;right:50px;width:170px;height:170px;border-radius:50%;color:#fff;font-size:120px;font-weight:900;line-height:170px;text-align:center;
        border:8px solid #fff;box-shadow:0 8px 24px rgba(0,0,0,.35);opacity:0}
 #sum{position:absolute;left:50%;top:1090px;transform:translate(-50%,-50%);background:#fff;border-radius:34px;padding:40px 56px;box-shadow:0 14px 40px rgba(0,0,0,.35);
      opacity:0;color:#1d2b3a;font-size:46px;font-weight:800;line-height:1.55;white-space:nowrap;z-index:6}
 #sum h2{margin:0 0 12px;font-size:58px;color:#2fa65a}
</style>`);
document.body.insertAdjacentHTML('beforeend', `<div id="divider"></div>
 <div class="tag" style="top:280px;background:#e0392b">✘ SALAH</div><div class="tag" style="top:1130px;background:#2fa65a">✔ BENAR</div>
 <div class="stamp" id="stT" style="top:300px;background:#e0392b">✘</div><div class="stamp" id="stB" style="top:1150px;background:#2fa65a">✔</div>
 <div id="sum"><h2>✔ Pondasi kuat &amp; awet</h2>1 · Besi diganjal beton decking<br>2 · Pasir + lantai kerja dulu<br>3 · Kaki besi kolom ditekuk &amp; diikat</div>`);

const TOPV = { y0: 260, h: 810 }, BOTV = { y0: 1110, h: 810 };
const C = await setup({
  title: 'Benar vs Salah', sub: 'Pondasi cakar ayam', shadow: 7, noProg: true,
  steps: [[0, ''], [PH[0], '<b>1/3</b> · Besi menempel tanah'], [PH[1], '<b>2/3</b> · Tanpa lantai kerja'], [PH[2], '<b>3/3</b> · Besi kolom tanpa kaki'], [EV.done, '']],
  cams: [[0, [0, 0, 0], 1, 0, 0, 0]], render: t => renderViews(t),
});
const { scene, renderer, floor, mats, M, rrect, tube, drawK, show, L } = C;
floor.visible = false; scene.background = new THREE.Color(0xdfe6ec);
// dua kanvas terpisah (atas = SALAH, bawah = BENAR)
renderer.setSize(W, TOPV.h); renderer.domElement.style.top = TOPV.y0 + 'px';
const r2 = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r2.setPixelRatio(1); r2.setSize(W, BOTV.h);
r2.shadowMap.enabled = true; r2.shadowMap.type = THREE.PCFSoftShadowMap; r2.domElement.style.top = BOTV.y0 + 'px'; document.body.prepend(r2.domElement);
TOPV.cam = new THREE.PerspectiveCamera(36, W / TOPV.h, 0.05, 50); BOTV.cam = new THREE.PerspectiveCamera(36, W / BOTV.h, 0.05, 50);
const SIDES = [{ x0: -5, v: TOPV }, { x0: 5, v: BOTV }];
const CFG = [[{ sand: 0, lk: 0, deck: 0 }, { sand: 1, lk: 1, deck: 1 }], [{ sand: 0, lk: 0, deck: 1 }, { sand: 1, lk: 1, deck: 1 }],
  [{ sand: 1, lk: 1, deck: 1, col: 'lurus' }, { sand: 1, lk: 1, deck: 1, col: 'kaki' }]];
const STEEL = new THREE.Color(0x4d545b), RUST = new THREE.Color(0x8a4a22), SOIL = new THREE.Color(0x7a5638), WET = new THREE.Color(0x45301f);
let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function buildSide(S) {
  const g = new THREE.Group(); g.position.x = S.x0; scene.add(g);
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  S.soilM = M(0x7a5638, { roughness: 1 });
  add(new THREE.BoxGeometry(1.05, 0.6, 1.85), S.soilM, -0.975, -0.3, -0.575); add(new THREE.BoxGeometry(1.05, 0.6, 1.85), S.soilM, 0.975, -0.3, -0.575);
  add(new THREE.BoxGeometry(0.9, 0.6, 1.05), S.soilM, 0, -0.3, -0.975); add(new THREE.BoxGeometry(3.0, 0.6, 1.85), S.soilM, 0, -0.9, -0.575);
  add(new THREE.BoxGeometry(3.0, 0.03, 1.85), M(0x5f7d3a), 0, 0.015, -0.575).scale.set(1, 1, 1); // rumput tipis di permukaan
  g.children[g.children.length - 1].geometry = new THREE.BoxGeometry(1.05, 0.03, 1.85); g.children[g.children.length - 1].position.set(-0.975, 0.015, -0.575);
  add(new THREE.BoxGeometry(1.05, 0.03, 1.85), M(0x5f7d3a), 0.975, 0.015, -0.575);
  S.sand = add(new THREE.BoxGeometry(0.9, 0.05, 0.8), M(0xd9c48f, { roughness: 1 }), 0, -0.575, -0.05);
  S.lk = add(new THREE.BoxGeometry(0.9, 0.05, 0.8), M(0x9b9b96), 0, -0.525, -0.05);
  S.decks = [[-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2]].map(([x, z]) => add(new THREE.BoxGeometry(0.05, 0.05, 0.05), M(0x8d8d88), x, 0, z));
  // rangka 60x60x20 (5 + 5 kotak)
  S.sm = mats.steel.clone(); S.cage = new THREE.Group(); g.add(S.cage);
  const POS = [-0.288, -0.144, 0, 0.144, 0.288];
  for (const z of POS) { const p = rrect(0.6, 0.2, 0.03); S.cage.add(tube(p.map(([u, v], j) => new THREE.Vector3(u, 0.1 + v, z + (j >= p.length - 2 ? 0.013 : 0))), 0.006, 200, S.sm)); }
  for (const x of POS) { const p = rrect(0.6, 0.176, 0.03); S.cage.add(tube(p.map(([u, v], j) => new THREE.Vector3(x + (j >= p.length - 2 ? 0.013 : 0), 0.1 + v, u)), 0.006, 200, S.sm)); }
  // beton (tembus pandang agar besi terlihat)
  S.concM = new THREE.MeshStandardMaterial({ color: 0xa9a9a4, roughness: .95, transparent: true, opacity: .55, depthWrite: false });
  S.conc = add(new THREE.BoxGeometry(0.7, 1, 0.7), S.concM, 0, 0, 0); S.conc.castShadow = false;
  // efek kerusakan di muka depan beton
  S.fx = new THREE.Group(); g.add(S.fx);
  const crackM = M(0x2a2420); S.cracks = [[[-0.2, 0], [-0.17, 0.06], [-0.21, 0.12], [-0.16, 0.19], [-0.19, 0.25], [-0.15, 0.3]], [[0.1, 0], [0.14, 0.07], [0.11, 0.13], [0.16, 0.2], [0.13, 0.24]],
    [[-0.35, 0.05], [-0.25, 0.07], [-0.12, 0.04], [0, 0.08], [0.12, 0.05], [0.3, 0.07], [0.35, 0.06]]]
    .map(pts => { const m = tube(pts.map(([x, y]) => new THREE.Vector3(x, y, 0.356)), 0.0045, 80, crackM); S.fx.add(m); return m; });
  const rustM = M(0x9a4b1e); S.rust = [...Array(9)].map((_, i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.012 + 0.012 * rnd(), 12), rustM); m.position.set(-0.29 + 0.072 * i, 0.012 + 0.02 * rnd(), 0.357); S.fx.add(m); return m; });
  const pockM = M(0x55544f); S.pocks = [...Array(34)].map(() => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.006 + 0.012 * rnd(), 10), pockM); m.position.set(-0.32 + 0.64 * rnd(), 0.02 + 0.26 * rnd(), 0.357); S.fx.add(m); return m; });
  // besi kolom: lurus (salah) & dengan kaki (benar)
  S.colPivot = new THREE.Group(); g.add(S.colPivot);
  const mkCol = feet => { const c = new THREE.Group();
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const bx = sx * 0.05, bz = sz * 0.05, pts = [];
      if (feet) { const f = 0.3 / Math.SQRT2; pts.push(new THREE.Vector3(bx + sx * f, 0.024, bz + sz * f), new THREE.Vector3(bx + sx * f * 0.5, 0.024, bz + sz * f * 0.5), new THREE.Vector3(bx + sx * 0.02, 0.024, bz + sz * 0.02), new THREE.Vector3(bx, 0.05, bz)); }
      else pts.push(new THREE.Vector3(bx, 0.17, bz), new THREE.Vector3(bx, 0.2, bz));
      for (let y = 0.4; y <= 1.31; y += 0.3) pts.push(new THREE.Vector3(bx, y, bz)); c.add(tube(pts, 0.0062, 160, S.sm)); }
    for (let y = 0.35; y <= 1.26; y += 0.15) { const p = rrect(0.12, 0.12, 0.015, 6, 0.03); c.add(tube(p.map(([u, v], j) => new THREE.Vector3(u, y + (j >= p.length - 2 ? 0.008 : 0), v)), 0.0045, 100, S.sm)); }
    S.colPivot.add(c); return c; };
  S.colL = mkCol(false); S.colK = mkCol(true);
  // panah beban
  const am = new THREE.MeshBasicMaterial({ color: 0xe0392b }); S.arrow = new THREE.Group();
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 12).rotateZ(Math.PI / 2), am); sh.position.x = -0.15; const hd = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.1, 14).rotateZ(-Math.PI / 2), am); hd.position.x = 0.04;
  S.arrow.add(sh, hd); g.add(S.arrow);
}
SIDES.forEach(buildSide);

// label
const LP = (i, s, txt, a, b, x, y, z, cls) => L(txt, PH[i] + a, PH[i] + b, SIDES[s].x0 + x, y, z, cls, SIDES[s].v);
LP(0, 0, 'Besi langsung di atas tanah', 2.6, 6.0, 0, -0.45, 0.35, 'gold'); LP(0, 0, 'Lembap → besi berkarat → beton retak', 6.4, 14.6, 0, -0.05, 0.35, 'red');
LP(0, 1, 'Pasir + lantai kerja', 0.6, 2.4, 0, -0.45, 0.35, 'gold'); LP(0, 1, 'Diganjal beton decking', 2.0, 5.5, 0, -0.45, 0.35, 'gold'); LP(0, 1, 'Besi terbungkus selimut beton', 10.5, 14.6, 0, -0.05, 0.35, 'green');
LP(1, 0, 'Tanpa lantai kerja', 1.0, 5.6, 0, -0.5, 0.35, 'gold'); LP(1, 0, 'Air semen diserap tanah → beton keropos', 6.4, 14.6, 0, -0.05, 0.35, 'red');
LP(1, 1, 'Pasir + lantai kerja', 0.6, 5.6, 0, -0.45, 0.35, 'gold'); LP(1, 1, 'Beton padat & rata', 10.5, 14.6, 0, -0.05, 0.35, 'green');
LP(2, 0, 'Besi kolom lurus, tanpa kaki', 3.2, 6.2, 0.1, 0.3, 0.1, 'gold'); LP(2, 0, 'Mudah goyang & tercabut', 7.4, 14.6, 0.1, 0.5, 0.1, 'red');
LP(2, 1, 'Kaki ditekuk & diikat ke rangka', 3.2, 6.2, 0.2, -0.45, 0.35, 'gold'); LP(2, 1, 'Kolom terkunci kuat', 10.5, 14.6, 0.1, 0.5, 0.1, 'green');
for (const s of [0, 1]) LP(2, s, 'Beban / guncangan', 6.3, 9.1, -0.35, 0.9, 0, '');

function placeCam(cam, x0, t) {
  const k = eio(seg(t, PH[2], PH[2] + 1)), ke = eio(seg(t, EV.done - 0.6, EV.done + 0.6));
  const ty = lerp(lerp(-0.35, 0.15, k), 0.0, ke), d = lerp(lerp(2.35, 3.3, k), 3.8, ke), az = 0.42 + 0.004 * t, el = lerp(0.3, 0.22, k);
  cam.position.set(x0 + d * Math.cos(el) * Math.sin(az), ty + d * Math.sin(el), d * Math.cos(el) * Math.cos(az)); cam.lookAt(x0, ty, 0); cam.updateMatrixWorld();
}
function renderViews(t) {
  placeCam(TOPV.cam, SIDES[0].x0, t); placeCam(BOTV.cam, SIDES[1].x0, t);
  renderer.render(scene, TOPV.cam); r2.render(scene, BOTV.cam);
}

C.run(t => {
  const pre = t < PH[0], pi = t < PH[1] ? 0 : t < PH[2] ? 1 : 2, u = t - PH[pi], end = t > EV.done;
  SIDES.forEach((S, s) => {
    const cfg = CFG[pi][s], bottom = cfg.lk ? -0.5 : -0.6, gap = cfg.deck ? 0.05 : 0, act = !pre && !end;
    const ks = cfg.sand && act ? eio(seg(u, R.sand, R.sand + 0.35)) : (end ? 1 : 0); show(S.sand, ks); S.sand.scale.y = Math.max(ks, 1e-3); S.sand.position.y = -0.6 + 0.025 * ks;
    const kl = cfg.lk && act ? eio(seg(u, R.lk, R.lk + 0.35)) : (end ? 1 : 0); show(S.lk, kl); S.lk.scale.y = Math.max(kl, 1e-3); S.lk.position.y = -0.55 + 0.025 * kl;
    S.decks.forEach((m, i) => { const k = (cfg.deck && act) ? back(seg(u, R.deck + i * R.deck_gap, R.deck + i * R.deck_gap + 0.25)) : (end ? 1 : 0); show(m, k); m.scale.setScalar(Math.max(k, 1e-3)); m.position.y = (end ? -0.5 : bottom) + 0.025; });
    const kc = act ? seg(u, R.cage[0], R.cage[1]) : (end ? 1 : 0); S.cage.visible = kc > 0.002; const cy = end ? -0.45 : bottom + gap; S.cage.position.y = cy + 0.7 * (1 - kc * kc);
    const lvl = act ? 0.3 * seg(u, R.pour[0], R.pour[1]) : (end ? 0.3 : 0); show(S.conc, lvl); S.conc.scale.y = Math.max(lvl, 1e-3); S.conc.position.y = (end ? -0.5 : bottom) + lvl / 2;
    S.fx.position.y = bottom;
    const kq = act ? seg(u, R.cons[0], R.cons[1]) : 0;
    // babak 1: karat + retak (hanya sisi salah)
    const b1 = pi === 0 && s === 0 && act; S.sm.color.copy(STEEL).lerp(RUST, b1 ? 0.85 * kq : 0);
    S.cracks.forEach((m, i) => drawK(m, b1 ? seg(u, R.cons[0] + 0.6 + i * 0.5, R.cons[0] + 1.6 + i * 0.5) : 0));
    S.rust.forEach((m, i) => { const k = b1 ? seg(u, R.cons[0] + 0.3 + i * 0.12, R.cons[0] + 0.8 + i * 0.12) : 0; show(m, k); m.scale.setScalar(Math.max(k, 1e-3)); });
    // babak 2: tanah basah + beton keropos (hanya sisi salah)
    const b2 = pi === 1 && s === 0 && act; S.soilM.color.copy(SOIL).lerp(WET, b2 ? Math.min(kq * 1.5, 1) : 0);
    S.pocks.forEach((m, i) => { const k = b2 ? seg(u, R.cons[0] + 0.5 + i * 0.06, R.cons[0] + 0.9 + i * 0.06) : 0; show(m, k); m.scale.setScalar(Math.max(k, 1e-3)); });
    // babak 3: besi kolom + panah beban
    const b3 = pi === 2 && act; S.colL.visible = b3 && cfg.col === 'lurus'; S.colK.visible = (b3 && cfg.col === 'kaki') || end;
    const kk = b3 ? seg(u, R.col[0], R.col[1]) : 1; S.colPivot.position.set(0, (end ? -0.45 : cy) + 0.9 * (1 - kk * kk), 0);
    const ka = b3 ? pulse(u, R.cons[0], R.cons[1] + 0.2, 0.3) : 0; S.arrow.visible = ka > 0.01; S.arrow.position.set(-0.5 + 0.08 * eio(seg(u, R.cons[0], R.cons[0] + 0.8)), 0.75, 0);
    S.arrow.scale.setScalar(Math.max(ka, 1e-3));
    if (b3 && s === 0) { const kp = eio(seg(u, R.cons[0] + 0.7, R.cons[1])); S.colPivot.rotation.z = -0.42 * kp; S.colPivot.position.y += 0.14 * kp; S.colPivot.position.x = 0.12 * kp; }
    else if (b3) { const w = Math.max(0, u - R.cons[0] - 0.7); S.colPivot.rotation.z = -0.04 * Math.exp(-2.5 * w) * Math.sin(9 * w) * (u > R.cons[0] + 0.7 ? 1 : 0); S.colPivot.position.x = 0; }
    else { S.colPivot.rotation.z = 0; S.colPivot.position.x = 0; }
  });
  // stempel salah / benar
  const st = (id, a) => { const el = document.getElementById(id); let k = 0; if (!(t < PH[0]) && t < EV.done) { const u = t - PH[t < PH[1] ? 0 : t < PH[2] ? 1 : 2]; k = pulse(u, a, PL - 0.3, 0.25); }
    el.style.opacity = k; el.style.transform = `scale(${lerp(2, 1, back(cl(k)))}) rotate(${-12 * (1 - k)}deg)`; };
  st('stT', R.buzz); st('stB', R.ding);
  document.querySelectorAll('.tag').forEach(e => e.style.opacity = 1 - seg(t, EV.done - 0.3, EV.done + 0.2));
  const ks = seg(t, EV.done, EV.done + 0.4); const sum = document.getElementById('sum'); sum.style.opacity = ks; sum.style.transform = `translate(-50%,-50%) scale(${lerp(0.7, 1, back(ks))})`;
});
