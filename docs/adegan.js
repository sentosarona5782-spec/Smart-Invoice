// Mesin adegan 3D: bahan, tokoh, tujuh tempat, waktu, dan kamera. Satuan meter, y ke atas.
import * as T from './lib/three.module.min.js';
const PI = Math.PI, V = (x, y, z) => new T.Vector3(x, y, z);
const cl = x => Math.max(0, Math.min(1, x)), ez = x => { x = cl(x); return x * x * (3 - 2 * x); };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export const TEMPAT = { langit: 'Langit malam', masjid: 'Masjid', kabah: "Ka'bah", sholat: 'Dalam masjid', quran: "Al-Qur'an", kampung: 'Kampung', gurun: 'Gurun' };
export const WAKTU = { fajar: 'Fajar', siang: 'Siang', senja: 'Senja', malam: 'Malam' };
export const TOKOH = { tanpa: 'Tanpa tokoh', putra: 'Anak laki-laki', putri: 'Anak perempuan', ayah: 'Ayah dan anak', ibu: 'Ibu dan anak', pria: 'Pria dewasa', wanita: 'Wanita dewasa' };
export const KAMERA = { dekat: 'Mendekat', putar: 'Mengitari', naik: 'Naik perlahan' };

const JAM = {
  fajar: { atas: '#3a5f9e', bawah: '#ffc9a3', sun: '#ffc59a', si: 2.2, h1: '#b9c9ee', h2: '#7b6a6a', hi: 1.25, p: [-9, 7, 9], bintang: .35, bulan: 1, lampu: .7 },
  siang: { atas: '#3f9ddd', bawah: '#d3efff', sun: '#fff1d6', si: 3.1, h1: '#dff1ff', h2: '#a4906c', hi: 1.6, p: [8, 14, 9], bintang: 0, bulan: 0, lampu: .15 },
  senja: { atas: '#5a4a96', bawah: '#ff9c5b', sun: '#ffa45e', si: 2.7, h1: '#e3b9cf', h2: '#7c5548', hi: 1.15, p: [10, 6, 8], bintang: .2, bulan: 1, lampu: .8 },
  malam: { atas: '#08163f', bawah: '#2f5b94', sun: '#a9c4ff', si: 1.5, h1: '#6d8fd0', h2: '#33405c', hi: 1.15, p: [-7, 12, 9], bintang: 1, bulan: 1, lampu: 1 },
};

