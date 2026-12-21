# Viral Gamesbox: notes for Claude Code

Matthew's family party games for one phone, for his kids. It started as Imposter Game, made because the "imposter"
web game they played stacks the imposter several rounds in a row, often makes them go first, has too few words and no
child-friendly mode. Then came the $20 Challenge, made because other versions just lay item pictures across a
background: here each build is drawn as one whole picture. More games will follow.

## Layout
- `app/`: everything, no build step or libraries. Publish this folder as it is (GitHub Pages or any static host).
  - `index.html`: the home page, the list of games. Add each new game here.
  - `common.css`: the shared look: colours, panels, buttons, pass-the-phone screens. Light is navy and bandana red,
    dark is "night heist" (navy, red, gold). Each button colour has an `-ink` variable for the text on it.
  - Imposter Game: `imposter.html` (screens and saved state), `game.js` (rules, no page code; `TUNING` at the top sets
    the weighting), `words.js` (one line per word: `'Word|emoji|level|hint;hint;hint'`, level 1 = Kids, 2 = Everyone).
    Pass-and-play on one phone: everyone sees the same secret word and picture except the imposter, who gets a hint.
  - $20 Challenge: `twenty.html` (screens and saved state), `twenty.js` (bidding rules, no page code) and
    `twenty-art.js` (the 24 challenges and their pictures). Each challenge has `draw(owned, { tint })`, which returns one SVG
    picture. Most are built with `scene()`: a background and a base, then each item at its own spot, layered by `z`.
    Every challenge has 14 good items and at least 3 bad ones (`bad: true`, things nobody wants on it, like gummy worms on a
    pizza; extra scene items go in with `ADD`). A game uses 10 (`PER_GAME`), 2 of them bad when the "Bad items" setting is
    on, and items left out of that challenge's last 2 games come first (`recent` in the saved state), so a repeat feels
    fresh. When adding items, ask "would someone want this on it?": if not, it's a bad item. A challenge with `season`
    (Christmas, Halloween, Easter, summer: `SEASONS`) switches on by itself in its months; the setup screen saves which
    ones the family changed (`off`, `seasonal`), so new challenges start on.
  - $20 Challenge pictures come in two styles, chosen on the setup screen (`style` in the saved state): Fun
    (`twenty-art.js`, bright and cartoony, for younger players) and Real (`twenty-real.js`, for older ones: light from
    the top left, gradients, soft shadows, natural colours, real skin tones). Pizza, castle and race car are drawn
    afresh in Real; the others reuse their Fun scene's parts, re-lit shape by shape (`fromFun`), on a background of
    their own where needed, and `CFG` replaces any part that doesn't re-light well (cut-outs in the background colour,
    cartoon faces). New items need nothing extra unless they look wrong in Real: check both styles. Gradient names in
    Real include the player's colour when they use it (`t_twenty` checks), since both builds share a page.
  - A third style, Photo (`twenty-photo.js`): real photos, cut out and put together by the game, no AI in the app.
    The photos are made once by Matthew with an image tool from `photos-src/PROMPTS.md`; `tools/photo-plan.js` says
    what to photograph for each challenge (0 = drawn: effects like snow, glow, crumbs), and `node tools/photos.js build`
    cuts them into `app/photos/<challenge>/<id>.webp` and writes `app/twenty-photos.js` (sizes, and where each scene
    item goes, measured from its Fun drawing). In scenes each photo sits in its item's Fun spot; pizza, burger, ice
    cream and monster have their own code. Fine-tune spots per challenge in `TUNE` (or `MONSTER`) once real photos
    are in, and look at `photos-src/<challenge>/check.png`. New items need a line in the plan (`t_twenty` checks).
    `node tools/photos.js fake <dir>` makes stand-in photos from the Real drawings to test the steps: never commit
    those. Full-size photos in `photos-src/` aren't committed.
  - `face.svg`: the imposter (a sly bandit in a brim hat and bandana mask), used instead of an emoji so every phone
    shows the same face. `node tools/make_icons.js` builds `icon.svg` and the PNG icons from it.
  - `sw.js`: offline. **Bump `VERSION` when any app file changes, and list new files in `FILES`**, or phones keep
    the old copy one load longer (or don't have the new file offline).
  - `fonts/nunito.woff2` (SIL Open Font Licence, `fonts/OFL.txt`).
  - Keep every path relative: GitHub Pages serves it under `/<repo>/`, not the site root.
- `.github/workflows/pages.yml`: publishes `app/` (and nothing else) to GitHub Pages on each push to `master`.
- Saved data is localStorage on the phone. Imposter Game's key is still `'odd-sock'` (its first name), with its saved
  `oddCount`, so phones keep their players and scores: don't rename them without migrating the data. The $20
  Challenge uses `'gamesbox-twenty'` and reads Imposter's player names to offer them as quick picks.
- Tests: `npm test` (or `node run_tests.js game`, `app`, `twenty`, `box`). `t_game` checks every word and plays tens
  of thousands of rounds to check the weighting; `t_twenty` checks every picture and plays thousands of $20 games;
  `t_app` (Imposter) and `t_box` (home and $20 Challenge) play in Edge at 390/820px, light and dark. Screenshots in
  `tests/shots/`.

## Rules worth knowing
- Imposter weighting must never make anything impossible: each player knows their own card, so with 3 players "never
  the same imposter twice" or "the imposter never starts" would tell the others who it is. Make things rarer.
- Imposter voting is a setting. Together: the group picks, and everyone else gets a point if the imposter is caught.
  Secret: the phone goes round again and each person votes alone (the imposter too, so the screens give nothing
  away); a point for each vote for an imposter. An imposter is caught only with more votes than anyone else, so a
  tie means they got away (`countVotes` in `game.js`).
- Imposter hints must fit the word without naming it; `t_game` fails if a hint contains the word.
- $20 Challenge bidding: no passing by default (whoever starts must bid at least $1, so takes it for $1 if not
  raised); passing is a setting. Nobody bids more than they have; every item goes to someone (see `newGame` in
  `twenty.js`). Pictures: every item must fit with every mix of the others; `t_twenty` checks each item shows and that
  random mixes draw cleanly, but look at them too (a gallery of all the mixes is quick to render).
- Emoji: Unicode 13 or older only (2020), so older family phones show them.
- Family friendly: no scary or grown-up words or items; nothing unkind anywhere.

## Conventions
- UK English, plain words (the $20 Challenge keeps its dollars, like the trend). Check UI changes at 390px and
  820px, light and dark. Commit when tests pass. Matthew publishes it himself.
