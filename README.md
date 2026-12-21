# Viral Gamesbox 🎁

Family party games for one phone. No sign-in, no adverts, nothing sent anywhere, and it works offline once opened.

## The games
- **Imposter Game** (3 to 12 players). Everyone gets the same secret word and picture, except the imposter, who
  only gets a hint. Take turns giving clues, vote for who's bluffing (together, or in secret), and see if the imposter
  can guess the word. 473 words in 15 topics; Kids mode uses the 294 everyday ones. Fairer than picking at random: with
  3 players the same imposter comes up twice in a row in about 12% of rounds (34% at random), and the imposter gives
  the first clue in 20% of rounds (33% at random), while everyone is still the imposter equally often.
- **The $20 Challenge** (2 players). A challenge is drawn, like "Build a pizza" or "Build a monster". You each have
  $20, and the items come up one at a time: whoever starts has to bid at least $1, then you raise or let the other
  have it. Every item goes to someone. At the end, each build is drawn as one whole picture (the toppings on the
  pizza, the horns on the monster), and you decide whose is best. There are 24 challenges, from castles and pirate
  ships to movie night. The seasonal ones (Santa's sleigh, the Christmas tree, a Halloween pumpkin) switch on by
  themselves at the right time of year. Each challenge has more items than one game uses, so playing it again brings new
  ones, and a setting mixes in bad items (a smelly sock on the pizza) that someone still has to take. Pictures come
  in three styles: Fun (bright and cartoony) for younger players, Real (light, shadows and depth) for older ones, and
  Photo (real photos, put together by the game into one picture) for challenges that have their photos.

## Photos for the $20 Challenge
The Photo pictures are built in the game from cut-out photos, one of each thing; no AI in the app. The photos are made
once, with any image tool:
1. `node tools/photos.js prompts` writes `photos-src/PROMPTS.md`: every photo to make, its file name and its prompt.
   Several small things share one picture (a "sheet"), so it is about 95 pictures for all 24 challenges.
2. Save each one in `photos-src/<challenge>/` under the name shown.
3. `node tools/photos.js build` cuts them out into `app/photos/`, lists them in `app/twenty-photos.js`, and draws
   `photos-src/<challenge>/check.png` (every cut-out, and the challenge built with all its items) to look over.
4. Play it with Pictures: Photo, then commit `app/photos/` and `app/twenty-photos.js`. The full-size photos in
   `photos-src/` are not committed (they are big): keep them on this computer in case a challenge needs building again.

A challenge shows up as Photo once it has its background photo; anything still missing is drawn as in Real.

## Putting it on the phones
The `app` folder is the whole thing. On GitHub, `.github/workflows/pages.yml` publishes it to GitHub Pages on every
push to `master` (once: Settings > Pages > Source: GitHub Actions). Open the address on each phone in Chrome and choose
"Install app" / "Add to Home screen". Any other static host works too: upload what's inside `app`.

To try it on this computer: `npx http-server app` (or any static server), then open the address it shows.

## Tests
`npm install` once, then `npm test`.
