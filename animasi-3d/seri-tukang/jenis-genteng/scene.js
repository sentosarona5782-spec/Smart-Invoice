// 4 Jenis Genteng: tanah liat, keramik, beton, metal pasir. Narasi AI (Bayu) + subtitle, tanpa musik & branding.
// Waktu adegan dari events.json; waktu subtitle dari audio/subs.json (hasil ElevenLabs) + offset narasi.
import { THREE, setup, seg, eio, back, cl, lerp, pulse, W, H } from '../common.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const EV = await (await fetch('events.json')).json(), SUBS = await (await fetch('audio/subs.json')).json(), OFF = EV.off, PI = Math.PI;
const SEC = EV.sections;
const DATA = {
  tanah: { name: 'Genteng tanah liat', color: '#b5643c', berat: [3, 'Sedang'], harga: [2, 'Terjangkau'] },
  keramik: { name: 'Genteng keramik', color: '#a8231c', berat: [4, 'Berat'], harga: [4, 'Lebih mahal'] },
  beton: { name: 'Genteng beton', color: '#7d7f80', berat: [5, 'Paling berat'], harga: [3, 'Sedang'] },
  metal: { name: 'Genteng metal pasir', color: '#5a2e22', berat: [1, 'Paling ringan'], harga: [4, 'Cenderung tinggi'] },
};
document.head.insertAdjacentHTML('beforeend', `<style>
 #prog,#done{display:none}
 #step{top:1290px}
 .card{position:absolute;left:50%;top:1395px;transform:translateX(-50%);width:900px;background:rgba(255,255,255,.96);border-radius:26px;padding:18px 34px;
       box-shadow:0 8px 24px rgba(0,0,0,.22);color:#1d2b3a;font-weight:800;font-size:34px;opacity:0}
 .row{display:flex;align-items:center;gap:18px;margin:6px 0}.row .k{width:120px}.row .v{width:330px;white-space:nowrap;text-align:right;color:#3a6a8f}
 .bar{display:flex;gap:8px}.bar i{display:block;width:56px;height:24px;border-radius:7px;background:#d5dce2}.bar i.on{background:var(--c)}
 .note{font-size:22px;font-weight:600;color:#7a8794;text-align:right;margin-top:2px}
 #subt{position:absolute;left:50px;right:50px;top:1710px;transform:translateY(-50%);text-align:center;opacity:0}
 #subt span{display:inline-block;color:#fff;font-size:48px;font-weight:800;line-height:1.3;background:rgba(20,28,38,.85);padding:14px 32px;border-radius:20px}
 #sum{position:absolute;left:50%;top:850px;transform:translate(-50%,-50%);width:960px;display:grid;grid-template-columns:1fr 1fr;gap:22px;opacity:0}
 #sum .c{background:rgba(255,255,255,.97);border-radius:24px;padding:22px 26px;box-shadow:0 8px 24px rgba(0,0,0,.25);color:#1d2b3a}
 #sum .sw{height:70px;border-radius:14px;margin-bottom:12px}
 #sum .n{font-size:38px;font-weight:900}#sum .d{font-size:29px;font-weight:700;color:#3a6a8f;margin-top:6px;line-height:1.35}
 #ask{position:absolute;left:50%;top:1395px;transform:translate(-50%,0);background:#2fa65a;color:#fff;font-size:46px;font-weight:900;padding:20px 44px;border-radius:30px;opacity:0;text-align:center;line-height:1.3;white-space:nowrap;
      box-shadow:0 10px 26px rgba(0,0,0,.25)}
</style>`);
const bar = (n, c) => `<div class="bar" style="--c:${c}">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>`;
document.body.insertAdjacentHTML('beforeend', Object.entries(DATA).map(([k, d]) => `<div class="card" id="card_${k}">
  <div class="row"><span class="k">Berat</span>${bar(d.berat[0], d.color)}<span class="v">${d.berat[1]}</span></div>
  <div class="row"><span class="k">Harga</span>${bar(d.harga[0], d.color)}<span class="v">${d.harga[1]}</span></div>
  <div class="note">*perbandingan relatif, tergantung merek &amp; daerah</div></div>`).join('') +
  `<div id="sum">${Object.values(DATA).map(d => `<div class="c"><div class="sw" style="background:${d.color}"></div><div class="n">${d.name.replace('Genteng ', '')}</div>
   <div class="d">Berat: ${d.berat[1]}<br>Harga: ${d.harga[1]}</div></div>`).join('')}</div>
   <div id="ask">Kamu pilih yang mana?<br>Tulis di komentar!</div><div id="subt"></div><div id="sunI" style="position:absolute;left:150px;top:470px;transform:translate(-50%,-50%);font-size:170px;color:#ffb020;opacity:0;text-shadow:0 0 40px rgba(255,170,0,.8)">☀</div>`);

