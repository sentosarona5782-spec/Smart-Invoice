// usage: node render.js <folder> out.mp4 [dur] [fps] [previewTimesCSV]   (server: python3 -m http.server 8769 dari folder ini)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const [dir, out] = [process.argv[2], process.argv[3]];
const START = +(process.env.START || 0), DUR = +(process.argv[4] || 30), FPS = +(process.argv[5] || 24), prev = process.argv[6];
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto(`http://127.0.0.1:8769/${dir}/index.html`);
  await p.waitForFunction('window.ready === true', null, { timeout: 60000 });
  if (prev) { for (const t of prev.split(',')) { await p.evaluate(t => renderFrame(t), +t); await p.screenshot({ path: `${out}_${t}.png` }); } await b.close(); return; }
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'medium', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const N = Math.round(DUR * FPS), t0 = Date.now();
  for (let i = 0; i < N; i++) { await p.evaluate(t => renderFrame(t), START + i / FPS); const buf = await p.screenshot({ type: 'jpeg', quality: 93 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 120 === 0) console.log(`${dir} frame ${i}/${N} ${((Date.now() - t0) / 1000).toFixed(0)}s`); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
})();
