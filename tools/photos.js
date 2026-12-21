// The $20 Challenge's Photo pictures: from photos made once (with any image tool) to cut-outs the game puts together.
//   node tools/photos.js prompts          writes photos-src/PROMPTS.md: every photo to make, its file name and its prompt
//   node tools/photos.js build [ids...]   cuts out the photos in photos-src/<challenge>/ into app/photos/<challenge>/,
//                                         lists them in app/twenty-photos.js and draws photos-src/<challenge>/check.png
//   node tools/photos.js fake <dir> [ids] stand-in photos drawn from the Real pictures, to test the steps above
// Photos: any of .png .jpg .jpeg .webp. A "sheet" has several things in a grid on a plain background (or transparent);
// they are cut out and named in order, left to right, top row first. A single thing can also be saved as <item id>.png
// in place of its place on a sheet. Uses Microsoft Edge (via Playwright) for the image work, so no image tools needed.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), APP = path.join(ROOT, 'app'), SRC = process.env.PHOTOS_SRC || path.join(ROOT, 'photos-src');
const PLAN = require('./photo-plan.js');
const EXT = ['.png', '.jpg', '.jpeg', '.webp'];
const ITEM_MAX = 480, BIG_MAX = 1000;

// ---------- what to photograph
const cats = () => require(path.join(APP, 'twenty-art.js')).CATEGORIES;
function sheetsOf(id){
  const p = PLAN[id], list = Object.entries(p.parts || {}).concat(Object.entries(p.items).filter(([k, v]) => v && !(p.singles || {})[k]));
  const n = Math.ceil(list.length / 9), per = Math.ceil(list.length / n), out = [];
  for(let i = 0; i < list.length; i += per) out.push(list.slice(i, i + per));
  return out;
}
const grid = n => { const cols = n <= 3 ? n : n === 4 ? 2 : 3; return { cols, rows: Math.ceil(n / cols) }; };
function prompts(){
  const c = cats(), lines = ['# Photos for the $20 Challenge', '',
    'Make each photo once with an image tool, and save it in `photos-src/<challenge>/` with the file name shown (.png, .jpg or .webp).',
    'Then run `node tools/photos.js build` and look at each challenge\'s `check.png`.', '',
    '- Square pictures, as big as the tool makes them.',
    '- A **transparent background with no shadow** (remind the tool if it forgets): on white, the soft shadows it draws stay',
    '  round the edges, and white things on white (a plate, a snowman) can\'t be cut out at all.',
    '- On a **sheet**, the things must be in the order given (left to right, top row first), apart from each other.',
    '  If a sheet comes out wrong, make it again, or make the odd one out on its own and save it as `<id>.png` (the id is in brackets).',
    '- If a white thing (a snowman, a ghost, a sock) loses its edges in check.png, make it again on a plain coloured background',
    '  (any one colour that isn\'t in the thing): the background colour is found by itself.',
    '- Start with one challenge and check it in the game before making the rest.', ''];
  let count = 0;
  for(const ch of c){
    const p = PLAN[ch.id];
    if(!p){ lines.push('## ' + ch.name + ': no plan yet', ''); continue; }
    lines.push('## ' + ch.name[0].toUpperCase() + ch.name.slice(1) + ' (`photos-src/' + ch.id + '/`)', '');
    const drawn = Object.keys(p.items).filter(k => !p.items[k]);
    lines.push('**scene.png** (the background, no cut-out)', '', '> Realistic photograph: ' + p.scene + '. Square picture, no people, no text.', '');
    count++;
    for(const [k, v] of Object.entries(p.singles || {})){ lines.push('**' + k + '.png**', '', '> Realistic photograph of ' + v[0].toLowerCase() + v.slice(1) + ', ' + p.look + ', on a transparent background with no shadow (if transparent isn\'t possible, a plain pure white background), nothing cut off at the edges, no text.', ''); count++; }
    sheetsOf(ch.id).forEach((sh, i) => {
      const { cols, rows } = grid(sh.length), last = sh.length - (rows - 1) * cols;
      lines.push('**sheet-' + (i + 1) + '.png** (' + sh.map(e => e[0]).join(', ') + ')', '',
        '> Realistic photograph of ' + sh.length + ' separate things, ' + p.look + ', laid out in a neat grid' + (rows > 1 ? ' of ' + rows + ' rows of ' + cols + (last !== cols ? ' (the last row has ' + last + ')' : '') : ' in one row') +
        ', evenly spaced with plenty of empty space between them, nothing touching or overlapping and nothing cut off at the edges, on a transparent background with no shadow (if transparent isn\'t possible, a plain pure white background). ' +
        'Left to right, top row first: ' + sh.map((e, j) => (j + 1) + ') ' + e[1]).join('; ') + '. Each thing on its own; no text, no labels, no numbers, nothing else.', '');
      count++;
    });
    if(drawn.length) lines.push('_Drawn by the game, no photo needed: ' + drawn.join(', ') + '._', '');
  }
  lines.splice(2, 0, 'There are ' + count + ' photos to make in all.', '');
  fs.mkdirSync(SRC, { recursive: true });
  fs.writeFileSync(path.join(SRC, 'PROMPTS.md'), lines.join('\n'));
  c.forEach(ch => fs.mkdirSync(path.join(SRC, ch.id), { recursive: true }));
  console.log('photos-src/PROMPTS.md: ' + count + ' photos for ' + c.length + ' challenges');
}

