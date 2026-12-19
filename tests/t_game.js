// The rules (app/game.js) and the words (app/words.js): thousands of pretend rounds to check the weighting, and
// every word checked for a picture, hints that don't give it away, and no repeats.
const { ok, eq, done, load, rng } = require('./_env');
const { G, data, words } = load();

// ==== the words
const kids = G.pool(words, 'kids'), all = G.pool(words, 'all');
ok(all.length >= 450, all.length + ' words in all');
ok(kids.length >= 280, kids.length + ' of them for Kids');
console.log('     by topic: ' + data.map(c => c.label + ' ' + c.words.length).join(', '));
const names = words.map(w => w.word.toLowerCase());
eq(names.filter((n, i) => names.indexOf(n) !== i), [], 'no word twice');
const emoji = words.map(w => w.emoji);
eq(words.filter((w, i) => emoji.indexOf(w.emoji) !== i).map(w => w.word + ' ' + w.emoji), [], 'every word has its own picture');
eq(words.filter(w => !w.emoji || /[A-Za-z0-9]/.test(w.emoji)).map(w => w.word), [], 'every word has an emoji picture');
eq(words.filter(w => w.level !== 1 && w.level !== 2).map(w => w.word), [], 'every word is level 1 (Kids) or 2 (Everyone)');
eq(words.filter(w => w.hints.length < 3).map(w => w.word), [], 'every word has 3 hints to choose from');
// a hint mustn't hand over the word: no part of the word in the hint, and no long part of the hint in the word
const parts = s => s.toLowerCase().split(/[^a-zà-ÿ]+/).filter(Boolean);
const giveaway = words.filter(w => w.hints.some(h => {
  const hl = h.toLowerCase(), wl = w.word.toLowerCase();
  return parts(w.word).some(p => p.length >= 3 && hl.indexOf(p) >= 0) || parts(h).some(p => p.length >= 4 && wl.indexOf(p) >= 0);
})).map(w => w.word + ': ' + w.hints.join(', '));
eq(giveaway, [], 'no hint contains the word (or the word the hint)');
eq(data.map(c => c.id).filter((id, i, a) => a.indexOf(id) !== i), [], 'topic ids are all different');
// emoji from 2021 on (Unicode 14+) don't show on older phones: a few we know to avoid
const tooNew = ['🫠', '🫧', '🪸', '🛝', '🧌', '🫘', '🪩', '🫏', '🪼', '🫛', '🪿'];
eq(words.filter(w => tooNew.some(e => w.emoji.indexOf(e) >= 0)).map(w => w.word), [], 'no emoji too new for older phones');

