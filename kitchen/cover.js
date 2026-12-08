// Exports the cover images: node cover.js  ->  cover-9x16.png, cover-1x1.png
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + path.join(__dirname, 'kitchen.html'));
  await page.evaluate(() => window.ready);
  for (const [fmt, name] of [['916', 'cover-9x16.png'], ['11', 'cover-1x1.png']]) {
    const url = await page.evaluate(f => { window.drawCover(f); return document.getElementById('c').toDataURL('image/png'); }, fmt);
    fs.writeFileSync(path.join(__dirname, name), Buffer.from(url.split(',')[1], 'base64'));
    console.log('Wrote', name);
  }
  await browser.close();
})();
