import {createHash} from 'node:crypto';
import {composite} from '../../upstream/src/core/fx.js';

// Studio preview backgrounds, packed in the same low-byte-first order as fx.js.
export const backgrounds = {dark:0x221710, bright:0xe3dcd8};
// Keep the report in the review order documented in docs/archive/quality/README.md.
export const pilotGroups = {
  'fire/fireball': [
    ['body','core'], ['tail','corona'], ['glow','smoke'], ['surface','embers']
  ],
  'explosions/big-explosion': [
    ['dome','flare','pool','lights'], ['flashes','shell','wave','rings'],
    ['plume','fire','column','smoke'], ['rocks','trails','brands','grit','dust'],
    ['blazes','scorch','sparks','embers','ash']
  ]
};
export const pilot = Object.keys(pilotGroups);
export const signals = {
  faint:'양쪽 배경에서 작거나 희미함', bright:'밝은 배경에서 약함', dark:'어두운 배경에서 약함',
  edge:'가장자리 접촉', seam:'반복 경계 변화', brief:'3프레임 이하', gaps:'중간 공백'
};

export function reviewFlags(row) {
  const flags = [];
  const {darkPixels:d,brightPixels:b,active,edgeFrames,windows,loopDelta,p95,peakSignal} = row;
  if (Math.max(row.maxDark,row.maxBright) <= 8) flags.push('faint');
  if (b*4 < d) flags.push('bright');
  if (d*4 < b) flags.push('dark');
  if (edgeFrames*4 >= active) flags.push('edge');
  if (loopDelta > 3*p95 && loopDelta > .1*peakSignal) flags.push('seam');
  if (active <= 3) flags.push('brief');
  if (windows.length > 1) flags.push('gaps');
  return flags;
}

// Keep one copy of the first and previous dark frame for looping sources only.
function delta(a,b) {
  let total = 0;
  for (let i=0;i<a.length;i+=4)
    total += Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
  return total;
}

export function createMeter(loop) {
  const hash = createHash('sha256');
  const windows = [], changes = [];
  let first, previous, frames = 0, active = 0, peak = -1, bestEnergy = -1;
  let darkPixels = 0, brightPixels = 0, maxDark = 0, maxBright = 0, peakSignal = 0, edgeFrames = 0;
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;

  function push(frame,dark,bright) {
    const {w,h,color,light} = frame;
    hash.update(color).update(light);
    const index = frames++;
    composite(frame,dark,backgrounds.dark);
    composite(frame,bright,backgrounds.bright);
    if (loop) {
      if (!index) { first = dark.slice(); previous = dark.slice(); }
      else { changes.push(delta(dark,previous)); previous.set(dark); }
    }
    let d = 0, b = 0, energy = 0, signal = 0, edge = false;
    for (let i=0; i<color.length; i++) {
      const a = color[i]>>>24, l = light[i]&0xffffff;
      if (!a && !l) continue;
      const x = i%w, y = Math.floor(i/w);
      x0 = Math.min(x0,x); y0 = Math.min(y0,y);
      x1 = Math.max(x1,x+1); y1 = Math.max(y1,y+1);
      energy += a+Math.max(l&255,(l>>>8)&255,l>>>16);
      const j = 4*i;
      const dr = Math.abs(dark[j]-16), dg = Math.abs(dark[j+1]-23), db = Math.abs(dark[j+2]-34);
      signal += dr+dg+db;
      const onDark = Math.max(dr,dg,db)>=24;
      const onBright = Math.max(Math.abs(bright[j]-216),Math.abs(bright[j+1]-220),Math.abs(bright[j+2]-227))>=24;
      if (onDark) d++;
      if (onBright) b++;
      if ((onDark||onBright) && (!x||!y||x===w-1||y===h-1)) edge = true;
    }
    if (!energy) return;
    if (energy>bestEnergy) { bestEnergy=energy; peak=index; }
    peakSignal = Math.max(peakSignal,signal);
    if (edge) edgeFrames++;
    darkPixels += d; brightPixels += b;
    maxDark = Math.max(maxDark,d); maxBright = Math.max(maxBright,b);
    active++;
    const last = windows.at(-1);
    if (last && last[1]===index-1) last[1] = index;
    else windows.push([index,index]);
  }

  function finish() {
    if (!active) throw Error('No active frames');
    changes.sort((a,b)=>a-b);
    const row = {frames,active,windows,peak,bounds:[x0,y0,x1,y1],maxDark,maxBright,
      darkPixels,brightPixels,edgeFrames,peakSignal,loopDelta:loop?delta(previous,first):null,
      p95:changes[Math.ceil(changes.length*.95)-1]??0,sha256:hash.digest('hex')};
    return {...row,flags:reviewFlags(row)};
  }
  return {push,finish};
}
