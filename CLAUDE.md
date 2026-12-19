# Imposter Game: notes for Claude Code

Matthew's family word game, made because the "imposter" web game his kids play stacks the imposter several rounds in
a row, often makes them go first, has too few words and no child-friendly mode. Pass-and-play on one phone: everyone
sees the same secret word and picture, except the imposter, who gets a hint. Then clues, a vote, and a reveal.

## Layout
- `app/`: the whole game, no build step or libraries. Publish this folder as it is (GitHub Pages or any static host).
  - `index.html`: the screens (setup, pass the phone, card, clues, vote, reveal) and the saved state (localStorage on
    the phone: players, settings, scores, words already played, recent rounds for the weighting).
  - `game.js`: the rules, no page code (tests run it in Node). `TUNING` at the top sets the weighting.
  - `words.js`: every word, one line each: `'Word|emoji|level|hint;hint;hint'`. Level 1 = Kids, 2 = Everyone.
  - `sw.js`: offline. **Bump `VERSION` when any app file changes**, or phones keep the old copy one load longer.
  - `face.svg`: the imposter (a sly bandit in a brim hat and bandana mask), used in the page instead of an emoji so
    every phone shows the same face. `node tools/make_icons.js` builds `icon.svg` and the PNG icons from it.
  - Colours: the variables at the top of `index.html`. Light is navy and bandana red, dark is "night heist" (navy,
    red, gold). Each button colour has an `-ink` variable for the text on it.
  - `fonts/nunito.woff2` (SIL Open Font Licence, `fonts/OFL.txt`).
  - Keep every path relative: GitHub Pages serves the game under `/<repo>/`, not the site root.
- `.github/workflows/pages.yml`: publishes `app/` (and nothing else) to GitHub Pages on each push to `master`.
- The game was first called Odd Sock. The localStorage key is still `'odd-sock'` (and the saved `oddCount`) so phones
  keep their players and scores: don't rename them without migrating the saved data.
- Tests: `npm test` (`node run_tests.js game` or `app`). `t_game` checks every word and plays tens of thousands of
  rounds to check the weighting against plain chance; `t_app` plays the game in Edge at 390/820px, light and dark,
  including offline. Screenshots in `tests/shots/`.

## Rules worth knowing
- Weighting must never make anything impossible: each player knows their own card, so with 3 players "never the same
  imposter twice" or "the imposter never starts" would tell the others who it is. Make things rarer, not impossible.
- Voting is a setting. Together: the group picks, and everyone else gets a point if the imposter is caught.
  Secret: the phone goes round again and each person votes alone (the imposter too, so the screens give nothing
  away); a point for each vote for an imposter. An imposter is caught only with more votes than anyone else, so a
  tie means they got away (`countVotes` in `game.js`).
- Hints must fit the word without naming it; `t_game` fails if a hint contains the word.
- Emoji: Unicode 13 or older only (2020), so older family phones show them.
- Family friendly: no scary or grown-up words in Kids; nothing unkind anywhere.

## Conventions
- UK English, plain words. Check UI changes at 390px and 820px, light and dark. Commit when tests pass.
  Matthew publishes it himself.