// ---------- the image work, in the browser
const PAGE = function(){
  const load = url => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function scaled(img, max){ const s = Math.min(1, max / Math.max(img.width, img.height)), c = canvas(Math.round(img.width * s), Math.round(img.height * s));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c; }
  // background out: transparent already, or flood the plain colour in from the edges
  function cutBg(c){
    const W = c.width, H = c.height, ctx = c.getContext('2d'), im = ctx.getImageData(0, 0, W, H), px = im.data, N = W * H;
    const border = []; for(let x = 0; x < W; x++){ border.push(x, x + (H - 1) * W); } for(let y = 0; y < H; y++){ border.push(y * W, y * W + W - 1); }
    if(border.filter(i => px[i * 4 + 3] < 200).length > border.length * 0.4){
      // transparent: kept as it is, unless the tool left a see-through haze behind things: then it's laid on white, cut
      // as a white background would be, and its own see-through parts kept too
      if(border.filter(i => px[i * 4 + 3] >= 20 && px[i * 4 + 3] < 250).length < border.length * 0.3) return c;
      const w = document.createElement('canvas'); w.width = W; w.height = H; const wx = w.getContext('2d');
      wx.fillStyle = '#fff'; wx.fillRect(0, 0, W, H); wx.drawImage(c, 0, 0);
      const cut = cutBg(w), cd = cut.getContext('2d'), ci = cd.getImageData(0, 0, W, H);
      for(let i = 0; i < N; i++) ci.data[i * 4 + 3] = Math.min(ci.data[i * 4 + 3], px[i * 4 + 3] < 20 ? 0 : 255);
      cd.putImageData(ci, 0, 0); return cut;
    }
    const med = k => { const v = border.map(i => px[i * 4 + k]).sort((a, b) => a - b); return v[v.length >> 1]; }, bg = [med(0), med(1), med(2)];
    const dist = i => Math.max(Math.abs(px[i * 4] - bg[0]), Math.abs(px[i * 4 + 1] - bg[1]), Math.abs(px[i * 4 + 2] - bg[2]));
    const T = 34, out = new Uint8Array(N), st = [];
    border.forEach(i => { if(dist(i) < T && !out[i]){ out[i] = 1; st.push(i); } });
    const nb = i => { const x = i % W, r = []; if(x > 0) r.push(i - 1); if(x < W - 1) r.push(i + 1); if(i >= W) r.push(i - W); if(i < N - W) r.push(i + W); return r; };
    while(st.length){ const i = st.pop(); for(const j of nb(i)) if(!out[j] && dist(j) < T){ out[j] = 1; st.push(j); } }
    // closed-in gaps of the very same colour (a bucket's handle, a swing's chains)
    const seen = new Uint8Array(N);
    for(let i = 0; i < N; i++) if(!out[i] && !seen[i] && dist(i) < 8){
      const reg = [i]; seen[i] = 1; for(let k = 0; k < reg.length; k++) for(const j of nb(reg[k])) if(!out[j] && !seen[j] && dist(j) < 8){ seen[j] = 1; reg.push(j); }
      if(reg.length > N * 0.0015) reg.forEach(j => { out[j] = 1; });
    }
    // soft edges, with the background's colour taken out of them
    for(let i = 0; i < N; i++){
      if(out[i]){ px[i * 4 + 3] = 0; continue; }
      if(!nb(i).some(j => out[j])) continue;
      const a = Math.max(0.05, Math.min(1, (dist(i) - T * 0.4) / (T * 1.8)));
      for(let k = 0; k < 3; k++) px[i * 4 + k] = Math.max(0, Math.min(255, Math.round((px[i * 4 + k] - (1 - a) * bg[k]) / a)));
      px[i * 4 + 3] = Math.round(a * 255);
    }
    // the outermost ring of each thing's pixels fades a little more, so no pale fringe of the old background shows
    const al = new Uint8Array(N); for(let i = 0; i < N; i++) al[i] = px[i * 4 + 3];
    for(let i = 0; i < N; i++) if(al[i] && nb(i).some(j => !al[j])) px[i * 4 + 3] = Math.round(al[i] * 0.45);
    ctx.putImageData(im, 0, 0); return c;
  }
  // the separate things in a picture: groups of touching pixels
  function blobs(c){
    const W = c.width, H = c.height, px = c.getContext('2d').getImageData(0, 0, W, H).data, N = W * H, lab = new Int32Array(N), out = [];
    for(let i = 0; i < N; i++) if(px[i * 4 + 3] > 64 && !lab[i]){
      const b = { x0: W, y0: H, x1: 0, y1: 0, n: 0 }, st = [i]; lab[i] = out.length + 1;
      while(st.length){ const j = st.pop(), x = j % W, y = (j - x) / W; b.n++; if(x < b.x0) b.x0 = x; if(x > b.x1) b.x1 = x; if(y < b.y0) b.y0 = y; if(y > b.y1) b.y1 = y;
        for(let dy = -1; dy <= 1; dy++) for(let dx = -1; dx <= 1; dx++){ const xx = x + dx, yy = y + dy, k = yy * W + xx;
          if(xx >= 0 && yy >= 0 && xx < W && yy < H && !lab[k] && px[k * 4 + 3] > 64){ lab[k] = out.length + 1; st.push(k); } } }
      out.push(b);
    }
    return out.filter(b => b.n > Math.max(6, N * 0.000004)).map(b => Object.assign(b, { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2 }));
  }
  const bands = (list, a, b) => { const s = list.slice().sort((p, q) => p[a] - q[a]), g = [];
    s.forEach(x => { const last = g[g.length - 1]; if(last && x[a] <= last.end) { last.items.push(x); last.end = Math.max(last.end, x[b]); } else g.push({ end: x[b], items: [x] }); });
    return g.map(x => x.items); };
  const gaps = (list, key, k) => { const s = list.slice().sort((p, q) => p[key] - q[key]); if(k <= 1) return [s];
    const cut = s.slice(1).map((x, i) => [x[key] - s[i][key], i + 1]).sort((p, q) => q[0] - p[0]).slice(0, k - 1).map(x => x[1]).sort((p, q) => p - q);
    return [0].concat(cut).map((c, i) => s.slice(c, cut[i] === undefined ? s.length : cut[i])); };
  const span = (g, a, b) => [Math.min(...g.map(x => x[a])), Math.max(...g.map(x => x[b]))];
  // split into k groups along one axis: by the big pieces where they fall into k clear bands (small pieces join the
  // nearest), else by the k-1 widest gaps between all the pieces
  function split(list, k, a, b, c){
    if(k <= 1) return [list];
    const big = Math.max(...list.map(x => x.n)), sig = list.filter(x => x.n > big * 0.004);
    const bs = bands(sig, a, b);
    if(bs.length === k){ const r = bs.map(g => g.slice()), sp = bs.map(g => span(g, a, b));
      list.filter(x => sig.indexOf(x) < 0).forEach(x => { let best = 0, bd = 1e9; sp.forEach((s, i) => { const dd = x[c] < s[0] ? s[0] - x[c] : x[c] > s[1] ? x[c] - s[1] : 0; if(dd < bd){ bd = dd; best = i; } }); r[best].push(x); });
      return r; }
    return gaps(list, c, k);
  }
  function arrange(bl, n, cols){
    if(n === 1) return [bl];
    const rows = split(bl, Math.ceil(n / cols), 'y0', 'y1', 'cy'), out = [];
    rows.sort((p, q) => span(p, 'y0', 'y1')[0] - span(q, 'y0', 'y1')[0]);
    rows.forEach((row, r) => { const g = split(row, Math.min(cols, n - r * cols), 'x0', 'x1', 'cx');
      g.sort((p, q) => span(p, 'x0', 'x1')[0] - span(q, 'x0', 'x1')[0]); out.push(...g); });
    return out;
  }
  function crop(c, group, max){
    const x0 = Math.max(0, Math.min(...group.map(b => b.x0)) - 2), y0 = Math.max(0, Math.min(...group.map(b => b.y0)) - 2);
    const x1 = Math.min(c.width, Math.max(...group.map(b => b.x1)) + 3), y1 = Math.min(c.height, Math.max(...group.map(b => b.y1)) + 3);
    const s = Math.min(1, max / Math.max(x1 - x0, y1 - y0)), o = canvas(Math.round((x1 - x0) * s), Math.round((y1 - y0) * s));
    o.getContext('2d').drawImage(c, x0, y0, x1 - x0, y1 - y0, 0, 0, o.width, o.height);
    return { url: o.toDataURL('image/webp', 0.86), w: o.width, h: o.height };
  }
  window.PHOTOS = {
    async find(url){ const c = cutBg(scaled(await load(url), 1600)); return blobs(c).map(b => [b.x0, b.y0, b.x1, b.y1, b.n]); },
    async scene(url, max){ const c = scaled(await load(url), max); return { url: c.toDataURL('image/webp', 0.82), w: c.width, h: c.height }; },
    // one thing: the biggest piece, and the pieces of some size or touching it (stray specks left out)
    async single(url, max){ const c = cutBg(scaled(await load(url), 1600)), b = blobs(c); if(!b.length) throw new Error('nothing in the picture');
      const L = b.reduce((p, q) => q.n > p.n ? q : p), m = Math.max(L.x1 - L.x0, L.y1 - L.y0) * 0.02;
      return crop(c, b.filter(q => q === L || (q.n > L.n * 0.02 && q.x0 < L.x1 + m && q.x1 > L.x0 - m && q.y0 < L.y1 + m && q.y1 > L.y0 - m)), max); },
    async sheet(url, n, cols, max){
      const c = cutBg(scaled(await load(url), 1600)), b = blobs(c), g = arrange(b, n, cols);
      if(g.length !== n || g.some(x => !x.length)) throw new Error('found ' + b.length + ' separate things, could not sort them into ' + n);
      return g.map(x => crop(c, x, max));
    },
    async raster(svg, w, h){ const c = canvas(w, h), i = await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(i, 0, 0, w, h); return c.toDataURL('image/png'); },
  };
};
// where each scene item goes: the separate pieces of its Fun drawing (boxes of shapes that touch), measured in the page
const MEASURE = function(){
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 400 400'); s.setAttribute('width', 400); s.setAttribute('height', 400); s.style.cssText = 'position:absolute;left:0;top:0';
  document.body.appendChild(s);
  const fo = { tint: '#4CC3A5', dark: '#358970', light: '#9FE0CF', h: () => true };
  const boxes = html => { s.innerHTML = html; const o = s.getBoundingClientRect(), r = []; for(const el of s.children){ const b = el.getBoundingClientRect(); if(b.width * b.height > 0) r.push([b.left - o.left, b.top - o.top, b.right - o.left, b.bottom - o.top]); } return r; };
  const cluster = bs => { bs = bs.map(b => b.slice()); let merged = true; while(merged){ merged = false;
    for(let i = 0; i < bs.length; i++) for(let j = i + 1; j < bs.length; j++){ const a = bs[i], c = bs[j], g = 4;
      if(a[0] - g < c[2] && c[0] - g < a[2] && a[1] - g < c[3] && c[1] - g < a[3]){ bs[i] = [Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.max(a[2], c[2]), Math.max(a[3], c[3])]; bs.splice(j, 1); merged = true; j--; } } }
    return bs.map(b => b.map(v => Math.round(v))); };
  const res = {};
  window.TwentyArt.CATEGORIES.filter(c => c.parts).forEach(c => { const p = c.parts; res[c.id] = { base: cluster(boxes(p.base(fo))), items: {} };
    p.items.forEach(i => { const b = cluster(boxes(i.draw(fo))); res[c.id].items[i.id] = b.length ? b : [[150, 150, 250, 250]]; }); });
  s.remove();
  return res;
};