const C = await setup({
  title: '4 Jenis Genteng', sub: 'Mana yang cocok untuk rumahmu?', shadow: 6, noProg: true,
  steps: [[0, ''], ...SEC.map(([t, k], i) => [t, `<b>${i + 1}</b> · ${DATA[k].name}`]), [EV.summary, '']],
  cams: [[0, [0, 2.3, 0], 12.5, 0.75, 0.28, 0.03], [SEC[0][0] - 0.3, [0, 2.9, 0], 9.0, 0.55, 0.42, 0.015], [SEC[1][0] - 0.3, [0.3, 3.0, 0], 7.6, -0.45, 0.4, 0.02],
    [SEC[2][0] - 0.3, [0, 2.8, 0], 9.0, 0.5, 0.36, 0.015], [EV.reveal[0] - 0.6, [1.4, 2.9, 0.9], 6.2, 0.65, 0.3, 0.01], [SEC[3][0] - 0.3, [0, 2.9, 0], 8.6, -0.55, 0.45, 0.02],
    [EV.summary - 0.4, [0, 2.3, 0], 13.5, 0.5, 0.25, 0.05]],
});
const { scene, cam, renderer, M, mats, box, L, show } = C;
cam.setViewOffset(W, H, 0, 330, W, H);
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35;

// rumah
const wallM = M(0xe8e2d6), Y0 = 2.75, HX = 2.5;
box(5.15, 2.6, 0.15, wallM, 0, 1.3, 1.925); box(5.15, 2.6, 0.15, wallM, 0, 1.3, -1.925);
box(0.15, 2.6, 4.0, wallM, 2.575, 1.3, 0); box(0.15, 2.6, 4.0, wallM, -2.575, 1.3, 0);
for (const z of [1.925, -1.925]) box(5.15, 0.15, 0.16, mats.concrete, 0, 2.675, z);
for (const x of [2.575, -2.575]) box(0.16, 0.15, 4.0, mats.concrete, x, 2.675, 0);
box(0.85, 2.05, 0.03, M(0x6b4423), 0.9, 1.03, 2.0); box(1.1, 0.95, 0.03, M(0x6f8fa8, { roughness: .3, metalness: .2 }), -1.1, 1.55, 2.0);
{ const sh = new THREE.Shape(); sh.moveTo(-1.95, 0); sh.lineTo(1.95, 0); sh.lineTo(0, 1.0); sh.lineTo(-1.95, 0);
  for (const x of [2.65, -2.5]) { const g = new THREE.ExtrudeGeometry(sh, { depth: 0.15, bevelEnabled: false }); g.rotateY(PI / 2); const m = new THREE.Mesh(g, wallM); m.position.set(x - 0.15, Y0, 0); m.castShadow = m.receiveShadow = true; scene.add(m); } }
// bidang atap (frame lokal: x = sepanjang bubungan, y = naik lereng, z = tegak lurus atap)
const A = PI / 6, OV = 2.35, Lr = OV / Math.cos(A), EY = Y0 + 1.95 * Math.tan(A) - OV * Math.tan(A);
function frame(side) { const o = new THREE.Group(); o.rotation.y = side > 0 ? 0 : PI; const f = new THREE.Group(); f.position.set(0, EY, OV); f.rotation.x = -(PI / 2 - A); o.add(f); scene.add(o); return f; }
const FR = { 1: frame(1), '-1': frame(-1) };
// rangka (kaso + reng baja ringan), disorot saat "rangka harus kokoh"
const rangkaM = M(0xc5ccd2, { metalness: .5, roughness: .4, emissive: 0x000000 });
for (const s of [1, -1]) { const f = FR[s];
  for (let x = -2.4; x <= 2.41; x += 0.8) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.04, Lr, 0.075), rangkaM); m.position.set(x, Lr / 2, -0.0375); m.castShadow = true; f.add(m); }
  for (let s2 = 0.05; s2 < Lr - 0.05; s2 += 0.25) { const m = new THREE.Mesh(new THREE.BoxGeometry(2 * HX + 0.3, 0.04, 0.03), rangkaM); m.position.set(0, s2, 0.018); m.castShadow = true; f.add(m); } }
