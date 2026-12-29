// The usual assembly of each of the three effects, and examples of other ones. All of them are plain documents: the page builds the same
// with a few clicks. Nothing here is code that draws.
import {ASSEMBLY_SCHEMA} from './document.js';

const usual=(stage,name,modules)=>({schema:ASSEMBLY_SCHEMA,name,stage,seed:1,slots:modules.map(m=>{const [module,on]=m.split('@');return {id:module.replace('.','-'),module,on:on??(/^(body|wake|trail)\./.test(module)?'path':/^(cast|kick)\./.test(module)?'launch':'hit')};})});
export const RECIPES={
  fireball:usual('fireball','파이어볼 던지기',['cast.fireball','kick.fireball','trail.fireball','column.fireball','wake.fireball','body.fireball','scorch.fireball','strike.fireball','blast.fireball','cling.fireball','fires.fireball','sparks.fireball','stones.fireball','embers.fireball']),
  rocket:usual('rocket','발사와 폭발',['scorch.rocket','cracks.rocket','kick.rocket','trail.rocket','dust.rocket','column.rocket','cast.rocket','body.rocket','blast.rocket','strike.rocket','sparks.rocket','stones.rocket','hull.rocket','fires.rocket','embers.rocket']),
  ground:usual('ground','지면 내리찍기',['fall.ground','leap.ground@hit','scorch.ground','cracks.ground','plates.ground','wind.ground','dust.ground','column.ground','stones.ground','strike.ground','contact.ground@contact','sparks.ground'])
};
/** The drawings these are held against: the confirmed versions, in the file that was looked at and registered. */
export const CONFIRMED={
  fireball:{effect:'fireball-throw',edition:'tempered-fire',label:'식으며 퍼지는 불덩이',file:'../remake-66/fireball-throw-tone.js',source:'moves/fireball-throw',pose:44,span:[36,60],
    keys:[[0,'처음'],[14,'모이는 불'],[28,'던지기 직전'],[29,'던지는 장'],[36,'비행'],[42,'부딪히기 직전'],[43,'타격'],[44,'정점'],[47,'퍼지는 불'],[53,'식기 시작'],[70,'바닥 불'],[100,'뒤따르는 연기'],[187,'자국 걷힘'],[204,'끝']]},
  rocket:{effect:'rocket-launcher',edition:'piercing-blast',label:'표적을 뚫고 식는 폭발',file:'../remake-69/rocket-launcher-a2.js',source:'moves/rocket-launcher',pose:37,span:[30,52],
    keys:[[0,'처음'],[18,'발사'],[27,'비행'],[34,'타격 직전'],[35,'타격'],[36,'정점'],[37,'뚫림'],[41,'식는 중간'],[44,'무거운 조각'],[50,'불이 꺼짐'],[62,'늦은 연기'],[98,'기우는 연기'],[133,'남은 불'],[179,'자국 걷힘'],[196,'끝']]},
  ground:{effect:'ground-pound',edition:'pressed-floor',label:'눌렸다 들리는 지면',file:'../remake-68/ground-pound-a2.js',source:'moves/ground-pound',pose:26,span:[15,40],
    keys:[[0,'처음'],[1,'도약'],[10,'정점'],[18,'착지 직전'],[19,'착지'],[21,'들리는 돌판'],[23,'표적 타격'],[26,'튀는 돌'],[32,'되돌아오는 바람'],[45,'솟는 연기'],[70,'가라앉음'],[95,'자국 걷힘'],[114,'끝']]}
};
/** Ready changes: one press each, so that a first look needs no search. `slot` names the place, `module` what comes in. */
export const EXAMPLES={
  fireball:[
    {id:'rocket-blast',name:'로켓의 폭발로 바꾸기',text:'퍼지는 불길 덩어리 → 찢겨 식는 폭발',steps:[{slot:'blast-fireball',module:'blast.rocket'}]},
    {id:'rocket-flight',name:'로켓을 날려 보내기',text:'불덩이와 꼬리 → 로켓과 말리는 연기',steps:[{slot:'body-fireball',module:'body.rocket'},{slot:'trail-fireball',module:'trail.rocket'},{slot:'wake-fireball',off:true}]},
    {id:'floor',name:'바닥이 갈라지는 파이어볼',text:'지면 내리찍기의 돌판과 균열을 더하기',steps:[{add:'cracks.ground'},{add:'plates.ground'}]}
  ],
  rocket:[
    {id:'fireball-blast',name:'파이어볼의 불길로 바꾸기',text:'찢겨 식는 폭발 → 퍼지는 불길 덩어리',steps:[{slot:'blast-rocket',module:'blast.fireball'}]},
    {id:'fireball-flight',name:'불덩이를 쏘아 보내기',text:'로켓과 말리는 연기 → 불덩이와 꼬리 불길',steps:[{slot:'body-rocket',module:'body.fireball'},{slot:'trail-rocket',module:'wake.fireball'},{slot:'hull-rocket',off:true}]},
    {id:'soft-smoke',name:'부드러운 연기로 바꾸기',text:'같은 움직임에 알갱이 연기 재료를 입히기',steps:['kick-rocket','trail-rocket','dust-rocket','column-rocket'].map(slot=>({slot,material:'smoke.grain'}))}
  ],
  ground:[
    {id:'rocket-column',name:'검은 연기 기둥으로 바꾸기',text:'보랏빛 기둥 → 로켓의 기울며 솟는 연기',steps:[{slot:'column-ground',module:'column.rocket'}]},
    {id:'fire-pound',name:'불을 뿜는 내리찍기',text:'착지한 자리에 파이어볼의 불길을 더하기',steps:[{add:'blast.fireball'},{add:'fires.fireball'}]},
    {id:'blue-pound',name:'푸른 기운의 내리찍기',text:'움직임은 그대로 두고 불색만 바꾸기',steps:['strike-ground','cracks-ground','plates-ground','sparks-ground','contact-ground','scorch-ground','stones-ground','fall-ground','dust-ground','column-ground','leap-ground'].map(slot=>({slot,tint:'blue'}))}
  ]
};
