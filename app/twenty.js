// The $20 Challenge: the bidding rules. No page code here, so the tests can run it in Node. The categories and their
// pictures are in twenty-art.js (load it first in the page).
(function(root){
  'use strict';
  const START = 20;   // each player's money

  const ART = typeof module !== 'undefined' && module.exports ? require('./twenty-art.js') : root.TwentyArt;
  const CATEGORIES = ART.CATEGORIES, shade = ART.shade;
  const byId = id => CATEGORIES.find(c => c.id === id);
  const article = c => c.article !== undefined ? c.article : c.an ? 'an ' : 'a ';   // "a pizza", "an ice cream", "Santa's sleigh"
  const buildA = c => 'Build ' + article(c) + c.name;
  const short = c => c.short || c.name;   // "Amy's sleigh", not "Amy's Santa's sleigh"
  const itemName = (cat, id) => (byId(cat).items.find(i => i.id === id) || { name: id }).name;

  // ---------- the bidding
  /* A game: every item of the category comes up once, in a random order. One player opens with a bid of at least
     $1 (they start in turn: player `first` opens item 1, the other item 2, and so on). Then players take turns to
     raise or to let the other have it. Nobody can bid more than they have. With passing on, the opener may pass
     once and the other player has to open instead. Someone who has run out can't bid, so the other player has to
     take the item for $1; if both have run out, items are free, to whoever has fewer (the opener on a tie). */
  function newGame(catId, opts, rng){
    rng = rng || Math.random; opts = opts || {};
    const cat = byId(catId), items = cat.items.map(i => i.id);
    for(let i = items.length - 1; i > 0; i--){ const j = Math.floor(rng() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
    const g = { cat: catId, items, i: 0, money: [START, START], owned: [[], []], paid: [[], []], first: opts.first ? 1 : 0, passing: !!opts.passing, log: [] };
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

  const api = { START, CATEGORIES, SEASONS: ART.SEASONS, byId, article, buildA, short, itemName, newGame, options, act, next, shade };
  if(typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Twenty = api;
})(typeof window !== 'undefined' ? window : globalThis);
