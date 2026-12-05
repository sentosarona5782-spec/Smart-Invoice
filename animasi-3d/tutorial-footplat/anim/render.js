// usage: node render3d.js out.mp4 [dur] [fps] [previewTimesCSV]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const START = +(process.env.START || 0), out = process.argv[2], DUR = +(process.argv[3] || 22), FPS = +(process.argv[4] || 30), prev = process.argv[5];
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('console', m => console.log('page:', m.text())); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://127.0.0.1:8766/index.html');
  await p.waitForFunction('window.ready === true', null, { timeout: 60000 });
  if (prev) {
    for (const t of prev.split(',')) { await p.evaluate(t => renderFrame(t), +t); await p.screenshot({ path: `${out}_${t}.png` }); }
    await b.close(); return;
  }
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'medium', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const N = Math.round(DUR * FPS), t0 = Date.now();
  for (let i = 0; i < N; i++) {
    await p.evaluate(t => renderFrame(t), START + i / FPS);
    const buf = await p.screenshot({ type: 'jpeg', quality: 93 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 60 === 0) console.log(`frame ${i}/${N} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
})();
