// Shared bits for the tests. Run them with `npm test` (or `node run_tests.js game`) from the project folder.
// OS_BROWSER = msedge | chrome | chromium (default msedge), OS_SHOTS = folder for screenshots (default tests/shots).
const path = require('path'), fs = require('fs'), http = require('http');
const APP = path.join(__dirname, '..', 'app');
const SHOTS = process.env.OS_SHOTS || path.join(__dirname, 'shots');
const PHONE = { width: 390, height: 844 }, TABLET = { width: 820, height: 1180 };

let fails = 0;
function ok(cond, msg){ console.log((cond ? 'ok   ' : 'FAIL ') + msg); if(!cond) fails++; return !!cond; }
function eq(a, b, msg){ const same = JSON.stringify(a) === JSON.stringify(b); ok(same, msg + (same ? '' : '\n       got      ' + JSON.stringify(a) + '\n       expected ' + JSON.stringify(b))); return same; }
function done(){ console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0); }

// the game's rules and words, as the page loads them
function load(){
  global.window = global.window || {};
  delete require.cache[require.resolve(path.join(APP, 'words.js'))];
  require(path.join(APP, 'words.js'));
  const G = require(path.join(APP, 'game.js'));
  return { G, data: window.IMPOSTER_WORDS, words: G.allWords(window.IMPOSTER_WORDS) };
}

// a repeatable random number generator, so a failing run can be run again
function rng(seed){
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// app/ on localhost (a service worker needs http, not file:)
function serve(){
  const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if(p.endsWith('/')) p += 'index.html';
    const file = path.join(APP, path.normalize(p));
    if(!file.startsWith(APP) || !fs.existsSync(file)){ res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({ url: 'http://127.0.0.1:' + server.address().port + '/', close: () => server.close() })));
}

function launch(){
  const { chromium } = require('playwright');
  const ch = process.env.OS_BROWSER || 'msedge';
  return chromium.launch(ch === 'chromium' ? {} : { channel: ch });
}
function shot(page, name){ fs.mkdirSync(SHOTS, { recursive: true }); return page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true }); }

module.exports = { ok, eq, done, load, rng, serve, launch, shot, PHONE, TABLET };
