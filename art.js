// The works' paintings: one print per design, drawn in SVG so they stay sharp at any size and cost almost nothing to load.
// Each fills the whole 100 x 125 canvas and keeps its lower third quiet, where the couple's names are set over it on the page.
// The 3D gallery paints the same SVG onto its canvases (aisle.js artTex), so system fonts only, and ids unique per work.
window.awArt = (() => {
  let seed = 7; const r = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a) };
  const sv = s => `<svg viewBox="0 0 100 125" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}</svg>`;
  // fine paper grain over the whole print, so it reads as printed, not drawn
  const grain = (id, o = .1) => `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .45 0 0 0 0 .4 0 0 0 ${o} 0"/></filter><rect width="100" height="125" filter="url(#${id})"/>`;
  const glow = (id, c, o = 1) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
  const fade = (id, c, from = 70) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset="1" stop-color="${c}" stop-opacity=".95"/></linearGradient><rect y="${from}" width="100" height="${125 - from}" fill="url(#${id})"/>`;

  // 1 The Red Thread: one crimson thread from each side, knotted at the heart, over an ink circle on warm paper
  const thread = (() => {
    const A = 'M-4 12 C 22 8, 36 26, 41 40 C 46 55, 29 61, 37 70 C 45 79, 61 71, 57 58 C 53 46, 36 49, 44 61 C 49 69, 51 76, 50 86';
    const B = 'M104 18 C 79 14, 65 29, 59 41 C 53 55, 71 61, 63 70 C 55 79, 39 71, 43 58 C 47 46, 64 49, 56 61 C 51 69, 49 76, 50 86';
    return sv(`<defs><radialGradient id="a1p" cx=".5" cy=".3" r=".9"><stop offset="0" stop-color="#fffdf7"/><stop offset="1" stop-color="#ece3d3"/></radialGradient>
${glow('a1b', '#e2384d', .26)}<linearGradient id="a1t" x1="0" x2="1"><stop offset="0" stop-color="#8f1022"/><stop offset=".5" stop-color="#e3263f"/><stop offset="1" stop-color="#8f1022"/></linearGradient>
<filter id="a1s" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.1"/></filter></defs>
<rect width="100" height="125" fill="url(#a1p)"/>
<circle cx="50" cy="56" r="31" fill="none" stroke="#2a1f1c" stroke-opacity=".08" stroke-width="8" stroke-linecap="round" stroke-dasharray="150 45" transform="rotate(-60 50 56)"/>
<circle cx="50" cy="56" r="31" fill="none" stroke="#2a1f1c" stroke-opacity=".05" stroke-width="2" stroke-dasharray="120 75" transform="rotate(-40 50 56)"/>
<ellipse cx="50" cy="60" rx="24" ry="20" fill="url(#a1b)"/>
<g fill="none" stroke-linecap="round"><path d="${A}" stroke="#3b0a10" stroke-opacity=".22" stroke-width="1.8" filter="url(#a1s)" transform="translate(1.2 2)"/><path d="${B}" stroke="#3b0a10" stroke-opacity=".22" stroke-width="1.8" filter="url(#a1s)" transform="translate(1.2 2)"/>
<path d="${A}" stroke="url(#a1t)" stroke-width="1.5"/><path d="${B}" stroke="url(#a1t)" stroke-width="1.5"/>
<path d="${A}" stroke="#ff9aa6" stroke-opacity=".55" stroke-width=".35" transform="translate(-.3 -.3)"/><path d="${B}" stroke="#ff9aa6" stroke-opacity=".55" stroke-width=".35" transform="translate(-.3 -.3)"/></g>
<g transform="translate(83 8)"><rect width="10" height="10" rx="1.2" fill="#c41f30"/><path d="M2.5 3h5M5 3v5M2.8 5.5h4.4M3 8h4" stroke="#fdf3ee" stroke-width=".8" stroke-linecap="round"/></g>
${grain('a1g', .07)}`);
  })();

  // 2 The Garden of Yes: a night garden in flower under the moon, fireflies drifting
  const garden = (() => {
    const kinds = [
      (x, y, c) => [0, 72, 144, 216, 288].map(a => `<ellipse cx="${x}" cy="${y - 4.2}" rx="2.7" ry="4.4" fill="${c}" transform="rotate(${a} ${x} ${y})"/>`).join('') + `<circle cx="${x}" cy="${y}" r="1.6" fill="#3a2418"/>`,
      (x, y, c) => Array.from({ length: 12 }, (_, k) => `<ellipse cx="${x}" cy="${y - 3.6}" rx=".9" ry="3.6" fill="${c}" transform="rotate(${k * 30} ${x} ${y})"/>`).join('') + `<circle cx="${x}" cy="${y}" r="1.7" fill="#ffc83d"/>`,
      (x, y, c) => `<path d="M${x - 3.4} ${y - 1} Q${x - 4} ${y - 8} ${x - 1.5} ${y - 6} L${x} ${y - 9} L${x + 1.5} ${y - 6} Q${x + 4} ${y - 8} ${x + 3.4} ${y - 1} Q${x} ${y + 2.5} ${x - 3.4} ${y - 1}Z" fill="${c}"/>`,
    ];
    const F = [[16, 62, 2, '#ff7b5c'], [30, 50, 0, '#ffd166'], [44, 64, 1, '#ffffff'], [56, 44, 0, '#f7a8c9'], [70, 58, 2, '#b9a6ff'], [84, 48, 1, '#ffe3a1'], [24, 72, 0, '#7fd1ff'], [78, 70, 0, '#ff9e7a'], [62, 74, 1, '#f7a8c9'], [38, 78, 2, '#ffd166']];
    return sv(`<defs><linearGradient id="a2s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1812"/><stop offset=".7" stop-color="#1a3125"/><stop offset="1" stop-color="#1d3326"/></linearGradient>${glow('a2m', '#f6efd9', .45)}${glow('a2f', '#ffe9a8', .8)}${glow('a2h', '#ffffff', .25)}</defs>
<rect width="100" height="125" fill="url(#a2s)"/>
${Array.from({ length: 40 }, () => `<circle cx="${r(0, 100).toFixed(1)}" cy="${r(0, 45).toFixed(1)}" r="${r(.15, .45).toFixed(2)}" fill="#fff" opacity="${r(.3, .9).toFixed(2)}"/>`).join('')}
<circle cx="76" cy="20" r="24" fill="url(#a2m)"/><circle cx="76" cy="20" r="7" fill="#f6efd9"/><circle cx="73.6" cy="18.4" r="1.6" fill="#e6dcc1"/><circle cx="78.5" cy="22.5" r="1.1" fill="#e6dcc1"/>
<path d="M0 74 Q18 62 36 70 T72 66 T100 70 V125 H0Z" fill="#142a1f"/><path d="M0 84 Q25 76 50 82 T100 80 V125 H0Z" fill="#10231a"/>
${F.map(([x, y, k, c]) => `<path d="M${x} 104 Q${x - 3} ${(y + 104) / 2} ${x} ${y}" stroke="#4f8a5b" stroke-width=".9" fill="none"/><ellipse cx="${x - 2.4}" cy="${(y + 104) / 2 + 4}" rx="1.3" ry="3.4" fill="#4f8a5b" transform="rotate(-35 ${x - 2.4} ${(y + 104) / 2 + 4})"/><circle cx="${x}" cy="${y - 3}" r="9" fill="url(#a2h)"/>${kinds[k](x, y, c)}`).join('')}
${Array.from({ length: 70 }, () => { const x = r(-2, 102); return `<path d="M${x.toFixed(1)} 125 Q${(x + r(-3, 3)).toFixed(1)} ${r(98, 106).toFixed(1)} ${(x + r(-4, 4)).toFixed(1)} ${r(86, 98).toFixed(1)}" stroke="#0c1c14" stroke-width="${r(.6, 1.2).toFixed(2)}" fill="none"/>` }).join('')}
${Array.from({ length: 14 }, () => { const x = r(6, 94).toFixed(1), y = r(30, 80).toFixed(1); return `<circle cx="${x}" cy="${y}" r="3" fill="url(#a2f)"/><circle cx="${x}" cy="${y}" r=".5" fill="#fff6c9"/>` }).join('')}
${fade('a2d', '#1d3326', 88)}${grain('a2g', .09)}`);
  })();

  // 3 Side A / Side B: an LP sliding out of its sleeve, on a mid-century sunburst
  const record = (() => {
    const rays = Array.from({ length: 24 }, (_, k) => { const a = k * Math.PI / 12, b = a + Math.PI / 24, R = 120; return `<path d="M62 46 L${(62 + R * Math.cos(a)).toFixed(1)} ${(46 + R * Math.sin(a)).toFixed(1)} L${(62 + R * Math.cos(b)).toFixed(1)} ${(46 + R * Math.sin(b)).toFixed(1)}Z" fill="#ff7d52"/>` }).join('');
    return sv(`<defs>${glow('a3l', '#fff', .5)}<linearGradient id="a3sh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".48" stop-color="#fff" stop-opacity=".22"/><stop offset=".52" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="a3v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22325c"/><stop offset="1" stop-color="#121b36"/></linearGradient><filter id="a3b"><feGaussianBlur stdDeviation="1.6"/></filter></defs>
