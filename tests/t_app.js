// Imposter Game in Microsoft Edge: set up 3 players, pass the phone round, vote, reveal and score; at phone (390px) and
// tablet (820px) widths, light and dark. Screenshots land in tests/shots/.
const { ok, eq, done, serve, launch, shot, PHONE, TABLET } = require('./_env');

(async () => {
  const site = await serve(), browser = await launch();
  const errors = [];

  async function newPage(size, scheme){
    const ctx = await browser.newContext({ viewport: size, colorScheme: scheme, hasTouch: true, isMobile: size.width < 600 });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if(m.type() === 'error') errors.push(m.text()); });
    await page.goto(site.url + 'imposter.html');
    return { ctx, page };
  }
  const tap = async (page, sel) => { await page.waitForTimeout(550); await page.click(sel); };   // the round's buttons wait half a second on a new screen
  const noSideScroll = page => page.evaluate(() => document.scrollingElement.scrollWidth <= window.innerWidth);
  async function addPlayers(page, names){
    for(const n of names){ await page.fill('.add input', n); await page.press('.add input', 'Enter'); }
  }
  // pass the phone round: returns what each player saw
  async function passRound(page, name){
    const seen = [];
    const total = await page.$$eval('.dots i', d => d.length);
    for(let i = 0; i < total; i++){
      const who = await page.textContent('.screen h1');
      await tap(page, '[data-act="show"]');
      const kind = await page.getAttribute('.card', 'data-card');
      seen.push({ who, kind, word: kind === 'word' ? await page.textContent('.card h1') : null, hint: kind === 'odd' ? await page.$eval('.hint b', b => b.textContent).catch(() => null) : null });
      if(name) await page.waitForTimeout(400);   // the card's flip
      if(name && i === 0) await shot(page, name + '-card-' + kind);
      if(name && kind === 'odd' && !(seen.filter(s => s.kind === 'odd').length > 1)) await shot(page, name + '-card-odd');
      await tap(page, '[data-act="hide"]');
    }
    return seen;
  }

  // ==== phone, light: a whole round
  {
    const { ctx, page } = await newPage(PHONE, 'light');
    ok(await page.isVisible('text=Imposter Game') && await page.isDisabled('[data-act="start"]'), 'setup: Play waits for 3 players');
    await addPlayers(page, ['Amy', 'Ben', 'Cal']);
    eq(await page.$$eval('.players .name', n => n.map(x => x.textContent)), ['Amy', 'Ben', 'Cal'], 'three players added');
    const avatars = await page.$$eval('.players .avatar', b => b.map(x => x.textContent));
    ok(new Set(avatars).size === 3, 'each has their own picture (' + avatars.join(' ') + ')');
    await page.fill('.add input', 'amy'); await page.press('.add input', 'Enter');
    ok((await page.textContent('.players + .add + .err')).indexOf('Amy is already playing') >= 0 && (await page.$$('.players li')).length === 3, 'no two players with the same name');
    ok(await page.isDisabled('[data-act="odd"][data-v="2"]'), 'two imposters needs 6 players');
    ok(await page.isEnabled('[data-act="start"]'), 'Play ready');
    ok(await noSideScroll(page), 'setup: no sideways scrolling at 390px');
    await shot(page, 'phone-light-setup');

    await page.click('[data-act="start"]');
    ok((await page.textContent('.screen h1')) === 'Amy' && await page.isVisible('text=Pass the phone to'), 'pass the phone: Amy first');
    await shot(page, 'phone-light-pass');
    const seen = await passRound(page, 'phone-light');
    const odd = seen.filter(s => s.kind === 'odd'), crew = seen.filter(s => s.kind === 'word');
    ok(odd.length === 1 && crew.length === 2, 'one imposter, two with the word (' + seen.map(s => s.who + ':' + s.kind).join(', ') + ')');
    ok(crew[0].word && crew[0].word === crew[1].word, 'both see the same word (' + crew[0].word + ')');
    ok(odd[0].hint && odd[0].hint.toLowerCase().indexOf(crew[0].word.toLowerCase()) < 0, 'the imposter gets a hint (' + odd[0].hint + ')');

    const order = await page.$$eval('.order li', l => l.map(x => x.textContent));
    ok(order.length === 3 && /starts/.test(order[0]), 'clue time: everyone in order, the first marked (' + order.join(' / ') + ')');
    await shot(page, 'phone-light-clues');
    await tap(page, '[data-act="vote"]');
    ok(await page.isDisabled('[data-act="reveal"]'), 'vote: Reveal waits for a pick');
    await page.click('.pick:has-text("' + odd[0].who + '")');
    ok(await page.getAttribute('.pick:has-text("' + odd[0].who + '")', 'aria-pressed') === 'true', 'picked ' + odd[0].who);
    await shot(page, 'phone-light-vote');
    await tap(page, '[data-act="reveal"]');
    ok(await page.isVisible('text=Caught!') && !(await page.isVisible('.answer')), 'caught: the word stays hidden while the imposter has a guess');
    await shot(page, 'phone-light-guess');
    await tap(page, '[data-act="guess"][data-v="0"]');
    ok((await page.textContent('.answer h1')) === crew[0].word, 'then the word is shown');
    const scores = await page.$$eval('.scores li', l => l.map(x => x.textContent.replace(/\s+/g, ' ').trim()));
    ok(scores.filter(s => /\+1/.test(s)).length === 2 && scores.some(s => s.indexOf(odd[0].who) >= 0 && /0$/.test(s)), 'points: 1 each for catching them (' + scores.join(' | ') + ')');
    await page.waitForTimeout(400);
    ok(await noSideScroll(page), 'reveal: no sideways scrolling');
    await shot(page, 'phone-light-reveal');

    // next round: a new word, and the scores carry on
    await tap(page, '[data-act="next"]');
    const seen2 = await passRound(page);
    ok(seen2.filter(s => s.kind === 'word')[0].word !== crew[0].word, 'next round: a different word');
    // a reload in the middle of a card goes back to the pass screen, never someone's card
    await page.click('[data-act="quit"]').catch(() => {});
    await page.reload();
    ok(await page.isVisible('.hero') || await page.isVisible('.screen'), 'reload: the game picks up');
    await ctx.close();
  }

  // ==== reload while a card is showing: back to the pass screen
  {
    const { ctx, page } = await newPage(PHONE, 'light');
    await addPlayers(page, ['Dee', 'Eli', 'Fin']);
    await page.click('[data-act="start"]'); await tap(page, '[data-act="show"]');
    ok(await page.isVisible('.card'), 'a card is showing');
    await page.reload();
    ok(!(await page.isVisible('.card')) && (await page.textContent('.screen h1')) === 'Dee', 'reloaded: back to "pass the phone to Dee", not the card');
    // a double tap on "show me" must not skip past the card
    await page.click('[data-act="show"]'); await page.click('[data-act="hide"]').catch(() => {});
    ok(await page.isVisible('.card'), 'a quick double tap still leaves the card showing');
    await ctx.close();
  }

  // ==== settings: Kids / Everyone, topics, two imposters with 6 players
  {
    const { ctx, page } = await newPage(PHONE, 'light');
    await addPlayers(page, ['A1', 'B2', 'C3', 'D4', 'E5', 'F6']);
    await page.click('[data-act="odd"][data-v="2"]');
    await page.click('[data-act="mode"][data-v="all"]');
    ok(/473|4\d\d/.test(await page.textContent('.panel:nth-of-type(2) .note')), 'Everyone: all the words');
    // only Animals
    const chips = await page.$$eval('.chip', c => c.map(x => x.dataset.v));
    for(const c of chips) if(c !== 'animals') await page.click('.chip[data-v="' + c + '"]');
    await page.click('[data-act="start"]');
    const seen = await passRound(page);
    ok(seen.filter(s => s.kind === 'odd').length === 2, 'two imposters with 6 players');
    await tap(page, '[data-act="vote"]');
    await page.click('.pick >> nth=0'); await page.click('.pick >> nth=1'); await page.click('.pick >> nth=2');
    eq(await page.$$eval('.pick[aria-pressed="true"]', p => p.length), 2, 'two picks at most (the third replaces the first)');
    await ctx.close();
  }

  // ==== secret voting: everyone votes on their own, a point each for spotting the imposter
  for(const [size, scheme, name] of [[PHONE, 'light', 'phone-light'], [TABLET, 'dark', 'tablet-dark']]){
    const { ctx, page } = await newPage(size, scheme);
    await addPlayers(page, ['Gus', 'Hal', 'Ivy', 'Jo']);
    await page.click('[data-act="voting"][data-v="secret"]');
    ok(/votes on their own/.test(await page.textContent('.setting .note')), name + ': secret voting chosen');
    if(scheme === 'light') await shot(page, name + '-setup-secret');
    await page.click('[data-act="start"]');
    const seen = await passRound(page);
    const imp = seen.find(s => s.kind === 'odd').who, crew = seen.filter(s => s.kind === 'word').map(s => s.who);
    await tap(page, '[data-act="vote"]');
    ok((await page.textContent('.screen h1')) === 'Gus' && await page.isVisible('text=Vote 1 of 4'), name + ': pass the phone to vote, Gus first');
    // who each person votes for: the crew all pick the imposter except the last, who picks another crew member;
    // the imposter picks the one who got it wrong, so the imposter has the most votes alone
    const wrong = crew[crew.length - 1], wrongPick = crew[0];
    for(let i = 0; i < 4; i++){
      const who = await page.textContent('.screen h1');
      await tap(page, '[data-act="vshow"]');
      if(i === 1){ await page.reload(); ok(await page.isVisible('[data-act="vshow"]') && (await page.textContent('.screen h1')) === who, name + ': reload in a secret vote goes back to "pass the phone to ' + who + '"'); await tap(page, '[data-act="vshow"]'); }
      const names = await page.$$eval('.pick', p => p.map(x => x.textContent));
      ok(names.length === 3 && !names.some(n => n.indexOf(who) >= 0), name + ': ' + who + ' can\'t vote for themselves');
      ok(await page.isDisabled('[data-act="cast"]'), name + ': the vote waits for a pick');
      const pick = who === imp ? wrong : who === wrong ? wrongPick : imp;
      await page.click('.pick:has-text("' + pick + '")');
      if(i === 0) await shot(page, name + '-secret-vote');
      await tap(page, '[data-act="cast"]');
    }
    ok(await page.isVisible('text=Everyone\'s voted!'), name + ': everyone\'s voted, then reveal together');
    await tap(page, '[data-act="reveal"]');
    ok(await page.isVisible('text=Caught!'), name + ': most votes, caught (' + imp + ')');
    await tap(page, '[data-act="guess"][data-v="0"]');
    const votes = await page.$$eval('.panel:has(h2:text("Votes")) li', l => l.map(x => x.textContent.replace(/\s+/g, ' ').trim()));
    ok(votes.length === 4 && votes[0].indexOf(imp) >= 0 && /2$/.test(votes[0]), name + ': votes shown, most first (' + votes.join(' | ') + ')');
    const scores = await page.$$eval('.scores li', l => l.map(x => x.textContent.replace(/\s+/g, ' ').trim()));
    const plus = who => scores.some(s => s.indexOf(who) >= 0 && /\+1/.test(s));
    ok(crew.filter(c => c !== wrong).every(plus) && !plus(wrong) && !plus(imp), name + ': a point only for those who picked ' + imp + ', not ' + wrong);
    await page.waitForTimeout(400);
    ok(await noSideScroll(page), name + ': secret reveal, no sideways scrolling');
    await shot(page, name + '-secret-reveal');
    await ctx.close();
  }

  // ==== offline: once loaded, it plays with no signal
  {
    const { ctx, page } = await newPage(PHONE, 'light');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload(); await page.evaluate(() => navigator.serviceWorker.ready);
    await ctx.setOffline(true);
    await page.reload();
    ok(await page.isVisible('.hero h1'), 'offline: still opens');
    ok(await page.evaluate(() => document.fonts.check('900 20px Nunito')), 'offline: the rounded font is there too');
    await ctx.close();
  }

  // ==== the other looks: phone dark, tablet light and dark
  for(const [size, scheme, name] of [[PHONE, 'dark', 'phone-dark'], [TABLET, 'light', 'tablet-light'], [TABLET, 'dark', 'tablet-dark']]){
    const { ctx, page } = await newPage(size, scheme);
    await addPlayers(page, ['Grandma', 'Maximilian', 'Zo']);
    ok(await noSideScroll(page), name + ': no sideways scrolling');
    await shot(page, name + '-setup');
    await page.click('[data-act="start"]');
    await passRound(page, name);
    await tap(page, '[data-act="vote"]'); await page.click('.pick >> nth=0'); await tap(page, '[data-act="reveal"]');
    if(await page.isVisible('[data-act="guess"]')) await tap(page, '[data-act="guess"][data-v="1"]');
    await page.waitForTimeout(400);
    ok(await page.isVisible('.answer') && await noSideScroll(page), name + ': reveal shown');
    await shot(page, name + '-reveal');
    await ctx.close();
  }

  eq(errors, [], 'no errors in the page');
  await browser.close(); site.close();
  done();
})().catch(e => { console.error(e); process.exit(1); });
