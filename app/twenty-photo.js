// The $20 Challenge's "Photo" pictures: real photos of each thing, put together by the game into one picture (no AI
// here: the photos were made once, cut out by tools/photos.js and listed in twenty-photos.js). Each photo goes where
// the Fun picture puts that item, with a soft shadow; effects (snow, glow, crumbs) and any photo not made yet are drawn
// as in the Real pictures. Pizza, burger, ice cream and monster are put together by code of their own below.
// PHOTO.has(id) says whether a challenge has its photos; PHOTO.draw(id, owned, { tint }) returns one SVG picture.
(function(root){
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const ART = node ? require('./twenty-art.js') : root.TwentyArt;
  const RL = node ? require('./twenty-real.js') : root.TwentyReal;
  let PH = (node ? (() => { try { return require('./twenty-photos.js'); } catch(e){ return {}; } })() : root.TwentyPhotos) || {};
  const K = RL.kit, { R, C, E, P, S, BLUR, shade } = K;
  const f = n => Math.round(n * 10) / 10;
  const cat = id => ART.CATEGORIES.find(c => c.id === id);

  const src = (id, part) => 'photos/' + id + '/' + part + '.webp';
  const size = (id, part) => PH[id] && PH[id].files[part];
  // a photo fitted inside a box [x0, y0, x1, y1], keeping its shape: sat on the box's bottom (or centred: mid)
  function fit(id, part, b, o){
    o = o || {};
    const sz = size(id, part), bw = b[2] - b[0], bh = b[3] - b[1];
    if(o.fill) return [b[0], b[1], bw, bh];
    const s = Math.min(bw / sz[0], bh / sz[1]) * (o.scale || 1), w = sz[0] * s, h = sz[1] * s;
    return [b[0] + (bw - w) / 2, o.mid ? b[1] + (bh - h) / 2 : b[3] - h, w, h];
  }
  // draw a photo at [x, y, w, h], turned by rot (degrees) about its middle, mirrored, with an optional filter
  function img(id, part, r, o){
    o = o || {};
    const [x, y, w, h] = r, cx = x + w / 2, cy = y + h / 2;
    const tf = (o.rot ? 'rotate(' + f(o.rot) + ' ' + f(cx) + ' ' + f(cy) + ')' : '') + (o.flip ? ' matrix(-1 0 0 1 ' + f(2 * cx) + ' 0)' : '');
    return '<image href="' + src(id, part) + '" x="' + f(x) + '" y="' + f(y) + '" width="' + f(w) + '" height="' + f(h) + '" preserveAspectRatio="none"' +
      (tf ? ' transform="' + tf.trim() + '"' : '') + (o.filter ? ' filter="' + o.filter + '"' : '') + (o.opacity ? ' opacity="' + o.opacity + '"' : '') + '/>';
  }
  // a photo centred on (x, y), at most w by h
  const at = (id, part, x, y, w, h, o) => img(id, part, fit(id, part, [x - w / 2, y - h / 2, x + w / 2, y + h / 2], { mid: true }), o);
  const back = id => img(id, 'scene', cover(id));
  function cover(id){ const sz = size(id, 'scene'), s = Math.max(400 / sz[0], 400 / sz[1]); return [200 - sz[0] * s / 2, 200 - sz[1] * s / 2, sz[0] * s, sz[1] * s]; }

  // the player's colour on a white or pale photo: its light and shade kept, its colour made the player's (a gradient map)
  function tint(d, t, p){
    const ch = [1, 3, 5].map(i => parseInt(t.slice(i, i + 2), 16) / 255);
    const table = c => Array.from({ length: 11 }, (x, i) => { const v = i / 10; return (v <= p ? c * v / p : c + (1 - c) * (v - p) / (1 - p)).toFixed(3); }).join(' ');
    const id = 'tint' + K.key(t) + Math.round(p * 100);
    d.raw(id, '<filter id="' + id + '" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer>' +
      ['R', 'G', 'B'].map((n, i) => '<feFunc' + n + ' type="table" tableValues="' + table(ch[i]) + '"/>').join('') + '</feComponentTransfer></filter>');
    return 'url(#' + id + ')';
  }
  const hue = (d, deg) => d.raw('hue' + deg, '<filter id="hue' + deg + '" color-interpolation-filters="sRGB"><feColorMatrix type="hueRotate" values="' + deg + '"/></filter>');
  const darker = d => d.raw('burnt', '<filter id="burnt" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="linear" slope="0.42"/><feFuncG type="linear" slope="0.36"/><feFuncB type="linear" slope="0.34"/></feComponentTransfer></filter>');
  function start(owned, opts){
    const t = (opts && opts.tint) || '#4CC3A5', d = K.defs();
    const o = K.mat(d, { t, k: t.slice(1), h: id => owned.indexOf(id) >= 0 });
    return { t, d, o, fo: { tint: t, dark: shade(t, -0.3), light: shade(t, 0.45), h: o.h } };
  }
  const finish = (d, body) => K.svg(d, body + K.vignette(d));

  // ======================================== the scenes: each photo where the Fun picture puts that item
  /* TUNE, per challenge, once its photos are in (the measured spots fit the Fun drawings, not every photo):
       base: [x0, y0, x1, y1] or a list of them (base-1, base-2 ...), tint: how light the base photo is (0 to 1) to
       colour it the player's colour, items: { id: { boxes: [[x0, y0, x1, y1], ...], scale, mid, fill, flip: false } } */
  const TUNE = {
    robot: { tint: 0.85 }, superhero: { tint: 0.85 }, racecar: { tint: 0.85 },
  };
  const FILL = ['lights', 'tinsel', 'chains', 'bunting', 'bells', 'washing'];           // long things that bend to fit
  const VARY = ['baubles', 'presents', 'gumdrops', 'painted', 'minieggs', 'balloons', 'shells', 'cushions', 'fish', 'path', 'buttons'];  // copies in different colours
  function scene(id){
    const parts = cat(id).parts;
    return (owned, opts) => {
      const { t, d, o, fo } = start(owned, opts), L = PH[id].layout, tune = TUNE[id] || {};
      const item = i => {
        if(!size(id, i.id)) return K.item(id, i, o, fo);
        const tu = (tune.items || {})[i.id] || {}, boxes = tu.boxes || L.items[i.id], many = boxes.length > 1;
        const s = boxes.map((b, k) => img(id, i.id, fit(id, i.id, b, { fill: tu.fill || FILL.indexOf(i.id) >= 0, mid: tu.mid, scale: tu.scale }),
          { flip: many && tu.flip !== false && k % 2 === 1, filter: many && k && VARY.indexOf(i.id) >= 0 ? hue(d, (k * 67) % 360) : '' })).join('');
        return i.z > -5 ? '<g filter="url(#ds)">' + s + '</g>' : s;
      };
      let base = '';
      const bases = Object.keys(PH[id].files).filter(k => /^base(-\d+)?$/.test(k)).sort();
      if(!bases.length) base = K.base(id, o, fo);
      else bases.forEach((k, n) => {
        const b = tune.base ? (Array.isArray(tune.base[0]) ? tune.base[n] : tune.base) : k === 'base' ? union(L.base) : L.base[n] || union(L.base);
        base += '<g filter="url(#ds)">' + img(id, k, fit(id, k, b), { filter: tune.tint ? tint(d, t, tune.tint) : '' }) + '</g>';
      });
      const on = parts.items.filter(i => o.h(i.id)).sort((a, b) => a.z - b.z);
      return finish(d, (size(id, 'scene') ? back(id) : K.back(id, o, fo)) + on.filter(i => i.z < 0).map(item).join('') + base + on.filter(i => i.z >= 0).map(item).join(''));
    };
  }
  const union = bs => [Math.min(...bs.map(b => b[0])), Math.min(...bs.map(b => b[1])), Math.max(...bs.map(b => b[2])), Math.max(...bs.map(b => b[3]))];

  // ======================================== pizza: from above, on the table; toppings share out the spots
  const TOP_SIZE = { meatballs: 28, pepperoni: 34, ham: 30, sausage: 30, chicken: 30, mushroom: 32, pineapple: 26, olive: 22, pepper: 34, onion: 32, tomato: 26, jalapeno: 26, sweetcorn: 26, basil: 30, worms: 42, sprinkles: 30, sprouts: 28 };
  const SPREAD = 1.18;   // the Fun spots, spread over the photo's wider sauce
  function pizza(owned, opts){
    const { d, o } = start(owned, opts), id = 'pizza', SH = ART.SHARED;
    const crust = 'base';   // a cheese pizza: every pizza starts with cheese on
    // the pizza trimmed to a circle, so nothing of the photo's background comes with it
    // the pizza is as wide as its photo and may be a little oval (seen not quite from above): trimmed to that oval, so
    // a shadow under it in the photo is left out, and the toppings follow its shape
    const sz = size(id, crust), rx = 176, ry = Math.min(rx, rx * sz[1] / sz[0] * 0.97), cy = 204, sy = ry / rx;
    d.raw('pzClip', '<clipPath id="pzClip"><ellipse cx="200" cy="' + cy + '" rx="' + rx + '" ry="' + f(ry) + '"/></clipPath>');
    let b = back(id) + E(206, cy + 8, rx + 2, ry + 2, '#000000', { opacity: 0.5, filter: BLUR(8) }) + '<g clip-path="url(#pzClip)">' + img(id, crust, [24, cy - ry, 352, 352 * sz[1] / sz[0]]) + '</g>';
    if(o.h('burnt')) b += '<g opacity="0.85">' + [[120, 112, 30, 20], [292, 262, 34, 22], [256, 96, 20, 14], [104, 282, 24, 16], [318, 168, 18, 13], [44, 160, 18, 26], [352, 292, 16, 22], [212, 22, 24, 12], [176, 378, 22, 12]].map((p, i) =>
      E(p[0], p[1], p[2] * 1.2, p[3] * 1.2, d.rad('pzBurnt', 0.5, 0.5, 0.5, [[0, '#1A0E08', 0.95], [0.6, '#2E1A0E', 0.7], [1, '#3A2010', 0]]), { transform: 'rotate(' + (i * 37) + ' ' + p[0] + ' ' + p[1] + ')' })).join('') + '</g>';
    const tops = SH.PIZZA_TOPS.filter(x => o.h(x)), n = Math.min(SH.PIZZA_SPOTS.length, tops.length * 7);
    b += '<g filter="url(#ds1)">' + SH.PIZZA_SPOTS.slice(0, n).map((p, i) => { const top = tops[i % tops.length], s = TOP_SIZE[top] || 34;
      return at(id, top, 200 + (p[0] - 200) * SPREAD, cy + (p[1] - 200) * SPREAD * sy, s, s, { rot: p[2], flip: i % 2 === 1 }); }).join('') + '</g>';
    if(o.h('sock')) b += '<g filter="url(#ds)">' + at(id, 'sock', 252, 160, 100, 100, { rot: -32 }) + '</g>' +
      '<g filter="' + BLUR(1) + '" opacity="0.7">' + S('M300 82 q-8 -10 0 -20 t0 -20 M318 92 q-8 -10 0 -20 t0 -20 M282 76 q-8 -10 0 -20 t0 -20', '#7BB33B', 4) + '</g>';
    return finish(d, b);
  }
  pizza.drawn = ['burnt'];
  pizza.needs = ['scene', 'base'];

  // ======================================== burger: the layers stacked from the side, each resting on the one below
  /* Each layer: [photo, width, how far up the next layer rests (part of this one's height), flattest it can be]. The
     buns and patties are photographed a little from above, so the next layer covers their tops; flat things (tomato,
     egg) photographed from above are squashed into ovals, as they'd look from the side. */
  const LAYER = { 'base-bun': ['bun-bottom', 250, 0.42], 'base-patty': ['patty', 250, 0.5], 'base-top': ['bun-top', 254, 0], patty2: ['patty2', 250, 0.5],
    ketchup: ['ketchup', 236, 0.5, 0.08], cheese: ['cheese', 262, 0.38, 0.24], bacon: ['bacon', 268, 0.5, 0.13], egg: ['egg', 268, 0.5, 0.15], pineapple: ['pineapple', 236, 0.5, 0.12],
    onion: ['onion', 250, 0.5, 0.12], mushroom: ['mushroom', 250, 0.5, 0.12], flipflop: ['flipflop', 220, 0.5, 0.12], tomato: ['tomato', 250, 0.5, 0.13],
    avocado: ['avocado', 250, 0.5, 0.12], pickles: ['pickles', 250, 0.5, 0.11], lettuce: ['lettuce', 282, 0.45, 0.16] };
  function burger(owned, opts){
    const { d, o } = start(owned, opts), id = 'burger', h = o.h;
    const photo = l => LAYER[l][0] === 'patty2' && !size(id, 'patty2') ? 'patty' : LAYER[l][0];
    const layers = ART.SHARED.BURGER.filter(l => l.indexOf('base') === 0 || h(l)), bottom = 334;
    let y = bottom, stack = '', top = bottom;
    layers.forEach(l => { const p = photo(l), [, w, up, flat] = LAYER[l], sz = size(id, p), hh = w * Math.min(sz[1] / sz[0], flat || 9);
      const burnt = h('burnt') && (p === 'patty' || p === 'patty2') ? darker(d) : '';
      stack += img(id, p, [200 - w / 2, y - hh, w, hh], { filter: burnt }); top = y - hh; y -= hh * up; });
    const flag = h('flag'), fries = h('fries'), high = top - (flag ? 50 : 0), s = high < 16 ? (bottom - 16) / (bottom - high) : 1;
    if(flag) stack = at(id, 'flag', 214, top + 4, 70, 90) + stack;   // behind the top bun, so its stick goes in
    let b = back(id) + (size(id, 'plate') ? img(id, 'plate', fit(id, 'plate', [16, 236, 384, 398])) : E(200, 352, 176, 22, '#F4F4F4'));
    if(h('burnt')) stack += '<g filter="' + BLUR(6) + '" opacity="0.55">' + [[170, top - 6, 20], [214, top - 34, 26], [190, top - 66, 22]].map(c => C(c[0], c[1], c[2], '#55504C')).join('') + '</g>';
    b += '<g filter="url(#ds)" transform="translate(' + (fries ? -30 : 0) + ' 0) translate(200 ' + bottom + ') scale(' + f(s * 100) / 100 + ') translate(-200 -' + bottom + ')">' + stack + '</g>';
    if(fries) b += '<g filter="url(#ds)">' + img(id, 'fries', fit(id, 'fries', [290, 220, 390, 366])) + '</g>';
    if(h('fly')) b += S('M40 150 C20 120 80 100 70 130 C62 152 100 150 96 116', '#3A3F4B', 2, { stroke_dasharray: '4 6', opacity: 0.6 }) + at(id, 'fly', 104, 100, 40, 40, { rot: -10 });
    return finish(d, b);
  }
  burger.drawn = ['burnt'];
  burger.needs = ['scene', 'bun-bottom', 'patty', 'bun-top'];

  // ======================================== ice cream: scoops piled on the cone, toppings on the top one
  const FLAVOUR = { vanilla: '#F6E7C1', choc: '#6E4128', strawberry: '#F29BB0', mint: '#BDE8D2', bubblegum: '#9BD3F5' };
  function icecream(owned, opts){
    const { d, o } = start(owned, opts), id = 'icecream', h = o.h;
    const scoops = ['vanilla'].concat(['choc', 'strawberry', 'mint', 'bubblegum'].filter(h));
    const pos = scoops.map((s, i) => ({ cx: 200 + (i % 2 ? 5 : -3) * (i ? 1 : 0), cy: 224 - i * 54, r: i ? 58 : 66, id: s }));
    const top = pos[pos.length - 1], need = top.cy - top.r - (h('umbrella') ? 92 : h('cherry') || h('wafer') || h('flake') || h('cookie') || h('broccoli') ? 56 : 8);
    const bottom = 392, s = need < 14 ? (bottom - 14) / (bottom - need) : 1;
    let behind = '';
    if(h('umbrella')) behind += at(id, 'umbrella', top.cx - 30, top.cy - top.r - 34, 100, 110, { rot: -14 });
    if(h('wafer')) behind += at(id, 'wafer', top.cx - 30, top.cy - top.r - 6, 36, 84, { rot: -22 });
    if(h('cookie')) behind += at(id, 'cookie', top.cx + 2, top.cy - top.r + 4, 66, 66, { rot: 6 });
    if(h('flake')) behind += at(id, 'flake', top.cx + 30, top.cy - top.r - 4, 28, 84, { rot: 20 });
    let body = img(id, 'cone', fit(id, 'cone', [126, 214, 274, 392]));
    pos.forEach((p, i) => {
      if(i === pos.length - 1) body += behind;
      body += img(id, p.id, fit(id, p.id, [p.cx - p.r * 1.16, p.cy - p.r * 1.12, p.cx + p.r * 1.16, p.cy + p.r * 0.62], { mid: true }));
      if(h('peas')) body += [[-30, -24], [-6, -40], [20, -38], [38, -18], [-16, -6], [10, -16], [-40, 2]].map(c => C(p.cx + c[0], p.cy + c[1], 5, o.B('#6DBE45'))).join('');
      if(h('sprinkles')) body += [[-34, -30], [-12, -44], [12, -46], [32, -34], [-22, -12], [4, -22], [26, -14], [42, -10], [-44, -8]].map((c, k) =>
        R(-4.5, -1.8, 9, 3.6, ['#FF4D6D', '#4DA3FF', '#FFD23F', '#7ED957', '#FFFFFF', '#B48CFF'][(k + i) % 6], { rx: 1.8, transform: 'translate(' + f(p.cx + c[0]) + ' ' + f(p.cy + c[1]) + ') rotate(' + ((k * 47 + i * 30) % 180) + ')' })).join('');
    });
    if(h('sauce')){ const t = top, r = t.r;
      body += P('M' + f(t.cx - r * 0.96) + ' ' + f(t.cy - r * 0.32) + ' C' + f(t.cx - r * 0.9) + ' ' + f(t.cy - r * 1.3) + ' ' + f(t.cx + r * 0.9) + ' ' + f(t.cy - r * 1.3) + ' ' + f(t.cx + r * 0.96) + ' ' + f(t.cy - r * 0.32) +
        ' Q' + f(t.cx + r * 0.86) + ' ' + f(t.cy + 6) + ' ' + f(t.cx + r * 0.72) + ' ' + f(t.cy - r * 0.2) + ' Q' + f(t.cx + r * 0.5) + ' ' + f(t.cy - r * 0.3) + ' ' + f(t.cx + r * 0.32) + ' ' + f(t.cy - r * 0.22) +
        ' Q' + f(t.cx + r * 0.2) + ' ' + f(t.cy + r * 0.35) + ' ' + f(t.cx + r * 0.02) + ' ' + f(t.cy - r * 0.18) + ' Q' + f(t.cx - r * 0.3) + ' ' + f(t.cy - r * 0.34) + ' ' + f(t.cx - r * 0.5) + ' ' + f(t.cy - r * 0.2) +
        ' Q' + f(t.cx - r * 0.66) + ' ' + f(t.cy + r * 0.2) + ' ' + f(t.cx - r * 0.8) + ' ' + f(t.cy - r * 0.22) + ' Z', d.lin('icSauce', 0, 0, 0, 1, [[0, '#7A4424'], [0.5, '#4A2512'], [1, '#2E160A']])) +
        S('M' + f(t.cx - r * 0.5) + ' ' + f(t.cy - r * 0.86) + ' Q' + f(t.cx - r * 0.1) + ' ' + f(t.cy - r * 1.02) + ' ' + f(t.cx + r * 0.3) + ' ' + f(t.cy - r * 0.9), '#FFFFFF', 3, { opacity: 0.35 }); }
    if(h('buttons')) body += [[-34, -6], [-4, -16], [28, -4]].map((c, k) => at(id, 'buttons', pos[0].cx + c[0], pos[0].cy + c[1], 24, 24, { rot: k * 50 })).join('');
    if(h('marshmallows')) body += [[-48, -26, 20], [44, -30, -14], [-20, 10, 8]].map((m, k) => at(id, 'marshmallows', top.cx + m[0], top.cy + m[1], 26, 26, { rot: m[2], filter: k === 1 ? hue(d, 300) : '' })).join('');
    if(h('bears')) body += [[pos[0].cx - 58, pos[0].cy + 2, -16, 0], [pos[0].cx + 56, pos[0].cy - 4, 14, 120], [top.cx + (pos.length > 1 ? -50 : 34), top.cy - (pos.length > 1 ? 10 : 46), pos.length > 1 ? -10 : 18, 240]].map(g =>
      at(id, 'bears', g[0], g[1], 34, 40, { rot: g[2], filter: g[3] ? hue(d, g[3]) : '' })).join('');
    if(h('cherry')) body += at(id, 'cherry', top.cx + 6, top.cy - top.r * 0.98 - 16, 46, 56);
    if(h('broccoli')) body += at(id, 'broccoli', top.cx - 30, top.cy - top.r - 8, 60, 60, { rot: -14 });
    if(h('melt')) body += E(200, 388, 84, 12, d.rad('icMelt', 0.5, 0.4, 0.6, [[0, '#FFFFFF', 0.9], [1, FLAVOUR[top.id]]])) +
      pos.map(p => [-0.7, 0.6].map(k => P('M' + f(p.cx + p.r * k - 5) + ' ' + f(p.cy + p.r * 0.2) + ' q0 ' + f(p.r * 0.55) + ' 5 ' + f(p.r * 0.55) + ' q5 0 5 ' + f(-p.r * 0.55) + ' Z', FLAVOUR[p.id])).join('')).join('');
    return finish(d, back(id) + E(200, 394, 60, 8, '#000000', { opacity: 0.3, filter: BLUR(4) }) +
      '<g filter="url(#ds)" transform="translate(200 ' + bottom + ') scale(' + f(s * 100) / 100 + ') translate(-200 -' + bottom + ')">' + body + '</g>');
  }
  icecream.drawn = ['sauce', 'sprinkles', 'melt', 'peas'];
  icecream.needs = ['scene', 'cone', 'vanilla'];

  // ======================================== monster: the plush toy, coloured the player's colour, with its extras on
  const MONSTER = {   // where each extra goes (the Fun monster's spots), behind the body or in front
    behind: { wings: [14, 108, 386, 232], balloon: [18, 36, 92, 250], tail: [276, 254, 382, 326], horns: [100, 52, 300, 134], tentacles: [32, 222, 368, 338] },
    front: { skates: [122, 320, 278, 384], nappy: [108, 310, 292, 370], tutu: [98, 294, 302, 346], badge: [180, 258, 220, 326], eye3: [178, 124, 222, 168],
      glasses: [84, 176, 316, 228], fangs: [172, 264, 228, 292], tongue: [184, 266, 216, 304], plasters: [98, 136, 152, 186], crown: [146, 54, 254, 122] },
  };
  function monster(owned, opts){
    const { t, d, o } = start(owned, opts), id = 'monster', h = o.h, M = MONSTER;
    const put = (k, b) => img(id, k, fit(id, k, b));
    let b = back(id) + E(200, 372, 140, 16, '#000000', { opacity: 0.45, filter: BLUR(6) });
    if(h('smell')) b += '<g filter="' + BLUR(1.5) + '" opacity="0.6">' + S('M62 330 q-12 -18 0 -36 t0 -36 M338 330 q12 -18 0 -36 t0 -36 M44 360 q-10 -14 0 -28 M356 360 q10 -14 0 -28', '#8BC34A', 6) + '</g>';
    b += '<g filter="url(#ds)">' + Object.keys(M.behind).filter(h).map(k => put(k, M.behind[k])).join('') + '</g>';
    b += '<g filter="url(#ds)">' + img(id, 'base', fit(id, 'base', [62, 96, 338, 378]), { filter: tint(d, t, 0.75) }) + '</g>';
    if(h('spots')) b += '<g opacity="0.45">' + [[128, 172, 14], [276, 160, 11], [112, 290, 12], [292, 288, 15], [248, 128, 8], [150, 126, 7]].map(p => C(p[0], p[1], p[2], shade(t, -0.55), { filter: BLUR(1) })).join('') + '</g>';
    b += '<g filter="url(#ds1)">' + Object.keys(M.front).filter(h).map(k => k === 'plasters' ? put(k, M.front[k]) + img(id, k, fit(id, k, [264, 216, 304, 256]), { rot: 30 }) : put(k, M.front[k])).join('') + '</g>';
    return finish(d, b);
  }
  monster.drawn = ['spots', 'smell'];
  monster.needs = ['scene', 'base'];

  const OWN = { pizza, burger, icecream, monster };
  // a challenge has Photo pictures once its background is in; anything missing is drawn (scenes) or the whole
  // picture is Real (the four above, which need every photo they use)
  function has(id){ return !!(PH[id] && PH[id].files && PH[id].files.scene) && (!OWN[id] || OWN[id].needs.every(p => size(id, p))); }
  function draw(id, owned, opts){
    const own = OWN[id];
    if(!has(id) || (own && !own.needs.every(p => size(id, p))) || (own && owned.some(i => own.drawn.indexOf(i) < 0 && !size(id, i) && !(i === 'patty2' && size(id, 'patty'))))) return RL.REAL[id](owned, opts);
    if(own) return own(owned, opts);
    return (draw[id] = draw[id] || scene(id))(owned, opts);
  }
  // every photo a challenge uses, to fetch them all at the start of a game (so they play with no signal)
  const files = id => has(id) ? Object.keys(PH[id].files).map(p => src(id, p)) : [];
  const api = { has, draw, files, use(p){ PH = p || {}; Object.keys(draw).forEach(k => delete draw[k]); }, TUNE, MONSTER };
  if(node) module.exports = api;
  else root.TwentyPhoto = api;
})(typeof window !== 'undefined' ? window : globalThis);
