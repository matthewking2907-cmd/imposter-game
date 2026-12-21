// The $20 Challenge's rules and pictures, in Node: every item drawn, the bidding cases, and thousands of random games.
const path = require('path');
const { ok, eq, done, rng } = require('./_env');
const T = require(path.join(__dirname, '..', 'app', 'twenty.js'));

// ==== the categories and their pictures
ok(T.CATEGORIES.length >= 24 && T.CATEGORIES.every(c => !c.season || T.SEASONS[c.season]), T.CATEGORIES.length + ' categories: ' + T.CATEGORIES.map(c => c.name).join(', '));
for(const c of T.CATEGORIES){
  const ids = c.items.map(i => i.id);
  ok(ids.length === 10 && new Set(ids).size === ids.length && new Set(c.items.map(i => i.name)).size === ids.length, c.name + ': ' + ids.length + ' items, all different');
  const base = c.draw([], {});
  const flat = ids.filter(id => c.draw([id], {}) === base);
  ok(!flat.length, c.name + ': every item shows in the picture' + (flat.length ? ' (not ' + flat.join(', ') + ')' : ''));
  // any mix makes a whole picture: no broken numbers in it
  const r = rng(c.id.length * 7);
  let bad = 0;
  for(let k = 0; k < 300; k++){ const own = ids.filter(() => r() < 0.5); const s = c.draw(own, { tint: '#B48CFF' }); if(/NaN|undefined|Infinity/.test(s) || !/^<svg[\s\S]*<\/svg>$/.test(s)) bad++; }
  ok(!bad && !/NaN|undefined/.test(c.draw(ids, {})), c.name + ': 300 random mixes, every picture complete');
}

// ==== bidding, case by case
const cat = 'pizza';
{
  const g = T.newGame(cat, {}, rng(1));
  eq(T.options(g), { who: 0, min: 1, max: 20, canPass: false, canLetGo: false }, 'player 1 opens item 1: $1 to $20, no passing');
  T.act(g, { type: 'bid', amount: 1 });
  eq([T.options(g).who, T.options(g).min, T.options(g).canLetGo], [1, 2, true], 'then player 2 can raise from $2, or let it go');
  T.act(g, { type: 'letgo' });
  eq([g.won.to, g.won.price, g.money], [0, 1, [19, 20]], 'let go: the opener takes it for $1');
  T.next(g);
  eq(T.options(g).who, 1, 'player 2 opens item 2');
  T.act(g, { type: 'bid', amount: 3 }); T.act(g, { type: 'bid', amount: 5 }); T.act(g, { type: 'letgo' });
  eq([g.won.to, g.won.price, g.money], [0, 5, [14, 20]], 'raised to $5 and let go: player 1 pays $5');
  T.next(g); T.act(g, { type: 'bid', amount: 1 }); T.act(g, { type: 'letgo' }); T.next(g);
  eq([T.options(g).who, g.money], [1, [13, 20]], 'item 4: player 2 opens, player 1 has $13');
  T.act(g, { type: 'bid', amount: 13 });
  eq([g.won.to, g.won.price, g.won.how], [1, 13, 'top'], 'a bid the other can\'t beat wins straight away');
  let threw = false; try{ T.next(g); T.act(g, { type: 'bid', amount: 21 }); }catch(e){ threw = true; }
  ok(threw, 'nobody can bid more than they have');
}
{
  const g = T.newGame(cat, { passing: true }, rng(2));
  ok(T.options(g).canPass, 'passing on: the opener can pass');
  T.act(g, { type: 'pass' });
  eq([T.options(g).who, T.options(g).canPass], [1, false], 'then the other player has to open');
  T.act(g, { type: 'bid', amount: 1 }); T.act(g, { type: 'letgo' });
  eq([g.won.to, g.won.price], [1, 1], 'and takes it for $1 if not raised');
}
{
  // start item 1 again with player 1 out of money
  const g2 = T.newGame(cat, {}, rng(3)); g2.money = [0, 5]; g2.i = -1; T.next(g2);
  eq([T.options(g2).who, T.options(g2).canPass], [1, false], 'opener out of money: the other player has to open');
  const g3 = T.newGame(cat, {}, rng(3)); g3.money = [0, 0]; g3.owned = [['x'], []]; g3.i = -1; T.next(g3);
  eq([g3.won.to, g3.won.price, g3.won.how], [1, 0, 'free'], 'both out of money: free, to whoever has fewer');
}

// ==== thousands of random games
for(const passing of [false, true]){
  const r = rng(passing ? 9 : 8);
  let games = 0, problems = [], free = 0, prices = 0, items = 0;
  for(let n = 0; n < 4000; n++){
    const c = T.CATEGORIES[n % T.CATEGORIES.length];
    const g = T.newGame(c.id, { passing, first: n % 2 }, r);
    let moves = 0;
    while(!g.done){
      if(g.won){
        if(g.won.price === 0) free++; else prices += g.won.price;
        items++; T.next(g); continue;
      }
      const o = T.options(g), x = r();
      if(o.canPass && x < 0.2) T.act(g, { type: 'pass' });
      else if(o.canLetGo && (!o.canRaise || x < 0.5)) T.act(g, { type: 'letgo' });
      else T.act(g, { type: 'bid', amount: o.min + Math.floor(r() * Math.min(4, o.max - o.min + 1)) });
      if(++moves > 500){ problems.push('stuck'); break; }
    }
    const all = g.owned[0].concat(g.owned[1]).sort(), want = c.items.map(i => i.id).sort();
    if(JSON.stringify(all) !== JSON.stringify(want)) problems.push('items ' + c.id);
    if(g.money.some(m => m < 0)) problems.push('money below 0');
    [0, 1].forEach(p => { if(T.START - g.paid[p].reduce((a, b) => a + b, 0) !== g.money[p]) problems.push('money adds up'); });
    if(g.log.some((w, i) => w.how === 'free' && w.price !== 0)) problems.push('free not free');
    games++;
  }
  eq(problems.slice(0, 3), [], (passing ? 'passing on' : 'no passing') + ': ' + games + ' random games, every item owned once, money right (' + free + ' free items of ' + items + ', average price $' + (prices / (items - free)).toFixed(1) + ')');
}

done();