<rect width="100" height="125" fill="#ff6a3d"/>${rays}
<circle cx="64" cy="48" r="31" fill="#000" opacity=".3" filter="url(#a3b)" transform="translate(2 3)"/>
<circle cx="64" cy="46" r="31" fill="#0c0a09"/>
${Array.from({ length: 15 }, (_, k) => `<circle cx="64" cy="46" r="${(29 - k * 1.1).toFixed(1)}" fill="none" stroke="#2b2522" stroke-width=".35"/>`).join('')}
<circle cx="64" cy="46" r="30" fill="url(#a3sh)"/>
<circle cx="64" cy="46" r="10.5" fill="#f9b8c6"/><circle cx="64" cy="46" r="10.5" fill="none" stroke="#e897a8" stroke-width=".6"/>
<text x="64" y="43" font-family="Georgia,serif" font-size="2.8" text-anchor="middle" fill="#2a1a14" letter-spacing=".4">SIDE A</text><path d="M58 47.5h12M59.5 50h9" stroke="#2a1a14" stroke-width=".3"/><circle cx="64" cy="46" r="1" fill="#1a0f0b"/>
<rect x="3" y="16" width="62" height="62" fill="#000" opacity=".3" filter="url(#a3b)" transform="translate(2 3)"/>
<rect x="3" y="15" width="62" height="62" fill="url(#a3v)"/>
${[0, 1, 2, 3, 4].map(k => `<circle cx="34" cy="46" r="${24 - k * 5}" fill="none" stroke="${['#ff6a3d', '#f9b8c6', '#ffd166', '#f9b8c6', '#ff6a3d'][k]}" stroke-width="2.2"/>`).join('')}
<circle cx="34" cy="46" r="3" fill="#ffd166"/>
<text x="8" y="25" font-family="Georgia,serif" font-size="5.5" font-weight="bold" fill="#fff4e6">A</text><text x="55" y="72" font-family="Georgia,serif" font-size="5.5" font-weight="bold" fill="#fff4e6" text-anchor="end">B</text>
<path d="M3 15h62v62H3z" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width=".6"/>
${grain('a3g', .1)}`);
  })();

  // 4 By Candlelight: three candles in a dark room, warm halos and a pool of light on the table
  const candles = (() => {
    const C = [[33, 36, 5.5], [51, 50, 7], [68, 28, 5]];   // x, height, half-width
    const base = 80;
    return sv(`<defs><radialGradient id="a4bg" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#3a2414"/><stop offset=".55" stop-color="#1a100b"/><stop offset="1" stop-color="#0c0806"/></radialGradient>
${glow('a4h', '#ffc46b', .55)}${glow('a4i', '#fff3c4', .9)}<linearGradient id="a4w" x1="0" x2="1"><stop offset="0" stop-color="#c9b18a"/><stop offset=".35" stop-color="#f6ead3"/><stop offset="1" stop-color="#b59a72"/></linearGradient>
<linearGradient id="a4f" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#5a7bd6"/><stop offset=".18" stop-color="#ffb23f"/><stop offset=".6" stop-color="#ffd77a"/><stop offset="1" stop-color="#fff6d6"/></linearGradient>
<radialGradient id="a4p" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".35"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient></defs>
<rect width="100" height="125" fill="url(#a4bg)"/>
<rect y="${base}" width="100" height="${125 - base}" fill="#140c08"/><ellipse cx="50" cy="${base + 1}" rx="44" ry="7" fill="url(#a4p)"/>
${C.map(([x, h, w]) => { const t = base - h; return `<circle cx="${x}" cy="${t - 7}" r="${18 + h / 4}" fill="url(#a4h)"/>
<rect x="${x - w}" y="${t}" width="${w * 2}" height="${h}" fill="url(#a4w)"/>
<path d="M${x - w} ${t + 1} q${w * .4} ${-2} ${w} ${-1} q${w * .6} 1 ${w} 1 v3 q-1 0 -1.2 ${h * .22} q-.6 1.2 -1.2 0 q-.3 ${-h * .14} -1 ${-h * .14} q-.8 0 -1 ${h * .3} q-.5 1 -1 0 q-.2 ${-h * .2} ${-w * 2 + 4.4} ${-h * .32}z" fill="#fbf2e2"/>
<ellipse cx="${x}" cy="${t}" rx="${w}" ry="1.2" fill="#f3e3c6"/>
<path d="M${x} ${t} v-2.2" stroke="#2a1a10" stroke-width=".5"/>
<circle cx="${x}" cy="${t - 6}" r="5" fill="url(#a4i)"/>
<path d="M${x} ${t - 12.5} C${x + 2.6} ${t - 8} ${x + 3} ${t - 5} ${x} ${t - 2} C${x - 3} ${t - 5} ${x - 2.6} ${t - 8} ${x} ${t - 12.5}Z" fill="url(#a4f)"/>
<path d="M${x} ${t - 9} C${x + 1.2} ${t - 6.5} ${x + 1.2} ${t - 4.4} ${x} ${t - 3} C${x - 1.2} ${t - 4.4} ${x - 1.2} ${t - 6.5} ${x} ${t - 9}Z" fill="#fffbea"/>
<ellipse cx="${x + 1}" cy="${base + 1.5}" rx="${w + 3}" ry="1.4" fill="#000" opacity=".45"/>` }).join('')}
${grain('a4g', .12)}`);
  })();

  // 5 Two Inks: real marbling, two colours combed into each other, veined with gold
  const marble = (() => {
    const cols = ['#1f4fd1', '#f3efe6', '#ff4f2e', '#14275e', '#f3efe6', '#ff8a5c', '#1f4fd1', '#f3efe6', '#b83a2a', '#5c7fe6', '#f3efe6', '#ff4f2e', '#1f4fd1', '#f3efe6'];
    const bands = cols.map((c, k) => { const y = k * 7.5 - 6; return `<path d="M-10 ${y} C 20 ${y - 9}, 38 ${y + 11}, 55 ${y} S 85 ${y - 8}, 112 ${y + 3} V${y + 12} C 85 ${y + 4}, 72 ${y + 16}, 55 ${y + 9} S 18 ${y + 2}, -10 ${y + 12}Z" fill="${c}"/>` }).join('');
    const veins = Array.from({ length: 9 }, (_, k) => { const y = k * 11 + 2; return `<path d="M-10 ${y} C 22 ${y - 8}, 40 ${y + 12}, 56 ${y + 1} S 86 ${y - 7}, 112 ${y + 4}" fill="none" stroke="#d6a640" stroke-width=".45" stroke-opacity=".9"/>` }).join('');
    return sv(`<defs><filter id="a5m" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".018 .03" numOctaves="2" seed="11" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="14" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="a5w" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="5" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="3.5" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="a5s" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.4"/></filter>
