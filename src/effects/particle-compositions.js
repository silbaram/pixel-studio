import {particleCatalog,createParticleLabEmitter,validateParticleLabDocument} from './particle-lab.js';
const recipes=[
 ['fire-impact','화염 명중','불꽃·불티·연기를 서로 다른 수명으로 겹칩니다.',[
 ['fire','fire',{count:24,size:5,life:.55,speed:28,spread:360,gravity:-15,colorMode:'native',endSize:.1,glow:1.1}],
 ['fire','spark',{count:42,size:1.4,life:.8,speed:115,gravity:130,drag:1.1,color:'#ffad3d',glow:.7}],
 ['fire','smoke',{count:12,size:6,delay:.12,life:1.6,speed:22,spread:100,direction:-90,gravity:-12,color:'#655b75',opacity:.65,glow:0,endSize:2.1}]]],
 ['landing-shockwave','45° 착지 충격파','발밑의 먼지는 타원으로 퍼지고 불티는 위로 솟습니다.',[
 ['nature','mote',{motionPlane:'ground',count:160,life:.65,lifeVariation:.08,speed:126,speedVariation:.045,drag:1.4,size:2,color:'#ffce82',glow:.35,fadeOut:.65},'충격파 테두리'],
 ['fire','spark',{motionPlane:'upright',count:26,life:.88,lifeVariation:.12,speed:185,speedVariation:.32,direction:-90,spread:57,gravity:214,drag:.65,areaX:13,size:3,color:'#ffad5c',glow:.9,fadeOut:.5},'상승 불티'],
 ['nature','dust',{motionPlane:'ground',count:80,life:.85,lifeVariation:.15,speed:94,speedVariation:.16,drag:1.6,size:4,endSize:1.6,opacity:.76,color:'#bf906a',glow:0,fadeOut:.75},'바닥 먼지']
 ],45],
 ['ice-shatter','얼음 파쇄','파편과 냉기, 눈가루를 독립적으로 조절합니다.',[
 ['ice','shard',{count:35,size:2.2,life:1.25,speed:90,gravity:35,drag:.6,color:'#73dcff',glow:.45}],
 ['ice','vapour',{count:20,size:6,life:1.2,speed:24,gravity:-8,color:'#51adce',opacity:.55,endSize:1.8,glow:.1}],
 ['ice','flake',{count:32,size:1.7,life:1.7,speed:60,gravity:15,drag:1.1,color:'#b7f4ff',glow:.4}]]],
 ['electric-pop','전격 스파크','날카로운 선과 작은 광점을 짧게 터뜨립니다.',[
 ['lightning','streak',{count:38,size:1.6,life:.45,speed:125,gravity:0,drag:1,color:'#69b7ff',glow:1.5}],
 ['lightning','mote',{count:28,size:1.5,life:.8,speed:70,gravity:0,drag:1.8,color:'#c7e9ff',glow:1.2}],
 ['lightning','star',{count:12,size:2.1,life:.45,speed:30,gravity:0,color:'#effaff',glow:1.8}]]],
 ['poison-mist','독 안개','보랏빛 안개와 녹색 입자가 천천히 퍼집니다.',[
 ['nature','vapour',{count:45,mode:'stream',duration:1.4,size:8,life:1.2,speed:18,spread:90,gravity:-10,color:'#76ba5b',opacity:.55,endSize:1.9,glow:.12}],
 ['nature','dust',{count:30,mode:'stream',duration:1.5,size:3,life:1.5,speed:24,spread:170,gravity:-12,color:'#9f6ccf',opacity:.7,endSize:.4,glow:.2}],
 ['nature','mote',{count:22,mode:'stream',duration:1.5,size:1,life:1.2,speed:30,spread:160,gravity:-12,color:'#ceef72',glow:.7}]]],
 ['holy-rise','빛의 회복','별빛과 광점을 위로 올려 회복 느낌을 만듭니다.',[
 ['holy','star',{count:30,mode:'stream',duration:1.6,size:2.4,life:1.1,speed:42,spread:35,areaX:75,gravity:-5,color:'#fff2a6',glow:1.1}],
 ['holy','mote',{count:50,mode:'stream',duration:1.4,size:1.4,life:1,speed:65,spread:22,areaX:65,gravity:-4,color:'#e5b9ff',glow:.8}],
 ['holy','vapour',{count:12,size:8,life:1.4,speed:12,spread:70,gravity:-8,color:'#a4e4bb',opacity:.4,endSize:1.4,glow:.3}]]],
 ['earth-debris','대지 파편','돌 조각·흙먼지·모래를 중력으로 흩뿌립니다.',[
 ['nature','chunk',{count:24,size:3.5,life:1.2,speed:85,spread:120,direction:-90,gravity:170,drag:.7,color:'#a18b75',glow:.1}],
 ['nature','grit',{count:60,size:1.4,life:1.3,speed:100,spread:135,direction:-90,gravity:170,color:'#d5a26d',glow:0}],
 ['nature','dust',{count:18,size:7,life:1.6,speed:25,spread:360,gravity:-3,color:'#9a7866',opacity:.5,endSize:1.8,glow:0}]]],
 ['water-splash','물방울 튀김','작은 물방울과 물안개를 조합합니다.',[
 ['water','drip',{count:55,size:2.4,life:1.3,speed:100,spread:145,direction:-90,gravity:160,color:'#77d9f2',glow:.3}],
 ['water','vapour',{count:16,size:6,life:1.1,speed:30,spread:170,direction:-90,gravity:10,color:'#84bfd5',opacity:.4,endSize:1.7,glow:.1}],
 ['water','star',{count:10,size:1.4,life:.5,speed:50,gravity:80,color:'#e4faff',glow:.7}]]],
 ['arcane-burst','마력 폭발','보라색 궤적과 별빛, 먼지를 방사형으로 발산합니다.',[
 ['arcane','mote',{count:60,size:2,life:1.1,speed:100,gravity:0,drag:1.5,color:'#b774ff',glow:1.3}],
 ['arcane','star',{count:20,size:2,life:.9,speed:55,gravity:0,drag:.6,color:'#efd0ff',glow:1}],
 ['arcane','dust',{count:14,size:6,life:1.4,speed:20,gravity:0,color:'#714d9f',opacity:.5,endSize:2,glow:.2}]]],
 ['snowfall','눈보라','넓은 영역에서 눈송이를 시간차로 떨어뜨립니다.',[
 ['ice','flake',{count:85,mode:'stream',duration:2,size:1.8,life:1.6,speed:24,spread:45,direction:75,areaX:170,areaY:20,y:-70,gravity:12,drag:.2,color:'#cfedff',glow:.2}],
 ['ice','vapour',{count:13,mode:'stream',duration:1.7,size:9,life:1.4,speed:14,direction:20,spread:30,areaX:140,y:20,gravity:0,color:'#6c9ab6',opacity:.3,glow:0,endSize:1.7}],
 ['ice','star',{count:14,mode:'stream',duration:2,size:1.1,life:.8,speed:12,spread:360,areaX:100,areaY:100,color:'#f7ffff',glow:.5}]]],
 ['ember-drift','잔불과 재','꺼져가는 잔불과 연기를 느리게 올립니다.',[
 ['fire','ember',{count:42,mode:'stream',duration:1.8,size:1.3,life:1.5,speed:32,spread:65,direction:-90,areaX:50,gravity:-8,drag:.5,color:'#ef864e',glow:.8,endSize:.25}],
 ['fire','smoke',{count:22,mode:'stream',duration:1.8,size:6,life:1.7,speed:20,spread:35,direction:-90,areaX:25,gravity:-8,color:'#6e6e82',opacity:.48,glow:0,endSize:1.8}],
 ['fire','brand',{count:6,size:2.4,life:.9,speed:35,spread:150,direction:-90,gravity:80,color:'#ffc473',glow:.8,endSize:.3}]]],
];
export const particleCompositionExamples=recipes.map(([id,label,description])=>({id,label,description}));
export function createParticleComposition(id='fire-impact'){
 const record=recipes.find(r=>r[0]===id);if(!record)throw Error('Unknown composition example');
 const [key,name,,entries,viewElevation]=record;
 const doc={schema:'vfx-studio/particle-lab@1',id:key,name,seed:42,width:256,height:256,fps:24,emitters:entries.map(([category,kind,options,layerName],i)=>{
 const preset=particleCatalog.find(p=>p.category===category&&p.kind===kind&&p.origin.type==='source-preset')??particleCatalog.find(p=>p.id==='native-'+kind);
 const e=createParticleLabEmitter(preset.id,`layer-${i+1}`);
 if(layerName)e.name=layerName;
 e.options={...e.options,count:24,mode:'burst',delay:0,duration:1,life:1,lifeVariation:.15,speed:50,speedVariation:.3,direction:-90,spread:360,size:2,endSize:1,gravity:0,drag:.5,colorMode:'tint',opacity:1,glow:1,fadeIn:0,fadeOut:.3,x:0,y:0,areaX:0,areaY:0,seed:10+i*73,...options};return e;
 })};
 if(viewElevation!==undefined)doc.viewElevation=viewElevation;
 return validateParticleLabDocument(doc);
}
