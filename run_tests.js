// Runs every tests/t_*.js. Usage:  npm test            all tests
//                                  node run_tests.js game    just that one
// Needs Node 22 or newer and `npm install` once in this folder (Playwright drives Microsoft Edge, so no browser
// download). Screenshots land in tests/shots/.
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const ROOT = __dirname;
if(!fs.existsSync(path.join(ROOT, 'node_modules', 'playwright'))){ console.error('Playwright is not installed. Run this once here: npm install'); process.exit(1); }
const want = process.argv.slice(2);
const tests = fs.readdirSync(path.join(ROOT, 'tests')).filter(f => /^t_.*\.js$/.test(f) && (!want.length || want.includes(f.slice(2, -3)))).sort();
if(!tests.length){ console.error('No tests matched ' + want.join(' ')); process.exit(1); }
const failed = [];
for(const t of tests){
  console.log('\n== ' + t);
  const r = spawnSync(process.execPath, [path.join(ROOT, 'tests', t)], { cwd: ROOT, stdio: 'inherit' });
  if(r.status !== 0) failed.push(t);
}
console.log('\n' + (failed.length ? 'FAILED: ' + failed.join(', ') : 'All ' + tests.length + ' test files passed.') + '  Screenshots: tests/shots/');
process.exit(failed.length ? 1 : 0);