async function browser(){
  const { serve, launch } = require(path.join(ROOT, 'tests', '_env.js'));
  const site = await serve(), b = await launch(), page = await (await b.newContext({ serviceWorkers: 'block' })).newPage();   // no offline copies: always the newest files
  await page.goto(site.url + 'twenty.html');
  await page.addScriptTag({ content: '(' + PAGE.toString() + ')()' });
  return { page, close: async () => { await b.close(); site.close(); } };
}
const findFile = (dir, name) => EXT.map(e => path.join(dir, name + e)).find(f => fs.existsSync(f));
const dataUrl = f => 'data:image/' + (path.extname(f) === '.jpg' ? 'jpeg' : path.extname(f).slice(1)) + ';base64,' + fs.readFileSync(f).toString('base64');
const save = (f, url) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')); };

async function build(only){
  const { page, close } = await browser();
  const layout = await page.evaluate('(' + MEASURE.toString() + ')()');
  const listFile = path.join(APP, 'twenty-photos.js');
  let all = {}; try { delete require.cache[listFile]; all = require(listFile); } catch(e){}
  let problems = 0;
  for(const ch of cats()){
    const id = ch.id, dir = path.join(SRC, id), p = PLAN[id];
    if(only.length && only.indexOf(id) < 0) continue;
    if(!p || !fs.existsSync(dir)) continue;
    const files = {}, out = path.join(APP, 'photos', id), put = (k, r) => { save(path.join(out, k + '.webp'), r.url); files[k] = [r.w, r.h]; };
    fs.rmSync(out, { recursive: true, force: true });
    const say = m => { console.log('  ' + id + ': ' + m); problems++; };
    const sc = findFile(dir, 'scene');
    if(sc) put('scene', await page.evaluate(([u, m]) => window.PHOTOS.scene(u, m), [dataUrl(sc), BIG_MAX]));
    for(const k of Object.keys(p.singles || {})){ const fl = findFile(dir, k);
      if(fl) try { put(k, await page.evaluate(([u, m]) => window.PHOTOS.single(u, m), [dataUrl(fl), p.items[k] ? ITEM_MAX : BIG_MAX])); } catch(e){ say(k + ': ' + e.message.split('\n')[0]); } }
    const sheets = sheetsOf(id);
    for(let i = 0; i < sheets.length; i++){
      const sh = sheets[i], fl = findFile(dir, 'sheet-' + (i + 1));
      if(fl) try { const r = await page.evaluate(([u, n, c, m]) => window.PHOTOS.sheet(u, n, c, m), [dataUrl(fl), sh.length, grid(sh.length).cols, ITEM_MAX]); sh.forEach((e, j) => put(e[0], r[j])); }
        catch(e){ say('sheet-' + (i + 1) + ': ' + e.message.split('\n')[0]); }
      for(const [k] of sh){ const one = findFile(dir, k); if(one) try { put(k, await page.evaluate(([u, m]) => window.PHOTOS.single(u, m), [dataUrl(one), ITEM_MAX])); } catch(e){ say(k + ': ' + e.message.split('\n')[0]); } }
    }
    if(!Object.keys(files).length){ delete all[id]; continue; }
    all[id] = { files };
    if(layout[id]) all[id].layout = layout[id];
    const missing = ['scene'].concat(Object.keys(p.singles || {}), sheets.flat().map(e => e[0])).filter(k => !files[k]);
    console.log(id + ': ' + Object.keys(files).length + ' photos' + (missing.length ? ', still to make: ' + missing.join(', ') : ''));
  }
  fs.writeFileSync(listFile, '// Made by tools/photos.js (node tools/photos.js build): the photos in app/photos/ for the $20 Challenge\'s Photo\n' +
    '// pictures, each with its size, and where the scenes put each item (measured from the Fun pictures). Don\'t edit by hand.\n' +
    '(function(root){\n  const PHOTOS = ' + JSON.stringify(all) + ';\n  if(typeof module !== \'undefined\' && module.exports) module.exports = PHOTOS;\n  else root.TwentyPhotos = PHOTOS;\n' +
    '})(typeof window !== \'undefined\' ? window : globalThis);\n');
  // check pictures: every cut-out, and the challenge built with every item (good, then bad)
  await page.reload();
  for(const id of Object.keys(all)){
    if(only.length && only.indexOf(id) < 0) continue;
    const ch = cats().find(c => c.id === id), good = ch.items.filter(i => !i.bad).map(i => i.id), bad = ch.items.filter(i => i.bad).map(i => i.id);
    const cut = Object.keys(all[id].files).filter(k => k !== 'scene');
    const html = '<body style="margin:0;font:13px Nunito,Arial;background:#fff;width:1240px"><div style="display:flex;gap:10px;padding:10px">' +
      [[], good, bad].map(o => '<div style="width:400px">' + window_draw(id, o) + '</div>').join('') + '</div><div style="display:flex;flex-wrap:wrap;gap:8px;padding:10px">' +
      cut.map(k => '<div style="width:140px;text-align:center"><div style="height:120px;display:flex;align-items:center;justify-content:center;background:repeating-conic-gradient(#ddd 0 25%,#fff 0 50%) 0/16px 16px">' +
        '<img src="photos/' + id + '/' + k + '.webp" style="max-width:130px;max-height:115px"></div>' + k + '</div>').join('') + '</div></body>';
    await page.evaluate(h => { document.documentElement.innerHTML = h; }, html);
    await page.evaluate(([id, sets]) => { document.querySelectorAll('[data-draw]').forEach((el, i) => { el.innerHTML = window.TwentyPhoto.draw(id, sets[i], { tint: '#4CC3A5' }); }); }, [id, [[], good, bad]]);
    await page.waitForTimeout(400);
    await page.setViewportSize({ width: 1240, height: 600 });
    await page.screenshot({ path: path.join(SRC, id, 'check.png'), fullPage: true });
  }
  await close();
  console.log((problems ? problems + ' problem(s) above. ' : '') + 'Check photos-src/<challenge>/check.png, then play it in the game (Pictures: Photo).');
}
const window_draw = () => '<div data-draw style="width:400px;height:400px"></div>';