const ridgeY = EY + Lr * Math.sin(A);

// jenis genteng (instanced)
const sandTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#7a7a7a'; g.fillRect(0, 0, 128, 128);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 4000; i++) { const v = 60 + r() * 150 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * 128, r() * 128, 1.5, 1.5); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); return t; })();
const SPEC = {
  tanah: { rows: 11, sp: 0.25, cols: 25, w: 0.2, mat: M(0xb5643c, { roughness: .92 }), tilt: -0.05, z: 0.047,
    parts: [new THREE.BoxGeometry(0.2, 0.28, 0.012), new THREE.CylinderGeometry(0.012, 0.012, 0.28, 8).translate(0.085, 0, 0.01)] },
  keramik: { rows: 11, sp: 0.25, cols: 25, w: 0.2, mat: new THREE.MeshPhysicalMaterial({ color: 0xa8231c, roughness: .18, metalness: .05, clearcoat: 1, clearcoatRoughness: .06 }), tilt: -0.05, z: 0.048,
    parts: [new THREE.BoxGeometry(0.2, 0.28, 0.014), new THREE.CylinderGeometry(0.014, 0.014, 0.28, 10).translate(0.085, 0, 0.011)] },
  beton: { rows: 8, sp: 0.34, cols: 15, w: 0.3334, mat: M(0x7d7f80, { roughness: .95 }), tilt: -0.06, z: 0.056,
    parts: [new THREE.BoxGeometry(0.333, 0.38, 0.022), new THREE.CylinderGeometry(0.026, 0.026, 0.38, 10).translate(-0.08, 0, 0.012), new THREE.CylinderGeometry(0.026, 0.026, 0.38, 10).translate(0.08, 0, 0.012)] },
  metal: { rows: 8, sp: 0.34, cols: 6, w: 0.8334, mat: M(0x5a2e22, { roughness: 1, map: sandTex }), tilt: -0.09, z: 0.045,
    parts: [new THREE.BoxGeometry(0.833, 0.37, 0.006), ...[-0.31, -0.1, 0.1, 0.31].map(x => new THREE.CylinderGeometry(0.02, 0.02, 0.37, 10).translate(x, 0, 0.008))] },
};
const TY = {};
SEC.forEach(([tin, key], i) => { const sp = SPEC[key], tout = i + 1 < SEC.length ? SEC[i + 1][0] : 1e9; const n = 2 * sp.rows * sp.cols;
  const meshes = sp.parts.map(g => { const m = new THREE.InstancedMesh(g, sp.mat, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; });
  const items = []; for (const side of [1, -1]) for (let r = 0; r < sp.rows; r++) for (let c = 0; c < sp.cols; c++) {
    const o = new THREE.Object3D(); o.position.set(-HX + sp.w / 2 + c * sp.w, 0.05 + r * sp.sp + sp.sp * 0.44, sp.z); o.rotation.x = sp.tilt; FR[side].add(o);
    items.push({ o, side, r, c, x: o.position.x, d: r * 0.07 + c * (0.6 / sp.cols) }); }
  TY[key] = { tin, tout, meshes, items, z: sp.z }; });
// nok
const nokM = { tanah: SPEC.tanah.mat, keramik: SPEC.keramik.mat, beton: SPEC.beton.mat, metal: SPEC.metal.mat };
const noks = Object.fromEntries(SEC.map(([, k]) => [k, (() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 2 * HX + 0.1, 20).rotateZ(PI / 2), nokM[k]); m.position.set(0, ridgeY + 0.035, 0); m.castShadow = true; scene.add(m); return m; })()]));
scene.updateMatrixWorld(true);
// lumut di genteng tanah liat
let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const mossG = new THREE.CircleGeometry(0.06, 9); const mossI = new THREE.InstancedMesh(mossG, M(0x5f7a2e, { roughness: 1 }), 60); mossI.frustumCulled = false; scene.add(mossI);
const moss = [...Array(60)].map(() => { const it = TY.tanah.items[(rnd() * TY.tanah.items.length / 2) | 0]; const o = new THREE.Object3D(); o.position.set(it.o.position.x + (rnd() - 0.5) * 0.12, it.o.position.y + (rnd() - 0.5) * 0.15, it.o.position.z + 0.012);
  o.rotation.z = rnd() * 6; o.userData.s = 0.6 + rnd() * 0.9; FR[1].add(o); o.updateMatrixWorld(); return { o, it, a: EV.moss + rnd() * 1.6 }; });
