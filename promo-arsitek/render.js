// Renders promo.html (DOM + CSS 3D) frame-by-frame, adds music from audio.py, and writes an MP4.
// Usage: node render.js [fps] [--stills t=1 t=2 ...]
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const FPS = Number(process.argv[2]) || 30;
const STILLS = process.argv.includes('--stills');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto('file://' + path.join(__dirname, 'promo.html'));
  await page.evaluate(() => window.ready);
  const duration = await page.evaluate(() => window.DURATION);
  const grab = async t => { await page.evaluate(t => window.setTime(t), t); return page.screenshot({ type: 'png' }); };

  if (STILLS) {
    const dir = path.join(__dirname, 'stills');
    fs.mkdirSync(dir, { recursive: true });
    const times = process.argv.filter(a => /^t=/.test(a)).map(a => Number(a.slice(2)));
    for (const t of times.length ? times : [2, 8, 15, 22, 28]) fs.writeFileSync(path.join(dir, `t${t}.png`), await grab(t));
    await browser.close();
    return;
  }

  const sfxFile = path.join(__dirname, 'sfx.json');
  const wav = path.join(__dirname, 'soundtrack.wav');
  fs.writeFileSync(sfxFile, JSON.stringify({ duration, events: await page.evaluate(() => window.SFX) }));
  execFileSync('python3', [path.join(__dirname, 'audio.py'), sfxFile, wav], { stdio: 'inherit' });

  const out = path.join(__dirname, 'promo-jasa-desain-arsitektur.mp4');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-i', wav,
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium',
    '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'ignore', 'inherit'] });
  const total = Math.round(duration * FPS);
  for (let i = 0; i < total; i++) {
    const buf = await grab(i / FPS);
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 300 === 0) console.log(`frame ${i}/${total}`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  await browser.close();
  fs.unlinkSync(sfxFile);
  console.log('Wrote', out);
})();