<radialGradient id="a5c" cx=".5" cy=".45" r=".5"><stop offset="0" stop-color="#f3efe6"/><stop offset=".75" stop-color="#f3efe6" stop-opacity=".85"/><stop offset="1" stop-color="#f3efe6" stop-opacity="0"/></radialGradient></defs>
<rect width="100" height="125" fill="#f3efe6"/>
<g filter="url(#a5m)" opacity=".75">${bands}${veins}</g>
<circle cx="50" cy="54" r="34" fill="url(#a5c)"/>
${['#14275e', '#f3efe6', '#ff4f2e', '#f3efe6', '#1f4fd1', '#f3efe6', '#ff8a5c', '#f3efe6', '#1f4fd1', '#d6a640', '#ff4f2e'].map((c, k) => { const q = 1 - k * .085; return `<path d="M50 ${46 - 10 * q} C ${50 + 6 * q} ${46 - 24 * q}, ${50 + 30 * q} ${46 - 18 * q}, ${50 + 26 * q} ${46 + 2 * q} C ${50 + 22 * q} ${46 + 18 * q}, ${50 + 6 * q} ${46 + 26 * q}, 50 ${46 + 38 * q} C ${50 - 6 * q} ${46 + 26 * q}, ${50 - 22 * q} ${46 + 18 * q}, ${50 - 26 * q} ${46 + 2 * q} C ${50 - 30 * q} ${46 - 18 * q}, ${50 - 6 * q} ${46 - 24 * q}, 50 ${46 - 10 * q}Z" fill="${c}" filter="url(#a5w)"/>` }).join('')}
${fade('a5d', '#eef1f4', 84)}${grain('a5g', .06)}`);
  })();

  // 6 Par Avion: an airmail letter with stamp and postmark, paper planes looping across the sky
  const airmail = (() => sv(`<defs><linearGradient id="a6s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ccdfa"/><stop offset="1" stop-color="#d8ecff"/></linearGradient>
<pattern id="a6b" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#fdfbf5"/><rect width="2.6" height="8" fill="#cc2936"/><rect x="4" width="2.6" height="8" fill="#1d3fa3"/></pattern>
<filter id="a6c"><feGaussianBlur stdDeviation="2.2"/></filter><filter id="a6d"><feGaussianBlur stdDeviation=".9"/></filter></defs>
<rect width="100" height="125" fill="url(#a6s)"/>
<g fill="#fff" opacity=".85" filter="url(#a6c)"><ellipse cx="18" cy="22" rx="16" ry="5"/><ellipse cx="80" cy="14" rx="18" ry="5"/><ellipse cx="72" cy="88" rx="26" ry="6"/></g>
<path d="M8 40 C 22 20, 42 18, 50 26 S 70 34, 84 22" fill="none" stroke="#1d3fa3" stroke-opacity=".45" stroke-width=".5" stroke-dasharray="1.2 1.6"/>
<g transform="translate(86 21) rotate(-22)"><path d="M6 0 L-6 -4 L-3 0Z" fill="#fff"/><path d="M6 0 L-6 3.4 L-3 0Z" fill="#c9d8ee"/><path d="M6 0 L-3 0" stroke="#9fb3d1" stroke-width=".2"/></g>
<path d="M92 50 C 80 40, 70 48, 74 40" fill="none" stroke="#1d3fa3" stroke-opacity=".35" stroke-width=".45" stroke-dasharray="1.2 1.6"/>
<g transform="translate(70 37) rotate(-140) scale(.75)"><path d="M6 0 L-6 -4 L-3 0Z" fill="#fff"/><path d="M6 0 L-6 3.4 L-3 0Z" fill="#c9d8ee"/></g>
<g transform="rotate(-7 50 60)">
<rect x="14" y="40" width="72" height="44" fill="#0b1f55" opacity=".25" filter="url(#a6d)" transform="translate(1.5 2.5)"/>
<rect x="14" y="40" width="72" height="44" fill="url(#a6b)"/><rect x="17" y="43" width="66" height="38" fill="#fdfbf5"/>
<path d="M17 43 L50 64 L83 43" fill="none" stroke="#d9d2c2" stroke-width=".6"/>
<g transform="translate(66 46)"><rect x="-.8" y="-.8" width="14.6" height="17.6" fill="#fff" stroke="#fff" stroke-width="1.6" stroke-dasharray=".1 1.2" stroke-linecap="round"/><rect width="13" height="16" fill="#cc2936"/><rect x="1.2" y="1.2" width="10.6" height="13.6" fill="#ffd9c2"/>
<path d="M6.5 11 C 2 8, 2.6 4.4, 5 4.6 C 6 4.7, 6.5 5.6, 6.5 6.3 C 6.5 5.6, 7 4.7, 8 4.6 C 10.4 4.4, 11 8, 6.5 11Z" fill="#cc2936"/><text x="6.5" y="14.2" font-family="Georgia,serif" font-size="1.9" text-anchor="middle" fill="#1d3fa3">PAR AVION</text></g>
<g fill="none" stroke="#1d3fa3" stroke-opacity=".75" stroke-width=".5"><circle cx="64" cy="59" r="6.5"/><circle cx="64" cy="59" r="4.6"/><path d="M71 55 q3 -1.5 6 0 t6 0 t6 0 M71 58 q3 -1.5 6 0 t6 0 t6 0 M71 61 q3 -1.5 6 0 t6 0 t6 0"/></g>
<text x="64" y="60" font-family="Georgia,serif" font-size="1.7" text-anchor="middle" fill="#1d3fa3" fill-opacity=".8">LISBOA</text>
<path d="M24 68h26M24 72h20M24 76h24" stroke="#8c93a8" stroke-width=".5"/></g>
${grain('a6g', .07)}`))();

  // 7 The Flip Book: an open magazine on deep green, its right-hand page curling over at the corner to show the back
  // (18 bokeh lights x 4 r() calls: the same draws the pop-up book made, so every painting after this one stays as it was)
  const flipbook = (() => sv(`<defs><radialGradient id="a7bg" cx=".5" cy=".35" r=".85"><stop offset="0" stop-color="#24574a"/><stop offset="1" stop-color="#0b241d"/></radialGradient>
