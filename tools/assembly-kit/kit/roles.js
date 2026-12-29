// How modules are grouped and named for people: the moment they belong to, and the part they play in it.
import {MODULES} from './modules.js';
import {STAGES} from './stages.js';

export const PHASES={ready:'준비와 발사',flight:'비행',blow:'타격',flying:'튀는 것',floor:'바닥',smoke:'연기와 바람',after:'남는 불'};
export const ROLES={
  cast:['ready','모으기와 발사'],kick:['ready','발밑과 포신 연기'],fall:['ready','낙하 예고'],
  body:['flight','날아가는 몸'],wake:['flight','꼬리 불길'],trail:['flight','꼬리 연기'],
  strike:['blow','접점'],blast:['blow','터지는 불'],contact:['blow','표적 타격'],cling:['blow','옮겨붙은 불'],
  sparks:['flying','불티'],stones:['flying','돌과 흙'],hull:['flying','동체 조각'],
  scorch:['floor','자국'],cracks:['floor','균열'],plates:['floor','돌판'],
  dust:['smoke','바닥 연기'],column:['smoke','솟는 연기'],wind:['smoke','바람'],
  fires:['after','바닥 불'],embers:['after','불씨']
};
export const ORIGINS={fireball:'파이어볼',rocket:'로켓',ground:'내리찍기'};
export const phaseOf=m=>ROLES[m.role][0];
/**
 * What is written once and serves several modules: a function that is given other numbers, cards or tones by each of them. A module that
 * is in none of these lists, or in the same role as another one, still has sums of its own.
 */
export const SHARED={
  sparks:{name:'불티 던지기',users:['sparks.fireball','sparks.rocket','sparks.ground','cast.rocket']},
  embers:{name:'불씨 띄우기',users:['embers.fireball','embers.rocket']},
  crumbs:{name:'흙 알갱이 뿌리기',users:['stones.rocket','stones.ground']},
  stone:{name:'돌 한 조각 그리기',users:['stones.fireball','stones.rocket','stones.ground']},
  hollow:{name:'자국 파고 식히기',users:['scorch.fireball','scorch.rocket','scorch.ground']},
  seam:{name:'균열 열고 식히기',users:['cracks.rocket','cracks.ground']},
  mass:{name:'불 덩어리 칠하기',users:['blast.fireball','blast.rocket']},
  smallFire:{name:'작은 불 한 가닥',users:['cling.fireball','fires.fireball','fires.rocket']},
  gash:{name:'찢어지는 빛 한 줄',users:['strike.ground','contact.ground']},
  smoke:{name:'연기 모아 칠하기',users:['kick.fireball','kick.rocket','leap.ground','trail.fireball','trail.rocket','dust.rocket','dust.ground','column.fireball','column.rocket','column.ground','hull.rocket']}
};
/** The shared functions of a module with the other modules that use them; `far` says that one of those belongs to another effect. */
export const sharedBy=m=>Object.values(SHARED).filter(s=>s.users.includes(m.id)).map(s=>{const others=s.users.filter(id=>id!==m.id).map(id=>MODULES.get(id));return {name:s.name,others,far:others.some(o=>o.from!==m.from)};});

/** Where and when a module shows something on its own stage, for a short loop that shows it alone. */
export function lookAt(m){
  const {W,floor,frames,events}=STAGES[m.from],hit=events.hit,event=events[m.on]??hit,early=m.role==='cast'||m.needs==='jump';
  const from=early?0:m.on==='path'?events.launch.frame:event.frame,to=Math.min(frames-1,from+99,event.frame+m.until.own+2);
  if(m.on==='path')return {from,to,x:0,y:floor-150,w:W,h:190};
  const w=Math.min(W,440),x=Math.max(0,Math.min(W-w,event.x-w/2));
  return {from,to,x,y:floor-300,w,h:340};
}
