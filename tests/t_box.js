// The Viral Gamesbox home page and the $20 Challenge in Microsoft Edge: whole games at phone (390px) and tablet (820px)
// widths, light and dark. Screenshots land in tests/shots/.
const { ok, eq, done, serve, launch, shot, rng, PHONE, TABLET } = require('./_env');
const fs = require('fs'), path = require('path');

(async () => {
  const site = await serve(), browser = await launch();
  const errors = [];
  async function newPage(size, scheme, url){
    const ctx = await browser.newContext({ viewport: size, colorScheme: scheme, hasTouch: true, isMobile: size.width < 600 });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if(m.type() === 'error') errors.push(m.text()); });
    await page.goto(site.url + (url || ''));
    return { ctx, page };
  }
  const tap = async (page, sel) => { await page.waitForTimeout(500); await page.click(sel); };
  const noSideScroll = page => page.evaluate(() => document.scrollingElement.scrollWidth <= window.innerWidth);
  const money = page => page.$$eval('.side .money', m => m.map(x => +x.textContent.slice(1)));

  // ==== home: the list of games
  {
    const { ctx, page } = await newPage(PHONE, 'light');
    eq(await page.$$eval('.game h2', h => h.map(x => x.textContent)), ['Imposter Game', 'The $20 Challenge'], 'home: the games');
    ok(await noSideScroll(page), 'home: no sideways scrolling');
    await shot(page, 'phone-light-home');
    await page.click('text=Imposter Game');
    ok(await page.isVisible('text=Who\'s playing?') && /imposter\.html$/.test(page.url()), 'home: Imposter Game opens');
    await page.click('.back');
    ok(await page.isVisible('.games'), 'imposter: back to all games');
    await ctx.close();
  }
  for(const [size, scheme, name] of [[PHONE, 'dark', 'phone-dark'], [TABLET, 'light', 'tablet-light']]){
    const { ctx, page } = await newPage(size, scheme);
    ok(await noSideScroll(page), name + ': home, no sideways scrolling');
    await shot(page, name + '-home');
    await ctx.close();
  }

  // ==== the $20 Challenge: a whole game
  async function playGame(page, name, r, opts){
    let steps = 0, items = 0, shotBid = false;
    while(await page.isVisible('.item') && steps++ < 200){
      if(await page.isVisible('[data-act="next"]')){
        if(!items && name) await shot(page, name + '-twenty-won');
        items++;
        await tap(page, '[data-act="next"]'); continue;
      }
      if(name && !shotBid){ await shot(page, name + '-twenty-bid'); shotBid = true; }
      const before = await money(page);
      ok(before.every(m => m >= 0 && m <= 20), 'money stays between $0 and $20', true);
      if(await page.isVisible('[data-act="letgo"]') && (r() < 0.5 || !(await page.isVisible('[data-act="bid"]')))){ await tap(page, '[data-act="letgo"]'); continue; }
      if(await page.isVisible('[data-act="pass"]') && r() < (opts && opts.passMore ? 0.9 : 0.2)){ await tap(page, '[data-act="pass"]'); continue; }
      const ups = Math.floor(r() * 3);
      for(let k = 0; k < ups; k++) if(await page.isEnabled('[data-act="more"]')) await page.click('[data-act="more"]');
      await tap(page, '[data-act="bid"]');
    }
    return items;
  }

  const looks = [[PHONE, 'light', 'phone-light'], [TABLET, 'dark', 'tablet-dark'], [PHONE, 'dark', 'phone-dark'], [TABLET, 'light', 'tablet-light']];
  for(const [size, scheme, name] of looks){
    const full = name === 'phone-light' || name === 'tablet-dark';
    const { ctx, page } = await newPage(size, scheme, 'twenty.html');
    ok(await page.isDisabled('[data-act="start"]'), name + ': the draw waits for two names');
    await page.fill('[data-name="0"]', 'Amy'); await page.fill('[data-name="1"]', 'amy');
    ok(await page.isDisabled('[data-act="start"]'), name + ': two different names needed');
    await page.fill('[data-name="1"]', 'Ben');
    ok(await page.isEnabled('[data-act="start"]') && await noSideScroll(page), name + ': ready to draw, no sideways scrolling');
    await shot(page, name + '-twenty-setup');
    await page.click('[data-act="start"]');
    const title = await page.textContent('.intro h1');
    ok(/^Build .+!/.test(title) && await page.isVisible('.intro svg'), name + ': a challenge is drawn (' + title.trim() + ')');
    await shot(page, name + '-twenty-intro');
    await tap(page, '[data-act="go"]');
    eq(await money(page), [20, 20], name + ': $20 each');
    ok(/Amy/.test(await page.textContent('.say')) && !(await page.isVisible('[data-act="pass"]')) && !(await page.isVisible('[data-act="letgo"]')), name + ': Amy starts, no passing');
    ok(await noSideScroll(page), name + ': bidding, no sideways scrolling');
    if(name === 'phone-light'){
      // Amy bids $3, Ben lets it go: Amy pays $3
      await page.click('[data-act="more"]'); await page.click('[data-act="more"]');
      ok((await page.textContent('[data-act="bid"]')) === 'Bid $3', 'the stepper sets the bid');
      await tap(page, '[data-act="bid"]');
      ok(/Amy bids \$3/.test(await page.textContent('.say')) && await page.isVisible('[data-act="letgo"]'), 'Ben can raise from $4 or let Amy have it');
      await tap(page, '[data-act="letgo"]');
      eq(await money(page), [17, 20], 'Amy pays $3');
      ok(/Amy gets it for \$3/.test(await page.textContent('.won')), 'Amy gets it for $3');
      await shot(page, name + '-twenty-won');
      await tap(page, '[data-act="next"]');
      ok(/Ben/.test(await page.textContent('.say')), 'item 2: Ben starts');
      // a reload in the middle of the bidding carries on where it was
      const item = await page.textContent('.item h2');
      await page.reload();
      ok((await page.textContent('.item h2')) === item && JSON.stringify(await money(page)) === '[17,20]', 'reload: the same item and money');
    }
    if(!full){ await ctx.close(); continue; }
    const items = await playGame(page, name === 'phone-light' ? '' : name, rng(name.length));
    ok(await page.isVisible('text=Ta-da!'), name + ': all items gone, the builds are shown');
    const chips = await page.$$eval('.build li', l => l.map(x => x.textContent));
    const want = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('gamesbox-twenty')); return s.game.items.length; });
    ok(chips.length === want, name + ': all ' + want + ' items in the two builds (' + chips.join(', ') + ')');
    const left = await page.$$eval('.build .left', l => l.map(x => +x.textContent.match(/\d+/)[0]));
    const spent = await page.$$eval('.build', b => b.map(x => [...x.querySelectorAll('li i')].reduce((s, i) => s + +i.textContent.slice(1), 0)));
    eq(left.map((m, i) => m + spent[i]), [20, 20], name + ': money left + money spent = $20 each');
    await page.waitForTimeout(400);
    ok(await noSideScroll(page), name + ': the builds, no sideways scrolling');
    await shot(page, name + '-twenty-done');
    await tap(page, '[data-act="best"][data-v="1"]');
    ok(/Ben wins/.test(await page.textContent('.won')) && await page.isVisible('.build.best'), name + ': Ben\'s is best');
    await shot(page, name + '-twenty-best');
    await page.click('[data-act="quit"]');
    ok(/Wins so far: Ben 1/.test(await page.textContent('.panel')), name + ': wins counted');
    await ctx.close();
  }

  // ==== seasonal challenges switch on by themselves in their season
  for(const [when, on, off] of [['2026-12-10T12:00:00', 'sleigh', 'pumpkin'], ['2026-10-10T12:00:00', 'pumpkin', 'sleigh']]){
    const ctx = await browser.newContext({ viewport: PHONE, colorScheme: 'light' });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.clock.setFixedTime(new Date(when));
    await page.goto(site.url + 'twenty.html');
    const pressed = id => page.getAttribute('[data-act="cat"][data-v="' + id + '"]', 'aria-pressed');
    ok(await pressed(on) === 'true' && await pressed(off) === 'false' && await pressed('pizza') === 'true', when.slice(0, 10) + ': ' + on + ' on, ' + off + ' off, everyday ones on');
    await page.click('[data-act="cat"][data-v="' + on + '"]');
    await page.reload();
    ok(await pressed(on) === 'false', when.slice(0, 10) + ': switched off, it stays off');
    if(when.startsWith('2026-12')) await shot(page, 'phone-light-twenty-seasons');
    await ctx.close();
  }
  {
    // the first version saved the challenges switched on: carried over as the ones switched off
    const { ctx, page } = await newPage(PHONE, 'light', 'twenty.html');
    await page.evaluate(() => localStorage.setItem('gamesbox-twenty', JSON.stringify({ names: ['Amy', 'Ben'], cats: ['pizza', 'monster'] })));
    await page.reload();
    const st = id => page.getAttribute('[data-act="cat"][data-v="' + id + '"]', 'aria-pressed');
    eq([await st('pizza'), await st('burger'), await st('monster'), await st('icecream'), await st('castle')], ['true', 'false', 'true', 'false', 'true'], 'old saved choices carried over, new challenges on');
    await ctx.close();
  }

  // ==== passing on: the opener can pass once, then the other player has to start
  {
    const { ctx, page } = await newPage(PHONE, 'light', 'twenty.html');
    await page.fill('[data-name="0"]', 'Cal'); await page.fill('[data-name="1"]', 'Dee');
    await page.check('[data-act="passing"]');
    await page.click('[data-act="start"]'); await tap(page, '[data-act="go"]');
    ok(await page.isVisible('[data-act="pass"]'), 'passing on: Cal can pass');
    await tap(page, '[data-act="pass"]');
    ok(/Cal passed, so Dee has to start/.test(await page.textContent('.say')) && !(await page.isVisible('[data-act="pass"]')), 'then Dee has to start, no passing back');
    await shot(page, 'phone-light-twenty-passed');
    await ctx.close();
  }

  // ==== bad items on, and the same challenge again brings fresh items
  {
    const { ctx, page } = await newPage(PHONE, 'light', 'twenty.html');
    const ids = await page.evaluate(() => window.Twenty.CATEGORIES.map(c => c.id));
    await page.evaluate(ids => localStorage.setItem('gamesbox-twenty', JSON.stringify({ names: ['Eve', 'Fin'], off: ids.filter(id => id !== 'pizza'), seasonal: Object.fromEntries(ids.map(id => [id, false])) })), ids);
    await page.reload();
    await page.check('[data-act="bad"]');
    await page.click('[data-act="start"]');
    ok(/10 items to bid for, and 2 of them are bad/.test(await page.textContent('.intro .sub')), 'bad items on: the intro says 2 are bad');
    const game = () => page.evaluate(() => JSON.parse(localStorage.getItem('gamesbox-twenty')).game.items);
    const first = await game();
    await tap(page, '[data-act="go"]');
    await playGame(page, '', rng(4));
    eq(await page.$$eval('.build li.bad', l => l.length), 2, 'the 2 bad items are marked in the builds');
    await shot(page, 'phone-light-twenty-bad');
    await tap(page, '[data-act="best"][data-v="0"]');
    await tap(page, '[data-act="start"]');
    const second = await game();
    const good = await page.evaluate(() => window.Twenty.byId('pizza').items.filter(i => !i.bad).map(i => i.id));
    const fresh = good.filter(id => first.indexOf(id) < 0);
    ok(fresh.length === 6 && fresh.every(id => second.indexOf(id) >= 0), 'pizza again: all ' + fresh.length + ' items left out last time come up (' + second.join(', ') + ')');
    await ctx.close();
  }

  // ==== Real pictures: the same game, drawn with depth
  for(const [size, scheme, name] of [[PHONE, 'light', 'phone-light'], [TABLET, 'dark', 'tablet-dark']]){
    const { ctx, page } = await newPage(size, scheme, 'twenty.html');
    await page.fill('[data-name="0"]', 'Gus'); await page.fill('[data-name="1"]', 'Hal');
    await page.click('[data-act="style"][data-v="real"]');
    ok(await page.getAttribute('[data-act="style"][data-v="real"]', 'aria-pressed') === 'true' && /Real/.test(await page.textContent('.row small')), name + ': Real pictures chosen');
    if(name === 'phone-light') await shot(page, name + '-twenty-real-setup');
    await page.click('[data-act="start"]');
    ok(/id="ds"/.test(await page.innerHTML('.intro .pic')), name + ': the challenge is shown in the Real style');
    await tap(page, '[data-act="go"]');
    for(let k = 0; k < 4; k++){ await tap(page, '[data-act="bid"]'); if(await page.isVisible('[data-act="letgo"]')) await tap(page, '[data-act="letgo"]'); await tap(page, '[data-act="next"]'); }
    ok((await page.$$eval('.side .pic svg', l => l.filter(x => /id="ds"/.test(x.outerHTML)).length)) === 2, name + ': both builds drawn in the Real style');
    await shot(page, name + '-twenty-real-bid');
    await page.reload();
    ok(/id="ds"/.test(await page.innerHTML('.side .pic')), name + ': still Real after a reload');
    await ctx.close();
  }

  // ==== Photo pictures: offered only once a challenge has photos; here with stand-in photos of the castle
  {
    const { ctx, page } = await newPage(PHONE, 'light', 'twenty.html');
    const count = await page.evaluate(() => window.Twenty.CATEGORIES.filter(c => window.Twenty.PHOTO.has(c.id)).length);
    ok(!!(await page.$('[data-act="style"][data-v="photo"]')) === count > 0, 'Photo pictures offered only when there are photos (' + count + ' challenges have them)');
    await ctx.close();
  }
  const plan = require(path.join(__dirname, '..', 'tools', 'photo-plan.js')).castle;
  // stand-in photos: grey boxes with the photo's name (the background a plain sky and grass)
  const label = p => { const k = p.split('/').pop().replace('.webp', ''); return k === 'scene' ? '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192"><rect width="192" height="130" fill="#BFD9EE"/><rect y="130" width="192" height="62" fill="#9CC48A"/></svg>' :
    '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192"><rect x="4" y="4" width="184" height="184" rx="16" fill="#9AA3B0" stroke="#5C6370" stroke-width="6"/><text x="96" y="108" font-family="Arial" font-size="34" text-anchor="middle" fill="#fff">' + k + '</text></svg>'; };
  const files = { scene: [192, 192], base: [192, 192] }, items = Object.keys(plan.items);
  items.filter(k => plan.items[k]).forEach(k => { files[k] = [192, 192]; });
  const stand = { castle: { files, layout: { base: [[136, 156, 264, 338]], items: Object.fromEntries(items.map((k, n) => [k, [[20 + (n * 23) % 300, 30 + (n * 37) % 260, 80 + (n * 23) % 300, 90 + (n * 37) % 260]]])) } } };
  for(const [size, scheme, name] of [[PHONE, 'light', 'phone-light'], [TABLET, 'dark', 'tablet-dark']]){
    const ctx = await browser.newContext({ viewport: size, colorScheme: scheme, hasTouch: true, isMobile: size.width < 600, serviceWorkers: 'block' });
    const page = await ctx.newPage(), asked = new Set();
    page.on('pageerror', e => errors.push(e.message));
    await ctx.route('**/twenty-photos.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.TwentyPhotos = ' + JSON.stringify(stand) + ';' }));
    await ctx.route('**/photos/**', r => { asked.add(new URL(r.request().url()).pathname); return r.fulfill({ contentType: 'image/svg+xml', body: label(new URL(r.request().url()).pathname) }); });
    await page.goto(site.url + 'twenty.html');
    const ids = await page.evaluate(() => window.Twenty.CATEGORIES.map(c => c.id));
    await page.evaluate(ids => localStorage.setItem('gamesbox-twenty', JSON.stringify({ names: ['Ivy', 'Jo'], off: ids.filter(id => id !== 'castle'), seasonal: Object.fromEntries(ids.map(id => [id, false])) })), ids);
    await page.reload();
    await page.click('[data-act="style"][data-v="photo"]');
    ok(await page.getAttribute('[data-act="style"][data-v="photo"]', 'aria-pressed') === 'true' && /Photo: .*1 of \d+ challenges/.test(await page.textContent('.row small')), name + ': Photo pictures chosen, and it says how many challenges have them');
    ok(await noSideScroll(page), name + ': Fun, Real and Photo fit without sideways scrolling');
    if(name === 'phone-light') await shot(page, name + '-twenty-photo-setup');
    await page.click('[data-act="start"]');
    ok(/photos\/castle\/scene\.webp/.test(await page.innerHTML('.intro .pic')), name + ': the challenge is shown with its photos');
    await tap(page, '[data-act="go"]');
    for(let k = 0; k < 4; k++){ await tap(page, '[data-act="bid"]'); if(await page.isVisible('[data-act="letgo"]')) await tap(page, '[data-act="letgo"]'); await tap(page, '[data-act="next"]'); }
    ok((await page.$$eval('.side .pic svg', l => l.filter(x => /<image /.test(x.outerHTML)).length)) === 2, name + ': both builds made of photos');
    ok(Object.keys(files).every(k => asked.has('/photos/castle/' + k + '.webp')), name + ': every castle photo fetched at the start (for no signal later)');
    await shot(page, name + '-twenty-photo-bid');
    await page.reload();
    ok(/photos\/castle\//.test(await page.innerHTML('.side .pic')), name + ': still Photo after a reload');
    await ctx.close();
  }

  eq(errors, [], 'no errors in the pages');
  await browser.close(); site.close();
  done();
})().catch(e => { console.error(e); process.exit(1); });