// ==== the imposter: thousands of rounds, compared with picking at random
function play(n, rounds, seed, opts){
  opts = opts || {};
  const r = rng(seed), ids = Array.from({ length: n }, (_, i) => 'p' + i), history = [];
  const s = { repeats: 0, threes: 0, oddFirst: 0, starterAgain: 0, count: {}, longestWait: 0, wait: {} };
  ids.forEach(id => { s.count[id] = 0; s.wait[id] = 0; });
  for(let i = 0; i < rounds; i++){
    const odd = opts.random ? [ids[Math.floor(r() * n)]] : G.pickImposters(ids, history, opts.socks || 1, r);
    const first = opts.random ? ids[Math.floor(r() * n)] : G.pickStarter(ids, odd, history, r);
    const last = history[history.length - 1], before = history[history.length - 2];
    if(last && odd.some(id => last.odd.indexOf(id) >= 0)) s.repeats++;
    if(last && before && odd.some(id => last.odd.indexOf(id) >= 0 && before.odd.indexOf(id) >= 0)) s.threes++;
    if(odd.indexOf(first) >= 0) s.oddFirst++;
    if(last && last.first === first) s.starterAgain++;
    if(opts.socks === 2) s.twiceInOne = (s.twiceInOne || 0) + (odd.length !== 2 || odd[0] === odd[1] ? 1 : 0);
    ids.forEach(id => { if(odd.indexOf(id) >= 0){ s.count[id]++; s.wait[id] = 0; } else { s.wait[id]++; s.longestWait = Math.max(s.longestWait, s.wait[id]); } });
    history.push({ odd, first, players: ids });
    if(history.length > 60) history.shift();
  }
  const pc = x => Math.round(1000 * x / rounds) / 10;
  return { repeats: pc(s.repeats), threes: pc(s.threes), oddFirst: pc(s.oddFirst), starterAgain: pc(s.starterAgain),
    shares: ids.map(id => pc(s.count[id])), longestWait: s.longestWait, twiceInOne: s.twiceInOne || 0 };
}
const R = 30000;
const before3 = play(3, R, 1, { random: true }), now3 = play(3, R, 1);
console.log('     3 players, picked at random: ' + JSON.stringify(before3));
console.log('     3 players, weighted:         ' + JSON.stringify(now3));
ok(now3.repeats < 16 && now3.repeats > 5, '3 players: the same imposter twice in a row ' + now3.repeats + '% of rounds (at random: ' + before3.repeats + '%), but still possible, or the other two would know');
ok(now3.threes < 0.6, '3 players: three in a row ' + now3.threes + '% (at random: ' + before3.threes + '%)');
ok(now3.oddFirst < 24 && now3.oddFirst > 12, '3 players: the imposter gives the first clue ' + now3.oddFirst + '% of rounds (at random: ' + before3.oddFirst + '%)');
ok(now3.shares.every(x => x > 31 && x < 36), '3 players: everyone is the imposter about as often (' + now3.shares.join('%, ') + '%)');
ok(now3.starterAgain < 25, '3 players: the same person starts twice in a row ' + now3.starterAgain + '% (at random: ' + before3.starterAgain + '%)');
ok(now3.longestWait <= before3.longestWait, '3 players: longest wait to be the imposter ' + now3.longestWait + ' rounds (at random: ' + before3.longestWait + ')');

const before4 = play(4, R, 2, { random: true }), now4 = play(4, R, 2);
console.log('     4 players, at random: ' + JSON.stringify(before4) + '\n     4 players, weighted:  ' + JSON.stringify(now4));
ok(now4.repeats < 11 && now4.oddFirst < 17, '4 players: twice in a row ' + now4.repeats + '% (at random ' + before4.repeats + '%), imposter first ' + now4.oddFirst + '% (at random ' + before4.oddFirst + '%)');
ok(now4.shares.every(x => x > 22.5 && x < 27.5), '4 players: fair shares (' + now4.shares.join('%, ') + '%)');

const now8 = play(8, R, 3);
ok(now8.repeats < 5 && now8.shares.every(x => x > 10.5 && x < 14.5), '8 players: twice in a row ' + now8.repeats + '%, shares ' + now8.shares.join('%, ') + '%');

const two = play(7, 5000, 4, { socks: 2 });
ok(two.twiceInOne === 0, '2 imposters: always two different people');
ok(two.shares.every(x => x > 25 && x < 32), '2 imposters, 7 players: fair shares (' + two.shares.join('%, ') + '%)');
eq(G.pickImposters(['a', 'b', 'c'], [], 2, rng(5)).length, 1, 'never so many imposters that fewer than 2 players know the word');

// a new player joining part-way is treated like everyone else (no huge backlog of "owed" turns)
{
  const r = rng(6), history = [];
  for(let i = 0; i < 30; i++) history.push({ odd: [['a', 'b', 'c'][i % 3]], first: 'a', players: ['a', 'b', 'c'] });
  const w = G.oddWeights(['a', 'b', 'c', 'd'], history);
  ok(w[3] <= 1, 'a player who has just joined gets no extra weight (' + w.map(x => x.toFixed(2)).join(', ') + ')');
}

