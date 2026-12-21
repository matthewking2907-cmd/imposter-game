// The $20 Challenge: the categories, their pictures and the bidding rules. No page code here, so the tests can run it
// in Node. Every item is drawn to fit its category, so any mix of won items makes one proper picture.
(function(root){
  'use strict';
  const START = 20;   // each player's money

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
  const PIZZA_TOPS = ['pepperoni', 'mushroom', 'pineapple', 'olive', 'pepper', 'sweetcorn', 'basil', 'worms', 'sprinkles'];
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
    basil: () => '<path d="M-15 0 Q0 -13 15 0 Q0 13 -15 0 Z" fill="#2F9B47"/><path d="M-12 0 L12 0" stroke="#1F7A34" stroke-width="2" stroke-linecap="round"/>',
    worms: () => '<path d="M-17 4 Q-9 -9 0 1" fill="none" stroke="#FF4D6D" stroke-width="7" stroke-linecap="round"/><path d="M0 1 Q9 11 17 -3" fill="none" stroke="#FFD23F" stroke-width="7" stroke-linecap="round"/>',
    sprinkles: (k) => [[-9, -6, 30], [6, -9, -40], [-3, 6, 80], [10, 5, 10], [-12, 8, -20]].map((s, i) =>
      at(s[0], s[1], s[2], '<rect x="-4.5" y="-1.8" width="9" height="3.6" rx="1.8" fill="' + SPRINKLE[(i + k) % SPRINKLE.length] + '"/>')).join('')
  };
  function drawPizza(owned){
    let b = '<circle cx="200" cy="200" r="194" fill="#C68A4E"/><circle cx="200" cy="200" r="186" fill="none" stroke="#D69C60" stroke-width="5"/>' +
      '<circle cx="200" cy="200" r="174" fill="#E5A04B"/><circle cx="200" cy="200" r="164" fill="none" stroke="#F2BD6E" stroke-width="7"/>' +
      '<path d="' + wobble(200, 200, 150, 9, 5) + '" fill="#D8432C"/>';
    if(has(owned, 'cheese')) b += '<path d="' + wobble(200, 200, 142, 13, 7) + '" fill="#FFD866"/>' +
      [[150, 150, 12], [250, 170, 9], [180, 260, 14], [265, 245, 10], [130, 215, 8], [215, 120, 8]].map(c => '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="#FFE7A0"/>').join('') +
      [[230, 215, 7], [160, 190, 6], [205, 290, 6]].map(c => '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="#F2B84B"/>').join('');
    PIZZA_SPOTS.forEach((p, i) => {
      const top = PIZZA_TOPS[i % PIZZA_TOPS.length];
      if(has(owned, top)) b += at(p[0], p[1], p[2], pizzaTop[top](i));
    });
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
  function patty(y, h){
    return '<rect x="68" y="' + y + '" width="264" height="' + h + '" rx="16" fill="#6E3B1F"/>' +
      '<path d="M84 ' + (y + 9) + ' Q200 ' + (y + 3) + ' 316 ' + (y + 9) + '" fill="none" stroke="#8A4C2A" stroke-width="4" stroke-linecap="round"/>' +
      [100, 150, 205, 255, 300].map((x, i) => '<circle cx="' + x + '" cy="' + (y + h - 10 - (i % 2) * 6) + '" r="3.5" fill="#53290F"/>').join('');
  }
  const BURGER = [
    { id: 'base-bun', h: 38, draw: y => '<path d="M76 ' + y + ' L324 ' + y + ' L324 ' + (y + 24) + ' Q324 ' + (y + 38) + ' 310 ' + (y + 38) + ' L90 ' + (y + 38) + ' Q76 ' + (y + 38) + ' 76 ' + (y + 24) + ' Z" fill="' + BUN + '"/>' +
      '<rect x="76" y="' + y + '" width="248" height="7" fill="' + BUN_LIGHT + '"/>' },
    { id: 'base-patty', h: 34, draw: y => patty(y, 34) },
    { id: 'cheese', h: 8, draw: y => '<path d="M66 ' + y + ' L334 ' + y + ' L334 ' + (y + 8) + ' L322 ' + (y + 8) + ' L316 ' + (y + 26) + ' L308 ' + (y + 8) + ' L210 ' + (y + 8) + ' L200 ' + (y + 22) + ' L190 ' + (y + 8) + ' L94 ' + (y + 8) + ' L86 ' + (y + 28) + ' L78 ' + (y + 8) + ' L66 ' + (y + 8) + ' Z" fill="#FFC632" stroke="#F0B020" stroke-width="2" stroke-linejoin="round"/>' },
    { id: 'patty2', h: 34, draw: y => patty(y, 34) },
    { id: 'bacon', h: 14, draw: y => '<path d="M58 ' + (y + 4) + ' Q100 ' + (y - 4) + ' 140 ' + (y + 4) + ' T220 ' + (y + 4) + ' T300 ' + (y + 4) + ' T342 ' + (y + 2) + ' L342 ' + (y + 14) + ' Q300 ' + (y + 6) + ' 260 ' + (y + 14) + ' T180 ' + (y + 14) + ' T100 ' + (y + 14) + ' T58 ' + (y + 14) + ' Z" fill="#C9573F"/>' +
      '<path d="M62 ' + (y + 8) + ' Q100 ' + (y + 1) + ' 140 ' + (y + 8) + ' T220 ' + (y + 8) + ' T300 ' + (y + 8) + ' T338 ' + (y + 7) + '" fill="none" stroke="#F2A58E" stroke-width="3"/>' },
    { id: 'egg', h: 16, draw: y => '<path d="M54 ' + (y + 12) + ' C60 ' + (y - 2) + ' 120 ' + (y + 2) + ' 200 ' + (y + 1) + ' C280 ' + y + ' 345 ' + (y - 3) + ' 348 ' + (y + 12) + ' C330 ' + (y + 18) + ' 70 ' + (y + 19) + ' 54 ' + (y + 12) + ' Z" fill="#FFFFFF" stroke="#EDE6DA" stroke-width="2"/>' +
      '<ellipse cx="212" cy="' + (y + 8) + '" rx="30" ry="9" fill="#FFB627"/><ellipse cx="204" cy="' + (y + 5) + '" rx="9" ry="3" fill="#FFD27A"/>' },
    { id: 'onion', h: 16, draw: y => '<rect x="74" y="' + (y + 3) + '" width="252" height="10" rx="5" fill="#F0C97A"/>' +
      [[70, -8], [330, 8], [140, 0], [260, 0]].map(o => '<ellipse cx="' + o[0] + '" cy="' + (y + 8) + '" rx="' + (o[1] ? 24 : 30) + '" ry="8" fill="none" stroke="#DFA34A" stroke-width="8" transform="rotate(' + o[1] + ' ' + o[0] + ' ' + (y + 8) + ')"/>').join('') },
    { id: 'tomato', h: 14, draw: y => '<rect x="84" y="' + y + '" width="232" height="14" rx="7" fill="#E8453C"/>' +
      [112, 160, 208, 256, 296].map(x => '<ellipse cx="' + x + '" cy="' + (y + 7) + '" rx="6" ry="3" fill="#FF9A8A"/>').join('') },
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
    const parts = layers.map(l => { y -= l.h; return l.draw(y); });
    stack = parts.join('');
    if(flag) stack += '<path d="M200 ' + (y - 52) + ' L200 ' + (y + 26) + '" stroke="#C9A27A" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M202 ' + (y - 52) + ' L246 ' + (y - 40) + ' L202 ' + (y - 26) + ' Z" fill="#E63946" stroke="#C42634" stroke-width="2" stroke-linejoin="round"/>';
    const shift = fries ? -26 : 0;
    let b = '<ellipse cx="200" cy="350" rx="176" ry="22" fill="#FFFFFF" stroke="#CFD8E6" stroke-width="3"/>' +
      '<g transform="translate(' + shift + ' 0) translate(200 ' + bottom + ') scale(' + f(s * 100) / 100 + ') translate(-200 -' + bottom + ')">' + stack + '</g>';
    if(fries) b += [[318, 250, -8], [330, 240, 4], [342, 246, 10], [354, 256, 16], [324, 262, -2], [348, 262, 8]].map(p => '<rect x="' + (p[0] - 5) + '" y="' + p[1] + '" width="10" height="64" rx="3" fill="#FFD54A" stroke="#E9B52A" stroke-width="2" transform="rotate(' + p[2] + ' ' + p[0] + ' ' + (p[1] + 64) + ')"/>').join('') +
      '<path d="M302 284 L374 284 L364 360 L312 360 Z" fill="#E63946"/><path d="M308 300 L368 300" stroke="#FFFFFF" stroke-width="5"/><circle cx="338" cy="328" r="11" fill="#FFC23D"/>';
    return svg('#DDEFFF', b);
  }

  // ---------- monster, from the front: every add-on has its own place, so any mix fits
  function drawMonster(owned, opts){
    const c = (opts && opts.tint) || '#4CC3A5', dark = shade(c, -0.3), light = shade(c, 0.45);
    const h = id => has(owned, id);
    let b = '';
    if(h('wings')) b += [1, -1].map(m => '<g transform="translate(200 0) scale(' + m + ' 1) translate(-200 0)"><path d="M112 190 C80 140 40 120 18 118 C30 150 22 180 30 205 C44 196 58 200 62 214 C72 204 88 208 92 222 C98 214 106 214 112 222 Z" fill="#4B3A72"/>' +
      '<path d="M108 192 C80 160 52 140 26 124 M104 200 L50 206 M106 208 L78 216" fill="none" stroke="#6E5BA0" stroke-width="3" stroke-linecap="round"/></g>').join('');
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
    // the face
    b += [165, 235].map(x => '<circle cx="' + x + '" cy="200" r="24" fill="#FFFFFF"/><circle cx="' + (x + 3) + '" cy="204" r="11" fill="#1B2541"/><circle cx="' + (x + 7) + '" cy="199" r="4" fill="#FFFFFF"/>').join('');
    if(h('eye3')) b += '<circle cx="200" cy="146" r="18" fill="#FFFFFF"/><circle cx="200" cy="149" r="8.5" fill="#1B2541"/><circle cx="203" cy="145" r="3" fill="#FFFFFF"/>';
    if(h('glasses')) b += '<rect x="132" y="182" width="64" height="40" rx="14" fill="#1B2541"/><rect x="204" y="182" width="64" height="40" rx="14" fill="#1B2541"/>' +
      '<path d="M196 196 L204 196" stroke="#1B2541" stroke-width="6"/><path d="M144 192 L160 192 M216 192 L232 192" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity=".7"/>' +
      '<path d="M132 194 L88 186 M268 194 L312 186" stroke="#1B2541" stroke-width="6" stroke-linecap="round"/>';
    b += '<path d="M162 258 Q200 290 238 258" fill="none" stroke="#1B2541" stroke-width="7" stroke-linecap="round"/>';
    if(h('fangs')) b += '<path d="M176 268 L184 288 L192 272 Z M208 272 L216 288 L224 268 Z" fill="#FFFFFF" stroke="#1B2541" stroke-width="2.5" stroke-linejoin="round"/>';
    if(h('crown')) b += '<path d="M156 116 L150 70 L176 92 L200 62 L224 92 L250 70 L244 116 Z" fill="#FFC23D" stroke="#E0A21C" stroke-width="4" stroke-linejoin="round"/>' +
      '<circle cx="200" cy="100" r="7" fill="#E63946"/><circle cx="172" cy="106" r="5" fill="#4DA3FF"/><circle cx="228" cy="106" r="5" fill="#4DA3FF"/>';
    return svg('#EAF6EE', b);
  }

  // ---------- ice cream: scoops stack up, toppings sit on whichever scoop is on top
  const SCOOPS = [['choc', '#7B4A2E', '#94603F'], ['strawberry', '#FF9EB5', '#FFC2D1'], ['mint', '#A8E6CF', '#C9F2E2']];
  function scoopPath(cx, cy, r){
    return 'M' + f(cx - r) + ' ' + f(cy) + ' C' + f(cx - r) + ' ' + f(cy - 1.32 * r) + ' ' + f(cx + r) + ' ' + f(cy - 1.32 * r) + ' ' + f(cx + r) + ' ' + f(cy) +
      ' Q' + f(cx + r * 0.85) + ' ' + f(cy + r * 0.5) + ' ' + f(cx + r * 0.55) + ' ' + f(cy + r * 0.3) + ' Q' + f(cx + r * 0.38) + ' ' + f(cy + r * 0.62) + ' ' + f(cx + r * 0.1) + ' ' + f(cy + r * 0.32) +
      ' Q' + f(cx - r * 0.18) + ' ' + f(cy + r * 0.52) + ' ' + f(cx - r * 0.42) + ' ' + f(cy + r * 0.3) + ' Q' + f(cx - r * 0.8) + ' ' + f(cy + r * 0.55) + ' ' + f(cx - r) + ' ' + f(cy) + ' Z';
  }
  function drawIceCream(owned){
    const h = id => has(owned, id);
    const scoops = [['vanilla', '#FFF2CF', '#FFFAEA']].concat(SCOOPS.filter(s => h(s[0])));
    const pos = scoops.map((s, i) => ({ cx: 200 + (i % 2 ? 5 : -3) * (i ? 1 : 0), cy: 224 - i * 54, r: i ? 58 : 66, col: s[1], hi: s[2], id: s[0] }));
    const top = pos[pos.length - 1], need = top.cy - top.r - (h('umbrella') ? 92 : h('cherry') || h('wafer') || h('flake') ? 56 : 8);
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
    if(h('flake')) behind += at(top.cx + 30, top.cy - top.r + 6, 20, '<rect x="-10" y="-50" width="20" height="74" rx="5" fill="#8B5A2B"/><path d="M-10 -40 L10 -34 M-10 -24 L10 -18 M-10 -8 L10 -2 M-10 8 L10 14" stroke="#6B4220" stroke-width="2.5"/>');
    let body = '';
    pos.forEach((p, i) => {
      if(i === pos.length - 1) body += behind;
      body += '<path d="' + scoopPath(p.cx, p.cy, p.r) + '" fill="' + p.col + '"/><path d="M' + f(p.cx - p.r * 0.62) + ' ' + f(p.cy - p.r * 0.5) + ' Q' + f(p.cx - p.r * 0.4) + ' ' + f(p.cy - p.r * 0.86) + ' ' + f(p.cx) + ' ' + f(p.cy - p.r * 0.92) + '" fill="none" stroke="' + p.hi + '" stroke-width="7" stroke-linecap="round"/>';
      if(p.id === 'mint') body += [[-30, -20, 20], [14, -36, -30], [26, -6, 60], [-8, 4, 0], [-40, 6, -50], [36, -28, 10]].map(c => at(p.cx + c[0], p.cy + c[1], c[2], '<rect x="-4" y="-2.5" width="8" height="5" rx="1.5" fill="#4A2C1A"/>')).join('');
      if(h('sprinkles')) body += [[-34, -30], [-12, -44], [12, -46], [32, -34], [-22, -12], [4, -22], [26, -14], [42, -10], [-44, -8]].map((c, k) => at(p.cx + c[0], p.cy + c[1], (k * 47 + i * 30) % 180, '<rect x="-4.5" y="-1.8" width="9" height="3.6" rx="1.8" fill="' + SPRINKLE[(k + i) % SPRINKLE.length] + '"/>')).join('');
    });
    if(h('sauce')) body += '<path d="M' + f(top.cx - top.r * 0.96) + ' ' + f(top.cy - top.r * 0.32) + ' C' + f(top.cx - top.r * 0.9) + ' ' + f(top.cy - top.r * 1.3) + ' ' + f(top.cx + top.r * 0.9) + ' ' + f(top.cy - top.r * 1.3) + ' ' + f(top.cx + top.r * 0.96) + ' ' + f(top.cy - top.r * 0.32) +
      ' Q' + f(top.cx + top.r * 0.86) + ' ' + f(top.cy + 6) + ' ' + f(top.cx + top.r * 0.72) + ' ' + f(top.cy - top.r * 0.2) + ' Q' + f(top.cx + top.r * 0.5) + ' ' + f(top.cy - top.r * 0.3) + ' ' + f(top.cx + top.r * 0.32) + ' ' + f(top.cy - top.r * 0.22) +
      ' Q' + f(top.cx + top.r * 0.2) + ' ' + f(top.cy + top.r * 0.35) + ' ' + f(top.cx + top.r * 0.02) + ' ' + f(top.cy - top.r * 0.18) + ' Q' + f(top.cx - top.r * 0.3) + ' ' + f(top.cy - top.r * 0.34) + ' ' + f(top.cx - top.r * 0.5) + ' ' + f(top.cy - top.r * 0.22) +
      ' Q' + f(top.cx - top.r * 0.66) + ' ' + f(top.cy + top.r * 0.2) + ' ' + f(top.cx - top.r * 0.8) + ' ' + f(top.cy - top.r * 0.22) + ' Z" fill="#5A2E17"/>';
    if(h('bears')) body += [[pos[0].cx - 58, pos[0].cy + 2, '#FF4D6D', -16], [pos[0].cx + 56, pos[0].cy - 4, '#7ED957', 14], [top.cx + (pos.length > 1 ? -50 : 34), top.cy - (pos.length > 1 ? 10 : 46), '#FF9F1C', pos.length > 1 ? -10 : 18]].map(g => at(g[0], g[1], g[3],
      '<circle cx="-7" cy="-16" r="5" fill="' + g[2] + '"/><circle cx="7" cy="-16" r="5" fill="' + g[2] + '"/><circle cy="-10" r="9" fill="' + g[2] + '"/><ellipse cy="6" rx="10" ry="12" fill="' + g[2] + '"/><circle cx="-3" cy="-11" r="1.6" fill="#1B2541"/><circle cx="3" cy="-11" r="1.6" fill="#1B2541"/><ellipse cx="-3" cy="2" rx="3" ry="2" fill="#FFFFFF" opacity=".5"/>')).join('');
    if(h('cherry')) body += '<path d="M' + (top.cx + 6) + ' ' + f(top.cy - top.r * 0.98 - 22) + ' Q' + (top.cx + 12) + ' ' + f(top.cy - top.r - 44) + ' ' + (top.cx + 28) + ' ' + f(top.cy - top.r - 50) + '" fill="none" stroke="#4D7A2A" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="' + (top.cx + 4) + '" cy="' + f(top.cy - top.r * 0.98 - 8) + '" r="17" fill="#E0202F"/><circle cx="' + (top.cx - 2) + '" cy="' + f(top.cy - top.r * 0.98 - 14) + '" r="5" fill="#FF7A84"/>';
    return svg('#FFE6EE', cone.replace(/^/, '<g transform="translate(200 ' + bottom + ') scale(' + f(s * 100) / 100 + ') translate(-200 -' + bottom + ')">') + body + '</g>');
  }

  // ---------- the categories. items: what's bid for, in the order they're listed after the game.
  const CATEGORIES = [
    { id: 'pizza', name: 'pizza', emoji: '🍕', draw: drawPizza, items: [['cheese', 'Melty cheese'], ['pepperoni', 'Pepperoni'], ['mushroom', 'Mushrooms'], ['pineapple', 'Pineapple'],
      ['olive', 'Olives'], ['pepper', 'Green peppers'], ['sweetcorn', 'Sweetcorn'], ['basil', 'Basil leaves'], ['worms', 'Gummy worms'], ['sprinkles', 'Sprinkles']] },
    { id: 'burger', name: 'burger', emoji: '🍔', draw: drawBurger, items: [['cheese', 'Cheese slice'], ['patty2', 'Extra burger'], ['bacon', 'Bacon'], ['egg', 'Fried egg'],
      ['onion', 'Onion rings'], ['tomato', 'Tomato'], ['pickles', 'Pickles'], ['lettuce', 'Lettuce'], ['flag', 'Flag on top'], ['fries', 'Chips on the side']] },
    { id: 'monster', name: 'monster', emoji: '👾', draw: drawMonster, items: [['horns', 'Horns'], ['wings', 'Bat wings'], ['eye3', 'A third eye'], ['tentacles', 'Tentacle arms'],
      ['tail', 'Spiky tail'], ['crown', 'Crown'], ['glasses', 'Sunglasses'], ['fangs', 'Fangs'], ['spots', 'Spots'], ['skates', 'Roller skates']] },
    { id: 'icecream', name: 'ice cream', an: true, emoji: '🍦', draw: drawIceCream, items: [['choc', 'Chocolate scoop'], ['strawberry', 'Strawberry scoop'], ['mint', 'Mint choc chip scoop'],
      ['sauce', 'Chocolate sauce'], ['sprinkles', 'Sprinkles'], ['cherry', 'Cherry on top'], ['wafer', 'Wafer'], ['flake', 'Chocolate flake'], ['bears', 'Gummy bears'], ['umbrella', 'Paper umbrella']] }
  ].map(c => Object.assign(c, { items: c.items.map(i => ({ id: i[0], name: i[1] })) }));
  const byId = id => CATEGORIES.find(c => c.id === id);
  const buildA = c => 'Build ' + (c.an ? 'an ' : 'a ') + c.name;   // "Build a pizza", "Build an ice cream"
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

  const api = { START, CATEGORIES, byId, buildA, itemName, newGame, options, act, next, shade };
  if(typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Twenty = api;
})(typeof window !== 'undefined' ? window : globalThis);
