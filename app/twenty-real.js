// The $20 Challenge's "Real" pictures, for older players: the same challenges and items as twenty-art.js (the "Fun" ones),
// drawn with depth: light from the top left, gradients, soft shadows and a little perspective. No page code here.
// REAL[id](owned, { tint }) returns one SVG picture, like a category's draw().
(function(root){
  'use strict';
  const f = n => Math.round(n * 10) / 10;
  function seeded(seed){ let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shade(hex, amount){ const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255];
    return '#' + c.map(v => { const w = amount > 0 ? v + (255 - v) * amount : v * (1 + amount); return Math.round(w).toString(16).padStart(2, '0'); }).join('').toUpperCase(); }
  const attrs = o => Object.keys(o).map(k => o[k] === undefined ? '' : ' ' + k.replace(/_/g, '-') + '="' + (typeof o[k] === 'number' ? f(o[k]) : o[k]) + '"').join('');
  const R = (x, y, w, h, fill, o) => '<rect' + attrs(Object.assign({ x, y, width: w, height: h, fill }, o)) + '/>';
  const C = (cx, cy, r, fill, o) => '<circle' + attrs(Object.assign({ cx, cy, r, fill }, o)) + '/>';
  const E = (cx, cy, rx, ry, fill, o) => '<ellipse' + attrs(Object.assign({ cx, cy, rx, ry, fill }, o)) + '/>';
  const P = (d, fill, o) => '<path' + attrs(Object.assign({ d, fill }, o)) + '/>';
  const S = (d, stroke, w, o) => '<path' + attrs(Object.assign({ d, fill: 'none', stroke, stroke_width: w, stroke_linecap: 'round', stroke_linejoin: 'round' }, o)) + '/>';
  const G = (x, y, rot, sc, ...parts) => '<g transform="translate(' + f(x) + ' ' + f(y) + ')' + (rot ? ' rotate(' + f(rot) + ')' : '') + (sc && sc !== 1 ? ' scale(' + sc + ')' : '') + '">' + parts.join('') + '</g>';
  const T = (x, y, size, fill, text, o) => '<text' + attrs(Object.assign({ x, y, 'text-anchor': 'middle', font_family: 'Nunito, Arial, sans-serif', font_weight: 900, font_size: size, fill }, o)) + '>' + text + '</text>';
  const BLUR = n => 'url(#b' + n + ')';

  // gradients collected per picture; ids carry the player's colour when they use it
  function defs(){
    const all = {};
    const stops = st => st.map(s => '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] !== undefined ? ' stop-opacity="' + s[2] + '"' : '') + '/>').join('');
    return {
      lin(id, x1, y1, x2, y2, st){ all[id] = '<linearGradient id="' + id + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '">' + stops(st) + '</linearGradient>'; return 'url(#' + id + ')'; },
      rad(id, cx, cy, r, st){ all[id] = '<radialGradient id="' + id + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '">' + stops(st) + '</radialGradient>'; return 'url(#' + id + ')'; },
      raw(id, s){ all[id] = s; return 'url(#' + id + ')'; },
      out: () => '<defs>' + Object.keys(all).map(k => all[k]).join('') +
        '<filter id="ds" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="2" dy="3.5" stdDeviation="2.5" flood-color="#0A0A14" flood-opacity="0.38"/></filter>' +
        '<filter id="ds1" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="1" dy="2" stdDeviation="1.2" flood-color="#1A0A00" flood-opacity="0.45"/></filter>' +
        [1, 2, 4, 8].map(n => '<filter id="b' + n + '" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="' + n + '"/></filter>').join('') + '</defs>'
    };
  }
  // materials: a colour with light on it. V: lit from above. H: a rounded side (a cylinder). B: a ball.
  const key = c => c.slice(1).toUpperCase();
  function mat(d, o){
    o.d = d;
    o.V = (c, k) => d.lin('mV' + key(c) + (k ? Math.round(k * 100) : ''), 0, 0, 0, 1, [[0, shade(c, k || 0.3)], [1, shade(c, -(k || 0.3))]]);
    o.H = c => d.lin('mH' + key(c), 0, 0, 1, 0, [[0, shade(c, -0.35)], [0.35, shade(c, 0.25)], [0.7, c], [1, shade(c, -0.4)]]);
    o.B = c => d.rad('mB' + key(c), 0.35, 0.3, 0.75, [[0, shade(c, 0.5)], [0.55, c], [1, shade(c, -0.45)]]);
    o.sh = (cx, cy, rx, ry, op) => E(cx, cy, rx, ry, '#000000', { opacity: op || 0.35, filter: BLUR(3) });   // a soft shadow on the ground
    return o;
  }
  const svg = (d, body) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><clipPath id="frame"><rect width="400" height="400" rx="32"/></clipPath>' + d.out() + '<g clip-path="url(#frame)">' + body + '</g></svg>';

  /* A scene, as in the game: back, items behind (z < 0), base, items in front. Items: [id, z, draw(o)]; those near the
     front (z > -5) cast a soft shadow on what's behind them. o: { t (tint), k (tint key), d (defs), h(id) } */
  function scene(c){
    return (owned, opts) => {
      const t = (opts && opts.tint) || '#4CC3A5', d = defs();
      const o = mat(d, { t, k: t.slice(1), h: id => owned.indexOf(id) >= 0 });
      const on = c.items.filter(i => o.h(i[0])).sort((a, b) => a[1] - b[1]);
      const draw = i => { const s = i[2](o); return i[1] > -5 ? '<g filter="url(#ds)">' + s + '</g>' : s; };
      return svg(d, c.back(o) + on.filter(i => i[1] < 0).map(draw).join('') + c.base(o) + on.filter(i => i[1] >= 0).map(draw).join(''));
    };
  }

  // ======================================== pizza: on a board, seen from a little above
  const SPOTS = (() => { const r = seeded(11), pts = [];
    for(let tries = 0; pts.length < 54 && tries < 40000; tries++){ const a = r() * Math.PI * 2, dd = Math.sqrt(r()) * 122, x = 200 + Math.cos(a) * dd, y = 200 + Math.sin(a) * dd;
      if(pts.every(p => (p[0] - x) ** 2 + (p[1] - y) ** 2 > 27 * 27)) pts.push([x, y, Math.floor(r() * 360)]); }
    return pts; })();
  const TILT = 0.6, CY = 212;
  const flat = (x, y, rot, inner) => '<g transform="translate(' + f(x) + ' ' + f(CY + (y - 200) * TILT) + ') scale(1 ' + TILT + ') rotate(' + rot + ')">' + inner + '</g>';
  const upright = (x, y, inner) => G(x, CY + (y - 200) * TILT, 0, 1, inner);
  function wobble(cx, cy, r, waves, depth){ let s = ''; for(let i = 0; i <= 72; i++){ const a = i / 72 * Math.PI * 2, rr = r + Math.sin(a * waves) * depth; s += (i ? 'L' : 'M') + f(cx + Math.cos(a) * rr) + ' ' + f(cy + Math.sin(a) * rr); } return s + 'Z'; }
  const TOPS = ['pepperoni', 'ham', 'sausage', 'meatballs', 'chicken', 'mushroom', 'pineapple', 'olive', 'pepper', 'onion', 'tomato', 'jalapeno', 'sweetcorn', 'basil', 'worms', 'sprinkles', 'sprouts'];
  const SPR = ['#E8434F', '#3D8BF2', '#F7C531', '#5CC25A', '#FFFFFF', '#A774E8'];
  const top = {
    pepperoni: d => C(1.5, 3, 15.5, '#5E1209') + C(0, 0, 15.5, d.rad('pzPep', 0.42, 0.38, 0.62, [[0, '#D9573A'], [0.7, '#B3321F'], [1, '#7A180C']])) + C(-5, -4, 2.6, '#8A1A0E', { opacity: 0.7 }) + C(6, 3, 3, '#8A1A0E', { opacity: 0.7 }) + C(-1, 8, 2, '#8A1A0E', { opacity: 0.7 }) + E(-6, -8, 5, 3, '#FFFFFF', { opacity: 0.2 }),
    ham: d => P('M-12 -9 L10 -11 L13 8 L-10 10 Z', d.rad('pzHam', 0.4, 0.4, 0.7, [[0, '#F8C4C0'], [1, '#D7807F']])) + S('M-6 -4 Q0 -6 6 -3', '#FCE1DE', 2, { opacity: 0.8 }),
    sausage: d => C(1, 2, 11, '#4E230E') + C(0, 0, 11, d.rad('pzSau', 0.4, 0.4, 0.65, [[0, '#C27A4E'], [1, '#713519']])) + [[-4, -3], [3, -5], [4, 3], [-3, 4]].map(p => C(p[0], p[1], 1.3, '#E2B48C')).join(''),
    chicken: d => P('M-12 -5 Q-6 -12 5 -10 Q14 -7 12 3 Q9 11 -1 10 Q-13 8 -12 -5 Z', d.rad('pzChk', 0.4, 0.35, 0.7, [[0, '#F7E2BC'], [1, '#C38E52']])) + S('M-6 -4 L4 -6 M-6 2 L5 0', '#8C5A28', 1.8, { opacity: 0.55 }),
    mushroom: d => P('M-15 3 C-15 -15 15 -15 15 3 L5 3 L5 13 Q0 16 -5 13 L-5 3 Z', d.lin('pzMush', 0, 0, 0, 1, [[0, '#F6EEE2'], [1, '#C9B293']]), { stroke: '#8E7658', stroke_width: 1.5 }) + S('M-10 0 L-6 -8 M-3 0 L-1 -10 M4 0 L4 -10 M10 0 L7 -8', '#A68D6C', 1, { opacity: 0.7 }),
    pineapple: d => P('M-13 -9 L13 -9 L0 13 Z', d.lin('pzPine', 0, 0, 0, 1, [[0, '#FFE78F'], [1, '#E3A51E']]), { stroke: '#D19417', stroke_width: 2, stroke_linejoin: 'round' }) + S('M-6 -5 L0 6 L6 -5', '#F0BE3A', 1.4),
    olive: () => C(0, 0, 8.5, 'none', { stroke: '#231C28', stroke_width: 6 }) + S('M-7 -4 A8 8 0 0 1 -2 -8', '#7A6E8A', 1.6),
    pepper: () => S('M-14 6 Q0 -14 14 6', '#2A7A33', 7) + S('M-10 2 Q0 -10 10 2', '#8ED07E', 1.6, { opacity: 0.7 }),
    onion: () => S('M-13 5 Q0 -15 13 5', '#7E356F', 5) + S('M-13 5 Q0 -15 13 5', '#E7BFE0', 1.4, { opacity: 0.8 }) + S('M-7 5 Q0 -5 7 5', '#B06CA3', 3),
    tomato: d => C(0, 0, 11, d.rad('pzTom', 0.4, 0.4, 0.65, [[0, '#F0614A'], [1, '#B3261A']])) + C(0, 0, 6.5, '#F28A72') + [[-2, -2], [2.5, 2], [-1, 3]].map(p => C(p[0], p[1], 1.4, '#F7E3A0')).join(''),
    meatballs: d => C(0, 0, 11, d.rad('pzMeat', 0.35, 0.3, 0.7, [[0, '#B07A52'], [0.6, '#7A4A2E'], [1, '#4A2A18']])) + C(-3, -4, 1.6, '#C9956A', { opacity: 0.8 }) + C(4, 3, 1.2, '#3E2214'),
    jalapeno: () => C(0, 0, 9, '#2C6E22') + C(0, 0, 6, '#9CCB68') + C(0, 0, 3, '#D9E9B8') + [[-2, -1], [2, 1]].map(p => C(p[0], p[1], 1.2, '#F2EEC6')).join(''),
    sweetcorn: d => [[-8, 2], [0, -5], [7, 4]].map(p => R(p[0] - 4, p[1] - 4.5, 8, 9, d.lin('pzCorn', 0, 0, 1, 1, [[0, '#FFF0A0'], [1, '#E8B41E']]), { rx: 3.5 }) + C(p[0] - 1.5, p[1] - 2, 1.3, '#FFFFFF', { opacity: 0.6 })).join(''),
    basil: d => P('M-15 0 Q0 -14 15 0 Q0 14 -15 0 Z', d.lin('pzBasil', 0, 0, 1, 1, [[0, '#4DAA52'], [1, '#1D5E25']])) + S('M-12 0 L12 0 M-4 0 L0 -5 M4 0 L7 -4', '#7FCB7C', 1.2, { opacity: 0.7 }),
    worms: () => S('M-17 4 Q-9 -9 0 1', '#E8434F', 7, { opacity: 0.85 }) + S('M0 1 Q9 11 17 -3', '#F7C531', 7, { opacity: 0.85 }) + S('M-14 0 Q-9 -6 -4 -2 M3 3 Q9 8 14 -1', '#FFFFFF', 1.4, { opacity: 0.5 }),
    sprinkles: (d, k) => [[-9, -6, 30], [6, -9, -40], [-3, 6, 80], [10, 5, 10], [-12, 8, -20]].map((s, i) => G(s[0], s[1], s[2], 1, R(-4.5, -1.8, 9, 3.6, SPR[(i + k) % SPR.length], { rx: 1.8 }) + R(-3, -1.4, 5, 1, '#FFFFFF', { opacity: 0.5, rx: 0.5 }))).join('')
  };
  const pizza = (owned, opts) => {
    const d = defs(), h = id => owned.indexOf(id) >= 0;
    let s = R(0, 0, 400, 400, d.lin('pzTable', 0, 0, 0, 1, [[0, '#6E4426'], [1, '#3E2414']])) +
      [30, 80, 130, 190, 250, 310, 370].map(y => S('M-10 ' + y + ' Q110 ' + (y + 10) + ' 200 ' + (y - 4) + ' T410 ' + (y + 6), '#2A160A', 2.5, { opacity: 0.3 })).join('') +
      E(210, 250, 192, 122, '#000000', { opacity: 0.55, filter: BLUR(8) }) + E(200, 236, 190, 120, '#7A4C24') + E(200, 226, 190, 120, d.rad('pzBoard', 0.42, 0.35, 0.75, [[0, '#E3B479'], [1, '#A8723C']])) +
      S('M40 200 Q120 170 200 172 M300 300 Q340 280 370 250', '#C08A50', 2, { opacity: 0.5 });
    let pz = C(200, 216, 172, '#7E3F15') + C(200, 200, 172, d.rad('pzCrust', 0.5, 0.5, 0.5, [[0.8, '#E9B567'], [0.9, '#D99142'], [1, '#A45F22']])) +
      [[60, 140], [110, 52], [300, 60], [350, 210], [290, 340], [120, 346], [44, 250]].map(p => E(p[0], p[1], 10, 5, '#8A4512', { opacity: 0.35, transform: 'rotate(' + p[0] + ' ' + p[0] + ' ' + p[1] + ')' })).join('') +
      P(wobble(200, 200, 148, 9, 4), d.rad('pzSauce', 0.45, 0.45, 0.6, [[0, '#D9502C'], [1, '#9A2812']]));
    pz += P(wobble(200, 200, 142, 13, 7), d.rad('pzCheese', 0.42, 0.4, 0.62, [[0, '#FFEAA6'], [0.7, '#FAD06A'], [1, '#E9AE3E']])) +
      [[150, 150, 12], [250, 170, 9], [180, 260, 14], [265, 245, 10], [130, 215, 8], [215, 120, 8], [96, 180, 7], [300, 210, 8]].map(c => C(c[0], c[1], c[2], '#C47E2A', { opacity: 0.4 })).join('') +
      [[160, 120, 30, 10], [250, 280, 24, 8]].map(c => E(c[0], c[1], c[2], c[3], '#FFFFFF', { opacity: 0.22 })).join('');
    if(h('burnt')) pz += [[118, 110, 34], [292, 266, 38], [258, 92, 22], [104, 286, 26], [322, 166, 20], [40, 170, 26], [356, 290, 22], [210, 26, 24]].map(p =>
      C(p[0], p[1], p[2], d.rad('pzBurnt', 0.5, 0.5, 0.5, [[0, '#120804', 0.95], [0.6, '#2A1408', 0.7], [1, '#3A1E0E', 0]]))).join('');
    s += '<g transform="translate(0 ' + CY + ') scale(1 ' + TILT + ') translate(0 -200)">' + pz + '</g>';
    const tops = TOPS.filter(t => h(t)), n = Math.min(SPOTS.length, tops.length * 7);
    let t = '';
    SPOTS.slice(0, n).forEach((p, i) => { const k = tops[i % tops.length];
      t += k === 'sprouts' ? upright(p[0], p[1], C(0, -6, 12, d.rad('pzSprout', 0.35, 0.3, 0.7, [[0, '#C2E27A'], [1, '#4A8420']])) + S('M-9 -9 Q-2 -2 -6 4 M9 -10 Q2 -4 6 3 M-2 -17 Q2 -8 0 -1', '#3D7218', 1.5, { opacity: 0.6 }))
        : flat(p[0], p[1], p[2], top[k](d, i)); });
    s += '<g filter="url(#ds1)">' + t + '</g>';
    if(h('sock')) s += '<g filter="url(#ds)">' + flat(256, 150, -32, P('M-16 -46 L16 -46 L16 8 Q16 26 36 28 Q54 30 52 46 Q50 62 32 62 L0 62 Q-16 62 -16 42 Z', d.lin('pzSock', 0, 0, 1, 1, [[0, '#F4F3EE'], [1, '#B9BAB2']])) +
      [-40, -34, -28].map(y => S('M-14 ' + y + ' L14 ' + y, '#C9C9C2', 2)).join('') + R(-16, -24, 32, 6, '#3D78C9') + R(-16, -15, 32, 4, '#C8283A') + E(34, 48, 7, 5, '#7A5A3A', { opacity: 0.75 })) + '</g>' +
      '<g filter="' + BLUR(1) + '" opacity="0.55">' + S('M286 96 q-8 -10 0 -20 t0 -20 M304 104 q-8 -10 0 -20 t0 -20 M268 92 q-8 -10 0 -20 t0 -20', '#9BC25A', 4) + '</g>';
    if(h('burnt')) s += '<g filter="' + BLUR(4) + '" opacity="0.5">' + [[110, 120], [290, 250], [240, 70]].map(p => S('M' + p[0] + ' ' + p[1] + ' q-14 -20 0 -40 t0 -40', '#B8B8B8', 12)).join('') + '</g>';
    return svg(d, s);
  };

  // ======================================== race car: side on, on the track
  const BODY = 'M44 296 Q40 270 58 262 L118 250 Q142 214 190 206 L252 206 Q288 210 314 244 L350 252 Q368 258 368 278 L366 296 Q364 308 350 308 L56 308 Q46 308 44 296 Z';
  const wheel = (x, d, rim) => C(x, 300, 30, d.rad('rcTyre', 0.5, 0.5, 0.5, [[0.62, '#2E3036'], [0.9, '#17181B'], [1, '#08080A']])) + rim;
  const plainRim = (x, d) => C(x, 300, 17, d.rad('rcRim', 0.38, 0.34, 0.7, [[0, '#EEF1F5'], [1, '#6E7682']])) +
    [0, 72, 144, 216, 288].map(a => R(-2.5, -16, 5, 13, '#5B626D', { transform: 'translate(' + x + ' 300) rotate(' + a + ')' })).join('') + C(x, 300, 4.5, '#3A3F47');
  const racecar = scene({
    back: o => R(0, 0, 400, 240, o.d.lin('rcSky', 0, 0, 0, 1, [[0, '#6FA8DC'], [1, '#DDEBF6']])) +
      '<g filter="' + BLUR(1) + '">' + P('M0 236 L0 206 Q40 190 80 204 Q120 186 170 200 Q220 184 270 198 Q320 182 360 196 Q384 190 400 198 L400 236 Z', '#7F9C86') + '</g>' +
      R(0, 228, 400, 16, o.d.lin('rcGrass', 0, 0, 0, 1, [[0, '#6FA35A'], [1, '#4C7E3A']])) +
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => R(i * 40, 242, 40, 8, i % 2 ? '#F2F2F2' : '#D32F3A') + R(i * 40, 248, 40, 3, i % 2 ? '#BDBDBD' : '#8E1E26')).join('') +
      R(0, 250, 400, 150, o.d.lin('rcRoad', 0, 0, 0, 1, [[0, '#70747B'], [1, '#2F3237']])) + R(0, 368, 400, 7, '#E8E8E8', { opacity: 0.85, stroke_dasharray: '0' }) +
      [0, 1, 2, 3, 4, 5].map(i => R(i * 80 + 46, 368, 34, 7, '#555A61')).join('') +
      E(206, 334, 176, 13, '#000000', { opacity: 0.6, filter: BLUR(4) }),
    base: o => { const d = o.d, t = o.t;
      return P(BODY, d.lin('rcBody' + o.k, 0, 0, 0, 1, [[0, shade(t, 0.5)], [0.28, shade(t, 0.08)], [0.62, t], [1, shade(t, -0.5)]])) + R(50, 294, 312, 12, shade(t, -0.55), { rx: 5 }) +
        P('M150 250 Q168 220 196 214 L248 214 Q274 218 294 250 Z', d.lin('rcGlass', 0, 0, 1, 1, [[0, '#B5CEE3'], [0.5, '#3E5069'], [1, '#1B2634']])) +
        P('M206 214 L224 214 L198 250 L182 250 Z', '#FFFFFF', { opacity: 0.22 }) + S('M226 214 L230 250', shade(t, -0.35), 4) +
        S('M64 262 Q150 250 200 252 L300 252 Q340 256 358 262', '#FFFFFF', 2.5, { opacity: 0.55 }) + S('M208 256 L206 300', shade(t, -0.55), 1.5, { opacity: 0.7 }) + R(232, 264, 14, 4, shade(t, -0.5), { rx: 2 }) +
        P('M344 256 Q362 260 366 272 L348 270 Z', d.lin('rcLamp', 0, 0, 1, 1, [[0, '#FFFFFF'], [1, '#B9C7D6']])) + R(44, 268, 9, 12, '#B3121F', { rx: 3 }) +
        C(112, 300, 36, '#121317') + C(292, 300, 36, '#121317') + wheel(112, d, plainRim(112, d)) + wheel(292, d, plainRim(292, d));
    },
    items: [
      ['crowd', -9.5, o => P('M96 236 L96 156 L300 156 L300 236 Z', '#8B929C') + P('M84 156 L312 156 L300 138 L96 138 Z', '#5D646E') +
        '<g filter="' + BLUR(1) + '">' + [0, 1, 2].map(r => [0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => C(110 + k * 22 + (r % 2) * 10, 176 + r * 22, 7, ['#E8434F', '#F7C531', '#3D8BF2', '#F2F2F2', '#5CC25A', '#F28C28'][(k + r * 2) % 6]) + C(110 + k * 22 + (r % 2) * 10, 166 + r * 22, 4.5, '#E2B48C')).join('')).join('') + '</g>' +
        R(96, 226, 204, 10, '#6B727C')],
      ['flag', -9, o => R(40, 58, 5, 180, o.d.lin('rcPole', 0, 0, 1, 0, [[0, '#8C939D'], [0.4, '#F0F2F5'], [1, '#6A717B']])) +
        [0, 1, 2, 3].map(r => [0, 1, 2, 3, 4].map(c => R(45 + c * 13, 60 + r * 11 + Math.sin(c) * 3, 13, 11.5, (r + c) % 2 ? '#F4F4F4' : '#16171A')).join('')).join('') +
        R(45, 58, 65, 50, o.d.lin('rcFold', 0, 0, 1, 0, [[0, '#000000', 0], [0.3, '#000000', 0.3], [0.55, '#FFFFFF', 0.2], [0.8, '#000000', 0.3], [1, '#000000', 0.05]]))],
      ['trophy', -8, o => P('M318 226 L378 226 L392 214 L332 214 Z', '#EEF1F5') + R(318, 226, 60, 36, '#C9CFD8') + P('M378 226 L392 214 L392 250 L378 262 Z', '#9EA6B2') +
        G(352, 168, 0, 1, P('M-18 -34 L18 -34 Q18 6 0 10 Q-18 6 -18 -34 Z', o.d.lin('rcGold', 0, 0, 1, 0, [[0, '#9C6A08'], [0.3, '#FFF0A8'], [0.6, '#E8B53A'], [1, '#8C5E06']])) +
          S('M-18 -26 Q-32 -24 -28 -10 Q-24 -2 -14 -4 M18 -26 Q32 -24 28 -10 Q24 -2 14 -4', '#D9A22A', 4) + R(-5, 10, 10, 16, '#C48E1E') + R(-14, 24, 28, 9, o.d.lin('rcGold2', 0, 0, 0, 1, [[0, '#F2C64E'], [1, '#9C6A08']]), { rx: 2 }) + P('M-10 -30 L-4 -30 L-8 0 Z', '#FFFFFF', { opacity: 0.4 }))],
      ['turbo', -3, o => '<g filter="' + BLUR(4) + '">' + E(26, 286, 30, 11, '#FF8A1E', { opacity: 0.8 }) + '</g>' + P('M50 280 Q20 276 -4 286 Q20 296 50 292 Z', o.d.lin('rcFlame', 1, 0, 0, 0, [[0, '#FFF7CF'], [0.35, '#FFC233'], [1, '#E5461A', 0.2]])) + R(44, 279, 12, 14, '#5B626D', { rx: 3 })],
      ['glow', -1, () => '<g filter="' + BLUR(8) + '">' + E(206, 318, 176, 14, '#3BF0FF', { opacity: 0.9 }) + '</g>' + E(206, 314, 150, 4, '#B8FBFF', { opacity: 0.8, filter: BLUR(2) })],
      ['driver', 0.5, o => G(224, 236, 0, 1, C(0, 0, 15, o.d.rad('rcHelm', 0.35, 0.3, 0.7, [[0, '#FFFFFF'], [0.5, '#E63946'], [1, '#7A1018']])) + P('M-2 -6 Q10 -8 15 -2 L14 6 Q4 6 -2 2 Z', '#1B2634') + P('M2 -4 Q9 -6 13 -2', '#9FC3E3', { opacity: 0.6 })) +
        P('M150 250 Q168 220 196 214 L248 214 Q274 218 294 250 Z', '#9CC0DD', { opacity: 0.2 })],
      ['spoiler', 1, o => S('M74 262 L66 214 M96 256 L90 212', '#202227', 6) + P('M36 204 Q72 194 120 200 L118 212 Q74 208 38 214 Z', o.d.lin('rcCarbon', 0, 0, 0, 1, [[0, '#4A4E57'], [0.4, '#22252B'], [1, '#0D0E11']])) + S('M42 205 Q76 198 116 202', '#FFFFFF', 1.4, { opacity: 0.4 })],
      ['stripes', 2, o => '<g clip-path="url(#rcClip)">' + R(30, 266, 350, 9, '#F7F7F7') + R(30, 280, 350, 4, '#F7F7F7') + R(30, 266, 350, 18, o.d.lin('rcStripeSh', 0, 0, 0, 1, [[0, '#FFFFFF', 0], [1, '#000000', 0.25]])) + '</g>' +
        o.d.raw('rcClip', '<clipPath id="rcClip"><path d="' + BODY + '"/></clipPath>').replace(/.*/, '')],
      ['mirrors', 2.5, o => P('M290 236 L304 230 L308 240 L294 244 Z', shade(o.t, -0.2)) + P('M300 232 L306 230 L308 238 L302 240 Z', '#2A3646')],
      ['flames', 3, o => '<g clip-path="url(#rcClip)">' + P('M262 284 Q280 262 300 270 Q306 256 324 260 Q318 270 340 268 Q330 280 358 282 Q330 292 306 288 Q290 298 262 284 Z', o.d.lin('rcFire', 0, 0, 1, 0, [[0, '#E5461A'], [0.5, '#FF9F1C'], [1, '#FFE45C']])) +
        P('M280 282 Q292 272 304 278 Q314 270 330 274 Q316 284 300 284 Z', '#FFF3B0', { opacity: 0.8 }) + '</g>' + o.d.raw('rcClip', '<clipPath id="rcClip"><path d="' + BODY + '"/></clipPath>').replace(/.*/, '')],
      ['number', 3, o => E(166, 274, 17, 18, o.d.rad('rcDisc', 0.4, 0.35, 0.7, [[0, '#FFFFFF'], [1, '#D9DDE3']])) + E(166, 274, 17, 18, 'none', { stroke: '#16171A', stroke_width: 2 }) + T(166, 283, 24, '#16171A', '7')],
      ['rims', 4, o => [112, 292].map(x => C(x, 300, 19, o.d.lin('rcGoldRim', 0, 0, 1, 1, [[0, '#FFF3B0'], [0.5, '#E8B53A'], [1, '#7A560C']])) +
        [0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map(a => R(-1.2, -18, 2.4, 14, '#8C6410', { transform: 'translate(' + x + ' 300) rotate(' + a + ')' })).join('') + C(x, 300, 5, '#FFF3B0') + C(x, 300, 2.5, '#8C6410')).join('')],
      ['headlights', 5, o => P('M366 266 L400 240 L400 306 Z', o.d.lin('rcBeam', 0, 0, 1, 0, [[0, '#FFF8D6', 0.9], [1, '#FFF8D6', 0]]))],
      ['confetti', 6, () => [[140, 60, 0], [200, 110, 1], [260, 40, 0], [300, 100, 0], [120, 140, 1], [170, 30, 0], [230, 150, 0], [350, 60, 1], [90, 30, 0], [330, 130, 0], [60, 120, 1]].map((p, i) =>
        G(p[0], p[1], i * 40, p[2] ? 1.6 : 1, R(-4, -2, 8, 4, ['#E8434F', '#F7C531', '#3D8BF2', '#5CC25A', '#A774E8'][i % 5], p[2] ? { filter: BLUR(1) } : {}))).join('')],
      // bad
      ['learner', 3.5, () => R(80, 252, 22, 22, '#FAFAFA', { rx: 2, stroke: '#C9CED6', stroke_width: 1.5 }) + S('M88 256 L88 269 L97 269', '#D32F3A', 4, { stroke_linecap: 'butt', stroke_linejoin: 'miter' }) + R(84, 249, 14, 4, '#D9C9A0', { opacity: 0.9 })],
      ['mud', 4.5, o => '<g clip-path="url(#rcClip)">' + [[150, 290, 14], [214, 280, 10], [326, 288, 9], [90, 292, 8], [250, 296, 7], [300, 300, 6]].map((p, i) =>
        G(p[0], p[1], i * 50, 1, P('M-' + p[2] + ' 0 Q-' + p[2] + ' -' + p[2] + ' 0 -' + p[2] + ' Q' + p[2] + ' -' + p[2] + ' ' + p[2] + ' 2 Q' + p[2] + ' ' + p[2] + ' 0 ' + p[2] + ' Q-' + p[2] + ' ' + p[2] + ' -' + p[2] + ' 0 Z', o.d.rad('rcMud', 0.4, 0.4, 0.7, [[0, '#8C6A44'], [1, '#4E3A22']])) + C(p[2] + 5, -4, 2.5, '#5E4428'))).join('') + '</g>' +
        o.d.raw('rcClip', '<clipPath id="rcClip"><path d="' + BODY + '"/></clipPath>').replace(/.*/, '')],
      ['flat', 5, o => P('M260 306 Q256 334 292 336 Q328 334 324 306 Q310 320 292 320 Q274 320 260 306 Z', o.d.lin('rcFlat', 0, 0, 0, 1, [[0, '#2E3036'], [1, '#08080A']])) + E(292, 334, 38, 4, '#000000', { opacity: 0.6 }) + S('M272 324 Q276 328 280 324 M304 324 Q308 328 312 324', '#4A4D55', 1.5)]
    ]
  });

  // ======================================== castle: stone, in daylight, with a little perspective
  const stone = d => d.raw('caStone', '<pattern id="caStone" width="24" height="14" patternUnits="userSpaceOnUse"><path d="M0 0.5 H24 M0 7.5 H24 M12 0.5 V7.5 M0.5 7.5 V14" stroke="#2A2620" stroke-opacity="0.16" stroke-width="1"/></pattern>');
  const cyl = (x, w, y1, y2, d) => R(x, y1, w, y2 - y1, d.lin('caCyl', 0, 0, 1, 0, [[0, '#847E72'], [0.35, '#D3CDBF'], [0.7, '#ABA497'], [1, '#6E685E']])) + R(x, y1, w, y2 - y1, stone(d));
  const castle = scene({
    back: o => R(0, 0, 400, 400, o.d.lin('caSky', 0, 0, 0, 1, [[0, '#5E98D2'], [0.7, '#CFE3F3']])) +
      P('M0 268 L60 214 L110 246 L170 196 L230 240 L290 204 L350 236 L400 214 L400 290 L0 290 Z', '#A9BCCF') + P('M0 280 L50 250 L120 270 L190 244 L260 268 L330 250 L400 262 L400 300 L0 300 Z', '#93AABF') +
      P('M0 296 Q100 268 200 288 Q300 266 400 294 L400 400 L0 400 Z', o.d.lin('caHill', 0, 0, 0, 1, [[0, '#86B562'], [1, '#3F6E2A']])) +
      P('M182 338 L226 338 L276 400 L132 400 Z', o.d.lin('caPath', 0, 0, 0, 1, [[0, '#B89F74'], [1, '#86704C']])),
    base: o => { const d = o.d;
      return P('M262 170 L294 156 L294 324 L262 338 Z', d.lin('caSide', 0, 0, 0, 1, [[0, '#8A8478'], [1, '#6A655C']])) + P('M262 170 L294 156 L294 324 L262 338 Z', stone(d)) +
        R(146, 170, 116, 168, d.lin('caFront', 0, 0, 1, 0, [[0, '#D2CCBE'], [1, '#ADA698']])) + R(146, 170, 116, 168, stone(d)) +
        [0, 1, 2, 3, 4, 5].map(i => R(146 + i * 20, 152, 13, 18, '#C9C3B5') + P('M' + (159 + i * 20) + ' 152 L' + (163 + i * 20) + ' 149 L' + (163 + i * 20) + ' 167 L' + (159 + i * 20) + ' 170 Z', '#8A8478')).join('') +
        [0, 1].map(i => P('M' + (266 + i * 14) + ' 168 L' + (276 + i * 14) + ' 163 L' + (276 + i * 14) + ' 146 L' + (266 + i * 14) + ' 151 Z', '#7E786D')).join('') +
        R(146, 318, 116, 20, d.lin('caAO', 0, 0, 0, 1, [[0, '#000000', 0], [1, '#000000', 0.3]])) +
        P('M178 338 L178 290 Q178 262 204 262 Q230 262 230 290 L230 338 Z', '#8E887C') +
        P('M184 338 L184 292 Q184 270 204 270 Q224 270 224 292 L224 338 Z', d.lin('caDoor', 0, 0, 1, 0, [[0, '#4A2F18'], [0.5, '#7A5430'], [1, '#43290F']])) +
        S('M194 274 L194 338 M204 270 L204 338 M214 274 L214 338', '#3A2410', 1.5, { opacity: 0.7 }) + R(184, 296, 40, 4, '#2A2A2E') + R(184, 318, 40, 4, '#2A2A2E') + C(216, 308, 2.5, '#C9A34A');
    },
    items: [
      ['clouds', -10, o => '<g filter="' + BLUR(1) + '">' + [[70, 60, 1], [230, 40, 0.8]].map(c => G(c[0], c[1], 0, c[2], [[-24, 6, 20], [0, -6, 28], [28, 4, 22], [6, 10, 22]].map(p => C(p[0], p[1], p[2], o.d.rad('caCloud', 0.45, 0.3, 0.7, [[0, '#FFFFFF'], [1, '#D3DFEB']]))).join(''))).join('') + '</g>'],
      ['balloon', -9.5, o => G(44, 128, 0, 0.85, P('M-26 0 Q-32 -44 0 -48 Q32 -44 26 0 Q16 18 6 24 L-6 24 Q-16 18 -26 0 Z', '#C8283A') +
        P('M-9 -47 Q-14 -10 -6 24 L6 24 Q14 -10 9 -47 Z', '#F2B430') + P('M-26 0 Q-32 -44 0 -48 Q32 -44 26 0 Q16 18 6 24 L-6 24 Q-16 18 -26 0 Z', o.d.rad('caSph', 0.35, 0.3, 0.75, [[0, '#FFFFFF', 0.4], [0.55, '#000000', 0], [1, '#000000', 0.4]])) +
        S('M-6 24 L-6 34 M6 24 L6 34', '#5A3D22', 1.2) + R(-8, 34, 16, 11, o.d.lin('caWicker', 0, 0, 0, 1, [[0, '#B07A3E'], [1, '#6E4A22']]), { rx: 2 }))],
      ['rainbow', -9, () => '<g filter="' + BLUR(2) + '" opacity="0.38">' + ['#E8434F', '#F28C28', '#F7C531', '#5CC25A', '#3D8BF2', '#7A5CC8'].map((c, i) => S('M' + (30 + i * 9) + ' 300 A' + (170 - i * 9) + ' ' + (170 - i * 9) + ' 0 0 1 ' + (370 - i * 9) + ' 300', c, 9)).join('') + '</g>'],
      ['trees', -8.5, o => [[26, 296, 1], [376, 300, 1.1]].map(t => G(t[0], t[1], 0, t[2], R(-5, -10, 10, 40, o.d.lin('caBark', 0, 0, 1, 0, [[0, '#4A3420'], [1, '#7A5A38']])) +
        [[0, -34, 24], [-16, -18, 18], [16, -18, 18], [0, -12, 20]].map(p => C(p[0], p[1], p[2], o.d.rad('caLeaf', 0.35, 0.3, 0.75, [[0, '#7DBB55'], [1, '#2C5A1E']]))).join(''))).join('')],
      ['dragon', -8, o => G(330, 84, 0, 1, P('M-6 -4 Q-30 -40 -54 -30 Q-40 -20 -44 -8 Q-28 -16 -20 -2 Z', o.d.lin('caWing', 0, 0, 1, 1, [[0, '#5F8A4C'], [1, '#2E4A22']])) +
        P('M4 -4 Q20 -44 44 -44 Q34 -30 38 -18 Q24 -22 14 -2 Z', '#3E6430') + P('M-34 4 Q-10 -10 18 -4 Q30 -2 36 -10 Q42 -6 38 2 Q28 10 12 8 Q-14 14 -34 4 Z', o.d.lin('caDrag', 0, 0, 0, 1, [[0, '#6E9A56'], [1, '#2C4820']])) +
        S('M-34 4 Q-50 8 -60 0 Q-66 -4 -62 -10', '#3E6430', 4) + C(33, -6, 1.6, '#F2B430'))],
      ['washing', -2.5, () => S('M4 224 Q70 238 136 218', '#8C939D', 1.5) + [[34, 232, '#D9436E'], [70, 236, '#3D78C9'], [106, 230, '#5C9A4A']].map(p => G(p[0], p[1], 0, 1, P('M-12 0 L12 0 L12 6 Q8 18 2 10 L-2 10 Q-8 18 -12 6 Z', p[2]) + P('M-12 0 L12 0 L12 6 Q8 18 2 10 L-2 10 Q-8 18 -12 6 Z', '#000000', { opacity: 0.18, transform: 'translate(4 0) scale(0.6 1)' }))).join('')],
      ['towers', -2, o => [80, 296].map(x => cyl(x, 56, 142, 336, o.d) + E(x + 28, 336, 28, 6, '#5E594F') + R(x + 22, 196, 12, 30, '#1E1C1A', { rx: 6 }) + R(x + 22, 262, 12, 30, '#1E1C1A', { rx: 6 }) +
        P('M' + (x - 8) + ' 146 L' + (x + 28) + ' 70 L' + (x + 64) + ' 146 Z', o.d.lin('caRoof', 0, 0, 1, 0, [[0, '#26335C'], [0.35, '#5A70B4'], [1, '#1F2A4E']])) + E(x + 28, 146, 36, 6, '#1C2645')).join('')],
      ['guard', 0.5, o => G(166, 148, 0, 1, R(-6, -4, 12, 10, '#2E4A8E') + C(0, -10, 6, '#E2B48C') + P('M-7 -12 Q0 -22 7 -12 Z', o.d.lin('caSteel', 0, 0, 1, 1, [[0, '#F2F4F7'], [0.5, '#A6ADB8'], [1, '#5E6570']])) + S('M10 6 L10 -28', '#5A3D22', 2) + P('M10 -32 L7 -25 L13 -25 Z', '#C9CED6'))],
      ['banners', 1, () => [154, 236].map(x => P('M' + x + ' 178 L' + (x + 20) + ' 178 L' + (x + 20) + ' 236 L' + (x + 10) + ' 226 L' + x + ' 236 Z', '#B3202E') +
        R(x, 178, 20, 58, 'url(#caFoldH)', { opacity: 0.9 }) + P('M' + (x + 4) + ' 192 L' + (x + 16) + ' 192 L' + (x + 16) + ' 204 Q' + (x + 10) + ' 212 ' + (x + 4) + ' 204 Z', '#E8B53A') + R(x - 2, 175, 24, 4, '#5A3D22', { rx: 2 })).join('') +
        '<linearGradient id="caFoldH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0.35"/><stop offset="0.4" stop-color="#fff" stop-opacity="0.2"/><stop offset="1" stop-color="#000" stop-opacity="0.35"/></linearGradient>'],
      ['window', 1, () => P('M188 246 L188 222 Q188 204 204 200 Q220 204 220 222 L220 246 Z', '#7E786D') + P('M192 244 L192 223 Q192 208 204 205 Q216 208 216 223 L216 244 Z', '#3D78C9') +
        P('M204 205 Q216 208 216 223 L204 223 Z', '#C8283A') + P('M192 223 L204 223 L204 244 L192 244 Z', '#E8B53A') + P('M204 223 L216 223 L216 244 L204 244 Z', '#3E8E4A') +
        S('M204 205 L204 244 M192 223 L216 223', '#1E1C1A', 2) + P('M194 222 Q196 210 204 207', '#FFFFFF', { opacity: 0.35 })],
      ['unicorn', 1, o => G(52, 326, 0, 1, S('M-20 6 L-22 36 M-8 10 L-8 38 M12 10 L14 38 M24 6 L28 36', '#C9CDD6', 6) + E(0, 0, 32, 17, o.d.lin('caHorse', 0, 0, 0, 1, [[0, '#FFFFFF'], [1, '#C9CDD6']])) +
        P('M20 -8 L32 -38 L46 -34 L34 -4 Z', '#F2F3F6') + P('M30 -40 Q46 -46 56 -36 L52 -28 Q42 -30 36 -26 Z', '#F2F3F6') + P('M44 -44 L54 -70 L50 -42 Z', '#E8B53A') +
        S('M26 -34 Q14 -26 18 -10 M32 -38 Q22 -30 24 -16', '#B8BCC6', 4) + S('M-32 -2 Q-46 6 -42 24', '#B8BCC6', 5) + C(46, -38, 1.6, '#1E1C1A'))],
      ['moat', 2, o => P('M0 344 Q200 334 400 344 L400 376 Q200 366 0 376 Z', o.d.lin('caWater', 0, 0, 0, 1, [[0, '#5B92C4'], [1, '#2C5C8A']])) + R(146, 342, 116, 24, '#000000', { opacity: 0.12 }) +
        S('M40 356 Q60 352 80 356 M290 354 Q310 350 330 354 M140 364 Q160 360 180 364', '#FFFFFF', 1.6, { opacity: 0.5 })],
      ['mud', 2.1, o => P('M0 344 Q200 334 400 344 L400 376 Q200 366 0 376 Z', o.d.lin('caMud', 0, 0, 0, 1, [[0, '#7A5C3A'], [1, '#4A361F']])) + [[80, 356], [150, 350], [300, 354], [340, 360]].map(p => C(p[0], p[1], 3.5, '#5E4428')).join('')],
      ['drawbridge', 3, o => P('M182 338 L226 338 L240 378 L168 378 Z', o.d.lin('caPlank', 0, 0, 0, 1, [[0, '#9A6E40'], [1, '#6A4826']])) + S('M180 346 L228 346 M177 356 L231 356 M173 366 L235 366', '#4A3018', 1.5) +
        S('M184 296 L170 376 M224 296 L238 376', '#4A4D55', 2, { stroke_dasharray: '4 2' })],
      ['flags', 4, o => (o.h('towers') ? [108, 324] : []).concat([204]).map(x => { const y = x === 204 ? 148 : 72; return S('M' + x + ' ' + y + ' L' + x + ' ' + (y - 34), '#5A3D22', 2.5) +
        P('M' + (x + 1) + ' ' + (y - 34) + ' Q' + (x + 14) + ' ' + (y - 38) + ' ' + (x + 28) + ' ' + (y - 30) + ' L' + (x + 28) + ' ' + (y - 18) + ' Q' + (x + 14) + ' ' + (y - 26) + ' ' + (x + 1) + ' ' + (y - 20) + ' Z', x === 204 ? '#B3202E' : '#E8B53A'); }).join('')],
      ['knight', 5, o => G(252, 324, 0, 1, S('M-6 14 L-7 40 M6 14 L7 40', '#7E8692', 7) + R(-12, -16, 24, 34, o.d.lin('caArmour', 0, 0, 1, 0, [[0, '#6A717C'], [0.4, '#F0F2F5'], [1, '#7E8692']]), { rx: 5 }) +
        C(0, -26, 11, o.d.rad('caHelm', 0.35, 0.3, 0.7, [[0, '#FFFFFF'], [1, '#6E7682']])) + R(-8, -28, 16, 3, '#1E1C1A') + P('M0 -37 Q12 -54 22 -46 Q8 -44 4 -36 Z', '#B3202E') +
        S('M16 -10 L16 -50', '#D9DDE3', 3) + R(10, -12, 12, 3, '#8C6410') + P('M-28 -14 L-10 -14 L-10 6 Q-19 16 -28 6 Z', o.d.lin('caShield', 0, 0, 1, 1, [[0, '#4A66B8'], [1, '#1F2F66']])) + P('M-19 -8 L-15 0 L-19 8 L-23 0 Z', '#E8B53A'))],
      ['bin', 6, o => G(346, 318, 0, 1, R(-16, -24, 30, 44, o.d.lin('caBin', 0, 0, 1, 0, [[0, '#2E6A3A'], [0.4, '#4C9A5A'], [1, '#235230']]), { rx: 2 }) + P('M14 -24 L20 -28 L20 16 L14 20 Z', '#1E4828') +
        P('M-19 -30 L17 -30 L23 -34 L-13 -34 Z', '#3A7A48') + R(-19, -30, 36, 7, '#2A5E36', { rx: 2 }) + C(-10, 22, 5, '#16171A') + C(10, 22, 5, '#16171A'))]
    ]
  });

  const REAL = { pizza, racecar, castle };

  // ======================================== the other challenges: their Fun scenes, re-lit
  /* Each shape of a Fun item is given light and shade (a ball for circles, light from above for the rest), in
     slightly more natural colours, and each item casts a soft shadow. A challenge supplies a realistic background
     (back), and can replace its base or any item with a drawing of its own. */
  const ART = typeof module !== 'undefined' && module.exports ? require('./twenty-art.js') : root.TwentyArt;
  function hsl(c){ const n = parseInt(c.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, sat = 0;
    if(mx !== mn){ const dd = mx - mn; sat = l > 0.5 ? dd / (2 - mx - mn) : dd / (mx + mn); h = (mx === r ? (g - b) / dd + (g < b ? 6 : 0) : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4) / 6; }
    return [h, sat, l]; }
  function hex(h, sat, l){ const k = n => (n + h * 12) % 12, a = sat * Math.min(l, 1 - l), ch = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))).toString(16).padStart(2, '0');
    return '#' + (ch(0) + ch(8) + ch(4)).toUpperCase(); }
  const SKIN = { '#FFC93C': '#E2A97E', '#F6C9A8': '#EDBE9C' };   // cartoon yellow people get real skin
  const natural = c => { if(SKIN[c.toUpperCase()]) return SKIN[c.toUpperCase()]; const [h, sat, l] = hsl(c); return hex(h, sat * 0.85, l > 0.8 ? l * 0.94 : l * 0.96); };
  function relight(s, o){
    return s.replace(/<(circle|ellipse|rect|path)\b([^>]*)>/g, (m, tag, at) => {
      at = at.replace(/ stroke="(#[0-9A-Fa-f]{6})"/, (x, c) => ' stroke="' + shade(natural(c), -0.1) + '"');
      at = at.replace(/ fill="(#[0-9A-Fa-f]{6})"/, (x, c) => ' fill="' + (tag === 'circle' || tag === 'ellipse' ? o.B(natural(c)) : o.V(natural(c))) + '"');
      return '<' + tag + at + '>';
    });
  }
  function fromFun(id, cfg){
    cfg = cfg || {};
    const parts = ART.CATEGORIES.find(c => c.id === id).parts;
    return (owned, opts) => {
      const t = (opts && opts.tint) || '#4CC3A5', d = defs();
      const o = mat(d, { t, k: t.slice(1), h: id => owned.indexOf(id) >= 0 });
      const fo = { tint: t, dark: shade(t, -0.3), light: shade(t, 0.45), h: o.h };
      const on = parts.items.filter(i => o.h(i.id)).sort((a, b) => a.z - b.z);
      const item = i => { const own = cfg.items && cfg.items[i.id], s = own ? own(o, fo) : relight(i.draw(fo), o); return i.z > -5 && !(own && own.flat) ? '<g filter="url(#ds)">' + s + '</g>' : s; };
      const back = cfg.back ? cfg.back(o, fo) : R(0, 0, 400, 400, o.V(natural(parts.bg), 0.15)) + (parts.back ? relight(parts.back(fo), o) : '');
      const base = cfg.base ? cfg.base(o, fo) : relight(parts.base(fo), o);
      return svg(d, back + on.filter(i => i.z < 0).map(item).join('') + '<g filter="url(#ds)">' + base + '</g>' + on.filter(i => i.z >= 0).map(item).join('') +
        R(0, 0, 400, 400, d.rad('vignette', 0.35, 0.3, 0.85, [[0, '#FFFFFF', 0.1], [0.6, '#000000', 0], [1, '#000000', 0.3]])));
    };
  }
  // the first challenges have hand-made Fun pictures, not scenes: the whole picture is re-lit, on its own background
  function wholeFun(id, cfg){
    const c = ART.CATEGORIES.find(x => x.id === id);
    return (owned, opts) => {
      const t = (opts && opts.tint) || '#4CC3A5', d = defs(), o = mat(d, { t, k: t.slice(1), h: id => owned.indexOf(id) >= 0 });
      const fun = c.draw(owned, opts), body = fun.slice(fun.indexOf('/>', fun.indexOf('<rect')) + 2, fun.lastIndexOf('</svg>'));
      return svg(d, cfg.back(o) + '<g filter="url(#ds)">' + relight(body, o) + '</g>' + (cfg.over ? cfg.over(o) : '') +
        R(0, 0, 400, 400, d.rad('vignette', 0.35, 0.3, 0.85, [[0, '#FFFFFF', 0.1], [0.6, '#000000', 0], [1, '#000000', 0.3]])));
    };
  }
  const CFG = {};
  const bokeh = (pts, col) => '<g filter="' + BLUR(4) + '">' + pts.map(p => C(p[0], p[1], p[2], col, { opacity: p[3] || 0.35 })).join('') + '</g>';
  const wood = (o, y, a, b) => R(0, y, 400, 400 - y, o.d.lin('wood' + key(a), 0, 0, 0, 1, [[0, a], [1, b]])) + [y + 14, y + 34, y + 58].map(yy => S('M-10 ' + yy + ' Q120 ' + (yy + 6) + ' 220 ' + (yy - 3) + ' T410 ' + (yy + 4), shade(b, -0.3), 2, { opacity: 0.35 })).join('');
  CFG.burger = { back: o => R(0, 0, 400, 400, o.d.lin('bgWall', 0, 0, 0, 1, [[0, '#5C3F2C'], [1, '#2A1B12']])) + bokeh([[60, 80, 30], [320, 60, 24], [360, 160, 18], [40, 220, 20]], '#FFD9A0') + wood(o, 318, '#8A5A34', '#4E3019') };
  CFG.monster = { back: o => R(0, 0, 400, 400, o.d.lin('moWall', 0, 0, 0, 1, [[0, '#3A3E5C'], [1, '#1C1E30']])) + E(200, 170, 190, 160, '#FFFFFF', { opacity: 0.08, filter: BLUR(8) }) +
    R(0, 330, 400, 70, o.d.lin('moFloor', 0, 0, 0, 1, [[0, '#4A4560'], [1, '#24202F']])) + E(200, 360, 140, 18, '#000000', { opacity: 0.45, filter: BLUR(6) }) };
  CFG.icecream = { back: o => R(0, 0, 400, 400, o.d.lin('icSky', 0, 0, 0, 1, [[0, '#8FC6EE'], [0.6, '#D7ECF5'], [1, '#8DBF6A']])) +
    bokeh([[50, 300, 34, 0.5], [120, 340, 26, 0.4], [330, 300, 38, 0.45], [370, 220, 20], [30, 150, 18], [300, 120, 14]], '#FFFFFF') + bokeh([[200, 360, 120, 0.35]], '#5E9A3E') };
  CFG.sleigh = { items: { moon: o => { o.d.raw('slMoonM', '<mask id="slMoonM"><rect width="400" height="400" fill="#fff"/><circle cx="96" cy="72" r="36" fill="#000"/></mask>');
    return C(78, 84, 52, '#FFF3C4', { opacity: 0.18, filter: BLUR(8) }) + C(78, 84, 40, o.B('#F4E7B8'), { mask: 'url(#slMoonM)' }); } } };
  CFG.gingerbread = { items: { bite: () => P('M330 172 Q318 168 314 180 Q302 176 300 188 Q290 188 292 200 L334 200 Z M284 200 Q290 210 300 206 Q306 214 316 208 L320 200 Z', natural('#FFE9F0')) +
    S('M330 172 Q318 168 314 180 Q302 176 300 188 Q290 188 292 200 M284 200 Q290 210 300 206 Q306 214 316 208', '#C98A4E', 3, { stroke_dasharray: '2 3' }) } };
  CFG.gingerbread.items.bite.flat = true;   // a hole in the house: no shadow
  CFG.sandcastle = { items: { sun: o => C(330, 72, 70, '#FFE9A0', { opacity: 0.45, filter: BLUR(8) }) + C(330, 72, 34, o.d.rad('scSun', 0.45, 0.4, 0.6, [[0, '#FFFDF0'], [0.5, '#FFE57A'], [1, '#F7B733']])) } };
  CFG.rocket = { items: { smoke: () => '<g filter="' + BLUR(6) + '" opacity="0.9">' + [[150, 340, 26], [250, 344, 28], [130, 372, 22], [272, 374, 24], [176, 384, 20], [226, 388, 20], [200, 360, 22]].map(p => C(p[0], p[1], p[2], '#3A3F4B')).join('') + '</g>' } };
  /*@@CFG@@*/
  ART.CATEGORIES.forEach(c => { if(!REAL[c.id]) REAL[c.id] = c.parts ? fromFun(c.id, CFG[c.id]) : wholeFun(c.id, CFG[c.id] || { back: o => R(0, 0, 400, 400, o.V('#C9D3DE', 0.2)) }); });
  /*@@REAL@@*/

  // for the Photo pictures (twenty-photo.js): the drawing kit, and the Real drawing of any one part of a scene
  const partsOf = id => ART.CATEGORIES.find(c => c.id === id).parts;
  const kit = { defs, mat, svg, relight, natural, shade, key, R, C, E, P, S, G, BLUR, CFG,
    item(id, i, o, fo){ const cfg = CFG[id] || {}, own = cfg.items && cfg.items[i.id], s = own ? own(o, fo) : relight(i.draw(fo), o);
      return i.z > -5 && !(own && own.flat) ? '<g filter="url(#ds)">' + s + '</g>' : s; },
    base(id, o, fo){ const cfg = CFG[id] || {}; return '<g filter="url(#ds)">' + (cfg.base ? cfg.base(o, fo) : relight(partsOf(id).base(fo), o)) + '</g>'; },
    back(id, o, fo){ const cfg = CFG[id] || {}, p = partsOf(id); return cfg.back ? cfg.back(o, fo) : R(0, 0, 400, 400, o.V(natural(p.bg), 0.15)) + (p.back ? relight(p.back(fo), o) : ''); },
    vignette: d => R(0, 0, 400, 400, d.rad('vignette', 0.35, 0.3, 0.85, [[0, '#FFFFFF', 0.1], [0.6, '#000000', 0], [1, '#000000', 0.3]])) };
  const api = { REAL, kit, shade };
  if(typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TwentyReal = api;
})(typeof window !== 'undefined' ? window : globalThis);
