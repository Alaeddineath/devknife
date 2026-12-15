/*
 * DevKnife colour tools: read HEX, RGB, HSL or a CSS colour name, convert
 * between them (OKLCH included), check WCAG contrast and build a tint scale.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else (root.DK = root.DK || {}).color = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // The CSS named colours, packed as name:hex pairs.
  const NAMES = ('aliceblue:f0f8ff antiquewhite:faebd7 aqua:00ffff aquamarine:7fffd4 azure:f0ffff beige:f5f5dc bisque:ffe4c4 ' +
    'black:000000 blanchedalmond:ffebcd blue:0000ff blueviolet:8a2be2 brown:a52a2a burlywood:deb887 cadetblue:5f9ea0 ' +
    'chartreuse:7fff00 chocolate:d2691e coral:ff7f50 cornflowerblue:6495ed cornsilk:fff8dc crimson:dc143c cyan:00ffff ' +
    'darkblue:00008b darkcyan:008b8b darkgoldenrod:b8860b darkgray:a9a9a9 darkgreen:006400 darkgrey:a9a9a9 darkkhaki:bdb76b ' +
    'darkmagenta:8b008b darkolivegreen:556b2f darkorange:ff8c00 darkorchid:9932cc darkred:8b0000 darksalmon:e9967a ' +
    'darkseagreen:8fbc8f darkslateblue:483d8b darkslategray:2f4f4f darkslategrey:2f4f4f darkturquoise:00ced1 darkviolet:9400d3 ' +
    'deeppink:ff1493 deepskyblue:00bfff dimgray:696969 dimgrey:696969 dodgerblue:1e90ff firebrick:b22222 floralwhite:fffaf0 ' +
    'forestgreen:228b22 fuchsia:ff00ff gainsboro:dcdcdc ghostwhite:f8f8ff gold:ffd700 goldenrod:daa520 gray:808080 grey:808080 ' +
    'green:008000 greenyellow:adff2f honeydew:f0fff0 hotpink:ff69b4 indianred:cd5c5c indigo:4b0082 ivory:fffff0 khaki:f0e68c ' +
    'lavender:e6e6fa lavenderblush:fff0f5 lawngreen:7cfc00 lemonchiffon:fffacd lightblue:add8e6 lightcoral:f08080 ' +
    'lightcyan:e0ffff lightgoldenrodyellow:fafad2 lightgray:d3d3d3 lightgreen:90ee90 lightgrey:d3d3d3 lightpink:ffb6c1 ' +
    'lightsalmon:ffa07a lightseagreen:20b2aa lightskyblue:87cefa lightslategray:778899 lightslategrey:778899 ' +
    'lightsteelblue:b0c4de lightyellow:ffffe0 lime:00ff00 limegreen:32cd32 linen:faf0e6 magenta:ff00ff maroon:800000 ' +
    'mediumaquamarine:66cdaa mediumblue:0000cd mediumorchid:ba55d3 mediumpurple:9370db mediumseagreen:3cb371 ' +
    'mediumslateblue:7b68ee mediumspringgreen:00fa9a mediumturquoise:48d1cc mediumvioletred:c71585 midnightblue:191970 ' +
    'mintcream:f5fffa mistyrose:ffe4e1 moccasin:ffe4b5 navajowhite:ffdead navy:000080 oldlace:fdf5e6 olive:808000 ' +
    'olivedrab:6b8e23 orange:ffa500 orangered:ff4500 orchid:da70d6 palegoldenrod:eee8aa palegreen:98fb98 ' +
    'paleturquoise:afeeee palevioletred:db7093 papayawhip:ffefd5 peachpuff:ffdab9 peru:cd853f pink:ffc0cb plum:dda0dd ' +
    'powderblue:b0e0e6 purple:800080 rebeccapurple:663399 red:ff0000 rosybrown:bc8f8f royalblue:4169e1 saddlebrown:8b4513 ' +
    'salmon:fa8072 sandybrown:f4a460 seagreen:2e8b57 seashell:fff5ee sienna:a0522d silver:c0c0c0 skyblue:87ceeb ' +
    'slateblue:6a5acd slategray:708090 slategrey:708090 snow:fffafa springgreen:00ff7f steelblue:4682b4 tan:d2b48c teal:008080 ' +
    'thistle:d8bfd8 tomato:ff6347 turquoise:40e0d0 violet:ee82ee wheat:f5deb3 white:ffffff whitesmoke:f5f5f5 yellow:ffff00 ' +
    'yellowgreen:9acd32').split(' ').reduce(function (m, pair) { const p = pair.split(':'); m[p[0]] = p[1]; return m; }, {});

  const clamp = function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); };
  const round = function (v, d) { const f = Math.pow(10, d || 0); return Math.round(v * f) / f; };

  function fromHex(h) {
    let s = h.replace('#', '');
    if (s.length === 3 || s.length === 4) s = s.split('').map(function (c) { return c + c; }).join('');
    if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(s)) return null;
    return { r: parseInt(s.slice(0, 2), 16), g: parseInt(s.slice(2, 4), 16), b: parseInt(s.slice(4, 6), 16), a: s.length === 8 ? round(parseInt(s.slice(6), 16) / 255, 3) : 1 };
  }

  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
    const k = function (n) { return (n + h / 30) % 12; };
    const a = s * Math.min(l, 1 - l);
    const f = function (n) { return l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); };
    return { r: Math.round(f(0) * 255), g: Math.round(f(8) * 255), b: Math.round(f(4) * 255) };
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return { h: round(h), s: round(s * 100), l: round(l * 100) };
  }

  function num(part, scale) {
    const p = part.trim();
    if (/%$/.test(p)) return parseFloat(p) / 100 * scale;
    return parseFloat(p);
  }

  function parse(input) {
    const s = String(input || '').trim().toLowerCase();
    if (!s) return null;
    if (NAMES[s]) return Object.assign(fromHex(NAMES[s]), { name: s });
    if (s === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
    if (/^#?[0-9a-f]{3,8}$/.test(s)) return fromHex(s);
    let m = /^rgba?\(\s*([^)]+)\)$/.exec(s);
    if (m) {
      const parts = m[1].split(/[\s,/]+/).filter(Boolean);
      if (parts.length < 3 || parts.length > 4) return null;
      const r = num(parts[0], 255), g = num(parts[1], 255), b = num(parts[2], 255);
      const a = parts[3] === undefined ? 1 : num(parts[3], 1);
      if ([r, g, b, a].some(isNaN)) return null;
      return { r: Math.round(clamp(r, 0, 255)), g: Math.round(clamp(g, 0, 255)), b: Math.round(clamp(b, 0, 255)), a: clamp(a, 0, 1) };
    }
    m = /^hsla?\(\s*([^)]+)\)$/.exec(s);
    if (m) {
      const parts = m[1].split(/[\s,/]+/).filter(Boolean);
      if (parts.length < 3 || parts.length > 4) return null;
      const h = parseFloat(parts[0]), sat = parseFloat(parts[1]), l = parseFloat(parts[2]);
      const a = parts[3] === undefined ? 1 : num(parts[3], 1);
      if ([h, sat, l, a].some(isNaN)) return null;
      return Object.assign(hslToRgb(h, clamp(sat, 0, 100), clamp(l, 0, 100)), { a: clamp(a, 0, 1) });
    }
    return null;
  }

  function toHex(c) {
    const h = function (v) { return Math.round(v).toString(16).padStart(2, '0'); };
    return '#' + h(c.r) + h(c.g) + h(c.b) + (c.a < 1 ? h(c.a * 255) : '');
  }

  function toRgb(c) {
    return c.a < 1 ? 'rgb(' + c.r + ' ' + c.g + ' ' + c.b + ' / ' + round(c.a, 2) + ')' : 'rgb(' + c.r + ', ' + c.g + ', ' + c.b + ')';
  }

  function toHsl(c) {
    const h = rgbToHsl(c.r, c.g, c.b);
    return c.a < 1 ? 'hsl(' + h.h + ' ' + h.s + '% ' + h.l + '% / ' + round(c.a, 2) + ')' : 'hsl(' + h.h + ', ' + h.s + '%, ' + h.l + '%)';
  }

  function lin(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }

  // OKLCH, the perceptual colour space modern CSS uses.
  function toOklch(c) {
    const r = lin(c.r), g = lin(c.g), b = lin(c.b);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
    const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
    const C = Math.sqrt(A * A + B * B);
    let H = Math.atan2(B, A) * 180 / Math.PI;
    if (H < 0) H += 360;
    return 'oklch(' + round(L * 100, 1) + '% ' + round(C, 3) + ' ' + (C < 0.0005 ? 0 : round(H, 1)) + (c.a < 1 ? ' / ' + round(c.a, 2) : '') + ')';
  }

  function luminance(c) { return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b); }

  function contrast(fg, bg) {
    const a = luminance(fg), b = luminance(bg);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const r = Math.floor(ratio * 100) / 100;
    return { ratio: r, aa: r >= 4.5, aaLarge: r >= 3, aaa: r >= 7, aaaLarge: r >= 4.5 };
  }

  function mix(a, b, t) {
    return { r: Math.round(a.r + (b.r - a.r) * t), g: Math.round(a.g + (b.g - a.g) * t), b: Math.round(a.b + (b.b - a.b) * t), a: 1 };
  }

  // A 50-900 scale like design systems use: lighter tints above 500, darker shades below.
  function scale(c) {
    const white = { r: 255, g: 255, b: 255 }, black = { r: 10, g: 10, b: 14 };
    const steps = [[50, 0.92], [100, 0.8], [200, 0.62], [300, 0.44], [400, 0.22], [500, 0], [600, -0.16], [700, -0.34], [800, -0.5], [900, -0.66]];
    return steps.map(function (s) {
      const col = s[1] >= 0 ? mix(c, white, s[1]) : mix(c, black, -s[1]);
      return { step: s[0], hex: toHex(col) };
    });
  }

  function bestText(c) {
    return contrast({ r: 255, g: 255, b: 255 }, c).ratio >= contrast({ r: 17, g: 17, b: 17 }, c).ratio ? '#ffffff' : '#111111';
  }

  return { parse: parse, toHex: toHex, toRgb: toRgb, toHsl: toHsl, toOklch: toOklch, contrast: contrast, scale: scale, luminance: luminance, bestText: bestText, NAMES: NAMES };
});
