// A-6: evidence for a single aerial impact, at the native A-5 scale and clock.
// The thresholds are review triggers for this study, not material defaults.
import {composite} from '../../upstream/src/core/fx.js';
import {firePass,width,height,ground} from './study-paint.js';
import {studyBackgrounds} from './analysis-display.js';

const size=width*height,mid=ground.fire*width;
const backgrounds=studyBackgrounds(width,height,ground.fire+64);
const rgb=(frame,bg)=>composite(frame,new Uint8ClampedArray(size*4),bg);

// Compare the same rendered colours against the chosen background and a
// dark control. Count smoke coverage separately from the flash and sparks.
export function changeStats(before,after,prevSmoke,smoke){
  let changed=0,brighter=0,darker=0,covering=0;
  for(let i=0,j=0;i<smoke.length;i++,j+=4){
    const r=after[j]-before[j],g=after[j+1]-before[j+1],b=after[j+2]-before[j+2];
    if(Math.abs(r)+Math.abs(g)+Math.abs(b)<48)continue;
    changed++;
    const dy=.2126*r+.7152*g+.0722*b;
    if(dy>0)brighter++;
    if(dy<0)darker++;
    if((smoke[i]>>>24)-(prevSmoke[i]>>>24)>=24)covering++;
  }
  return {changed,brighter,darker,covering};
}

function greatest(items,score){
  return items.reduce((a,b)=>score(a)>=score(b)?a:b);
}

export function transitionCheck(rows){
  const growth=rows.filter(r=>r.n===9||r.n===10);
  const peak=greatest(growth,r=>r.visible.changed);
  const control=greatest(growth,r=>r.dark.changed);
  const later=rows.filter(r=>r.n>=11&&r.n<=25);
  const large=(v,p)=>p>0&&v.changed>1.2*p;
  const rising=v=>v.covering*2>=v.changed;
  const rushes=later.filter(r=>large(r.visible,peak.visible.changed)&&rising(r.visible)&&
    large(r.dark,control.dark.changed)&&rising(r.dark));
  const flashes=later.filter(r=>large(r.visible,peak.visible.changed)&&
    r.visible.brighter>r.visible.changed*.66&&r.lightGain>0);
  const candidates=flashes.length?flashes:rushes.length?rushes:later;
  const event=greatest(candidates,r=>r.visible.changed);
  const v=event.visible;
  const cover=large(v,peak.visible.changed)&&rising(v)&&v.darker>=.8*v.changed&&
    !large(event.dark,control.dark.changed);
  const reason=flashes.length?'flash':rushes.length?'rush':cover?'cover':'steady';
  return {reason,warn:reason==='flash'||reason==='rush',frame:event.n,
    peak:peak.visible.changed,controlPeak:control.dark.changed,controlChanged:event.dark.changed,...v};
}

export function heatCheck(rows){
  const drops=[];
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i];
    // Exclude a few dying pixels and the whole cloud fading out together.
    if(b.n<14||b.n>24||a.warm<64||b.area<a.area*.75)continue;
    drops.push({frame:b.n,before:a.warm,after:b.warm,drop:(a.warm-b.warm)/a.warm});
  }
  if(!drops.length)return {warn:false,frame:18,reason:'insufficient'};
  const event=greatest(drops,d=>d.drop);
  return {...event,warn:event.drop>.5,reason:event.drop>.5?'lost':'gradual'};
}

function footprint(seed){
  // The pre-cooling flame is shared by all variants. Exclude moving sparks.
  let peak={count:0};
  for(let n=0;n<=20;n++){
    const pixels=firePass(n,seed,'fire').color;
    let count=0;
    for(const c of pixels)if(c>>>24>=128)count++;
    if(count>peak.count)peak={n,count,pixels};
  }
  const lower=[];
  for(let i=mid;i<size;i++)if(peak.pixels[i]>>>24>=128)lower.push(i);
  return {n:peak.n,lower};
}

function smokeStats(smoke){
  let area=0,warm=0;
  for(const c of smoke){
    if(c>>>24<128)continue;
    area++;
    if((c&255)>1.35*(c>>>8&255))warm++;
  }
  return {area,warm};
}

function lightSum(frame){
  let sum=0;
  for(const c of frame.light)sum+=(c&255)+(c>>>8&255)+(c>>>16&255);
  return sum;
}

// One pass per layer, shared by both columns. Only small observations go
// back to the page. No canvas readback or modifications to the samples.
export function checkAirBurst(read,seed,background){
  if(!Object.hasOwn(backgrounds,background))throw RangeError('Invalid check background');
  const bg=backgrounds[background],peak=footprint(seed);
  const columns=[0,1].map(()=>({visited:new Set(),heat:[],changes:[]}));
  for(let n=Math.min(8,peak.n);n<=28;n++){
    const clouds=read(n,'smoke').frames;
    const frames=n>=8&&n<=25?read(n,'all').frames:null;
    for(const [i,s] of columns.entries()){
      const smoke=clouds[i].color;
      if(n>=peak.n)for(const k of peak.lower)if(smoke[k]>>>24>=128)s.visited.add(k);
      if(n>=13&&n<=24)s.heat.push({n,...smokeStats(smoke)});
      if(!frames)continue;
      const visible=rgb(frames[i],bg),light=lightSum(frames[i]);
      const dark=background==='dark'?visible:rgb(frames[i],backgrounds.dark);
      if(s.prev){
        const stats=changeStats(s.prev.visible,visible,s.prev.smoke,smoke);
        s.changes.push({n,lightGain:light-s.prev.light,visible:stats,
          dark:visible===dark?stats:changeStats(s.prev.dark,dark,s.prev.smoke,smoke)});
      }
      s.prev={visible,dark,light,smoke};
    }
  }
  return columns.map(s=>{
    const total=peak.lower.length,hits=s.visited.size;
    const space={warn:total>0&&hits*2<total,frame:16,peak:peak.n,hits,total};
    return {space,transition:transitionCheck(s.changes),heat:heatCheck(s.heat)};
  });
}
