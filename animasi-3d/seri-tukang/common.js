// Kerangka bersama untuk animasi seri tukang (9:16, deterministik lewat window.renderFrame(t)).
import * as THREE from 'three';
export { THREE };
export const W = 1080, H = 1920;
export const cl = v => Math.min(1, Math.max(0, v)), seg = (t, a, b) => cl((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
export const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const back = x => { const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
export const pulse = (t, a, b, f = .3) => Math.min(seg(t, a, a + f), 1 - seg(t, b - f, b));
const $ = id => document.getElementById(id);

export async function setup(o) {
  const E = await (await fetch('events.json')).json();
  document.body.insertAdjacentHTML('beforeend', `<div id="top"><div id="title">${o.title}</div><div id="sub">${o.sub}</div></div>
    <div id="labels"></div><div id="step"></div><div id="prog"></div><div id="done">${o.doneText || 'SELESAI ✔'}</div>`);
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H); renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.prepend(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xe9edf0);
  const cam = new THREE.PerspectiveCamera(38, W / H, 0.05, 100); cam.setViewOffset(W, H, 0, 60, W, H);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8a8a, 1.25); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.3); sun.position.set(-2, 5, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const S = o.shadow || 2; Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 14 }); sun.shadow.bias = -0.0005; scene.add(sun);
  const floorTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#b9bcbf'; g.fillRect(0, 0, 256, 256);
    let s = 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2500; i++) { const v = r() < .5 ? 60 : 255; g.fillStyle = `rgba(${v},${v},${v},0.05)`; g.fillRect(r() * 256, r() * 256, 2, 2); }
    g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2; g.strokeRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 8); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const M = (c, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, ...x });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), M(0xffffff, { map: floorTex })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const mats = { steel: M(0x4d545b, { metalness: .55, roughness: .42 }), tie: M(0x1d1d1d, { metalness: .3 }), concrete: M(0xa9a9a4, { roughness: .95 }) };

  function rrect(w, h, r, n = 10, tail = 0.09) { const pts = [], hw = w / 2, hh = h / 2;
    const cs = [[hw - r, -hh + r, -Math.PI / 2], [hw - r, hh - r, 0], [-hw + r, hh - r, Math.PI / 2], [-hw + r, -hh + r, Math.PI]];
    pts.push([0, -hh]); for (const [cx, cy, a0] of cs) for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI / 2; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    pts.push([0, -hh]); pts.push([tail, -hh]); return pts; }
  function tube(p3, rad, sg = 260, mat = mats.steel) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p3, false, 'centripetal'), sg, rad, 6, false);
    const m = new THREE.Mesh(g, mat); m.castShadow = true; m.userData.n = sg; return m; }
  const show = (m, k) => { m.visible = k > 0.002; };
  function drawK(m, k) { m.geometry.setDrawRange(0, Math.floor(cl(k) * m.userData.n) * 36); show(m, k); }
  function box(w, h, d, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; }

  const LBL = []; function L(txt, t0, t1, x, y, z, cls = '', view = null) { const d = document.createElement('div'); d.className = 'lbl ' + cls; d.innerHTML = txt; $('labels').appendChild(d); LBL.push({ d, t0, t1, p: new THREE.Vector3(x, y, z), view }); }
  const nSteps = o.noProg ? 0 : o.steps.filter(s => s[1]).length; for (let i = 0; i < nSteps; i++) { const d = document.createElement('div'); d.className = 'd'; $('prog').appendChild(d); }
  const CAMS = o.cams; const cs = (i, t) => { const c = CAMS[i]; return { tg: c[1], d: c[2], az: c[3] + c[5] * (t - c[0]), el: c[4] }; };
  function camAt(t) { let i = 0; CAMS.forEach((c, j) => { if (t >= c[0]) i = j; }); const cur = cs(i, t); if (i === 0) return cur;
    const p = cs(i - 1, CAMS[i][0]), k = eio(seg(t, CAMS[i][0], CAMS[i][0] + 1.0));
    return { tg: cur.tg.map((v, j) => lerp(p.tg[j], v, k)), d: lerp(p.d, cur.d, k), az: lerp(p.az, cur.az, k), el: lerp(p.el, cur.el, k) }; }

  window.__scene = scene; window.__cam = cam;
  function run(update) {
    window.renderFrame = t => {
      update(t);
      if (o.render) o.render(t); else { const c = camAt(t), tg = new THREE.Vector3(...c.tg);
      cam.position.set(tg.x + c.d * Math.cos(c.el) * Math.sin(c.az), tg.y + c.d * Math.sin(c.el), tg.z + c.d * Math.cos(c.el) * Math.cos(c.az)); cam.lookAt(tg); cam.updateMatrixWorld();
      renderer.render(scene, cam); }
      for (const l of LBL) { const k = pulse(t, l.t0, l.t1); if (k <= 0.01) { l.d.style.display = 'none'; continue; } const v = l.view, p = l.p.clone().project(v ? v.cam : cam);
        l.d.style.display = 'block'; l.d.style.left = '0px'; const hw = l.d.offsetWidth / 2 + 30, hh = l.d.offsetHeight / 2;
        l.d.style.left = Math.min(W - hw, Math.max(hw, (p.x + 1) / 2 * W)) + 'px'; l.d.style.top = (v ? Math.min(v.y0 + v.h - hh - 12, Math.max(v.y0 + hh + 12, v.y0 + (1 - p.y) / 2 * v.h)) : Math.min(1330 - hh, Math.max(330 + hh, (1 - p.y) / 2 * H - 60))) + 'px';
        l.d.style.opacity = k; l.d.style.transform = `translate(-50%,-50%) scale(${0.7 + 0.3 * back(k)})`; }
      let s = '', si = 0; o.steps.forEach(([a, txt]) => { if (t >= a) { s = txt; } }); si = o.steps.filter(([a, txt]) => txt && t >= a).length;
      $('step').innerHTML = s; $('step').style.display = s ? 'block' : 'none';
      const fin = t >= E.done; [...$('prog').children].forEach((d, j) => d.className = 'd' + (j < si - 1 || fin || (s && j === si - 1) ? ' on' : ''));
      const dk = seg(t, E.done, E.done + 0.35); $('done').style.opacity = dk; $('done').style.transform = `translate(-50%,-50%) scale(${lerp(1.6, 1, back(dk))})`;
      return true;
    };
    window.ready = true;
  }
  return { E, scene, cam, renderer, floor, hemi, sun, M, mats, rrect, tube, drawK, show, box, L, run };
}
