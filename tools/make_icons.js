// Draws the app icons from app/icon.svg with Microsoft Edge (via Playwright), so no image tools are needed.
// Run: node tools/make_icons.js   (writes app/icon-192.png, icon-512.png, icon-512-maskable.png, apple-touch-icon.png)
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const APP = path.join(__dirname, '..', 'app');
const svg = fs.readFileSync(path.join(APP, 'icon.svg'), 'utf8');
// maskable and Apple icons: square background to the edges (the phone rounds it), artwork inside the safe zone
const square = svg.replace(/rx="112"/, 'rx="0"').replace('<g id="art">', '<g id="art" transform="translate(256 262) scale(0.8) translate(-256 -262)">');
(async () => {
  const b = await chromium.launch({ channel: process.env.OS_BROWSER || 'msedge' });
  const page = await b.newPage();
  for(const [name, size, src] of [['icon-192.png', 192, svg], ['icon-512.png', 512, svg], ['icon-512-maskable.png', 512, square], ['apple-touch-icon.png', 180, square]]){
    await page.setViewportSize({ width: size, height: size });
    await page.setContent('<html><body style="margin:0;background:transparent">' + src.replace('<svg ', '<svg width="' + size + '" height="' + size + '" ') + '</body></html>');
    await page.screenshot({ path: path.join(APP, name), omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
    console.log('app/' + name);
  }
  await b.close();
})();
