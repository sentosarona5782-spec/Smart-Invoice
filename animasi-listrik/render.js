// Render animasi.html menjadi video MP4 (1920x1080) frame demi frame.
// Pemakaian:
//   node render.js                     -> animasi-instalasi-listrik.mp4 (16:9)
//   node render.js --vertikal          -> animasi-instalasi-listrik-vertikal.mp4 (9:16 Reels)
//   node render.js [--vertikal] --stills 3,15 [folder] -> PNG pratinjau pada detik tertentu
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');

const FPS = 30;
const args = process.argv.slice(2);
const stillsIdx = args.indexOf('--stills');
const VERT = args.includes('--vertikal');
const HTML = VERT ? 'animasi-vertikal.html' : 'animasi.html';
const OUT = VERT ? 'animasi-instalasi-listrik-vertikal.mp4' : 'animasi-instalasi-listrik.mp4';
const VP = VERT ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 };

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: VP });
  await page.addInitScript(() => { window.__RENDER_MODE__ = true; });
  await page.goto('file://' + path.join(__dirname, HTML));
  await page.evaluate(() => document.fonts.ready);
  const frame = async t => {
    const b64 = await page.evaluate(t => { window.render(t); return document.getElementById('c').toDataURL('image/png').split(',')[1]; }, t);
    return Buffer.from(b64, 'base64');
  };

  if (stillsIdx >= 0) {
    const fs = require('fs');
    const outDir = args[stillsIdx + 2] || __dirname;
    for (const s of args[stillsIdx + 1].split(',')) fs.writeFileSync(path.join(outDir, `still_${s}.png`), await frame(parseFloat(s)));
    await browser.close();
    return;
  }

  const dur = await page.evaluate(() => window.DURATION);
  const out = path.join(__dirname, OUT);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'medium', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const total = Math.round(dur * FPS);
  for (let i = 0; i < total; i++) {
    const buf = await frame(i / FPS);
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 300 === 0) console.log(`frame ${i}/${total}`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  await browser.close();
  console.log('selesai:', out);
})();
