import {createParticleLabProject,validateParticleLabDocument} from '../effects/particle-lab.js';
import {RECIPE_SCHEMA_V2,SCENARIO_SCHEMA,validateSkillRecipe} from './skill-recipe.js';

export const PARTICLE_STAGES=Object.freeze([
 {id:'launch',label:'쏠 때',trigger:'shot',attachment:'snapshot'},
 {id:'travel',label:'날아갈 때',trigger:'shot',attachment:'follow'},
 {id:'impact',label:'맞았을 때',trigger:'contact',attachment:'snapshot'},
 {id:'residual',label:'사라질 때',trigger:'end',attachment:'snapshot',reason:'hit'},
]);
/** One authored particle composition, no unrequested body/trail effects. */
export function exportParticleRecipe(input,stage='impact'){
 const document=structuredClone(validateParticleLabDocument(input));
 const route=PARTICLE_STAGES.find(s=>s.id===stage);if(!route)throw new Error('알 수 없는 게임 적용 시점입니다.');
 const project=createParticleLabProject(document),events=[];let sequence=0;
 const add=(at,type,data={})=>events.push({at,event:{eventId:`particles-${++sequence}`,entityId:1,generation:1,sequence,origin:'preview',type,...data}});
 add(0,'shot',{x:256,y:320,seed:document.seed});
 for(let i=1;i<=24;i++)add(i/20,'move',{x:256+160*i/24,y:320});
 add(1.2,'contact',{confirmed:true,x:416,y:320});add(1.2,'end',{reason:'hit',x:416,y:320});
 const scenario={schema:SCENARIO_SCHEMA,id:'particle-preview',name:'Particle composition · presentation only',duration:Math.max(2,1.2+project.duration+.2),events};
 const binding={id:'particles',assetId:'particles',phase:route.id,trigger:route.trigger,attachment:route.attachment,duration:project.duration,delay:0,offsetX:0,offsetY:0,...(route.reason?{reason:route.reason}:{})};
 const recipe={schema:RECIPE_SCHEMA_V2,id:document.id,name:document.name,bodyLifetime:Math.max(5,project.duration),assets:[{id:'particles',project}],bindings:[binding],scenarios:[scenario]};
 validateSkillRecipe(recipe);
 const handoff={schema:'vfx-studio/particle-handoff@1',name:document.name,stage:route,document,preview:{width:768,height:640},recipeSchema:RECIPE_SCHEMA_V2,sourceContract:'Portable trusted JavaScript source plus parameters. The source is authoritative. Particle document is data only; regenerate source after editing emitter options.',provenance:project.provenance??null,units:{position:'local art pixels',speed:'pixels/second',gravity:'pixels/second squared; positive down',angles:'degrees',time:'seconds'},semantics:['The composition contains independently spawned particles, not a replay of the full upstream effect.','Source-derived presets summarize observed upstream particle spawn data; original choreography, collisions and callbacks are not reproduced.','Burst count is total particles at delay. Stream count is the total evenly spread through a finite duration, not particles/second.','Each particle drains until its own life ends. No live stop/resume API, collision, floor bounce or secondary spawning is implemented.','Travel follows the whole local-space composition; emitted particles do not detach into world space.','Residual is bound to end(reason=hit) only. Other end reasons require authored binding changes.','Each runtime event requires a unique eventId, entityId, generation, sequence and origin. Only confirmed contact starts impact.','Do not send the bundled origin=preview events into a live game. Gameplay owns collision, damage and owner lifetime.'],validation:{standalone:'See bundled PARTICLE-VERIFICATION.md for executed checks.',gameEngine:'NOT VALIDATED inside Ferrum or another game engine.'}};
 return {recipe,scenario,handoff};
}
