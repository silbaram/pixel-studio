// The layered effects of lightning, of ice, of what drifts, of what is written, of light that stands, of dust on the floor, of smoke in the air, of fire, of stones and of small lights: they are not one drawing but the original with some of its parts drawn anew, so there is no file whose text
// could be exchanged as in recompose.mjs. Here it is the text of the complete effect that is read, as the library shows it, or, where the library lays
// the parts over each other, the modules those parts are drawn by. The brushes are exchanged in memory and every cell is compared.
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import * as VOLT from './volt.js';
import * as ICE from './ice.js';
import * as DRIFTING from './drift.js';
import * as WRITTEN from './glyph.js';
import * as STANDING from './beam.js';
import * as DRIVEN from './dust.js';
import * as HANGING from './fume.js';
import * as BURNING from './flames.js';
import * as LIT from './lights.js';
import * as HEWN from './rock.js';
import * as THROWN from './firework.js';
import * as WET from './water.js';
import * as EARTHEN from './earth.js';
import * as COOLING from './scorch.js';
import * as LAID from '../../src/effects/ground-ring-band.js';

const root=new URL('../../',import.meta.url).href;
// ---- the same three brushes in the two forms they are written in: the way that is halved again and again, the round spot, the stroke with steps
const block=(text,at)=>{
  const start=text.lastIndexOf('\n',at)+1,indent=text.slice(start).match(/^\s*/)[0],end=text.indexOf('\n'+indent+'}',at);return [start,text.indexOf('\n',end+1)];
};
const SWAPS=[
  // zigzag of the original lightning: up to a number of points that goes with the length
  {lines:/^  let pts = \[\[x0, y0\], \[x1, y1\]\], off = L \* jag;\n  while \(pts\.length < 2 \+ L \/ 3\) \{[\s\S]*?\n  \}\n/m,
    by:'  const pts = CURRENT.jagged([[x0, y0], [x1, y1]], { more: (P) => P.length < 2 + L / 3, swing: L * jag, less: 0.52, aside: (off) => R.range(-off, off) });\n'},
  // the bolt that is halved so many times
  {lines:/^  let pts = \[\[x0, y0\], \[x1, y1\]\];\n  for \(let d = 0; d < depth; d\+\+\) \{[\s\S]*?\n  \}\n  return pts;\n/m,
    by:'  return CURRENT.jagged([[x0, y0], [x1, y1]], { more: (P, n) => n < depth, aside: (_, L) => (r.next() * 2 - 1) * jag * L });\n'},
  // its round spot
  {lines:/^  const r2 = r \* r;\n  for \(let py = Math\.floor\(y - r\); py <= Math\.ceil\(y \+ r\); py\+\+\) \{[\s\S]*?\n  \}\n(?=\}\n)/m,
    by:'  CURRENT.near((px, py) => mark(px, py, lvl), x, y, x, y, r, [-HALF, -HALF, HALF - 1, HALF - 1]);\n'},
  // the stroke of the pulse: three discs over each other on the way
  {lines:/^        if \(pass === 0\) p\.circle\(x, y, \(k > 0\.6 \? 1\.6 : 1\.1\) \* w, halo\);\n        else if \(pass === 1\) p\.circle\(x, y, \(k > 0\.6 \? 0\.9 : 0\.6\) \* w, body\);\n/m,
    by:"        const disc = (r, c) => r < 0.6 ? p.dot(x, y, c, 1) : CURRENT.near((i, j) => p.px(i, j, c), x, y, x, y, r, [-512, -512, 511, 511]);\n        if (pass === 0) disc((k > 0.6 ? 1.6 : 1.1) * w, halo);\n        else if (pass === 1) disc((k > 0.6 ? 0.9 : 0.6) * w, body);\n"},
  // the stroke of the drawings that hold a bolt: with a point and a point,
  {lines:/^  const draw=\(a,b,radii,steps\)=>\{[\s\S]*?\n  \};\n/gm,
    by:"  const draw=(a,b,radii,steps)=>CURRENT.near((x,y,d)=>{let j=3;while(j>=0&&!(radii[j]&&d<=radii[j]))j--;if(j<0)return;const i=(y+HALF)*N+x+HALF;if(!grid[i])cells.push(i);if(steps[j]>grid[i])grid[i]=steps[j];},...a,...b,radii[0],[-HALF,-HALF,HALF-1,HALF-1]);\n"},
  // and of the short currents
  {lines:/^  const draw=\(\[ax,ay\],\[bx,by\],radii,steps\)=>\{[\s\S]*?\n  \};\n/gm,
    by:"  const draw=([ax,ay],[bx,by],radii,steps)=>CURRENT.near((x,y,d)=>{let j=3;while(j>=0&&!(radii[j]&&d<=radii[j]))j--;if(j>=0)cell(x,y,steps[j]);},ax,ay,bx,by,+radii[0],[-HALF,-HALF,HALF-1,HALF-1],Infinity);\n"},
  // the burst of the charge remembers whose a cell is
  {lines:/^  const draw=\(\[ax,ay\],\[bx,by\],radii,steps,line\)=>\{[\s\S]*?\n  \};\n/gm,
    by:"  const draw=([ax,ay],[bx,by],radii,steps,line)=>CURRENT.near((x,y,d)=>{let j=radii.length-1;while(j>=0&&d>radii[j])j--;if(j<0)return;const i=(y+HALF)*N+x+HALF;if(!grid[i])cells.push(i);if(steps[j]>grid[i]){grid[i]=steps[j];whose[i]=line;}},ax,ay,bx,by,radii[0],[-HALF,-HALF,HALF-1,HALF-1]);\n"}
];
// ---- and those of the ice, as the panes, the blades, the splinters, the cracks and the frost on the floor are written there
const ICE_SWAPS=[
  // the corners of a pane that tumbles, and how its edges take the light: in the original and in the two that draw its pieces anew
  {lines:/^    return q\.pts\.map\(\(\[x, y\]\) => \{\n[\s\S]*?\n    \}\);\n/m,by:'    return ICEWORK.turned(q.pts, q.x, q.y, q.a, { thin: k });\n'},
  {lines:/^      for \(let i = 0; i < pts\.length; i\+\+\) \{\n        const \[x0, y0\] = pts\[i\], \[x1, y1\] = [\s\S]*?lit = \(-nx \* 0\.55 - ny \* 0\.84\) \/ l;\n/m,
    by:'      const rims = ICEWORK.rims(pts);\n      for (let i = 0; i < pts.length; i++) {\n        const { at: [x0, y0, x1, y1], lit } = rims[i];\n'},
  {lines:/pts\.map\(\(\[x0,y0\],i\)=>\{\n[\s\S]*?return \{at:\[x0,y0,x1,y1\],l,lit:\(-nx\*\.55-ny\*\.84\)\/l\};\n *\}\)/g,by:'ICEWORK.rims(pts)'},
  // what breaks in two
  {lines:/^  const nx = -Math\.sin\(a\), ny = Math\.cos\(a\), side = [\s\S]*?\n  return \[L, Rt\]\.filter\(\(s\) => s\.length >= 3\);\n/m,by:'  return ICEWORK.cut(pts, x, y, a);\n'},
  // the blade and the crystal: how wide they are up there, and what their two sides look like
  {lines:/hw \* \(1 - u\) \+ 0\.35, right = \(u\) => hw \* \(1 - u\) \* \(jag >= 0 && u > jag \? 0\.55 : 1\) \+ 0\.35/,by:'ICEWORK.half(w, u), right = (u) => ICEWORK.half(w, u, jag >= 0 && u > jag ? 0.55 : 1)'},
  {lines:/^    else if \(Math\.abs\(s - rd\) < 0\.55\) c = K\(6\);\n.*\n.*\n/m,by:'    else c = K(ICEWORK.facet(s, -l, rd, r));\n'},
  {lines:/\(w \/ 2\) \* \(1 - u\) \+ 0\.35/g,by:'ICEWORK.half(w, u)'},
  {lines:/WHITE : Math\.abs\(fx - rx\) < 0\.55 \? C\(1\)\n.*\n.*;\n/,by:'WHITE : R[[0, n - 7, n - 6, n - 5, n - 4, n - 3, n - 2][ICEWORK.facet(fx, c - hw, rx, c + hw, 1.2)]];\n'},
  // the splinter: spots from end to end, or a line with a white point
  {lines:/for \(let d = -b\.s \/ 2; d <= b\.s \/ 2; d \+= 0\.5\) p\.dot\(b\.x \+ ca \* d, b\.y \+ sa \* d, d > b\.s \/ 2 - 0\.6 \? WHITE : hex\(b\.c\), a\);/,by:'ICEWORK.splinter((x, y, tip) => p.dot(x, y, tip ? WHITE : hex(b.c), a), b.x, b.y, [ca, sa], b.s);'},
  {lines:/p\.line\(x - ca \* (\w), y - sa \* \1, x \+ ca \* \1, y \+ sa \* \1, C\[5\]\);\n    p\.px\(x \+ ca \* \1, y \+ sa \* \1, WHITE\);/,
    by:(_,l)=>`ICEWORK.splinter((i, j) => p.px(i, j, WHITE), x, y, [ca, sa], ${l}, { from: -1, to: 1, line: (...at) => p.line(...at, C[5]) });`},
  // the flake the cold gathers into
  {lines:/^  for \(let i = 0; i < 6; i\+\+\) \{\n    const a = spin \+ \(i \* TAU\) \/ 6[\s\S]*?\n  \}\n/m,
    by:'  ICEWORK.sixfold((bx, by, a, l, arm) => ICEWORK.splinter((i, j, tip, d) => a === arm ? p.dot(i, j, d < L * 0.4 ? WHITE : C[6], k + 0.2) : p.dot(i, j, C[5], k), x + bx, y + by, a, l, { from: 0, to: 1 }), L, spin, L > 3 ? [[0.6, 0.35]] : [], { spread: 0.9 });\n'},
  // cracks: the way they take and what of it is there
  {lines:/^  const walk = \(x, y, d, a, len, depth\) => \{[\s\S]*?\n  return out;\n/m,by:'  return ICEWORK.walk({ in: (a, b) => R.range(a, b), sign: () => R.sign(), chance: (k) => R.chance(k) }, inside, x, y, n, { step, len, fork, a0, spread });\n'},
  {lines:/^  const seg = \(pts, i\) => \{[\s\S]*?\n  \};\n/m,by:'  const seg = (pts, i) => ICEWORK.run(pts, reach, ox, oy)[i - 1] ?? null;\n'},
  // the frost on the floor, column by column: of the nova, of the frozen one, of the spikes, of the block, of the one who shatters, and the drift of the blizzard
  {lines:/^    p\.dot\(x, 0, fresh \|\| h < 0\.25 \? WHITE : C\[6\], k\);\n[\s\S]*?\n    \}\n/m,
    by:'    ICEWORK.rime((i, j, c, a) => p.dot(x + i, j, C[c], a), tuft, D, { cap: fresh || h < 0.25 ? 7 : 6, barbs: tuft > 1 && rand(x, 9) < 0.5 ? [[rand(x, 3) < 0.5 ? -1 : 1, -tuft + 1, 6]] : [], under: (j) => { const v = j / D; return rand(x * 31 + j, 7) < 0.06 ? 7 : v < 0.25 ? 6 : v < 0.55 ? 5 : 4; }, fade: k, deep: (j) => k * (1.1 - j / D) * (fresh ? 1.3 : 1) });\n'},
  {lines:/^    p\.dot\(x, 0, age < 0\.05 \|\| h < 0\.3 \? WHITE : C\[6\], a\);\n[\s\S]*?\n    for \(let j = 1; j <= D; j\+\+\).*\n/m,
    by:'    const L = h < 0.55 ? Math.round(g * (1 + rand(x, 7) * 3.4) * (1 - d * 0.55)) : 0, D = g * (2 + rand(x, 11) * 4) * (1 - d * 0.5);\n    ICEWORK.rime((i, j, c, k) => p.dot(x + i, j, C[c], k), L, D, { cap: age < 0.05 || h < 0.3 ? 7 : 6, barbs: [...(L >= 2 ? [[s, -L + 1, 6]] : []), ...(L >= 4 ? [[-s, -L + 2, 5]] : [])], under: (j) => rand(x * 13 + j, 5) < 0.07 ? 7 : j < 2 ? 5 : j < 4 ? 4 : 3, fade: a, deep: (j) => a * (1.05 - j / (D + 1)) });\n'},
  {lines:/^      p\.dot\(x, 0, head \|\| age < 0\.06 \|\| h < 0\.3 \? WHITE : C\[6\], a\);\n[\s\S]*?\n      for \(let j = 1; j <= D; j\+\+\).*\n/m,
    by:'      const L = h < 0.45 ? Math.round(grow * (1 + rand(x, 5) * 2.6)) : 0, D = grow * (2 + rand(x, 11) * 4) * (1 - q * 0.3);\n      ICEWORK.rime((i, j, c, k) => p.dot(x + i, j, C[c], k), L, D, { cap: head || age < 0.06 || h < 0.3 ? 7 : 6, barbs: L > 1 && rand(x, 9) < 0.5 ? [[1, -L + 1, 6]] : [], under: (j) => rand(x * 31 + j, 7) < 0.06 ? 7 : j < 2 ? 5 : j < 4 ? 4 : 3, fade: a, deep: (j) => a * (1.1 - j / (D + 1)) });\n'},
  {lines:/^        p\.dot\(x, 0, h < 0\.35 \? WHITE : C\[6\], a\);\n.*\n.*\n/m,
    by:'        ICEWORK.rime((i, j, c, k) => p.dot(x + i, j, C[c], k), h < 0.4 && (x < -16 || x > 20) ? 1 : 0, 1 + Math.round(rand(x, 7) * 3 * (1 - d)), { cap: h < 0.35 ? 7 : 6, tip: 5, under: (j) => j < 2 ? 5 : 4, fade: a, deep: (j) => a * (1 - j / 5) });\n'},
  {lines:/^          p\.dot\(x, 0, h < 0\.3 \? WHITE : C\[6\], k \* Math\.min\(1, e \* 2\)\);\n.*\n.*\n/m,
    by:'          ICEWORK.rime((i, j, c, a) => p.dot(x + i, j, C[c], j ? k * e : k * Math.min(1, e * 2)), h < 0.35 && e > 0.3 ? 1 : 0, h < 0.5 ? 1 : 0, { cap: h < 0.3 ? 7 : 6, tip: 6, under: () => 5 });\n'},
  {lines:/^    for \(let j = 0; j < hgt; j\+\+\) p\.px\(x, -j, j === hgt - 1 \? WHITE : C\[5\]\);\n.*\n.*\n/m,
    by:'    ICEWORK.rime((i, j, c) => { if (j < 0) return p.px(x, j, C[c]); if (!j && hgt > 0) p.px(x, 0, hgt === 1 ? WHITE : C[5]); p.dot(x, j, C[c], j ? 0.8 - d * 0.6 : 1 - d * 0.5); }, hgt - 1, 1, { under: () => 4 });\n'}
];
// ---- and of what drifts: the flat leaf of the storm of leaves, and the snow that rides round the blizzard
const DRIFT_SWAPS=[
  {lines:/^  const R = Math\.ceil\(len \/ 2 \+ 2\), X = Math\.round\(x\), Y = Math\.round\(y\);\n  const inside = [\s\S]*?\n    \}\n(?=  \/\/ the stem trails)/m,
    by:'  const X = Math.round(x), Y = Math.round(y);\n  DRIFT.leaf((i, j, k) => p.dot(X + i, Y + j, pal[k ? k === 3 ? 1 : (k === 1) !== under ? 3 : 2 : 0], alpha), len, wid, ang, fl, { at: 0.5, least: 0.55, full: (u) => DRIFT.bulge(u, 1, 0.75), rib: [0.5, 0.12, 0.88, 1.2], ring: true });\n'},
  {lines:/^        for \(const \[dx, dy\] of \[\[1, 0\], \[-1, 0\], \[0, 1\], \[0, -1\]\]\) p\.dot\(x \+ dx, y \+ dy, C\[6\], fade\);\n(?=        p\.glow\(x, y, 5, C\[5\], 0\.35 \* fade\);)/m,
    by:'        DRIFT.clot((i, j, c) => p.dot(i, j, c, fade), x, y, { right: [C[6]], left: [C[6]], top: [C[6]], under: [C[6]] });\n'},
  // and the flakes of the original, which are its spray too: one cell, or one with four round it
  {lines:/^          p\.dot\(x, y, q\.col, a\);\n          if \(q\.size > 1\.3\) for \(const \[dx, dy\] of CROSS\) p\.dot\(x \+ dx, y \+ dy, scale\(q\.col, 0\.8\), a \* 0\.8\);\n/m,
    by:'          const arm = q.size > 1.3 && [scale(q.col, 0.8), a * 0.8];\n          DRIFT.clot((i, j, c, k) => p.dot(i, j, c, k), x, y, { head: [q.col, a], right: arm, left: arm, top: arm, under: arm });\n'}
];
// ---- and the letters that the summoning burns into the floor, with the ring that is burnt from the front to both sides
const GLYPH_SWAPS=[
  {lines:/^const GLYPHS = \[\n[\s\S]*?\n\];\n/m,by:'const GLYPHS = GLYPH.LETTERS.brand.letters;\n'},
  {lines:/Math\.abs\(\(\(a - Math\.PI \/ 2 \+ Math\.PI \* 3\) % TAU\) - Math\.PI\)/g,by:'GLYPH.nearest(a)'},
  {lines:/, ta = \[-Math\.sin\(r\.a\), Math\.cos\(r\.a\)\], na = \[Math\.cos\(r\.a\), Math\.sin\(r\.a\)\];\n.*\n *for \(const stroke of r\.g\)\n.*\n.*\n *p\.line\(x0, y0, x1, y1, (.*)\);\n *\}\n/,
    by:(_,ink)=>';\n          GLYPH.write(r.g, GLYPH.lying(r.a, mid, { wide: 1.1, flat: SY }), (...at) => p.line(...at, '+ink+'));\n'}
];
// ---- and the light that stands on the pad, with the rings that leave it
const BEAM_SWAPS=[
  {lines:/^    for \(let x = Math\.floor\(-W\); x <= Math\.ceil\(W\); x\+\+\) \{\n      const q = Math\.abs\(x \+ 0\.5\) \/ W;\n      if \(q > 1\) continue;\n(.*)\n    \}\n/m,
    by:(_,lay)=>'    BEAM.shaft((x, y, s) => {\n      const q = Math.abs(s);\n      if (q > 1) return;\n'+lay+'\n    }, y, y, () => W);\n'},
  {lines:/^  for \(let i = 0; i < 4; i\+\+\) \{\n    const k = since\(t, \(i \/ 4\) \* D, D\) \/ 1\.25;\n    if \(k >= 1\) continue;\n/m,by:'  for (const { i, k } of BEAM.climbing(t, 4, D / 4, 1.25, D)) {\n'},
  // the thread of light the smite leaves between the sky and the mark, round at both ends
  {lines:/^ *p\.beam\(0, TOP \+ 4, 0, -4, w, .*\n/m,
    by:'        BEAM.shaft((x, y, s, h) => {\n          const u = clamp((y + 0.5 - TOP - 4) / (-8 - TOP)), v = Math.hypot(s * h, TOP + 4 + (-8 - TOP) * u - y - 0.5) / h;\n          if (v <= 1) p.dot(x, y, v < 0.5 ? WHITE : C[5], (0.3 + 0.7 * u) * (1 - ai * 0.5));\n        }, Math.floor(TOP + 4 - w / 2), Math.ceil(-4 + w / 2), () => w / 2);\n'}
];
// the column of the warp, with the light that is left beyond its walls
BEAM_SWAPS.push({lines:/^      for \(let x = Math\.floor\(-w \* 1\.35\); x <= Math\.ceil\(w \* 1\.35\); x\+\+\) \{\n        const q = Math\.abs\(x \+ 0\.5\) \/ w;\n        if \(q > 1\.35\) continue;\n([\s\S]*?)\n      \}\n(?=      \/\/ light rides the walls)/m,
  by:(_,lay)=>'      BEAM.shaft((x, y, side) => {\n        const q = Math.abs(side);\n        if (q > 1.35) return;\n'+lay.replaceAll('continue;','return;')+'\n      }, y, y, () => w, { past: (w) => w * 0.35 });\n'});
// ---- and the dust on the floor, as it stands in the text of a complete effect: the brush, what becomes of the puffs, and how they are held back at the sides
const LUMPS='(p,masses,how)=>{const body=DUSTWORK.lumps(masses,how);if(body)p.each(body.x0,body.y0,body.x1+1,body.y1+1,(lx,ly,sx,sy)=>body.lay(Math.floor(lx),Math.floor(ly),(c,a)=>p.blendPx(sx,sy,c,a)));}';
const DUST_SWAPS=[
  {lines:/function create(?:Dust|Smoke)Masses\(\)\{[\s\S]*?\n *\}(?=\)\(\))/,by:'()=>'+LUMPS},
  // the painter that is quicker with hundreds of them, in the two effects that the library lays together from parts
  {lines:/createQuickMasses\(dustMasses,Painter\)/,by:LUMPS},
  // and the usual one of all of them, for those of the library's parts that are drawn with it
  {lines:/(?<=const dustMasses=)createDustMasses\(\)(?=,dustTools=)/,by:LUMPS},
  {lines:/q\.size\*\(\.65\+(?:Math\.)?min\(1,o\*2\.5\)\*\.45\+o\*\(big\?\.5:\.4\)\)/g,by:'DUSTWORK.swollen(q.size,o,big?.5:.4)'},
  {lines:/^ *let right=0,both=0;\n *for\(const m of low\)[\s\S]*?\n( *)sheet\.push\(\{x:x-out[\s\S]*?\n *\}\n/m,
    by:'    const [thinned,loaves]=DUSTWORK.roll(low.map(m=>({...m,up:-m.q.y-m.own})),{at,way,gather,large,reach,flat,tall,tail,drag});sheet.push(...thinned);banks.push(...loaves);\n'},
  {lines:/^ *const r=own\*\(\.6\+\.75\*e\*\*1\.5\),thin=[\s\S]*?tones,shade:\.5-\.35\*u\+\.4\*o\}\);\n *\}\n/m,
    by:'      const [loose,top]=DUSTWORK.stand({x:q.x,y:q.y,age,k,o,e,e2,e3,own,key,tones},{at,way,lean,sink,foot});column.push(top);column.unshift(...loose);\n'},
  {lines:/const s=sign\(m\.x\),over=max\(0,abs\(m\.x\)\+m\.rx\*1\.2-edge\[s<0\?0:1\]\+16\);\n( *)return \{\.\.\.m,x:m\.x-s\*\(over-16\*\(1-exp\(-over\/16\)\)\),/,
    by:'return {...m,x:m.x-DUSTWORK.back(m.x,m.rx*1.2,edge[m.x<0?0:1],16),'},
  // what sinks: the thorns and the earth that falls back
  {lines:/^ *for\(const \{q,age,o,e,own,out\} of puffs\)\{\n *let mid=0,sum=0;[\s\S]*?shade:\.45-\.45\*e\+\.3\*o\}\);\n *\}\n/m,
    by:'    const made=DUSTWORK.settle(puffs.map(({q,...m})=>({...m,x:q.x,e2:part(q.seed*5.11),e3:part(q.seed*11.9),key:part(q.seed*3.3)*40,tones:tonesOf(q.col,m.o)})),{gather,large,flat,tall,tail,settle,kick,mild});smears.push(...made[0]);heaps.push(...made[1]);banks.push(...made[2]);\n'},
  {lines:/const s=sign\(m\.x\),over=max\(0,abs\(m\.x\)\+m\.rx\*1\.15-edge\[s<0\?0:1\]\+12\);\n *return over\?\{\.\.\.m,x:m\.x-s\*\(over-12\*\(1-exp\(-over\/12\)\)\)\}:m;/,
    by:'return {...m,x:m.x-DUSTWORK.back(m.x,m.rx*1.15,edge[m.x<0?0:1],12)};'}
];
// ---- and the smoke in the air: where its lumps go and what colour they are, in the text of an effect and in the modules of the two that are laid together from parts
const PUFF="const soot=q.col&&black(q.col)?1:0,c=q.col?mix(q.col,cooled(m.o),soot?.5*m.o:m.o):cooled(m.o*1.05);return {...m,x:q.x,y:q.y,key:q.seed*3.3,soot,mass:q.flag&BIG?1:.75,trails:!q.col||!!soot,tones:FUMEWORK.toned(c,{ember,fire:q.col?0:1-smooth(.04,.34,m.o)})};";
const FUME_SWAPS=[
  // the falling rock leaves a trail in the same cloud. What hangs along its way is drawn as only it does, and the rest is the cloud of the others
  {lines:/^ *const before=q=>q\.col&&black\(q\.col\)\?0:1;\n *hot\.sort[\s\S]*?let fell=0,along=0;[\s\S]*?\n(?= *masses\.push\(\.\.\.front\);)/m,
    by:text=>text.replace(/^ *const before=.*\n.*\n/,'    const last=q=>q.col&&black(q.col)?0:1;hot.sort((a,b)=>last(a.q)-last(b.q)||a.e-b.e);const round=hot.map(({q,...m})=>({...m,x:q.x,y:q.y}));\n')
      .replace(/along=s;\n *\}\n/,made=>made+'      if(!fell){masses.push(...FUMEWORK.knot([(({q,...m})=>{'+PUFF+'})(m)],{near,full,mild,round}));continue;}\n')},
  // what a blast throws out, and the dust that is drawn up over it
  {lines:/^ *const before=q=>q\.col&&black\(q\.col\)\?0:1;\n *hot\.sort[\s\S]*?\n(?= *masses\.push\(\.\.\.front\);)/m,
    by:'    masses.push(...FUMEWORK.knot(hot.map(({q,...m})=>{'+PUFF+'}),{near,full,mild}));\n'},
  {lines:/^ *for\(const \{q,age,k,o,e,e2,e3,own,up\} of high\)\{\n[\s\S]*?\n *\{\.\.\.body,y:floored\(q\.y,r\)[\s\S]*?\n *\}\n/m,
    by:'    for(const {q,...m} of high)masses.push(...FUMEWORK.updraft({...m,x:q.x,y:q.y,key:q.seed*3.3,tones:FUMEWORK.toned(mix(q.col,cooled(m.o),.7*m.o),{pale:[.16,.05]})},{now,mild}));\n'},
  // what a shot shoves out, and what is left along a way
  {lines:/^ *const cloud=\(list,\{near,full,mild,jet,from=\[0,0\]\},masses\)=>\{\n[\s\S]*?\n(?= *const band=)/m,
    by:'    const cloud=(list,{from=[0,0],...o},masses)=>{if(list.length)masses.push(...FUMEWORK.cloud(list.map(({q,...m})=>({...m,key:q.seed*3.3})),{...o,from:[at[0]+from[0],at[1]+from[1]]}));};\n'},
  {lines:/^ *const band=\(list,\{run:[\s\S]*?\n(?= *const ground=)/m,by:'    const band=(list,o,masses)=>{masses.push(...FUMEWORK.band(list.map(({q,...m})=>({...m,key:q.seed*3.3})),o));};\n'},
  // what keeps coming
  {lines:/^ *const stream=\(list,\{near[\s\S]*?\n(?= *const band=)/m,
    by:'    const stream=(list,{glow,...o})=>{masses.push(...FUMEWORK.stream(list.map(({q,...m})=>({...m,mark:q.mark,back:q.back,tones:tonesOf(q.col,m.o,glow)})),o,now));};\n'},
  // the colours of old smoke, with the fire in them
  {lines:/const cooled=o=>\{const v=min\(\.999,max\(0,o\)\)\*\(ramp\.length-1\),i=floor\(v\);return mix\(ramp\[i\],ramp\[i\+1\],v-i\);\};/,by:'const cooled=o=>FUMEWORK.cooled(ramp,o);'},
  {lines:/const tonesOf=\(col,o,\[glow,till\]\)=>\{\n[\s\S]*?\n *\};/,
    by:'const tonesOf=(col,o,[glow,till])=>FUMEWORK.toned(col?mix(col,cooled(o),o):cooled(o*1.05),{white:WHITE,pale:[.18,.07],ember,fire:glow*(1-smooth(till*.15,till,o)),folds:[.1,.28,.5,.7,.85]});'},
  // how it stops before the edge of the picture, as three of them write it
  {lines:/hold=\(over\)=>over>0\?over-14\*\(1-exp\(-over\/14\)\):0/,by:'hold=over=>FUMEWORK.held(over,14)'},
  {lines:/hold=\(over,soft=10\)=>\(over\+=soft\)>0\?over-soft\*\(1-exp\(-over\/soft\)\):0/,by:'hold=(over,soft=10)=>FUMEWORK.held(over+soft,soft)'},
  {lines:/hold=over=>over>-10\?over\+10-10\*\(1-exp\(-\(over\+10\)\/10\)\):0/g,by:'hold=over=>FUMEWORK.held(over+10,10)'},
  // and the middle of what lies around one: the cannon and the ground explosion have it without the rest
  {lines:/let mx=0,my=0,sum=0;\n *puffs\.forEach\(\(n,i\)=>\{\n *const w=weight\[i\]\*Math\.exp\(-\(\(n\.x-q\.x\)\*\*2\+(\(\(n\.y-q\.y\)\*\.8\)|\(n\.y-q\.y\))\*\*2\)\/(700|\(800\*S\*S\))\);\n.*\n *\}\);/,
    by:(_,down,soft)=>'const [mx,my,sum]=FUMEWORK.among(puffs.map((n,i)=>({x:n.x,y:n.y,weight:weight[i]})),q.x,q.y,'+soft+(down.includes('.8')?',.8':'')+');'},
  {lines:/\((m[xy])\/sum-q\.([xy])\)/g,by:(_,m,q)=>'('+m+'-q.'+q+')'}
];
// ---- and the fire: the tongues that are one body, how it cools, the tongue in steps, the ball, what burns on, and the sparks and embers with the way they fly
const TONGUES='(p,list,ramp,how)=>{const body=FIREWORK.tongues(list,ramp.length,how);if(body)p.each(body.x0,body.y0,body.x1+1,body.y1+1,(lx,ly,sx,sy)=>{const c=body.step(Math.floor(lx),Math.floor(ly));if(c>=0)p.put(sx,sy,ramp[c],1);});}';
const FLAME_SWAPS=[
  {lines:/function createFlameMasses\(\)\{[\s\S]*?\n *\}(?=\)\(\))/,by:'()=>'+TONGUES},
  {lines:/(?<=\w=)createFlameMasses\(\)(?=[,;])/,by:'('+TONGUES+')'},
  {lines:/(?:Math\.)?min\(\.999,(?:Math\.)?pow\((\w+),\.62\)\+([\w.]+)\*\.1\)/g,by:(_,age,e)=>`FIREWORK.heat(${age},${e})`},
  {lines:/([\w.]+)\*\(\.55\+\.45\*(?:Math\.)?min\(1,(\w+)\*7\)\)\*\(1-\2\*\.55\)/g,by:(_,size,age)=>`FIREWORK.girth(${size},${age})`},
  // one tongue in clear steps: standing, and lying along a way
  {lines:/^  if \(h < 1\) return;\n  for \(const \[lw, lh, ri\] of layers\) \{\n[\s\S]*?\n  \}\n(?=\}\n)/m,
    by:'  FIREWORK.layers((r, lean, sway, half, ri) => {\n    const cx = x + lean + sway, Y = Math.round(y - r);\n    for (let px = Math.round(cx - half), x1 = Math.round(cx + half); px <= x1; px++) p.px(px, Y, H[ri]);\n  }, { long: h, wide: w, bend: sx }, N, n, layers, jit, wob);\n'},
  {lines:/^  if \(len < 1\) return;\n  const nx = -uy, ny = ux;\n  for \(const \[lw, lh, ri\] of layers\) \{\n[\s\S]*?\n  \}\n(?=\}\n)/m,
    by:'  const nx = -uy, ny = ux;\n  FIREWORK.layers((r, lean, sway, half, ri) => {\n    const off = lean + sway, cx = x + ux * r + nx * off, cy = y + uy * r + ny * off;\n    for (let q = -half; q <= half; q += 0.5) p.px(cx + nx * q, cy + ny * q, H[ri]);\n  }, { long: len, wide: w, bend, by: 0.5 }, N, n, layers, jit, wob);\n'},
  // the ball, as the fires have it and as the particles of the original do
  {lines:/^  const age = 1 - k, n = H\.length, heat = Math\.min\(0\.999, Math\.pow\(age, 0\.62\) \+ frac \* 0\.1\);\n[\s\S]*?\n(?=\}\n)/m,
    by:'  const made = FIREWORK.puff((x, y, r, c, a) => a < 1 ? soft(p, x, y, r, H[c], a) : solid(p, x, y, r, H[c]), x, y, k, size, frac, H.length, tx, ty);\n  if (made && made.c < 6) p.glow(x, y, made.r * 2.4 + 2, H[made.c], glowK * k);\n'},
  {lines:/^          const age = 1 - k, heat = Math\.min\(0\.999, Math\.pow\(age, 0\.62\) \+ \(q\.seed % 1\) \* 0\.1\), F = FIRE_RAMP, n = F\.length;\n[\s\S]*?\n(?=          break;\n)/m,
    by:'          const F = FIRE_RAMP, made = FIREWORK.puff((x, y, r, c, a) => a < 1 ? p.disc(x, y, r, F[c], a) : p.circle(x, y, r, F[c]), x, y, k, q.size, q.seed % 1, F.length);\n          if (made && made.c < 6) p.glow(x, y, made.r * 2.4 + 2, F[made.c], 0.18 * k);\n'},
  {lines:/b\.power \* \(k > 0\.7 \? 1 : 0\.35 \+ \(k \/ 0\.7\) \* 0\.65\)/,by:'FIREWORK.kindle(b.power, k)'},
  // the straight spark and the ember, each in the same two forms
  {lines:/^  const sp = Math\.hypot\(vx, vy\) \|\| 1, ux = vx \/ sp, uy = vy \/ sp, len = Math\.min\(9, 1 \+ sp \* 0\.022\);\n  const head = .*\n.*\n.*\n  p\.glow\(x, y, 3, head, 0\.45 \* k\);\n/m,
    by:'  const head = FIREWORK.dart((x0, y0, x1, y1, c) => p.line(x0, y0, x1, y1, c < 3 ? cols[c] : cols[cols.length - 1]), x, y, vx, vy, k);\n  p.glow(x, y, 3, cols[head], 0.45 * k);\n'},
  {lines:/^          const S = this\.sparks, head = k > 0\.6 .*\n.*\n.*\n          p\.glow\(x, y, 3, head, 0\.45 \* k\);\n/m,
    by:'          const S = this.sparks, head = FIREWORK.dart((x0, y0, x1, y1, c) => p.line(x0, y0, x1, y1, c < 3 ? S[c] : S[S.length - 1]), x, y, q.vx, q.vy, k);\n          p.glow(x, y, 3, S[head], 0.45 * k);\n'},
  {lines:/^  if \(k < 0\.25 && Math\.sin\(ph\) < 0\) return;\n[\s\S]*?\n  p\.glow\(x, y, 3 \+ size, c, 0\.35 \* k\);\n/m,
    by:'  const c = FIREWORK.cinder((x, y, c) => p.px(x, y, cols[c]), x, y, k, ph, { cross: size >= 2, low: size > 1.4 });\n  if (c >= 0) size >= 2 ? p.glow(x, y, 8, cols[c], 0.4 * k) : p.glow(x, y, 3 + size, cols[c], 0.35 * k);\n'},
  {lines:/^          const c = k > 0\.6 \? this\.sparks\[0\] : k > 0\.3 \? this\.sparks\[1\] : this\.sparks\[2\];\n          if \(k < 0\.25 && .*\n.*\n.*\n.*\n/m,
    by:'          const S = this.sparks, c = FIREWORK.cinder((x, y, c) => p.px(x, y, c < 3 ? S[c] : S[S.length - 1]), x, y, k, this.t * 40 + q.seed, { low: q.size > 1.5 });\n          if (c >= 0) p.glow(x, y, 3 + q.size, S[c], 0.35 * k);\n'},
  // and the way they fly
  {lines:/^          p\.vy \+= GRAVITY \* 0\.45 \* dt;\n[\s\S]*?\n          else p\.y = ny;\n/m,by:'          FIREWORK.leap(p, dt, this.ground(p.x), GRAVITY * 0.45);\n'},
  {lines:/^          p\.vy \+= \(-30 \+ Math\.sin\(t \* 3 \+ p\.seed\) \* 20\) \* dt;\n.*\n.*\n.*\n/m,by:'          FIREWORK.waft(p, dt, t, p.seed);\n'},
  {lines:/^          p\.vy -= 95 \* dt;\n.*\n.*\n.*\n/m,by:'          FIREWORK.rush(p, dt, t, p.seed);\n'},
  {lines:/^  if \(k <= 0\) return \[x \+ v \* t \+ 0\.5 \* a \* t \* t, v \+ a \* t\];\n.*\n.*\n/m,by:'  return FIREWORK.coast(x, v, a, k, t);\n'}
];
// ---- and the glint of the original effects, which is the solid star
const GLINT_SWAPS=[
  {lines:/^  for \(let d = 1; d <= n; d\+\+\) \{\n    const cc = d > n \* 0\.6 \? tip : c;\n[\s\S]*?\n  p\.px\(X, Y, WHITE\);\n/m,
    by:'  STARWORK.solid((_, i, j, k) => p.px(i, j, k), 0, X, Y, n, { tip, mid: c, near: c, heart: WHITE, corner: c, beyond: tip });\n'}
];
// ---- and the small stones: the round one, as the stone of the blows and as the chip of the smite, the one with corners, and how they all fall and hop
const ROUND=(pad,open,edge,st)=>pad+'const cut = STONEWORK.pebble(b.x, b.y, r, b.a);\n'+pad+open+'\n'+pad+'  const n = cut(x, y);\n'+pad+'  if (n < 0) return;\n'+pad+'  out.c = ['+edge+', '+st+'.shade, '+st+'.body, '+st+'.light][n];\n';
const ROCK_SWAPS=[
  {lines:/^( +)(p\.shade\(b\.x - r - 1, .*)\n +const dx = x - b\.x, dy = y - b\.y, d = Math\.hypot\(dx \* 1\.15, dy\);\n +if \(d > r \+ 0\.9\) return;\n +const lit = dx \* lx \+ dy \* ly;\n +out\.c = d > r \? (OUTLINE|hex\("#1a1422"\)) : lit < -0\.4 \? (st|stone)\.light : lit > 0\.6 \? \4\.shade : \4\.body;\n/m,by:(_,pad,open,edge,st)=>ROUND(pad,open,edge,st)},
  // the same with a heart that can glow
  {lines:/^  (p\.shade\(b\.x - r - 1, .*)\n    const dx = x - b\.x, dy = y - b\.y, d = Math\.hypot\(dx \* 1\.15, dy\);\n    if \(d > r \+ 0\.9\) return;\n    out\.a = fade;\n    if \(d > r\) return OUTLINE;\n    const lit = dx \* lx \+ dy \* ly;\n    if \(heat > 0\.08\) \{\n([\s\S]*?)\n    return lit < -0\.4 \? st\.light : lit > 0\.6 \? st\.shade : st\.body;\n/m,
    by:(_,open,glowing)=>'  const cut = STONEWORK.pebble(b.x, b.y, r, b.a);\n  '+open+'\n    const n = cut(x, y);\n    if (n < 0) return;\n    out.a = fade;\n    if (n === 0) return OUTLINE;\n    if (heat > 0.08) {\n      const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx * 1.15, dy), lit = dx * lx + dy * ly;\n'+glowing+'\n    return n === 3 ? st.light : n === 1 ? st.shade : st.body;\n'},
  {lines:/^  (p\.shade\(b\.x - r - 1, .*)\n    const dx = x - b\.x, dy = y - b\.y, d = Math\.hypot\(dx \* 1\.2, dy\);\n    if \(d > r \+ 0\.9\) return;\n    const lit = dx \* lx \+ dy \* ly;\n    out\.c = d > r \? OUTLINE : lit < -0\.3 \? st\[3\] : lit > 0\.5 \? st\[1\] : st\[2\];\n/m,
    by:(_,open)=>'  const cut = STONEWORK.pebble(b.x, b.y, r, b.a, { wide: 1.2, lit: -0.3, dark: 0.5 });\n  '+open+'\n    const n = cut(x, y);\n    if (n < 0) return;\n    out.c = n ? st[n] : OUTLINE;\n'},
  {lines:/^  const n = S\.length, top = n - 2, ca = Math\.cos\(a\), sa = Math\.sin\(a\);\n[\s\S]*?\n(?=\}\n)/m,by:'  STONEWORK.facets((i, j, c) => p.dot(i, j, c === S.length ? WHITE : S[c], alpha), x, y, s, a, pts, S.length, white);\n'},
  {lines:/^      b\.vy \+= GRAVITY \* b\.g \* dt;\n[\s\S]*?\n      else \(b\.rest = true\), \(b\.vx = b\.vy = 0\);\n/m,by:'      if (STONEWORK.tumble(b, dt, (x) => this.ground(x)) > 0 && b.kind === B.DRIP) b.life = 0;\n'},
  {lines:/^        c\.vy \+= 950 \* dt;\n.*\n.*\n.*\n        if \(c\.y > 0 && c\.vy > 0\) c\.vy > (1[12]0) \? .*\n/m,by:(_,hard)=>'        STONEWORK.tumble(Object.assign(c, { bounce: 0.3 }), dt, () => 0, { hard: '+hard+', slow: '+(hard==='120'?'0.6, calm: 0.5':'0.5, calm: 1')+', sink: 0 });\n'}
];
// ---- and the small lights of the seventeenth batch: what drifts in two halves and what is drawn in with a white tip, each as a function and as a particle of the original, and the eight thin
// rays, which are written out three times
const TAIL_SWAPS=[
  {lines:/^  if \(len > 1\.2\) p\.line\(x - ux \* len, .*scale\(c, 0\.55\), a\);\n  p\.line\(.*, x, y, c, a\);\n/m,by:'  TAILWORK.halves((x0, y0, x1, y1, part) => p.line(x0, y0, x1, y1, part ? c : scale(c, 0.55), a), x, y, ux, uy, len);\n'},
  {lines:/^          p\.line\(x - ux \* len, .*scale\(q\.col, 0\.55\), a\);\n          p\.line\(.*, x, y, q\.col, a\);\n/m,by:'          TAILWORK.halves((x0, y0, x1, y1, part) => p.line(x0, y0, x1, y1, part ? q.col : scale(q.col, 0.55), a), x, y, ux, uy, len, { least: 0 });\n'},
  {lines:/^  for \(let d = L; d >= 0; d -= 0\.5\) p\.dot\(.*\n/m,by:'  TAILWORK.rush((x, y, part, k) => p.dot(x, y, part > 1 ? WHITE : part ? c : scale(c, 0.6), k * a), x, y, ux, uy, L);\n'},
  {lines:/^          for \(let d = L; d >= 0; d -= 0\.5\) p\.dot\(.*\n/m,by:'          TAILWORK.rush((x, y, part, k) => p.dot(x, y, part > 1 ? WHITE : part ? q.col : scale(q.col, 0.6), k), x, y, ux, uy, L);\n'},
  {lines:/^  for \(let i = 0; i < 8; i\+\+\) \{\n    const an = \(i \* Math\.PI\) \/ 4, len = i % 4 === 0 [\s\S]*?\n  \}\n(?=\}\n)/m,
    by:'  TAILWORK.rays((x, y, u) => p.dot(x, y, u < 0.35 ? WHITE : u < 0.7 ? R[n - 2] : R[n - 3], u < 0.6 ? 1 : k * 1.5 * (1 - u) + 0.2), x, y, L, 0, { lens: [1, 0.3, 0.6, 0.3] });\n'},
  {lines:/^  for \(let i = 0; i < 8; i\+\+\) \{\n    const diag = i % 2 === 1, an = ang [\s\S]*?\n  \}\n(?=  p\.glow)/m,
    by:'  TAILWORK.rays((x, y, u, diag) => p.dot(x, y, diag ? (u < 0.5 ? K[5] : K[4]) : u < 0.3 ? WHITE : u < 0.65 ? C[5] : C[4], u < 0.7 ? 1 : 1 - (u - 0.7) / 0.35), x, y, L, ang);\n'},
  {lines:/^        for \(let i = 0; i < 8; i\+\+\) \{\n          const diag = i % 2 === 1, an = u \* 0\.5 [\s\S]*?\n        \}\n(?=        if \(b < 0\.07\))/m,
    by:'        TAILWORK.rays((x, y, v) => p.dot(x, y, v < 0.3 ? WHITE : v < 0.65 ? C[5] : C[4], v < 0.7 ? 1 : 1 - (v - 0.7) / 0.35), bx, by, L, u * 0.5, { lens: [1, 0.45] });\n'}
];
// ---- and the stars of the two fireworks: how they fly, what they remember of their way, and what hangs along it
const SHOWER_SWAPS=[
  {lines:/^        (\w)\.vx -= \1\.vx \* DRAG \* dt;\n        \1\.vy -= .*G \* dt;\n.*\n.*\n        \1\.pts\.push\(\1\.x, \1\.y, t\);\n.*splice\(0, 3\);\n/gm,by:(_,s)=>`        SHOWER.flown(${s}, dt, DRAG, G);\n        SHOWER.remember(${s}.pts, ${s}.x, ${s}.y, t, TRAIL);\n`},
  {lines:/^        for \(let j = n - 1; j > 0; j--\) \{\n.*TRAIL;\n.*\n          const ramp = [\s\S]*?\n        \}\n/m,
    by:'        SHOWER.droop((x0, y0, x1, y1, c, a, age) => p.line(x0, y0, x1, y1, (s.age - age < TURN ? s.first : s.ramp)[c], a), P2, t, { span: TRAIL, full: 1.3 - k * 0.6, ...SHOWER.TAILS.thin });\n'},
  {lines:/^        for \(let j = n - 1; j > 0; j--\) \{\n.*TRAIL;\n.*\n          const c = u < 0\.08 [\s\S]*?\n        \}\n/m,
    by:'        SHOWER.droop((x0, y0, x1, y1, c, a) => p.line(x0, y0, x1, y1, C[c], a), P2, t, { span: TRAIL, full: 1.25 - k * 0.45, ...SHOWER.TAILS.thick });\n'}
];
// ---- and the water of the eighteenth batch: the drop with a tail that the jet and the wave fling off, and the rings that lie on the sea
const WATER_SWAPS=[
  {lines:/^  const sp = Math\.hypot\(vx, vy\) \|\| 1, ux = vx \/ sp, uy = vy \/ sp, tail = Math\.min\(5, sp \* 0\.011\);\n[\s\S]*?\n(?=\}\n)/m,
    by:'  FLOW.pearl((x, y, c) => p.dot(x, y, C[c], a), (x0, y0, x1, y1, c) => p.line(x0, y0, x1, y1, (u) => C[c(u)], a), x, y, vx, vy, s, { pull: 0.011, quick: 160 });\n'},
  {lines:/^    for \(let i = 0; i < m; i\+\+\) \{\n      const a = \(i \/ m\) \* TAU, s = Math\.sin\(a\), near = s > 0;\n([\s\S]*?), ra = wob \? .*\n      const x = cx .*\n([\s\S]*?)\n    \}\n/m,
    by:(_,broken,laid)=>'    FLOW.dashes((x, y, a) => {\n      const s = Math.sin(a), near = s > 0;\n'+(broken+';\n'+laid).replaceAll('continue;','return;')+'\n    }, cx, cy, rr, { count: m, flat: sy });\n'}
];
// ---- and the nineteenth batch: the straight spark of the original's particles and how it jumps off the floor, and its sand and how that comes to lie. Brush and way are exchanged each by itself. Where the
// batch of the fires is put back, its spark is this one too; here nothing but these four is exchanged, so that what is counted is theirs alone
const SPARK_SWAPS=[
  {lines:/^          const S = this\.sparks, head = k > 0\.6 .*\n.*\n.*\n          p\.glow\(x, y, 3, head, 0\.45 \* k\);\n/gm,
    by:'          const S = this.sparks, head = SPARKWORK.dart((x0, y0, x1, y1, c) => p.line(x0, y0, x1, y1, c < 3 ? S[c] : S[S.length - 1]), x, y, q.vx, q.vy, k);\n          p.glow(x, y, 3, S[head], 0.45 * k);\n'},
  {lines:/^          p\.vy \+= GRAVITY \* 0\.45 \* dt;\n[\s\S]*?\n          else p\.y = ny;\n/gm,by:'          SPARKWORK.leap(p, dt, this.ground(p.x), GRAVITY * 0.45);\n'},
  // and as the loops of the lightning write them out: where a spark is after a while, in steps of a hundred and twentieth of a second, and how it is drawn there
  {lines:/^  const sp = Math\.hypot\(vx, vy\) \|\| 1, ux = vx \/ sp, uy = vy \/ sp, head = k > 0\.6 \? S\[0\] .*\n.*\n.*\n  p\.glow\(x, y, 3, head, 0\.45 \* k\);\n/m,
    by:'  const head = SPARKWORK.dart((x0, y0, x1, y1, c) => p.line(x0, y0, x1, y1, c < 3 ? S[c] : S[S.length - 1]), x, y, vx, vy, k);\n  p.glow(x, y, 3, S[head], 0.45 * k);\n'},
  {lines:/^  const dt = 1 \/ 120;\n  for \(let s = 0; s < age; s \+= dt\) \{\n[\s\S]*?\n  \}\n  return \[x, y, vx, vy\];\n/m,
    by:'  const q = { x, y, vx, vy }, dt = 1 / 120;\n  for (let s = 0; s < age; s += dt) SPARKWORK.leap(q, Math.min(dt, age - s), floor, GRAVITY * g);\n  return [q.x, q.y, q.vx, q.vy];\n'}
];
const SAND_SWAPS=[
  {lines:/^( +)p\.px\(x, y, q\.col\);\n +if \(q\.size >= 2\) p\.px\(x \+ 1, y, q\.col\), .*scale\(q\.col, 0\.8\)\), .*scale\(q\.col, 0\.7\)\);\n/gm,
    by:(_,pad)=>pad+'SANDWORK.grit((x, y, n) => p.px(x, y, n < 2 ? q.col : scale(q.col, SANDWORK.GRIT_TONES[n])), x, y, q.size >= 2);\n'},
  {lines:/^          p\.vy \+= GRAVITY \* dt;\n          p\.vx -= p\.vx \* 0\.8 \* dt;\n[\s\S]*?\n          \} else p\.y = ny;\n/gm,
    by:'          SANDWORK.settle(p, dt, this.ground(p.x), () => R.chance(0.4), () => R.range(-10, 10), { fall: GRAVITY });\n'}
];
// ---- and the twentieth: the ring that a blow sends over the floor. Its brush is that of the ground ring of the library, and so is the sum of how it spreads; where it begins, how far, how flat and how thick it is, its colours and its
// moment stay in the drawing. Where the front leads the fire, the frost or the dust too it is that of the drawing, and only the brush is exchanged
const RING_SWAPS=[
  {lines:/^((?:export )?function band\(p, cx, cy, r, sy, th, k, ramp, keep = \(\) => true, hot = false\) \{\n)[\s\S]*?\n\}\n/m,by:(_,head)=>head+'  RINGWORK.band(p, cx, cy, r, sy, th, k, ramp, keep, hot);\n}\n'},
  {lines:/(\bband\(p, [\w.]+, [\d.]+, )([\w.]+(?: \* [\w.]+)?) \* ease\.outCubic\((\w+)\)/g,by:(_,head,reach,k)=>head+'RINGWORK.swept(0, '+reach+', 1 - '+k+')'},
  {lines:/(\bband\(p, [\w.]+, [\d.]+, )(\d+) \+ (\d+) \* ease\.outCubic\((\w+)\)/g,by:(_,head,from,way,k)=>head+'RINGWORK.swept('+from+', '+from+' + '+way+', 1 - '+k+')'},
  {lines:/(\bband\(p, 0, 0, )r\.r0 \+ \(r\.r1 - r\.r0\) \* ease\.outCubic\(k\)/,by:(_,head)=>head+'RINGWORK.swept(r.r0, r.r1, 1 - k)'},
  {lines:/(\bband\(p, 0, 0\.5, )60 \* \(1 - Math\.pow\(1 - q, 3\)\)/g,by:(_,head)=>head+'RINGWORK.swept(0, 60, 1 - q)'},
  {lines:/\brr = 6 \+ \(RM \+ 14\) \* ease\.outCubic\(k\);/,by:'rr = RINGWORK.swept(6, RM + 20, 1 - k);'}
];
// ---- and the twenty-second: the rhombus of the original's debris, and how that falls, turns, slows down, hops and lies, which is the way of the small stones. Its size, its throw, its colours and its moment are left
// where they are, and so is what a stone kicks up as it comes to lie
const CHIP_SWAPS=[
  {lines:/^( +)const x = Math\.round\(b\.x\), y = Math\.round\(b\.y\), r = Math\.ceil\(b\.s\) \+ 1;\n[\s\S]*?p\.dot\(x \+ px, y \+ py, d > 1 \? R\[0\] .*\n +\}\n/gm,
    by:(_,pad)=>pad+'const tones = [0, Math.max(1, n - 4), n - 3, n - 2, n - 1];\n'+pad+'CHIPWORK.chip((x, y, c) => p.dot(x, y, R[tones[c]], a), b.x, b.y, b.s, b.a);\n'},
  {lines:/^      b\.vy \+= GRAVITY \* b\.g \* dt;\n[\s\S]*?\n      else \(b\.rest = true\), \(b\.vx = b\.vy = 0\);\n/m,by:'      if (CHIPWORK.tumble(b, dt, (x) => this.ground(x)) > 0 && b.kind === B.DRIP) b.life = 0;\n'}
];
// ---- and the twenty-third: the floor that a blast or a bolt has burnt, whose cells cool one by one. Where it lies, how wide and deep, when it was struck, how long it glows, its colours, the grain of its cells and what it is
// drawn under stay in the drawing. The missile has colours and a soot of its own way, so of that it is the cells and how hot each of them is
const SCORCH_SWAPS=[
  // of the blasts: some cells keep their glow twice as long
  {lines:/^((?:export )?function scorch\(p, HR, t, rx0, cool, fade, rows = 3\) \{\n)[\s\S]*?^\}\n/gm,
    by:(_,head)=>head+'  SCORCHWORK.scorched(p, { rx: rx0 * Math.min(1, t / 0.08), ry: rows + 1.5, to: rows - 1, grain: (x, y) => rand(x * 31 + y, 3), heat: SCORCHWORK.cooled(t, cool), held: (d, k) => SCORCHWORK.ember(t, cool, d, k), ramp: HR, soot: [SOOT, SOOT2], fade });\n}\n'},
  // of the bolts: how hot it is comes from outside
  {lines:/^((?:export )?function scorch\(p, cx, cy, rx, T0, fade = 1, ry = [^\n]*\) \{\n)[\s\S]*?^\}\n/gm,
    by:(_,head)=>head+'  SCORCHWORK.scorched(p, { x: cx, y: cy, rx, ry, to: cy + ry, grain: (x, y) => rand(x, y, 41), heat: T0, ramp: FIRE_RAMP, soot: [SOOT, SOOT2], fade });\n}\n'},
  // of the blast on the ground
  {lines:/^(function scorch\(p, F, t, rx0, cool, fade\) \{\n)[\s\S]*?^\}\n/gm,
    by:(_,head)=>head+'  SCORCHWORK.scorched(p, { rx: rx0 * Math.min(1, t / 0.08), ry: 4, to: 2, grain: (x, y) => rand(x * 31 + y, 3), heat: SCORCHWORK.cooled(t, cool), ramp: [...F].reverse(), soot: [SOOT, SOOT2], fade });\n}\n'},
  // the crater of the meteor, without its lip
  {lines:/^(    const a = t - HIT, end = [^\n]*ry = 6;\n)[\s\S]*?(?=^    \/\/ the lip)/gm,
    by:(_,head)=>head+'    SCORCHWORK.scorched(p, { rx, ry, from: -1, to: 3, grain: (x, y) => rand(x * 31 + y, S + 5), heat: SCORCHWORK.cooled(a, 2.6, 1.3), ramp: H.slice(0, 9), soot: [SOOT, SOOT2], near: 0.55, radius: 7, power: 0.2, fade: end });\n'},
  {lines:/^(        const k = t - FLY, fade = [^\n]*rx = 16 [^\n]*\n)[\s\S]*?(?=^        const q = k \/ 0\.45;\n)/gm,
    by:(_,head)=>head+'        SCORCHWORK.burnt((x, y, d, n) => {\n          const T = SCORCHWORK.warmth(SCORCHWORK.cooled(k, 1.4), d, n);\n          p.dot(x, y, T > SCORCHWORK.COLD ? F[Math.max(1, Math.min(8, Math.round(T * 8)))] : d < 0.5 ? hex("#0d0a12") : hex("#17121d"), fade);\n        }, { rx, ry: 4, to: 2, grain: (x, y) => rand(x * 31 + y, 3) });\n'}
];
// ---- and the twenty-fourth: the ball of fire whose hottest rim is darker, the burning chunk and the arc it is thrown in, and the cloud with fire in it, its heads as well as the two ways they go. When anything starts, how many of
// them there are, how strong and how large they are, their colours, and what is shed on the way stay in the drawing
const HEAD=/^((?:export )?function lobe\(p, x, y, r, FR, SM, fire, glow, a, z = 0, dark = 0, style = 0\) \{\n)[\s\S]*?^\}\n/gm;
const CLOUD_SWAPS=[
  {lines:/^((?:export )?function fireBall\(p, q, FR\) \{\n)[\s\S]*?^\}\n/gm,
    by:(_,head)=>head+'  const k = q.life / q.max, made = CLOUDWORK.puff((x, y, r, c, a) => a < 1 ? p.disc(x, y, r, FR[c], a) : p.circle(x, y, r, FR[c]), q.x, q.y, k, q.size, q.seed % 1, FR.length, 0, -1, 3);\n  if (made && made.c < 6) p.glow(q.x, q.y, made.r * 2.4 + 2, FR[made.c], 0.18 * k);\n}\n'},
  {lines:/^( *)p\.circle\(x, y, 1\.6, HOT\[3\]\);\n *p\.px\(x, y, Math\.sin\(this\.t \* 40 \+ q\.seed\) > 0 \? HOT\[0\] : HOT\[1\]\);\n *p\.px\(x \+ 1, y, HOT\[1\]\);\n/gm,
    by:(_,pad)=>pad+'CLOUDWORK.chunk((x, y, r, c) => p.circle(x, y, r, HOT[c]), (x, y, c) => p.px(x, y, HOT[c]), x, y, this.t * 40 + q.seed);\n'},
  {lines:/^( *)p\.vy \+= GRAVITY \* 0\.8 \* dt;\n *p\.vx -= p\.vx \* 0\.9 \* dt;\n/gm,by:(_,pad)=>pad+'CLOUDWORK.hurled(p, dt, GRAVITY * 0.8);\n'},
  {lines:HEAD,by:(_,head)=>head+'  CLOUDWORK.lobe((x0, y0, x1, y1, visit) => p.each(x0, y0, x1, y1, visit), (c, a, k, sx, sy) => { p.blendPx(sx, sy, c, a); if (k > 0) p.add(sx, sy, c, k); }, { x, y, r, fire, under: glow, a, z, dark, cel: !!style }, FR, SM);\n}\n'},
  {lines:/^( *shape\(t = this\.t\) \{\n)[\s\S]*?^  \}\n/gm,by:(_,head)=>head+'    return CLOUDWORK.whirl(this.o, t);\n  }\n'},
  {lines:/^( *)this\.roll \+= o\.spin \* .*\n/gm,by:(_,pad)=>pad+'this.roll += CLOUDWORK.turning(o, this.t, dt);\n'},
  {lines:/^( *lobesAt\(t\) \{\n)[\s\S]*?(?=^    return list\.sort)/gm,by:(_,head)=>head+'    const o = this.o, S = this.shape(t), list = [];\n    for (const q of this.lobes) { const e = CLOUDWORK.rolling(q, o, S, t, this.roll); if (e) list.push(e); }\n'},
  {lines:/^( *)b\.y -= o\.speed \* b\.v \* .*\n/gm,by:(_,pad)=>pad+'b.y -= CLOUDWORK.boiling(o.speed * b.v, -b.y) * dt;\n'},
  {lines:/^( *)const u = clamp\(-b\.y \/ L\), foot = [\s\S]*?^ *lobe\(p, x, b\.y - r \* 0\.3 \* foot, .*\n/gm,
    by:(_,pad)=>pad+'const e = CLOUDWORK.stem(b, o, -b.y, L, this.t);\n'+pad+'lobe(p, e.x, e.y, e.r, FR, SM, clamp(fire * (1.1 - e.u * 0.9)), glow * smooth(0.55, 1, e.u), e.a, 0, e.dark, o.style);\n'}
];
/** What is exchanged for a batch, or for more where a drawing holds pieces of others: the brushes, the name they go by, and what a picture is without them. */
const KITS={4:{swaps:SWAPS,name:'CURRENT',file:'volt.js',own:VOLT},5:{swaps:ICE_SWAPS,name:'ICEWORK',file:'ice.js',own:ICE},6:{swaps:DRIFT_SWAPS,name:'DRIFT',file:'drift.js',own:DRIFTING},8:{swaps:GLYPH_SWAPS,name:'GLYPH',file:'glyph.js',own:WRITTEN},9:{swaps:BEAM_SWAPS,name:'BEAM',file:'beam.js',own:STANDING},
  2:{swaps:GLINT_SWAPS,name:'STARWORK',file:'lights.js',own:LIT},13:{swaps:DUST_SWAPS,name:'DUSTWORK',file:'dust.js',own:DRIVEN},
  14:{swaps:FUME_SWAPS,name:'FUMEWORK',file:'fume.js',own:HANGING},15:{swaps:FLAME_SWAPS,name:'FIREWORK',file:'flames.js',own:BURNING},
  16:{swaps:ROCK_SWAPS,name:'STONEWORK',file:'rock.js',own:HEWN},
  // the seventeenth batch has pieces in two files
  17:{swaps:TAIL_SWAPS,name:'TAILWORK',file:'lights.js',own:LIT},171:{swaps:SHOWER_SWAPS,name:'SHOWER',file:'firework.js',own:THROWN},
  18:{swaps:WATER_SWAPS,name:'FLOW',file:'water.js',own:WET},
  19:{swaps:SPARK_SWAPS,name:'SPARKWORK',file:'flames.js',own:BURNING},191:{swaps:SAND_SWAPS,name:'SANDWORK',file:'earth.js',own:EARTHEN},
  // this one is no brush of the kit but that of a basic material
  20:{swaps:RING_SWAPS,name:'RINGWORK',file:'../../src/effects/ground-ring-band.js',own:LAID},
  22:{swaps:CHIP_SWAPS,name:'CHIPWORK',file:'rock.js',own:HEWN},
  23:{swaps:SCORCH_SWAPS,name:'SCORCHWORK',file:'scorch.js',own:COOLING},
  24:{swaps:CLOUD_SWAPS,name:'CLOUDWORK',file:'flames.js',own:BURNING}};
export function exchanged(text,batches=[4]){let n=0;for(const {lines,by} of batches.flatMap(b=>KITS[b].swaps))text=text.replace(lines,(...a)=>{n++;return typeof by==='string'?by:by(...a);});return [text,n];}
// what a picture is without them: nothing of a brush that lays cells, and edges and faces without their light. A stone still falls and hops, so that the chances drawn behind it
// stay as they are, and where an effect shares nothing but that it has no size
const still={24:B=>({...B,puff:()=>null,chunk:()=>{},lobe:()=>{}}),23:B=>({...B,scorched:()=>{},burnt:()=>{}}),22:B=>({...B,chip:()=>{}}),20:B=>({...B,band:()=>{}}),19:B=>({...B,dart:()=>0}),191:B=>({...B,grit:()=>{}}),18:B=>({...B,pearl:()=>{},dashes:()=>{}}),171:B=>({...B,droop:()=>{}}),17:B=>({...B,rays:()=>{},rush:()=>{},halves:()=>{}}),16:(B,text='')=>({...B,pebble:()=>()=>-1,facets:()=>{},...!/STONEWORK\.tumble/.test(text)||/STONEWORK\.(pebble|facets)/.test(text)?{}:{tumble:(b,...a)=>{const hit=B.tumble(b,...a);b.s=-9;return hit;}}}),15:B=>({...B,tongues:()=>null,layers:()=>{},puff:()=>null,dart:()=>0,cinder:()=>-1}),14:B=>({...B,knot:()=>[],updraft:()=>[],cloud:()=>[],band:()=>[],stream:()=>[]}),13:B=>({...B,lumps:()=>null}),2:B=>({...B,solid:()=>{}}),9:B=>({...B,shaft:()=>{},climbing:()=>[]}),8:B=>({...B,write:()=>{},nearest:()=>99}),6:B=>({...B,leaf:()=>{},clot:()=>{}}),4:B=>({...B,near:()=>{}}),5:B=>({...B,splinter:()=>{},rime:()=>{},facet:()=>0,walk:()=>[],rims:P=>B.rims(P).map(r=>({...r,at:[-999,-999,-999,-999]}))})};

// ---- a second copy of the whole program in which the brushes are exchanged: everything it imports is read once more under a name of its own
const brushes=b=>new URL(KITS[b].file,import.meta.url).href,ours=Object.keys(KITS).map(brushes);let ready=false;
function second(){
  if(ready)return;ready=true;
  registerHooks({
    resolve(name,context,next){const found=next(name,context),own=context.parentURL?.match(/\?given.*$/)?.[0];return own&&found.url.startsWith(root)&&!ours.includes(found.url)&&!found.url.includes('?')?{...found,url:found.url+own}:found;},
    load(url,context,next){
      const found=next(url,context);if(!/\?given/.test(url)||!found.source)return found;
      const batches=url.match(/\?given=([\d-]+)/)[1].split('-'),[text,n]=exchanged(String(found.source).replace(/\r\n/g,'\n'),batches);if(!n)return found;
      return {...found,source:batches.map(b=>"import * as GIVEN_"+b+" from '"+brushes(b)+"';const "+KITS[b].name+'='+(url.endsWith('.quiet')?'('+still[b]+')(GIVEN_'+b+')':'GIVEN_'+b)+';\n').join('')+text};
    }
  });
}
const program=async own=>({...await import(root+'src/core/guided-authoring.js'+own),...await import(root+'src/core/runtime.js'+own),...await import(root+'src/effects/material-parts/stage.js'+own),...await import(root+'src/effects/material-parts/catalog.js'+own)});
/** `id` is a complete effect of the library; `parts` one that the library lays together from its parts, each as it is drawn by default. `also` is a second batch it holds a piece of. */
export const layered=[
  {effect:'lightning/lightning-strike',id:'pixelfx-lightning-lightning-strike',frames:90,also:[2,17,15],at:[18,31,40,54,59,72],uses:'번개 줄기 · 잔전류 · 별빛 · 꼬리 끄는 빛 · 깜박이는 불씨',form:'속이 찬 별 · 두 토막'},
  {effect:'lightning/ball-lightning',id:'pixelfx-ball-lightning',frames:120,also:19,at:[62,63,64,66],uses:'번개 줄기 · 잔전류 · 튀는 불티',form:'곧은 불티'},
  {effect:'lightning/chain-lightning',id:'pixelfx-lightning-chain-lightning',frames:54,also:[2,17],at:[3,7,10,24,32,43],uses:'번개 줄기 · 잔전류 · 별빛 · 꼬리 끄는 빛',form:'속이 찬 별 · 흰 촉과 점선'},
  {effect:'lightning/charge-up',parts:true,frames:81,also:[2,17],at:[1,3,5,49,55],uses:'번개 줄기 · 잔전류 · 별빛 · 꼬리 끄는 빛 · 굵은 반짝임',form:'속이 찬 별 · 두 토막 · 가는 빛살'},
  {effect:'lightning/spark-arc',id:'pixelfx-lightning-spark-arc',frames:60,also:19,at:[12,27,36,44,48],uses:'번개 줄기 · 튀는 불티',form:'곧은 불티'},
  {effect:'lightning/tesla-coil',id:'pixelfx-lightning-tesla-coil',frames:72,also:19,at:[14,16,32,43,57],uses:'번개 줄기 · 잔전류 · 튀는 불티',form:'곧은 불티'},
  {effect:'lightning/thunderclap',parts:true,frames:57,also:[2,17,20],at:[2,4,6,9,11],uses:'번개 줄기 · 잔전류 · 별빛 · 꼬리 끄는 빛 · 굵은 반짝임 · 지면 고리',form:'속이 찬 별 · 흰 촉과 점선 · 가는 빛살 · 바닥 충격 · 붓만'},
  {effect:'lightning/zap-hit',id:'pixelfx-lightning-zap-hit',frames:27,uses:'번개 줄기'},
  {effect:'explosions/plasma-explosion',id:'pixelfx-plasma-explosion',frames:51,also:[2,17,6],at:[0,4,10,22,27,30,40],uses:'번개 줄기 · 잔전류 · 별빛 · 꼬리 끄는 빛 · 굵은 반짝임 · 눈송이',form:'속이 찬 별 · 두 토막 · 가는 빛살'},
  {effect:'scifi/emp-blast',id:'pixelfx-scifi-emp-blast',frames:96,also:[2,17],at:[10,13,19,43,57,76],uses:'번개 줄기 · 잔전류 · 별빛 · 꼬리 끄는 빛',form:'속이 찬 별 · 두 토막 · 흰 촉과 점선'},
  // ---- the fifth batch: ice
  {batch:5,effect:'ice/freeze',parts:true,frames:120,also:[2,17,6],at:[4,10,28,72,74,78],uses:'얼음 조각 · 얼음 부스러기 · 얼음 금 · 바닥 서리 · 별빛 · 꼬리 끄는 빛 · 굵은 반짝임 · 눈송이',form:'속이 찬 별 · 흰 촉과 점선 · 가는 빛살'},
  {batch:5,effect:'ice/ice-shatter',id:'pixelfx-ice-ice-shatter',frames:84,also:[2,17,6],at:[16,19,31,37,40,50,67],uses:'얼음 조각 · 얼음 금 · 바닥 서리 · 별빛 · 굵은 반짝임 · 눈송이',form:'속이 찬 별 · 가는 빛살'},
  {batch:5,effect:'ice/ice-spikes',id:'pixelfx-ice-ice-spikes',frames:90,also:[2,17,6],at:[4,18,40,54,72],uses:'솟는 얼음 · 얼음 조각 · 바닥 서리 · 별빛 · 꼬리 끄는 빛 · 눈송이',form:'속이 찬 별 · 흰 촉과 점선'},
  {batch:5,effect:'ice/frost-nova',id:'pixelfx-ice-frost-nova',frames:102,also:[2,17,6],at:[9,13,20,39,45,61,81],uses:'솟는 얼음 · 얼음 부스러기 · 눈결정 · 바닥 서리 · 별빛 · 꼬리 끄는 빛 · 굵은 반짝임 · 눈송이',form:'속이 찬 별 · 흰 촉과 점선 · 가는 빛살'},
  {batch:5,effect:'ice/ice-lance',id:'pixelfx-ice-ice-lance',frames:24,uses:'솟는 얼음 · 얼음 부스러기'},
  {batch:5,effect:'ice/frost-breath',id:'pixelfx-ice-frost-breath',frames:36,uses:'얼음 부스러기'},
  {batch:5,also:6,effect:'ice/blizzard-vortex',id:'pixelfx-ice-blizzard-vortex',frames:60,uses:'바닥 서리 · 눈송이',form:'별눈'},
  {batch:5,effect:'spawn/shatter-death',parts:true,frames:99,also:2,at:[10,15,40,60],uses:'솟는 얼음 · 얼음 부스러기 · 바닥 서리 · 별빛'},
  // ---- the sixth batch: what drifts
  {batch:6,effect:'nature/leaf-storm',id:'pixelfx-nature-leaf-storm',frames:72,uses:'나뭇잎',form:'납작한 잎'},
  // ---- the eighth batch: what is written
  {batch:8,also:15,effect:'spawn/summon-rise',parts:true,frames:138,at:[10,24,34,60],uses:'룬 글자 · 문양 고리 · 식는 불방울 · 깜박이는 불씨',form:'낙인 · 겹고리'},
  // ---- the ninth batch: light that stands
  {batch:9,effect:'scifi/teleporter-pad',id:'pixelfx-scifi-teleporter-pad',frames:72,also:[2,17],at:[0,12,24,30,39,54],uses:'빛기둥 · 오르는 고리 · 별빛 · 꼬리 끄는 빛',form:'속이 비치는 기둥 · 휘장 고리 · 속이 찬 별 · 두 토막'},
  // ---- the thirteenth batch: dust on the floor. Nine of the ten that share its sums, then the heavy landing, whose complete effect starts with a drawing that has its first dust, and the one that throws its earth itself
  {batch:13,effect:'melee/hammer-smash',id:'pixelfx-melee-hammer-smash',frames:60,also:[2,16,17],at:[5,8,14,26,40],uses:'구르는 먼지 · 별빛 · 튀는 돌멩이 · 꼬리 끄는 빛',form:'두 토막'},
  {batch:13,effect:'nature/boulder',id:'pixelfx-nature-boulder',frames:69,also:[2,16],uses:'구르는 먼지 · 별빛 · 튀는 돌멩이',form:'모난 돌'},
  {batch:13,effect:'melee/heavy-cleave',id:'pixelfx-melee-heavy-cleave',frames:57,also:[2,16,17,15],at:[5,11,20,25,34,45],uses:'구르는 먼지 · 별빛 · 튀는 돌멩이 · 꼬리 끄는 빛 · 깜박이는 불씨',form:'흰 촉과 점선'},
  {batch:13,effect:'melee/spear-sweep',id:'pixelfx-melee-spear-sweep',frames:45,also:[2,17],at:[4,9,20,27,36],uses:'구르는 먼지 · 별빛 · 꼬리 끄는 빛',form:'두 토막'},
  {batch:13,effect:'impacts/heavy-landing',id:'pixelfx-impacts-heavy-landing',edition:'stamped-dust',frames:48,uses:'구르는 먼지'},
  {batch:13,effect:'nature/quake',id:'pixelfx-nature-quake',frames:93,also:[16,15],at:[18,41,53,55,74],uses:'구르는 먼지 · 튀는 돌멩이 · 깜박이는 불씨',form:'모난 돌'},
  {batch:13,effect:'nature/earth-spike',id:'pixelfx-nature-earth-spike',frames:102,also:[2,16],uses:'구르는 먼지 · 별빛 · 튀는 돌멩이',form:'모난 돌'},
  {batch:13,effect:'nature/thorns',id:'pixelfx-nature-thorns',frames:72,also:[2,6,16,17],at:[14,32,43,57],uses:'구르는 먼지 · 별빛 · 나뭇잎 · 튀는 돌멩이 · 꼬리 끄는 빛',form:'모난 돌 · 두 토막'},
  {batch:13,effect:'nature/root-snare',id:'pixelfx-nature-root-snare',frames:81,also:[2,6,16,17],at:[16,36,48,64],uses:'구르는 먼지 · 별빛 · 나뭇잎 · 튀는 돌멩이 · 꼬리 끄는 빛',form:'모난 돌 · 두 토막'},
  {batch:13,effect:'holy/smite',id:'pixelfx-holy-smite',frames:84,also:[2,9,16,17,15],at:[16,37,46,50,67],uses:'구르는 먼지 · 별빛 · 빛기둥 · 튀는 돌멩이 · 꼬리 끄는 빛 · 깜박이는 불씨',form:'두 토막'},
  {batch:13,effect:'explosions/dirt-explosion',id:'pixelfx-explosions-dirt-explosion',frames:108,also:16,uses:'구르는 먼지 · 튀는 돌멩이'},
  // ---- the fourteenth batch: smoke in the air. The eleven that share where it goes, then the three that have only its brush in common with them
  {batch:14,effect:'explosions/grenade',id:'pixelfx-explosions-grenade',frames:126,also:[13,15,17,5],at:[4,14,49,51,54,70,80],uses:'엉긴 연기 · 구르는 먼지 · 갈래 불길 · 깜박이는 불씨 · 꼬리 끄는 빛 · 굵은 반짝임 · 얼음 부스러기',form:'두 토막 · 가는 빛살'},
  {batch:14,effect:'explosions/barrel-explosion',id:'pixelfx-explosions-barrel-explosion',frames:156,also:[13,15,17],at:[8,20,25,34,56],uses:'엉긴 연기 · 구르는 먼지 · 갈래 불길 · 깜박이는 불씨 · 굵은 반짝임',form:'가는 빛살'},
  {batch:14,effect:'explosions/big-explosion',parts:true,frames:202,also:[13,15,17,6,20,16],at:[0,6,14,18,30,60,105,110],uses:'엉긴 연기 · 구르는 먼지 · 갈래 불길 · 깜박이는 불씨 · 굵은 반짝임 · 눈송이 · 지면 고리 · 튀는 돌멩이',form:'가는 빛살 · 바닥 충격'},
  {batch:14,effect:'explosions/nuke',parts:true,frames:253,also:[13,15,20],at:[11,20,44,50,90,160],uses:'엉긴 연기 · 구르는 먼지 · 깜박이는 불씨 · 지면 고리',form:'바닥 충격'},
  {batch:14,effect:'projectiles/muzzle-shotgun',id:'pixelfx-projectiles-muzzle-shotgun',frames:96,also:[13,15],at:[4,14,30,52],uses:'엉긴 연기 · 연기 띠 · 깜박이는 불씨'},
  {batch:14,effect:'projectiles/muzzle-pistol',id:'pixelfx-projectiles-muzzle-pistol',frames:54,also:[13,15],at:[2,4,12,22,34],uses:'엉긴 연기 · 연기 띠 · 깜박이는 불씨'},
  {batch:14,effect:'projectiles/homing-missile',id:'pixelfx-projectiles-homing-missile',frames:114,also:[13,15,16],at:[20,40,52,76],uses:'엉긴 연기 · 연기 띠 · 구르는 먼지 · 갈래 불길 · 깜박이는 불씨 · 튀는 돌멩이'},
  {batch:14,effect:'projectiles/flare',id:'pixelfx-projectiles-flare',frames:150,also:[13,2,17],at:[16,26,40,76,110],uses:'엉긴 연기 · 연기 띠 · 별빛 · 굵은 반짝임',form:'가는 빛살'},
  {batch:14,effect:'spawn/spawn-portal',id:'pixelfx-spawn-spawn-portal',frames:114,also:[13,2,17],at:[11,20,30,44,64,84],uses:'엉긴 연기 · 별빛 · 꼬리 끄는 빛 · 굵은 반짝임',form:'두 토막 · 흰 촉과 점선 · 가는 빛살'},
  {batch:14,effect:'scifi/jetpack',id:'pixelfx-scifi-jetpack',frames:60,also:[13,15],at:[4,20,36,52],uses:'엉긴 연기 · 식는 불방울 · 깜박이는 불씨'},
  {batch:14,effect:'shadow/shadow-flames',id:'pixelfx-shadow-shadow-flames',frames:72,also:13,at:[4,22,40,60],uses:'엉긴 연기'},
  {batch:14,effect:'explosions/small-explosion',id:'pixelfx-small-explosion',frames:162,also:[13,15,16],at:[4,10,24,48],uses:'엉긴 연기 · 갈래 불길 · 식는 불방울 · 깜박이는 불씨 · 튀는 돌멩이',form:'붓만'},
  {batch:14,effect:'explosions/smoke-bomb',id:'pixelfx-smoke-bomb',frames:150,also:[13,17],at:[24,29,44,76,120],uses:'엉긴 연기 · 굵은 반짝임',form:'붓만 · 가는 빛살'},
  {batch:14,effect:'projectiles/cannonball',id:'pixelfx-projectiles-cannonball',frames:114,also:[13,15],at:[6,9,16,34,60],uses:'엉긴 연기 · 깜박이는 불씨',form:'붓만'},
  // ---- the fifteenth batch: fire that is one body, in the effects that carry it as text of their own. The three fires on a foot are drawings by themselves: recompose.mjs
  {batch:15,effect:'fire/fireball',id:'pixelfx-fireball',frames:36,at:[4,16,28],uses:'갈래 불길 · 겹불꽃 · 깜박이는 불씨'},
  {batch:15,effect:'fire/fire-breath',id:'pixelfx-fire-fire-breath',frames:45,also:14,at:[4,18,32],uses:'갈래 불길 · 겹불꽃 · 깜박이는 불씨 · 엉긴 연기'},
  {batch:15,effect:'fire/fire-ring',id:'pixelfx-fire-fire-ring',frames:117,also:17,at:[7,14,24,40,70],uses:'갈래 불길 · 식는 불방울 · 깜박이는 불씨 · 꼬리 끄는 빛',form:'흰 촉과 점선'},
  {batch:15,effect:'fire/flame-pillar',id:'pixelfx-fire-flame-pillar',frames:150,also:[13,14,16],at:[20,44,80,110],uses:'갈래 불길 · 겹불꽃 · 깜박이는 불씨 · 구르는 먼지 · 엉긴 연기 · 튀는 돌멩이'},
  {batch:15,effect:'fire/meteor',id:'pixelfx-fire-meteor',frames:150,also:[13,14,16,17],at:[12,20,30,60],uses:'갈래 불길 · 겹불꽃 · 식는 불방울 · 깜박이는 불씨 · 구르는 먼지 · 엉긴 연기 · 튀는 돌멩이 · 굵은 반짝임',form:'가는 빛살'},
  {batch:15,effect:'fire/fire-tornado',id:'pixelfx-fire-fire-tornado',frames:60,also:14,at:[6,26,46],uses:'겹불꽃 · 식는 불방울 · 엉긴 연기'},
  {batch:15,effect:'fire/flamethrower',id:'pixelfx-fire-flamethrower',frames:48,also:14,at:[4,20,36],uses:'겹불꽃 · 식는 불방울 · 엉긴 연기'},
  // ---- the sixteenth batch: stones. The heavy landing paints its pebbles itself; how they fall and hop is what all of these share
  {batch:16,effect:'impacts/heavy-landing',id:'pixelfx-impacts-heavy-landing',frames:48,at:[4,10,18,30],uses:'튀는 돌멩이',form:'움직임만'},
  // ---- the seventeenth batch: the lights that were left. What is large in each of them, the torn ring of the burst, the strands of the charge, the tails round the orb, stays with it
  {batch:17,also:2,effect:'arcane/arcane-orb',id:'pixelfx-arcane-orb',frames:72,at:[6,24,42,60],uses:'별빛 · 꼬리 끄는 빛',form:'속이 찬 별 · 두 토막'},
  {batch:17,also:2,effect:'arcane/mana-burst',id:'pixelfx-arcane-mana-burst',frames:54,at:[6,13,18,30],uses:'별빛 · 꼬리 끄는 빛 · 굵은 반짝임',form:'속이 찬 별 · 흰 촉과 점선 · 두 토막 · 가는 빛살'},
  {batch:17,also:2,effect:'arcane/spell-charge',id:'pixelfx-arcane-spell-charge',frames:48,at:[4,16,28,40],uses:'별빛 · 꼬리 끄는 빛',form:'속이 찬 별 · 흰 촉과 점선 · 두 토막'},
  {batch:17,also:[171,2,13],effect:'explosions/firework-burst',id:'pixelfx-explosions-firework-burst',frames:108,at:[14,22,40,60],uses:'늘어지는 불꽃 · 별빛 · 굵은 반짝임 · 구르는 먼지',form:'가는 줄기 · 속이 찬 별 · 가는 빛살 · 붓만'},
  {batch:17,also:[171,2,13],effect:'explosions/firework-rocket',parts:true,frames:114,at:[33,46,64,92],uses:'늘어지는 불꽃 · 별빛 · 굵은 반짝임 · 구르는 먼지',form:'굵은 줄기 · 속이 찬 별 · 가는 빛살 · 붓만'},
  {batch:17,also:[2,9,13,20],effect:'scifi/warp-in',parts:true,frames:90,at:[6,14,20,36,60],uses:'별빛 · 꼬리 끄는 빛 · 빛기둥 · 구르는 먼지 · 지면 고리',form:'속이 찬 별 · 흰 촉과 점선 · 두 토막 · 붓만 · 바닥 충격'},
  // ---- the eighteenth batch: the water that was left. The jet that frays, the hollow wave and its torn foam stay with them; the bubbles are a drawing by themselves: recompose.mjs
  {batch:18,effect:'water/water-jet',id:'pixelfx-water-water-jet',frames:30,at:[3,11,19,27],uses:'물방울',form:'꼬리 달린 구슬'},
  {batch:18,also:[2,6],effect:'water/wave-crash',id:'pixelfx-water-wave-crash',frames:96,at:[26,37,42,54],uses:'물방울 · 파문 · 별빛 · 눈송이',form:'꼬리 달린 구슬 · 끊어진 물결선 · 속이 찬 별'},
  // ---- the nineteenth batch: straight sparks and sand, in all that draw them. What of these was put back before is in a line above, and counted there. The dirt explosion paints its sand as streaks, so of
  // that it has only the way; all the sand of the burning body is of one cell, which any dot would be the same as, so it is not named
  {batch:19,effect:'arcane/mana-burst',id:'pixelfx-arcane-mana-burst',frames:54,at:[15,28,36,42],uses:'튀는 불티',form:'곧은 불티'},
  {batch:19,effect:'explosions/barrel-explosion',id:'pixelfx-explosions-barrel-explosion',frames:156,at:[20,31,42,64],also:191,uses:'튀는 불티 · 흙 알갱이',form:'곧은 불티 · 모래 알갱이'},
  {batch:19,effect:'explosions/big-explosion',parts:true,frames:202,at:[8,10,21,34],also:191,uses:'튀는 불티 · 흙 알갱이',form:'곧은 불티 · 모래 알갱이'},
  {batch:19,effect:'explosions/dirt-explosion',id:'pixelfx-explosions-dirt-explosion',frames:108,at:[2,3,4,7],also:191,uses:'튀는 불티',form:'곧은 불티'},
  {batch:19,effect:'explosions/firework-burst',id:'pixelfx-explosions-firework-burst',frames:108,at:[5,13,17,20],uses:'튀는 불티',form:'곧은 불티'},
  {batch:19,effect:'explosions/firework-rocket',parts:true,frames:114,at:[8,23,36,37],uses:'튀는 불티',form:'곧은 불티'},
  {batch:19,effect:'explosions/grenade',id:'pixelfx-explosions-grenade',frames:126,at:[16,43,55,69],also:191,uses:'튀는 불티 · 흙 알갱이',form:'곧은 불티 · 모래 알갱이'},
  {batch:19,effect:'explosions/nuke',parts:true,frames:253,at:[6,9,17,28],also:191,uses:'튀는 불티 · 흙 알갱이',form:'곧은 불티 · 모래 알갱이'},
  {batch:19,effect:'explosions/small-explosion',id:'pixelfx-small-explosion',frames:162,at:[6,7,15,24],also:191,uses:'튀는 불티 · 흙 알갱이',form:'곧은 불티 · 모래 알갱이'},
  {batch:19,effect:'explosions/smoke-bomb',id:'pixelfx-smoke-bomb',frames:150,at:[11,29,33,46],also:191,uses:'튀는 불티 · 흙 알갱이',form:'곧은 불티 · 모래 알갱이'},
  {batch:19,effect:'fire/fire-ring',id:'pixelfx-fire-fire-ring',frames:117,at:[13,15,17,22],uses:'튀는 불티',form:'곧은 불티'},
  {batch:19,effect:'fire/flame-pillar',id:'pixelfx-fire-flame-pillar',frames:150,at:[22,24,31,39],also:191,uses:'튀는 불티 · 흙 알갱이',form:'곧은 불티 · 모래 알갱이'},
  {batch:19,effect:'fire/meteor',id:'pixelfx-fire-meteor',frames:150,at:[11,25,27,39],also:191,uses:'튀는 불티 · 흙 알갱이',form:'곧은 불티 · 모래 알갱이'},
  {batch:19,effect:'holy/smite',id:'pixelfx-holy-smite',frames:84,at:[21,23,29,38],also:191,uses:'튀는 불티 · 흙 알갱이',form:'곧은 불티 · 모래 알갱이'},
  {batch:19,effect:'ice/ice-shatter',id:'pixelfx-ice-ice-shatter',frames:84,at:[10,12,13,17],uses:'튀는 불티',form:'곧은 불티'},
  {batch:19,effect:'impacts/shield-block',id:'pixelfx-impacts-shield-block',frames:33,also:2,at:[2,4,6,10,22],uses:'튀는 불티 · 별빛',form:'곧은 불티 · 속이 찬 별'},
  {batch:19,effect:'lightning/chain-lightning',id:'pixelfx-lightning-chain-lightning',frames:54,at:[12,13,24,36],uses:'튀는 불티',form:'곧은 불티'},
  {batch:19,effect:'lightning/charge-up',parts:true,frames:81,at:[3,6,8,13],uses:'튀는 불티',form:'곧은 불티'},
  {batch:19,effect:'lightning/lightning-strike',id:'pixelfx-lightning-lightning-strike',frames:90,at:[31,36,46,60],also:191,uses:'튀는 불티 · 흙 알갱이',form:'곧은 불티 · 모래 알갱이'},
  {batch:19,effect:'lightning/thunderclap',parts:true,frames:57,at:[6,7,19,31],also:191,uses:'튀는 불티 · 흙 알갱이',form:'곧은 불티 · 모래 알갱이'},
  {batch:19,effect:'melee/hammer-smash',id:'pixelfx-melee-hammer-smash',frames:60,at:[9,11,17,25],also:191,uses:'튀는 불티 · 흙 알갱이',form:'곧은 불티 · 모래 알갱이'},
  {batch:19,effect:'melee/heavy-cleave',id:'pixelfx-melee-heavy-cleave',frames:57,at:[14,15,23,32],also:191,uses:'튀는 불티 · 흙 알갱이',form:'곧은 불티 · 모래 알갱이'},
  {batch:19,effect:'melee/spear-sweep',id:'pixelfx-melee-spear-sweep',frames:45,at:[4,7,12,19],also:191,uses:'튀는 불티 · 흙 알갱이',form:'곧은 불티 · 모래 알갱이'},
  {batch:19,effect:'nature/boulder',id:'pixelfx-nature-boulder',frames:69,at:[15,18,27,38],also:191,uses:'튀는 불티 · 흙 알갱이',form:'곧은 불티 · 모래 알갱이'},
  {batch:19,effect:'nature/earth-spike',id:'pixelfx-nature-earth-spike',frames:102,at:[15,17,44,72],also:191,uses:'튀는 불티 · 흙 알갱이',form:'곧은 불티 · 모래 알갱이'},
  {batch:19,effect:'nature/quake',id:'pixelfx-nature-quake',frames:93,at:[17,18,42,68],also:191,uses:'튀는 불티 · 흙 알갱이',form:'곧은 불티 · 모래 알갱이'},
  {batch:19,effect:'projectiles/cannonball',id:'pixelfx-projectiles-cannonball',frames:114,at:[4,6,14,23],uses:'튀는 불티',form:'곧은 불티'},
  {batch:19,effect:'projectiles/flare',id:'pixelfx-projectiles-flare',frames:150,at:[26,30,70,114],uses:'튀는 불티',form:'곧은 불티'},
  {batch:19,effect:'projectiles/homing-missile',id:'pixelfx-projectiles-homing-missile',frames:114,at:[12,31,42,50],also:191,uses:'튀는 불티 · 흙 알갱이',form:'곧은 불티 · 모래 알갱이'},
  {batch:19,effect:'projectiles/muzzle-pistol',id:'pixelfx-projectiles-muzzle-pistol',frames:54,at:[0,1,2,3],uses:'튀는 불티',form:'곧은 불티'},
  {batch:19,effect:'projectiles/muzzle-shotgun',id:'pixelfx-projectiles-muzzle-shotgun',frames:96,at:[2,3,4,7],uses:'튀는 불티',form:'곧은 불티'},
  {batch:19,effect:'scifi/emp-blast',id:'pixelfx-scifi-emp-blast',frames:96,at:[19,25,47,69],uses:'튀는 불티',form:'곧은 불티'},
  {batch:19,effect:'scifi/jetpack',id:'pixelfx-scifi-jetpack',frames:60,at:[10,12,32,53],uses:'튀는 불티',form:'곧은 불티'},
  {batch:19,effect:'scifi/warp-in',parts:true,frames:90,at:[8,14,54,64],uses:'튀는 불티',form:'곧은 불티'},
  {batch:19,effect:'spawn/dissolve-burn',parts:true,frames:97,also:[15,6,191],at:[2,5,7,11,18,34,39,47],uses:'튀는 불티 · 깜박이는 불씨 · 눈송이 · 식는 불방울 · 흙 알갱이',form:'곧은 불티 · 모래 알갱이'},
  {batch:19,effect:'spawn/spawn-portal',id:'pixelfx-spawn-spawn-portal',frames:114,at:[29,39,53,76],uses:'튀는 불티',form:'곧은 불티'},
  {batch:19,effect:'spawn/summon-rise',parts:true,frames:138,at:[14,31,39,64],also:191,uses:'튀는 불티 · 흙 알갱이',form:'곧은 불티 · 모래 알갱이'},
  {batch:19,effect:'impacts/heavy-landing',id:'pixelfx-impacts-heavy-landing',frames:48,at:[3,4,10,16],also:191,uses:'흙 알갱이',form:'모래 알갱이'},
  {batch:19,effect:'nature/root-snare',id:'pixelfx-nature-root-snare',frames:81,at:[16,53,55,64],also:191,uses:'흙 알갱이',form:'모래 알갱이'},
  {batch:19,effect:'nature/thorns',id:'pixelfx-nature-thorns',frames:72,at:[11,17,24,36],also:191,uses:'흙 알갱이',form:'모래 알갱이'},
  {batch:19,effect:'status/petrified',parts:true,frames:89,at:[13,17,56,63,74,76,78],also:[191,2,17,5],uses:'흙 알갱이 · 별빛 · 꼬리 끄는 빛 · 얼음 부스러기',form:'모래 알갱이 · 속이 찬 별 · 두 토막'},
  // the twentieth batch, the ring of a blow on the floor: the brush in all of them, how it spreads in all but the three whose front leads something else as well
  {batch:20,effect:'explosions/barrel-explosion',id:'pixelfx-explosions-barrel-explosion',frames:156,at:[24,26,30,36],uses:'지면 고리',form:'바닥 충격'},
  {batch:20,effect:'explosions/dirt-explosion',id:'pixelfx-explosions-dirt-explosion',frames:108,at:[1,3,6,11],uses:'지면 고리',form:'바닥 충격'},
  {batch:20,effect:'explosions/grenade',id:'pixelfx-explosions-grenade',frames:126,at:[49,51,54,59],uses:'지면 고리',form:'바닥 충격'},
  {batch:20,effect:'explosions/plasma-explosion',id:'pixelfx-plasma-explosion',frames:51,at:[1,3,7,14],uses:'지면 고리',form:'바닥 충격'},
  {batch:20,effect:'explosions/small-explosion',id:'pixelfx-small-explosion',frames:162,at:[1,3,7,13],uses:'지면 고리',form:'바닥 충격'},
  {batch:20,effect:'fire/fire-ring',id:'pixelfx-fire-fire-ring',frames:117,at:[11,14,20,32],uses:'지면 고리',form:'바닥 충격 · 붓만'},
  {batch:20,effect:'fire/flame-pillar',id:'pixelfx-fire-flame-pillar',frames:150,at:[17,19,23,28],uses:'지면 고리',form:'바닥 충격'},
  {batch:20,effect:'fire/meteor',id:'pixelfx-fire-meteor',frames:150,at:[19,22,26,32],uses:'지면 고리',form:'바닥 충격'},
  {batch:20,effect:'holy/smite',id:'pixelfx-holy-smite',frames:84,at:[17,19,22,27],uses:'지면 고리',form:'바닥 충격'},
  {batch:20,effect:'ice/frost-nova',id:'pixelfx-ice-frost-nova',frames:102,at:[14,17,23,33],uses:'지면 고리',form:'바닥 충격 · 붓만'},
  {batch:20,effect:'impacts/heavy-landing',id:'pixelfx-impacts-heavy-landing',frames:48,at:[1,3,5,8],uses:'지면 고리',form:'바닥 충격 · 붓만'},
  {batch:20,effect:'melee/hammer-smash',id:'pixelfx-melee-hammer-smash',frames:60,at:[5,7,11,17],uses:'지면 고리',form:'바닥 충격'},
  {batch:20,effect:'melee/heavy-cleave',id:'pixelfx-melee-heavy-cleave',frames:57,at:[10,12,16,22],uses:'지면 고리',form:'바닥 충격'},
  {batch:20,effect:'nature/boulder',id:'pixelfx-nature-boulder',frames:69,at:[15,17,21,26],uses:'지면 고리',form:'바닥 충격'},
  {batch:20,effect:'projectiles/homing-missile',id:'pixelfx-projectiles-homing-missile',frames:114,at:[35,37,41,46],uses:'지면 고리',form:'바닥 충격'},
  {batch:20,effect:'scifi/emp-blast',id:'pixelfx-scifi-emp-blast',frames:96,at:[13,15,18,23],uses:'지면 고리',form:'바닥 충격'},
  {batch:20,effect:'spawn/spawn-portal',id:'pixelfx-spawn-spawn-portal',frames:114,at:[7,12,40,70],uses:'지면 고리',form:'바닥 충격'},
  // the twenty-second batch, the rhombus of the debris: brush and movement in all that draw it
  {batch:22,effect:'ice/ice-shatter',id:'pixelfx-ice-ice-shatter',frames:84,at:[21,27,34,44],uses:'튀는 돌멩이',form:'마름모 조각'},
  {batch:22,effect:'ice/ice-spikes',id:'pixelfx-ice-ice-spikes',frames:90,at:[44,51,60,70],uses:'튀는 돌멩이',form:'마름모 조각'},
  {batch:22,effect:'spawn/spawn-portal',id:'pixelfx-spawn-spawn-portal',frames:114,at:[31,43,56,70],uses:'튀는 돌멩이',form:'마름모 조각'},
  {batch:22,effect:'spawn/summon-rise',parts:true,frames:138,at:[33,50,62,80],uses:'튀는 돌멩이',form:'마름모 조각'},
  {batch:22,effect:'status/petrified',parts:true,frames:89,at:[1,9,20,34],uses:'튀는 돌멩이',form:'마름모 조각'},
  // the twenty-third batch, the floor that is burnt: the whole of it in nine, in the missile what is hot and how hot it is
  {batch:23,effect:'explosions/barrel-explosion',id:'pixelfx-explosions-barrel-explosion',frames:156,at:[26,42,64,100],uses:'눌린 자국',form:'알알이 식음'},
  {batch:23,effect:'explosions/big-explosion',parts:true,frames:202,at:[4,30,70,130],uses:'눌린 자국',form:'알알이 식음'},
  {batch:23,effect:'explosions/grenade',id:'pixelfx-explosions-grenade',frames:126,at:[51,60,76,100],uses:'눌린 자국',form:'알알이 식음'},
  {batch:23,effect:'explosions/small-explosion',id:'pixelfx-small-explosion',frames:162,at:[2,20,50,100],uses:'눌린 자국',form:'알알이 식음'},
  {batch:23,effect:'fire/meteor',id:'pixelfx-fire-meteor',frames:150,at:[21,36,58,100],uses:'눌린 자국',form:'알알이 식음'},
  {batch:23,effect:'lightning/chain-lightning',id:'pixelfx-lightning-chain-lightning',frames:54,at:[7,14,24,38],uses:'눌린 자국',form:'알알이 식음'},
  {batch:23,effect:'lightning/lightning-strike',id:'pixelfx-lightning-lightning-strike',frames:90,at:[25,34,46,66],uses:'눌린 자국',form:'알알이 식음'},
  {batch:23,effect:'lightning/tesla-coil',id:'pixelfx-lightning-tesla-coil',frames:72,at:[4,20,40,60],uses:'눌린 자국',form:'알알이 식음'},
  {batch:23,effect:'lightning/thunderclap',parts:true,frames:57,at:[2,10,20,36],uses:'눌린 자국',form:'알알이 식음'},
  {batch:23,effect:'projectiles/homing-missile',id:'pixelfx-projectiles-homing-missile',frames:114,at:[38,48,62,84],uses:'눌린 자국',form:'모양과 식는 셈만'},
  // the twenty-fourth batch, fire that is thrown, falls and rises as a cloud: brush and movement in all that draw it
  {batch:24,effect:'explosions/barrel-explosion',id:'pixelfx-explosions-barrel-explosion',frames:156,at:[24,27,34,60],uses:'식는 불방울 · 깜박이는 불씨',form:'테가 짙은 덩이 · 불붙은 조각'},
  {batch:24,effect:'explosions/big-explosion',parts:true,frames:216,at:[6,16,50,90],uses:'불 품은 구름 · 식는 불방울 · 깜박이는 불씨',form:'부드러운 명암 · 테가 짙은 덩이 · 불붙은 조각'},
  {batch:24,effect:'explosions/nuke',parts:true,frames:270,at:[20,44,80,130],uses:'불 품은 구름 · 식는 불방울',form:'나뉜 명암 · 테가 짙은 덩이'},
  {batch:24,effect:'explosions/small-explosion',id:'pixelfx-small-explosion',frames:162,at:[2,6,12,18],uses:'깜박이는 불씨',form:'불붙은 조각'},
  {batch:24,effect:'fire/meteor',id:'pixelfx-fire-meteor',frames:150,at:[21,25,29,33],uses:'깜박이는 불씨',form:'불붙은 조각'}
].map(w=>({batch:4,layers:true,...w}));

let whole;const here=()=>whole??=program('');
/** The confirmed picture of such an effect, the same one with the shared brushes in it, and the one that is left without them. */
export async function openLayers({effect,id,parts,batch,also,edition}){
  const batches=[batch,also].flat().filter(Boolean),names=batches.map(b=>KITS[b].name),kits=batches.map(b=>KITS[b].own);
  if(!parts){
    const {createDefaultCue,createCatalogCueProject,compileProject,renderProject,fx}=await here(),made=new Map();
    const at=seed=>{let w=made.get(seed);if(!w){
      const cue=createDefaultCue(id);cue.options.seed=seed;if(edition)cue.options.edition=edition;const project=createCatalogCueProject(cue,1),[text,n]=exchanged(project.source,batches);if(!n)throw Error(effect+': no brush was found');
      const compiled=brushes=>({source:project.source,duration:project.duration,layers:new Function('fx',...names,'"use strict";\n'+text)(fx,...brushes).layers});
      made.set(seed,w={project,forms:[compileProject(project),compiled(kits),compiled(kits.map((own,i)=>still[batches[i]](own,text)))]});}return w;};
    return Object.fromEntries(['original','composed','without'].map((name,i)=>[name,{render(n,seed){const {project,forms}=at(seed);return renderProject(project,(n+.5)/30,{compiled:forms[i],planesOnly:true}).frame;}}]));
  }
  second();
  const drawn=async own=>{
    const {createDefaultCue,createCatalogCueProject,compileProject,renderProject,materialCatalog,partEffectId}=await program(own),made=new Map();
    return {render(n,seed){
      let all=made.get(seed);if(!all)made.set(seed,all=materialCatalog.filter(p=>p.source===effect).map(p=>{const cue=createDefaultCue(partEffectId(p));cue.options.seed=seed;const project=createCatalogCueProject(cue,1);return [project,compileProject(project),cue.placement];}));
      const frames=all.map(([project,compiled])=>renderProject(project,(n+.5)/30,{compiled,planesOnly:true}).frame),join=plane=>{const out=new Uint32Array(frames.reduce((m,f)=>m+f[plane].length,0));let o=0;for(const f of frames){out.set(f[plane],o);o+=f[plane].length;}return out;};
      // every part by itself as well, with the place it hangs by from its middle, for who wants to see them together
      return {color:join('color'),light:join('light'),parts:frames.map((f,i)=>({w:f.w,h:f.h,color:f.color,light:f.light,at:[all[i][2].pivotX,all[i][2].pivotY]}))};
    }};
  };
  return {original:await drawn(''),composed:await drawn('?given='+batches.join('-')),without:await drawn('?given='+batches.join('-')+'.quiet')};
}