// kilau keramik
const sparkG = new THREE.PlaneGeometry(0.16, 0.16).rotateZ(PI / 4); const sparks = [...Array(9)].map(() => { const m = new THREE.Mesh(sparkG, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }));
  const it = TY.keramik.items[(rnd() * TY.keramik.items.length / 2) | 0]; const p = it.o.position.clone(); p.z += 0.05; FR[1].add(m); m.position.copy(p); m.userData.ph = rnd() * 6; return m; });
// panah beban (beton) & matahari (metal)
const arrowMesh = (color, len = 0.7) => { const g = new THREE.Group(), mm = new THREE.MeshBasicMaterial({ color });
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, len, 12), mm); s.position.y = len / 2 + 0.16; const h = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.32, 16), mm); h.rotation.x = PI; h.position.y = 0.16; g.add(s, h); scene.add(g); return g; };
const heavy = [-1.6, -0.5, 0.6, 1.7].map(x => { const a = arrowMesh(0xe0392b); a.userData.x = x; return a; });
const sun = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffc53a })); sun.position.set(-2.2, 7.2, 4.5); scene.add(sun);
const rays = [-1.2, 0.2, 1.6].map(x => { const a = arrowMesh(0xff7a1a, 0.9); a.userData.x = x; return a; });

// label
L('Klasik', 10.2, 12.9, -0.8, 3.3, 1.2, 'gold');
L('Mudah berlumut', 13.6, 17.0, -1.2, 3.0, 1.7, 'red');
L('Dilapisi glasir', 19.6, 22.0, 0, 3.4, 1.0, 'gold');
L('Warna awet & mengkilap', 22.0, 24.3, 0.4, 3.1, 1.5, 'green');
L('Lebih mahal', 24.4, 27.4, 0, 3.6, 0.6, 'red');
L('Lebih murah dari keramik', 29.3, 31.8, 0, 3.4, 1.0, 'green');
L('Paling berat', 31.9, 34.0, 0, 4.6, 0.6, 'red');
L('Rangka harus kokoh', 34.0, 36.4, 1.6, 3.2, 1.3, 'gold');
L('Paling ringan', 38.6, 40.6, 0, 3.6, 0.8, 'green');
L('Tidak mudah pecah', 40.4, 41.9, 0.5, 3.1, 1.5);
L('Lapisan pasir bantu redam panas', 41.6, 44.3, 0, 3.5, 1.0, 'gold');
L('Harga cenderung lebih tinggi', 44.4, 46.8, 0, 3.6, 0.6, 'red');

