// Renders house.html frame-by-frame and encodes it to MP4 with ffmpeg.
// Usage: node render.js [fps] [--stills] [--vertical]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');

const FPS = Number(process.argv[2]) || 30;
const STILLS = process.argv.includes('--stills');
const VERTICAL = process.argv.includes('--vertical');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: VERTICAL ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 } });
  await page.goto('file://' + path.join(__dirname, 'house.html') + (VERTICAL ? '?vertical' : ''));
  await page.evaluate(() => window.ready);
  const duration = await page.evaluate(() => window.DURATION);

  const grab = async t => {
    const url = await page.evaluate(t => { window.draw(t); return document.getElementById('c').toDataURL('image/png'); }, t);
    return Buffer.from(url.split(',')[1], 'base64');
  };

  if (STILLS) {
    const fs = require('fs');
    const dir = path.join(__dirname, VERTICAL ? 'stills-v' : 'stills');
    fs.mkdirSync(dir, { recursive: true });
    for (const t of [1.5, 5.5, 9.5, 13.5, 17.5, 21.5, 25.5]) fs.writeFileSync(path.join(dir, `t${t}.png`), await grab(t));
    await browser.close();
    return;
  }

  const out = path.join(__dirname, VERTICAL ? 'how-to-build-a-house-vertical.mp4' : 'how-to-build-a-house.mp4');
  const ff = spawn('ffmpeg', ['-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-movflags', '+faststart', out],
    { stdio: ['pipe', 'ignore', 'inherit'] });

  const total = Math.round(duration * FPS);
  for (let i = 0; i < total; i++) {
    const buf = await grab(i / FPS);
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 90 === 0) console.log(`frame ${i}/${total}`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  await browser.close();
  console.log('Wrote', out);
})();
