// The $20 Challenge's rules and pictures, in Node: every item drawn, the bidding cases, and thousands of random games.
const path = require('path');
const { ok, eq, done, rng } = require('./_env');
const T = require(path.join(__dirname, '..', 'app', 'twenty.js'));

// ==== the categories and their pictures
ok(T.CATEGORIES.length >= 24 && T.CATEGORIES.every(c => !c.season || T.SEASONS[c.season]), T.CATEGORIES.length + ' categories: ' + T.CATEGORIES.map(c => c.name).join(', '));
for(const c of T.CATEGORIES){
  const ids = c.items.map(i => i.id);
  const nBad = c.items.filter(i => i.bad).length;
  ok(ids.length - nBad === 14 && nBad >= 3 && new Set(ids).size === ids.length && new Set(c.items.map(i => i.name)).size === ids.length, c.name + ': 14 items and ' + nBad + ' bad ones, all different');
  const base = c.draw([], {});
  const flat = ids.filter(id => c.draw([id], {}) === base);
  ok(!flat.length, c.name + ': every item shows in the picture' + (flat.length ? ' (not ' + flat.join(', ') + ')' : ''));
  // any mix makes a whole picture: no broken numbers in it
  const r = rng(c.id.length * 7);
  let bad = 0;
  for(let k = 0; k < 300; k++){ const own = ids.filter(() => r() < 0.5); const s = c.draw(own, { tint: '#B48CFF' }); if(/NaN|undefined|Infinity/.test(s) || !/^<svg[\s\S]*<\/svg>$/.test(s)) bad++; }
  ok(!bad && !/NaN|undefined/.test(c.draw(ids, {})), c.name + ': 300 random mixes, every picture complete');
}