// ---------- stand-in photos from the Real pictures (for testing the steps, not for the game)
async function fake(dir, only){
  const { page, close } = await browser();
  const layout = await page.evaluate('(' + MEASURE.toString() + ')()');
  const RL = require(path.join(APP, 'twenty-real.js')), K = RL.kit;
  const pic = (box, body, d) => K.svg(d, body).replace('viewBox="0 0 400 400"', 'viewBox="' + [box[0] - 4, box[1] - 4, box[2] - box[0] + 8, box[3] - box[1] + 8].join(' ') + '" width="' + (box[2] - box[0] + 8) * 2 + '" height="' + (box[3] - box[1] + 8) * 2 + '"').replace(/<g clip-path="url\(#frame\)">/, '<g>');
  for(const ch of cats()){
    const id = ch.id, p = PLAN[id], L = layout[id];
    if((only.length && only.indexOf(id) < 0) || !p || !L) continue;
    const to = path.join(dir, id); fs.mkdirSync(to, { recursive: true });
    const mk = () => { const d = K.defs(), o = K.mat(d, { t: '#FFFFFF', k: 'FFFFFF', h: () => true }); return { d, o, fo: { tint: '#F2F2F2', dark: '#C8C8C8', light: '#FFFFFF', h: () => true } }; };
    let m = mk();
    save(path.join(to, 'scene.png'), await page.evaluate(([s]) => window.PHOTOS.raster(s, 800, 800), [K.svg(m.d, K.back(id, m.o, m.fo))]));
    const bases = Object.keys(p.singles || {});
    for(let i = 0; i < bases.length; i++){ m = mk(); const box = bases[i] === 'base' ? [Math.min(...L.base.map(b => b[0])), Math.min(...L.base.map(b => b[1])), Math.max(...L.base.map(b => b[2])), Math.max(...L.base.map(b => b[3]))] : L.base[i];
      const body = K.base(id, m.o, m.fo).replace(/^<g filter="url\(#ds\)">/, '<g>');
      save(path.join(to, bases[i] + '.png'), await page.evaluate(([s, w, h]) => window.PHOTOS.raster(s, w, h), [pic(box, body, m.d), (box[2] - box[0] + 8) * 2, (box[3] - box[1] + 8) * 2])); }
    const sheets = sheetsOf(id);
    for(let i = 0; i < sheets.length; i++){
      const sh = sheets[i], { cols, rows } = grid(sh.length), cell = 300;
      let body = '';
      sh.forEach(([k], j) => { m = mk(); const it = ch.parts.items.find(x => x.id === k), box = L.items[k][0];
        const inner = K.item(id, it, m.o, m.fo).replace(/^<g filter="url\(#ds\)">/, '<g>'), s = Math.min(220 / (box[2] - box[0]), 220 / (box[3] - box[1]));
        const cx = (j % cols) * cell + cell / 2, cy = Math.floor(j / cols) * cell + cell / 2;
        body += m.d.out() + '<svg x="' + (cx - (box[2] - box[0]) * s / 2) + '" y="' + (cy - (box[3] - box[1]) * s / 2) + '" width="' + (box[2] - box[0]) * s + '" height="' + (box[3] - box[1]) * s +
          '" viewBox="' + box.join(' ').replace(/(\S+) (\S+) (\S+) (\S+)/, (x, a, b, c, d) => a + ' ' + b + ' ' + (c - a) + ' ' + (d - b)) + '">' + inner + '</svg>'; });
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + cols * cell + '" height="' + rows * cell + '"><rect width="100%" height="100%" fill="#fff"/>' + body + '</svg>';
      save(path.join(to, 'sheet-' + (i + 1) + '.png'), await page.evaluate(([s, w, h]) => window.PHOTOS.raster(s, w, h), [svg, cols * cell, rows * cell]));
    }
    console.log('fake ' + id);
  }
  await close();
}

const [cmd, ...rest] = process.argv.slice(2);
if(cmd === 'prompts') prompts();
else if(cmd === 'build') build(rest).catch(e => { console.error(e); process.exit(1); });
else if(cmd === 'find') browser().then(async ({ page, close }) => { console.log(JSON.stringify(await page.evaluate(u => window.PHOTOS.find(u), dataUrl(rest[0])))); await close(); });
else if(cmd === 'fake') fake(rest[0], rest.slice(1)).catch(e => { console.error(e); process.exit(1); });
else console.log('node tools/photos.js prompts | build [ids] | fake <dir> [ids]');
