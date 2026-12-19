// Imposter Game's rules: who is the imposter, who gives the first clue, which word and hint, and the points.
// No page code here, so tests/t_game.js can run the same rules in Node (and play thousands of rounds to check them).
(function(root){
  'use strict';

  /* How the picks are weighted. Everyone starts with a weight of 1; a pick is random in proportion to the weights.
     Why not "never twice in a row" or "the imposter never goes first"? Because each player knows their own card:
     with 3 players, if the last imposter could never be picked again, the other two would each know exactly who it
     is. So repeats and imposter starts stay possible, just much rarer than plain chance. */
  const TUNING = {
    repeatOnce: 0.3,    // the last round's imposter: under a third as likely as anyone else
    repeatTwice: 0.1,   // the imposter in each of the last two rounds: a tenth of that again (three in a row: rare)
    droughtRounds: 2,   // not the imposter for more than 2 rounds per player...
    droughtBoost: 1.5,  // ...half as likely again, so nobody waits for ever
    oddFirst: 0.5,      // the imposter gives the first clue half as often as anyone else
    starterAgain: 0.5   // last round's first clue-giver: half as likely to start again
  };

  // pick one item at random in proportion to its weight
  function weighted(items, weights, rng){
    const total = weights.reduce((a, b) => a + b, 0);
    let r = rng() * total;
    for(let i = 0; i < items.length; i++){ r -= weights[i]; if(r < 0) return items[i]; }
    return items[items.length - 1];
  }

  // history: earlier rounds, oldest first: [{ odd: [ids], first: id, players: [ids] }]
  function oddWeights(ids, history){
    const last = history[history.length - 1], before = history[history.length - 2];
    return ids.map(id => {
      let w = 1;
      const inLast = !!(last && last.odd.indexOf(id) >= 0), inBefore = !!(before && before.odd.indexOf(id) >= 0);
      if(inLast) w *= inBefore ? TUNING.repeatOnce * TUNING.repeatTwice : TUNING.repeatOnce;
      // rounds this player has played since they were last the imposter
      let since = 0;
      for(let i = history.length - 1; i >= 0; i--){
        const h = history[i];
        if(h.odd.indexOf(id) >= 0) break;
        if(!h.players || h.players.indexOf(id) >= 0) since++;
      }
      if(since > TUNING.droughtRounds * ids.length) w *= TUNING.droughtBoost;
      return w;
    });
  }

  // the imposter(s) for a new round: count of them, never the same player twice in one round
  function pickImposters(ids, history, count, rng){
    rng = rng || Math.random;
    const left = ids.slice(), chosen = [];
    const n = Math.max(1, Math.min(count || 1, ids.length - 2));
    while(chosen.length < n){
      const w = oddWeights(left, history || []);
      const id = weighted(left, w, rng);
      chosen.push(id); left.splice(left.indexOf(id), 1);
    }
    return chosen;
  }

  // who gives the first clue
  function pickStarter(ids, odd, history, rng){
    rng = rng || Math.random;
    const last = (history || [])[(history || []).length - 1];
    const w = ids.map(id => (odd.indexOf(id) >= 0 ? TUNING.oddFirst : 1) * (last && last.first === id ? TUNING.starterAgain : 1));
    return weighted(ids, w, rng);
  }

  // the clue order: from the starter, round the list
  function clueOrder(ids, starter){
    const i = Math.max(0, ids.indexOf(starter));
    return ids.slice(i).concat(ids.slice(0, i));
  }

  // every word as { id, word, emoji, level, cat, hints }; data is window.IMPOSTER_WORDS (app/words.js)
  function allWords(data){
    const out = [];
    data.forEach(c => c.words.forEach(line => {
      const [word, emoji, level, hints] = line.split('|');
      out.push({ id: c.id + ':' + word.toLowerCase(), word, emoji, level: +level, cat: c.id, hints: hints.split(';').map(s => s.trim()).filter(Boolean) });
    }));
    return out;
  }

  // the words a game can use: Kids is level 1 only, Everyone is every level; cats: the topics switched on
  function pool(words, mode, cats){
    return words.filter(w => (mode === 'all' || w.level === 1) && (!cats || cats.indexOf(w.cat) >= 0));
  }

  /* A word nobody has had yet (seen: ids already played, kept between games), from a different topic to last round's
     when there's a choice. When every word in the pool has been played, the pool starts again.
     Returns { word, seen } with the new seen list. */
  function pickWord(words, seen, lastCat, rng){
    rng = rng || Math.random;
    seen = (seen || []).slice();
    let fresh = words.filter(w => seen.indexOf(w.id) < 0);
    if(!fresh.length){
      const ids = words.map(w => w.id);
      seen = seen.filter(id => ids.indexOf(id) < 0);
      fresh = words.slice();
    }
    const other = fresh.filter(w => w.cat !== lastCat);
    const from = other.length ? other : fresh;
    const word = from[Math.floor(rng() * from.length)];
    seen.push(word.id);
    return { word, seen };
  }

  function pickHint(word, rng){
    rng = rng || Math.random;
    return word.hints[Math.floor(rng() * word.hints.length)];
  }

  /* Secret votes: votes is { voter: who they picked }, one each, the imposters' votes included (they vote too, so
     the vote screens give nobody away). Returns how many votes each player got, and which imposters are caught:
     an imposter is caught with more votes than anyone who isn't an imposter, so a tie at the top means they got away. */
  function countVotes(ids, odd, votes){
    const n = {};
    ids.forEach(id => { n[id] = 0; });
    Object.keys(votes).forEach(v => { if(votes[v] in n) n[votes[v]]++; });
    const topCrew = Math.max(0, ...ids.filter(id => odd.indexOf(id) < 0).map(id => n[id]));
    return { n, caught: odd.filter(id => n[id] > topCrew) };
  }

  /* Points for a round. odd: the imposters; accused: who was caught (the group's pick, or countVotes().caught);
     guessed: { id: true } for a caught imposter who then guessed the word. An imposter who got away: 2 points.
     Caught but guessed the word: 1 point. Everyone else, voting together: 1 point each if every imposter was caught.
     Voting in secret (votes given): 1 point for each person whose own vote was for an imposter. */
  function points(ids, odd, accused, guessed, votes){
    const p = {};
    ids.forEach(id => { p[id] = 0; });
    let allCaught = true;
    odd.forEach(id => {
      if(accused.indexOf(id) < 0){ p[id] += 2; allCaught = false; }
      else if(guessed && guessed[id]) p[id] += 1;
    });
    ids.forEach(id => {
      if(odd.indexOf(id) >= 0) return;
      if(votes ? odd.indexOf(votes[id]) >= 0 : allCaught) p[id] += 1;
    });
    return p;
  }

  const api = { TUNING, weighted, oddWeights, pickImposters, pickStarter, clueOrder, allWords, pool, pickWord, pickHint, countVotes, points };
  if(typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ImposterGame = api;
})(typeof window !== 'undefined' ? window : globalThis);