export function buatMesin(kanvas) {
  const R = new T.WebGLRenderer({ canvas: kanvas, antialias: true, preserveDrawingBuffer: true });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
  const S = new T.Scene(), cam = new T.PerspectiveCamera(40, 9 / 16, .1, 400);
  S.fog = new T.Fog('#fff', 40, 170);
  const hemi = new T.HemisphereLight(), sun = new T.DirectionalLight();
  sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
  const isi = new T.DirectionalLight('#fff1df', .6); S.add(hemi, sun, sun.target, isi, isi.target); // cahaya isi dari arah kamera agar wajah terlihat

  // ---------- bahan ----------
  const tex = (n, fn, rep = 1) => {
    const c = document.createElement('canvas'); c.width = c.height = n; fn(c.getContext('2d'), n);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  };
  const bintik = (dasar, warna, k, r) => (c, n) => {
    c.fillStyle = dasar; c.fillRect(0, 0, n, n);
    for (let i = 0; i < k; i++) { c.fillStyle = warna[rnd() * warna.length | 0]; c.globalAlpha = .12 + rnd() * .25; const s = r * (.4 + rnd()); c.beginPath(); c.ellipse(rnd() * n, rnd() * n, s, s * .6, rnd() * 3, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  };
  // Pola bintang delapan
  const pola = (dasar, isi, garis) => (c, n) => {
    c.fillStyle = dasar; c.fillRect(0, 0, n, n); const m = n / 2, r = n * .34;
    for (const [x, y, f] of [[m, m, 1], [0, 0, .55], [n, 0, .55], [0, n, .55], [n, n, .55]]) {
      c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * PI / 8, q = (i % 2 ? .765 : 1) * r * f; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
      c.closePath(); c.fillStyle = isi; c.fill(); c.lineWidth = n * .018; c.strokeStyle = garis; c.stroke();
    }
    c.lineWidth = n * .012; c.strokeRect(0, 0, n, n);
  };
  const mat = o => new T.MeshStandardMaterial({ roughness: .85, ...o });
  const nyala = [];                                   // bahan yang menyala saat gelap
  const lampu = (warna, kuat = 1) => { const m = mat({ color: warna, emissive: warna, emissiveIntensity: 0 }); m.kuat = kuat; nyala.push(m); return m; };
  const M = {
    putih: mat({ color: '#f7f3e8' }), krem: mat({ color: '#ecdcb8' }), kubah: mat({ color: '#12a08f', roughness: .35, metalness: .1 }), emas: mat({ color: '#e9b23c', roughness: .3, metalness: .45 }),
    kayu: mat({ color: '#8c5529' }), kayu2: mat({ color: '#b87a40' }), daun: mat({ color: '#3f9a45', flatShading: true }), batang: mat({ color: '#94683f' }), hitam: mat({ color: '#17181c', roughness: .7 }),
    rumput: mat({ map: tex(512, bintik('#74b04a', ['#86c257', '#5f9a3b', '#98cf66'], 1800, 8), .2) }), pasir: mat({ map: tex(512, bintik('#e6b871', ['#f0c988', '#d5a45c', '#f6d59d'], 1500, 7), .15) }),
    marmer: mat({ map: tex(256, pola('#f6f3ec', '#e9e4d8', '#d5cdbb'), .5), roughness: .45 }), ubin: mat({ map: tex(256, pola('#f3ead6', '#2b9c99', '#c98f3a'), .55), roughness: .6 }),
    ubinDinding: mat({ map: tex(256, pola('#0f7f86', '#f3ead6', '#e0a83f'), 1.3), roughness: .5 }), jendela: lampu('#ffcf70', 1.1), lentera: lampu('#ffb347', 1.8),
  };
  // ---------- pembuat bentuk ----------
  const G = (...a) => { const g = new T.Group(); a.length && g.add(...a); return g; };
  const taruh = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); return o; };
  const jala = (g, m, x, y, z, bay = 1) => { const o = new T.Mesh(g, m); o.castShadow = !!bay; o.receiveShadow = true; return taruh(o, x, y, z); };
  const uvDunia = g => { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const X = Math.abs(n.getX(i)), Y = Math.abs(n.getY(i)), Z = Math.abs(n.getZ(i)); Y > X && Y > Z ? u.setXY(i, p.getX(i), p.getZ(i)) : X > Z ? u.setXY(i, p.getZ(i), p.getY(i)) : u.setXY(i, p.getX(i), p.getY(i)); } return g; };
  const kotak = (m, w, h, d, x = 0, y = 0, z = 0, b = 1) => jala(uvDunia(new T.BoxGeometry(w, h, d)), m, x, y, z, b);
  const tabung = (m, r1, r2, h, x = 0, y = 0, z = 0, n = 24) => jala(new T.CylinderGeometry(r1, r2, h, n), m, x, y, z);
  const bola = (m, r, x = 0, y = 0, z = 0, n = 24) => jala(new T.SphereGeometry(r, n, n * .7 | 0), m, x, y, z);
  const kapsul = (m, r, l, x = 0, y = 0, z = 0) => jala(new T.CapsuleGeometry(r, l, 6, 18), m, x, y, z);
  const bubut = (m, t, x = 0, y = 0, z = 0, n = 36) => { const o = jala(new T.LatheGeometry(t.map(a => new T.Vector2(...a)), n), m, x, y, z); return o; };
  const tanah = (m, r = 150, y = 0) => { const g = new T.CircleGeometry(r, 48); g.rotateX(-PI / 2); const o = jala(uvDunia(g), m, 0, y, 0, 0); return o; };
  const lengkung = (w, h) => { const s = new T.Shape(), a = w / 2, k = h - w * .62; s.moveTo(-a, 0); s.lineTo(-a, k); s.quadraticCurveTo(-a, k + w * .42, 0, h); s.quadraticCurveTo(a, k + w * .42, a, k); s.lineTo(a, 0); return s; };
  const pintu = (m, w, h, x, y, z, ry = 0, d = .08) => { const o = jala(new T.ExtrudeGeometry(lengkung(w, h), { depth: d, bevelEnabled: false, curveSegments: 10 }), m, x, y, z, 0); o.rotation.y = ry; return o; };
  const bentukSabit = r => { const s = new T.Shape(); s.absarc(0, 0, r, .62, 2 * PI - .62, false); const ux = Math.cos(.62) * r, uy = Math.sin(.62) * r, cx = r * .42, q = Math.hypot(ux - cx, uy), a = Math.atan2(uy, ux - cx); s.absarc(cx, 0, q, -a, a, true); return s; };
  const sabit = (r, m = M.emas) => { const o = new T.Mesh(new T.ExtrudeGeometry(bentukSabit(r), { depth: r * .2, bevelEnabled: false, curveSegments: 20 }), m); o.rotation.z = PI / 2 - .35; o.castShadow = true; return o; };
  const kubah = (r, m = M.kubah) => { const p = []; for (const [a, b] of [[1, 0], [1.09, .16], [1.1, .34], [1.02, .56], [.85, .78], [.6, .98], [.34, 1.14], [.14, 1.28], [.04, 1.42], [0, 1.5]]) p.push([a * r, b * r]); const c = sabit(r * .15); c.position.y = r * 1.78; return G(bubut(m, p), tabung(M.emas, r * .02, r * .03, r * .3, 0, r * 1.55, 0, 8), c); };
  const menara = (h, r = .55) => { const g = G(kotak(M.putih, r * 2.6, h * .14, r * 2.6, 0, h * .07, 0), tabung(M.putih, r * .85, r, h * .6, 0, h * .42), tabung(M.emas, r * 1.35, r * 1, h * .025, 0, h * .72), tabung(M.krem, r * 1.35, r * 1.35, h * .02, 0, h * .74), tabung(M.putih, r * .62, r * .7, h * .14, 0, h * .82)); for (let i = 0; i < 6; i++) { const a = i * PI / 3; g.add(pintu(M.jendela, r * .4, h * .08, Math.sin(a) * r * .6, h * .77, Math.cos(a) * r * .6, a, .06)); } const k = kubah(r * .72); k.position.y = h * .89; g.add(k); return g; };
  const kurma = (x, z, s = 1) => {
    const g = G(); let py = 0; for (let i = 0; i < 7; i++) { g.add(tabung(M.batang, .17 - i * .008, .2 - i * .008, .62, Math.sin(i * .25) * .16, py + .3, 0, 9)); py += .58; }
    const d = G(); d.position.set(.16, py + .05, 0);
    for (let i = 0; i < 11; i++) { const c = new T.QuadraticBezierCurve3(V(0, 0, 0), V(.9, .75, 0), V(2, -.45 - (i % 3) * .25, 0)), gg = new T.PlaneGeometry(1, .5, 8, 2), p = gg.attributes.position; for (let j = 0; j < p.count; j++) { const u = p.getX(j) + .5, w = p.getY(j) * (1 - u * .85) * Math.min(1, u * 5 + .15), q = c.getPoint(u); p.setXYZ(j, q.x, q.y - Math.abs(w) * .5, w * 1.5); } gg.computeVertexNormals(); const o = jala(gg, daunM, 0, 0, 0); o.rotation.y = i * 2 * PI / 11 + (i % 2) * .2; d.add(o); }
    for (let i = 0; i < 5; i++) d.add(bola(M.kayu, .1, Math.cos(i * 1.3) * .2, -.15, Math.sin(i * 1.3) * .2, 8));
    g.add(d); g.d = d; g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = x; return g;
  };
  const daunM = mat({ color: '#3f9444', side: T.DoubleSide });
  const pohon = (x, z, s = 1) => { const g = G(tabung(M.batang, .14, .2, 1.8, 0, .9, 0, 8)); for (const [a, b, c, r] of [[0, 2.7, 0, 1.15], [.75, 2.2, .2, .8], [-.7, 2.3, -.2, .85]]) g.add(jala(new T.IcosahedronGeometry(r, 2), M.daun, a, b, c)); g.position.set(x, 0, z); g.scale.setScalar(s); return g; };
  const lentera = (x, y, z, s = 1) => { const g = G(tabung(M.emas, .05, .2, .14, 0, .33, 0, 8), tabung(M.lentera, .17, .13, .42, 0, .05, 0, 8), tabung(M.emas, .15, .1, .08, 0, -.2, 0, 8)); for (let i = 0; i < 8; i++) { const a = (i + .5) * PI / 4; g.add(kotak(M.emas, .02, .44, .02, Math.cos(a) * .165, .05, Math.sin(a) * .165, 0)); } g.position.set(x, y, z); g.scale.setScalar(s); return g; };

  // ---------- tokoh ----------
  const wajah = [];
  function orang({ putri = false, baju = '#f7f7f2', bawah = '#2b6f78', kepala = '#17181c', kulit = '#c98f64', s = 1, anak = false }) {
    const g = G(), mk = mat({ color: kulit }), mb = mat({ color: baju }), mw = mat({ color: bawah }), mh = mat({ color: kepala }), gelap = mat({ color: '#26201d' });
    g.add(putri ? bubut(mb, [[.36, 0], [.35, .06], [.29, .45], [.25, .9], [.24, .95]]) : bubut(mw, [[.27, .04], [.275, .1], [.26, .5], [.25, .92]]));
    for (const a of [-1, 1]) { const k = kapsul(gelap, .075, .12, a * .11, .06, .08); k.rotation.x = PI / 2; g.add(k); }
    const at = G(); at.position.y = .9; g.add(at);                       // badan atas, berputar di pinggang
    const bd = kapsul(mb, .235, .34, 0, .27, 0); bd.scale.z = .78; at.add(bd);
    if (!putri) at.add(kotak(M.emas, .02, .34, .012, 0, .34, .186, 0));
    const hd = G(); hd.position.y = .8 + (anak ? .03 : 0); at.add(hd); const f = bola(mk, .205); f.scale.set(1, 1.05, .97); hd.add(f); if (anak) hd.scale.setScalar(1.28);
    const w = G(); hd.add(w); wajah.push(w);
    for (const a of [-1, 1]) { const e = bola(gelap, .027, a * .075, .02, .188, 12); e.scale.y = 1.25; w.add(e, bola(M.putih, .008, a * .075 + .01, .034, .213, 6), kotak(gelap, .065, .013, .015, a * .075, .085, .18, 0)); const p = bola(mat({ color: '#e08a72' }), .03, a * .118, -.045, .15, 10); p.scale.z = .4; w.add(p); }
    const sm = new T.Mesh(new T.TorusGeometry(.05, .01, 6, 16, PI), gelap); sm.rotation.z = PI; sm.position.set(0, -.055, .183); w.add(sm);
    hd.add(bola(mk, .024, 0, -.015, .2, 10));
    if (putri) {
      const h = bola(mh, .245, 0, .025, -.05); hd.add(h);
      const pita = new T.Mesh(new T.TorusGeometry(.187, .04, 10, 32), mh); pita.scale.y = 1.1; pita.position.set(0, .005, .085); hd.add(pita);
      at.add(bubut(mh, [[.31, -.0], [.3, .08], [.27, .24], [.2, .4], [.15, .55], [.12, .62]], 0, .1, .01));
    } else {
      hd.add(tabung(mh, .185, .2, .15, 0, .185, -.01)); for (const a of [-1, 1]) hd.add(bola(mk, .042, a * .2, -.01, 0, 10));
      const rb = bola(mat({ color: '#241d1a' }), .207, 0, .025, -.018); rb.scale.set(1, .98, .97); hd.add(rb);
      at.add(tabung(mk, .07, .08, .14, 0, .6, 0, 12));
    }
    const lengan = a => { const l = G(); l.position.set(a * .275, .5, 0); l.add(kapsul(mb, .075, .2, 0, -.13, 0)); const e = G(); e.position.y = -.29; e.add(kapsul(mb, .068, .17, 0, -.11, 0), bola(mk, .068, 0, -.27, 0, 12)); l.add(e); at.add(l); return [l, e]; };
    g.L = lengan(1); g.K = lengan(-1); g.at = at; g.hd = hd; g.scale.setScalar(s); return g;
  }
  // pose: sapa, jelas, doa, sedekap, rukuk, berdiri
  function pose(o, nama, t, f = 0) {
    const [l, le] = o.L, [k, ke] = o.K; o.at.rotation.set(0, 0, 0); o.hd.rotation.set(.03 * Math.sin(t * 2 + f), .09 * Math.sin(t * 1.3 + f), 0); o.at.scale.y = 1 + .008 * Math.sin(t * 2.4 + f);
    l.rotation.set(0, 0, .13); k.rotation.set(0, 0, -.13); le.rotation.set(-.2, 0, 0); ke.rotation.set(-.2, 0, 0);
    if (nama == 'sapa') { l.rotation.set(0, 0, 2.45); le.rotation.set(0, 0, .3 + .38 * Math.sin(t * 7 + f)); }
    if (nama == 'jelas') { l.rotation.set(-.75 + .12 * Math.sin(t * 2.6 + f), 0, .3); le.rotation.set(-1 + .22 * Math.sin(t * 3.4 + f), 0, 0); }
    if (nama == 'doa') { l.rotation.set(-.62, 0, .04); k.rotation.set(-.62, 0, -.04); le.rotation.set(-1.35, 0, -.42); ke.rotation.set(-1.35, 0, .42); o.hd.rotation.set(.2, 0, 0); }
    if (nama == 'sedekap' || nama == 'rukuk') { l.rotation.set(-.35, 0, .16); k.rotation.set(-.35, 0, -.16); le.rotation.set(-1.15, 0, -1.05); ke.rotation.set(-1.15, 0, 1.05); o.hd.rotation.set(.26, 0, 0); }
    if (nama == 'rukuk') { const r = f; o.at.rotation.x = r * 1.5; l.rotation.set(-.35 - r * .75, 0, .16); k.rotation.set(-.35 - r * .75, 0, -.16); le.rotation.set(-1.15 + r * 1.05, 0, -1.05 * (1 - r)); ke.rotation.set(-1.15 + r * 1.05, 0, 1.05 * (1 - r)); }
  }
  const P = {
    putra: orang({ anak: true, s: .8, bawah: '#1f7f86' }), putri: orang({ putri: true, anak: true, s: .78, baju: '#f0806a', kepala: '#fbf3e6' }),
    ayah: orang({ baju: '#f4efe2', bawah: '#7a3f35' }), ibu: orang({ putri: true, baju: '#2a7f93', kepala: '#f3d9b5', s: .97 }),
  };
  const tokoh = G(...Object.values(P)); S.add(tokoh);

  // ---------- langit ----------
  const langit = G(); S.add(langit);
  const mL = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 a,b;void main(){float h=normalize(p).y;gl_FragColor=vec4(mix(b,a,smoothstep(-.02,.55,h)),1.);\n#include <colorspace_fragment>\n}' });
  const kl = new T.Mesh(new T.SphereGeometry(300, 32, 20), mL); kl.renderOrder = -9; langit.add(kl);
  const mBt = new T.PointsMaterial({ color: '#fff', size: 3.2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }); { const p = []; seed = 21; for (let i = 0; i < 700; i++) { const a = rnd() * 2 * PI, h = .05 + rnd() * .95, r = Math.sqrt(1 - h * h); p.push(Math.cos(a) * r * 280, h * 280, Math.sin(a) * r * 280); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); const b = new T.Points(g, mBt); langit.add(b); }
  const mBl = new T.MeshBasicMaterial({ color: '#fff3c9', fog: false, toneMapped: false, side: T.DoubleSide }), bulan = new T.Mesh(new T.ShapeGeometry(bentukSabit(1), 24), mBl), bulanG = G(bulan); bulan.rotation.z = PI - .5; langit.add(bulanG);
  const mAw = new T.MeshStandardMaterial({ color: '#fff', roughness: 1, transparent: true, opacity: .93 });
  const awan = (x, y, z, s) => { const g = G(); for (const [a, b, r] of [[0, 0, 1], [1, -.1, .75], [-1.05, -.12, .72], [.45, .35, .7], [1.75, -.25, .45], [-1.75, -.25, .45]]) { const o = new T.Mesh(new T.SphereGeometry(r, 18, 12), mAw); o.position.set(a, b, 0); g.add(o); } g.scale.set(s, s * .75, s * .75); g.position.set(x, y, z); return g; };
  const awanG = G(awan(-15, 17, -45, 3.2), awan(12, 23, -55, 4), awan(-3, 30, -60, 3), awan(28, 15, -50, 4)); S.add(awanG);

  // ---------- tujuh tempat ----------
  const bikinMasjid = () => {
    const g = G(kotak(M.krem, 13, .5, 10, 0, .25, 0), kotak(M.krem, 5, .25, 1.4, 0, .12, 5.4), kotak(M.putih, 10, 4.2, 7, 0, 2.5, 0), kotak(M.krem, 10.5, .3, 7.5, 0, 4.7, 0), kotak(M.ubinDinding, 10.06, .55, 7.06, 0, 4.15, 0));
    for (let i = 0; i < 13; i++) { const x = -4.95 + i * .825; g.add(pintu(M.putih, .5, .55, x, 4.84, 3.6, 0, .12)); }
    g.add(tabung(M.putih, 2.35, 2.45, 1, 0, 5.3)); for (let i = 0; i < 14; i++) { const a = i * 2 * PI / 14; g.add(pintu(M.jendela, .4, .7, Math.sin(a) * 2.38, 4.98, Math.cos(a) * 2.38, a, .06)); }
    const k = kubah(2.35); k.position.y = 5.8; g.add(k); for (const x of [-3.9, 3.9]) { const q = kubah(.85); q.position.set(x, 4.85, 2.3); g.add(q); }
    g.add(kotak(M.putih, 3.6, 4.9, .9, 0, 2.95, 3.7), kotak(M.ubinDinding, 3.3, 4.6, .06, 0, 2.9, 4.16), pintu(M.putih, 2.35, 3.95, 0, .5, 4.15), pintu(M.jendela, 1.95, 3.6, 0, .5, 4.2), pintu(M.kayu, .8, 2.3, -.42, .5, 4.26, 0, .03), pintu(M.kayu, .8, 2.3, .42, .5, 4.26, 0, .03));
    for (const x of [-4, -2.75, 2.75, 4]) g.add(pintu(M.krem, 1, 2.5, x, 1.1, 3.48), pintu(M.jendela, .74, 2.2, x, 1.2, 3.53));
    for (const z of [-2, 0, 2]) for (const s of [-1, 1]) g.add(pintu(M.jendela, .8, 2.2, s * 4.98, 1.2, z, s * PI / 2));
    for (const s of [-1, 1]) g.add(taruh(menara(11.5), s * 6.4, 0, 2.6), taruh(menara(9.5, .48), s * 5.9, 0, -4));
    return g;
  };
  const jamaah = (n, fn, warna = ['#fbfbf7', '#f1efe6', '#ffffff', '#d9e6e8']) => {
    const a = new T.InstancedMesh(new T.CapsuleGeometry(.2, .75, 4, 10), mat({ color: '#fff' }), n), b = new T.InstancedMesh(new T.SphereGeometry(.15, 12, 8), mat({ color: '#fff' }), n), m = new T.Matrix4(), c = new T.Color(), kul = ['#c98f64', '#a56e47', '#e0b088', '#26221f', '#f4f0e6'];
    for (let i = 0; i < n; i++) { const [x, z] = fn(i), h = .92 + rnd() * .16; m.makeScale(1, h, 1).setPosition(x, .6 * h, z); a.setMatrixAt(i, m); a.setColorAt(i, c.set(warna[rnd() * warna.length | 0])); m.makeScale(1, 1, 1).setPosition(x, 1.3 * h, z); b.setMatrixAt(i, m); b.setColorAt(i, c.set(kul[rnd() * kul.length | 0])); }
    a.castShadow = true; a.receiveShadow = true; return G(a, b);
  };
  const bikin = {
    masjid() {
      const g = G(tanah(M.rumput), kotak(M.ubin, 15, .06, 17, 0, .03, 11, 0), bikinMasjid()), kr = [kurma(-6.6, 8.5, 1.15), kurma(6.8, 9.5, 1.05), kurma(-9.5, 3, 1.3), kurma(10, 4, 1.3), kurma(-7.2, 14, .9)]; g.add(...kr);
      g.add(tabung(M.krem, 1.5, 1.7, .5, 0, .28, 10), tabung(mat({ color: '#4fc0d8', roughness: .1 }), 1.32, 1.32, .06, 0, .54, 10), tabung(M.krem, .12, .2, .9, 0, .8, 10)); g.children.slice(-3).forEach(o => o.position.x = -3.9);
      for (const [x, z] of [[-14, -8], [13, -10], [-18, 2], [18, 0], [3, -14], [-6, -13]]) g.add(pohon(x, z, 1.5));
      return { g, tuju: [0, 4.6, 0], dari: [0, 3.6, 25], tujuT: [.2, 2.5, 8], dariT: [.4, 2.1, 20.2], spot: [.55, .06, 14.6], fov: 42, r: 17, anim: t => kr.forEach((k, i) => k.d.rotation.z = .05 * Math.sin(t * 1.4 + i)) };
    },
    kabah() {
      seed = 9; const g = G(tanah(M.marmer, 60)), kk = mat({ map: tex(256, (c, n) => { c.fillStyle = '#15161a'; c.fillRect(0, 0, n, n); c.strokeStyle = '#1f2127'; c.lineWidth = 5; for (let y = 0; y < 5; y++) { c.beginPath(); for (let x = 0; x <= 8; x++) c.lineTo(x * n / 8, y * n / 4 + (x % 2 ? n / 9 : 0)); c.stroke(); } }, .6), roughness: .9 });
      g.add(kotak(M.krem, 11.6, .35, 12.6, 0, .17, 0), kotak(kk, 10.6, 12.4, 11.6, 0, 6.5, 0), kotak(M.emas, 10.7, .85, 11.7, 0, 9.6, 0), kotak(M.emas, 10.68, .1, 11.68, 0, 8.9, 0), kotak(M.emas, 10.68, .1, 11.68, 0, 10.3, 0), kotak(M.putih, 10.9, .2, 11.9, 0, 12.75, 0));
      for (const s of [-3.9, -1.3, 1.3, 3.9]) g.add(kotak(M.emas, .95, .95, .05, s, 7.9, 5.82, 0));
      g.add(kotak(M.emas, 2, 3.3, .12, -2.1, 4, 5.84), kotak(mat({ color: '#c98d25', metalness: .4, roughness: .35 }), .92, 3, .14, -2.58, 4, 5.86), kotak(mat({ color: '#c98d25', metalness: .4, roughness: .35 }), .92, 3, .14, -1.62, 4, 5.86));
      const hj = new T.Mesh(new T.TorusGeometry(4.4, .5, 8, 40, PI), M.putih); hj.rotation.x = -PI / 2; hj.scale.z = 1.8; hj.rotation.z = -PI / 2; hj.position.set(8, .55, 0); g.add(hj);
      const cincin = [0, 1, 2, 3].map(k => { const n = [60, 80, 100, 110][k], r0 = [13.6, 16.2, 19, 22][k], c = jamaah(n, i => { const a = i / n * 2 * PI + rnd() * .05, r = r0 + rnd() * 1.8; return [Math.cos(a) * r, Math.sin(a) * r]; }); g.add(c); return c; });
      const N = 40; for (const [r, h, y] of [[36, 5, 0], [37, 4.4, 5]]) for (let i = 0; i < N; i++) { const a = i * 2 * PI / N; const w = 2 * PI * r / N, q = G(kotak(M.krem, w * .16, h, .8, -w / 2, h / 2, 0, 0), kotak(M.krem, w * 1.02, h * .22, .8, 0, h * .9, 0, 0), kotak(M.putih, w * 1.04, .3, 1.2, 0, h, 0, 0), pintu(M.jendela, w * .74, h * .78, 0, 0, -.5)); q.position.set(Math.sin(a) * -r, y, Math.cos(a) * -r); q.rotation.y = a; g.add(q); }
      for (const a of [-.62, -.3, .3, .62, 2.6, -2.6]) g.add(taruh(menara(24, 1.1), Math.sin(a) * 40, 0, -Math.cos(a) * 40));
      return { g, tuju: [0, 5.2, 0], dari: [-7, 11, 37], tujuT: [0, 3.6, 14], dariT: [1, 2.7, 34.5], spot: [.6, .02, 29], fov: 42, r: 27, anim: t => cincin.forEach((c, i) => c.rotation.y = t * (.075 - i * .009)) };
    },
    sholat() {
      const g = G(), krp = mat({ map: tex(512, (c, n) => { c.fillStyle = '#b3352f'; c.fillRect(0, 0, n, n); c.fillStyle = '#e2b15a'; c.fillRect(0, n * .94, n, n * .02); c.fillRect(0, n * .02, n, n * .02); for (let i = 0; i < 2; i++) { c.save(); c.translate(n * (.25 + i * .5), n * .86); c.beginPath(); c.moveTo(-n * .17, 0); c.lineTo(-n * .17, -n * .45); c.quadraticCurveTo(-n * .17, -n * .64, 0, -n * .76); c.quadraticCurveTo(n * .17, -n * .64, n * .17, -n * .45); c.lineTo(n * .17, 0); c.closePath(); c.fillStyle = '#97262a'; c.fill(); c.lineWidth = n * .014; c.strokeStyle = '#e2b15a'; c.stroke(); c.restore(); } }, .5) });
      { const u = new T.PlaneGeometry(18, 24); u.rotateX(-PI / 2); const l = jala(uvDunia(u), krp, 0, 0, 0, 0); const w = u.attributes.uv; for (let i = 0; i < w.count; i++) w.setY(i, -w.getY(i)); g.add(l); }
      g.add(kotak(M.putih, 18, 8, .5, 0, 4, -7, 0), kotak(M.ubinDinding, 18, 1.6, .06, 0, .8, -6.72, 0), kotak(M.emas, 18, .1, .1, 0, 1.63, -6.7, 0), kotak(M.krem, 18, .5, .2, 0, 6.4, -6.7, 0));
      for (const s of [-1, 1]) { g.add(kotak(M.putih, .5, 8, 24, s * 8, 4, 3, 0), kotak(M.ubinDinding, .06, 1.6, 24, s * 7.72, .8, 3, 0)); for (const z of [-4, -.5, 3, 6.5]) g.add(pintu(M.jendela, 1.4, 3.6, s * 7.7, 2.2, z, -s * PI / 2, .05)); }
      g.add(kotak(M.krem, 18, .3, 24, 0, 8, 3, 0)); // langit-langit
      g.add(kotak(M.krem, 4, 5.6, .2, 0, 2.8, -6.65, 0), kotak(M.ubinDinding, 3.6, 5.3, .1, 0, 2.7, -6.53, 0), pintu(M.emas, 2.7, 4.6, 0, 0, -6.5), pintu(mat({ color: '#0d6a70' }), 2.35, 4.3, 0, 0, -6.44), pintu(M.jendela, .5, 1.1, 0, 1.9, -6.38));
      for (const x of [-4.6, 4.6]) for (const z of [-3.6, 2.4]) g.add(tabung(M.putih, .32, .36, 6.6, x, 3.4, z), tabung(M.emas, .5, .34, .35, x, 6.6, z), tabung(M.krem, .46, .5, .4, x, .2, z), kotak(M.krem, 1, .4, 1, x, 6.95, z));
      const lp = [[0, 5.2, -2], [-2.7, 5.6, -4.4], [2.7, 5.6, -4.4]].map(([x, y, z]) => { const l = lentera(0, -8 + y, 0, 2); const q = G(l, tabung(M.emas, .02, .02, 8 - y - .7, 0, -(8 - y - .7) / 2, 0, 6)); q.position.set(x, 8, z); g.add(q); return q; });
      const sf = [], jm = G(), w = [['#f4f1e6', '#7a3f35'], ['#d9ece9', '#2b5f78'], ['#f7e6c4', '#3f5a3a'], ['#ffffff', '#5a3f6d'], ['#cfe0f0', '#6b4a2b']]; seed = 3;
      const im = orang({ baju: '#ffffff', bawah: '#e9e3d2', kepala: '#fbfaf5' }); im.position.set(0, 0, -4.6); im.rotation.y = PI; jm.add(im); sf.push(im);
      for (const z of [-2.3, -.3]) for (let i = 0; i < 5; i++) { const [b, c] = w[(i + (z > -1 ? 2 : 0)) % 5], o = orang({ baju: b, bawah: c, kepala: i % 2 ? '#17181c' : '#fbfaf5', s: .94 + rnd() * .08 }); o.position.set((i - 2) * .82, 0, z); o.rotation.y = PI; jm.add(o); sf.push(o); } g.add(jm);
      const pt = new T.PointLight('#ffcf8a', 26, 22, 1.6); pt.position.set(0, 5, 1); g.add(pt);
      return { g, jm, dalam: true, tuju: [0, 2.6, -4], dari: [0, 3.1, 7.8], tujuT: [.1, 1.75, -3], dariT: [0, 1.75, 7.6], spot: [.3, .01, 1.4], fov: 48, r: 9, anim: t => { const u = t % 9, r = ez((u - 3) / 1.1) * (1 - ez((u - 6.4) / 1.1)); sf.forEach(o => pose(o, 'rukuk', t, r)); lp.forEach((l, i) => l.rotation.z = .025 * Math.sin(t * 1.2 + i)); } };
    },
    quran() {
      const g = G(kotak(M.kayu2, 9, .2, 6, 0, -.1, 0, 0), kotak(M.krem, 14, 9, .2, 0, 3.6, -3.6, 0), kotak(M.ubinDinding, 14, 1.5, .08, 0, .65, -3.48, 0), kotak(M.emas, 14, .07, .1, 0, 1.43, -3.46, 0), pintu(M.emas, 3.2, 5.1, 0, 1.6, -3.5), pintu(lampu('#8fb9ea', .35), 2.85, 4.75, 0, 1.72, -3.44));
      for (const x of [-.72, 0, .72]) g.add(kotak(M.kayu, .06, 4.2, .05, x, 3.6, -3.32, 0)); for (const y of [2.6, 3.7, 4.8]) g.add(kotak(M.kayu, 2.7, .06, .05, 0, y, -3.32, 0));
      const kn = kotak(mat({ color: '#a92f34' }), 5, .06, 3.6, 0, .04, .2); g.add(kn, kotak(M.emas, 4.6, .064, .06, 0, .042, 1.75, 0), kotak(M.emas, 4.6, .064, .06, 0, .042, -1.35, 0));
      for (const s of [-1, 1]) { const a = kotak(M.kayu, 1.35, .09, 1.35, s * .3, .5, 0); a.rotation.z = s * .75; const b = a; g.add(b); }
      const hal = tex(512, (c, n) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, n, n); c.strokeStyle = '#d6a23c'; c.lineWidth = n * .03; c.strokeRect(n * .06, n * .06, n * .88, n * .88); c.strokeStyle = '#1b8f8a'; c.lineWidth = n * .012; c.strokeRect(n * .1, n * .1, n * .8, n * .8); c.strokeStyle = '#8c8577'; c.lineWidth = n * .007; for (let i = 0; i < 13; i++) { c.beginPath(); c.moveTo(n * .16, n * (.18 + i * .054)); c.lineTo(n * .84, n * (.18 + i * .054)); c.stroke(); } });
      const buku = G(); for (const s of [-1, 1]) { const gg = new T.PlaneGeometry(1.05, 1.45, 14, 1); gg.rotateX(-PI / 2); const p = gg.attributes.position; for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + .525) / 1.05, v = s > 0 ? u : 1 - u; p.setY(i, .13 * Math.sin(v * PI * .8) + .06 + v * .28); } gg.computeVertexNormals(); const h = jala(gg, mat({ map: hal, side: T.DoubleSide, roughness: .7 }), s * .53, 0, 0), c = kotak(mat({ color: '#0f6b62' }), 1.14, .1, 1.56, s * .54, .13, 0); c.rotation.z = s * .27; buku.add(h, c); }
      buku.position.y = .93; g.add(buku); g.add(lentera(-1.75, .42, .3, 1.7), lentera(1.75, .42, -.4, 1.7));
      const tb = G(tabung(M.krem, .32, .2, .5, 0, .25, 0)); for (let i = 0; i < 7; i++) { const d = bola(M.daun, .2, Math.cos(i) * .22, .7 + (i % 3) * .13, Math.sin(i) * .2, 8); tb.add(d); } tb.position.set(2.5, 0, -1.9); tb.scale.setScalar(1.6); g.add(tb);
      const mP = new T.PointsMaterial({ color: '#ffe39a', size: .055, transparent: true, opacity: .85, depthWrite: false }), pg = new T.BufferGeometry(), n = 60, ps = new Float32Array(n * 3); pg.setAttribute('position', new T.BufferAttribute(ps, 3)); const pts = new T.Points(pg, mP); pts.frustumCulled = false; g.add(pts);
      const pt = new T.PointLight('#ffc677', 9, 8, 1.6); pt.position.set(0, 2.3, 1.2); g.add(pt);
      return { g, dalam: true, tuju: [0, 1.45, 0], dari: [0, 3.4, 6], tujuT: [.3, 1.45, 0], dariT: [.2, 2.4, 8.2], spot: [1.12, 0, 1.6], fov: 42, r: 4.5, anim: t => { for (let i = 0; i < n; i++) { const f = (i * .618) % 1, u = (f + t * .09) % 1; ps[i * 3] = Math.sin(i * 7.3 + t * .4) * (.3 + u * .8); ps[i * 3 + 1] = 1.3 + u * 2; ps[i * 3 + 2] = Math.cos(i * 4.1 + t * .3) * .6; } pg.attributes.position.needsUpdate = true; } };
    },
    kampung() {
      const g = G(tanah(M.rumput), kotak(M.krem, 5, .06, 60, 0, .03, 0, 0));
      const atap = mat({ color: '#b9492f' }), rumah = (x, z, w, ry) => { const s = new T.Shape([new T.Vector2(-2.5, 0), new T.Vector2(2.5, 0), new T.Vector2(0, 1.7)]), a = jala(new T.ExtrudeGeometry(s, { depth: 4.8, bevelEnabled: false }), atap, 0, 2.6, -2.4), h = G(kotak(mat({ color: w }), 4, 2.6, 4, 0, 1.3, 0), a, kotak(M.kayu, .9, 1.9, .1, -.9, .95, 2.01), kotak(M.putih, 1.3, 1.2, .1, .85, 1.45, 2.0), kotak(M.jendela, 1.1, 1, .12, .85, 1.45, 2.01), kotak(M.putih, .05, 1, .14, .85, 1.45, 2.01), kotak(M.krem, 4.4, .16, 5, 0, .08, .2)); h.position.set(x, 0, z); h.rotation.y = ry; return h; };
      g.add(rumah(-5.6, 3.5, '#f5cf8e', PI / 2 - .25), rumah(5.8, 2.5, '#9fd3cf', -PI / 2 + .25), rumah(-6, -4, '#f2b8a0', PI / 2 - .2), rumah(6.2, -4.6, '#f7e7b5', -PI / 2 + .2));
      const m = bikinMasjid(); m.position.set(0, 0, -17); m.scale.setScalar(.95); g.add(m);
      const lp = []; for (const z of [6.5, 1.8, -3.2]) { for (const s of [-1, 1]) g.add(tabung(M.kayu, .05, .06, 4.3, s * 3, 2.15, z, 8)); let q; for (let i = 0; i <= 10; i++) { const u = i / 10, p = V(-3 + u * 6, 4.25 - Math.sin(u * PI) * .6, z); if (q) { const d = p.clone().sub(q), k = tabung(M.hitam, .015, .015, d.length(), 0, 0, 0, 5); k.position.copy(q).addScaledVector(d, .5); k.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); g.add(k); } if (i % 2 && i < 10) { const l = lentera(p.x, p.y - .5, p.z, .95); g.add(l); lp.push(l); } q = p; } }
      for (const [x, z] of [[-9, 8], [9.5, 8], [-11, -1], [11, -9], [-10, -11], [3.6, 6.9]]) g.add(pohon(x, z, x == 3.6 ? .5 : 1.3)); g.add(kurma(-4.2, 7.6, .75));
      const pt = new T.PointLight('#ffbd6b', 14, 14, 1.5); pt.position.set(0, 3.6, 3.5); g.add(pt); pt.malam = 14; g.pt = pt;
      return { g, tuju: [0, 3.4, -6], dari: [0, 3, 16.5], tujuT: [.1, 2.35, 0], dariT: [.3, 1.9, 13.8], spot: [.5, .06, 8], fov: 44, r: 15, anim: t => lp.forEach((l, i) => l.rotation.z = .07 * Math.sin(t * 1.7 + i)) };
    },
    gurun() {
      const pg = new T.PlaneGeometry(240, 240, 110, 110); pg.rotateX(-PI / 2); const p = pg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = ez((Math.hypot(x, z * .8) - 9) / 26); p.setY(i, d * (3.2 * Math.sin(x * .07 + Math.sin(z * .05) * 1.6) + 2.4 * Math.sin(z * .1 + x * .03) + 2.2) + .07 * Math.sin(x * 1.3 + z * .6)); } pg.computeVertexNormals();
      const g = G(jala(uvDunia(pg), M.pasir, 0, 0, 0, 0)), bu = mat({ color: '#c58a4c' });
      const unta = () => { const u = G(); const b = kapsul(bu, .48, .95, 0, 1.75, 0); b.rotation.x = PI / 2; const pn = bola(bu, .42, 0, 2.25, -.05); pn.scale.set(.75, 1, 1); u.add(b, pn, kotak(mat({ color: '#b3352f' }), 1.02, .75, .85, 0, 1.95, -.02), kotak(M.emas, 1.04, .09, .87, 0, 1.62, -.02)); const lh = kapsul(bu, .17, 1.05, 0, 2.2, 1.15); lh.rotation.x = .55; const kp = kapsul(bu, .17, .32, 0, 2.85, 1.62); kp.rotation.x = 1.35; u.add(lh, kp); for (const s of [-1, 1]) u.add(bola(M.hitam, .035, s * .15, 2.93, 1.62, 8), bola(bu, .06, s * .14, 3.05, 1.4, 8)); u.k = [[-.25, .6], [.25, .6], [-.25, -.6], [.25, -.6]].map(([x, z]) => { const k = G(kapsul(bu, .11, 1.25, 0, -.72, 0), bola(bu, .14, 0, -1.42, .04, 10)); k.position.set(x, 1.5, z); u.add(k); return k; }); return u; };
      const un = [0, 1, 2].map(i => { const u = unta(); u.rotation.y = PI / 2; u.scale.setScalar([1, .92, .68][i]); g.add(u); return u; });
      const kr = [kurma(-5, -5, 1.35), kurma(-6.6, -3.2, 1.05), kurma(4.6, -8, 1.4), kurma(-4, -7.5, 1.1)]; g.add(...kr);
      const kolam = tabung(mat({ color: '#3fa9c4', roughness: .1 }), 1, 1, .05, -4.6, .1, -2.2); kolam.scale.set(2.4, 1, 1.1); g.add(kolam);
      const td = jala(new T.ConeGeometry(2.3, 2.5, 6), mat({ color: '#f1e2c2', flatShading: true }), 2.9, 1.25, -5.4); g.add(td, pintu(M.kayu, .9, 1.5, 2.75, 0, -3.5));
      return { g, tuju: [0, 2.5, -3], dari: [0, 2.7, 13.5], tujuT: [.2, 2, -1], dariT: [.2, 1.9, 11.4], spot: [.5, .1, 5.6], fov: 42, r: 13, anim: t => { un.forEach((u, i) => { const x = -4.5 - i * 3.1 + (t * .75) % 16; u.position.set(x, .08 * Math.abs(Math.sin(t * 2.4 + i)), -1.6); u.k.forEach((k, j) => k.rotation.x = .3 * Math.sin(t * 2.4 + i + [0, PI, PI, 0][j])); }); kr.forEach((k, i) => k.d.rotation.z = .05 * Math.sin(t * 1.4 + i)); } };
    },
    langit() {
      const g = G(), bk = bola(M.rumput, 30, 0, -30.2, 0, 64); bk.castShadow = false; g.add(bk); const m = bikinMasjid(); m.scale.setScalar(.42); m.position.set(0, -.5, -3); g.add(m, kurma(-4.2, -1.5, .62), kurma(4.1, -.6, .55), pohon(-5.8, -4, .8), pohon(5.6, -4.5, .8));
      const l = [[-2.7, 7.6, 1.5], [2.8, 8.4, .5], [-1.2, 9.6, -1.5]].map(a => { const q = lentera(...a, 1.5); g.add(q); return [q, a[1]]; });
      const aw = [awan(-7, 1.4, -11, 2), awan(7.5, 2.2, -13, 2.3)]; g.add(...aw);
      return { g, tuju: [0, 4.6, -3], dari: [0, 3.2, 14.5], tujuT: [.1, 2.5, 0], dariT: [.2, 1.9, 12.4], spot: [.45, -.62, 6], fov: 46, r: 9, anim: t => { l.forEach(([q, y], i) => { q.position.y = y + .22 * Math.sin(t * .9 + i * 2); q.rotation.z = .06 * Math.sin(t * 1.1 + i); }); aw.forEach((a, i) => a.position.x = (i ? 7.5 : -7) + t * .12); } };
    },
  };
  const siap = {}; const ambil = n => { if (!siap[n]) { const s = siap[n] = bikin[n](); S.add(s.g); s.g.visible = false; } return siap[n]; };

  const arah = V(0, 0, 0), a1 = V(0, 0, 0), a2 = V(0, 0, 0);
  const kamera = (s, orangAda, gerak, u) => {
    a2.set(...(orangAda ? s.tujuT : s.tuju)); arah.set(...(orangAda ? s.dariT : s.dari)).sub(a2); u = u * .85 + .15 * ez(u);
    if (gerak == 'dekat') arah.multiplyScalar((s.dalam ? 1.0 : 1.12) - .2 * u);
    else if (gerak == 'putar') arah.applyAxisAngle(a1.set(0, 1, 0), (u - .5) * (s.dalam || orangAda ? .42 : .75));
    else { arah.y += (u - .15) * arah.length() * (s.dalam ? .1 : .22); a2.y += (.5 - u) * .5; }
    cam.fov = s.fov; cam.position.copy(a2).add(arah); cam.position.y = Math.max(.7, cam.position.y); cam.lookAt(a2); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  };

  let ukuran = '';
  return {
    ukur(w, h) { if (ukuran != w + 'x' + h) { ukuran = w + 'x' + h; R.setPixelRatio(1); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } },
    // ad: adegan; t: detik dalam adegan; d: lamanya; polos: wajah tanpa detail
    gambar(ad, t, d, polos) {
      const s = ambil(ad.tempat), j = JAM[ad.waktu], ada = ad.tokoh != 'tanpa';
      for (const k in siap) siap[k].g.visible = siap[k] == s; s.anim(t);
      wajah.forEach(w => w.visible = !polos);
      for (const k in P) P[k].visible = false;
      if (ada) { const [x, y, z] = s.spot, ps = t < 1.7 ? 'sapa' : s.dalam && ad.tempat == 'quran' ? 'doa' : 'jelas', tr = (o, dx, ry, p, f) => { o.visible = true; o.position.set(x + dx, y + .02, z); o.rotation.y = ry; pose(o, p, t, f); };
        const satu = { putra: P.putra, putri: P.putri, pria: P.ayah, wanita: P.ibu }[ad.tokoh]; if (satu) tr(satu, 0, -.12, ps, 0);
        else { tr(P[ad.tokoh], -.72, .16, ps == 'sapa' ? 'berdiri' : ps, 1); tr(ad.tokoh == 'ayah' ? P.putra : P.putri, .28, -.24, ps == 'jelas' ? 'berdiri' : ps, 0); } }
      mL.uniforms.a.value.set(j.atas); mL.uniforms.b.value.set(j.bawah); S.fog.color.set(j.bawah); S.fog.near = s.dalam ? 100 : 45;
      hemi.color.set(j.h1); hemi.groundColor.set(j.h2); hemi.intensity = s.dalam ? Math.max(1.1, j.hi * .95) : j.hi; sun.color.set(j.sun); sun.intensity = s.dalam ? j.si * .55 : j.si;
      nyala.forEach(m => m.emissiveIntensity = j.lampu * m.kuat * .75); if (s.jm) s.jm.visible = !ada; if (s.g.pt) s.g.pt.intensity = s.g.pt.malam * j.lampu;
      sun.target.position.set(...(ada ? s.tujuT : s.tuju)); sun.position.set(...j.p).multiplyScalar(s.r / 7).add(sun.target.position); sun.castShadow = !s.dalam || ad.tempat == 'quran';
      const q = sun.shadow.camera, r = s.r * 1.15; if (q.right != r) { Object.assign(q, { left: -r, right: r, top: r, bottom: -r, near: .5, far: s.r * 6 }); q.updateProjectionMatrix(); }
      // bulan: tetap di langit, posisinya dihitung dari kamera di tengah adegan
      kamera(s, ada, ad.kamera, .5); const besar = ad.tempat == 'langit'; a1.set(besar ? .28 : .56, besar ? .36 : .42, .5).unproject(cam).sub(cam.position).normalize(); const bl = j.bulan && !s.dalam && a1.y > .1; bulanG.visible = !!bl; bulanG.position.copy(a1).multiplyScalar(250); bulanG.lookAt(0, 0, 0); bulanG.scale.setScalar(besar ? 25 : 10);
      mBt.opacity = j.bintang * (.85 + .15 * Math.sin(t * 2)); mBt.size = R.domElement.width / 200; mAw.color.set(ad.waktu == 'malam' ? '#7f9bcf' : ad.waktu == 'siang' ? '#fff' : '#ffd9c8'); awanG.visible = !s.dalam && !besar; awanG.position.x = t * .25;
      kamera(s, ada, ad.kamera, cl(t / d)); langit.position.copy(cam.position); langit.visible = !s.dalam;
      isi.position.copy(cam.position); isi.target.position.copy(a2); isi.target.updateMatrixWorld(); isi.intensity = ad.waktu == 'malam' ? 1.5 : ad.waktu == 'siang' ? .35 : .7;
      R.render(S, cam);
    },
  };
}
