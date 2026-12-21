// The $20 Challenge's pictures: every category, drawn so any mix of won items makes one proper picture.
// No page code here (the tests draw them in Node). twenty.js has the bidding rules.
// A category: { id, name, an (say "an"), emoji, season (only for seasonal ones), items: [{ id, name, bad }],
//   draw(owned, { tint }) -> one SVG picture }. Items are drawn in their list order, whatever order they were won in.
(function(root){
  'use strict';
  // ---------- drawing helpers
  function seeded(seed){
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const f = n => Math.round(n * 10) / 10;
  const at = (x, y, rot, inner) => '<g transform="translate(' + f(x) + ' ' + f(y) + ')' + (rot ? ' rotate(' + f(rot) + ')' : '') + '">' + inner + '</g>';
  // mix a #RRGGBB colour with white (amount > 0) or black (amount < 0)
  function shade(hex, amount){
    const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255];
    return '#' + c.map(v => { const w = amount > 0 ? v + (255 - v) * amount : v * (1 + amount); return Math.round(w).toString(16).padStart(2, '0'); }).join('').toUpperCase();
  }
  const svg = (bg, body) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" rx="32" fill="' + bg + '"/>' + body + '</svg>';
  const has = (owned, id) => owned.indexOf(id) >= 0;

  // ---------- pizza, from above: toppings share out spots spread over the whole pizza, so any mix looks even
  const PIZZA_TOPS = ['pepperoni', 'ham', 'sausage', 'meatballs', 'chicken', 'mushroom', 'pineapple', 'olive', 'pepper', 'onion', 'tomato', 'jalapeno', 'sweetcorn', 'basil', 'worms', 'sprinkles', 'sprouts'];
  const PIZZA_SPOTS = (() => {
    const r = seeded(11), pts = [];
    for(let tries = 0; pts.length < 54 && tries < 40000; tries++){
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 120, x = 200 + Math.cos(a) * d, y = 200 + Math.sin(a) * d;
      if(pts.every(p => (p[0] - x) ** 2 + (p[1] - y) ** 2 > 27 * 27)) pts.push([x, y, Math.floor(r() * 360)]);
    }
    return pts;
  })();
  const SPRINKLE = ['#FF4D6D', '#4DA3FF', '#FFD23F', '#7ED957', '#FFFFFF', '#B48CFF'];
  const pizzaTop = {
    pepperoni: () => '<circle r="16" fill="#B8322A" stroke="#93241B" stroke-width="2.5"/><circle cx="-5" cy="-5" r="2.4" fill="#8E1F16"/><circle cx="6" cy="2" r="2.8" fill="#8E1F16"/><circle cx="-2" cy="8" r="2" fill="#8E1F16"/>',
    mushroom: () => '<path d="M-15 3 C-15 -15 15 -15 15 3 Z" fill="#EFE2D0" stroke="#A3805F" stroke-width="2.5" stroke-linejoin="round"/><rect x="-5" y="2" width="10" height="12" rx="3" fill="#EFE2D0" stroke="#A3805F" stroke-width="2.5"/>',
    pineapple: () => '<path d="M-13 -9 L13 -9 L0 13 Z" fill="#FFD54A" stroke="#E9B52A" stroke-width="4" stroke-linejoin="round"/><path d="M-6 -4 L0 6 L6 -4" fill="none" stroke="#F2C232" stroke-width="2"/>',
    olive: () => '<circle r="8.5" fill="none" stroke="#2F2A2A" stroke-width="6"/>',
    pepper: () => '<path d="M-14 6 Q0 -14 14 6" fill="none" stroke="#3FA34D" stroke-width="6.5" stroke-linecap="round"/>',
    sweetcorn: () => '<rect x="-12" y="-3" width="8" height="9" rx="3.5" fill="#FFD23F" stroke="#E6B320" stroke-width="1.5"/><rect x="-3" y="-10" width="8" height="9" rx="3.5" fill="#FFD23F" stroke="#E6B320" stroke-width="1.5"/><rect x="5" y="0" width="8" height="9" rx="3.5" fill="#FFD23F" stroke="#E6B320" stroke-width="1.5"/>',
    ham: () => '<rect x="-11" y="-9" width="22" height="18" rx="4" fill="#F4A3A8" stroke="#E08890" stroke-width="2"/><path d="M-6 -3 L6 -3" stroke="#FFD0D4" stroke-width="2.5" stroke-linecap="round"/>',
    meatballs: () => '<circle r="11" fill="#7A4A2E" stroke="#5A3420" stroke-width="2"/><circle cx="-3" cy="-4" r="3.5" fill="#9A6644"/><circle cx="4" cy="3" r="1.6" fill="#5A3420"/>',
    sausage: () => '<circle r="12" fill="#A0522D"/><circle r="8" fill="#C06A3E"/><circle cx="-3" cy="-2" r="1.8" fill="#7A3A1D"/><circle cx="3" cy="3" r="1.8" fill="#7A3A1D"/>',
    onion: () => '<path d="M-13 5 Q0 -15 13 5" fill="none" stroke="#9B4F96" stroke-width="5.5" stroke-linecap="round"/><path d="M-7 5 Q0 -6 7 5" fill="none" stroke="#C98AC4" stroke-width="3" stroke-linecap="round"/>',
    tomato: () => '<circle r="11" fill="#E8453C"/><circle r="6.5" fill="#FF8A75"/><circle cx="-2" cy="-1" r="1.5" fill="#FFE08A"/><circle cx="2.5" cy="2.5" r="1.5" fill="#FFE08A"/>',
    chicken: () => '<path d="M-12 -6 Q-6 -12 4 -10 Q13 -8 12 2 Q10 11 0 10 Q-12 9 -13 0 Z" fill="#E8C08A" stroke="#C99A5E" stroke-width="2"/><path d="M-6 -3 L6 -5 M-5 3 L5 2" stroke="#D9AA6E" stroke-width="2" stroke-linecap="round"/>',
    jalapeno: () => '<circle r="9" fill="#3E8E2E"/><circle r="5.5" fill="#A8D46A"/><circle cx="-2" cy="-1" r="1.3" fill="#F4F1C9"/><circle cx="2" cy="2" r="1.3" fill="#F4F1C9"/>',
    sprouts: () => '<circle r="12" fill="#7FB13F"/><path d="M-9 -3 Q0 -10 9 -3 M-10 4 Q0 -2 10 4" fill="none" stroke="#5E8F26" stroke-width="2.5" stroke-linecap="round"/><circle cx="-3" cy="-6" r="2.2" fill="#A8D46A"/>',
    basil: () => '<path d="M-15 0 Q0 -13 15 0 Q0 13 -15 0 Z" fill="#2F9B47"/><path d="M-12 0 L12 0" stroke="#1F7A34" stroke-width="2" stroke-linecap="round"/>',
    worms: () => '<path d="M-17 4 Q-9 -9 0 1" fill="none" stroke="#FF4D6D" stroke-width="7" stroke-linecap="round"/><path d="M0 1 Q9 11 17 -3" fill="none" stroke="#FFD23F" stroke-width="7" stroke-linecap="round"/>',
    sprinkles: (k) => [[-9, -6, 30], [6, -9, -40], [-3, 6, 80], [10, 5, 10], [-12, 8, -20]].map((s, i) =>
      at(s[0], s[1], s[2], '<rect x="-4.5" y="-1.8" width="9" height="3.6" rx="1.8" fill="' + SPRINKLE[(i + k) % SPRINKLE.length] + '"/>')).join('')
  };
  function drawPizza(owned){
    let b = '<circle cx="200" cy="200" r="194" fill="#C68A4E"/><circle cx="200" cy="200" r="186" fill="none" stroke="#D69C60" stroke-width="5"/>' +
      '<circle cx="200" cy="200" r="174" fill="#E5A04B"/><circle cx="200" cy="200" r="164" fill="none" stroke="#F2BD6E" stroke-width="7"/>' +
      '<path d="' + wobble(200, 200, 150, 9, 5) + '" fill="#D8432C"/>';
    // every pizza starts with cheese on: the toppings go on top
    b += '<path d="' + wobble(200, 200, 142, 13, 7) + '" fill="#FFD866"/>' +
      [[150, 150, 12], [250, 170, 9], [180, 260, 14], [265, 245, 10], [130, 215, 8], [215, 120, 8]].map(c => '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="#FFE7A0"/>').join('') +
      [[230, 215, 7], [160, 190, 6], [205, 290, 6]].map(c => '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="#F2B84B"/>').join('');
    if(has(owned, 'burnt')) b += [[120, 112, 30, 20], [292, 262, 34, 22], [256, 96, 20, 14], [104, 282, 24, 16], [318, 168, 18, 13], [44, 160, 18, 26], [352, 292, 16, 22], [212, 22, 24, 12], [176, 378, 22, 12]].map((p, i) =>
      '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="' + p[2] + '" ry="' + p[3] + '" fill="#3A2418" opacity=".85" transform="rotate(' + (i * 37) + ' ' + p[0] + ' ' + p[1] + ')"/>').join('');
    // the toppings won share out the spots, up to 7 each
    const tops = PIZZA_TOPS.filter(t => has(owned, t)), n = Math.min(PIZZA_SPOTS.length, tops.length * 7);
    PIZZA_SPOTS.slice(0, n).forEach((p, i) => { const top = tops[i % tops.length]; b += at(p[0], p[1], p[2], pizzaTop[top](i)); });
    if(has(owned, 'sock')) b += at(250, 150, -32, '<path d="M-16 -46 L16 -46 L16 8 Q16 26 36 28 Q54 30 52 46 Q50 62 32 62 L0 62 Q-16 62 -16 42 Z" fill="#FFFFFF" stroke="#B9C2D3" stroke-width="3" stroke-linejoin="round"/>' +
      '<rect x="-16" y="-46" width="32" height="10" fill="#4DA3FF"/><rect x="-16" y="-30" width="32" height="6" fill="#E63946"/><circle cx="34" cy="46" r="7" fill="#FFE7C2" stroke="#B9C2D3" stroke-width="2"/>') +
      '<path d="M300 82 q-8 -10 0 -20 t0 -20 M318 92 q-8 -10 0 -20 t0 -20 M282 76 q-8 -10 0 -20 t0 -20" fill="none" stroke="#7BB33B" stroke-width="4" stroke-linecap="round"/>';
    return svg('#FFE7C2', b);
  }
  // a circle with a gentle wave round its edge
  function wobble(cx, cy, r, waves, depth){
    let d = '';
    for(let i = 0; i <= 72; i++){
      const a = i / 72 * Math.PI * 2, rr = r + Math.sin(a * waves) * depth * 0.5 + Math.sin(a * 3 + 1) * depth * 0.3;
      d += (i ? 'L' : 'M') + f(cx + Math.cos(a) * rr) + ' ' + f(cy + Math.sin(a) * rr);
    }
    return d + 'Z';
  }

  // ---------- burger, from the side: layers stack in a fixed order, and a tall one shrinks to fit
  const BUN = '#E9A24C', BUN_LIGHT = '#F6C57D';
  function patty(y, h, burnt){
    return '<rect x="68" y="' + y + '" width="264" height="' + h + '" rx="16" fill="' + (burnt ? '#24160F' : '#6E3B1F') + '"/>' +
      '<path d="M84 ' + (y + 9) + ' Q200 ' + (y + 3) + ' 316 ' + (y + 9) + '" fill="none" stroke="' + (burnt ? '#3E2A1E' : '#8A4C2A') + '" stroke-width="4" stroke-linecap="round"/>' +
      (burnt ? '<path d="M54 ' + (y + 6) + ' q-10 -14 0 -26 t0 -26 M346 ' + (y + 6) + ' q10 -14 0 -26 t0 -26 M40 ' + (y + 14) + ' q-8 -10 0 -20" fill="none" stroke="#9AA5B8" stroke-width="5" stroke-linecap="round" opacity=".8"/>' : '') +
      [100, 150, 205, 255, 300].map((x, i) => '<circle cx="' + x + '" cy="' + (y + h - 10 - (i % 2) * 6) + '" r="3.5" fill="#53290F"/>').join('');
  }
  const BURGER = [
    { id: 'base-bun', h: 38, draw: y => '<path d="M76 ' + y + ' L324 ' + y + ' L324 ' + (y + 24) + ' Q324 ' + (y + 38) + ' 310 ' + (y + 38) + ' L90 ' + (y + 38) + ' Q76 ' + (y + 38) + ' 76 ' + (y + 24) + ' Z" fill="' + BUN + '"/>' +
      '<rect x="76" y="' + y + '" width="248" height="7" fill="' + BUN_LIGHT + '"/>' },
    { id: 'base-patty', h: 34, draw: (y, o) => patty(y, 34, has(o, 'burnt')) },
    { id: 'ketchup', h: 7, draw: y => '<path d="M72 ' + y + ' L328 ' + y + ' L328 ' + (y + 6) + ' Q322 ' + (y + 20) + ' 314 ' + (y + 6) + ' L240 ' + (y + 6) + ' Q234 ' + (y + 22) + ' 228 ' + (y + 6) + ' L142 ' + (y + 6) + ' Q134 ' + (y + 18) + ' 126 ' + (y + 6) + ' L72 ' + (y + 6) + ' Z" fill="#D7261E"/>' },
    { id: 'cheese', h: 8, draw: y => '<path d="M66 ' + y + ' L334 ' + y + ' L334 ' + (y + 8) + ' L322 ' + (y + 8) + ' L316 ' + (y + 26) + ' L308 ' + (y + 8) + ' L210 ' + (y + 8) + ' L200 ' + (y + 22) + ' L190 ' + (y + 8) + ' L94 ' + (y + 8) + ' L86 ' + (y + 28) + ' L78 ' + (y + 8) + ' L66 ' + (y + 8) + ' Z" fill="#FFC632" stroke="#F0B020" stroke-width="2" stroke-linejoin="round"/>' },
    { id: 'patty2', h: 34, draw: (y, o) => patty(y, 34, has(o, 'burnt')) },
    { id: 'bacon', h: 14, draw: y => '<path d="M58 ' + (y + 4) + ' Q100 ' + (y - 4) + ' 140 ' + (y + 4) + ' T220 ' + (y + 4) + ' T300 ' + (y + 4) + ' T342 ' + (y + 2) + ' L342 ' + (y + 14) + ' Q300 ' + (y + 6) + ' 260 ' + (y + 14) + ' T180 ' + (y + 14) + ' T100 ' + (y + 14) + ' T58 ' + (y + 14) + ' Z" fill="#C9573F"/>' +
      '<path d="M62 ' + (y + 8) + ' Q100 ' + (y + 1) + ' 140 ' + (y + 8) + ' T220 ' + (y + 8) + ' T300 ' + (y + 8) + ' T338 ' + (y + 7) + '" fill="none" stroke="#F2A58E" stroke-width="3"/>' },
    { id: 'egg', h: 16, draw: y => '<path d="M54 ' + (y + 12) + ' C60 ' + (y - 2) + ' 120 ' + (y + 2) + ' 200 ' + (y + 1) + ' C280 ' + y + ' 345 ' + (y - 3) + ' 348 ' + (y + 12) + ' C330 ' + (y + 18) + ' 70 ' + (y + 19) + ' 54 ' + (y + 12) + ' Z" fill="#FFFFFF" stroke="#EDE6DA" stroke-width="2"/>' +
      '<ellipse cx="212" cy="' + (y + 8) + '" rx="30" ry="9" fill="#FFB627"/><ellipse cx="204" cy="' + (y + 5) + '" rx="9" ry="3" fill="#FFD27A"/>' },
    { id: 'pineapple', h: 12, draw: y => '<rect x="80" y="' + y + '" width="240" height="12" rx="6" fill="#FFD54A" stroke="#E9B52A" stroke-width="2"/><path d="M110 ' + (y + 6) + ' L290 ' + (y + 6) + '" stroke="#FFE88A" stroke-width="3" stroke-linecap="round"/>' },
    { id: 'onion', h: 16, draw: y => '<rect x="74" y="' + (y + 3) + '" width="252" height="10" rx="5" fill="#F0C97A"/>' +
      [[70, -8], [330, 8], [140, 0], [260, 0]].map(o => '<ellipse cx="' + o[0] + '" cy="' + (y + 8) + '" rx="' + (o[1] ? 24 : 30) + '" ry="8" fill="none" stroke="#DFA34A" stroke-width="8" transform="rotate(' + o[1] + ' ' + o[0] + ' ' + (y + 8) + ')"/>').join('') },
    { id: 'mushroom', h: 12, draw: y => [96, 152, 208, 264, 310].map(x => '<path d="M' + (x - 22) + ' ' + (y + 12) + ' Q' + x + ' ' + (y - 8) + ' ' + (x + 22) + ' ' + (y + 12) + ' Z" fill="#D9BC98" stroke="#9A7A58" stroke-width="2.5" stroke-linejoin="round"/>').join('') },
    { id: 'flipflop', h: 14, draw: y => '<rect x="112" y="' + (y + 1) + '" width="180" height="12" rx="6" fill="#4DA3FF"/><rect x="112" y="' + (y + 9) + '" width="180" height="5" rx="2.5" fill="#2F7FD0"/>' +
      '<path d="M170 ' + (y + 2) + ' Q196 ' + (y - 18) + ' 222 ' + (y + 2) + '" fill="none" stroke="#FF6FA8" stroke-width="6" stroke-linecap="round"/>' },
    { id: 'tomato', h: 14, draw: y => '<rect x="84" y="' + y + '" width="232" height="14" rx="7" fill="#E8453C"/>' +
      [112, 160, 208, 256, 296].map(x => '<ellipse cx="' + x + '" cy="' + (y + 7) + '" rx="6" ry="3" fill="#FF9A8A"/>').join('') },
    { id: 'avocado', h: 12, draw: y => [98, 150, 202, 254, 304].map((x, i) => '<ellipse cx="' + x + '" cy="' + (y + 6) + '" rx="28" ry="7" fill="#B5D86A" stroke="#4E7A2A" stroke-width="3" transform="rotate(' + (i % 2 ? 4 : -4) + ' ' + x + ' ' + (y + 6) + ')"/>').join('') },
    { id: 'pickles', h: 10, draw: y => [[86, -8], [140, 4], [200, -4], [262, 6], [316, -6]].map(p => '<g transform="rotate(' + p[1] + ' ' + p[0] + ' ' + (y + 5) + ')"><ellipse cx="' + p[0] + '" cy="' + (y + 5) + '" rx="20" ry="6" fill="#7DAF3B"/><circle cx="' + (p[0] - 7) + '" cy="' + (y + 5) + '" r="1.6" fill="#5A8A24"/><circle cx="' + (p[0] + 6) + '" cy="' + (y + 4) + '" r="1.6" fill="#5A8A24"/></g>').join('') },
    { id: 'lettuce', h: 14, draw: y => { let d = 'M56 ' + (y + 2); for(let x = 56; x < 344; x += 24) d += ' Q' + (x + 12) + ' ' + (y + 24) + ' ' + (x + 24) + ' ' + (y + 10); return '<path d="' + d + ' L344 ' + y + ' Q200 ' + (y - 6) + ' 56 ' + (y + 2) + ' Z" fill="#6CC04A"/>' +
      '<path d="M80 ' + (y + 7) + ' Q200 ' + (y + 1) + ' 320 ' + (y + 7) + '" fill="none" stroke="#8FD86C" stroke-width="3" stroke-linecap="round"/>'; } },
    { id: 'base-top', h: 84, draw: y => '<path d="M72 ' + (y + 84) + ' C72 ' + (y + 8) + ' 140 ' + y + ' 200 ' + y + ' C260 ' + y + ' 328 ' + (y + 8) + ' 328 ' + (y + 84) + ' Z" fill="' + BUN + '"/>' +
      '<path d="M112 ' + (y + 40) + ' C122 ' + (y + 20) + ' 150 ' + (y + 12) + ' 176 ' + (y + 12) + '" fill="none" stroke="' + BUN_LIGHT + '" stroke-width="9" stroke-linecap="round"/>' +
      [[150, 34, 20], [196, 24, -10], [240, 32, 30], [282, 50, -30], [120, 58, 10], [210, 52, 0], [170, 60, -20], [262, 70, 20]].map(s => '<ellipse cx="' + s[0] + '" cy="' + (y + s[1]) + '" rx="6" ry="3" fill="#FFF3D6" transform="rotate(' + s[2] + ' ' + s[0] + ' ' + (y + s[1]) + ')"/>').join('') }
  ];
  function drawBurger(owned){
    const layers = BURGER.filter(l => l.id.indexOf('base') === 0 || has(owned, l.id));
    const flag = has(owned, 'flag'), fries = has(owned, 'fries');
    const total = layers.reduce((s, l) => s + l.h, 0), bottom = 338;
    const top = bottom - total - (flag ? 56 : 0), s = top < 24 ? (bottom - 24) / (bottom - top) : 1;
    let y = bottom, stack = '';
    const parts = layers.map(l => { y -= l.h; return l.draw(y, owned); });
    stack = parts.join('');
    if(flag) stack += '<path d="M200 ' + (y - 52) + ' L200 ' + (y + 26) + '" stroke="#C9A27A" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M202 ' + (y - 52) + ' L246 ' + (y - 40) + ' L202 ' + (y - 26) + ' Z" fill="#E63946" stroke="#C42634" stroke-width="2" stroke-linejoin="round"/>';
    const shift = fries ? -26 : 0;
    let b = '<ellipse cx="200" cy="350" rx="176" ry="22" fill="#FFFFFF" stroke="#CFD8E6" stroke-width="3"/>' +
      '<g transform="translate(' + shift + ' 0) translate(200 ' + bottom + ') scale(' + f(s * 100) / 100 + ') translate(-200 -' + bottom + ')">' + stack + '</g>';
    if(fries) b += [[318, 250, -8], [330, 240, 4], [342, 246, 10], [354, 256, 16], [324, 262, -2], [348, 262, 8]].map(p => '<rect x="' + (p[0] - 5) + '" y="' + p[1] + '" width="10" height="64" rx="3" fill="#FFD54A" stroke="#E9B52A" stroke-width="2" transform="rotate(' + p[2] + ' ' + p[0] + ' ' + (p[1] + 64) + ')"/>').join('') +
      '<path d="M302 284 L374 284 L364 360 L312 360 Z" fill="#E63946"/><path d="M308 300 L368 300" stroke="#FFFFFF" stroke-width="5"/><circle cx="338" cy="328" r="11" fill="#FFC23D"/>';
    if(has(owned, 'fly')) b += '<path d="M40 150 C20 120 80 100 70 130 C62 152 100 150 96 116" fill="none" stroke="#5A6070" stroke-width="2.5" stroke-dasharray="5 6" stroke-linecap="round"/>' +
      at(102, 100, -10, '<ellipse cx="-7" cy="-9" rx="9" ry="6" fill="#DDF3FF" stroke="#9AA5B8" stroke-width="2"/><ellipse cx="7" cy="-9" rx="9" ry="6" fill="#DDF3FF" stroke="#9AA5B8" stroke-width="2"/><ellipse rx="10" ry="8" fill="#2B2340"/><circle cx="8" cy="-2" r="3.5" fill="#E63946"/>');
    return svg('#DDEFFF', b);
  }

  // ---------- monster, from the front: every add-on has its own place, so any mix fits
  function drawMonster(owned, opts){
    const c = (opts && opts.tint) || '#4CC3A5', dark = shade(c, -0.3), light = shade(c, 0.45);
    const h = id => has(owned, id);
    let b = '';
    if(h('wings')) b += [1, -1].map(m => '<g transform="translate(200 0) scale(' + m + ' 1) translate(-200 0)"><path d="M112 190 C80 140 40 120 18 118 C30 150 22 180 30 205 C44 196 58 200 62 214 C72 204 88 208 92 222 C98 214 106 214 112 222 Z" fill="#4B3A72"/>' +
      '<path d="M108 192 C80 160 52 140 26 124 M104 200 L50 206 M106 208 L78 216" fill="none" stroke="#6E5BA0" stroke-width="3" stroke-linecap="round"/></g>').join('');
    if(h('balloon')) b += '<path d="M76 246 C60 200 70 150 52 106" fill="none" stroke="#9AA5B8" stroke-width="2.5"/><ellipse cx="50" cy="76" rx="26" ry="32" fill="#FF6FA8"/><ellipse cx="41" cy="64" rx="6" ry="9" fill="#FFFFFF" opacity=".5"/><path d="M45 106 L55 106 L50 98 Z" fill="#FF6FA8"/>';
    if(h('smell')) b += '<path d="M62 330 q-12 -18 0 -36 t0 -36 M338 330 q12 -18 0 -36 t0 -36 M44 360 q-10 -14 0 -28 M356 360 q10 -14 0 -28" fill="none" stroke="#8BC34A" stroke-width="6" stroke-linecap="round" opacity=".85"/>';
    if(h('tail')) b += '<path d="M280 318 C330 330 360 318 374 282 C378 270 370 262 362 270 C352 296 330 304 290 300 Z" fill="' + dark + '"/>' +
      [[340, 312, 20], [358, 296, 50], [370, 278, 75]].map(p => at(p[0], p[1], p[2], '<path d="M-7 0 L0 -15 L7 0 Z" fill="#FFC23D"/>')).join('');
    if(h('horns')) b += [1, -1].map(m => '<g transform="translate(200 0) scale(' + m + ' 1) translate(-200 0)"><path d="M150 128 C138 100 120 84 104 66 C136 70 162 92 176 118 Z" fill="#F4E3C3" stroke="#D9C29B" stroke-width="3" stroke-linejoin="round"/></g>').join('');
    // arms (or tentacles) behind the body's edge
    if(h('tentacles')) b += [1, -1].map(m => '<g transform="translate(200 0) scale(' + m + ' 1) translate(-200 0)"><path d="M100 236 C60 246 40 280 52 312 C60 330 84 326 80 306" fill="none" stroke="' + dark + '" stroke-width="22" stroke-linecap="round"/>' +
      [[66, 262], [52, 290], [62, 314]].map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="' + light + '"/>').join('') + '</g>').join('');
    else b += '<ellipse cx="88" cy="252" rx="17" ry="32" fill="' + dark + '" transform="rotate(24 88 252)"/><ellipse cx="312" cy="252" rx="17" ry="32" fill="' + dark + '" transform="rotate(-24 312 252)"/>';
    // feet (or roller skates)
    if(h('skates')) b += [160, 240].map(x => '<path d="M' + (x - 30) + ' 330 L' + (x + 4) + ' 330 L' + (x + 6) + ' 346 Q' + (x + 30) + ' 348 ' + (x + 30) + ' 362 L' + (x - 30) + ' 362 Z" fill="#FF6FA8" stroke="#E04E8A" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="' + (x - 18) + '" cy="370" r="9" fill="#2B2340"/><circle cx="' + (x + 18) + '" cy="370" r="9" fill="#2B2340"/><circle cx="' + (x - 18) + '" cy="370" r="3" fill="#FFC23D"/><circle cx="' + (x + 18) + '" cy="370" r="3" fill="#FFC23D"/>').join('');
    else b += '<ellipse cx="160" cy="350" rx="32" ry="17" fill="' + dark + '"/><ellipse cx="240" cy="350" rx="32" ry="17" fill="' + dark + '"/>';
    b += '<path d="M200 106 C292 106 322 182 320 252 C318 322 282 352 200 352 C118 352 82 322 80 252 C78 182 108 106 200 106 Z" fill="' + c + '"/>';
    if(h('spots')) b += [[128, 172, 14], [276, 160, 11], [112, 290, 12], [292, 288, 15], [248, 128, 8], [150, 126, 7]].map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '" fill="' + dark + '" opacity=".55"/>').join('');
    b += '<ellipse cx="200" cy="290" rx="74" ry="52" fill="' + light + '"/>';
    if(h('nappy')) b += '<path d="M112 318 Q200 334 288 318 Q284 348 252 352 Q226 366 200 366 Q174 366 148 352 Q116 348 112 318 Z" fill="#FFFFFF" stroke="#D5DCE8" stroke-width="3"/><rect x="118" y="318" width="22" height="14" rx="4" fill="#4DA3FF"/><rect x="260" y="318" width="22" height="14" rx="4" fill="#4DA3FF"/>';
    if(h('tutu')) b += (() => { let d = 'M104 300 Q200 322 296 300'; for(let x = 296; x > 104; x -= 16) d += ' L' + (x - 8) + ' ' + (338 + (x % 32 ? 4 : -2)) + ' L' + (x - 16) + ' ' + (306 + Math.round(Math.sin(x) * 2)); return '<path d="' + d + ' Z" fill="#FF9EC7" stroke="#F06BA8" stroke-width="3" stroke-linejoin="round"/>'; })();
    if(h('badge')) b += '<path d="M188 262 L182 296 L200 290 L218 296 L212 262 Z" fill="#E63946"/>' + at(200, 304, 0, '<circle r="20" fill="#FFC23D" stroke="#E0A21C" stroke-width="3"/>') + '<path d="' + 'M200 292 L204 300 L213 301 L206 307 L208 316 L200 311 L192 316 L194 307 L187 301 L196 300 Z" fill="#FFF2B8"/>';
    // the face
    b += [165, 235].map(x => '<circle cx="' + x + '" cy="200" r="24" fill="#FFFFFF"/><circle cx="' + (x + 3) + '" cy="204" r="11" fill="#1B2541"/><circle cx="' + (x + 7) + '" cy="199" r="4" fill="#FFFFFF"/>').join('');
    if(h('eye3')) b += '<circle cx="200" cy="146" r="18" fill="#FFFFFF"/><circle cx="200" cy="149" r="8.5" fill="#1B2541"/><circle cx="203" cy="145" r="3" fill="#FFFFFF"/>';
    if(h('glasses')) b += '<rect x="132" y="182" width="64" height="40" rx="14" fill="#1B2541"/><rect x="204" y="182" width="64" height="40" rx="14" fill="#1B2541"/>' +
      '<path d="M196 196 L204 196" stroke="#1B2541" stroke-width="6"/><path d="M144 192 L160 192 M216 192 L232 192" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity=".7"/>' +
      '<path d="M132 194 L88 186 M268 194 L312 186" stroke="#1B2541" stroke-width="6" stroke-linecap="round"/>';
    b += '<path d="M162 258 Q200 290 238 258" fill="none" stroke="#1B2541" stroke-width="7" stroke-linecap="round"/>';
    if(h('tongue')) b += '<path d="M188 272 Q188 300 200 300 Q212 300 212 272 Z" fill="#FF6F91" stroke="#1B2541" stroke-width="3" stroke-linejoin="round"/><path d="M200 278 L200 292" stroke="#E04E75" stroke-width="2.5" stroke-linecap="round"/>';
    if(h('plasters')) b += at(124, 160, -35, '<rect x="-22" y="-8" width="44" height="16" rx="7" fill="#F2C9A0"/><rect x="-8" y="-6" width="16" height="12" fill="#E2B184"/>') + at(124, 160, 35, '<rect x="-22" y="-8" width="44" height="16" rx="7" fill="#F2C9A0"/><rect x="-8" y="-6" width="16" height="12" fill="#E2B184"/>') +
      at(282, 236, 20, '<rect x="-20" y="-7" width="40" height="14" rx="6" fill="#F2C9A0"/><rect x="-7" y="-5" width="14" height="10" fill="#E2B184"/>');
    if(h('fangs')) b += '<path d="M176 268 L184 288 L192 272 Z M208 272 L216 288 L224 268 Z" fill="#FFFFFF" stroke="#1B2541" stroke-width="2.5" stroke-linejoin="round"/>';
    if(h('crown')) b += '<path d="M156 116 L150 70 L176 92 L200 62 L224 92 L250 70 L244 116 Z" fill="#FFC23D" stroke="#E0A21C" stroke-width="4" stroke-linejoin="round"/>' +
      '<circle cx="200" cy="100" r="7" fill="#E63946"/><circle cx="172" cy="106" r="5" fill="#4DA3FF"/><circle cx="228" cy="106" r="5" fill="#4DA3FF"/>';
    return svg('#EAF6EE', b);
  }

  // ---------- ice cream: scoops stack up, toppings sit on whichever scoop is on top
  const SCOOPS = [['choc', '#7B4A2E', '#94603F'], ['strawberry', '#FF9EB5', '#FFC2D1'], ['mint', '#A8E6CF', '#C9F2E2'], ['bubblegum', '#8FD3FF', '#C2E8FF']];
  function scoopPath(cx, cy, r){
    return 'M' + f(cx - r) + ' ' + f(cy) + ' C' + f(cx - r) + ' ' + f(cy - 1.32 * r) + ' ' + f(cx + r) + ' ' + f(cy - 1.32 * r) + ' ' + f(cx + r) + ' ' + f(cy) +
      ' Q' + f(cx + r * 0.85) + ' ' + f(cy + r * 0.5) + ' ' + f(cx + r * 0.55) + ' ' + f(cy + r * 0.3) + ' Q' + f(cx + r * 0.38) + ' ' + f(cy + r * 0.62) + ' ' + f(cx + r * 0.1) + ' ' + f(cy + r * 0.32) +
      ' Q' + f(cx - r * 0.18) + ' ' + f(cy + r * 0.52) + ' ' + f(cx - r * 0.42) + ' ' + f(cy + r * 0.3) + ' Q' + f(cx - r * 0.8) + ' ' + f(cy + r * 0.55) + ' ' + f(cx - r) + ' ' + f(cy) + ' Z';
  }
  function drawIceCream(owned){
    const h = id => has(owned, id);
    const scoops = [['vanilla', '#FFF2CF', '#FFFAEA']].concat(SCOOPS.filter(s => h(s[0])));
    const pos = scoops.map((s, i) => ({ cx: 200 + (i % 2 ? 5 : -3) * (i ? 1 : 0), cy: 224 - i * 54, r: i ? 58 : 66, col: s[1], hi: s[2], id: s[0] }));
    const top = pos[pos.length - 1], need = top.cy - top.r - (h('umbrella') ? 92 : h('cherry') || h('wafer') || h('flake') || h('cookie') || h('broccoli') ? 56 : 8);
    const bottom = 390, s = need < 14 ? (bottom - 14) / (bottom - need) : 1;
    // the cone: a waffle grid drawn edge to edge inside the triangle
    const L = t => [138 + 62 * t, 238 + 150 * t], R = t => [262 - 62 * t, 238 + 150 * t];
    let cone = '<path d="M134 236 L266 236 L200 390 Z" fill="#E2A55A" stroke="#C98A3E" stroke-width="3" stroke-linejoin="round"/>';
    for(let t = -0.2; t < 1; t += 0.2){ const a = L(Math.max(0, t)), b2 = R(Math.min(1, t + 0.32)), c2 = R(Math.max(0, t)), d = L(Math.min(1, t + 0.32));
      cone += '<path d="M' + f(a[0]) + ' ' + f(a[1]) + ' L' + f(b2[0]) + ' ' + f(b2[1]) + ' M' + f(c2[0]) + ' ' + f(c2[1]) + ' L' + f(d[0]) + ' ' + f(d[1]) + '" stroke="#C98A3E" stroke-width="3" stroke-linecap="round"/>'; }
    // things pushed into the top scoop go behind it
    let behind = '';
    if(h('umbrella')) behind += '<path d="M' + (top.cx - 8) + ' ' + (top.cy - 20) + ' L' + (top.cx - 36) + ' ' + (top.cy - top.r - 78) + '" stroke="#C9A27A" stroke-width="4" stroke-linecap="round"/>' +
      at(top.cx - 38, top.cy - top.r - 80, -14, '<path d="M-44 6 Q0 -40 44 6 Q33 -2 22 6 Q11 -2 0 6 Q-11 -2 -22 6 Q-33 -2 -44 6 Z" fill="#4DA3FF"/><path d="M0 -26 L-22 6 M0 -26 L22 6 M0 -26 L0 6" stroke="#FFFFFF" stroke-width="2.5" opacity=".8"/>');
    if(h('wafer')) behind += at(top.cx - 30, top.cy - top.r + 4, -22, '<rect x="-14" y="-46" width="28" height="70" rx="3" fill="#F2C46D" stroke="#D9A54A" stroke-width="2.5"/><path d="M-14 -30 L14 -30 M-14 -14 L14 -14 M-14 2 L14 2 M0 -46 L0 24" stroke="#D9A54A" stroke-width="2"/>');
    if(h('cookie')) behind += at(top.cx + 2, top.cy - top.r + 2, 6, '<circle r="30" fill="#D9A15C" stroke="#B57D3C" stroke-width="3"/>' + [[-12, -10], [10, -14], [-4, 6], [14, 8], [-16, 12]].map(c => '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="4" fill="#5A2E17"/>').join(''));
    if(h('flake')) behind += at(top.cx + 30, top.cy - top.r + 6, 20, '<rect x="-10" y="-50" width="20" height="74" rx="5" fill="#8B5A2B"/><path d="M-10 -40 L10 -34 M-10 -24 L10 -18 M-10 -8 L10 -2 M-10 8 L10 14" stroke="#6B4220" stroke-width="2.5"/>');
    let body = '';
    pos.forEach((p, i) => {
      if(i === pos.length - 1) body += behind;
      body += '<path d="' + scoopPath(p.cx, p.cy, p.r) + '" fill="' + p.col + '"/><path d="M' + f(p.cx - p.r * 0.62) + ' ' + f(p.cy - p.r * 0.5) + ' Q' + f(p.cx - p.r * 0.4) + ' ' + f(p.cy - p.r * 0.86) + ' ' + f(p.cx) + ' ' + f(p.cy - p.r * 0.92) + '" fill="none" stroke="' + p.hi + '" stroke-width="7" stroke-linecap="round"/>';
      if(p.id === 'mint') body += [[-30, -20, 20], [14, -36, -30], [26, -6, 60], [-8, 4, 0], [-40, 6, -50], [36, -28, 10]].map(c => at(p.cx + c[0], p.cy + c[1], c[2], '<rect x="-4" y="-2.5" width="8" height="5" rx="1.5" fill="#4A2C1A"/>')).join('');
      if(h('peas')) body += [[-30, -24], [-6, -40], [20, -38], [38, -18], [-16, -6], [10, -16], [-40, 2]].map(c => '<circle cx="' + f(p.cx + c[0]) + '" cy="' + f(p.cy + c[1]) + '" r="5" fill="#6DBE45" stroke="#4E9A2E" stroke-width="1.5"/>').join('');
      if(h('sprinkles')) body += [[-34, -30], [-12, -44], [12, -46], [32, -34], [-22, -12], [4, -22], [26, -14], [42, -10], [-44, -8]].map((c, k) => at(p.cx + c[0], p.cy + c[1], (k * 47 + i * 30) % 180, '<rect x="-4.5" y="-1.8" width="9" height="3.6" rx="1.8" fill="' + SPRINKLE[(k + i) % SPRINKLE.length] + '"/>')).join('');
    });
    if(h('sauce')) body += '<path d="M' + f(top.cx - top.r * 0.96) + ' ' + f(top.cy - top.r * 0.32) + ' C' + f(top.cx - top.r * 0.9) + ' ' + f(top.cy - top.r * 1.3) + ' ' + f(top.cx + top.r * 0.9) + ' ' + f(top.cy - top.r * 1.3) + ' ' + f(top.cx + top.r * 0.96) + ' ' + f(top.cy - top.r * 0.32) +
      ' Q' + f(top.cx + top.r * 0.86) + ' ' + f(top.cy + 6) + ' ' + f(top.cx + top.r * 0.72) + ' ' + f(top.cy - top.r * 0.2) + ' Q' + f(top.cx + top.r * 0.5) + ' ' + f(top.cy - top.r * 0.3) + ' ' + f(top.cx + top.r * 0.32) + ' ' + f(top.cy - top.r * 0.22) +
      ' Q' + f(top.cx + top.r * 0.2) + ' ' + f(top.cy + top.r * 0.35) + ' ' + f(top.cx + top.r * 0.02) + ' ' + f(top.cy - top.r * 0.18) + ' Q' + f(top.cx - top.r * 0.3) + ' ' + f(top.cy - top.r * 0.34) + ' ' + f(top.cx - top.r * 0.5) + ' ' + f(top.cy - top.r * 0.22) +
      ' Q' + f(top.cx - top.r * 0.66) + ' ' + f(top.cy + top.r * 0.2) + ' ' + f(top.cx - top.r * 0.8) + ' ' + f(top.cy - top.r * 0.22) + ' Z" fill="#5A2E17"/>';
    if(h('buttons')) body += [[-34, -6], [-4, -16], [28, -4]].map(c => '<circle cx="' + f(pos[0].cx + c[0]) + '" cy="' + f(pos[0].cy + c[1]) + '" r="10" fill="#6B3E22"/><circle cx="' + f(pos[0].cx + c[0] - 2) + '" cy="' + f(pos[0].cy + c[1] - 2) + '" r="5" fill="#8A5734"/>').join('');
    if(h('marshmallows')) body += [[-48, -26, '#FFFFFF', 20], [44, -30, '#FFC2D1', -14], [-20, 10, '#FFC2D1', 8]].map(m => at(top.cx + m[0], top.cy + m[1], m[3], '<rect x="-9" y="-8" width="18" height="16" rx="5" fill="' + m[2] + '" stroke="#E8D6DC" stroke-width="2"/>')).join('');
    if(h('bears')) body += [[pos[0].cx - 58, pos[0].cy + 2, '#FF4D6D', -16], [pos[0].cx + 56, pos[0].cy - 4, '#7ED957', 14], [top.cx + (pos.length > 1 ? -50 : 34), top.cy - (pos.length > 1 ? 10 : 46), '#FF9F1C', pos.length > 1 ? -10 : 18]].map(g => at(g[0], g[1], g[3],
      '<circle cx="-7" cy="-16" r="5" fill="' + g[2] + '"/><circle cx="7" cy="-16" r="5" fill="' + g[2] + '"/><circle cy="-10" r="9" fill="' + g[2] + '"/><ellipse cy="6" rx="10" ry="12" fill="' + g[2] + '"/><circle cx="-3" cy="-11" r="1.6" fill="#1B2541"/><circle cx="3" cy="-11" r="1.6" fill="#1B2541"/><ellipse cx="-3" cy="2" rx="3" ry="2" fill="#FFFFFF" opacity=".5"/>')).join('');
    if(h('cherry')) body += '<path d="M' + (top.cx + 6) + ' ' + f(top.cy - top.r * 0.98 - 22) + ' Q' + (top.cx + 12) + ' ' + f(top.cy - top.r - 44) + ' ' + (top.cx + 28) + ' ' + f(top.cy - top.r - 50) + '" fill="none" stroke="#4D7A2A" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="' + (top.cx + 4) + '" cy="' + f(top.cy - top.r * 0.98 - 8) + '" r="17" fill="#E0202F"/><circle cx="' + (top.cx - 2) + '" cy="' + f(top.cy - top.r * 0.98 - 14) + '" r="5" fill="#FF7A84"/>';
    if(h('broccoli')) body += at(top.cx - 30, top.cy - top.r - 10, -14, '<rect x="-6" y="0" width="12" height="30" rx="5" fill="#A8D46A"/><circle cx="-14" cy="-4" r="14" fill="#4E9A2E"/><circle cx="14" cy="-4" r="14" fill="#4E9A2E"/><circle cy="-16" r="16" fill="#5DAE38"/><circle cx="-4" cy="-20" r="5" fill="#7CC757"/>');
    if(h('melt')) body += '<path d="M120 392 Q118 376 160 374 Q200 368 240 374 Q284 376 280 392 Z" fill="' + top.col + '"/>' +
      pos.map(p => '<path d="M' + f(p.cx - p.r * 0.7) + ' ' + f(p.cy + p.r * 0.25) + ' q-4 ' + f(p.r * 0.5) + ' 4 ' + f(p.r * 0.5) + ' q6 0 4 ' + f(-p.r * 0.5) + ' Z M' + f(p.cx + p.r * 0.6) + ' ' + f(p.cy + p.r * 0.25) + ' q-4 ' + f(p.r * 0.7) + ' 4 ' + f(p.r * 0.7) + ' q6 0 4 ' + f(-p.r * 0.7) + ' Z" fill="' + p.col + '"/>').join('');
    return svg('#FFE6EE', cone.replace(/^/, '<g transform="translate(200 ' + bottom + ') scale(' + f(s * 100) / 100 + ') translate(-200 -' + bottom + ')">') + body + '</g>');
  }

  // ---------- the categories. items: what's bid for, in the order they're listed after the game.
  const FIRST = [
    { id: 'pizza', name: 'pizza', emoji: '🍕', draw: drawPizza, items: [['meatballs', 'Meatballs'], ['pepperoni', 'Pepperoni'], ['mushroom', 'Mushrooms'], ['pineapple', 'Pineapple'],
      ['olive', 'Olives'], ['pepper', 'Green peppers'], ['sweetcorn', 'Sweetcorn'], ['basil', 'Basil leaves'],
      ['ham', 'Ham'], ['sausage', 'Sausage slices'], ['onion', 'Red onion'], ['tomato', 'Cherry tomatoes'], ['chicken', 'Chicken'], ['jalapeno', 'Jalapeños'],
      ['worms', 'Gummy worms', 'bad'], ['sprinkles', 'Sprinkles', 'bad'], ['sock', 'Smelly sock', 'bad'], ['burnt', 'Burnt bits', 'bad'], ['sprouts', 'Brussels sprouts', 'bad']] },
    { id: 'burger', name: 'burger', emoji: '🍔', draw: drawBurger, items: [['cheese', 'Cheese slice'], ['patty2', 'Extra burger'], ['bacon', 'Bacon'], ['egg', 'Fried egg'],
      ['onion', 'Onion rings'], ['tomato', 'Tomato'], ['pickles', 'Pickles'], ['lettuce', 'Lettuce'], ['flag', 'Flag on top'], ['fries', 'Chips on the side'],
      ['ketchup', 'Ketchup'], ['pineapple', 'Pineapple ring'], ['mushroom', 'Mushrooms'], ['avocado', 'Avocado'],
      ['flipflop', 'Old flip-flop', 'bad'], ['burnt', 'Burnt burgers', 'bad'], ['fly', 'A buzzy fly', 'bad']] },
    { id: 'monster', name: 'monster', emoji: '👾', draw: drawMonster, items: [['horns', 'Horns'], ['wings', 'Bat wings'], ['eye3', 'A third eye'], ['tentacles', 'Tentacle arms'],
      ['tail', 'Spiky tail'], ['crown', 'Crown'], ['glasses', 'Sunglasses'], ['fangs', 'Fangs'], ['spots', 'Spots'], ['skates', 'Roller skates'],
      ['balloon', 'Balloon'], ['tutu', 'Tutu'], ['tongue', 'Silly tongue'], ['badge', 'Gold star badge'],
      ['nappy', 'Nappy', 'bad'], ['smell', 'Stinky smell', 'bad'], ['plasters', 'Plasters', 'bad']] },
    { id: 'icecream', name: 'ice cream', an: true, emoji: '🍦', draw: drawIceCream, items: [['choc', 'Chocolate scoop'], ['strawberry', 'Strawberry scoop'], ['mint', 'Mint choc chip scoop'],
      ['sauce', 'Chocolate sauce'], ['sprinkles', 'Sprinkles'], ['cherry', 'Cherry on top'], ['wafer', 'Wafer'], ['flake', 'Chocolate flake'], ['bears', 'Gummy bears'], ['umbrella', 'Paper umbrella'],
      ['bubblegum', 'Bubblegum scoop'], ['cookie', 'Cookie'], ['buttons', 'Chocolate buttons'], ['marshmallows', 'Marshmallows'],
      ['broccoli', 'Broccoli', 'bad'], ['melt', 'Melting', 'bad'], ['peas', 'Pea sprinkles', 'bad']] }
  ].map(c => Object.assign(c, { items: c.items.map(i => i[2] === 'bad' ? { id: i[0], name: i[1], bad: true } : { id: i[0], name: i[1] }) }));

  // ---------- shorthand for the scenes: R rect, C circle, E ellipse, P filled path, S stroked line, G moved group
  const attrs = o => Object.keys(o).map(k => o[k] === undefined ? '' : ' ' + k.replace(/_/g, '-') + '="' + (typeof o[k] === 'number' ? f(o[k]) : o[k]) + '"').join('');
  const R = (x, y, w, h, fill, o) => '<rect' + attrs(Object.assign({ x, y, width: w, height: h, fill }, o)) + '/>';
  const C = (cx, cy, r, fill, o) => '<circle' + attrs(Object.assign({ cx, cy, r, fill }, o)) + '/>';
  const E = (cx, cy, rx, ry, fill, o) => '<ellipse' + attrs(Object.assign({ cx, cy, rx, ry, fill }, o)) + '/>';
  const P = (d, fill, o) => '<path' + attrs(Object.assign({ d, fill }, o)) + '/>';
  const S = (d, stroke, w, o) => '<path' + attrs(Object.assign({ d, fill: 'none', stroke, stroke_width: w, stroke_linecap: 'round', stroke_linejoin: 'round' }, o)) + '/>';
  const G = (x, y, rot, scale, ...parts) => '<g transform="translate(' + f(x) + ' ' + f(y) + ')' + (rot ? ' rotate(' + f(rot) + ')' : '') + (scale && scale !== 1 ? ' scale(' + Math.round(scale * 100) / 100 + ')' : '') + '">' + parts.join('') + '</g>';
  const mirror = (...parts) => '<g transform="translate(400 0) scale(-1 1)">' + parts.join('') + '</g>';   // the same, flipped left to right
  const both = (...parts) => parts.join('') + mirror(...parts);
  function starPath(cx, cy, r1, r2, n){
    let d = '';
    for(let i = 0; i < n * 2; i++){ const a = -Math.PI / 2 + i * Math.PI / n, r = i % 2 ? r2 : r1; d += (i ? 'L' : 'M') + f(cx + Math.cos(a) * r) + ' ' + f(cy + Math.sin(a) * r); }
    return d + 'Z';
  }
  const star = (x, y, r, fill, o) => P(starPath(x, y, r, r * 0.45, 5), fill, o);
  const INK = '#1B2541', GOLD = '#FFC23D', RED = '#E63946', WHITE = '#FFFFFF', SKIN = '#FFC93C';
  const BRIGHT = ['#E63946', '#FFC23D', '#4DA3FF', '#7ED957', '#B48CFF', '#FF6FA8', '#FF9F1C'];

  /* A scene: a background, a base, and items that each have their own place, so any mix fits. Items (and bad, the
     bad items) are [id, name, z, draw(o)]: z below 0 is drawn behind the base, then in z order. o: { tint, dark, light, h(id) }. */
  function scene(c){
    const items = [], build = c.base, back = c.back, bg = c.bg;
    // more items can be added later (see ADD below)
    c.add = (list, bad) => { list.forEach(([id, name, z, draw]) => items.push({ id, name, z: z || 0, draw, bad: !!bad })); c.items = items.map(i => i.bad ? { id: i.id, name: i.name, bad: true } : { id: i.id, name: i.name }); };
    c.add(c.items); c.add(c.bad || [], true);
    c.draw = (owned, opts) => {
      const tint = (opts && opts.tint) || '#4CC3A5';
      const o = { tint, dark: shade(tint, -0.3), light: shade(tint, 0.45), h: id => owned.indexOf(id) >= 0 };
      const on = items.filter(i => o.h(i.id));
      const layer = list => list.slice().sort((a, b) => a.z - b.z).map(i => i.draw(o)).join('');
      return svg(bg, (back ? back(o) : '') + layer(on.filter(i => i.z < 0)) + build(o) + layer(on.filter(i => i.z >= 0)));
    };
    // the parts, for the Real pictures (twenty-real.js), which draw the same items with depth
    Object.defineProperty(c, 'parts', { value: { items, base: build, back, bg } });
    delete c.base; delete c.back; delete c.bad;
    return c;
  }
  // seasonal challenges switch on by themselves in their months (1 = January)
  const SEASONS = { christmas: { name: 'Christmas', months: [11, 12] }, halloween: { name: 'Halloween', months: [10] }, easter: { name: 'Easter', months: [3, 4] }, summer: { name: 'Summer', months: [6, 7, 8] } };

  const MORE = [];
  // ---------- Christmas
  MORE.push(scene({ id: 'sleigh', name: "Santa's sleigh", article: '', short: 'sleigh', emoji: '🛷', season: 'christmas', bg: '#1F2B52',
    back: () => [[30, 40], [150, 30], [250, 60], [360, 36], [320, 120], [200, 110], [110, 140]].map(p => C(p[0], p[1], 2.2, WHITE, { opacity: 0.8 })).join('') +
      P('M0 336 L40 336 L40 318 L70 300 L100 318 L100 336 L170 336 L170 312 L210 288 L250 312 L250 336 L320 336 L320 316 L350 298 L380 316 L380 336 L400 336 L400 400 L0 400 Z', '#2E3C6B') +
      P('M36 320 L70 298 L104 320 L98 322 L70 306 L42 322 Z M166 314 L210 286 L254 314 L248 316 L210 294 L172 316 Z M316 318 L350 296 L384 318 L378 320 L350 304 L322 320 Z', WHITE) + R(0, 332, 400, 8, WHITE),
    base: () => P('M70 196 Q70 186 82 186 L100 186 Q110 186 110 198 L110 250 L250 250 Q262 250 266 238 L276 196 Q280 184 292 188 Q302 194 294 206 L282 262 Q276 288 250 288 L96 288 Q70 288 70 262 Z', RED) +
      P('M70 196 Q70 186 82 186 L100 186 Q110 186 110 198 L110 250 L70 250 Z', '#C42634') + S('M76 250 L252 250', GOLD, 6) + S('M80 304 L262 304 Q296 304 302 280', GOLD, 7) + S('M112 288 L112 304 M230 288 L230 304', GOLD, 5),
    items: [
      ['moon', 'The moon', -9, () => C(78, 84, 40, '#FFF3C4') + C(96, 72, 36, '#1F2B52')],
      ['snow', 'Falling snow', -8, () => [[40, 120], [130, 60], [196, 150], [262, 100], [330, 170], [380, 80], [60, 200], [350, 250], [24, 270], [160, 20]].map(p =>
        G(p[0], p[1], 0, 1, S('M-7 0 L7 0 M-3.5 -6 L3.5 6 M-3.5 6 L3.5 -6', WHITE, 2.5))).join('')],
      ['boosters', 'Rocket boosters', -4, () => P('M44 262 Q10 266 -8 272 Q10 280 44 284 Z', '#FF9F1C') + P('M44 266 Q24 270 12 273 Q24 277 44 280 Z', '#FFD23F') + R(40, 258, 40, 30, '#9AA5B8', { rx: 9 }) + R(40, 264, 40, 6, '#C7CFDC')],
      ['sack', 'Sack of toys', -3, () => C(124, 186, 11, '#C98A4E') + C(117, 178, 4, '#C98A4E') + C(131, 178, 4, '#C98A4E') + S('M146 188 L146 164 Q146 154 156 156', RED, 5) + S('M146 180 L146 176 M146 170 L146 166', WHITE, 5) +
        P('M112 252 C104 222 116 196 138 192 C160 196 172 222 164 252 Z', '#A0703F') + S('M124 200 Q138 206 152 200', '#7A5230', 4)],
      ['elf', 'Elf helper', -2, () => P('M156 252 L156 226 Q156 214 172 214 Q188 214 188 226 L188 252 Z', '#2F9B47') + R(156, 232, 32, 5, '#E63946') +
        P('M162 206 L158 200 L164 202 Z M182 206 L186 200 L180 202 Z', '#F6C9A8') + C(172, 204, 12, '#F6C9A8') + C(168, 203, 1.8, INK) + C(177, 203, 1.8, INK) + S('M167 209 Q172 213 177 209', INK, 2) +
        P('M160 198 Q168 166 192 172 L184 196 Z', '#2F9B47') + C(193, 172, 4, GOLD)],
      ['santa', 'Santa', -1, () => P('M196 252 L196 214 Q196 196 216 194 L232 194 Q252 196 252 214 L252 252 Z', RED) + R(196, 226, 56, 7, INK) + R(219, 225, 10, 9, GOLD) +
        S('M244 214 Q262 218 272 210', RED, 11) + C(274, 209, 6, WHITE) + C(224, 178, 17, '#F6C9A8') + P('M206 178 Q208 206 224 208 Q240 206 242 178 Q224 192 206 178 Z', WHITE) +
        C(218, 175, 2.2, INK) + C(230, 175, 2.2, INK) + C(224, 182, 3.4, '#F2A08A') + P('M207 168 Q218 138 246 148 L242 166 Z', RED) + R(205, 164, 40, 9, WHITE, { rx: 4.5 }) + C(248, 147, 6, WHITE)],
      ['presents', 'Stack of presents', 1, () => R(72, 160, 36, 28, '#4DA3FF', { rx: 3 }) + R(87, 160, 6, 28, GOLD) + R(78, 134, 26, 26, '#7ED957', { rx: 3 }) + R(88, 134, 6, 26, RED) +
        S('M91 134 Q82 124 86 120 Q92 120 91 134 Q100 124 98 120 Q92 120 91 134', RED, 3)],
      ['rudolph', 'Rudolph', 2, () => S('M272 210 Q300 222 336 222', '#C9A27A', 2.5) + G(-26, 6, 0, 1,  S('M330 244 L322 270 M342 246 L340 272 M366 244 L372 270 M378 240 L388 264', '#7A5230', 6) +
        E(354, 234, 36, 17, '#A0703F') + P('M378 226 Q384 206 382 196 L394 200 Q392 214 388 230 Z', '#A0703F') + E(388, 196, 14, 10, '#A0703F') + C(400, 200, 6, RED) + C(390, 192, 2, INK) +
        S('M380 188 L372 170 M376 178 L366 174 M388 186 L392 166 M390 176 L400 172', '#7A5230', 3.5) + E(322, 228, 6, 4, WHITE))],
      ['bells', 'Jingle bells', 3, () => S('M286 200 Q296 214 292 232', GOLD, 2) + [[288, 206], [296, 222], [290, 238]].map(p => C(p[0], p[1], 7, GOLD) + C(p[0], p[1] + 3, 2, '#B07D00')).join('')],
      ['lights', 'Fairy lights', 4, () => S('M78 250 Q120 258 164 250 T252 250', '#2E3C6B', 2) + [86, 104, 122, 140, 158, 176, 194, 212, 230, 248].map((x, i) => C(x, 253 + (i % 2) * 2, 4.5, BRIGHT[i % BRIGHT.length])).join('')]
    ] }));

  MORE.push(scene({ id: 'xmastree', name: 'Christmas tree', emoji: '🎄', season: 'christmas', bg: '#F7E9DA',
    back: () => R(0, 330, 400, 70, '#C99A6B') + R(0, 326, 400, 6, '#B08458') + R(40, 40, 70, 90, '#BFE0F5', { rx: 6, stroke: WHITE, stroke_width: 6 }) + S('M75 40 L75 130 M40 85 L110 85', WHITE, 5),
    base: () => R(186, 310, 28, 26, '#7A5230') + P('M158 330 L242 330 L234 380 L166 380 Z', '#C0392B') + R(152, 322, 96, 14, '#A93226', { rx: 4 }) +
      P('M200 186 L322 316 L78 316 Z', '#2F8F4E', { stroke: '#2F8F4E', stroke_width: 14, stroke_linejoin: 'round' }) +
      P('M200 116 L290 232 L110 232 Z', '#37A05A', { stroke: '#37A05A', stroke_width: 14, stroke_linejoin: 'round' }) +
      P('M200 66 L262 156 L138 156 Z', '#3FB066', { stroke: '#3FB066', stroke_width: 14, stroke_linejoin: 'round' }),
    items: [
      ['snow', 'Snowy branches', 1, () => S('M136 160 Q150 152 160 162 Q172 152 184 162 M216 162 Q228 152 240 162 Q250 152 264 160 M108 236 Q122 226 134 238 Q146 228 158 238 M242 238 Q254 228 266 238 Q278 226 292 236 M76 320 Q92 308 106 322 Q120 310 134 322 M266 322 Q280 310 294 322 Q308 308 324 320', WHITE, 7)],
      ['tinsel', 'Tinsel', 2, () => S('M158 128 Q200 152 244 124', GOLD, 5) + S('M132 196 Q200 230 270 192', GOLD, 5) + S('M104 274 Q200 314 298 268', GOLD, 5)],
      ['lights', 'Fairy lights', 3, () => [[170, 108], [200, 116], [230, 104], [150, 176], [184, 188], [218, 186], [252, 172], [118, 254], [160, 268], [200, 274], [240, 268], [282, 252]].map((p, i) => C(p[0], p[1], 5.5, BRIGHT[i % BRIGHT.length]) + C(p[0] - 1.5, p[1] - 1.5, 1.8, WHITE, { opacity: 0.8 })).join('')],
      ['baubles', 'Baubles', 4, () => [[178, 144, RED], [222, 138, '#4DA3FF'], [146, 222, GOLD], [256, 214, RED], [204, 206, '#B48CFF'], [124, 300, '#4DA3FF'], [180, 296, RED], [236, 298, GOLD], [280, 296, '#B48CFF']].map(p =>
        S('M' + p[0] + ' ' + (p[1] - 14) + ' L' + p[0] + ' ' + (p[1] - 10), '#B08458', 2) + C(p[0], p[1], 10, p[2]) + C(p[0] - 3, p[1] - 3, 3, WHITE, { opacity: 0.6 })).join('')],
      ['canes', 'Candy canes', 5, () => [[198, 96], [112, 280], [300, 284], [234, 238]].map(p => G(p[0], p[1], 0, 1, S('M0 0 L0 -18 Q0 -26 7 -26 Q14 -26 14 -20', RED, 5) + S('M0 -4 L0 -6 M0 -12 L0 -14 M4 -25 L6 -25', WHITE, 5))).join('')],
      ['gingerbread', 'Gingerbread men', 5, () => [[168, 248], [262, 160], [214, 160]].map(p => G(p[0], p[1], 0, 1, C(0, -8, 6, '#B5713A') + P('M-4 -3 L4 -3 L10 2 L4 3 L6 12 L1 12 L0 6 L-1 12 L-6 12 L-4 3 L-10 2 Z', '#B5713A') + C(-2, -9, 1, WHITE) + C(2, -9, 1, WHITE))).join('')],
      ['robin', 'Robin', 6, () => G(96, 312, 0, 1, E(0, -10, 14, 11, '#7A5230') + C(10, -18, 8, '#7A5230') + E(4, -8, 7, 7, '#E8553D') + C(12, -20, 1.8, INK) + P('M17 -19 L24 -17 L17 -15 Z', '#FF9F1C') + P('M-12 -12 L-24 -18 L-20 -6 Z', '#5A3D22'))],
      ['star', 'Star on top', 7, () => star(200, 60, 30, GOLD, { stroke: '#E0A21C', stroke_width: 4, stroke_linejoin: 'round' })],
      ['presents', 'Presents', 8, () => R(70, 336, 64, 46, RED, { rx: 4 }) + R(98, 336, 8, 46, GOLD) + R(70, 352, 64, 8, GOLD) + R(258, 346, 48, 36, '#4DA3FF', { rx: 4 }) + R(278, 346, 8, 36, WHITE) +
        R(304, 326, 52, 56, '#7ED957', { rx: 4 }) + R(326, 326, 8, 56, RED) + S('M102 336 Q90 322 96 318 Q104 318 102 336 Q114 322 110 318', GOLD, 3.5)],
      ['teddy', 'Teddy bear', 9, () => G(32, 352, 0, 1, C(0, 0, 20, '#C98A4E') + C(0, -26, 15, '#C98A4E') + C(-11, -38, 6, '#C98A4E') + C(11, -38, 6, '#C98A4E') + E(0, -21, 7, 5, '#F2D3A8') + C(-5, -29, 2, INK) + C(5, -29, 2, INK) + C(0, -23, 2, INK) + E(0, 4, 11, 12, '#F2D3A8'))]
    ] }));

  MORE.push(scene({ id: 'snowman', name: 'snowman', emoji: '⛄', season: 'christmas', bg: '#D9ECFA',
    back: () => P('M0 322 Q200 296 400 322 L400 400 L0 400 Z', WHITE) + [[40, 60], [120, 30], [300, 44], [360, 120], [60, 170], [330, 220]].map(p => C(p[0], p[1], 3, WHITE)).join(''),
    base: () => C(200, 300, 82, WHITE, { stroke: '#CFE0EF', stroke_width: 4 }) + C(200, 200, 60, WHITE, { stroke: '#CFE0EF', stroke_width: 4 }) + C(200, 114, 44, WHITE, { stroke: '#CFE0EF', stroke_width: 4 }) +
      C(186, 108, 5, INK) + C(214, 108, 5, INK),
    items: [
      ['sledge', 'Sledge', -3, () => S('M296 380 L384 380 Q396 380 394 366', RED, 5) + R(300, 350, 80, 14, '#A0703F', { rx: 4 }) + S('M310 364 L310 380 M370 364 L370 380', RED, 4)],
      ['arms', 'Stick arms', -2, () => both(S('M150 192 L88 150 M108 164 L96 142 M100 158 L78 160', '#7A5230', 6))],
      ['earmuffs', 'Earmuffs', 1, () => S('M160 114 Q200 54 240 114', '#B48CFF', 6) + C(158, 118, 13, '#FF6FA8') + C(242, 118, 13, '#FF6FA8')],
      ['hat', 'Top hat', 2, () => R(168, 34, 64, 48, INK, { rx: 4 }) + R(150, 78, 100, 11, INK, { rx: 5.5 }) + R(168, 66, 64, 9, RED)],
      ['nose', 'Carrot nose', 3, () => P('M198 116 L246 126 L198 132 Z', '#FF8C1A', { stroke: '#E87400', stroke_width: 2, stroke_linejoin: 'round' })],
      ['smile', 'Coal smile', 3, () => [[180, 134], [189, 141], [200, 144], [211, 141], [220, 134]].map(p => C(p[0], p[1], 3.6, INK)).join('')],
      ['scarf', 'Woolly scarf', 4, () => R(158, 150, 84, 20, RED, { rx: 10 }) + P('M212 162 L234 216 L218 220 L202 166 Z', RED) + S('M176 152 L176 168 M196 152 L196 168 M216 152 L216 168 M216 196 L228 192 M210 182 L222 178', WHITE, 4)],
      ['buttons', 'Coal buttons', 5, () => [184, 206, 228].map(y => C(200, y, 6, INK)).join('')],
      ['broom', 'Broom', 6, () => S('M312 140 L280 320', '#A0703F', 7) + P('M268 312 L292 316 L290 370 L254 364 Z', '#E9C46A') + S('M264 330 L262 360 M274 332 L272 364 M284 334 L282 366', '#C9A04A', 2.5)],
      ['dog', 'Snow dog', 7, () => G(70, 360, 0, 1, E(0, 0, 32, 20, WHITE, { stroke: '#CFE0EF', stroke_width: 3 }) + C(-30, -20, 18, WHITE, { stroke: '#CFE0EF', stroke_width: 3 }) + E(-42, -34, 6, 10, '#9AA5B8') + E(-18, -34, 6, 10, '#9AA5B8') +
        C(-36, -22, 2.4, INK) + C(-25, -22, 2.4, INK) + C(-31, -14, 3, INK) + S('M30 -6 Q42 -18 38 -26', '#CFE0EF', 6))]
    ] }));

  MORE.push(scene({ id: 'gingerbread', name: 'gingerbread house', emoji: '🏠', season: 'christmas', bg: '#FFE9F0',
    back: () => P('M0 340 Q200 326 400 340 L400 400 L0 400 Z', WHITE),
    base: () => R(100, 192, 200, 150, '#B5713A') + P('M80 198 L200 92 L320 198 Z', '#8C5226', { stroke: '#8C5226', stroke_width: 8, stroke_linejoin: 'round' }),
    items: [
      ['chimney', 'Chimney and smoke', -1, () => C(262, 66, 9, '#E2E6EE') + C(276, 52, 12, '#E2E6EE') + C(296, 36, 15, '#E2E6EE') + R(246, 92, 30, 60, '#B5713A') + R(242, 88, 38, 10, WHITE, { rx: 5 })],
      ['icing', 'Icing on the roof', 1, () => S('M80 198 L200 92 L320 198', WHITE, 12) + S('M132 160 L200 132 L268 160 M110 184 L200 150 L290 184', WHITE, 4, { stroke_dasharray: '10 8' })],
      ['icicles', 'Icicles', 1, () => [96, 120, 144, 168, 192, 216, 240, 264, 288, 308].map((x, i) => P('M' + (x - 7) + ' 200 L' + (x + 7) + ' 200 L' + x + ' ' + (214 + (i % 3) * 6) + ' Z', WHITE)).join('')],
      ['windows', 'Sugar windows', 1, () => [118, 232].map(x => R(x, 218, 50, 44, '#FFE08A', { rx: 4, stroke: WHITE, stroke_width: 6 }) + S('M' + (x + 25) + ' 218 L' + (x + 25) + ' 262 M' + x + ' 240 L' + (x + 50) + ' 240', WHITE, 4)).join('')],
      ['door', 'Chocolate door', 1, () => P('M176 342 L176 288 Q176 262 200 262 Q224 262 224 288 L224 342 Z', '#5A2E17') + C(214, 306, 3.5, GOLD) + S('M182 290 L218 290 M182 314 L218 314', '#7B4A2E', 3)],
      ['gumdrops', 'Gumdrops', 2, () => [[200, 120], [168, 150], [232, 150], [138, 178], [200, 172], [262, 178]].map((p, i) => P('M' + (p[0] - 9) + ' ' + (p[1] + 6) + ' Q' + p[0] + ' ' + (p[1] - 16) + ' ' + (p[0] + 9) + ' ' + (p[1] + 6) + ' Z', BRIGHT[(i + 1) % BRIGHT.length])).join('')],
      ['canes', 'Candy cane posts', 2, () => [160, 240].map(x => S('M' + x + ' 342 L' + x + ' 262 Q' + x + ' 250 ' + (x + 10) + ' 250 Q' + (x + 20) + ' 250 ' + (x + 20) + ' 260', RED, 8) + S('M' + x + ' 336 L' + x + ' 330 M' + x + ' 316 L' + x + ' 310 M' + x + ' 296 L' + x + ' 290 M' + x + ' 276 L' + x + ' 270', WHITE, 8)).join('')],
      ['path', 'Sweetie path', 3, () => [[200, 354, RED], [190, 372, '#7ED957'], [206, 390, '#4DA3FF']].map(p => E(p[0], p[1], 15, 7, p[2]) + E(p[0], p[1], 6, 3, WHITE, { opacity: 0.5 })).join('')],
      ['lollipops', 'Lollipop trees', 3, () => [44, 366].map((x, i) => S('M' + x + ' 344 L' + x + ' 280', WHITE, 6) + C(x, 262, 26, i ? '#FF6FA8' : '#7ED957') + S('M' + x + ' 262 m-14 0 a14 14 0 1 1 14 14 a8 8 0 1 1 -8 -8', WHITE, 4)).join('')],
      ['man', 'Gingerbread man', 4, () => G(320, 346, 0, 1.4, C(0, -26, 10, '#B5713A') + P('M-7 -17 L7 -17 L18 -10 L16 -5 L7 -8 L10 8 L4 8 L0 -2 L-4 8 L-10 8 L-7 -8 L-16 -5 L-18 -10 Z', '#B5713A') +
        C(-3.5, -28, 1.6, WHITE) + C(3.5, -28, 1.6, WHITE) + S('M-4 -22 Q0 -19 4 -22', WHITE, 1.6) + C(0, -12, 1.6, RED) + C(0, -6, 1.6, '#7ED957'))]
    ] }));

  // ---------- Halloween (friendly)
  MORE.push(scene({ id: 'pumpkin', name: 'Halloween pumpkin', short: 'pumpkin', emoji: '🎃', season: 'halloween', bg: '#2C2350',
    back: () => P('M0 340 Q200 316 400 340 L400 400 L0 400 Z', '#1F1840'),
    base: o => {
      const glow = o.h('glow');
      return E(200, 252, 132, 104, '#FF8C1A') + S('M200 150 Q146 252 200 354 M200 150 Q254 252 200 354 M146 156 Q90 252 146 350 M254 156 Q310 252 254 350', '#E06F00', 4) +
        R(188, 126, 24, 32, '#5A8A24', { rx: 7 }) + S('M210 136 Q232 124 236 140', '#5A8A24', 5) + (glow ? '' : '');
    },
    items: [
      ['moon', 'Full moon', -9, () => C(330, 74, 38, '#FFF3C4') + C(318, 66, 6, '#F2E3A6') + C(342, 88, 8, '#F2E3A6')],
      ['web', 'Spider web', -8, () => S('M0 0 L120 30 M0 0 L100 90 M0 0 L40 120 M30 8 Q32 26 26 30 Q40 40 12 40 M60 15 Q64 50 52 60 Q74 80 24 80 M90 23 Q96 70 78 90 Q100 110 34 110', '#C9C2E6', 2, { opacity: 0.8 }) +
        S('M70 70 L70 130', '#C9C2E6', 1.5) + C(70, 136, 7, INK, { stroke: '#C9C2E6', stroke_width: 1.5 }) + C(67, 134, 1.4, WHITE) + C(73, 134, 1.4, WHITE)],
      ['bats', 'Bats', -7, () => [[110, 90, 1], [270, 150, 0.8], [190, 40, 0.7]].map(b => G(b[0], b[1], 0, b[2], P('M0 4 Q-8 -8 -18 -6 Q-24 -12 -34 -8 Q-28 0 -30 8 Q-20 4 -14 10 Q-8 4 0 10 Q8 4 14 10 Q20 4 30 8 Q28 0 34 -8 Q24 -12 18 -6 Q8 -8 0 4 Z', '#0E0A1E') + C(-3, 2, 1.2, GOLD) + C(3, 2, 1.2, GOLD))).join('')],
      ['glow', 'Glowing candle', -5, () => '<defs><radialGradient id="pumpkinglow"><stop offset="0.55" stop-color="#FFD23F" stop-opacity="0.55"/><stop offset="1" stop-color="#FFD23F" stop-opacity="0"/></radialGradient></defs>' +
        C(200, 252, 190, 'url(#pumpkinglow)')],
      ['eyes', 'Spooky eyes', 1, o => both(P('M134 226 L178 226 L156 186 Z', o.h('glow') ? '#FFD23F' : '#4A2200'))],
      ['grin', 'Toothy grin', 1, o => P('M122 268 Q200 336 278 268 Q266 300 244 304 L238 290 L222 306 L200 292 L178 306 L162 290 L156 304 Q134 300 122 268 Z', o.h('glow') ? '#FFD23F' : '#4A2200')],
      ['hat', "Witch's hat", 2, () => P('M148 144 L230 30 Q238 24 240 34 L252 144 Z', '#3A2A6A') + E(200, 146, 96, 16, '#3A2A6A') + R(152, 124, 96, 12, '#7ED957') + R(190, 122, 16, 16, GOLD, { rx: 2, fill: 'none', stroke: GOLD, stroke_width: 4 })],
      ['ghost', 'Friendly ghost', 3, () => G(56, 236, 0, 1, P('M-28 40 L-28 -6 Q-28 -40 0 -40 Q28 -40 28 -6 L28 40 L18 30 L8 40 L-2 30 L-12 40 L-20 30 Z', WHITE) + E(-9, -8, 4, 6, INK) + E(9, -8, 4, 6, INK) + E(0, 8, 5, 6, INK) + C(-16, 2, 4, '#FFB3C7') + C(16, 2, 4, '#FFB3C7'))],
      ['cat', 'Black cat', 3, () => G(350, 330, 0, 1, S('M18 14 Q44 4 36 -24', '#0E0A1E', 7) + E(0, 6, 22, 26, '#0E0A1E') + C(0, -28, 16, '#0E0A1E') + P('M-15 -36 L-12 -54 L-2 -42 Z M15 -36 L12 -54 L2 -42 Z', '#0E0A1E') +
        E(-6, -30, 3.5, 4.5, '#C6F26B') + E(6, -30, 3.5, 4.5, '#C6F26B') + P('M-2 -22 L2 -22 L0 -19 Z', '#FF9CB4'))],
      ['sweets', 'Pile of sweets', 4, () => [[140, 366, RED], [176, 374, GOLD], [214, 370, '#7ED957'], [252, 376, '#B48CFF'], [196, 356, '#FF9F1C'], [232, 358, '#4DA3FF']].map((p, i) => G(p[0], p[1], (i * 37) % 60 - 30, 1,
        P('M-18 -7 L-10 0 L-18 7 Z M18 -7 L10 0 L18 7 Z', p[2]) + E(0, 0, 11, 8, p[2]) + E(-3, -3, 3, 1.5, WHITE, { opacity: 0.6 }))).join('')]
    ] }));

  // ---------- Easter
  const egg = (x, y, rx, ry, col, rot, deco) => G(x, y, rot || 0, 1, E(0, 0, rx, ry, col) + (deco || ''));
  MORE.push(scene({ id: 'easter', name: 'Easter basket', an: true, short: 'basket', emoji: '🐣', season: 'easter', bg: '#EAF7E4',
    back: () => P('M0 330 Q200 310 400 330 L400 400 L0 400 Z', '#BFE3A8') + S('M100 248 Q200 50 300 248', '#B5793F', 14) +
      P('M92 250 ' + [100, 108, 116, 124, 132, 140, 148, 156, 164, 172, 180, 188, 196, 204, 212, 220, 228, 236, 244, 252, 260, 268, 276, 284, 292, 300, 308].map((x, i) => 'L' + x + ' ' + (i % 2 ? 248 : 222 + (i % 5) * 3)).join(' ') + ' L308 252 Z', '#7ED957'),
    base: () => P('M92 254 L308 254 L290 362 Q288 372 276 372 L124 372 Q112 372 110 362 Z', '#C98A4E') + S('M100 290 L300 290 M104 322 L296 322 M108 352 L292 352', '#A0703F', 5) +
      S('M140 256 L146 370 M180 256 L182 370 M220 256 L218 370 M260 256 L254 370', '#A0703F', 4, { opacity: 0.6 }) + R(84, 242, 232, 20, '#B5793F', { rx: 10 }),
    items: [
      ['butterfly', 'Butterfly', -9, () => G(70, 80, -10, 1, E(-12, -8, 13, 10, '#FF9F1C') + E(12, -8, 13, 10, '#FF9F1C') + E(-9, 9, 9, 8, '#FFC23D') + E(9, 9, 9, 8, '#FFC23D') + E(0, 0, 3, 13, INK) + S('M-2 -12 L-8 -22 M2 -12 L8 -22', INK, 2))],
      ['chocegg', 'Big chocolate egg', -4, () => E(200, 196, 42, 54, '#7B4A2E') + S('M162 186 Q200 200 238 186', GOLD, 8) + E(186, 172, 8, 14, '#94603F', { opacity: 0.8 })],
      ['goldbunny', 'Gold chocolate bunny', -3, () => G(126, 190, 0, 1, E(0, 20, 26, 34, GOLD) + C(0, -16, 18, GOLD) + E(-9, -44, 6, 18, GOLD) + E(9, -44, 6, 18, GOLD) + R(-24, 10, 48, 10, RED) + C(-6, -18, 2, '#B07D00') + C(6, -18, 2, '#B07D00') + E(-6, 8, 5, 12, '#FFE08A', { opacity: 0.7 }))],
      ['painted', 'Painted eggs', -2, () => egg(160, 228, 18, 24, '#4DA3FF', -12, S('M-17 -4 L-8 -10 L0 -4 L8 -10 L17 -4', WHITE, 3)) + egg(250, 226, 18, 24, '#FF6FA8', 10, S('M-17 2 L17 2', GOLD, 4) + C(0, -10, 3, WHITE) + C(-7, 12, 3, WHITE) + C(7, 12, 3, WHITE)) +
        egg(282, 234, 16, 22, '#B48CFF', 18, S('M-15 -2 Q0 6 15 -2', WHITE, 3))],
      ['chick', 'Fluffy chick', -1, () => G(214, 236, 0, 1, C(0, -6, 20, '#FFD84D') + C(0, -30, 14, '#FFD84D') + C(-5, -32, 2.2, INK) + C(5, -32, 2.2, INK) + P('M-4 -27 L4 -27 L0 -21 Z', '#FF9F1C') + P('M-6 -44 Q0 -54 4 -44 Q8 -52 10 -42 Z', '#FFD84D'))],
      ['minieggs', 'Mini eggs', -1, () => [[110, 240, '#FFB3C7'], [132, 246, '#BFE0F5'], [176, 244, '#FFF1A8'], [240, 246, '#C9F2E2'], [300, 240, '#E2D4FF'], [270, 248, '#FFB3C7']].map(p => egg(p[0], p[1], 8, 10, p[2], 20)).join('')],
      ['bow', 'Ribbon bow', 1, () => P('M200 148 Q170 122 164 140 Q160 160 200 152 Q240 160 236 140 Q230 122 200 148 Z', '#FF6FA8') + C(200, 150, 8, '#E04E8A') + S('M196 156 L186 182 M204 156 L214 182', '#FF6FA8', 5)],
      ['bunny', 'Fluffy bunny', 2, () => G(46, 336, 0, 1, E(0, 10, 30, 28, '#F4EEE6') + C(0, -24, 20, '#F4EEE6') + E(-9, -58, 7, 22, '#F4EEE6') + E(9, -58, 7, 22, '#F4EEE6') + E(-9, -58, 3.5, 15, '#FFB3C7') + E(9, -58, 3.5, 15, '#FFB3C7') +
        C(-7, -26, 2.6, INK) + C(7, -26, 2.6, INK) + E(0, -18, 3, 2.4, '#FF8FA8') + C(28, 22, 9, WHITE))],
      ['daffodils', 'Daffodils', 2, () => [[340, 290], [368, 310], [384, 280]].map(p => S('M' + p[0] + ' ' + (p[1] + 10) + ' L' + p[0] + ' 350', '#2F9B47', 4) + G(p[0], p[1], 0, 1, [0, 72, 144, 216, 288].map(a => E(0, -10, 6, 10, '#FFE34D', { transform: 'rotate(' + a + ')' })).join('') + C(0, 0, 7, '#FF9F1C'))).join('')],
      ['carrot', 'Carrot', 3, () => G(196, 388, -8, 1, P('M-40 -6 Q-44 0 -40 6 L36 2 Q40 0 36 -2 Z', '#FF8C1A') + S('M-28 -4 L-26 2 M-10 -4 L-8 2 M8 -3 L10 2', '#E87400', 2) + S('M-42 0 L-56 -10 M-42 0 L-58 2 M-42 0 L-54 10', '#2F9B47', 4))]
    ] }));

  // ---------- Summer
  const crenels = (x, y, w, col) => { let s = ''; for(let i = 0; i < w; i += 16) s += R(x + i, y - 10, 10, 12, col); return s; };
  MORE.push(scene({ id: 'sandcastle', name: 'sandcastle', emoji: '🏖️', season: 'summer', bg: '#BFE6FF',
    back: () => R(0, 200, 400, 70, '#4DB6E8') + S('M0 214 Q25 206 50 214 T100 214 T150 214 T200 214 T250 214 T300 214 T350 214 T400 214', WHITE, 4, { opacity: 0.7 }) + P('M0 262 Q200 240 400 262 L400 400 L0 400 Z', '#F4D58D'),
    base: () => R(168, 196, 64, 110, '#E9C46A') + crenels(168, 196, 64, '#E9C46A') + P('M190 306 L190 276 Q190 262 200 262 Q210 262 210 276 L210 306 Z', '#A0703F') +
      P('M120 306 Q200 288 280 306 L292 334 L108 334 Z', '#E9C46A') + S('M176 230 L224 230', '#D4AE52', 3),
    items: [
      ['sun', 'Sun in shades', -9, () => [0, 45, 90, 135, 180, 225, 270, 315].map(a => S('M0 -44 L0 -58', GOLD, 6, { transform: 'translate(330 72) rotate(' + a + ')' })).join('') + C(330, 72, 34, GOLD) +
        R(306, 62, 20, 12, INK, { rx: 5 }) + R(334, 62, 20, 12, INK, { rx: 5 }) + S('M326 66 L334 66', INK, 3) + S('M318 88 Q330 96 342 88', '#B07D00', 3)],
      ['seagull', 'Seagull', -8, () => S('M70 90 Q84 76 98 90 Q112 76 126 90', WHITE, 5) + S('M150 60 Q160 50 170 60 Q180 50 190 60', WHITE, 4)],
      ['moat', 'Moat', -3, () => E(200, 330, 150, 26, '#4DB6E8') + E(200, 326, 128, 14, '#F4D58D')],
      ['towers', 'Extra towers', -1, () => [112, 244].map(x => R(x, 236, 44, 76, '#E3BC5E') + crenels(x, 236, 44, '#E3BC5E') + R(x + 16, 256, 12, 16, '#A0703F', { rx: 6 })).join('')],
      ['flag', 'Flag', 1, () => S('M200 186 L200 140', '#7A5230', 4) + P('M202 140 L234 150 L202 162 Z', RED)],
      ['shells', 'Seashells', 1, () => [[184, 220], [214, 246], [140, 318], [260, 318]].map((p, i) => G(p[0], p[1], i * 20 - 20, 1, P('M-9 4 Q0 -14 9 4 Z', i % 2 ? '#FFB3C7' : WHITE) + S('M0 4 L0 -8 M-4 4 L-5 -4 M4 4 L5 -4', '#E2A6B6', 1.5))).join('')],
      ['bucket', 'Bucket and spade', 2, () => S('M96 360 L112 300', '#7A5230', 4) + P('M104 294 L120 298 L116 316 L100 312 Z', '#9AA5B8') + P('M46 330 L86 330 L80 376 L52 376 Z', '#4DA3FF') + S('M48 332 Q66 300 84 332', '#4DA3FF', 3) + R(44, 326, 44, 8, '#3B8BE0', { rx: 4 })],
      ['starfish', 'Starfish', 2, () => star(160, 372, 18, '#FF8A3D', { stroke: '#E86E1C', stroke_width: 3, stroke_linejoin: 'round' })],
      ['crab', 'Crab', 2, () => G(330, 364, 0, 1, S('M-18 4 L-30 14 M-16 8 L-26 20 M18 4 L30 14 M16 8 L26 20', '#D9412B', 4) + E(0, 0, 22, 14, '#E8553D') + S('M-14 -8 L-24 -24 M14 -8 L24 -24', '#D9412B', 4) +
        C(-26, -28, 7, '#E8553D') + C(26, -28, 7, '#E8553D') + S('M-6 -12 L-6 -20 M6 -12 L6 -20', '#D9412B', 3) + C(-6, -22, 3.5, WHITE) + C(6, -22, 3.5, WHITE) + C(-6, -22, 1.6, INK) + C(6, -22, 1.6, INK))],
      ['ball', 'Beach ball', 3, () => C(352, 286, 24, WHITE) + P('M352 262 A24 24 0 0 1 376 286 L352 286 Z', RED) + P('M352 310 A24 24 0 0 1 328 286 L352 286 Z', '#4DA3FF') + P('M328 286 A24 24 0 0 1 352 262 L352 286 Z', GOLD) + C(352, 286, 5, WHITE)]
    ] }));

  // ---------- everyday scenes
  MORE.push(scene({ id: 'castle', name: 'castle', emoji: '🏰', bg: '#CFE8FF',
    back: () => P('M0 300 Q100 270 200 296 Q300 270 400 300 L400 400 L0 400 Z', '#7CC46A') + P('M0 330 Q200 310 400 330 L400 400 L0 400 Z', '#6AB35A'),
    base: () => R(136, 166, 128, 172, '#B8BFCC') + crenels(136, 166, 128, '#B8BFCC') + S('M146 200 L170 200 M196 228 L226 228 M150 262 L176 262 M224 290 L254 290 M160 316 L186 316', '#A0A8B8', 4) +
      P('M180 338 L180 290 Q180 270 200 270 Q220 270 220 338 Z', '#5A4632'),
    items: [
      ['rainbow', 'Rainbow', -9, () => ['#E63946', '#FF9F1C', '#FFD23F', '#7ED957', '#4DA3FF', '#B48CFF'].map((c, i) => S('M' + (40 + i * 10) + ' 300 A' + (160 - i * 10) + ' ' + (160 - i * 10) + ' 0 0 1 ' + (360 - i * 10) + ' 300', c, 10, { opacity: 0.85 })).join('')],
      ['dragon', 'Friendly dragon', -8, () => G(330, 84, 0, 1, P('M-10 -4 L-30 -30 L-6 -16 Z', '#2F9B47') + P('M4 -4 L16 -34 L20 -10 Z', '#2F9B47') + E(0, 0, 26, 14, '#5BC46A') + S('M-24 4 Q-44 10 -50 -4', '#5BC46A', 7) +
        C(26, -8, 11, '#5BC46A') + C(30, -11, 2.4, INK) + C(36, -4, 1.6, INK) + S('M18 -18 L14 -26 M24 -18 L24 -27', GOLD, 3) + S('M-10 12 L-12 20 M8 12 L10 20', '#2F9B47', 4))],
      ['towers', 'Tall towers', -2, () => [78, 266].map(x => R(x, 140, 56, 198, '#A9B1C0') + P('M' + (x - 8) + ' 142 L' + (x + 28) + ' 76 L' + (x + 64) + ' 142 Z', '#4D6BCB') + R(x + 20, 190, 16, 26, '#5A4632', { rx: 8 }) + R(x + 20, 250, 16, 26, '#5A4632', { rx: 8 })).join('')],
      ['unicorn', 'Unicorn', 1, () => G(44, 330, 0, 1, S('M-18 10 L-20 34 M-6 12 L-6 34 M12 12 L12 34 M22 10 L24 34', WHITE, 6) + E(0, 0, 30, 18, WHITE) + P('M18 -6 L30 -36 L42 -30 L32 -2 Z', WHITE) + E(42, -34, 14, 9, WHITE) +
        P('M44 -42 L56 -66 L50 -40 Z', GOLD) + S('M24 -38 Q16 -28 22 -14 M30 -40 Q22 -30 26 -18', '#FF6FA8', 4) + S('M-30 -4 Q-44 4 -40 18', '#B48CFF', 6) + C(46, -36, 1.8, INK))],
      ['banners', 'Banners', 1, () => [152, 228].map(x => P('M' + x + ' 186 L' + (x + 22) + ' 186 L' + (x + 22) + ' 236 L' + (x + 11) + ' 226 L' + x + ' 236 Z', RED) + star(x + 11, 204, 6, GOLD)).join('')],
      ['window', 'Stained-glass window', 1, () => C(200, 226, 20, '#4DA3FF', { stroke: '#5A4632', stroke_width: 4 }) + P('M200 226 L200 206 A20 20 0 0 1 220 226 Z', RED) + P('M200 226 L180 226 A20 20 0 0 1 200 206 Z', GOLD) + P('M200 226 L200 246 A20 20 0 0 1 180 226 Z', '#7ED957') + S('M200 206 L200 246 M180 226 L220 226', '#5A4632', 3)],
      ['moat', 'Moat', 2, () => P('M20 352 Q200 330 380 352 L380 372 Q200 352 20 372 Z', '#4DA3FF') + S('M60 358 Q80 352 100 358 M280 356 Q300 350 320 356', WHITE, 3, { opacity: 0.7 })],
      ['drawbridge', 'Drawbridge', 3, () => P('M180 338 L220 338 L226 372 L174 372 Z', '#A0703F') + S('M182 346 L218 346 M180 356 L220 356 M178 366 L222 366', '#7A5230', 3) + S('M182 290 L176 340 M218 290 L224 340', '#5A6070', 2.5, { stroke_dasharray: '4 3' })],
      ['flags', 'Flags', 4, o => (o.h('towers') ? [106, 294].map(x => S('M' + x + ' 78 L' + x + ' 44', '#5A4632', 3) + P('M' + (x + 2) + ' 44 L' + (x + 26) + ' 52 L' + (x + 2) + ' 60 Z', GOLD)).join('') : '') + S('M200 156 L200 116', '#5A4632', 3) + P('M202 116 L232 126 L202 136 Z', RED)],
      ['knight', 'Knight', 5, () => G(250, 330, 0, 1, R(-11, -20, 22, 30, '#9AA5B8', { rx: 4 }) + S('M-6 10 L-6 30 M6 10 L6 30', '#7C8798', 6) + C(0, -30, 12, '#C7CFDC') + R(-9, -32, 18, 4, INK) + P('M0 -42 Q10 -56 18 -50 Q8 -48 4 -40 Z', RED) +
        S('M14 -14 L14 -46', '#C7CFDC', 3) + P('M-26 -18 L-10 -18 L-10 2 Q-18 10 -26 2 Z', '#4D6BCB') + star(-18, -10, 5, GOLD))]
    ] }));

  MORE.push(scene({ id: 'underwater', name: 'underwater home', an: true, short: 'underwater home', emoji: '🐠', bg: '#2E86C1',
    back: () => P('M60 0 L110 0 L40 300 L10 300 Z M180 0 L220 0 L190 260 L160 260 Z M300 0 L340 0 L360 240 L330 240 Z', WHITE, { opacity: 0.08 }) + P('M0 336 Q200 316 400 336 L400 400 L0 400 Z', '#E9D29A') +
      [[40, 370], [130, 385], [270, 380], [360, 372]].map(p => E(p[0], p[1], 8, 3, '#D9BE80')).join(''),
    base: () => P('M118 342 L118 256 Q118 166 200 166 Q282 166 282 256 L282 342 Z', '#F4B183') + S('M128 300 L272 300 M124 260 L276 260 M136 220 L264 220', '#E89A68', 3) +
      P('M182 342 L182 300 Q182 282 200 282 Q218 282 218 300 L218 342 Z', '#7A4A2E') + C(200, 226, 24, '#BFE8FF', { stroke: GOLD, stroke_width: 7 }) + C(192, 218, 6, WHITE, { opacity: 0.7 }),
    items: [
      ['submarine', 'Submarine', -9, () => G(320, 76, 0, 1, E(0, 0, 44, 22, '#FF9F1C') + R(-12, -36, 22, 18, '#FF9F1C', { rx: 4 }) + S('M2 -36 L2 -48 L10 -48', '#E07E00', 3) + C(-18, 0, 7, '#BFE8FF', { stroke: '#E07E00', stroke_width: 3 }) + C(4, 0, 7, '#BFE8FF', { stroke: '#E07E00', stroke_width: 3 }) + P('M-44 0 L-56 -10 L-56 10 Z', '#E07E00'))],
      ['jellyfish', 'Jellyfish lights', -8, () => [[70, 110, 1], [130, 60, 0.8]].map(j => G(j[0], j[1], 0, j[2], C(0, 0, 26, '#FF9CE0', { opacity: 0.25 }) + P('M-16 2 Q-16 -18 0 -18 Q16 -18 16 2 Z', '#FF9CE0') + S('M-10 2 Q-14 14 -8 26 M0 2 Q4 16 -2 30 M10 2 Q14 14 8 26', '#FF9CE0', 2.5))).join('')],
      ['fish', 'Fish friends', -7, () => [[60, 200, '#FFD23F', 1], [96, 186, '#FF6FA8', 0.8], [80, 226, '#7ED957', 0.7], [340, 150, '#FFD23F', 0.9], [370, 172, '#FF9F1C', 0.7]].map(p => G(p[0], p[1], 0, p[3], E(0, 0, 16, 10, p[2]) + P('M-14 0 L-26 -9 L-26 9 Z', p[2]) + C(7, -2, 2.4, INK))).join('')],
      ['turtle', 'Sea turtle', -6, () => G(338, 250, -10, 1, E(0, 0, 30, 20, '#5BA35B') + S('M-14 -12 L-6 0 L-14 12 M14 -12 L6 0 L14 12 M-6 0 L6 0', '#3F7F3F', 3) + C(36, -4, 10, '#8BC98B') + C(40, -6, 1.8, INK) +
        E(-16, -20, 12, 6, '#8BC98B', { transform: 'rotate(-30 -16 -20)' }) + E(16, -20, 12, 6, '#8BC98B', { transform: 'rotate(30 16 -20)' }) + E(-18, 18, 9, 5, '#8BC98B') + E(18, 18, 9, 5, '#8BC98B'))],
      ['seaweed', 'Seaweed garden', -4, () => [[96, 340, 1], [108, 344, 0.8], [300, 342, 1], [316, 346, 0.85]].map(p => S('M' + p[0] + ' ' + p[1] + ' q-14 -' + 30 * p[2] + ' 0 -' + 60 * p[2] + ' t0 -' + 60 * p[2] + ' t0 -' + 50 * p[2], '#2F9B47', 9)).join('')],
      ['bubbles', 'Bubble chimney', -1, () => R(240, 160, 18, 40, '#9AA5B8', { rx: 4 }) + R(236, 156, 26, 8, '#C7CFDC', { rx: 4 }) + [[250, 140, 7], [244, 118, 5], [254, 98, 8], [246, 74, 6], [256, 52, 9]].map(b => C(b[0], b[1], b[2], 'none', { stroke: WHITE, stroke_width: 2.5, opacity: 0.8 })).join('')],
      ['octopus', 'Pet octopus', 1, () => G(170, 160, 0, 1, S('M-16 8 Q-24 22 -14 28 M-6 10 Q-8 26 0 30 M6 10 Q8 26 0 30 M16 8 Q24 22 14 28', '#B48CFF', 6) + E(0, -6, 20, 18, '#B48CFF') + C(-7, -8, 4, WHITE) + C(7, -8, 4, WHITE) + C(-6, -7, 2, INK) + C(8, -7, 2, INK) + S('M-4 2 Q0 5 4 2', INK, 2))],
      ['mailbox', 'Shell mailbox', 1, () => S('M92 342 L92 296', '#A0703F', 5) + G(92, 288, 0, 1, P('M-18 8 Q0 -22 18 8 Z', '#FFB3C7') + S('M0 8 L0 -10 M-7 8 L-10 -4 M7 8 L10 -4', '#E2A6B6', 2))],
      ['coral', 'Coral', 2, () => S('M40 350 L40 310 M40 330 L26 312 M40 322 L54 300 M54 300 L60 290', '#FF6F61', 8) + S('M360 352 L360 306 M360 334 L376 314 M360 322 L346 300 M376 314 L384 302', '#FF9F1C', 8)],
      ['treasure', 'Treasure chest', 3, () => R(254, 344, 54, 34, '#A0703F', { rx: 4 }) + P('M254 346 Q281 318 308 346 Z', '#B5793F') + R(254, 342, 54, 6, GOLD) + R(276, 346, 10, 12, GOLD) + C(270, 340, 5, GOLD) + C(282, 334, 4, '#FFE34D') + C(294, 340, 5, GOLD)]
    ] }));

  MORE.push(scene({ id: 'movienight', name: 'movie night', short: 'movie night', emoji: '🍿', bg: '#2B2D52',
    back: () => R(0, 306, 400, 94, '#3A3466') + R(0, 300, 400, 8, '#4A437E'),
    base: () => R(88, 50, 224, 136, '#11142A', { rx: 8 }) + R(96, 58, 208, 120, '#1E2440', { rx: 4 }) + R(190, 186, 20, 16, '#11142A') +
      R(70, 220, 260, 74, '#4D6BCB', { rx: 22 }) + R(54, 270, 292, 52, '#4462C0', { rx: 16 }) + R(36, 244, 50, 92, '#3D58B0', { rx: 18 }) + R(314, 244, 50, 92, '#3D58B0', { rx: 18 }) +
      R(60, 334, 10, 12, '#2B2340') + R(330, 334, 10, 12, '#2B2340'),
    items: [
      ['lights', 'Fairy lights', -1, () => S('M0 24 Q100 50 200 24 T400 24', '#55507F', 2) + [20, 50, 80, 110, 140, 170, 230, 260, 290, 320, 350, 380].map((x, i) => C(x, 30 + Math.round(Math.sin(x / 32) * 8) + 6, 5, BRIGHT[i % BRIGHT.length])).join('')],
      ['film', 'Film on the screen', 1, () => R(96, 58, 208, 120, '#2C3E8C', { rx: 4 }) + C(250, 104, 24, '#FF9F1C') + S('M222 104 Q250 92 278 104', '#FFD23F', 4) + [[120, 76], [160, 90], [200, 70], [140, 140], [290, 150]].map(p => C(p[0], p[1], 2, WHITE)).join('') +
        G(150, 130, -30, 1, R(-7, -22, 14, 36, WHITE, { rx: 7 }) + P('M-7 10 L-14 20 L-7 16 Z M7 10 L14 20 L7 16 Z', RED) + C(0, -8, 4, '#4DA3FF') + P('M-5 14 L0 26 L5 14 Z', '#FFD23F'))],
      ['cushions', 'Cushions', 2, () => G(102, 250, -8, 1, R(-22, -22, 44, 44, '#FF6FA8', { rx: 12 })) + G(306, 246, 8, 1, R(-20, -20, 40, 40, GOLD, { rx: 12 }) + star(0, 0, 9, WHITE))],
      ['dog', 'Dog on the sofa', 3, () => G(170, 262, 0, 1, E(0, 6, 26, 16, '#C98A4E') + C(-22, -8, 14, '#C98A4E') + E(-32, -10, 6, 11, '#8C5A2E') + E(-12, -14, 6, 11, '#8C5A2E', { transform: 'rotate(20 -12 -14)' }) +
        C(-26, -10, 2, INK) + C(-18, -10, 2, INK) + C(-22, -3, 3, INK) + S('M24 2 Q38 -8 34 -18', '#C98A4E', 6))],
      ['blanket', 'Cosy blanket', 4, () => P('M212 262 L290 258 L296 326 L206 328 Z', '#7ED957') + S('M230 260 L226 326 M254 259 L252 327 M276 258 L278 326 M209 284 L293 282 M208 306 L295 304', WHITE, 4, { opacity: 0.6 })],
      ['popcorn', 'Popcorn', 5, () => [[66, 326], [76, 318], [88, 322], [98, 316], [106, 326], [80, 330], [94, 330]].map(p => C(p[0], p[1], 9, '#FFF6D8')).join('') + P('M60 332 L112 332 L104 390 L68 390 Z', WHITE) + S('M70 334 L74 388 M86 334 L86 388 M102 334 L98 388', RED, 5)],
      ['drink', 'Fizzy drink', 5, () => S('M140 344 L150 318', WHITE, 4) + P('M124 346 L152 346 L148 392 L128 392 Z', '#4DA3FF') + R(122, 342, 32, 7, '#3B8BE0', { rx: 3 }) + C(132, 364, 2, WHITE, { opacity: 0.7 }) + C(142, 376, 2.5, WHITE, { opacity: 0.7 })],
      ['nachos', 'Nachos', 5, () => E(214, 380, 42, 12, WHITE) + [[196, 368, -20], [212, 362, 10], [228, 370, 30], [204, 376, 0], [222, 378, -10]].map(p => G(p[0], p[1], p[2], 1, P('M-11 6 L0 -12 L11 6 Z', '#F2C14E'))).join('') + C(214, 372, 7, '#FFD23F', { opacity: 0.8 })],
      ['sweets', 'Pick and mix', 5, () => P('M262 368 Q290 398 318 368 Z', '#B48CFF') + [[270, 364, RED], [282, 358, '#7ED957'], [294, 362, GOLD], [306, 364, '#FF6FA8'], [288, 366, '#4DA3FF']].map(p => C(p[0], p[1], 6, p[2])).join('')],
      ['slippers', 'Fluffy slippers', 5, () => [342, 372].map(x => E(x, 384, 13, 8, '#FFB3C7') + E(x, 378, 10, 6, WHITE)).join('')]
    ] }));

  MORE.push(scene({ id: 'playground', name: 'playground', emoji: '🎠', bg: '#CFEFFF',
    back: () => P('M0 250 Q200 236 400 250 L400 400 L0 400 Z', '#8FD16A') + S('M0 244 L400 244 M0 228 L400 228', '#C98A4E', 4) + [10, 40, 70, 100, 130, 160, 190, 220, 250, 280, 310, 340, 370, 398].map(x => S('M' + x + ' 220 L' + x + ' 250', '#C98A4E', 5)).join(''),
    base: () => P('M0 300 Q200 286 400 300', 'none'),
    items: [
      ['balloon', 'Hot air balloon', -9, () => G(320, 64, 0, 1, P('M-30 0 Q-30 -40 0 -40 Q30 -40 30 0 Q30 18 8 32 L-8 32 Q-30 18 -30 0 Z', RED) + P('M-10 -39 Q-14 0 -8 32 L8 32 Q14 0 10 -39 Z', GOLD) + S('M-8 32 L-6 44 M8 32 L6 44', '#7A5230', 2) + R(-8, 44, 16, 12, '#A0703F', { rx: 2 }))],
      ['kite', 'Kite', -8, () => S('M80 96 Q100 150 70 190 Q50 230 90 260', WHITE, 1.5) + P('M80 36 L104 66 L80 96 L56 66 Z', '#FF6FA8') + S('M80 36 L80 96 M56 66 L104 66', WHITE, 2) + [[76, 116], [86, 140], [74, 164]].map(p => P('M' + p[0] + ' ' + p[1] + ' l8 -5 l0 10 Z', GOLD)).join('')],
      ['zipwire', 'Zip wire', -2, () => S('M24 110 L24 250 M376 160 L376 250', '#7A5230', 7) + S('M24 116 L376 166', '#5A6070', 2.5) + S('M210 140 L210 168', '#5A6070', 2.5) + R(198, 168, 24, 8, RED, { rx: 4 }) + C(210, 140, 4, '#9AA5B8')],
      ['climbing', 'Climbing frame', 1, () => S('M30 280 L30 170 L120 170 L120 280 M30 200 L120 200 M30 230 L120 230 M30 260 L120 260 M60 170 L60 280 M90 170 L90 280', '#2F9B47', 6)],
      ['slide', 'Slide', 1, () => S('M140 284 L150 170 M164 284 L174 170 M142 262 L166 262 M144 240 L168 240 M146 218 L170 218 M148 196 L172 196', '#9AA5B8', 5) + R(148, 164, 48, 9, '#9AA5B8', { rx: 4 }) +
        S('M192 170 Q210 176 222 220 Q234 266 262 282', RED, 14) + S('M192 168 Q210 172 222 216 Q234 260 262 276', '#FF6B76', 4)],
      ['swings', 'Swings', 1, () => S('M274 284 L298 160 L370 160 L394 284 M298 160 L282 284 M370 160 L386 284', '#4D6BCB', 6) + S('M314 162 L314 236 M332 162 L332 236 M346 162 L346 228 M364 162 L364 228', '#5A6070', 2) +
        R(308, 234, 30, 7, RED, { rx: 3 }) + R(340, 226, 30, 7, GOLD, { rx: 3 })],
      ['seesaw', 'Seesaw', 2, () => P('M52 372 L64 344 L76 372 Z', '#A0703F') + G(64, 344, -12, 1, R(-56, -5, 112, 10, GOLD, { rx: 5 }) + S('M-46 -5 L-46 -18 M46 -5 L46 -18', '#5A6070', 4) + S('M-52 -18 L-40 -18 M40 -18 L52 -18', '#5A6070', 4))],
      ['roundabout', 'Roundabout', 2, () => S('M160 322 L160 300 M200 318 L200 296 M180 324 L180 302 M140 318 L140 300', '#4D6BCB', 4) + S('M140 300 Q170 290 200 296', '#4D6BCB', 4) + E(170, 330, 48, 13, RED) + E(170, 326, 48, 13, '#FF6B76') + C(170, 326, 6, '#4D6BCB')],
      ['horse', 'Spring horse', 3, () => S('M240 378 q-8 -6 0 -10 q8 -6 0 -10 q-8 -6 0 -10', '#5A6070', 4) + R(222, 376, 36, 8, '#9AA5B8', { rx: 4 }) + G(240, 330, 0, 1, E(0, 0, 20, 12, '#B48CFF') + P('M12 -6 L22 -30 L32 -26 L22 0 Z', '#B48CFF') + E(28, -30, 10, 7, '#B48CFF') + C(30, -32, 1.8, INK) + S('M18 -26 Q12 -20 14 -10', GOLD, 4) + S('M-20 -2 Q-30 4 -28 12', GOLD, 4))],
      ['sandpit', 'Sandpit', 2, () => R(276, 330, 112, 50, '#E9D29A', { stroke: '#A0703F', stroke_width: 7, rx: 4 }) + P('M300 352 Q320 336 340 352 Z', '#D9BE80') + P('M352 344 L372 344 L368 364 L356 364 Z', '#4DA3FF') + S('M372 340 L384 326', '#7A5230', 3)]
    ] }));

  MORE.push(scene({ id: 'treehouse', name: 'treehouse', emoji: '🌳', bg: '#CFEFFF',
    back: () => P('M0 340 Q200 324 400 340 L400 400 L0 400 Z', '#8FD16A'),
    base: () => [[120, 120, 70], [200, 80, 80], [290, 120, 70], [160, 170, 60], [250, 170, 60]].map(c => C(c[0], c[1], c[2], '#3FA34D')).join('') + C(170, 70, 30, '#57B861') + C(280, 100, 26, '#57B861') +
      P('M174 392 L186 200 L214 200 L228 392 Z', '#8C5A2E') + S('M214 254 L372 232', '#8C5A2E', 12) + S('M186 290 L210 292', '#6E4422', 3) +
      R(104, 192, 192, 12, '#7A4A22', { rx: 4 }) + R(130, 122, 140, 72, '#C98A4E') + S('M130 140 L270 140 M130 158 L270 158 M130 176 L270 176', '#B5793F', 2) + P('M118 126 L200 74 L282 126 Z', '#B0442E') +
      R(220, 146, 32, 48, '#7A4A22', { rx: 4 }) + R(148, 142, 40, 30, '#BFE8FF', { stroke: '#7A4A22', stroke_width: 4 }),
    items: [
      ['flag', 'Pirate flag', -1, () => S('M200 76 L200 34', '#5A3D22', 3) + R(202, 34, 34, 22, INK) + C(219, 43, 5, WHITE) + S('M212 51 L226 51', WHITE, 2.5)],
      ['lights', 'Fairy lights', 1, () => S('M120 128 L200 78 L280 128', '#5A3D22', 1.5) + [[134, 120], [152, 109], [170, 98], [188, 86], [212, 86], [230, 98], [248, 109], [266, 120]].map((p, i) => C(p[0], p[1] + 4, 4.5, BRIGHT[i % BRIGHT.length])).join('')],
      ['flowers', 'Window flowers', 1, () => R(144, 172, 48, 10, '#B0442E', { rx: 3 }) + [[150, 168, RED], [162, 164, GOLD], [174, 168, '#FF6FA8'], [186, 164, '#B48CFF']].map(p => C(p[0], p[1], 5, p[2])).join('')],
      ['birdbox', 'Bird box', 1, () => R(190, 290, 22, 28, '#4DA3FF', { rx: 2 }) + P('M186 292 L201 278 L216 292 Z', '#B0442E') + C(201, 302, 4, INK)],
      ['telescope', 'Telescope', 2, () => G(124, 180, -30, 1, R(-4, -36, 14, 40, '#9AA5B8', { rx: 3 }) + R(-6, -40, 18, 8, GOLD, { rx: 2 })) + S('M124 192 L116 180 M124 192 L134 180', '#5A6070', 3)],
      ['bucket', 'Bucket on a rope', 2, () => S('M270 126 L296 120 L296 220', '#7A5230', 2.5) + P('M286 220 L306 220 L303 242 L289 242 Z', '#9AA5B8') + S('M286 222 Q296 210 306 222', '#5A6070', 2)],
      ['tyre', 'Tyre swing', 2, () => S('M336 238 L336 306', '#7A5230', 3) + E(336, 322, 22, 16, 'none', { stroke: '#2B2340', stroke_width: 9 })],
      ['squirrel', 'Squirrel', 3, () => G(366, 226, 0, 1, S('M8 -2 Q24 -20 10 -32 Q2 -36 4 -24', '#C26A2E', 9) + E(0, -6, 9, 8, '#C26A2E') + C(-8, -14, 6, '#C26A2E') + P('M-11 -19 L-10 -25 L-6 -19 Z', '#C26A2E') + C(-10, -15, 1.4, INK))],
      ['ladder', 'Rope ladder', 3, () => S('M246 204 L250 372 M272 204 L276 372', '#C9A27A', 3) + [226, 252, 278, 304, 330, 356].map(y => S('M' + (247 + (y - 204) / 42) + ' ' + y + ' L' + (273 + (y - 204) / 42) + ' ' + y, '#8C5A2E', 5)).join('')],
      ['slide', 'Slide', 4, () => S('M108 200 Q80 220 66 290 Q56 350 22 368', GOLD, 15) + S('M108 196 Q78 216 64 286 Q54 344 20 362', '#FFE08A', 4)]
    ] }));

  // ---------- builds in the player's colour
  MORE.push(scene({ id: 'robot', name: 'robot', emoji: '🤖', bg: '#E6ECF7',
    back: () => R(0, 360, 400, 40, '#D2DAE8'),
    base: o => R(150, 300, 34, 54, o.dark, { rx: 6 }) + R(216, 300, 34, 54, o.dark, { rx: 6 }) + R(138, 348, 56, 18, '#9AA5B8', { rx: 9 }) + R(206, 348, 56, 18, '#9AA5B8', { rx: 9 }) +
      R(96, 192, 30, 92, o.dark, { rx: 14 }) + R(274, 192, 30, 92, o.dark, { rx: 14 }) + C(111, 292, 13, '#9AA5B8') + C(289, 292, 13, '#9AA5B8') +
      R(130, 182, 140, 122, o.tint, { rx: 18 }) + R(188, 168, 24, 16, '#9AA5B8') + R(150, 88, 100, 82, o.tint, { rx: 16 }) + R(160, 98, 80, 62, o.light, { rx: 10 }) +
      C(180, 124, 12, WHITE) + C(220, 124, 12, WHITE) + C(182, 126, 6, INK) + C(222, 126, 6, INK) + R(184, 144, 32, 6, '#5A6070', { rx: 3 }),
    items: [
      ['jetpack', 'Jetpack', -2, () => R(132, 146, 28, 70, '#C7CFDC', { rx: 12 }) + R(240, 146, 28, 70, '#C7CFDC', { rx: 12 }) + R(132, 146, 28, 12, RED, { rx: 6 }) + R(240, 146, 28, 12, RED, { rx: 6 })],
      ['boots', 'Rocket boots', -1, () => [166, 234].map(x => P('M' + (x - 22) + ' 364 Q' + x + ' 410 ' + (x + 22) + ' 364 Z', '#FF9F1C') + P('M' + (x - 12) + ' 364 Q' + x + ' 392 ' + (x + 12) + ' 364 Z', '#FFD23F')).join('')],
      ['antenna', 'Antenna', 1, () => S('M168 90 L156 56', '#5A6070', 4) + C(155, 52, 8, RED)],
      ['propeller', 'Propeller hat', 1, () => P('M196 90 Q196 72 214 72 Q232 72 232 90 Z', GOLD) + S('M214 72 L214 62', '#5A6070', 3) + E(214, 60, 26, 5, '#4DA3FF') + C(214, 60, 4, RED)],
      ['eyes', 'Glowing eyes', 2, () => [180, 220].map(x => C(x, 124, 20, '#5CF2FF', { opacity: 0.3 }) + C(x, 124, 12, '#5CF2FF') + C(x, 124, 5, WHITE)).join('')],
      ['speaker', 'Speaker mouth', 2, () => R(178, 140, 44, 14, '#2B2340', { rx: 4 }) + S('M186 143 L186 151 M194 143 L194 151 M202 143 L202 151 M210 143 L210 151', '#9AA5B8', 2)],
      ['heart', 'Heart screen', 2, () => R(168, 196, 64, 44, '#2B2340', { rx: 6 }) + P('M200 232 L184 216 Q178 206 188 202 Q196 200 200 208 Q204 200 212 202 Q222 206 216 216 Z', '#FF6FA8')],
      ['buttons', 'Chest buttons', 2, () => R(160, 252, 80, 36, '#C7CFDC', { rx: 6 }) + C(176, 270, 7, RED) + C(196, 270, 7, GOLD) + C(216, 270, 7, '#7ED957') + R(228, 262, 6, 16, '#4DA3FF', { rx: 2 })],
      ['claws', 'Claw hands', 3, () => [111, 289].map(x => C(x, 290, 13, '#7C8798') + S('M' + (x - 8) + ' 298 L' + (x - 14) + ' 316 L' + (x - 4) + ' 322 M' + (x + 8) + ' 298 L' + (x + 14) + ' 316 L' + (x + 4) + ' 322', '#7C8798', 6)).join('')],
      ['dog', 'Robot dog', 4, () => G(336, 344, 0, 1, R(-26, -16, 50, 26, '#C7CFDC', { rx: 8 }) + R(14, -36, 26, 22, '#C7CFDC', { rx: 6 }) + C(30, -26, 3, '#5CF2FF') + S('M18 -36 L14 -46', '#5A6070', 3) + C(14, -48, 3, RED) +
        S('M-20 10 L-20 22 M-4 10 L-4 22 M10 10 L10 22 M-26 -10 L-36 -20', '#7C8798', 5))]
    ] }));

  MORE.push(scene({ id: 'superhero', name: 'superhero', emoji: '🦸', bg: '#DDEBFF',
    back: () => P('M0 360 L400 360 L400 400 L0 400 Z', '#B8C7E0'),
    base: o => R(170, 250, 26, 96, o.tint, { rx: 8 }) + R(204, 250, 26, 96, o.tint, { rx: 8 }) + E(181, 348, 18, 9, INK) + E(219, 348, 18, 9, INK) +
      S('M164 150 L130 198 L166 232 M236 150 L270 198 L234 232', o.tint, 22) + C(166, 232, 11, SKIN) + C(234, 232, 11, SKIN) +
      P('M156 150 Q156 138 172 138 L228 138 Q244 138 244 150 L234 254 L166 254 Z', o.tint) + R(190, 120, 20, 22, SKIN) +
      C(200, 94, 36, SKIN) + P('M164 92 Q166 56 200 56 Q236 56 236 92 Q226 72 200 74 Q178 74 164 92 Z', '#5A3D22') + C(187, 96, 4, INK) + C(213, 96, 4, INK) + S('M188 112 Q200 120 212 112', INK, 3.5),
    items: [
      ['city', 'City skyline', -9, () => [[0, 200, 60], [64, 150, 50], [118, 220, 40], [250, 170, 56], [310, 120, 46], [360, 210, 40]].map(b => R(b[0], b[1], b[2], 360 - b[1], '#9FB2D6') +
        [0, 1, 2].map(k => R(b[0] + 10 + (k % 2) * 18, b[1] + 16 + k * 30, 10, 12, '#FFF3C4', { opacity: 0.8 })).join('')).join('')],
      ['cape', 'Cape', -2, () => P('M158 144 Q120 250 104 336 Q200 312 296 336 Q280 250 242 144 Z', RED) + P('M158 144 Q140 210 130 260 Q150 230 168 160 Z', '#C42634')],
      ['mask', 'Mask', 2, o => P('M168 88 Q200 80 232 88 L234 104 Q200 98 166 104 Z', o.dark) + C(187, 96, 5, WHITE) + C(213, 96, 5, WHITE) + C(187, 96, 3, INK) + C(213, 96, 3, INK)],
      ['logo', 'Chest logo', 2, () => C(200, 184, 24, WHITE) + star(200, 186, 18, GOLD, { stroke: '#E0A21C', stroke_width: 2 })],
      ['belt', 'Utility belt', 2, () => R(164, 238, 72, 14, GOLD, { rx: 4 }) + R(190, 234, 20, 22, '#E0A21C', { rx: 4 }) + R(170, 240, 10, 10, '#B07D00', { rx: 2 }) + R(220, 240, 10, 10, '#B07D00', { rx: 2 })],
      ['gloves', 'Power gloves', 3, () => [166, 234].map(x => C(x, 232, 14, GOLD) + R(x - 13, 212, 26, 10, '#E0A21C', { rx: 4 })).join('')],
      ['boots', 'Hero boots', 3, () => [181, 219].map(x => R(x - 15, 304, 30, 44, GOLD, { rx: 6 }) + E(x, 348, 20, 10, '#E0A21C') + R(x - 15, 304, 30, 8, '#E0A21C', { rx: 3 })).join('')],
      ['shield', 'Shield', 4, o => G(116, 216, 0, 1, C(0, 0, 36, o.dark) + C(0, 0, 27, GOLD) + C(0, 0, 18, o.tint) + P('M4 -14 L-8 2 L0 2 L-4 14 L8 -2 L0 -2 Z', WHITE))],
      ['powers', 'Lightning powers', 5, () => [[296, 150, 10], [318, 226, -10], [276, 270, 20]].map(b => G(b[0], b[1], b[2], 1, P('M6 -26 L-10 2 L2 2 L-6 26 L12 -4 L0 -4 Z', '#FFD23F', { stroke: '#FF9F1C', stroke_width: 2, stroke_linejoin: 'round' }))).join('')],
      ['sidekick', 'Sidekick dog', 5, () => G(330, 336, 0, 1, P('M-14 -14 Q-30 6 -26 22 L10 20 Z', RED) + E(0, 6, 22, 14, '#C98A4E') + C(18, -10, 13, '#C98A4E') + E(10, -20, 5, 9, '#8C5A2E') + E(26, -20, 5, 9, '#8C5A2E') +
        R(10, -14, 18, 6, INK, { rx: 3 }) + C(20, -4, 2.4, INK) + S('M-14 14 L-14 24 M10 14 L10 24', '#C98A4E', 6))]
    ] }));

  MORE.push(scene({ id: 'rocket', name: 'rocket', emoji: '🚀', bg: '#141B3A',
    back: () => [[30, 40], [120, 20], [200, 30], [370, 140], [40, 180], [350, 300], [60, 330], [260, 20], [380, 30], [120, 300]].map((p, i) => C(p[0], p[1], i % 3 ? 1.8 : 2.8, WHITE, { opacity: 0.85 })).join(''),
    base: () => R(166, 118, 68, 196, '#E8ECF4', { rx: 14 }) + P('M166 132 Q170 96 200 86 Q230 96 234 132 Z', '#E8ECF4') + R(166, 300, 68, 14, '#C7CFDC', { rx: 4 }) + S('M178 140 L178 290', WHITE, 5, { opacity: 0.8 }),
    items: [
      ['planet', 'Ringed planet', -9, () => C(78, 92, 34, '#B48CFF') + S('M54 80 Q78 70 102 80', '#9A6FE8', 4) + E(78, 94, 58, 12, 'none', { stroke: '#FFC23D', stroke_width: 5, transform: 'rotate(-14 78 94)' })],
      ['moon', 'Moon', -8, () => C(330, 72, 32, '#E2E6EE') + C(318, 62, 7, '#C7CFDC') + C(340, 84, 9, '#C7CFDC') + C(344, 58, 4, '#C7CFDC')],
      ['satellite', 'Satellite', -7, () => G(318, 190, 25, 1, R(-10, -10, 20, 20, '#C7CFDC', { rx: 3 }) + R(-42, -7, 28, 14, '#4DA3FF') + R(14, -7, 28, 14, '#4DA3FF') + S('M0 -10 L0 -20', '#C7CFDC', 3) + C(0, -22, 4, RED))],
      ['alien', 'Alien friend', -6, () => G(84, 236, 0, 1, E(0, 0, 40, 12, '#9AA5B8') + P('M-20 -4 Q-20 -30 0 -30 Q20 -30 20 -4 Z', '#BFE8FF', { opacity: 0.7 }) + C(0, -14, 10, '#7ED957') + C(-4, -16, 2.6, INK) + C(4, -16, 2.6, INK) +
        S('M-4 -24 L-8 -32 M4 -24 L8 -32', '#7ED957', 2.5) + [-26, -9, 9, 26].map(x => C(x, 2, 3, GOLD)).join(''))],
      ['flames', 'Rocket flames', -3, () => P('M172 312 Q164 352 200 396 Q236 352 228 312 Z', '#FF9F1C') + P('M184 312 Q180 344 200 372 Q220 344 216 312 Z', '#FFD23F')],
      ['boosters', 'Side boosters', -1, () => [136, 238].map(x => R(x, 210, 26, 98, '#C7CFDC', { rx: 10 }) + P('M' + x + ' 220 Q' + (x + 13) + ' 180 ' + (x + 26) + ' 220 Z', RED)).join('')],
      ['stripes', 'Painted stripes', 1, o => R(166, 236, 68, 14, o.tint) + R(166, 258, 68, 8, o.dark)],
      ['fins', 'Fins', 2, () => P('M166 250 L130 300 L132 324 L166 304 Z', RED) + P('M234 250 L270 300 L268 324 L234 304 Z', RED)],
      ['window', 'Astronaut window', 3, () => C(200, 172, 24, '#BFE8FF', { stroke: '#9AA5B8', stroke_width: 6 }) + C(200, 176, 12, SKIN) + P('M186 172 Q200 152 214 172 Q200 164 186 172 Z', WHITE) + C(196, 176, 1.8, INK) + C(204, 176, 1.8, INK) + S('M196 181 Q200 184 204 181', INK, 1.5)],
      ['nose', 'Nose cone', 4, () => P('M164 134 Q168 90 200 62 Q232 90 236 134 Z', RED) + S('M180 120 Q186 96 200 80', '#FF6B76', 4)]
    ] }));

  MORE.push(scene({ id: 'bedroom', name: 'dream bedroom', emoji: '🛏️', bg: '#E9E1FF',
    back: () => R(0, 296, 400, 104, '#D9B48A') + S('M0 330 L400 330 M0 364 L400 364', '#C79F74', 2) + R(0, 290, 400, 8, '#CDBEF2'),
    base: o => R(70, 196, 18, 120, '#8C5A2E') + R(70, 196, 130, 66, '#A0703F', { rx: 14 }) + R(64, 254, 156, 46, WHITE, { rx: 10 }) + R(64, 262, 156, 40, o.tint, { rx: 10 }) + R(64, 262, 156, 12, o.light, { rx: 6 }) +
      R(80, 240, 50, 20, WHITE, { rx: 10 }) + R(70, 300, 8, 18, '#8C5A2E') + R(206, 300, 8, 18, '#8C5A2E'),
    items: [
      ['stars', 'Glow stars', -3, () => [[40, 60, 9], [248, 120, 7], [290, 54, 10], [370, 40, 7], [196, 40, 8], [30, 150, 6]].map(p => star(p[0], p[1], p[2], '#FFD23F')).join('')],
      ['posters', 'Posters', -2, () => R(96, 70, 56, 72, '#4DA3FF', { rx: 3 }) + C(124, 96, 14, GOLD) + P('M100 138 L118 112 L132 128 L140 118 L148 138 Z', '#2F9B47') + R(166, 84, 50, 64, '#FF6FA8', { rx: 3 }) + star(191, 116, 16, WHITE)],
      ['lights', 'Fairy lights', -1, () => S('M0 18 Q100 40 200 18 T400 18', '#9A8FC2', 2) + [20, 52, 84, 116, 148, 180, 220, 252, 284, 316, 348, 380].map((x, i) => C(x, 24 + Math.round(Math.sin(x / 32) * 6) + 6, 5, BRIGHT[i % BRIGHT.length])).join('')],
      ['shelf', 'Bookshelf', -1, () => R(300, 126, 86, 172, '#A0703F', { rx: 4 }) + R(306, 132, 74, 160, '#8C5A2E') + S('M306 184 L380 184 M306 238 L380 238', '#A0703F', 6) +
        [[310, RED], [320, '#4DA3FF'], [330, GOLD], [342, '#7ED957'], [352, '#B48CFF'], [364, RED]].map((b, i) => R(b[0], 146 + (i % 2) * 6, 9, 36 - (i % 2) * 6, b[1])).join('') + C(330, 222, 12, '#C98A4E') + C(322, 212, 5, '#C98A4E') + C(338, 212, 5, '#C98A4E') +
        [[312, '#FF9F1C'], [326, '#4DA3FF'], [340, '#FF6FA8'], [354, GOLD]].map(b => R(b[0], 258, 11, 34, b[1])).join('')],
      ['disco', 'Disco ball', 1, () => S('M250 0 L250 40', '#9AA5B8', 2) + C(250, 58, 18, '#C7CFDC') + S('M234 52 L266 52 M232 62 L268 62 M250 40 L250 76 M240 42 Q236 58 240 74 M260 42 Q264 58 260 74', WHITE, 2) + S('M222 82 L212 92 M278 82 L288 92 M250 82 L250 96', '#FFE34D', 3)],
      ['lamp', 'Lava lamp', 1, () => R(14, 252, 50, 48, '#8C5A2E', { rx: 3 }) + P('M32 252 L46 252 L52 210 L26 210 Z', '#FF6FA8', { opacity: 0.9 }) + C(39, 232, 6, '#FFD23F') + C(36, 218, 4, '#FFD23F') + R(26, 204, 26, 8, '#5A6070', { rx: 3 }) + R(30, 248, 18, 6, '#5A6070')],
      ['rug', 'Fluffy rug', 0, () => E(250, 362, 96, 24, '#7ED957') + E(250, 362, 76, 16, '#A9E68E')],
      ['slide', 'Slide out of bed', 2, () => S('M218 270 Q246 274 262 300 Q276 324 298 332', GOLD, 14) + S('M218 266 Q246 270 262 296 Q276 320 298 328', '#FFE08A', 4)],
      ['hamster', 'Pet hamster', 3, () => R(18, 326, 86, 58, 'none', { rx: 8, stroke: '#9AA5B8', stroke_width: 3 }) + S('M34 326 L34 384 M50 326 L50 384 M66 326 L66 384 M82 326 L82 384', '#9AA5B8', 2) + R(18, 376, 86, 8, '#4DA3FF', { rx: 3 }) +
        E(62, 364, 14, 10, '#E8B45C') + C(72, 358, 2, INK) + C(54, 354, 4, '#E8B45C')],
      ['beanbag', 'Beanbag', 3, () => P('M310 386 Q300 340 330 326 Q360 314 384 334 Q398 350 392 386 Z', '#FF9F1C') + S('M330 330 Q344 344 360 328', '#E07E00', 3)]
    ] }));

  MORE.push(scene({ id: 'racecar', name: 'race car', emoji: '🏎️', bg: '#DDEFFF',
    back: () => R(0, 300, 400, 100, '#6B7280') + R(0, 292, 400, 10, '#8FD16A') + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => R(i * 40, 300, 20, 8, i % 2 ? WHITE : RED)).join('') + S('M10 360 L390 360', WHITE, 4, { stroke_dasharray: '28 20' }),
    base: o => P('M60 290 L60 264 Q64 248 92 244 L150 238 Q172 208 204 206 L252 208 Q278 212 294 238 L332 246 Q348 252 348 272 L348 290 Z', o.tint) + P('M176 238 Q186 216 206 216 L246 218 Q262 222 272 238 Z', '#2B3550') +
      C(112, 294, 28, INK) + C(112, 294, 12, '#9AA5B8') + C(292, 294, 28, INK) + C(292, 294, 12, '#9AA5B8') + R(330, 254, 16, 10, '#FFE08A', { rx: 4 }),
    items: [
      ['flag', 'Chequered flag', -9, () => S('M40 160 L40 60', '#5A6070', 4) + [0, 1, 2, 3].map(r => [0, 1, 2, 3, 4].map(c => R(42 + c * 11, 60 + r * 10, 11, 10, (r + c) % 2 ? WHITE : INK)).join('')).join('')],
      ['trophy', 'Trophy', -8, () => R(318, 186, 64, 40, '#C7CFDC', { rx: 3 }) + P('M334 120 L366 120 Q366 156 350 160 Q334 156 334 120 Z', GOLD) + S('M334 128 Q320 130 324 144 Q328 150 336 148 M366 128 Q380 130 376 144 Q372 150 364 148', GOLD, 4) + R(346, 160, 8, 16, GOLD) + R(338, 174, 24, 10, '#E0A21C', { rx: 2 })],
      ['turbo', 'Turbo flames', -3, () => P('M62 262 Q30 254 6 268 Q30 282 62 278 Z', '#FF9F1C') + P('M62 264 Q42 262 28 269 Q42 276 62 276 Z', '#FFD23F')],
      ['driver', 'Driver', -2, () => C(222, 214, 17, WHITE) + R(208, 206, 26, 9, '#4DA3FF', { rx: 4 }) + S('M206 220 Q222 214 238 220', RED, 4)],
      ['glow', 'Underglow lights', -1, () => E(202, 302, 160, 12, '#5CF2FF', { opacity: 0.55 })],
      ['spoiler', 'Spoiler', 1, () => S('M84 244 L76 210 M104 242 L98 210', '#2B3550', 6) + R(52, 200, 70, 12, '#2B3550', { rx: 4 })],
      ['stripes', 'Racing stripes', 2, () => S('M70 272 L340 272', WHITE, 7) + S('M70 284 L340 284', WHITE, 3)],
      ['flames', 'Fire decals', 3, () => P('M246 262 Q262 250 276 258 Q284 246 300 250 Q296 258 314 256 Q306 266 324 268 Q300 276 280 270 Q264 278 246 262 Z', '#FF9F1C') + P('M262 262 Q274 256 284 262 Q294 256 304 260 Q292 268 278 266 Z', '#FFD23F')],
      ['number', 'Racing number', 3, () => C(166, 266, 18, WHITE) + '<text x="166" y="275" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="26" fill="' + INK + '">7</text>'],
      ['rims', 'Shiny rims', 4, () => [112, 292].map(x => C(x, 294, 15, GOLD) + S('M' + (x - 12) + ' 294 L' + (x + 12) + ' 294 M' + x + ' 282 L' + x + ' 306 M' + (x - 8) + ' 286 L' + (x + 8) + ' 302 M' + (x + 8) + ' 286 L' + (x - 8) + ' 302', '#E0A21C', 3) + C(x, 294, 4, WHITE)).join('')]
    ] }));

  MORE.push(scene({ id: 'cake', name: 'birthday cake', emoji: '🎂', bg: '#FFF0F6',
    back: () => R(0, 334, 400, 66, '#E8C9A8') + R(0, 330, 400, 6, '#D9B48A'),
    base: () => E(200, 340, 140, 16, WHITE, { stroke: '#E6DCE8', stroke_width: 3 }) + R(110, 250, 180, 88, '#FFB3C7', { rx: 12 }) + E(200, 252, 90, 14, '#FFD6E2') + S('M112 296 L288 296', '#FF9CB4', 4),
    items: [
      ['balloons', 'Balloons', -9, () => [[60, 90, RED], [96, 70, '#4DA3FF'], [330, 84, GOLD], [362, 108, '#7ED957']].map(b => S('M' + b[0] + ' ' + (b[1] + 34) + ' Q' + (b[0] + 6) + ' ' + (b[1] + 90) + ' ' + b[0] + ' ' + (b[1] + 150), '#9AA5B8', 1.5) + E(b[0], b[1], 24, 30, b[2]) + E(b[0] - 8, b[1] - 10, 5, 8, WHITE, { opacity: 0.5 })).join('')],
      ['layer', 'Extra layer', 1, () => R(142, 192, 116, 62, '#B48CFF', { rx: 10 }) + E(200, 192, 58, 10, '#D9C7FF') + S('M144 224 L256 224', '#9A6FE8', 4)],
      ['buttons', 'Chocolate buttons', 2, () => [130, 160, 190, 220, 250, 274].map((x, i) => C(x, 318 - (i % 2) * 6, 7, '#7B4A2E') + C(x - 2, 316 - (i % 2) * 6, 2.5, '#94603F')).join('')],
      ['drips', 'Icing drips', 2, o => { const y = o.h('layer') ? 192 : 252, w = o.h('layer') ? 58 : 90; let d = 'M' + (200 - w) + ' ' + y; for(let x = 200 - w; x < 200 + w; x += 20) d += ' L' + (x + 6) + ' ' + (y + 6) + ' Q' + (x + 10) + ' ' + (y + 24 + (x % 3) * 6) + ' ' + (x + 14) + ' ' + (y + 6); return P(d + ' L' + (200 + w) + ' ' + y + ' Z', WHITE) + E(200, y, w, o.h('layer') ? 10 : 14, WHITE); }],
      ['sprinkles', 'Sprinkles', 3, o => [[124, 276], [150, 288], [178, 272], [206, 290], [236, 276], [262, 286], [280, 270]].concat(o.h('layer') ? [[158, 210], [186, 236], [214, 212], [242, 234]] : []).map((p, i) => G(p[0], p[1], i * 41, 1, R(-4.5, -1.8, 9, 3.6, BRIGHT[i % BRIGHT.length], { rx: 1.8 }))).join('')],
      ['strawberries', 'Strawberries', 4, o => { const y = o.h('layer') ? 194 : 256, w = o.h('layer') ? 44 : 74; return [-w, -w / 2, w / 2, w].map(dx => G(200 + dx, y - 6, 0, 1, P('M-9 -4 Q0 -10 9 -4 Q8 10 0 14 Q-8 10 -9 -4 Z', RED) + P('M-6 -6 L0 -12 L6 -6 Z', '#2F9B47') + C(-3, 1, 1, '#FFE08A') + C(3, 5, 1, '#FFE08A'))).join(''); }],
      ['candles', 'Candles', 5, o => { const y = o.h('layer') ? 192 : 252; return [-36, -14, 14, 36].map((dx, i) => R(196 + dx, y - 44, 8, 40, BRIGHT[(i + 2) % BRIGHT.length], { rx: 3 }) + P('M' + (200 + dx) + ' ' + (y - 62) + ' Q' + (206 + dx) + ' ' + (y - 52) + ' ' + (200 + dx) + ' ' + (y - 46) + ' Q' + (194 + dx) + ' ' + (y - 52) + ' ' + (200 + dx) + ' ' + (y - 62) + ' Z', '#FF9F1C')).join(''); }],
      ['bunting', 'Bunting', 6, o => { const y = o.h('layer') ? 186 : 246, w = o.h('layer') ? 52 : 82; return S('M' + (200 - w) + ' ' + y + ' L' + (200 - w) + ' ' + (y - 90) + ' M' + (200 + w) + ' ' + y + ' L' + (200 + w) + ' ' + (y - 90), '#C9A27A', 3) +
        S('M' + (200 - w) + ' ' + (y - 84) + ' Q200 ' + (y - 60) + ' ' + (200 + w) + ' ' + (y - 84), '#9AA5B8', 1.5) + [-0.7, -0.35, 0, 0.35, 0.7].map((k, i) => G(200 + k * w, y - 72 + Math.abs(k) * -10, 0, 1, P('M-8 -4 L8 -4 L0 12 Z', BRIGHT[i % BRIGHT.length]))).join(''); }],
      ['horn', 'Unicorn horn', 7, o => { const y = o.h('layer') ? 188 : 248; return P('M190 ' + y + ' L200 ' + (y - 66) + ' L210 ' + y + ' Z', GOLD) + S('M192 ' + (y - 12) + ' L208 ' + (y - 20) + ' M195 ' + (y - 30) + ' L206 ' + (y - 36) + ' M197 ' + (y - 46) + ' L204 ' + (y - 50), '#E0A21C', 3) +
        P('M176 ' + (y - 2) + ' L172 ' + (y - 22) + ' L186 ' + (y - 8) + ' Z M224 ' + (y - 2) + ' L228 ' + (y - 22) + ' L214 ' + (y - 8) + ' Z', '#FFB3C7'); }],
      ['hat', 'Party hat', 8, () => G(346, 330, 10, 1, P('M-22 0 L0 -60 L22 0 Z', '#4DA3FF') + S('M-14 -18 L10 -26 M-8 -36 L6 -40', GOLD, 4) + C(0, -62, 7, '#FF6FA8') + E(0, 0, 24, 5, '#3B8BE0'))]
    ] }));

  MORE.push(scene({ id: 'pancakes', name: 'pancake stack', emoji: '🥞', bg: '#FFF4DE',
    back: () => R(0, 334, 400, 66, '#BFE0F5') + S('M0 334 L400 334', '#A9CFE8', 4),
    base: o => { const n = o.h('extra') ? 5 : 2; let s = E(200, 346, 150, 18, WHITE, { stroke: '#E2E6EE', stroke_width: 3 });
      for(let i = 0; i < n; i++){ const y = 318 - i * 22; s += R(98 + (i % 2) * 4, y, 204 - (i % 2) * 8, 24, '#D99A45', { rx: 12 }) + R(104 + (i % 2) * 4, y + 2, 192 - (i % 2) * 8, 8, '#F0C27A', { rx: 4 }); }
      return s; },
    items: [
      ['extra', 'Extra pancakes', 0, () => ''],
      ['syrup', 'Maple syrup', 1, o => { const top = o.h('extra') ? 230 : 296; return P('M112 ' + (top + 4) + ' Q200 ' + (top - 6) + ' 288 ' + (top + 4) + ' L288 ' + (top + 14) + ' Q284 ' + (top + 40) + ' 278 ' + (top + 14) + ' L240 ' + (top + 14) + ' Q236 ' + (top + 60) + ' 230 ' + (top + 14) + ' L170 ' + (top + 14) + ' Q164 ' + (top + 34) + ' 158 ' + (top + 14) + ' L118 ' + (top + 14) + ' Q114 ' + (top + 48) + ' 110 ' + (top + 12) + ' Z', '#B8621B', { opacity: 0.9 }); }],
      ['banana', 'Banana slices', 2, () => [[76, 346], [96, 356], [118, 362]].map(p => E(p[0], p[1], 11, 8, '#FFF1A8', { stroke: '#F2D46B', stroke_width: 2 }) + C(p[0], p[1], 2, '#C9A04A')).join('')],
      ['blueberries', 'Blueberries', 2, o => { const top = o.h('extra') ? 230 : 296; return [[150, top - 2], [252, top], [300, 352], [316, 344], [290, 360]].map(p => C(p[0], p[1], 7, '#4A5FC1') + C(p[0] - 2, p[1] - 2, 2, '#8FA0E8')).join(''); }],
      ['strawberries', 'Strawberries', 3, o => { const top = o.h('extra') ? 230 : 296; return [[128, top - 6], [272, top - 6], [334, 350]].map(p => G(p[0], p[1], 0, 1, P('M-10 -4 Q0 -10 10 -4 Q9 12 0 16 Q-9 12 -10 -4 Z', RED) + P('M-6 -6 L0 -12 L6 -6 Z', '#2F9B47') + C(-3, 2, 1.2, '#FFE08A') + C(3, 6, 1.2, '#FFE08A'))).join(''); }],
      ['butter', 'Butter', 4, o => { const top = o.h('extra') ? 230 : 296; return P('M156 ' + (top - 2) + ' L188 ' + (top - 6) + ' L192 ' + (top - 18) + ' L160 ' + (top - 14) + ' Z', '#FFE58A') + P('M156 ' + (top - 2) + ' L160 ' + (top - 14) + ' L160 ' + (top - 10) + ' L156 ' + (top + 2) + ' Z', '#F2CF5A'); }],
      ['cream', 'Whipped cream', 5, o => { const top = o.h('extra') ? 230 : 296; return P('M176 ' + top + ' Q172 ' + (top - 20) + ' 186 ' + (top - 24) + ' Q186 ' + (top - 40) + ' 200 ' + (top - 42) + ' Q214 ' + (top - 40) + ' 214 ' + (top - 24) + ' Q228 ' + (top - 20) + ' 224 ' + top + ' Z', WHITE, { stroke: '#EDE6DA', stroke_width: 2 }); }],
      ['scoop', 'Ice cream scoop', 6, o => { const top = o.h('extra') ? 230 : 296; return P('M226 ' + top + ' Q226 ' + (top - 34) + ' 252 ' + (top - 34) + ' Q278 ' + (top - 34) + ' 278 ' + top + ' Q266 ' + (top + 6) + ' 252 ' + (top - 2) + ' Q238 ' + (top + 6) + ' 226 ' + top + ' Z', '#FFF2CF'); }],
      ['chips', 'Chocolate chips', 7, o => { const top = o.h('extra') ? 230 : 296; return [[188, top - 12], [208, top - 20], [196, top - 30], [140, top - 4], [262, top - 4]].map(p => P('M' + (p[0] - 3) + ' ' + (p[1] + 3) + ' L' + p[0] + ' ' + (p[1] - 4) + ' L' + (p[0] + 3) + ' ' + (p[1] + 3) + ' Z', '#5A2E17')).join(''); }],
      ['cherry', 'Cherry on top', 8, o => { const top = (o.h('extra') ? 230 : 296) - (o.h('cream') ? 44 : 4); return S('M202 ' + (top - 12) + ' Q206 ' + (top - 30) + ' 218 ' + (top - 34), '#4D7A2A', 3) + C(200, top - 6, 10, '#E0202F') + C(196, top - 10, 3, '#FF7A84'); }]
    ] }));

  MORE.push(scene({ id: 'pirateship', name: 'pirate ship', emoji: '🏴‍☠️', bg: '#BFE6FF',
    back: () => R(0, 284, 400, 116, '#2E86C1') + S('M0 300 Q25 292 50 300 T100 300 T150 300 T200 300 T250 300 T300 300 T350 300 T400 300', WHITE, 3, { opacity: 0.5 }),
    base: () => S('M200 252 L200 54', '#5A3D22', 8) + P('M54 246 L346 246 L314 318 Q304 332 288 332 L112 332 Q96 332 86 318 Z', '#8C5A2E') + R(50, 238, 300, 12, '#6E4422', { rx: 4 }) +
      S('M66 272 L334 272 M78 298 L322 298', '#6E4422', 3) + S('M0 336 Q25 328 50 336 T100 336 T150 336 T200 336 T250 336 T300 336 T350 336 T400 336', WHITE, 3, { opacity: 0.7 }),
    items: [
      ['captain', 'Captain', -1, () => G(110, 222, 0, 1, R(-14, -6, 28, 30, RED, { rx: 6 }) + C(0, -20, 14, SKIN) + P('M-20 -28 Q0 -46 20 -28 L14 -26 Q0 -34 -14 -26 Z', INK) + C(6, -22, 2, INK) + R(-10, -26, 10, 7, INK, { rx: 3 }) + S('M-8 -14 Q0 -10 8 -14', INK, 2.5))],
      ['sails', 'Sails', 1, () => S('M146 92 L254 92 M150 196 L250 196', '#5A3D22', 5) + P('M146 94 Q200 110 254 94 L250 194 Q200 210 150 194 Z', '#F4EEE6') + S('M200 102 L200 200', '#E2D8C8', 2)],
      ['nest', "Crow's nest", 2, () => R(182, 56, 36, 20, '#A0703F', { rx: 3 }) + S('M182 64 L218 64', '#6E4422', 2)],
      ['flag', 'Pirate flag', 3, () => S('M200 54 L200 22', '#5A3D22', 4) + R(202, 22, 42, 26, INK) + C(223, 32, 6, WHITE) + S('M214 42 L232 42 M216 38 L230 46 M230 38 L216 46', WHITE, 2)],
      ['treasure', 'Treasure chest', 1, () => R(266, 216, 44, 28, '#A0703F', { rx: 3 }) + P('M266 218 Q288 196 310 218 Z', '#B5793F') + R(266, 214, 44, 5, GOLD) + R(284, 218, 8, 10, GOLD) + C(278, 212, 4, GOLD) + C(296, 208, 4, '#FFE34D')],
      ['cannons', 'Cannons', 2, () => [120, 200, 280].map(x => C(x, 284, 11, '#3E2A1A') + R(x - 14, 280, 22, 9, '#2B2340', { rx: 4 })).join('')],
      ['plank', 'Plank', 2, () => R(14, 240, 50, 8, '#C98A4E') + S('M24 248 L28 262', '#6E4422', 3)],
      ['anchor', 'Anchor', 3, () => S('M322 250 Q336 270 332 300', '#9AA5B8', 3, { stroke_dasharray: '5 3' }) + G(332, 318, 0, 1, S('M0 -16 L0 16 M-8 -10 L8 -10 M-14 6 Q0 24 14 6', '#5A6070', 5) + C(0, -20, 5, 'none', { stroke: '#5A6070', stroke_width: 3 }))],
      ['parrot', 'Parrot', 4, () => G(340, 230, 0, 1, E(0, 0, 10, 16, '#E63946') + C(2, -16, 8, '#E63946') + P('M8 -18 L16 -14 L8 -10 Z', GOLD) + C(4, -18, 1.8, INK) + P('M-8 4 L-6 24 L2 8 Z', '#4DA3FF') + P('M-4 12 L0 26 L4 12 Z', '#2F9B47'))],
      ['octopus', 'Friendly octopus', 5, () => G(70, 372, 0, 1, S('M-20 -4 Q-34 -20 -26 -34 M-8 -6 Q-12 -26 -2 -36 M8 -6 Q12 -26 22 -30 M20 -4 Q34 -14 34 -30', '#FF6FA8', 7) + E(0, -6, 22, 16, '#FF6FA8') + C(-7, -10, 4, WHITE) + C(7, -10, 4, WHITE) + C(-6, -9, 2, INK) + C(8, -9, 2, INK))]
    ] }));


  // ---------- more items for the scenes (and bad ones), so the same challenge doesn't always bring the same things
  const ADD = (id, items, bad) => { const c = MORE.find(m => m.id === id); c.add(items); c.add(bad, true); };
  ADD('sleigh', [
    ['aurora', 'Northern lights', -10, () => S('M-10 70 Q80 30 160 66 T330 50 T420 70', '#7ED957', 14, { opacity: 0.35 }) + S('M-10 100 Q90 64 180 96 T360 82 T420 96', '#5CF2FF', 10, { opacity: 0.3 })],
    ['shooting', 'Shooting star', -7, () => S('M250 86 L330 46', '#FFF3C4', 3, { opacity: 0.7 }) + S('M262 90 L326 58', '#FFF3C4', 2, { opacity: 0.4 }) + star(336, 42, 14, '#FFF3C4')],
    ['stocking', 'Stocking', 5, () => P('M80 200 L100 200 L100 234 Q100 246 110 248 Q118 252 114 260 Q110 266 100 264 L86 262 Q80 260 80 250 Z', '#2F9B47', { stroke: WHITE, stroke_width: 2 }) + R(78, 196, 24, 9, WHITE, { rx: 3 })],
    ['wreath', 'Wreath', 5, () => C(176, 272, 13, 'none', { stroke: '#2F9B47', stroke_width: 8 }) + [0, 1, 2, 3, 4].map(i => C(176 + Math.cos(i * 1.26) * 13, 272 + Math.sin(i * 1.26) * 13, 2.6, RED)).join('') + P('M170 284 L176 278 L182 284 L178 292 L176 286 L174 292 Z', RED)]
  ], [
    ['coal', 'Lumps of coal', 6, () => [[140, 356, 10], [158, 360, 12], [150, 346, 9], [172, 352, 8]].map(p => P('M' + (p[0] - p[2]) + ' ' + p[1] + ' L' + (p[0] - 3) + ' ' + (p[1] - p[2]) + ' L' + (p[0] + p[2]) + ' ' + (p[1] - 2) + ' L' + (p[0] + 4) + ' ' + (p[1] + p[2] * 0.7) + ' Z', '#15171F', { stroke: '#4A5068', stroke_width: 1.5 })).join('')],
    ['tape', 'Sticky tape repairs', 7, () => G(130, 270, -20, 1, R(-22, -6, 44, 12, '#C7CFDC', { opacity: 0.9 })) + G(130, 270, 25, 1, R(-22, -6, 44, 12, '#C7CFDC', { opacity: 0.9 })) + G(238, 300, 10, 1, R(-18, -5, 36, 10, '#C7CFDC', { opacity: 0.9 }))],
    ['binbag', 'Bag of rubbish', 8, () => P('M300 384 Q284 384 286 360 Q290 336 312 334 L308 326 L322 330 L330 322 L332 334 Q356 338 358 362 Q360 384 340 384 Z', '#5A6070') + S('M298 352 Q306 344 312 350', '#6B7180', 3) + S('M276 330 q-6 -8 0 -16 M366 330 q6 -8 0 -16', '#8BC34A', 3)]
  ]);

  ADD('xmastree', [
    ['chains', 'Paper chains', -9, () => S('M0 18 Q100 50 200 18 T400 18', 'none', 1) + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map(i => { const x = 10 + i * 25, y = 18 + Math.round(Math.sin(i / 15 * Math.PI * 2) * -14 + 14); return E(x, y, 9, 6, BRIGHT[i % BRIGHT.length], { fill: 'none', stroke: BRIGHT[i % BRIGHT.length], stroke_width: 4 }); }).join('')],
    ['cat', 'Sleepy cat', -8, () => R(36, 128, 78, 8, '#B08458', { rx: 3 }) + E(80, 118, 24, 12, '#F2A65A') + C(62, 112, 10, '#F2A65A') + P('M54 106 L56 96 L62 104 Z M64 104 L68 96 L70 106 Z', '#F2A65A') + S('M58 112 Q60 114 62 112 M64 112 Q66 114 68 112', INK, 1.5) + S('M102 122 Q112 124 108 132', '#F2A65A', 5) + S('M74 112 L76 124 M86 112 L88 124', '#D98A3E', 2.5)],
    ['bows', 'Red bows', 6, () => [[120, 232], [280, 232], [148, 158], [252, 158], [96, 316], [304, 316]].map(p => G(p[0], p[1], 0, 1, P('M0 0 L-12 -7 L-12 7 Z M0 0 L12 -7 L12 7 Z', RED) + C(0, 0, 3.5, '#C42634') + S('M-2 2 L-6 12 M2 2 L6 12', RED, 3))).join('')],
    ['globe', 'Snow globe', 9, () => G(370, 364, 0, 1, P('M-18 14 L18 14 L14 24 L-14 24 Z', '#A0703F') + C(0, -6, 20, '#DDF3FF', { stroke: WHITE, stroke_width: 2, opacity: 0.95 }) + P('M-8 8 L0 -14 L8 8 Z', '#2F8F4E') + [[-10, -14], [8, -18], [12, -2], [-14, 0], [2, -24]].map(p => C(p[0], p[1], 1.8, WHITE)).join(''))]
  ], [
    ['needles', 'Dropped needles', 0, () => [[150, 340, 20], [170, 350, -30], [236, 342, 60], [256, 354, -10], [210, 360, 80], [134, 358, 40], [270, 340, 15], [190, 340, -60], [118, 344, 70], [290, 360, -40], [228, 366, 25]].map(p => G(p[0], p[1], p[2], 1, S('M-6 0 L6 0', '#8C6A3F', 2.5))).join('')],
    ['loo', 'Loo roll tinsel', 3, () => S('M150 140 Q200 170 252 138 M122 212 Q200 250 280 206', '#D5DCE8', 12) + S('M150 140 Q200 170 252 138 M122 212 Q200 250 280 206', WHITE, 8) + S('M150 140 Q200 170 252 138 M122 212 Q200 250 280 206', '#D5DCE8', 1, { stroke_dasharray: '3 10' }) + G(270, 132, 0, 1, R(-7, -10, 14, 20, WHITE, { rx: 4, stroke: '#D5DCE8', stroke_width: 2 }) + C(0, -10, 3, '#D5DCE8'))],
    ['broken', 'Broken bauble', 9, () => P('M208 384 L216 370 L224 382 Z M228 386 L236 376 L240 388 Z M200 388 L204 380 L212 390 Z', '#4DA3FF') + C(220, 376, 1, WHITE) + S('M216 364 L214 356', '#B08458', 2)]
  ]);

  ADD('snowman', [
    ['pines', 'Snowy pine trees', -9, () => [[50, 320, 1], [350, 300, 0.8], [96, 310, 0.6]].map(t => G(t[0], t[1], 0, t[2], R(-6, -10, 12, 14, '#7A5230') + P('M0 -110 L40 -10 L-40 -10 Z', '#2F8F4E') + S('M-24 -50 Q-10 -44 0 -54 Q10 -44 24 -50 M-34 -18 Q-16 -10 0 -22 Q16 -10 34 -18', WHITE, 6))).join('')],
    ['mittens', 'Mittens', 1, () => [88, 312].map((x, i) => G(x, 150, i ? 30 : -30, 1, R(-10, -14, 20, 26, i ? '#4DA3FF' : '#FF6FA8', { rx: 9 }) + R(-14, -8, 8, 12, i ? '#4DA3FF' : '#FF6FA8', { rx: 4 }) + R(-10, 8, 20, 6, WHITE, { rx: 3 }))).join('')],
    ['robin', 'Robin friend', 2, () => G(116, 164, 0, 1, E(0, -10, 12, 9, '#7A5230') + C(9, -17, 7, '#7A5230') + E(4, -8, 6, 6, '#E8553D') + C(11, -19, 1.6, INK) + P('M15 -18 L21 -16 L15 -14 Z', '#FF9F1C') + P('M-10 -12 L-20 -17 L-17 -6 Z', '#5A3D22'))],
    ['snowballs', 'Pile of snowballs', 8, () => [[140, 384, 13], [166, 386, 13], [153, 364, 13]].map(p => C(p[0], p[1], p[2], WHITE, { stroke: '#CFE0EF', stroke_width: 3 })).join('')]
  ], [
    ['rain', 'Rain cloud', -10, () => C(300, 60, 26, '#9AA5B8') + C(330, 52, 30, '#9AA5B8') + C(360, 64, 22, '#9AA5B8') + R(276, 60, 104, 26, '#9AA5B8', { rx: 13 }) + [[290, 100], [314, 120], [338, 96], [360, 124], [302, 150], [348, 160]].map(p => P('M' + p[0] + ' ' + (p[1] - 8) + ' Q' + (p[0] + 5) + ' ' + p[1] + ' ' + p[0] + ' ' + (p[1] + 4) + ' Q' + (p[0] - 5) + ' ' + p[1] + ' ' + p[0] + ' ' + (p[1] - 8) + ' Z', '#4DA3FF')).join('')],
    ['puddle', 'Melting puddle', -1, () => E(200, 384, 120, 14, '#A9D8F5') + E(170, 382, 40, 5, '#D2ECFB')],
    ['mud', 'Muddy splodges', 6, () => [[160, 290, 13], [238, 320, 10], [226, 190, 8], [176, 236, 7], [252, 268, 6]].map((p, i) => G(p[0], p[1], i * 50, 1, P('M-' + p[2] + ' 0 Q-' + p[2] + ' -' + p[2] + ' 0 -' + p[2] + ' Q' + (p[2] + 4) + ' -' + p[2] + ' ' + p[2] + ' 2 Q' + p[2] + ' ' + p[2] + ' 0 ' + p[2] + ' Q-' + (p[2] + 5) + ' ' + p[2] + ' -' + p[2] + ' 0 Z', '#8C6239') + C(p[2] + 6, -4, 3, '#8C6239'))).join('')]
  ]);

  ADD('gingerbread', [
    ['buttons', 'Chocolate roof tiles', 1, () => [[150, 170], [176, 150], [200, 130], [224, 150], [250, 170], [124, 186], [276, 186], [200, 160], [170, 180], [230, 180]].map(p => C(p[0], p[1], 7, '#5A2E17') + C(p[0] - 2, p[1] - 2, 2.5, '#7B4A2E')).join('')],
    ['sprinkles', 'Sprinkles', 2, () => [[110, 210], [140, 276], [114, 320], [286, 210], [268, 284], [290, 324], [150, 330], [256, 334], [200, 212], [186, 240], [214, 246]].map((p, i) => G(p[0], p[1], i * 47, 1, R(-4.5, -1.8, 9, 3.6, BRIGHT[i % BRIGHT.length], { rx: 1.8 }))).join('')],
    ['wreath', 'Candy wreath', 3, () => C(200, 236, 13, 'none', { stroke: '#2F9B47', stroke_width: 8 }) + [0, 1, 2, 3, 4, 5].map(i => C(200 + Math.cos(i * 1.05) * 13, 236 + Math.sin(i * 1.05) * 13, 3, BRIGHT[i % BRIGHT.length])).join('')],
    ['snowman', 'Marshmallow snowman', 4, () => G(100, 372, 0, 1, C(0, 0, 16, WHITE, { stroke: '#E6DCE8', stroke_width: 2 }) + C(0, -26, 12, WHITE, { stroke: '#E6DCE8', stroke_width: 2 }) + C(-4, -28, 1.8, INK) + C(4, -28, 1.8, INK) + P('M0 -25 L8 -23 L0 -21 Z', '#FF8C1A') + R(-10, -42, 20, 6, '#FF6FA8', { rx: 3 }))]
  ], [
    ['bite', 'A big bite out of it', 9, () => P('M330 172 Q318 168 314 180 Q302 176 300 188 Q290 188 292 200 L334 200 Z', '#FFE9F0') + P('M284 200 Q290 210 300 206 Q306 214 316 208 L320 200 Z', '#FFE9F0')],
    ['crack', 'Cracked wall', 9, () => S('M104 300 L124 290 L118 278 L138 266 L132 252', '#5A2E17', 3.5) + P('M108 342 L116 334 L124 342 Z M132 342 L136 336 L142 342 Z', '#B5713A')],
    ['ants', 'Marching ants', 9, () => [[392, 384], [372, 380], [352, 384], [332, 380], [312, 384], [292, 380], [272, 384], [252, 378]].map(p => G(p[0], p[1], 0, 1, C(-4, 0, 2.6, INK) + C(1, 0, 2.2, INK) + C(5, -1, 2, INK) + S('M-3 2 L-6 5 M1 2 L1 5 M3 2 L6 5', INK, 1))).join('')]
  ]);

  ADD('pumpkin', [
    ['stars', 'Twinkly stars', -10, () => [[150, 30, 6], [240, 70, 5], [30, 160, 5], [380, 150, 6], [270, 20, 4], [120, 140, 4]].map(p => star(p[0], p[1], p[2], '#FFF3C4')).join('')],
    ['owl', 'Owl on a post', -6, () => R(364, 220, 14, 120, '#4A3A2A') + G(371, 196, 0, 1, E(0, 0, 18, 24, '#8C6239') + E(0, 6, 11, 15, '#C9A27A') + C(-7, -8, 7, WHITE) + C(7, -8, 7, WHITE) + C(-7, -8, 3.5, INK) + C(7, -8, 3.5, INK) + P('M-3 -2 L3 -2 L0 4 Z', GOLD) + P('M-16 -20 L-8 -16 L-14 -10 Z M16 -20 L8 -16 L14 -10 Z', '#8C6239'))],
    ['minis', 'Mini pumpkins', 4, () => [[40, 372, 1], [84, 384, 0.7]].map(p => G(p[0], p[1], 0, p[2], E(0, 0, 24, 18, '#FF9F1C') + S('M0 -16 Q-10 0 0 18 M0 -16 Q10 0 0 18', '#E07E00', 2.5) + R(-3, -24, 6, 9, '#5A8A24', { rx: 2 }))).join('')],
    ['leaves', 'Autumn leaves', 5, () => [[110, 130, '#FF9F1C', 20], [300, 180, '#E63946', -30], [260, 330, GOLD, 60], [40, 300, '#E07E00', -10], [330, 250, GOLD, 40]].map(p => G(p[0], p[1], p[3], 1, P('M0 -12 Q10 -4 0 12 Q-10 -4 0 -12 Z', p[2]) + S('M0 -10 L0 12', '#8C5226', 1.5))).join('')]
  ], [
    ['rain', 'Rainy night', -6.5, () => [[40, 60], [120, 120], [200, 80], [280, 110], [360, 140], [80, 200], [160, 30], [240, 190], [320, 40], [20, 250], [380, 260], [140, 250]].map(p => S('M' + p[0] + ' ' + p[1] + ' l-6 16', '#7FB2FF', 3, { opacity: 0.8 })).join('')],
    ['raisins', 'Box of raisins', 5, () => G(298, 380, -6, 1, R(-14, -18, 28, 34, RED, { rx: 3 }) + R(-10, -8, 20, 14, WHITE, { rx: 2 }) + C(-4, -1, 2.5, '#5A2E3A') + C(3, 1, 2.5, '#5A2E3A') + C(0, -5, 2.5, '#5A2E3A'))],
    ['toothbrush', 'Toothbrush', 6, () => G(108, 338, -35, 1, R(-30, -3.5, 60, 7, '#4DA3FF', { rx: 3.5 }) + R(18, -10, 14, 7, WHITE, { rx: 2 }) + S('M20 -10 L20 -14 M24 -10 L24 -14 M28 -10 L28 -14', WHITE, 2))]
  ]);

  ADD('easter', [
    ['sun', 'Sunshine', -10, () => [0, 45, 90, 135, 180, 225, 270, 315].map(a => S('M0 -34 L0 -46', GOLD, 5, { transform: 'translate(340 64) rotate(' + a + ')' })).join('') + C(340, 64, 26, GOLD)],
    ['bunting', 'Bunting', -8, () => S('M0 20 Q200 60 400 20', '#B5793F', 2) + [20, 60, 100, 140, 180, 220, 260, 300, 340, 380].map((x, i) => { const y = 20 + 40 * (1 - Math.pow((x - 200) / 200, 2)) * 0.95; return P('M' + (x - 12) + ' ' + (y - 2) + ' L' + (x + 12) + ' ' + (y - 2) + ' L' + x + ' ' + (y + 20) + ' Z', ['#FFB3C7', '#BFE0F5', '#FFF1A8', '#C9F2E2', '#E2D4FF'][i % 5]); }).join('')],
    ['lamb', 'Little lamb', -5, () => G(352, 236, 0, 1, S('M-12 10 L-12 26 M12 10 L12 26', '#5A6070', 5) + [[-14, 0], [0, -6], [14, 0], [-6, 8], [8, 8]].map(p => C(p[0], p[1], 12, WHITE)).join('') + E(24, -10, 9, 11, '#5A6070') + C(27, -12, 1.8, WHITE) + E(18, -18, 6, 3, '#5A6070'))],
    ['ladybird', 'Ladybird', 4, () => G(290, 300, 20, 1, C(0, 0, 10, RED) + C(8, 0, 5, INK) + S('M-10 0 L4 0', INK, 1.5) + C(-4, -4, 2, INK) + C(-4, 4, 2, INK) + C(1, -6, 1.6, INK))]
  ], [
    ['rotten', 'Stinky egg', 4, () => egg(150, 330, 15, 20, '#A3B86C', -10, C(-4, -6, 3, '#7E9446') + C(5, 6, 4, '#7E9446')) + S('M140 300 q-6 -8 0 -16 M156 298 q-6 -8 0 -16', '#7E9446', 3)],
    ['hole', 'Hole in the basket', 4, () => E(252, 340, 18, 12, '#5A3D22') + egg(266, 384, 10, 13, '#BFE0F5', 40) + S('M258 360 l2 6 M266 358 l3 6', '#5A3D22', 2)],
    ['puddle', 'Muddy puddle', 5, () => E(330, 384, 50, 11, '#8C6239') + E(318, 381, 20, 4, '#A97C52') + C(280, 372, 4, '#8C6239') + C(376, 370, 3, '#8C6239')]
  ]);

  ADD('sandcastle', [
    ['boat', 'Sailing boat', -7, () => P('M40 222 L100 222 L92 234 L48 234 Z', '#E63946') + S('M70 222 L70 172', '#7A5230', 3) + P('M72 174 L96 216 L72 216 Z', WHITE) + P('M68 180 L50 216 L68 216 Z', '#FFF1A8')],
    ['dolphin', 'Dolphin', -6, () => G(300, 206, -20, 1, P('M-30 8 Q-10 -22 24 -10 Q34 -6 38 0 Q28 0 24 4 Q4 0 -20 16 Z', '#7FA8C9') + P('M-2 -16 L4 -28 L10 -14 Z', '#7FA8C9') + P('M-30 8 L-42 2 L-38 14 Z', '#7FA8C9') + C(22, -6, 1.8, INK))],
    ['umbrella', 'Beach umbrella', -4, () => S('M32 330 L60 232', '#C7CFDC', 4) + P('M4 238 Q58 180 116 226 Q102 222 90 228 Q76 220 60 230 Q44 224 30 232 Q16 228 4 238 Z', RED) + P('M60 200 Q60 216 60 230 L44 224 Q46 210 60 200 Z M60 200 Q74 212 76 220 L90 228 Q86 212 60 200 Z', WHITE)],
    ['icecream', 'Ice cream', 3, () => G(244, 380, 12, 1, P('M-10 -8 L10 -8 L0 16 Z', '#E2A55A') + C(-4, -14, 9, '#FFC2D1') + C(5, -14, 9, '#FFF2CF') + C(0, -22, 8, '#A8E6CF'))]
  ], [
    ['seaweed', 'Smelly seaweed', 1, () => S('M168 214 q-6 12 2 22 q-8 10 0 22 M232 220 q6 12 -2 22 q8 10 0 20 M194 196 q-4 10 4 18', '#4F7A2A', 5) + S('M180 180 q-4 -8 0 -16 M222 184 q4 -8 0 -16', '#8BC34A', 2.5)],
    ['wave', 'Big splashy wave', 6, () => P('M88 336 Q90 290 128 284 Q158 282 156 306 Q142 296 132 308 Q146 314 140 330 Z', '#4DB6E8') + S('M98 312 Q112 292 140 292', WHITE, 4) + [[150, 276], [162, 290], [120, 272]].map(p => C(p[0], p[1], 4, WHITE)).join('')],
    ['crisps', 'Empty crisp packet', 6, () => G(296, 386, 14, 1, P('M-16 -12 L16 -12 L14 12 L-14 12 Z', '#4DA3FF') + S('M-16 -12 L16 -12 M-14 12 L14 12', '#3B8BE0', 3, { stroke_dasharray: '2 2' }) + C(0, 0, 6, GOLD))]
  ]);

  ADD('castle', [
    ['clouds', 'Fluffy clouds', -10, () => [[70, 60, 1], [210, 34, 0.8]].map(c => G(c[0], c[1], 0, c[2], C(-20, 4, 18, WHITE) + C(4, -6, 24, WHITE) + C(28, 4, 18, WHITE) + R(-38, 4, 84, 18, WHITE, { rx: 9 }))).join('')],
    ['balloon', 'Hot-air balloon', -9.5, () => G(40, 128, 0, 0.85, P('M-24 0 Q-30 -40 0 -44 Q30 -40 24 0 Q14 16 6 22 L-6 22 Q-14 16 -24 0 Z', '#FF9F1C') + P('M-8 -43 Q-12 -10 -6 22 L6 22 Q12 -10 8 -43 Z', '#FFD23F') + S('M-6 22 L-6 30 M6 22 L6 30', '#7A5230', 1.5) + R(-8, 30, 16, 10, '#A0703F', { rx: 2 }))],
    ['trees', 'Trees', -8.5, () => [[26, 290], [374, 290]].map(t => R(t[0] - 5, t[1], 10, 30, '#7A5230') + C(t[0], t[1] - 10, 22, '#2F9B47') + C(t[0] - 10, t[1] + 2, 14, '#37A05A') + C(t[0] + 12, t[1] + 2, 14, '#37A05A')).join('')],
    ['guard', 'Guard on the walls', 0.5, () => G(160, 150, 0, 1, R(-7, -6, 14, 16, '#4D6BCB', { rx: 3 }) + C(0, -14, 8, SKIN) + R(-8, -24, 16, 7, INK, { rx: 2 }) + C(-3, -14, 1.3, INK) + C(3, -14, 1.3, INK) + S('M12 12 L12 -30', '#7A5230', 2.5) + P('M12 -30 L8 -24 L16 -24 Z', '#C7CFDC'))]
  ], [
    ['washing', 'Washing line of pants', -2.5, () => S('M4 220 Q70 236 136 214', '#9AA5B8', 2) + [[34, 228, '#FF6FA8'], [70, 232, '#4DA3FF'], [106, 226, '#7ED957']].map(p => G(p[0], p[1], 0, 1, P('M-12 0 L12 0 L12 6 Q8 18 2 10 L-2 10 Q-8 18 -12 6 Z', p[2]) + C(0, 4, 2, WHITE))).join('') + S('M88 230 L88 244 M88 244 l-4 4', '#B48CFF', 4)],
    ['mud', 'Muddy moat', 2.1, () => P('M20 352 Q200 330 380 352 L380 372 Q200 352 20 372 Z', '#8C6239') + [[80, 356], [150, 348], [300, 352], [340, 358]].map(p => C(p[0], p[1], 3.5, '#6B4A2A')).join('')],
    ['bin', 'Wheelie bin', 6, () => G(346, 318, 0, 1, R(-16, -24, 32, 44, '#3E7D4A', { rx: 3 }) + R(-19, -30, 38, 8, '#2F6A3A', { rx: 3 }) + C(-12, 22, 5, INK) + C(12, 22, 5, INK) + S('M-24 -40 q-4 -6 0 -12 M24 -40 q4 -6 0 -12', '#8BC34A', 3))]
  ]);

  ADD('underwater', [
    ['whale', 'Friendly whale', -9.5, () => G(214, 64, 0, 1, P('M-46 4 Q-44 -26 -6 -28 Q36 -28 44 0 Q40 18 0 20 Q-40 20 -46 4 Z', '#5C7FB8') + P('M40 -2 L62 -18 L58 4 L64 18 Z', '#5C7FB8') + P('M-40 6 Q0 22 40 6 Q30 18 0 20 Q-34 18 -40 6 Z', '#B7CBEA') + C(-26, -6, 3, INK) + S('M-8 -30 Q-12 -46 -20 -50 M-8 -30 Q-4 -46 4 -50', '#BFE8FF', 3))],
    ['seahorse', 'Seahorse', -5, () => G(46, 262, 0, 1, P('M0 -26 Q12 -30 12 -16 Q12 -6 4 0 Q12 10 8 22 Q4 32 -4 28 Q4 24 2 16 Q-10 10 -6 -4 Q-10 -12 -4 -22 Z', GOLD) + P('M8 -22 L22 -20 L10 -14 Z', GOLD) + C(4, -20, 2, INK) + S('M-8 -16 L-14 -18 M-9 -6 L-15 -6 M-6 4 L-12 6', '#E0A21C', 2.5))],
    ['path', 'Pebble path', 0, () => [[200, 352, 14], [190, 370, 12], [208, 386, 13]].map((p, i) => E(p[0], p[1], p[2], 6, ['#C7CFDC', '#E2D4FF', '#FFE08A'][i])).join('')],
    ['starfish', 'Starfish on the wall', 2, () => star(146, 300, 16, '#FF6F61', { stroke: '#E0503F', stroke_width: 2, stroke_linejoin: 'round' }) + C(146, 300, 3, '#FFB3A7')]
  ], [
    ['boot', 'Old boot', 4, () => G(150, 376, -10, 1, P('M-14 -26 L4 -26 L4 0 L22 2 Q30 4 30 12 L30 16 L-14 16 Z', '#6B4A2A') + S('M-10 -20 L0 -20 M-10 -12 L0 -12', '#8C6A48', 2.5) + R(-16, 14, 48, 5, '#3E2A1A', { rx: 2 }) + C(18, -16, 3, 'none', { stroke: WHITE, stroke_width: 1.5 }) + C(24, -28, 4, 'none', { stroke: WHITE, stroke_width: 1.5 }))],
    ['can', 'Rusty tin can', 4, () => G(370, 380, 80, 1, R(-10, -14, 20, 28, '#A86A3F', { rx: 2 }) + R(-10, -14, 20, 4, '#C7CFDC') + R(-10, 10, 20, 4, '#C7CFDC') + C(-3, 0, 3, '#7A4A2E') + C(4, -6, 2, '#7A4A2E'))],
    ['crack', 'Cracked window', 3, () => S('M190 210 L200 222 L196 232 L208 240 M200 222 L214 216 M196 232 L186 240', WHITE, 2.5)]
  ]);

  ADD('movienight', [
    ['lamp', 'Floor lamp', -2, () => S('M22 150 L22 300', '#C7CFDC', 4) + E(22, 302, 14, 4, '#C7CFDC') + P('M4 152 L40 152 L32 122 L12 122 Z', '#FFE08A') + C(22, 168, 26, '#FFE08A', { opacity: 0.12 })],
    ['poster', 'Film poster', -2, () => R(328, 66, 56, 80, '#E63946', { rx: 3, stroke: GOLD, stroke_width: 4 }) + star(356, 96, 14, GOLD) + R(338, 122, 36, 5, WHITE, { rx: 2 }) + R(342, 132, 28, 4, WHITE, { rx: 2, opacity: 0.7 })],
    ['console', 'Games console', 0, () => R(150, 202, 100, 12, '#11142A', { rx: 3 }) + C(236, 208, 2.5, '#5CF2FF') + G(122, 210, -10, 1, P('M-12 -6 Q-18 -6 -18 2 Q-18 10 -10 8 L10 8 Q18 10 18 2 Q18 -6 12 -6 Z', '#9AA5B8') + C(-8, 0, 2, RED) + C(8, 0, 2, '#4DA3FF'))],
    ['cat', 'Cat on the sofa', 1.5, () => G(262, 214, 0, 1, E(0, 2, 22, 11, '#9AA5B8') + C(-20, -4, 10, '#9AA5B8') + P('M-28 -10 L-26 -20 L-20 -12 Z M-16 -12 L-12 -20 L-10 -10 Z', '#9AA5B8') + S('M-24 -4 Q-22 -2 -20 -4 M-18 -4 Q-16 -2 -14 -4', INK, 1.5) + S('M20 4 Q34 8 30 -6', '#9AA5B8', 5) + S('M-4 -6 L-2 8 M8 -6 L10 8', '#7C8798', 2))]
  ], [
    ['buffering', 'Buffering...', 1.3, () => [0, 1, 2, 3, 4, 5, 6, 7].map(i => C(200 + Math.cos(i * Math.PI / 4) * 18, 118 + Math.sin(i * Math.PI / 4) * 18, 4, WHITE, { opacity: 0.25 + i * 0.1 })).join('')],
    ['spill', 'Spilt drink', 5.5, () => P('M112 386 Q110 376 132 378 Q150 372 166 380 Q180 386 166 394 Q140 400 120 396 Q106 394 112 386 Z', '#4DA3FF', { opacity: 0.8 }) + G(136, 384, 80, 1, R(-6, -10, 12, 20, '#3B8BE0', { rx: 3 }))],
    ['crumbs', 'Crumbs everywhere', 6, () => [[70, 300], [94, 296], [130, 304], [176, 300], [220, 306], [256, 296], [300, 304], [330, 300], [110, 312], [240, 314], [190, 290], [150, 296]].map((p, i) => R(p[0], p[1], 5, 4, i % 2 ? '#E2B184' : '#C98A4E', { rx: 1, transform: 'rotate(' + i * 30 + ' ' + p[0] + ' ' + p[1] + ')' })).join('')]
  ]);

  ADD('playground', [
    ['clouds', 'Fluffy clouds', -10, () => [[170, 50, 1], [250, 90, 0.7]].map(c => G(c[0], c[1], 0, c[2], C(-20, 4, 18, WHITE) + C(4, -6, 24, WHITE) + C(28, 4, 18, WHITE) + R(-38, 4, 84, 18, WHITE, { rx: 9 }))).join('')],
    ['tree', 'Big tree', -8.6, () => R(222, 150, 16, 80, '#8C5A2E') + C(230, 130, 40, '#3FA34D') + C(202, 150, 26, '#37A05A') + C(258, 150, 26, '#37A05A') + C(220, 112, 14, '#57B861')],
    ['hopscotch', 'Hopscotch', 0.5, () => [[56, 316], [76, 316], [66, 300], [66, 284]].map((p, i) => R(p[0] - 10, p[1] - 8, 20, 16, 'none', { stroke: WHITE, stroke_width: 2.5 })).join('') + [[56, 316, '1'], [76, 316, '2'], [66, 300, '3'], [66, 284, '4']].map(p => '<text x="' + p[0] + '" y="' + (p[1] + 4) + '" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="11" fill="' + WHITE + '">' + p[2] + '</text>').join('')],
    ['bubbles', 'Bubbles', 6, () => [[180, 70, 9], [206, 96, 6], [154, 110, 7], [240, 60, 11], [196, 130, 5], [268, 120, 8]].map(b => C(b[0], b[1], b[2], 'none', { stroke: WHITE, stroke_width: 2 }) + C(b[0] - b[2] / 3, b[1] - b[2] / 3, b[2] / 4, WHITE, { opacity: 0.8 })).join('')]
  ], [
    ['puddle', 'Muddy puddle', 0.4, () => E(140, 384, 34, 9, '#8C6239') + E(130, 382, 14, 3, '#A97C52') + C(100, 378, 3, '#8C6239') + C(178, 388, 3, '#8C6239')],
    ['gum', 'Chewing gum', 6, () => P('M226 236 Q232 224 242 230 Q252 228 250 240 Q254 250 242 250 Q230 254 226 246 Q218 242 226 236 Z', '#FF8FC8') + S('M238 250 Q240 262 236 270', '#FF8FC8', 2)],
    ['sign', 'Out of order sign', 7, () => S('M330 210 L330 280', '#7A5230', 4) + G(330, 200, -6, 1, R(-34, -16, 68, 30, WHITE, { rx: 3, stroke: RED, stroke_width: 3 }) + '<text x="0" y="-3" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="9" fill="' + RED + '">OUT OF</text><text x="0" y="8" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="9" fill="' + RED + '">ORDER</text>')]
  ]);

  ADD('treehouse', [
    ['apples', 'Apples', 0.5, () => [[86, 120], [130, 64], [320, 130], [276, 56], [340, 90], [70, 160], [150, 210], [262, 214]].map(p => C(p[0], p[1], 7, RED) + C(p[0] - 2, p[1] - 2, 2, WHITE, { opacity: 0.6 }) + S('M' + p[0] + ' ' + (p[1] - 7) + ' l1 -4', '#5A3D22', 2)).join('')],
    ['owl', 'Owl', 0.6, () => G(318, 70, 0, 1, E(0, 0, 14, 18, '#8C6239') + E(0, 5, 9, 11, '#C9A27A') + C(-5, -6, 5.5, WHITE) + C(5, -6, 5.5, WHITE) + C(-5, -6, 2.6, INK) + C(5, -6, 2.6, INK) + P('M-2 -2 L2 -2 L0 3 Z', GOLD) + P('M-12 -15 L-6 -12 L-11 -8 Z M12 -15 L6 -12 L11 -8 Z', '#8C6239'))],
    ['tent', 'Tent', 1, () => P('M328 390 L364 342 L398 390 Z', '#FF9F1C') + P('M354 390 L364 362 L374 390 Z', '#C9760A') + S('M364 342 L364 332', '#5A3D22', 3)],
    ['sign', '"Members only" sign', 2, () => G(200, 352, -4, 1, R(-30, -12, 60, 24, '#E9C46A', { rx: 3, stroke: '#8C5A2E', stroke_width: 2 }) + '<text x="0" y="-1" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="8" fill="#5A3D22">MEMBERS</text><text x="0" y="8" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="8" fill="#5A3D22">ONLY</text>')]
  ], [
    ['hole', 'Hole in the roof', 2, () => P('M226 104 L246 98 L252 112 L238 120 L224 116 Z', '#3A2418') + S('M222 100 L216 94 M250 96 L256 90', '#B0442E', 3)],
    ['plank', 'Broken plank', 2.5, () => G(150, 204, 50, 1, R(-4, 0, 50, 12, '#7A4A22', { rx: 2 }) + S('M42 0 L46 6 L42 12', '#5A3D22', 2))],
    ['nettles', 'Stinging nettles', 4, () => [[96, 392], [112, 392], [128, 392], [144, 392]].map((p, i) => S('M' + p[0] + ' ' + p[1] + ' L' + (p[0] + (i % 2 ? 3 : -3)) + ' ' + (p[1] - 34), '#4E7A2A', 3) + [10, 20, 30].map(d => P('M' + p[0] + ' ' + (p[1] - d) + ' l-10 -4 l4 -2 l-2 -4 Z M' + p[0] + ' ' + (p[1] - d) + ' l10 -4 l-4 -2 l2 -4 Z', '#4E7A2A')).join('')).join('')]
  ]);

  ADD('robot', [
    ['drone', 'Little drone', -9, () => G(70, 90, 0, 1, R(-18, -6, 36, 12, '#9AA5B8', { rx: 6 }) + S('M-18 -6 L-26 -14 M18 -6 L26 -14', '#5A6070', 3) + E(-26, -16, 14, 3, '#C7CFDC') + E(26, -16, 14, 3, '#C7CFDC') + C(0, 2, 4, '#5CF2FF'))],
    ['toolbox', 'Toolbox', -0.5, () => G(52, 350, 0, 1, R(-30, -18, 60, 30, RED, { rx: 4 }) + S('M-12 -18 Q0 -32 12 -18', '#5A6070', 4) + R(-30, -8, 60, 4, '#C42634') + G(18, -22, 30, 1, R(-3, -14, 6, 20, '#9AA5B8', { rx: 2 }) + C(0, -16, 6, 'none', { stroke: '#9AA5B8', stroke_width: 3 })))],
    ['shoulders', 'Shoulder lights', 2, () => C(138, 190, 8, GOLD) + C(262, 190, 8, GOLD) + C(138, 190, 3.5, WHITE) + C(262, 190, 3.5, WHITE)],
    ['bowtie', 'Bow tie', 3, () => P('M200 176 L180 166 L180 188 Z M200 176 L220 166 L220 188 Z', RED) + C(200, 176, 5, '#C42634')]
  ], [
    ['rust', 'Rusty patches', 2.5, () => [[148, 290, 12], [254, 206, 10], [236, 110, 8], [164, 220, 7], [118, 250, 7], [230, 330, 8]].map((p, i) => G(p[0], p[1], i * 50, 1, P('M-' + p[2] + ' 0 Q-' + p[2] + ' -' + p[2] + ' 0 -' + p[2] + ' Q' + p[2] + ' -' + (p[2] - 2) + ' ' + p[2] + ' 2 Q' + (p[2] - 2) + ' ' + p[2] + ' 0 ' + p[2] + ' Q-' + p[2] + ' ' + p[2] + ' -' + p[2] + ' 0 Z', '#B5652A', { opacity: 0.85 }) + C(2, -2, p[2] / 3, '#8C4A1C'))).join('')],
    ['oil', 'Oil leak', -1.5, () => E(200, 380, 70, 10, '#1B1B2A') + E(184, 378, 24, 3, '#4A4A6A') + P('M222 330 q4 8 0 12 q-4 -4 0 -12 Z', '#1B1B2A')],
    ['spring', 'Sproingy spring', 4, () => S('M234 90 q10 -4 0 -8 q-10 -4 0 -8 q10 -4 0 -8 q-10 -4 0 -8 q10 -4 0 -8', '#9AA5B8', 3) + G(236, 44, 30, 1, R(-6, -4, 12, 8, '#7C8798', { rx: 1 }) + R(-2, 4, 4, 10, '#7C8798'))]
  ]);

  ADD('superhero', [
    ['signal', 'Hero signal', -10, () => P('M300 360 L310 360 L380 40 L320 40 Z', '#FFF3C4', { opacity: 0.18 }) + C(350, 50, 26, '#FFF3C4', { opacity: 0.8 }) + star(350, 52, 14, INK)],
    ['jet', 'Hero jet', -8.5, () => G(70, 60, -10, 1, P('M-36 0 L24 -8 Q40 -4 40 2 Q40 8 24 8 L-36 6 Z', '#5A6070') + P('M-8 -2 L-20 -22 L4 -4 Z M-8 6 L-24 22 L4 8 Z', '#4A5068') + R(16, -6, 12, 6, '#BFE8FF', { rx: 3 }) + P('M-36 0 L-52 -4 L-52 10 L-36 6 Z', '#FF9F1C'))],
    ['wings', 'Helmet wings', 1, () => both(P('M164 78 Q140 60 128 44 Q148 50 168 66 Q150 52 140 40 Q160 50 172 68 Z', WHITE, { stroke: '#C7CFDC', stroke_width: 2 }))],
    ['medal', 'Medal', 2.5, () => P('M216 200 L222 220 L234 202 Z', '#4DA3FF') + C(224, 226, 9, GOLD, { stroke: '#E0A21C', stroke_width: 2 }) + star(224, 227, 5, WHITE)]
  ], [
    ['pants', 'Spotty pants', 1.5, () => P('M166 238 L234 238 L236 274 Q220 280 206 270 L200 262 L194 270 Q180 280 164 274 Z', '#FF9EC7') + [[178, 250], [196, 246], [214, 254], [228, 248], [184, 266], [222, 268]].map(p => C(p[0], p[1], 3.5, WHITE)).join('')],
    ['curlers', 'Hair curlers', 2.6, () => [[170, 72, 30], [190, 60, 10], [212, 60, -10], [232, 72, -30]].map(p => G(p[0], p[1], p[2], 1, R(-8, -6, 16, 12, '#FF6FA8', { rx: 5 }) + S('M-4 -6 L-4 6 M0 -6 L0 6 M4 -6 L4 6', '#E04E8A', 1.5))).join('')],
    ['banana', 'Banana skin', 6, () => G(262, 374, 0, 1, P('M-8 0 Q-4 -12 0 -14 Q4 -12 8 0 Z', '#FFE34D') + P('M-6 0 Q-22 -4 -26 6 Q-14 2 -4 4 Z M6 0 Q22 -4 26 6 Q14 2 4 4 Z M-4 2 Q-4 12 2 14 Q4 8 4 2 Z', '#FFD23F') + S('M0 -14 L0 -18', '#7A5230', 2.5))]
  ]);

  ADD('rocket', [
    ['comet', 'Comet', -9.5, () => S('M30 380 L96 330', '#BFE8FF', 6, { opacity: 0.35 }) + S('M40 388 L96 340', '#BFE8FF', 3, { opacity: 0.3 }) + C(100, 330, 11, '#E2E6EE') + C(97, 327, 4, '#C7CFDC')],
    ['spacewalk', 'Spacewalker', -5, () => S('M234 250 Q290 250 312 296', '#C7CFDC', 2.5, { stroke_dasharray: '4 3' }) + G(330, 310, 15, 1, R(-14, -6, 28, 30, WHITE, { rx: 8 }) + C(0, -16, 15, WHITE) + C(0, -16, 10, '#2B3550') + C(-3, -19, 3, '#BFE8FF') +
      S('M-14 2 L-26 -8 M14 2 L26 12 M-6 24 L-8 38 M6 24 L8 38', WHITE, 8) + R(-6, 2, 12, 8, RED, { rx: 2 }))],
    ['portholes', 'More portholes', 2.5, () => [214, 284].map(y => C(200, y, 10, '#BFE8FF', { stroke: '#9AA5B8', stroke_width: 4 }) + C(197, y - 3, 3, WHITE, { opacity: 0.8 })).join('')],
    ['flag', 'Flag on top', 5, () => S('M200 66 L200 30', '#C7CFDC', 3) + P('M202 30 L230 38 L202 46 Z', GOLD) + star(212, 38, 4, RED)]
  ], [
    ['smoke', 'Black smoke', -3.5, () => [[150, 340, 20], [250, 344, 22], [130, 372, 16], [272, 374, 18], [176, 384, 14], [226, 388, 14]].map(p => C(p[0], p[1], p[2], '#3A3F4B', { opacity: 0.9 })).join('')],
    ['cardboard', 'Cardboard wings', 2.1, () => P('M166 210 L110 236 L114 258 L166 246 Z M234 210 L290 236 L286 258 L234 246 Z', '#C9A27A', { stroke: '#A07E58', stroke_width: 2 }) + G(166, 226, -20, 1, R(-10, -3, 20, 6, '#C7CFDC', { opacity: 0.9 })) + G(234, 226, 20, 1, R(-10, -3, 20, 6, '#C7CFDC', { opacity: 0.9 })) + S('M126 244 L150 238 M274 244 L250 238', '#A07E58', 1.5)],
    ['junk', 'Space junk', -6.5, () => G(330, 380, 20, 1, R(-22, -22, 44, 44, '#E2E6EE', { rx: 5 }) + C(0, 4, 13, '#5A6070') + C(0, 4, 9, '#4DA3FF') + R(-18, -18, 20, 5, '#9AA5B8', { rx: 2 }) + C(14, -15, 2.5, RED))]
  ]);

  ADD('bedroom', [
    ['window', 'Starry window', -2.5, () => R(18, 70, 64, 74, '#2B3550', { rx: 4, stroke: WHITE, stroke_width: 5 }) + S('M50 70 L50 144 M18 107 L82 107', WHITE, 4) + C(66, 88, 7, '#FFF3C4') + star(32, 124, 4, '#FFF3C4') + star(70, 128, 3, '#FFF3C4')],
    ['guitar', 'Guitar', -0.5, () => G(250, 240, 20, 1, R(-3, -64, 6, 50, '#5A3D22') + R(-6, -72, 12, 10, '#3E2A1A', { rx: 2 }) + P('M0 -16 Q-20 -16 -18 2 Q-24 14 -16 24 Q0 34 16 24 Q24 14 18 2 Q20 -16 0 -16 Z', '#E07E00') + C(0, 4, 5, '#5A3D22') + S('M-1 -60 L-1 18 M1 -60 L1 18', '#E2E6EE', 0.8))],
    ['plant', 'Plant', 0.5, () => P('M330 126 L356 126 L352 108 L334 108 Z', '#E07E00') + [[-12, -14, -30], [0, -20, 0], [12, -14, 30], [-6, -24, -12], [6, -24, 12]].map(l => G(343 + l[0], 108 + l[1], l[2], 1, E(0, 0, 5, 12, '#2F9B47'))).join('')],
    ['puppy', 'Puppy on the bed', 1.5, () => G(176, 254, 0, 1, E(0, 6, 22, 12, '#F2D3A8') + C(-20, -4, 12, '#F2D3A8') + E(-30, -6, 5, 10, '#C98A4E') + E(-10, -8, 5, 10, '#C98A4E') + S('M-25 -6 Q-23 -4 -21 -6 M-19 -6 Q-17 -4 -15 -6', INK, 1.5) + C(-20, 1, 2, INK) + S('M22 4 Q32 -4 28 -12', '#F2D3A8', 5))]
  ], [
    ['homework', 'Pile of homework', 2.5, () => G(132, 346, -4, 1, R(-26, -4, 52, 10, WHITE, { stroke: '#C7CFDC', stroke_width: 2 }) + R(-24, -12, 48, 9, '#FFF1A8', { stroke: '#E2D08A', stroke_width: 2 }) + R(-27, -20, 50, 9, WHITE, { stroke: '#C7CFDC', stroke_width: 2 }) + '<text x="-2" y="-13" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="7" fill="' + RED + '">HOMEWORK</text>')],
    ['alarm', 'Loud alarm clock', 2.6, () => G(186, 360, 0, 1, C(0, 0, 14, RED) + C(0, 0, 10, WHITE) + S('M0 0 L0 -7 M0 0 L5 2', INK, 2) + C(-11, -12, 5, GOLD) + C(11, -12, 5, GOLD) + S('M-24 -12 L-30 -18 M24 -12 L30 -18 M-26 0 L-34 0 M26 0 L34 0', INK, 2))],
    ['socks', 'Smelly socks', 3.5, () => G(344, 330, -20, 1, P('M-6 -14 L4 -14 L4 0 Q4 6 12 6 Q16 10 12 14 L-2 14 Q-6 12 -6 6 Z', WHITE, { stroke: '#C7CFDC', stroke_width: 2 })) + G(364, 336, 30, 1, P('M-6 -14 L4 -14 L4 0 Q4 6 12 6 Q16 10 12 14 L-2 14 Q-6 12 -6 6 Z', '#B48CFF')) + S('M340 304 q-4 -8 0 -16 M356 306 q-4 -8 0 -16 M372 310 q-4 -8 0 -16', '#8BC34A', 2.5)]
  ]);

  ADD('racecar', [
    ['crowd', 'Cheering crowd', -9.5, () => R(104, 170, 210, 122, '#9AA5B8') + S('M104 200 L314 200 M104 230 L314 230 M104 260 L314 260', '#7C8798', 3) + [0, 1, 2].map(r => [0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => C(120 + k * 23 + (r % 2) * 11, 190 + r * 30, 8, BRIGHT[(k + r * 2) % BRIGHT.length])).join('')).join('')],
    ['headlights', 'Bright headlights', -0.5, () => P('M346 256 L400 236 L400 286 Z', '#FFF3C4', { opacity: 0.6 })],
    ['mirrors', 'Wing mirrors', 2.5, o => R(272, 220, 6, 14, '#2B3550') + R(270, 212, 18, 12, o.dark, { rx: 4 })],
    ['confetti', 'Confetti', 6, () => [[140, 60], [200, 110], [260, 40], [300, 100], [120, 140], [170, 30], [230, 150], [350, 60], [90, 30], [330, 130]].map((p, i) => G(p[0], p[1], i * 40, 1, R(-4, -2, 8, 4, BRIGHT[i % BRIGHT.length]))).join('')]
  ], [
    ['learner', 'L plates', 3.5, () => R(82, 252, 22, 22, WHITE, { rx: 2, stroke: '#C7CFDC', stroke_width: 1.5 }) + S('M89 256 L89 269 L98 269', RED, 4, { stroke_linecap: 'butt', stroke_linejoin: 'miter' })],
    ['mud', 'Mud splatters', 4.5, () => [[150, 280, 12], [214, 268, 9], [326, 276, 8], [90, 282, 7], [250, 286, 6]].map((p, i) => G(p[0], p[1], i * 50, 1, P('M-' + p[2] + ' 0 Q-' + p[2] + ' -' + p[2] + ' 0 -' + p[2] + ' Q' + p[2] + ' -' + p[2] + ' ' + p[2] + ' 2 Q' + p[2] + ' ' + p[2] + ' 0 ' + p[2] + ' Q-' + p[2] + ' ' + p[2] + ' -' + p[2] + ' 0 Z', '#8C6239') + C(p[2] + 5, -4, 2.5, '#8C6239'))).join('')],
    ['flat', 'Flat tyre', 5, () => P('M262 300 Q262 316 292 322 Q322 316 322 300 Z', INK) + E(292, 320, 34, 5, INK) + S('M278 312 L306 312', '#5A6070', 3, { stroke_dasharray: '3 3' })]
  ]);

  ADD('cake', [
    ['presents', 'Presents', -2, () => R(296, 284, 44, 40, '#4DA3FF', { rx: 3 }) + R(314, 284, 8, 40, GOLD) + R(330, 300, 34, 26, '#7ED957', { rx: 3 }) + R(343, 300, 7, 26, RED)],
    ['writing', 'Happy birthday writing', 2.2, () => '<text x="200" y="288" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="15" fill="#C2255C">Happy Birthday</text>'],
    ['cupcake', 'Cupcake', 2.5, () => G(84, 324, 0, 1, P('M-14 0 L14 0 L10 18 L-10 18 Z', '#4DA3FF') + S('M-6 2 L-4 16 M0 2 L0 16 M6 2 L4 16', '#3B8BE0', 1.5) + P('M-16 2 Q-18 -10 -6 -12 Q0 -22 6 -12 Q18 -10 16 2 Z', '#FFD6E2') + C(0, -18, 4, '#E0202F'))],
    ['sparklers', 'Sparklers', 5.5, o => { const y = o.h('layer') ? 192 : 252, w = o.h('layer') ? 50 : 70; return [-1, 1].map(s => S('M' + (200 + s * w) + ' ' + (y - 4) + ' L' + (200 + s * (w + 10)) + ' ' + (y - 50), '#9AA5B8', 2) + G(200 + s * (w + 10), y - 54, 0, 1, star(0, 0, 10, '#FFE34D') + S('M-12 -6 L-16 -8 M12 -6 L16 -8 M0 -14 L0 -18 M-10 8 L-14 12 M10 8 L14 12', '#FFB627', 2))).join(''); }]
  ], [
    ['swipe', 'Finger swipe', 2.3, () => R(222, 300, 50, 10, '#E8C09A', { rx: 5 }) + C(272, 305, 5, '#E8C09A')],
    ['sprout', 'Sprout on top', 6.5, o => { const y = o.h('layer') ? 186 : 246; return G(224, y - 4, 0, 1, C(0, 0, 10, '#7FB13F') + S('M-7 -2 Q0 -8 7 -2 M-8 4 Q0 -2 8 4', '#5E8F26', 2)); }],
    ['dog', 'Dog licking it', 9, () => G(52, 318, 0, 1, E(-8, 16, 24, 20, '#C98A4E') + C(6, -10, 18, '#C98A4E') + E(-8, -14, 7, 13, '#8C5A2E') + E(20, -18, 7, 13, '#8C5A2E', { transform: 'rotate(20 20 -18)' }) + C(2, -14, 2.4, INK) + C(14, -14, 2.4, INK) +
      E(14, -4, 5, 4, INK) + P('M18 2 Q30 2 32 10 Q28 16 22 10 Z', '#FF6F91') + C(20, 26, 6, '#C98A4E') + C(30, 20, 6, '#C98A4E'))]
  ]);

  ADD('pancakes', [
    ['juice', 'Orange juice', -1, () => P('M28 258 L62 258 L58 334 L32 334 Z', '#FFB627', { opacity: 0.9 }) + P('M28 258 L62 258 L61 268 L29 268 Z', '#FFD27A') + S('M28 258 L32 334 L58 334 L62 258', WHITE, 3, { opacity: 0.8 }) + S('M54 258 L66 228', RED, 4)],
    ['mug', 'Hot chocolate', -1, () => R(336, 286, 40, 46, '#4DA3FF', { rx: 6 }) + S('M376 298 Q392 300 390 312 Q388 322 376 320', '#4DA3FF', 5) + E(356, 288, 18, 4, '#7B4A2E') + C(348, 284, 5, WHITE) + C(360, 282, 5, '#FFC2D1') + S('M348 270 q-4 -6 0 -12 M362 268 q-4 -6 0 -12', '#C7CFDC', 2.5)],
    ['lemon', 'Lemon and sugar', 2.5, () => P('M146 360 Q160 336 178 360 Z', '#FFE34D', { stroke: '#F2CF2A', stroke_width: 2 }) + S('M162 358 L160 346 M162 358 L170 348 M162 358 L152 350', '#FFF1A8', 1.5) + [[186, 356], [190, 360], [194, 355], [198, 359]].map(p => R(p[0], p[1], 2.5, 2.5, WHITE)).join('')],
    ['sprinkles', 'Sprinkles', 7.5, o => { const top = o.h('extra') ? 230 : 296; return [[128, top + 2], [150, top - 4], [174, top + 4], [222, top + 2], [246, top - 2], [268, top + 4], [194, top + 6], [286, top]].map((p, i) => G(p[0], p[1], i * 41, 1, R(-4.5, -1.8, 9, 3.6, BRIGHT[i % BRIGHT.length], { rx: 1.8 }))).join(''); }]
  ], [
    ['burnt', 'Burnt pancake', 0.5, o => { const top = o.h('extra') ? 230 : 296; return R(98 + (o.h('extra') ? 0 : 4), top, 204 - (o.h('extra') ? 0 : 8), 24, '#3A2418', { rx: 12 }) + R(110, top + 3, 180, 6, '#5A3A28', { rx: 3 }) + S('M140 ' + (top - 6) + ' q-6 -8 0 -16 M260 ' + (top - 6) + ' q6 -8 0 -16', '#9AA5B8', 3); }],
    ['ketchup', 'Ketchup', 6.5, o => { const top = o.h('extra') ? 230 : 296; return S('M118 ' + (top + 2) + ' Q140 ' + (top - 12) + ' 160 ' + top + ' T200 ' + top + ' T240 ' + top + ' T282 ' + (top + 2), '#D7261E', 5); }],
    ['sardine', 'A sardine', 7, o => { const top = o.h('extra') ? 230 : 296; return G(246, top - 8, -10, 1, E(0, 0, 22, 7, '#9AB4C8') + P('M-20 0 L-32 -8 L-32 8 Z', '#9AB4C8') + C(14, -1, 2, INK) + S('M-8 -2 L4 -2', '#7C98AE', 1.5)); }]
  ]);

  ADD('pirateship', [
    ['island', 'Treasure island', -9, () => P('M300 290 Q340 262 390 290 Z', '#E9D29A') + S('M350 276 Q348 248 356 226', '#8C5A2E', 5) + [[-30, 6], [-14, -12], [12, -12], [28, 8]].map(l => P('M356 226 Q' + (356 + l[0] * 0.6) + ' ' + (222 + l[1] - 10) + ' ' + (356 + l[0]) + ' ' + (226 + l[1] + 6) + ' Q' + (356 + l[0] * 0.5) + ' ' + (226 + l[1] / 2) + ' 356 226 Z', '#2F9B47')).join('') + S('M330 282 L338 274 M330 274 L338 282', RED, 2.5)],
    ['gulls', 'Seagulls', -8, () => S('M50 70 Q60 60 70 70 Q80 60 90 70 M100 40 Q108 32 116 40 Q124 32 132 40', WHITE, 3.5)],
    ['lantern', 'Lantern', 2.5, () => S('M76 238 L76 208 L88 208', '#5A3D22', 3) + R(82, 208, 14, 20, GOLD, { rx: 3, fill: '#FFE08A', stroke: '#5A3D22', stroke_width: 2 }) + C(89, 218, 12, '#FFE08A', { opacity: 0.35 })],
    ['mermaid', 'Mermaid friend', 6, () => G(170, 368, 0, 1, P('M0 0 Q-6 18 -20 24 Q-10 28 -2 20 Q4 28 14 26 Q4 18 6 0 Z', '#2EC4B6') + E(1, -6, 9, 10, SKIN) + C(1, -22, 9, SKIN) + S('M-8 -26 Q-14 -12 -10 0 M10 -26 Q16 -12 12 0', '#E63946', 5) + C(-2, -23, 1.5, INK) + C(4, -23, 1.5, INK) + S('M-1 -18 Q1 -16 3 -18', INK, 1.2))]
  ], [
    ['leak', 'Leaky hole', 3.5, () => E(244, 312, 9, 7, '#2B1A0E') + S('M244 312 Q256 300 266 316', '#7FD3FF', 4) + C(268, 322, 3, '#7FD3FF') + C(262, 328, 2, '#7FD3FF')],
    ['tatty', 'Tatty old sail', 1.5, o => o.h('sails') ? [[170, 120, 14, 12, -6], [226, 150, 12, 14, 8], [184, 176, 16, 10, 4]].map(p => G(p[0], p[1], p[4], 1, R(-p[2] / 2, -p[3] / 2, p[2], p[3], '#C9A27A', { stroke: '#8C6A48', stroke_width: 1.5, stroke_dasharray: '2 2' }))).join('') + P('M236 186 L248 194 L240 200 Z', '#BFE6FF') :
      S('M160 100 L240 100', '#5A3D22', 4) + P('M162 102 L238 102 L232 150 L220 140 L206 160 L190 144 L176 158 L166 146 Z', '#C9B79A')],
    ['duck', 'Rubber duck', 5.5, () => G(284, 356, 0, 1, E(0, 4, 16, 10, '#FFD23F') + C(10, -8, 8, '#FFD23F') + P('M16 -8 L24 -6 L16 -4 Z', '#FF9F1C') + C(12, -10, 1.6, INK) + S('M-8 2 Q-2 6 4 2', '#E0B020', 2))]
  ]);

  /*@@ADD@@*/
  MORE.forEach(c => { delete c.add; });
  const CATEGORIES = FIRST.concat(MORE);

  // for the Photo pictures (twenty-photo.js), which put photos where these pictures put things
  const SHARED = { PIZZA_SPOTS, PIZZA_TOPS, BURGER: BURGER.map(l => l.id) };
  const api = { CATEGORIES, SEASONS, SHARED, shade };
  if(typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TwentyArt = api;
})(typeof window !== 'undefined' ? window : globalThis);
