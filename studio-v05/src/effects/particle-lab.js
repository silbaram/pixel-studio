import {SCHEMA,validateProject,LIMITS} from '../core/runtime.js';
import {nativeSource,harvestedPresets,particleHarvestReport as rawHarvestReport} from './particle-lab-data.js';
const signatures=new Map();
for(const p of harvestedPresets){const options={...p.defaults};delete options.color;const signature=JSON.stringify([p.kind,options,['spark','ember','fire','brand'].includes(p.kind)?null:p.origin.palette,['spark','ember'].includes(p.kind)?p.origin.sparks:null,p.kind==='chunk'?p.origin.ramp:null]);const ids=signatures.get(signature)??[];ids.push(p.id);signatures.set(signature,ids);}
export const particleHarvestReport={...rawHarvestReport,distinctSourceConfigurations:signatures.size,equivalenceGroups:[...signatures.values()].filter(g=>g.length>1),sourceCategories:[...new Set(harvestedPresets.map(p=>p.category))].sort()};
export const PARTICLE_LAB_SCHEMA='vfx-studio/particle-lab@1';
export const PARTICLE_LAB_LIMITS=Object.freeze({emitters:12,particles:1024});
const numeric=(key,label,min,max,step,def)=>({key,label,type:'number',min,max,step,default:def});
export const particleOptionSpecs=[
 numeric('count','입자 수',0,256,1,32),{key:'mode',label:'방출 방식',type:'select',values:['burst','stream'],default:'burst'},
 numeric('duration','연속 방출 시간 (초)',.05,3,.05,1),numeric('delay','시작 지연 (초)',0,2,.05,0),
 numeric('life','수명 (초)',.05,3,.05,1.2),numeric('lifeVariation','수명 변화',0,.8,.05,.2),
 numeric('speed','속도 (px/s)',0,300,1,70),numeric('speedVariation','속도 변화',0,1,.05,.35),
 numeric('direction','방향 (도)',-360,360,1,-90),numeric('spread','퍼짐 (도)',0,360,1,360),
 numeric('size','크기 배율',.25,12,.25,2),numeric('endSize','끝 크기 배율',0,4,.1,1),
 numeric('gravity','중력 (px/s²)',-300,300,5,25),numeric('drag','저항 (1/s)',0,8,.1,.5),
 {key:'color',label:'색상',type:'color',default:'#ffb34f'},
 {key:'colorMode',label:'색상 방식',type:'select',values:['native','tint'],default:'tint'},
 numeric('opacity','불투명도',0,1,.05,1),numeric('glow','발광 배율',0,3,.05,1),
 numeric('fadeIn','나타남 (수명 비율)',0,1,.05,0),numeric('fadeOut','사라짐 (수명 비율)',0,1,.05,.2),
 numeric('x','이미터 X',-256,256,1,0),numeric('y','이미터 Y',-256,256,1,0),
 numeric('areaX','방출 영역 너비',0,256,1,0),numeric('areaY','방출 영역 높이',0,256,1,0),
 numeric('seed','이미터 시드',0,4294967295,1,1),
];
const base=Object.fromEntries(particleOptionSpecs.map(s=>[s.key,s.default]));
const kinds=['spark','mote','streak','flake','vapour','dust','star','ember','smoke','fire','brand','grit','shard','chunk','drip'];
const commonLimitations=['Native draw geometry is retained; independent closed-form motion replaces native physics, bounce, collision and secondary spawns.','Size uniformly scales native geometry around each particle; native renderer base size is fixed to 2.','Native color mode ignores the tint control; tint mode recolors all draw calls while preserving shading.'];
export const particleCatalog=[...kinds.map(kind=>({id:'native-'+kind,label:kind.toUpperCase(),category:'materials',kind,origin:{type:'material',repository:'https://github.com/patch-gg/pixelfx',commit:particleHarvestReport.commit,path:'src/core/sim.js',license:'MIT'},description:'pixelfx '+(kinds.indexOf(kind)<12?'Particles':'Bits')+' 네이티브 렌더러를 독립 이미터로 사용합니다.',defaults:{...base,...(['smoke','fire','vapour','dust'].includes(kind)?{size:4,speed:25,spread:60,gravity:-10,mode:'stream'}:{})},limitations:[...commonLimitations,...(['spark','streak','brand','drip'].includes(kind)?['Original renderer ignores its size field; Particle Lab applies geometry scaling.']:[]),...(['spark','ember','fire','brand'].includes(kind)?['Original uses a fixed ramp rather than its particle color; tint mode explicitly adapts output colors.']:[])]})),...harvestedPresets.map(p=>({...p,defaults:{...base,...p.defaults},limitations:[...commonLimitations,...p.limitations]}))];
const byId=new Map(particleCatalog.map(p=>[p.id,p]));
const safe=id=>typeof id==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,47}$/.test(id)&&!['constructor','prototype','__proto__'].includes(id);
function object(o,label,keys){if(!o||typeof o!=='object'||Array.isArray(o)||![Object.prototype,null].includes(Object.getPrototypeOf(o)))throw Error(label+' must be a plain object');for(const [k,d] of Object.entries(Object.getOwnPropertyDescriptors(o))){if(!('value' in d))throw Error(label+' must not contain accessors');if(keys&&!keys.includes(k))throw Error('Unknown '+label+' field: '+k);}}
function number(v,key,min,max,integer=false){if(!Number.isFinite(v)||v<min||v>max||(integer&&!Number.isInteger(v)))throw Error(key+' is out of bounds');return v;}
export function createParticleLabEmitter(presetId='native-spark',id='emitter-1'){const preset=byId.get(presetId);if(!preset)throw Error('Unknown particle preset: '+presetId);if(!safe(id))throw Error('Invalid emitter id');return {id,preset:presetId,enabled:true,options:{...preset.defaults}};}
export function createParticleLabDocument(){return {schema:PARTICLE_LAB_SCHEMA,id:'particle-lab',name:'Particle Lab',seed:42,width:192,height:192,fps:30,emitters:[createParticleLabEmitter()]};}
export function validateParticleLabEmitter(emitter){
 object(emitter,'emitter',['id','name','preset','enabled','options']);
 if(!safe(emitter.id))throw Error('Invalid emitter id');
 if(emitter.name!==undefined&&(typeof emitter.name!=='string'||!emitter.name.trim()||emitter.name.length>120))throw Error('방출기 이름은 1~120자로 입력해 주세요.');
 const preset=byId.get(emitter.preset);
 if(!preset)throw Error('Unknown particle preset');
 if(typeof emitter.enabled!=='boolean')throw Error('enabled must be boolean');
 object(emitter.options,'options',particleOptionSpecs.map(spec=>spec.key));
 const options={...preset.defaults,...emitter.options};
 for(const spec of particleOptionSpecs){const v=options[spec.key];if(spec.type==='number')number(v,spec.key,spec.min,spec.max,['count','seed'].includes(spec.key));else if(spec.type==='select'&&!spec.values.includes(v))throw Error('Invalid '+spec.key);else if(spec.type==='color'&&(typeof v!=='string'||!/^#[0-9a-fA-F]{6}$/.test(v)))throw Error('Invalid color');}
 return {...emitter,options};
}
export function validateParticleLabDocument(doc){
 object(doc,'document',['schema','id','name','seed','width','height','fps','emitters']);
 if(doc.schema!==PARTICLE_LAB_SCHEMA)throw Error('Unsupported particle document schema');
 if(!safe(doc.id))throw Error('Invalid document id');if(typeof doc.name!=='string'||doc.name.length>120)throw Error('Invalid document name');
 number(doc.seed,'seed',0,4294967295,true);number(doc.width,'width',8,512,true);number(doc.height,'height',8,512,true);number(doc.fps,'fps',1,60,true);
 if(!Array.isArray(doc.emitters)||doc.emitters.length<1||doc.emitters.length>12)throw Error('Use 1–12 emitters');
 const ids=new Set();let count=0,end=.05;
 const emitters=doc.emitters.map(input=>{
 const emitter=validateParticleLabEmitter(input),{id,options}=emitter;
 if(ids.has(id))throw Error('Emitter IDs must be unique safe identifiers');ids.add(id);
 count+=options.count;end=Math.max(end,options.delay+(options.mode==='stream'?options.duration:0)+options.life*(1+options.lifeVariation));
 return emitter;});
 if(count>1024)throw Error('Total particle budget is 1024');const frames=Math.ceil(end*doc.fps-1e-9);if(frames>LIMITS.frames)throw Error('Export exceeds 256 frames; lower FPS, delay or lifetime');const columns=Math.min(8,Math.ceil(Math.sqrt(frames))),rows=Math.ceil(frames/columns);if(columns*(doc.width+4)>8192||rows*(doc.height+4)>8192)throw Error('Atlas exceeds 8192 pixel edge budget');if(columns*rows*(doc.width+4)*(doc.height+4)>LIMITS.atlasPixels)throw Error('Atlas exceeds 16 megapixels; reduce dimensions, FPS or lifetime');
 return {...doc,emitters};
}
export const serializeParticleLabDocument=doc=>JSON.stringify(validateParticleLabDocument(doc),null,2);
export function parseParticleLabDocument(text){if(typeof text!=='string'||text.length>500000)throw Error('Particle document is too large');return validateParticleLabDocument(JSON.parse(text));}

// Embedded into portable project source. Only uses bundled native classes and fx.
function drawEmitter(p,t,ctx,e){
 const o=e.options;if(!e.enabled||o.opacity<=0)return;
 const rng=(i,c)=>fx.rand((ctx.seed+o.seed)>>>0,i,c),ps=new Particles({seed:o.seed,sparks:e.sparks}),bs=new Bits();
 const isBit=e.kind>=12,kind=isBit?e.kind-12:e.kind;
 for(let i=0;i<o.count;i++){
  const birth=o.delay+(o.mode==='stream'?o.duration*i/Math.max(1,o.count):0),age=t-birth;
  const life=o.life*(1+(rng(i,1)*2-1)*o.lifeVariation);if(age<0||age>=life)continue;
  const q=age/life,angle=(o.direction+(rng(i,2)-.5)*o.spread)*Math.PI/180,speed=o.speed*(1+(rng(i,3)*2-1)*o.speedVariation);
  const vx=Math.cos(angle)*speed,vy=Math.sin(angle)*speed,d=o.drag,decay=Math.exp(-d*age),travel=d>1e-8?(1-decay)/d:age;
  const x=o.x+(rng(i,4)-.5)*o.areaX+vx*travel;
  const y=o.y+(rng(i,5)-.5)*o.areaY+vy*travel+o.gravity*(d>1e-8?(age-travel)/d:age*age/2);
  const alpha=o.opacity*(o.fadeIn?Math.min(1,q/o.fadeIn):1)*(o.fadeOut?Math.min(1,(1-q)/o.fadeOut):1);
  const s=o.size*(1+(o.endSize-1)*q)/2;if(s<=0||alpha<=0)continue;
  const tint=fx.hex(o.color),recolor=c=>o.colorMode==='native'?c:fx.scale(tint,.3+.7*Math.max(fx.red(c),fx.green(c),fx.blue(c))/255);
  const X=v=>x+(v-x)*s,Y=v=>y+(v-y)*s;
  const dot=(a,b,c,k=1)=>{if(s>1.1)p.disc(X(a),Y(b),s*.52,recolor(c),alpha*k);else p.dot(X(a),Y(b),recolor(c),alpha*k);};
  const paint={px:dot,dot,line:(a,b,c,d,col,k=1)=>p.line(X(a),Y(b),X(c),Y(d),recolor(col),alpha*k),circle:(a,b,r,c,k=1)=>p.circle(X(a),Y(b),r*s,recolor(c),alpha*k),disc:(a,b,r,c,k=1)=>p.disc(X(a),Y(b),r*s,recolor(c),alpha*k),glow:(a,b,r,c,k=1)=>p.glow(X(a),Y(b),r*s,recolor(c),alpha*k*o.glow)};
  const col=e.palette?.length?fx.hex(e.palette[i%e.palette.length]):fx.hex(e.nativeColor);
  if(isBit){bs.list=[{kind,x,y,vx:vx*decay,vy:vy*decay+o.gravity*travel,a:angle+age*2,s:2,c:col,ramp:e.ramp,life:life-age,max:life}];bs.draw(paint);}
  else {ps.t=t;ps.list=[{k:kind,x,y,vx:vx*decay,vy:vy*decay+o.gravity*travel,life:life-age,max:life,col:(kind===8||kind===9)?0:col,size:2,seed:rng(i,6)*100,delay:0,flag:0}];ps.draw(paint);}
  // A common optional halo makes glow meaningful even for native kinds without a glow call.
  if(o.glow>0&&[3,4,5,8,11,12,13,14].includes(e.kind))p.glow(x,y,Math.max(1,o.size*2),o.colorMode==='tint'?tint:col,.14*alpha*o.glow);
 }
}
export function createParticleLabProject(input){
 const doc=validateParticleLabDocument(input),end=Math.max(...doc.emitters.map(e=>e.options.delay+(e.options.mode==='stream'?e.options.duration:0)+e.options.life*(1+e.options.lifeVariation))),duration=Math.ceil(end*doc.fps-1e-9)/doc.fps;
 const emitters=doc.emitters.map(e=>{const p=byId.get(e.preset);return {...e,kind:kinds.indexOf(p.kind),nativeColor:p.defaults.color,palette:p.origin.palette,sparks:p.origin.sparks,ramp:p.origin.ramp};});
 const layerName=emitters.some(emitter=>emitter.name!==undefined)?'e.name??e.id':'e.id';
 const source=nativeSource+'\nconst drawEmitter='+drawEmitter.toString()+';\nconst emitters='+JSON.stringify(emitters)+';\nreturn {layers:emitters.map(e=>({id:e.id,name:'+layerName+',sourceDuration:'+duration+',sourceLoop:false,draw(p,t,ctx){drawEmitter(p,t,ctx,e);}}))};';
 const project={schema:SCHEMA,id:doc.id,name:doc.name,width:doc.width,height:doc.height,fps:doc.fps,seed:doc.seed,duration,loop:false,params:{intensity:1,scale:1,angle:0},layers:{},source,particleLab:doc,provenance:{repository:'https://github.com/patch-gg/pixelfx',commit:particleHarvestReport.commit,license:'MIT',path:'src/core/sim.js',adaptation:commonLimitations,emitters:doc.emitters.map(e=>({id:e.id,preset:e.preset,origin:byId.get(e.preset).origin}))}};
 return validateProject(project);
}