${glow('a7l', '#f3d9a4', .5)}<filter id="a7b"><feGaussianBlur stdDeviation="1.6"/></filter>
<linearGradient id="a7pl" x1="0" x2="1"><stop offset="0" stop-color="#f4f2ea"/><stop offset=".88" stop-color="#fdfcf8"/><stop offset="1" stop-color="#d6d2c6"/></linearGradient>
<linearGradient id="a7pr" x1="0" x2="1"><stop offset="0" stop-color="#d6d2c6"/><stop offset=".12" stop-color="#fdfcf8"/><stop offset="1" stop-color="#f4f2ea"/></linearGradient>
<linearGradient id="a7ph" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2b880"/><stop offset=".55" stop-color="#d9775a"/><stop offset=".56" stop-color="#3c4f5c"/><stop offset="1" stop-color="#1e2c33"/></linearGradient>
<linearGradient id="a7or" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2b22"/><stop offset="1" stop-color="#3d5a35"/></linearGradient>
<linearGradient id="a7bk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffefa"/><stop offset="1" stop-color="#dcd8cc"/></linearGradient>
<pattern id="a7d" width="1.6" height="1.6" patternUnits="userSpaceOnUse"><circle cx=".8" cy=".8" r=".22" fill="#7d8580"/></pattern></defs>
<rect width="100" height="125" fill="url(#a7bg)"/>
${Array.from({ length: 18 }, () => `<circle cx="${r(0, 100).toFixed(1)}" cy="${r(0, 70).toFixed(1)}" r="${r(1.5, 4.5).toFixed(2)}" fill="#f3d9a4" opacity="${r(.06, .22).toFixed(2)}"/>`).join('')}
<ellipse cx="50" cy="44" rx="44" ry="34" fill="url(#a7l)" opacity=".35"/>
<ellipse cx="50" cy="76" rx="44" ry="4" fill="#000" opacity=".45" filter="url(#a7b)"/>
<rect x="8" y="16" width="42" height="58" fill="url(#a7pl)"/>
<rect x="50" y="16" width="42" height="58" fill="#ebe8df"/>
<path d="M50 16 H92 V58 L80 74 H50Z" fill="url(#a7pr)"/>
<rect x="14" y="21" width="30" height="21" fill="url(#a7ph)"/><circle cx="29" cy="31.5" r="3" fill="#ffd9a0" opacity=".85"/>
<rect x="14" y="45" width="20" height="3.2" fill="#103229"/>
${[50, 52.4, 54.8, 57.2, 59.6, 62].map(y => `<rect x="14" y="${y}" width="${y === 62 ? 18 : 30}" height=".7" fill="#9aa19c"/>`).join('')}
<rect x="10" y="22" width=".6" height="9" fill="#9aa19c"/>
<rect x="56" y="21" width="24" height="4" fill="#103229"/><rect x="56" y="27" width="16" height=".9" fill="#103229" opacity=".7"/>
<rect x="56" y="31" width="30" height="20" fill="url(#a7or)"/>
${[[60, 35], [65, 34], [70, 35.5], [75, 34.2], [80, 35], [84, 34.4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".5" fill="#ffe7a8"/>`).join('')}
<path d="M56 34.6 Q71 36.4 86 34.2" fill="none" stroke="#ffe7a8" stroke-width=".2" opacity=".7"/>
<rect x="56" y="54" width="18" height=".7" fill="#9aa19c"/><rect x="56" y="56.4" width="14" height=".7" fill="#9aa19c"/>
<rect x="78" y="17" width="12" height="7" fill="url(#a7d)"/>
<path d="M80 74 L92 58 L83.5 62.5 Q79.6 68 80 74Z" fill="#000" opacity=".28" filter="url(#a7b)"/>
<path d="M80 74 L92 58 Q85 59 80.5 62.2 Q78.8 68 80 74Z" fill="url(#a7bk)"/>
<path d="M80 74 L92 58" stroke="#b9b4a6" stroke-width=".3"/>
<path d="M50 16 V74" stroke="#bdb8ab" stroke-width=".5"/>
${grain('a7g', .08)}`))();

  // 8 The Lovers' Deck: three tarot cards fanned on velvet, The Lovers turned face up
  const tarot = (() => {
    const back = (x, a) => `<g transform="rotate(${a} ${x} 92)"><rect x="${x - 15}" y="26" width="30" height="48" rx="2" fill="#000" opacity=".35" transform="translate(1.5 2)"/><rect x="${x - 15}" y="26" width="30" height="48" rx="2" fill="#1b2347"/><rect x="${x - 13}" y="28" width="26" height="44" rx="1.4" fill="none" stroke="#c9a04a" stroke-width=".5"/>
${[[0, -12], [0, 12], [-7, 0], [7, 0], [0, 0]].map(([dx, dy]) => `<path d="M${x + dx} ${50 + dy - 3} L${x + dx + .8} ${50 + dy - .8} L${x + dx + 3} ${50 + dy} L${x + dx + .8} ${50 + dy + .8} L${x + dx} ${50 + dy + 3} L${x + dx - .8} ${50 + dy + .8} L${x + dx - 3} ${50 + dy} L${x + dx - .8} ${50 + dy - .8}Z" fill="#c9a04a"/>`).join('')}</g>`;
    return sv(`<defs><radialGradient id="a8bg" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#6a1a2c"/><stop offset=".6" stop-color="#3a0f19"/><stop offset="1" stop-color="#22070e"/></radialGradient>
<linearGradient id="a8c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf6ec"/><stop offset="1" stop-color="#eadfca"/></linearGradient>${glow('a8s', '#ffd98a', .7)}<linearGradient id="a8g2" x1="0" x2="1"><stop offset="0" stop-color="#a8792a"/><stop offset=".5" stop-color="#f3d58a"/><stop offset="1" stop-color="#a8792a"/></linearGradient></defs>
<rect width="100" height="125" fill="url(#a8bg)"/>
${Array.from({ length: 26 }, () => `<circle cx="${r(0, 100).toFixed(1)}" cy="${r(0, 100).toFixed(1)}" r="${r(.15, .5).toFixed(2)}" fill="#f3d58a" opacity="${r(.25, .8).toFixed(2)}"/>`).join('')}
${back(34, -16)}${back(66, 16)}
<rect x="35" y="20" width="30" height="50" rx="2" fill="#000" opacity=".4" transform="translate(1.5 2.5)"/>
<rect x="35" y="20" width="30" height="50" rx="2" fill="url(#a8c)"/><rect x="37" y="22" width="26" height="46" rx="1.4" fill="none" stroke="url(#a8g2)" stroke-width=".8"/><rect x="38.4" y="23.4" width="23.2" height="43.2" rx="1" fill="none" stroke="#c9a04a" stroke-width=".25"/>
<text x="50" y="27.6" font-family="Georgia,serif" font-size="2.6" text-anchor="middle" fill="#7a5a1e">VI</text>
<circle cx="50" cy="36" r="8" fill="url(#a8s)"/><circle cx="50" cy="36" r="3.4" fill="#e9b949"/>
${Array.from({ length: 12 }, (_, k) => { const a = k * Math.PI / 6; return `<path d="M${(50 + 4.6 * Math.cos(a)).toFixed(2)} ${(36 + 4.6 * Math.sin(a)).toFixed(2)} L${(50 + 7.4 * Math.cos(a)).toFixed(2)} ${(36 + 7.4 * Math.sin(a)).toFixed(2)}" stroke="#e9b949" stroke-width=".5"/>` }).join('')}
<path d="M44.5 60 C 44.5 52, 41 50, 43.5 47 C 45 45.4, 47.2 46.6, 47 48.6 C 46.8 51, 48.6 53, 48.6 60Z" fill="#3a0f19"/><circle cx="45.4" cy="44.6" r="1.6" fill="#3a0f19"/>
<path d="M55.5 60 C 55.5 52, 59 50, 56.5 47 C 55 45.4, 52.8 46.6, 53 48.6 C 53.2 51, 51.4 53, 51.4 60Z" fill="#1b2347"/><circle cx="54.6" cy="44.6" r="1.6" fill="#1b2347"/>
<path d="M47.6 51.4 Q50 53.6 52.4 51.4" fill="none" stroke="#c9a04a" stroke-width=".5"/>
<path d="M40 61h20" stroke="#c9a04a" stroke-width=".3"/><text x="50" y="65.4" font-family="Georgia,serif" font-size="2.4" letter-spacing=".5" text-anchor="middle" fill="#3a0f19">THE LOVERS</text>
${fade('a8d', '#3a0f19', 84)}${grain('a8g', .1)}`);
  })();

  // 9 The Wrong Train: an art-deco travel poster: a yellow train crossing a viaduct below a palace on the hill at sunset
  const train = (() => sv(`<defs><linearGradient id="a9s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#23305e"/><stop offset=".45" stop-color="#c8536a"/><stop offset=".75" stop-color="#ffb36b"/><stop offset="1" stop-color="#ffd59a"/></linearGradient></defs>
<rect width="100" height="125" fill="url(#a9s)"/><g transform="translate(0 -14)">
${Array.from({ length: 9 }, (_, k) => { const a = Math.PI + k * Math.PI / 8 + Math.PI / 32, b = a + Math.PI / 16; return `<path d="M50 70 L${(50 + 90 * Math.cos(a)).toFixed(1)} ${(70 + 90 * Math.sin(a)).toFixed(1)} L${(50 + 90 * Math.cos(b)).toFixed(1)} ${(70 + 90 * Math.sin(b)).toFixed(1)}Z" fill="#fff" opacity=".07"/>` }).join('')}
<circle cx="50" cy="66" r="15" fill="#ffe2a8"/><circle cx="50" cy="66" r="11" fill="#fff1cc"/>
<path d="M0 62 Q14 44 28 50 Q40 34 56 46 Q70 38 84 50 Q92 46 100 52 V80 H0Z" fill="#4b2a4a"/>
<g fill="#2e1a33"><rect x="34" y="34" width="3" height="10"/><path d="M33 34 L35.5 29 L38 34Z"/><rect x="39" y="36" width="9" height="8"/><path d="M38.6 36 Q43.5 30 48.4 36Z"/><rect x="49" y="31" width="2.6" height="13"/><circle cx="50.3" cy="30.4" r="2"/><rect x="52.6" y="37" width="6" height="7"/><path d="M52 37 L55.6 33.6 L59 37Z"/></g>
<path d="M0 72 Q30 62 60 70 T100 66 V96 H0Z" fill="#6b3046"/>
<path d="M-2 78 L102 72" stroke="#3a1426" stroke-width="2.6"/>
${Array.from({ length: 9 }, (_, k) => { const x = k * 12 - 2, y = 78 - k * .7; return `<path d="M${x} ${y + 1.3} V96 H${x + 12} V${y + .6} A6 6 0 0 0 ${x} ${y + 1.3}Z" fill="none" stroke="#3a1426" stroke-width="1.6"/>` }).join('')}
<g transform="translate(14 69.6) rotate(-3.3)"><rect x="0" y="0" width="22" height="6.4" rx="2.2" fill="#ffc145"/><rect x="23" y="0" width="22" height="6.4" rx="1.4" fill="#ffc145"/><rect x="46" y="0" width="22" height="6.4" rx="1.4" fill="#ffc145"/>
${[3, 8, 13, 26, 31, 36, 49, 54, 59].map(x => `<rect x="${x}" y="1.3" width="3.4" height="2.4" rx=".5" fill="#fff1cc"/>`).join('')}<rect y="4.6" width="68" height=".9" fill="#c8553d"/></g>
</g><path d="M0 82 H100 V125 H0Z" fill="#5b1a24"/><path d="M0 82 H100" stroke="#ffc145" stroke-width=".6"/>
${grain('a9g', .1)}`))();

  // 10 Sparklers: a heart written in sparkler light against the night, sparks flying off it
  const sparks = (() => {
    const pts = [];
    const H = t => [50 + 16 * Math.sin(t) ** 3, 44 - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))];
    for (let k = 0; k < 60; k++) pts.push(H(k / 60 * Math.PI * 2));
    const heart = 'M' + pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join(' L') + 'Z';
    const fly = Array.from({ length: 90 }, () => { const [x, y] = pts[r(0, 60) | 0], a = r(0, Math.PI * 2), l = r(1, 4.5); return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} l${(Math.cos(a) * l).toFixed(2)} ${(Math.sin(a) * l).toFixed(2)}" stroke="${r() < .5 ? '#fff6d6' : '#ffc76b'}" stroke-width="${r(.15, .35).toFixed(2)}" stroke-linecap="round" opacity="${r(.4, 1).toFixed(2)}"/>` }).join('');
    const tip = [62, 86];
    return sv(`<defs><linearGradient id="a10s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141a3d"/><stop offset=".65" stop-color="#0b0d1e"/><stop offset="1" stop-color="#07080f"/></linearGradient>
<filter id="a10b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter><filter id="a10c" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation=".6"/></filter>${glow('a10t', '#fff3c4', 1)}${glow('a10u', '#ffb84d', .5)}</defs>
<rect width="100" height="125" fill="url(#a10s)"/>
${Array.from({ length: 60 }, () => `<circle cx="${r(0, 100).toFixed(1)}" cy="${r(0, 80).toFixed(1)}" r="${r(.12, .4).toFixed(2)}" fill="#fff" opacity="${r(.2, .9).toFixed(2)}"/>`).join('')}
<path d="${heart}" fill="none" stroke="#ffb84d" stroke-width="3.2" opacity=".55" filter="url(#a10b)"/>
<path d="${heart}" fill="none" stroke="#ffe7a8" stroke-width="1.1" filter="url(#a10c)"/>
<path d="${heart}" fill="none" stroke="#fffbea" stroke-width=".45"/>
${fly}
<path d="M50 58 C 54 68, 58 78, ${tip[0]} ${tip[1]}" fill="none" stroke="#ffd98a" stroke-width=".5" stroke-opacity=".5" stroke-dasharray=".6 1.2"/>
<path d="M${tip[0]} ${tip[1]} L74 108" stroke="#8a8f99" stroke-width=".9" stroke-linecap="round"/>
<circle cx="${tip[0]}" cy="${tip[1]}" r="12" fill="url(#a10u)"/><circle cx="${tip[0]}" cy="${tip[1]}" r="3.2" fill="url(#a10t)"/>
${Array.from({ length: 28 }, () => { const a = r(0, Math.PI * 2), l = r(2, 7); return `<path d="M${tip[0]} ${tip[1]} l${(Math.cos(a) * l).toFixed(2)} ${(Math.sin(a) * l).toFixed(2)}" stroke="#fff3c4" stroke-width=".22" stroke-linecap="round" opacity="${r(.5, 1).toFixed(2)}"/>` }).join('')}
${grain('a10g', .07)}`);
  })();

  // 11 Sealed with Love: a cream envelope on a green leather desk, sealed with a heart in oxblood wax, a sprig of lavender beside it
  const envelope = (() => {
    const blob = 'M50 41c3 0 4.5 2 7 2.6s5 1.4 6 4 0 4.4 1.4 7-1 5-3.4 6.6-3 3.4-5.6 4.6-5 .8-7.4-.2-5-.2-6.8-2.4-1.6-4.4-2.6-6.8.4-4.6 1.4-6.8 2.2-3.4 4.6-4.4 3.4-1.4 6.4-1.4z';
    const lav = Array.from({ length: 3 }, (_, k) => { const x0 = 74 + k * 4, y0 = 92 - k * 3; return `<path d="M${x0} ${y0} Q${x0 + 6} ${y0 - 26} ${x0 + 12 - k * 2} ${y0 - 52}" fill="none" stroke="#6f7f5a" stroke-width=".7"/>` + Array.from({ length: 9 }, (_, j) => { const t = .45 + j * .06, x = x0 + 12 * t * t + 6 * 2 * t * (1 - t) - k * 2 * t * t, y = y0 - 52 * t; return `<ellipse cx="${(x + (j % 2 ? 1.2 : -1.2)).toFixed(1)}" cy="${y.toFixed(1)}" rx="1.1" ry="1.9" fill="${j % 3 ? '#9b86c4' : '#b6a3dc'}" transform="rotate(${j % 2 ? 25 : -25} ${x.toFixed(1)} ${y.toFixed(1)})"/>` }).join('') }).join('');
    return sv(`<defs><radialGradient id="a11d" cx=".5" cy=".32" r=".8"><stop offset="0" stop-color="#2f5549"/><stop offset=".7" stop-color="#1d382f"/><stop offset="1" stop-color="#132620"/></radialGradient>
<linearGradient id="a11p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f9f3e8"/><stop offset="1" stop-color="#ebe1cf"/></linearGradient>
<radialGradient id="a11w" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#c84655"/><stop offset=".6" stop-color="#8e1f2c"/><stop offset="1" stop-color="#4f0d17"/></radialGradient>
<filter id="a11s" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter></defs>
<rect width="100" height="125" fill="url(#a11d)"/>
<g transform="translate(0 -12)">${lav}
<g transform="rotate(-6 50 46)">
<rect x="15" y="28" width="70" height="45" rx="1.5" fill="#000" opacity=".45" filter="url(#a11s)"/>
<rect x="14" y="24" width="72" height="45" rx="1.5" fill="url(#a11p)"/>
<path d="M14 69 L50 44 L86 69" fill="none" stroke="#d6c9b2" stroke-width=".5"/><path d="M14 24 L45 47 M86 24 L55 47" fill="none" stroke="#e2d7c3" stroke-width=".4"/>
<path d="M14 24 L86 24 L50 52 Z" fill="#efe6d5" stroke="#d3c5ab" stroke-width=".4"/>
<path d="${blob}" transform="translate(0 1)" fill="#000" opacity=".35"/>
<path d="${blob}" fill="url(#a11w)"/>
<circle cx="50" cy="52.5" r="6.2" fill="none" stroke="#4f0d17" stroke-opacity=".6" stroke-width=".6"/>
<path d="M50 56c-2.6-2-4.6-3.4-4.6-5.4 0-1.4 1-2.3 2.2-2.3 1 0 1.8.6 2.4 1.5.6-.9 1.4-1.5 2.4-1.5 1.2 0 2.2.9 2.2 2.3 0 2-2 3.4-4.6 5.4z" fill="#5a0f19" opacity=".85"/>
<ellipse cx="47" cy="47.6" rx="2.2" ry="1" fill="#fff" opacity=".22" transform="rotate(-30 47 47.6)"/>
</g></g>
${grain('a11g', .08)}`);
  })();

  // 12 Love Locks: an iron railing at dusk hung with painted padlocks, a brass one in the middle with a heart, the river below
  const locks = (() => {
    const lock = (x, y, c1, c2, s = 1, heart = false) => `<g transform="translate(${x} ${y}) scale(${s}) rotate(${r(-8, 8).toFixed(1)})"><path d="M-3.4 0v-3.4a3.4 3.4 0 0 1 6.8 0V0" fill="none" stroke="#cfcad6" stroke-width="1.3"/><rect x="-5" y="-.6" width="10" height="9.4" rx="2" fill="${c1}"/><rect x="-5" y="5.4" width="10" height="3.4" rx="1.4" fill="${c2}" opacity=".55"/><circle cx="0" cy="5" r=".8" fill="#0007"/>${heart ? '<path d="M0 3.4c-1-.8-1.9-1.4-1.9-2.2 0-.6.4-.9.9-.9.4 0 .8.3 1 .6.2-.3.6-.6 1-.6.5 0 .9.3.9.9 0 .8-.9 1.4-1.9 2.2z" fill="#7a5416"/>' : ''}</g>`;
    return sv(`<defs><linearGradient id="a12s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#231d40"/><stop offset=".38" stop-color="#5a3c66"/><stop offset=".55" stop-color="#d07a7a"/><stop offset=".62" stop-color="#f3ad70"/><stop offset=".62" stop-color="#4a3450"/><stop offset="1" stop-color="#1c1626"/></linearGradient>
<linearGradient id="a12b" x1="0" x2="1"><stop offset="0" stop-color="#f6dc8e"/><stop offset="1" stop-color="#9c7420"/></linearGradient>${glow('a12l', '#ffcf8a', .7)}</defs>
<rect width="100" height="125" fill="url(#a12s)"/>
${Array.from({ length: 22 }, () => `<circle cx="${r(0, 100).toFixed(1)}" cy="${r(0, 36).toFixed(1)}" r="${r(.15, .4).toFixed(2)}" fill="#fff" opacity="${r(.3, .9).toFixed(2)}"/>`).join('')}
<path d="M0 78V64Q18 56 32 60T58 55L62 50H63L64 46H66L67 50H70L74 54Q86 58 100 60V78Z" fill="#3a2b4c"/>
${Array.from({ length: 12 }, () => `<rect x="${r(54, 74).toFixed(1)}" y="${r(54, 62).toFixed(1)}" width=".7" height=".9" fill="#ffd79a"/>`).join('')}
<rect x="0" y="77.5" width="100" height="47.5" fill="#211a2e"/><path d="M0 80h100M0 84h100M0 89h100" stroke="#f3ad70" stroke-opacity=".18" stroke-width=".5"/>
<circle cx="12" cy="44" r="12" fill="url(#a12l)"/><rect x="11.4" y="44" width="1.2" height="36" fill="#0d0b11"/><rect x="10" y="41" width="4" height="4" fill="#ffcf8a"/>
<rect x="-2" y="58" width="104" height="2.6" rx="1.3" fill="#141218"/><rect x="-2" y="74" width="104" height="2.2" rx="1.1" fill="#141218"/>
${Array.from({ length: 9 }, (_, k) => `<rect x="${(4 + k * 11.5).toFixed(1)}" y="60" width="1.2" height="20" fill="#141218"/>`).join('')}
${lock(14, 63, '#d23b4a', '#8d1d2a')}${lock(27, 64, '#2fb7a8', '#16695f')}${lock(39, 63, '#b493e6', '#6a4c9e')}${lock(62, 64, '#4a7fd6', '#243f7a')}${lock(74, 63, '#ff8a65', '#b3502f')}${lock(87, 64, '#f29bbd', '#a54a72')}
${lock(50, 63, 'url(#a12b)', '#9c7420', 1.45, true)}
${lock(20, 78, '#f0c35a', '#9c7420', .9)}${lock(45, 78, '#d23b4a', '#8d1d2a', .9)}${lock(68, 78, '#2fb7a8', '#16695f', .9)}
${grain('a12g', .07)}`);
  })();

  // 13 The Music Box: an open walnut music box on dusty rose, a mirror in its lid, a tiny couple dancing, notes floating up
  const musicbox = (() => sv(`<defs><radialGradient id="a13b" cx=".5" cy=".3" r=".9"><stop offset="0" stop-color="#f6e6e3"/><stop offset=".7" stop-color="#e2c1c2"/><stop offset="1" stop-color="#c99ea2"/></radialGradient>
<linearGradient id="a13w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4a30"/><stop offset="1" stop-color="#3d2316"/></linearGradient>
<linearGradient id="a13m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef2f5"/><stop offset=".5" stop-color="#b9c4cc"/><stop offset="1" stop-color="#dfe6ea"/></linearGradient>
<linearGradient id="a13g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3d993"/><stop offset="1" stop-color="#9a7832"/></linearGradient></defs>
<rect width="100" height="125" fill="url(#a13b)"/>
<rect x="24" y="12" width="52" height="30" rx="2.5" fill="url(#a13w)"/><rect x="27.5" y="15.5" width="45" height="23" rx="1" fill="url(#a13m)"/><path d="M30 17h9l-10 17z" fill="#fff" opacity=".35"/>
<path d="M18 44h64l-3 4H21z" fill="#2c1810"/><rect x="21" y="48" width="58" height="12" fill="#a24a5a"/>
<rect x="23" y="50" width="26" height="8" rx="1" fill="url(#a13g)"/>${Array.from({ length: 9 }, (_, k) => `<circle cx="${(25 + k * 2.6).toFixed(1)}" cy="${(51.5 + (k * 5 % 5)).toFixed(1)}" r=".45" fill="#5c4318"/>`).join('')}
<ellipse cx="64" cy="57" rx="9" ry="2.4" fill="url(#a13g)"/>
<g transform="translate(64 56)"><path d="M-1.2 0h-3l1.6-6.4c.6-1.6 1.6-1.6 2 0z" fill="#fbf3ee"/><circle cx="-1.4" cy="-8.2" r="1.3" fill="#3a2326"/><rect x=".6" y="-6.4" width="2.4" height="6.4" rx=".7" fill="#2a2228"/><circle cx="1.8" cy="-8" r="1.3" fill="#3a2326"/></g>
<path d="M18 60h64v14a3 3 0 0 1-3 3H21a3 3 0 0 1-3-3z" fill="url(#a13w)"/><rect x="47" y="64" width="6" height="7" rx="1" fill="url(#a13g)"/>
<path d="M82 66h4c1-3 6-4 6-1 0 1.4-1.4 2-2.8 1.4 1.4.6 2.8 1 2.8 2.4 0 3-5 2-6-1h-4z" fill="url(#a13g)"/>
<g fill="#6b3a3e" font-family="Georgia,serif" opacity=".7"><text x="70" y="34" font-size="6">♪</text><text x="80" y="22" font-size="5">♫</text><text x="15" y="30" font-size="5">♩</text><text x="86" y="40" font-size="4">♪</text></g>
${grain('a13n', .06)}`))();

  // 14 A Thousand Cranes: strings of folded paper cranes in vermilion, indigo and gold, hanging over washi paper
  const cranes = (() => {
    const cr = (x, y, c, f) => `<path transform="translate(${x} ${y}) scale(${f ? -1 : 1} 1) scale(.32)" d="M-18 -5-6 5 0-15 4 5 16-9 18-8 8 7 2 13-8 10-14 1Z" fill="${c}"/>`;
    const C = ['#d8432b', '#2b3a67', '#d4a84a', '#3a6ea5', '#e8768f', '#d8432b'];
    let h = '';
    for (let k = 0; k < 7; k++) { const x = 10 + k * 13.3, n = 3 + (k % 3); h += `<path d="M${x} 0V${8 + n * 10}" stroke="#1d1b19" stroke-opacity=".28" stroke-width=".3"/>`; for (let j = 0; j < n; j++) h += cr(x, 9 + j * 10, C[(k + j) % C.length], (k + j) % 2) }
    return sv(`<defs><linearGradient id="a14b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7f2e9"/><stop offset="1" stop-color="#e9e0d0"/></linearGradient></defs>
<rect width="100" height="125" fill="url(#a14b)"/>
${Array.from({ length: 30 }, () => `<path d="M0 ${r(0, 125).toFixed(1)}h100" stroke="#a89a82" stroke-opacity="${r(.04, .12).toFixed(2)}" stroke-width="${r(.2, .8).toFixed(2)}"/>`).join('')}
<circle cx="74" cy="70" r="10" fill="#d8432b" opacity=".9"/>
${h}
${grain('a14g', .07)}`);
  })();

  // 15 The Glitter Globe: a snow globe on a walnut base, a tiny house and an orange tree inside, gold glitter swirling
  const globe = (() => sv(`<defs><radialGradient id="a15r" cx=".5" cy=".3" r=".9"><stop offset="0" stop-color="#34447a"/><stop offset=".7" stop-color="#1b2440"/><stop offset="1" stop-color="#10162a"/></radialGradient>
<linearGradient id="a15s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3a68"/><stop offset="1" stop-color="#a7b6d8"/></linearGradient>
<linearGradient id="a15w" x1="0" x2="1"><stop offset="0" stop-color="#3d2316"/><stop offset=".45" stop-color="#8a5838"/><stop offset="1" stop-color="#3d2316"/></linearGradient>
<radialGradient id="a15h" cx=".3" cy=".25" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".3" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#fff" stop-opacity=".15"/></radialGradient>
<clipPath id="a15c"><circle cx="50" cy="40" r="27"/></clipPath></defs>
<rect width="100" height="125" fill="url(#a15r)"/>
<g clip-path="url(#a15c)"><rect x="20" y="10" width="60" height="60" fill="url(#a15s)"/><ellipse cx="50" cy="64" rx="32" ry="10" fill="#3f6b4c"/>
<rect x="38" y="47" width="14" height="10" fill="#f3e6cc"/><path d="M36 47l9-7 9 7z" fill="#c8553d"/><rect x="40" y="50" width="3" height="3" fill="#ffd27a"/><rect x="47" y="50" width="3" height="3" fill="#ffd27a"/>
<rect x="60" y="48" width="1.6" height="8" fill="#6b4a2a"/><circle cx="60.8" cy="45" r="5" fill="#2f6b3c"/><circle cx="59" cy="44" r=".9" fill="#ff9f1c"/><circle cx="62.5" cy="46" r=".9" fill="#ff9f1c"/>
${Array.from({ length: 70 }, () => { const a = r(0, 6.28), d = Math.sqrt(r()) * 25; return `<rect x="${(50 + Math.cos(a) * d).toFixed(1)}" y="${(40 + Math.sin(a) * d).toFixed(1)}" width="${r(.6, 1.4).toFixed(2)}" height="${r(.3, .8).toFixed(2)}" fill="${r() < .75 ? '#f0cf7a' : '#fff4f0'}" transform="rotate(${r(0, 180).toFixed(0)} ${(50 + Math.cos(a) * d).toFixed(1)} ${(40 + Math.sin(a) * d).toFixed(1)})"/>` }).join('')}</g>
<circle cx="50" cy="40" r="27" fill="url(#a15h)" stroke="#ffffff55" stroke-width=".6"/>
<path d="M27 62h46l3 10a4 4 0 0 1-4 4H28a4 4 0 0 1-4-4z" fill="url(#a15w)"/><ellipse cx="50" cy="63" rx="23" ry="3" fill="#8a5838"/>
<rect x="40" y="68" width="20" height="3.6" rx=".6" fill="#e9c26a"/>
${grain('a15g', .06)}`))();

  // 16 The Dandelion: a dandelion clock at golden hour, a few seeds already drifting away on the breeze
  const dandelion = (() => {
    const seed = (x, y, a, l, o = 1) => { const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; let t = `<path d="M${x.toFixed(1)} ${y.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="#fff" stroke-width=".25" opacity="${o}"/>`;
      for (let k = 0; k < 7; k++) { const b = a + (k / 6 - .5) * 2.2; t += `<path d="M${ex.toFixed(1)} ${ey.toFixed(1)}l${(Math.cos(b) * 3.2).toFixed(2)} ${(Math.sin(b) * 3.2).toFixed(2)}" stroke="#fff" stroke-width=".18" opacity="${(o * .9).toFixed(2)}"/>` } return t };
    let head = ''; for (let i = 0; i < 90; i++) { const a = r(0, 6.28); head += seed(50, 44, a, r(11, 18), r(.55, 1)) }
    let fly = ''; for (let i = 0; i < 9; i++) { const x = r(60, 96), y = r(10, 44), a = r(0, 6.28); fly += seed(x, y, a, 3.5, .9) }
    return sv(`<defs><linearGradient id="a16s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9a25e"/><stop offset=".55" stop-color="#f3c08a"/><stop offset=".62" stop-color="#bccb8f"/><stop offset="1" stop-color="#6f8f4e"/></linearGradient>${glow('a16g', '#fff', .55)}</defs>
<rect width="100" height="125" fill="url(#a16s)"/>
<path d="M51 125Q46 90 50 46" stroke="#7d9a58" stroke-width="1.1" fill="none"/>
<circle cx="50" cy="44" r="22" fill="url(#a16g)"/>${head}<circle cx="50" cy="44" r="1.8" fill="#9c8a62"/>
${fly}
${grain('a16n', .06)}`);
  })();

  // 17 The Polaroid Wall: instant photos pegged on a string across a warm wall, one of them still developing
  const polaroids = (() => {
    const pol = (x, y, rot, art, dev = 1) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-12" y="0" width="24" height="29" fill="#fffdf8" filter="url(#a17d)"/><g transform="translate(-10 2)"><svg width="20" height="20" viewBox="0 0 100 100">${art}</svg>${dev < 1 ? '<rect width="20" height="20" fill="#3a3428" opacity=".75"/>' : ''}</g><rect x="-2" y="-4" width="4" height="8" rx="1" fill="#d2ad74"/></g>`;
    const train = '<rect width="100" height="100" fill="#cfe6f5"/><rect y="62" width="100" height="38" fill="#9a9184"/><rect x="4" y="34" width="62" height="28" rx="5" fill="#f2b705"/><circle cx="78" cy="48" r="5" fill="#3a2a22"/><rect x="74" y="52" width="8" height="12" fill="#c94b5d"/><circle cx="88" cy="48" r="5" fill="#3a2a22"/><rect x="84" y="52" width="8" height="12" fill="#2b3a67"/>';
    const heart = '<rect width="100" height="100" fill="#ffd9e0"/><path d="M50 78C28 62 18 50 18 38a14 14 0 0 1 32-6 14 14 0 0 1 32 6c0 12-10 24-32 40z" fill="#ff7b5c"/>';
    const dance = '<rect width="100" height="100" fill="#3a2f5b"/><circle cx="20" cy="16" r="4" fill="#ffd36e"/><circle cx="50" cy="22" r="4" fill="#ffd36e"/><circle cx="80" cy="16" r="4" fill="#ffd36e"/><rect y="74" width="100" height="26" fill="#52437d"/><circle cx="42" cy="50" r="6" fill="#3a2a22"/><path d="M34 80l3-22h10l3 22z" fill="#ff7b5c"/><circle cx="60" cy="50" r="6" fill="#3a2a22"/><rect x="54" y="56" width="12" height="24" rx="3" fill="#9fd8c6"/>';
    return sv(`<defs><linearGradient id="a17b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8f1e5"/><stop offset="1" stop-color="#eadfcb"/></linearGradient><filter id="a17d" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="1.4" stdDeviation="1.2" flood-opacity=".3"/></filter></defs>
<rect width="100" height="125" fill="url(#a17b)"/>
<path d="M-2 16Q50 24 102 14" stroke="#a9824f" stroke-width=".7" fill="none"/>
${pol(22, 18, -6, train)}${pol(50, 21, 3, heart)}${pol(78, 17, -3, dance)}
<path d="M-2 56Q50 62 102 54" stroke="#a9824f" stroke-width=".7" fill="none"/>
${pol(36, 58, 5, heart, .4)}${pol(64, 57, -4, train)}
${grain('a17g', .06)}`);
  })();

  // 18 The Wedding Cake: a white three-tier cake on a stand, sugar flowers, a couple on top, a slice cut from the bottom tier
  const cake = (() => {
    const fl = (x, y, c) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map(a => `<ellipse rx="1.1" ry="1.7" cy="-1.4" fill="${c}" transform="rotate(${a})"/>`).join('')}<circle r=".8" fill="#f3d993"/></g>`;
    return sv(`<defs><linearGradient id="a18b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7d6d4"/><stop offset="1" stop-color="#f1e6da"/></linearGradient>
<linearGradient id="a18f" x1="0" x2="1"><stop offset="0" stop-color="#ece2d3"/><stop offset=".4" stop-color="#fffdf8"/><stop offset="1" stop-color="#e3d8c6"/></linearGradient>
<linearGradient id="a18g" x1="0" x2="1"><stop offset="0" stop-color="#9c7420"/><stop offset=".5" stop-color="#f3d993"/><stop offset="1" stop-color="#9c7420"/></linearGradient></defs>
<rect width="100" height="125" fill="url(#a18b)"/>
<ellipse cx="50" cy="78" rx="34" ry="3.4" fill="#d8d0c6"/><path d="M42 82h16l-3-4H45z" fill="#d8d0c6"/>
<rect x="22" y="56" width="56" height="21" rx="2" fill="url(#a18f)"/><rect x="22" y="74" width="56" height="2" fill="url(#a18g)"/>
<rect x="29" y="39" width="42" height="18" rx="2" fill="url(#a18f)"/><rect x="29" y="54.5" width="42" height="1.6" fill="url(#a18g)"/>
<rect x="36" y="25" width="28" height="15" rx="2" fill="url(#a18f)"/><rect x="36" y="37.6" width="28" height="1.4" fill="url(#a18g)"/>
<rect x="60" y="57" width="8" height="19" fill="#f1d38f"/><rect x="60" y="63" width="8" height="1.6" fill="#c8325a"/><rect x="60" y="69" width="8" height="1.6" fill="#fff3e6"/>
${fl(30, 64, '#f4a7b5')}${fl(42, 70, '#9ccbe8')}${fl(52, 61, '#c7a6e6')}${fl(37, 46, '#a9cfa0')}${fl(55, 49, '#f6d77a')}${fl(46, 31, '#f4a7b5')}
<path d="M46 25l1-7h3l1 7z" fill="#fffdf8" stroke="#e4d9c6" stroke-width=".3"/><circle cx="48.5" cy="16.6" r="1.6" fill="#5a3a2a"/><rect x="51.5" y="18" width="3" height="7" rx=".6" fill="#2a2228"/><circle cx="53" cy="16.6" r="1.6" fill="#3a2326"/>
${grain('a18n', .05)}`);
  })();

  // 19 The Long Table: the wedding dinner from above, one long linen table on the lawn under string lights
  const table = (() => {
    const plate = (x, y, d) => `<circle cx="${x}" cy="${y}" r="4.6" fill="#fff" stroke="#e8e1d4" stroke-width=".5"/><circle cx="${x}" cy="${y}" r="2.6" fill="${d}"/><circle cx="${x + (x < 50 ? 5 : -5)}" cy="${y - 4}" r="1.3" fill="#d9e7ee"/>`;
    const D = ['#c9d6dd', '#b5634a', '#efe0b8'];
    let s = '';
    for (let k = 0; k < 4; k++) { const y = 23 + k * 11; s += plate(38, y, D[k % 3]) + plate(62, y, D[(k + 1) % 3]) + (k % 2 ? `<ellipse cx="50" cy="${y}" rx="1.6" ry="1.1" fill="#f4d35e"/>` : `<rect x="49.2" y="${y - 2}" width="1.6" height="4" fill="#fffdf8"/><circle cx="50" cy="${y - 3}" r="1.6" fill="#ffcf6e" opacity=".9"/>`) }
    return sv(`<defs><radialGradient id="a19l" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#7d9b62"/><stop offset="1" stop-color="#4b6438"/></radialGradient></defs>
<rect width="100" height="125" fill="url(#a19l)"/>
${Array.from({ length: 14 }, (_, i) => `<circle cx="${4 + i * 7.1}" cy="${6 + Math.sin(i * .8) * 1.5}" r=".9" fill="#ffe7a8"/>`).join('')}
<rect x="30" y="10" width="40" height="58" rx="2" fill="#f7f3ea"/><rect x="45" y="12" width="10" height="54" fill="#ece0c8"/>
<circle cx="50" cy="15" r="3.6" fill="#fff" stroke="#e8e1d4" stroke-width=".5"/>
${s}
${grain('a19g', .05)}`);
  })();

  // 20 Written in the Stars: a midnight sky with a heart drawn star to star in gold, named stars around it
  const stars = (() => {
    const pts = Array.from({ length: 12 }, (_, i) => { const t = i / 12 * Math.PI * 2; return [50 + 16 * Math.sin(t) ** 3 * 1.35, 40 - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 1.35] });
    const st = (x, y, c, k = 1) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${2.4 * k}" fill="url(#a20g)" opacity=".8"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${.55 * k}" fill="${c}"/>`;
    return sv(`<defs><radialGradient id="a20s" cx=".5" cy="1" r="1.1"><stop offset="0" stop-color="#1c2550"/><stop offset=".6" stop-color="#0b1026"/><stop offset="1" stop-color="#05070f"/></radialGradient>${glow('a20g', '#ffe7b0', .9)}</defs>
<rect width="100" height="125" fill="url(#a20s)"/>
${Array.from({ length: 80 }, () => `<rect x="${r(0, 100).toFixed(1)}" y="${r(0, 125).toFixed(1)}" width="${r(.2, .5).toFixed(2)}" height="${r(.2, .5).toFixed(2)}" fill="#fff" opacity="${r(.3, .9).toFixed(2)}"/>`).join('')}
<path d="M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')}Z" fill="none" stroke="#e3c27a" stroke-width=".45"/>
${pts.map(([x, y]) => st(x, y, '#fff')).join('')}
${[[16, 30, '#ffb1c8'], [84, 24, '#9fc4ff'], [80, 62, '#ffd98a'], [20, 66, '#a8f0d4'], [66, 12, '#fff']].map(([x, y, c]) => `<path d="M${x} ${y}L${(x + 50) / 2} ${(y + 40) / 2}" stroke="#aab2cf" stroke-opacity=".35" stroke-width=".25" stroke-dasharray=".8 1.2"/>` + st(x, y, c, .8)).join('')}
${grain('a20n', .05)}`);
  })();

  return [thread, garden, record, candles, marble, airmail, flipbook, tarot, train, sparks, envelope, locks, musicbox, cranes, globe, dandelion, polaroids, cake, table, stars];
})();
