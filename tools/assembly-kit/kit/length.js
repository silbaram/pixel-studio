// How long an assembly is and what of it would be lost, worked out from its settings alone. The page says it while a setting is moved,
// the drawing takes its number of frames from here, and the sheet holds to it, so that all three always say the same.
import {MODULES} from './modules.js';
import {STAGES} from './stages.js';

const {ceil,floor,max,min}=Math;
// One sheet of the trial. The studio stops at two times 16 777 216 cells for a combat move, which is short for the longest assembly
// that the settings allow (332 frames). That one is known beforehand, so the trial gives its own sheet the room for it and no more; the edge stays that of the studio.
export const SHEET={pixels:3*16777216,edge:8192,padding:2};
/** The most frames that one sheet of a stage can hold, whichever number of columns is taken. */
export function mostFrames(stage){
  const {W,H}=STAGES[stage],w=W/2+SHEET.padding*2,h=H/2+SHEET.padding*2;let most=0;
  for(let columns=1;columns*w<=SHEET.edge;columns++)most=max(most,columns*min(floor(SHEET.edge/h),floor(SHEET.pixels/(columns*w*h))));
  return most;
}
/** The first and the last frame on which one module may show something; `from` lies below 0 if it begins before the picture does. */
export function spanOf(slot,stage){
  const m=MODULES.get(slot.module),{events}=STAGES[stage],{life=1,delay=0}=slot.knobs??{},way=slot.on==='path';
  return {from:(way?events.launch:events[slot.on]).frame+delay+m.since,to:(way?events.hit:events[slot.on]).frame+delay+ceil(m.until.own+m.until.life*max(0,life-1)),
    // as it is in the drawing it comes from: that one says itself when it is over
    usual:m.from===stage&&slot.on===m.on&&!delay&&life<=1};
}
/** {frames, usual, last, early, most}: the length with every module to its end, that of the stage, who makes it longer, and who begins too early. */
export function lengthOf(d,{only=null}={}){
  const usual=STAGES[d.stage].frames,early=[];let frames=usual,last=null;
  for(const s of d.slots.filter(s=>only?s.id===only:!s.off)){
    const {from,to,usual:plain}=spanOf(s,d.stage),{name}=MODULES.get(s.module);
    if(!plain&&to+2>frames){frames=to+2;last={id:s.id,name,to};}
    if(from<0)early.push({id:s.id,name,from,delay:(s.knobs?.delay??0)-from});
  }
  return {frames,usual,last,early,most:mostFrames(d.stage)};
}
const F=n=>'F'+(n<0?'−'+-n:n),stretch=(a,b)=>a===b?F(a):F(a)+'~'+F(b);
export const earlyText=({early})=>early.map(({name,from,delay})=>'「'+name+'」의 앞 '+-from+'장('+stretch(from,-1)+')은 F0 이전이라 재생과 시트에 나오지 않습니다. 늦추기를 '+(delay>0?'+':'')+delay+'장으로 두면 모두 나옵니다.').join(' ');
export const overText=({frames,most})=>frames>most?'시트 한 장에는 '+most+'장까지 들어갑니다. 지금은 '+frames+'장이 필요해 '+stretch(most,frames-1)+'의 '+(frames-most)+'장이 넘칩니다. 머무는 길이나 늦추기를 줄이세요.':'';
export const longText=({frames,usual,last})=>'전체 길이는 '+frames+'장, '+(frames/30).toFixed(1)+'초입니다.'+(last?' 「'+last.name+'」의 여운이 F'+last.to+'까지 이어져 기본보다 '+(frames-usual)+'장 깁니다.':'');