// ==== the Real pictures: every challenge, every item
for(const c of T.CATEGORIES){
  const draw = T.REAL[c.id];
  if(!draw){ ok(false, c.name + ': has Real pictures'); continue; }
  const ids = c.items.map(i => i.id), base = draw([], {});
  const flat = ids.filter(id => draw([id], {}) === base);
  const r = rng(c.id.length * 13);
  let bad = 0;
  for(let k = 0; k < 200; k++){ const own = ids.filter(() => r() < 0.5); const s2 = draw(own, { tint: '#B48CFF' }); if(/NaN|undefined|Infinity/.test(s2) || !/^<svg[\s\S]*<\/svg>$/.test(s2)) bad++; }
  // a picture in the player's colour mustn't share a colour gradient's name with the other player's
  const a1 = draw(ids, { tint: '#4CC3A5' }), a2 = draw(ids, { tint: '#B48CFF' });
  const grads = sv => (sv.match(/<(?:linear|radial)Gradient id="[^"]+"[\s\S]*?<\/(?:linear|radial)Gradient>/g) || []);
  const clash = grads(a1).filter(g => { const id = g.match(/id="([^"]+)"/)[1]; const other = grads(a2).find(x => x.indexOf('id="' + id + '"') >= 0); return other && other !== g; });
  ok(!flat.length && !bad && !clash.length, c.name + ': Real pictures, every item shows, 200 random mixes complete' + (flat.length ? ' (not ' + flat.join(', ') + ')' : '') + (clash.length ? ' (gradient names clash: ' + clash.map(g => g.match(/id="([^"]+)"/)[1]).join(', ') + ')' : ''));
}

// ==== the Photo pictures: the plan of what to photograph covers every item, and with a stand-in list of photos every
// challenge puts each photo in, draws the rest, and falls back to Real where it can't do without a missing photo
{
  const PLAN = require(path.join(__dirname, '..', 'tools', 'photo-plan.js')), P = T.PHOTO;
  const fake = {};
  for(const c of T.CATEGORIES){
    const p = PLAN[c.id], ids = c.items.map(i => i.id);
    if(!p){ ok(false, c.name + ': has a photo plan'); continue; }
    eq(Object.keys(p.items).sort(), ids.slice().sort(), c.name + ': the photo plan lists every item');
    const files = { scene: [900, 900] };
    Object.keys(p.singles || {}).concat(Object.keys(p.parts || {}), ids.filter(id => p.items[id])).forEach((k, n) => { files[k] = [120 + n * 7, 90 + (n * 13) % 60]; });
    fake[c.id] = { files };
    if(c.parts) fake[c.id].layout = { base: [[110, 120, 290, 340]], items: Object.fromEntries(ids.map((id, n) => [id, n % 3 ? [[20 + n * 17, 30 + n * 11, 80 + n * 17, 90 + n * 11]] : [[30, 40, 90, 100], [300, 60, 360, 120]]])) };
  }
  P.use(fake);
  for(const c of T.CATEGORIES){
    const p = PLAN[c.id], ids = c.items.map(i => i.id), photos = ids.filter(id => p.items[id]);
    const all = T.drawIn(c, 'photo', ids, { tint: '#4CC3A5' });
    const missing = photos.filter(id => all.indexOf('href="photos/' + c.id + '/' + id + '.webp"') < 0);
    const r = rng(c.id.length * 17);
    let bad = 0;
    for(let k = 0; k < 200; k++){ const own = ids.filter(() => r() < 0.5); const s = T.drawIn(c, 'photo', own, { tint: '#B48CFF' }); if(/NaN|undefined|Infinity/.test(s) || !/^<svg[\s\S]*<\/svg>$/.test(s) || s.indexOf('photos/' + c.id + '/scene.webp') < 0) bad++; }
    const a2 = T.drawIn(c, 'photo', ids, { tint: '#B48CFF' });
    const defs = sv => (sv.match(/<(linearGradient|radialGradient|filter) id="[^"]+"[\s\S]*?<\/(?:linearGradient|radialGradient|filter)>/g) || []);
    const clash = defs(all).filter(g => { const id = g.match(/id="([^"]+)"/)[1]; const other = defs(a2).find(x => x.indexOf('id="' + id + '"') >= 0); return other && other !== g; });
    ok(!missing.length && !bad && !clash.length, c.name + ': Photo pictures, every photo in, 200 random mixes complete' + (missing.length ? ' (no photo of ' + missing.join(', ') + ')' : '') + (clash.length ? ' (names clash: ' + clash.length + ')' : ''));
    // a photo not made yet
    const gone = photos[0], keep = fake[c.id].files[gone];
    delete fake[c.id].files[gone]; P.use(fake);
    const s = T.drawIn(c, 'photo', [gone], { tint: '#4CC3A5' });
    if(c.parts) ok(s.indexOf('/' + gone + '.webp') < 0 && s !== T.drawIn(c, 'photo', [], { tint: '#4CC3A5' }), c.name + ': with no photo of ' + gone + ', it is drawn instead');
    else ok(s === T.REAL[c.id]([gone], { tint: '#4CC3A5' }) && T.drawIn(c, 'photo', [photos[1]], {}).indexOf('<image') >= 0, c.name + ': with no photo of ' + gone + ', that picture is Real (others still Photo)');
    fake[c.id].files[gone] = keep; P.use(fake);
  }
  delete fake.castle; P.use(fake);
  ok(!P.has('castle') && T.drawIn(T.byId('castle'), 'photo', ['dragon'], {}) === T.REAL.castle(['dragon'], {}), 'a challenge with no photos yet: Photo pictures are Real');
  P.use(require(path.join(__dirname, '..', 'app', 'twenty-photos.js')));
}

// ==== which items a game uses
{
  const r = rng(5);
  let wrong = 0, repeats = 0, games = 0, worst = 0;
  for(const c of T.CATEGORIES){
    for(const bad of [false, true]){
      const recent = [];
      for(let n = 0; n < 12; n++){
        const items = T.newGame(c.id, { bad, recent }, r).items, nBad = items.filter(id => T.isBad(c.id, id)).length;
        if(items.length !== T.PER_GAME || new Set(items).size !== items.length || nBad !== (bad ? T.BAD_PER_GAME : 0)) wrong++;
        // the good items not in the last game all come up in this one
        if(recent.length){ const good = c.items.filter(i => !i.bad).map(i => i.id), fresh = good.filter(id => recent[0].indexOf(id) < 0);
          if(fresh.some(id => items.indexOf(id) < 0)) wrong++;
          const again = items.filter(id => recent[0].indexOf(id) >= 0 && !T.isBad(c.id, id)).length; repeats += again; worst = Math.max(worst, again); games++; }
        recent.unshift(items); recent.length = Math.min(recent.length, T.REMEMBER);
      }
    }
  }
  ok(!wrong, 'every game: ' + T.PER_GAME + ' different items, ' + T.BAD_PER_GAME + ' bad ones only with bad items on, and every item left out last time comes up');
  ok(worst <= T.PER_GAME - 4, 'playing the same challenge again: on average ' + (repeats / games).toFixed(1) + ' of the good items were in the game before (at most ' + worst + ')');
  // over many games, every item still comes up
  const seen = {}; const rr = rng(6);
  for(let n = 0; n < 200; n++) T.newGame('pizza', { bad: true }, rr).items.forEach(id => { seen[id] = 1; });
  eq(Object.keys(seen).length, T.byId('pizza').items.length, 'every item, good and bad, comes up sometimes');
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
    const g = T.newGame(c.id, { passing, first: n % 2, bad: n % 3 === 0 }, r);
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
    const all = g.owned[0].concat(g.owned[1]).sort(), want = g.items.slice().sort();
    if(all.length !== T.PER_GAME) problems.push('not ' + T.PER_GAME + ' items');
    if(JSON.stringify(all) !== JSON.stringify(want)) problems.push('items ' + c.id);
    if(g.money.some(m => m < 0)) problems.push('money below 0');
    [0, 1].forEach(p => { if(T.START - g.paid[p].reduce((a, b) => a + b, 0) !== g.money[p]) problems.push('money adds up'); });
    if(g.log.some((w, i) => w.how === 'free' && w.price !== 0)) problems.push('free not free');
    games++;
  }
  eq(problems.slice(0, 3), [], (passing ? 'passing on' : 'no passing') + ': ' + games + ' random games, every item owned once, money right (' + free + ' free items of ' + items + ', average price $' + (prices / (items - free)).toFixed(1) + ')');
}

done();
