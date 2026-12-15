# Odd Sock 🧦

A family word game for 3 to 12 players on one phone. Everyone gets the same secret word and picture, except the odd
sock, who only gets a hint. Take turns giving clues, vote for who's bluffing, and see if the odd sock can guess the word.

- 473 words in 15 topics, each with a picture; Kids mode uses the 294 everyday ones.
- Fairer than picking at random: with 3 players the same odd sock comes up twice in a row in about 12% of rounds
  (34% at random), three in a row almost never, and the odd sock gives the first clue in 20% of rounds (33% at random),
  while everyone is still the odd sock equally often.
- No sign-in, no adverts, nothing sent anywhere. Works offline once opened.

## Putting it on the phones
The `app` folder is the whole game. Put it on any web host (for example a GitHub Pages repo, like the Squishscouter
app), open the address on each phone, and choose "Add to Home screen" / "Install app".

To try it on this computer: `npx http-server app` (or any static server), then open the address it shows.

## Tests
`npm install` once, then `npm test`.