const Z = new THREE.Matrix4().makeScale(0, 0, 0), tmp = new THREE.Matrix4();
const $ = id => document.getElementById(id);
C.run(t => {
  for (const [key, T] of Object.entries(TY)) {
    const reveal = key === 'beton' ? pulse(t, EV.reveal[0], EV.reveal[1], 0.4) : 0;
    T.items.forEach((it, i) => {
      let k = seg(t, T.tin + it.d, T.tin + it.d + 0.3) * (1 - seg(t, T.tout + it.d * 0.4, T.tout + it.d * 0.4 + 0.2));
      if (reveal && it.side === 1 && it.x > 0.9) k *= 1 - reveal;
      if (k <= 0.001) tmp.copy(Z); else { it.o.position.z = T.z + 0.35 * (1 - k) * (1 - k); it.o.scale.setScalar(lerp(0.7, 1, back(k))); it.o.updateMatrixWorld(); tmp.copy(it.o.matrixWorld); }
      for (const m of T.meshes) m.setMatrixAt(i, tmp);
    });
    T.meshes.forEach(m => m.instanceMatrix.needsUpdate = true);
    const kn = seg(t, T.tin + 1.0, T.tin + 1.3) * (1 - seg(t, T.tout, T.tout + 0.2)); show(noks[key], kn); noks[key].position.y = ridgeY + 0.035 + 0.5 * (1 - kn);
  }
  const tk = seg(t, TY.tanah.tin, TY.tanah.tin + 1) * (1 - seg(t, TY.tanah.tout, TY.tanah.tout + 0.3));
  moss.forEach(({ o, a }, i) => { const k = seg(t, a, a + 0.4) * tk; if (k <= 0.001) mossI.setMatrixAt(i, Z); else { o.scale.setScalar(o.userData.s * k); o.updateMatrixWorld(); mossI.setMatrixAt(i, o.matrixWorld); } });
  mossI.instanceMatrix.needsUpdate = true;
  sparks.forEach(m => { const k = pulse(t, EV.sparkle[0], EV.sparkle[1], 0.3) * Math.max(0, Math.sin(t * 7 + m.userData.ph)); m.visible = k > 0.02; m.scale.setScalar(k); m.material.opacity = k; });
  const kh = pulse(t, EV.heavy[0], EV.heavy[1], 0.3); heavy.forEach((a, i) => { a.visible = kh > 0.01; a.scale.setScalar(Math.max(kh, 1e-3)); a.position.set(a.userData.x, ridgeY - 0.45 + 0.15 * Math.abs(Math.sin(t * 6 + i)), 0.95); });
  const rg = pulse(t, EV.reveal[0], EV.reveal[1], 0.4); rangkaM.emissive.setRGB(0.55 * rg * (0.6 + 0.4 * Math.sin(t * 8)), 0.4 * rg * (0.6 + 0.4 * Math.sin(t * 8)), 0);
  const ks = pulse(t, EV.sun[0], EV.sun[1], 0.4); $('sunI').style.opacity = ks; $('sunI').style.transform = `translate(-50%,-50%) rotate(${t * 20}deg) scale(${0.6 + 0.4 * ks})`; sun.visible = false; sun.scale.setScalar(Math.max(ks, 1e-3));
  rays.forEach((a, i) => { const ph = ((t - EV.sun[0]) * 0.8 + i * 0.33) % 1; a.visible = false; const hit = new THREE.Vector3(a.userData.x, ridgeY - 0.5, 1.0), from = sun.position;
    if (ph < 0.5) { const p = from.clone().lerp(hit, ph / 0.5); a.position.copy(p); a.lookAt(from); a.rotateX(-PI / 2); }
    else { const out = hit.clone().add(new THREE.Vector3(1.5, 2.5, 2.2)); const p = hit.clone().lerp(out, (ph - 0.5) / 0.5); a.position.copy(p); a.lookAt(hit); a.rotateX(-PI / 2); }
    a.scale.setScalar(Math.max(ks, 1e-3)); });
  // kartu batang per jenis
  SEC.forEach(([tin, key], i) => { const tout = i + 1 < SEC.length ? SEC[i + 1][0] : EV.summary; const k = pulse(t, tin + 1.2, tout - 0.1, 0.35); const el = $('card_' + key);
    el.style.opacity = k; el.style.transform = `translateX(-50%) translateY(${(1 - k) * 30}px)`; });
  const km = seg(t, EV.summary, EV.summary + 0.5); $('sum').style.opacity = km; $('sum').style.transform = `translate(-50%,-50%) scale(${lerp(0.8, 1, back(km))})`;
  const ka = seg(t, EV.comment, EV.comment + 0.4); $('ask').style.opacity = ka; $('ask').style.transform = `translate(-50%,0) scale(${lerp(0.7, 1, back(ka))})`;
  // subtitle
  let txt = '', so = 0; SUBS.forEach(([a, b, s], i) => { const nxt = i + 1 < SUBS.length ? SUBS[i + 1][0] : 1e9; if (t >= a + OFF - 0.05 && t < Math.min(b + OFF + 0.35, nxt + OFF - 0.05)) { txt = s; so = Math.min(seg(t, a + OFF - 0.05, a + OFF + 0.1), 1); } });
  const st = $('subt'); if (st.textContent !== txt) st.innerHTML = txt ? `<span>${txt}</span>` : ''; st.style.opacity = txt ? so : 0;
});
