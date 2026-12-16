// Builds app/icon.svg (the face from app/face.svg on a navy tile), then draws the PNG icons from it with Microsoft Edge
// (via Playwright), so no image tools are needed.
// Run: node tools/make_icons.js   (writes app/icon.svg, icon-192.png, icon-512.png, icon-512-maskable.png, apple-touch-icon.png)
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const APP = path.join(__dirname, '..', 'app');
const TILE = '#2F4A9E';
const face = fs.readFileSync(path.join(APP, 'face.svg'), 'utf8');
const art = face.slice(face.indexOf('>') + 1, face.lastIndexOf('</svg>')).replace(/^\s*<!--[\s\S]*?-->\n/, '').replace(/^/gm, '  ').trimEnd();
const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">\n' +
  '  <!-- Made by tools/make_icons.js from face.svg: change the face there, then run it again. -->\n' +
  '  <rect width="512" height="512" rx="112" fill="' + TILE + '"/>\n  <g id="art">\n' + art + '\n  </g>\n</svg>\n';
fs.writeFileSync(path.join(APP, 'icon.svg'), svg);
console.log('app/icon.svg');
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
