// Renders footing.html frame-by-frame, synthesises the soundtrack and muxes both into an MP4.
// Usage: node render.js [fps] [--stills]
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const FPS = Number(process.argv[2]) || 30;
const STILLS = process.argv.includes('--stills');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto('file://' + path.join(__dirname, 'footing.html'));
  await page.evaluate(() => window.ready);
  const duration = await page.evaluate(() => window.DURATION);

  const grab = async t => {
    const url = await page.evaluate(t => { window.draw(t); return document.getElementById('c').toDataURL('image/png'); }, t);
    return Buffer.from(url.split(',')[1], 'base64');
  };

  if (STILLS) {
    const dir = path.join(__dirname, 'stills');
    fs.mkdirSync(dir, { recursive: true });
    const times = process.argv.filter(a => /^t=/.test(a)).map(a => Number(a.slice(2)));
    for (const t of times.length ? times : [3, 12, 21, 30, 40, 50, 60, 69, 78, 86]) fs.writeFileSync(path.join(dir, `t${t}.png`), await grab(t));
    await browser.close();
    return;
  }

  // 1) soundtrack from the page's own event list
  const sfxFile = path.join(__dirname, 'sfx.json');
  const wav = path.join(__dirname, 'soundtrack.wav');
  fs.writeFileSync(sfxFile, JSON.stringify({ duration, events: await page.evaluate(() => window.SFX) }));
  execFileSync('python3', [path.join(__dirname, 'audio.py'), sfxFile, wav], { stdio: 'inherit' });

  // 2) video frames piped into ffmpeg together with the soundtrack
  const out = path.join(__dirname, 'how-to-build-a-pad-footing.mp4');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-i', wav,
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium',
    '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out],
    { stdio: ['pipe', 'ignore', 'inherit'] });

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