// ==== words: no repeats until every word in the pool has been played
{
  const r = rng(7), pool = G.pool(words, 'kids');
  let seen = [], got = [], last = null, sameCat = 0;
  for(let i = 0; i < pool.length; i++){
    const p = G.pickWord(pool, seen, last, r); seen = p.seen; got.push(p.word.id);
    if(p.word.cat === last) sameCat++;
    last = p.word.cat;
  }
  eq(new Set(got).size, pool.length, 'every Kids word once before any comes back (' + pool.length + ' rounds)');
  ok(sameCat <= 3, 'a different topic from last round (same topic twice ' + sameCat + ' times, only when nothing else was left)');
  const p = G.pickWord(pool, seen, last, r);
  ok(p.seen.length === 1 && pool.some(w => w.id === p.word.id), 'then the pool starts again');
  const animals = G.pool(words, 'all', ['animals']);
  ok(animals.length > 50 && animals.every(w => w.cat === 'animals'), 'topics: only the topics switched on');
  ok(G.pool(words, 'kids').every(w => w.level === 1), 'Kids: only level 1 words');
}

// ==== clue order and points
eq(G.clueOrder(['a', 'b', 'c', 'd'], 'c'), ['c', 'd', 'a', 'b'], 'clues go round from the starter');
eq(G.points(['a', 'b', 'c'], ['b'], ['b'], {}), { a: 1, b: 0, c: 1 }, 'imposter caught: everyone else 1 point');
eq(G.points(['a', 'b', 'c'], ['b'], ['b'], { b: true }), { a: 1, b: 1, c: 1 }, 'caught but guessed the word: the imposter gets 1 too');
eq(G.points(['a', 'b', 'c'], ['b'], ['a'], {}), { a: 0, b: 2, c: 0 }, 'imposter got away: 2 points');
eq(G.points(['a', 'b', 'c', 'd', 'e', 'f'], ['b', 'e'], ['b', 'a'], {}), { a: 0, b: 0, c: 0, d: 0, e: 2, f: 0 }, 'two imposters, one got away: 2 for them, nothing for the rest');
eq(G.points(['a', 'b', 'c', 'd', 'e', 'f'], ['b', 'e'], ['e', 'b'], { e: true }), { a: 1, b: 0, c: 1, d: 1, e: 1, f: 1 }, 'two imposters, both caught');

// ==== secret votes: everyone picks on their own
const four = ['a', 'b', 'c', 'd'];
eq(G.countVotes(four, ['b'], { a: 'b', b: 'c', c: 'b', d: 'a' }), { n: { a: 1, b: 2, c: 1, d: 0 }, caught: ['b'] }, 'secret: most votes for the imposter, caught');
eq(G.countVotes(four, ['b'], { a: 'b', b: 'c', c: 'd', d: 'c' }).caught, [], 'secret: someone else got more votes, the imposter got away');
eq(G.countVotes(four, ['b'], { a: 'b', b: 'c', c: 'b', d: 'c' }).caught, [], 'secret: a tie at the top, the imposter got away');
eq(G.countVotes(['a', 'b', 'c', 'd', 'e', 'f'], ['b', 'e'], { a: 'b', b: 'a', c: 'e', d: 'b', e: 'c', f: 'e' }).caught, ['b', 'e'],
  'secret, 2 imposters: both caught when each has more votes than anyone else');
eq(G.points(four, ['b'], ['b'], {}, { a: 'b', b: 'c', c: 'b', d: 'a' }), { a: 1, b: 0, c: 1, d: 0 }, 'secret, caught: a point only for those who voted for the imposter');
eq(G.points(four, ['b'], [], {}, { a: 'b', b: 'c', c: 'd', d: 'c' }), { a: 1, b: 2, c: 0, d: 0 }, 'secret, got away: 2 for the imposter, and still 1 for anyone who spotted them');
eq(G.points(four, ['b'], ['b'], { b: true }, { a: 'b', b: 'c', c: 'b', d: 'b' }), { a: 1, b: 1, c: 1, d: 1 }, 'secret, caught but guessed the word: 1 for the imposter too');
eq(G.points(['a', 'b', 'c', 'd', 'e', 'f'], ['b', 'e'], ['b'], {}, { a: 'b', b: 'a', c: 'e', d: 'b', e: 'c', f: 'a' }), { a: 1, b: 0, c: 1, d: 1, e: 2, f: 0 },
  'secret, 2 imposters: a point for picking either one');

done();
