// The $20 Challenge: the bidding rules. No page code here, so the tests can run it in Node. The categories and their
// pictures are in twenty-art.js (load it first in the page).
(function(root){
  'use strict';
  const START = 20;   // each player's money
  const PER_GAME = 10;   // items in a game
  const BAD_PER_GAME = 2;   // of those, bad ones (when bad items are on)
  const REMEMBER = 2;   // games of each challenge remembered, so the next one brings items not seen lately

  const ART = typeof module !== 'undefined' && module.exports ? require('./twenty-art.js') : root.TwentyArt;
  const CATEGORIES = ART.CATEGORIES, shade = ART.shade;
  // the "Real" pictures (twenty-real.js), for older players: the same items, drawn with depth
  const REAL = (typeof module !== 'undefined' && module.exports ? require('./twenty-real.js') : root.TwentyReal || { REAL: {} }).REAL;
  // draw a category's picture in a style: 'fun' (twenty-art.js) or 'real'
  const PHOTO = (typeof module !== 'undefined' && module.exports ? require('./twenty-photo.js') : root.TwentyPhoto) || null;
  // Photo pictures where the challenge has its photos, Real ones where it doesn't yet
  const drawIn = (c, style, owned, opts) => style === 'photo' && PHOTO && PHOTO.has(c.id) ? PHOTO.draw(c.id, owned, opts) :
    (style !== 'fun' && REAL[c.id] ? REAL[c.id] : c.draw)(owned, opts);
  const byId = id => CATEGORIES.find(c => c.id === id);
  const article = c => c.article !== undefined ? c.article : c.an ? 'an ' : 'a ';   // "a pizza", "an ice cream", "Santa's sleigh"
  const buildA = c => 'Build ' + article(c) + c.name;
  const short = c => c.short || c.name;   // "Amy's sleigh", not "Amy's Santa's sleigh"
  const itemOf = (cat, id) => byId(cat).items.find(i => i.id === id) || { id, name: id };
  const itemName = (cat, id) => itemOf(cat, id).name;
  const isBad = (cat, id) => !!itemOf(cat, id).bad;

  /* Which items a game uses: PER_GAME of the category's items (BAD_PER_GAME of them bad, with bad items on).
     Items left out of the last games come first, so playing the same challenge again brings fresh ones.
     recent: the item lists of the last games of this category, newest first. */
  function pick(cat, n, recent, rng){
    const seen = id => (recent || []).reduce((k, list, age) => k + (list.indexOf(id) >= 0 ? (REMEMBER + 1 - age) : 0), 0);
    return cat.slice().map(i => ({ id: i.id, k: seen(i.id) + rng() })).sort((a, b) => a.k - b.k).slice(0, n).map(i => i.id);
  }
  function chooseItems(catId, opts, rng){
    const items = byId(catId).items, good = items.filter(i => !i.bad), bad = items.filter(i => i.bad);
    const nBad = opts.bad ? Math.min(BAD_PER_GAME, bad.length) : 0;
    return pick(good, PER_GAME - nBad, opts.recent, rng).concat(pick(bad, nBad, opts.recent, rng));
  }

  // ---------- the bidding
  /* A game: the chosen items come up once each, in a random order. One player opens with a bid of at least
     $1 (they start in turn: player `first` opens item 1, the other item 2, and so on). Then players take turns to
     raise or to let the other have it. Nobody can bid more than they have. With passing on, the opener may pass
     once and the other player has to open instead. Someone who has run out can't bid, so the other player has to
     take the item for $1; if both have run out, items are free, to whoever has fewer (the opener on a tie). */
  function newGame(catId, opts, rng){
    rng = rng || Math.random; opts = opts || {};
    const items = chooseItems(catId, opts, rng);
    for(let i = items.length - 1; i > 0; i--){ const j = Math.floor(rng() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
    const g = { cat: catId, items, i: 0, money: [START, START], owned: [[], []], paid: [[], []], first: opts.first ? 1 : 0, passing: !!opts.passing, bad: !!opts.bad, log: [] };
    return startItem(g);
  }
  function startItem(g){
    g.opener = (g.first + g.i) % 2; g.turn = g.opener; g.bid = null; g.passed = false; g.won = null;
    if(g.money[g.turn] < 1){
      const o = 1 - g.turn;
      if(g.money[o] >= 1){ g.turn = o; g.forced = true; }
      else { const to = g.owned[0].length === g.owned[1].length ? g.opener : g.owned[0].length < g.owned[1].length ? 0 : 1; return award(g, to, 0, 'free'); }
    }
    else g.forced = false;
    return g;
  }
  // what the player whose turn it is can do now
  function options(g){
    if(g.won || g.i >= g.items.length) return null;
    const me = g.turn, other = 1 - me, cash = g.money[me];
    if(!g.bid) return { who: me, min: 1, max: cash, canPass: g.passing && !g.passed && !g.forced && g.money[other] >= 1, canLetGo: false };
    return { who: me, min: g.bid.amount + 1, max: cash, canRaise: cash > g.bid.amount, canPass: false, canLetGo: true, bid: g.bid };
  }
  function act(g, a){
    const o = options(g);
    if(!o) throw new Error('no bidding now');
    if(a.type === 'bid'){
      const n = Math.floor(a.amount);
      if(!(n >= o.min && n <= o.max)) throw new Error('bid must be $' + o.min + ' to $' + o.max);
      g.bid = { amount: n, by: o.who }; g.turn = 1 - o.who;
      // the other player can't go higher: theirs straight away
      if(g.money[g.turn] <= n) return award(g, o.who, n, 'top');
      return g;
    }
    if(a.type === 'pass'){ if(!o.canPass) throw new Error('no passing now'); g.passed = true; g.turn = 1 - o.who; return g; }
    if(a.type === 'letgo'){ if(!o.canLetGo) throw new Error('nothing to let go'); return award(g, g.bid.by, g.bid.amount, 'bid'); }
    throw new Error('unknown move ' + a.type);
  }
  function award(g, to, price, how){
    const item = g.items[g.i];
    g.money[to] -= price; g.owned[to].push(item); g.paid[to].push(price);
    g.won = { item, to, price, how }; g.log.push(g.won);
    return g;
  }
  function next(g){ g.i++; if(g.i >= g.items.length){ g.won = null; g.done = true; return g; } return startItem(g); }

  const api = { REAL, PHOTO, drawIn, START, PER_GAME, BAD_PER_GAME, REMEMBER, CATEGORIES, chooseItems, isBad, SEASONS: ART.SEASONS, byId, article, buildA, short, itemName, newGame, options, act, next, shade };
  if(typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Twenty = api;
})(typeof window !== 'undefined' ? window : globalThis);
