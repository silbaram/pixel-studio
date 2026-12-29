// Works that put the common materials to finished effects they were not taken from, and some that need no finished effect at all.
// Each is a file for VFX 제작 and a sheet of its pictures: above the finished effect as it is, below with the materials. One that is about
// grounds is drawn on each of them, above without the setting it is about and below with it.
// Usage: node tools/shared-materials/examples.mjs [--check] [part of an id …]
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
import {deflateSync} from 'node:zlib';
import {compileGuidedDocument,parseGuidedDocument,serializeGuidedDocument} from '../../src/core/guided-authoring.js';
import {pngParts,pngScanlines} from '../../src/core/png.js';
import {prepareRecipePreview} from '../../src/core/skill-recipe.js';
import {createParticleLabDocument,createParticleLabEmitter} from '../../src/effects/particle-lab.js';
import {addEffect,placeChoice,placeSource} from '../../studio/easy/easy-model.js';
import {createLayerDocument} from '../../studio/easy/layer-model.js';
import {setMargin} from '../../src/effects/material-parts/margin.js';
import {defaultPlacement} from '../../src/core/placement.js';

const folder=new URL('../../docs/examples/shared-materials/',import.meta.url);
/** The grounds that a light has to be seen on: night, grass in the shade and pale stone. */
export const GROUNDS=['#101722','#5f7a58','#e8e2d0'];
// The first frame in which the bolt is there, and the one in which the grenade goes off. The materials begin with them. FALLEN is when the drop that falls is down, HOP when the frog takes off, STRUCK when the lightning made of materials is down, GATHERED when the flake has grown and lets the cold out, SEALED when the ice that stands there gives way, GUST when the gust breaks into the wind, SMITTEN when the light of the smite is down, HERE when the figure that blinks in is there, LOOSED when what was charged up breaks loose, CROSSED when the second of two cuts begins, CLEFT when the blade goes through the barrel, CLOVEN when the heavy blade is down, SWEPT when the spear has come to the end of its way, BEAMED when the beam that brings somebody back is down, LANDED when the frog comes down again.
const BOLT=23,BLAST=49,OPEN=30,HATCH=61,SMASH=5,FALLEN=29,HOP=38,STRUCK=3,GATHERED=20,SEALED=16,GUST=40,SMITTEN=16,BURST=24,CRACKED=20,PAID=48,CAST=48,ERUPT=18,HERE=13,LOOSED=44,CROSSED=6,CLEFT=20,CLOVEN=10,SWEPT=4,BEAMED=8,LANDED=46,at=frame=>Math.round(frame/30*1e4)/1e4;
/** A particle layer, as 파티클 레이어 만들기 makes it, with one of the grains that are the round dust, vapour and smoke of the finished effects. What is not said stands as it does there: thrown at once, slowed down, rising a little, without light. */
const grain=(kind,name,...all)=>({...createParticleLabDocument(),id:'grain-'+kind,name,emitters:all.map((options,i)=>{const one=createParticleLabEmitter('native-'+kind,'emitter-'+(i+1));
  return {...one,options:{...one.options,mode:'burst',speedVariation:.8,lifeVariation:.4,drag:4,gravity:-5,glow:0,endSize:1,fadeOut:0,...options}};})});
// what a foot or a stone kicks up: low along the ground, to the left and to the right
const kicked=options=>[-168,-12].map(direction=>({direction,spread:34,...options}));
const SOIL='#8a7a68',MIST='#cfe6f5';
/** base: the finished effect. plain: what is changed of every material in the picture it is compared with. view: the piece of the scene that is shown, from its middle; without one it is measured, see viewOf. frames: of 30 in a second. */
export const examples=[
  {id:'hit-spark-blast',name:'타격 불꽃 + 사방으로 터지는 불',base:'pixelfx-impacts-hit-spark',frames:[0,1,2,3,5,7,10,13,17,22],add:[
    ['kit-fire-torn',{under:true,y:-23},{motion:'burst.round',size:.6,spread:.4}],['kit-spark-streak',{y:-2},{motion:'sparks.fireball',spread:.6,amount:.6}]]},
  {id:'lightning-debris',name:'낙뢰 + 튀는 흙과 돌',base:'pixelfx-lightning-lightning-strike',frames:[10,22,23,25,27,30,34,39,46,60],add:[
    ['kit-earth-crumb',{delay:at(BOLT)},{motion:'crumb.ground',warm:0}],['kit-stone-chip',{delay:at(BOLT)},{motion:'stones.ground',size:1.4,spread:.8,warm:0}]]},
  {id:'landing-debris',name:'무거운 착지 + 솟는 흙과 깔리는 연기',base:'pixelfx-impacts-heavy-landing',frames:[0,1,2,4,6,9,13,18,26,38],add:[
    ['kit-smoke-grain',{under:true},{motion:'dust.ground',spread:.6,size:.7,warm:0}],['kit-earth-crumb',{},{motion:'crumb.ground',warm:0}]]},
  {id:'grenade-fires',name:'소형 폭발 + 날리는 돌과 불방울',base:'pixelfx-explosions-grenade',frames:[30,45,49,51,54,58,63,71,83,99],add:[
    ['kit-flame-clean',{delay:at(BLAST),x:32},{motion:'fires.rocket'}],['kit-stone-facet',{delay:at(BLAST),x:32},{motion:'stones.rocket',spread:.8}]]},
  {id:'campfire-loop',name:'모닥불 + 이어지는 불씨와 연기',base:'pixelfx-campfire',frames:[0,8,16,24,32,40,48,56,64,75],add:[
    ['kit-smoke-curl',{under:true,duration:3,y:-22},{size:.6}],['kit-spark-ember',{duration:3,y:-4},{}]]},
  {id:'materials-only-blast',name:'공용 재료만으로 만든 폭발',base:null,frames:[0,1,2,4,6,9,13,18,30,48],add:[
    ['kit-smoke-curl',{},{motion:'column.fireball'}],['kit-fire-grain',{},{motion:'blast.fireball'}],['kit-stone-chip',{},{motion:'stones.fireball'}],
    ['kit-flame-grain',{},{motion:'fires.fireball'}],['kit-spark-streak',{},{motion:'sparks.fireball'}]]},
  {id:'pillar-glints',name:'신성 기둥 + 내려앉는 십자 빛',base:'pixelfx-holy-holy-pillar',frames:[16,24,34,50,66,74,80,86,92,100],add:[
    ['kit-glint-cross',{delay:at(22),y:-2},{motion:'glint.sift',size:1.3}]]},
  {id:'chest-stars',name:'상자 열기 + 튀어 오르는 별빛',base:'pixelfx-pickups-chest-open',frames:[0,20,30,32,34,37,41,46,52,60],add:[
    ['kit-glint-star',{delay:at(OPEN),y:-20},{motion:'glint.burst',tint:'gold',size:1.4,life:1.5}]]},
  {id:'hatch-motes',name:'부화 + 모여들었다 떠오르는 꼬리 빛',base:'pixelfx-spawn-egg-hatch',view:[-60,-90,120,110],frames:[30,40,46,52,58,62,66,74,86,104],add:[
    ['kit-glint-mote',{delay:at(HATCH-23),y:-14},{motion:'glint.gather',tint:'gold',size:1.5,life:1.4}],['kit-glint-mote',{delay:at(HATCH)},{motion:'glint.rise',tint:'gold',size:1.5,spread:.6}]]},
  {id:'slash-flash',name:'초승달 베기 + 번쩍이는 별빛',base:'pixelfx-melee-sword-slash',view:[-75,-75,150,120],frames:[0,2,4,5,6,8,10,13,17,21],add:[
    ['kit-glint-star',{delay:at(4),x:20,y:-12},{motion:'glint.flash',tint:'blue'}],['kit-glint-star',{delay:at(5),x:20,y:-12},{motion:'glint.burst',tint:'blue',spread:.7}]]},
  {id:'lights-only-arrival',name:'빛 재료만으로 만든 나타남',base:null,view:[-75,-100,150,115],frames:[0,5,10,14,16,18,21,26,36,50],add:[
    ['kit-glint-mote',{y:-30},{motion:'glint.gather',tint:'blue'}],['kit-glint-cross',{delay:at(15),y:-30},{motion:'glint.flash',size:1.6}],
    ['kit-glint-star',{delay:at(16),y:-30},{motion:'glint.burst',tint:'gold',size:1.3}],['kit-glint-mote',{delay:at(17)},{motion:'glint.rise',tint:'blue'}]]},
  {id:'hammer-needles',name:'망치 강타 + 뻗는 빛살과 튀는 바늘빛',base:'pixelfx-melee-hammer-smash',frames:[3,4,5,6,7,8,9,10,12,16],add:[
    ['kit-glint-needle',{under:true,delay:at(SMASH),x:22,y:-6},{motion:'glint.strike',tint:'blue',spread:1.2}],
    ['kit-glint-needle',{delay:at(SMASH),x:22,y:-8},{motion:'glint.fan',size:1.6,spread:1.8,edge:.8}]]},
  {id:'crystal-sweep',name:'얼음 결정 + 스치는 굵은 반짝임',base:'pixelfx-ice-ice-crystal',view:[-50,-85,100,95],frames:[8,12,14,16,18,20,22,24,26,30],add:[
    ['kit-glint-broad',{delay:at(10),y:-37},{motion:'glint.sweep',tint:'blue',turn:-65,spread:.55,size:1.3}],
    ['kit-glint-broad',{delay:at(20),x:6,y:-50},{motion:'glint.flash',tint:'blue',size:.6}]]},
  {id:'lights-overlap',name:'한자리에 겹친 빛과 세 배경',base:null,plain:{edge:0},grounds:GROUNDS,view:[-55,-60,110,110],frames:[0,1,2,3,4,5,6,8,10,13],add:[
    ['kit-glint-broad',{delay:at(1)},{motion:'glint.flash',tint:'blue',size:1.2,edge:.8}],
    ['kit-glint-star',{delay:at(1)},{motion:'glint.burst',tint:'pink',form:'solid',size:1.6,edge:.8}],
    ['kit-glint-needle',{},{motion:'glint.flash',tint:'gold',turn:-35,size:1.3,edge:.8}],
    ['kit-glint-needle',{delay:at(1)},{motion:'glint.dart',tint:'violet',size:1.7,spread:1.2,edge:.8}]]},
  {id:'water-only-drip',name:'물 재료만으로 만든 방울의 착수',base:null,frames:[10,22,28,30,33,38,43,47,52,62],add:[
    ['kit-water-ring',{under:true,delay:at(FALLEN)},{motion:'water.spread',spread:.9,life:1.4}],['kit-water-drop',{},{motion:'water.fall',size:1.6}],
    ['kit-water-crown',{delay:at(FALLEN)},{motion:'water.splash'}],['kit-water-stem',{delay:at(FALLEN+14)},{motion:'water.rebound',spread:.9}]]},
  {id:'landing-on-water',name:'무거운 착지 + 솟는 물과 번지는 포말',base:'pixelfx-impacts-heavy-landing',frames:[0,1,2,4,6,9,13,18,26,38],add:[
    ['kit-water-foam',{under:true},{motion:'water.froth',spread:1.2}],['kit-water-crown',{},{motion:'water.splash',form:'torn',size:1.7,spread:1.5}],
    ['kit-water-drop',{},{motion:'water.burst',size:1.6,spread:1.3}]]},
  {id:'jellyfish-bubbles',name:'해파리 + 떠오르는 거품',base:'pixelfx-critters-jellyfish',frames:[4,12,20,28,36,44,52,60,68,76],add:[
    ['kit-water-bubble',{under:true,x:-26,y:22},{motion:'water.climb',size:1.5}],['kit-water-bubble',{x:30,y:26,delay:at(14)},{motion:'water.climb',spread:.8,amount:.5}]]},
  {id:'frog-ripples',name:'개구리 + 뛰고 내릴 때 번지는 물결',base:'pixelfx-critters-frog',view:[-75,-60,150,80],frames:[36,39,41,43,46,49,51,54,58,64],add:[
    ['kit-water-ring',{under:true,delay:at(HOP)},{motion:'water.spread',spread:.45}],['kit-water-ring',{under:true,delay:at(HOP+10)},{motion:'water.spread',spread:.8}],
    ['kit-water-drop',{under:true,delay:at(HOP+10)},{motion:'water.burst',size:1.2,spread:.7}]]},
  {id:'uppercut-spout',name:'올려치기 + 함께 솟는 물기둥',base:'pixelfx-melee-uppercut',frames:[0,2,4,6,8,11,15,20,26,34],add:[
    ['kit-water-stem',{under:true,delay:at(2),x:16},{motion:'water.gush',size:1.6,life:.4}],['kit-water-drop',{delay:at(2),x:16},{motion:'water.burst',turn:-20,spread:1.2}]]},
  {id:'water-grounds',name:'세 배경 위의 물과 어두운 테',base:null,plain:{edge:0},grounds:GROUNDS,frames:[2,5,8,11,14,18,22,26,30,34],add:[
    ['kit-water-foam',{x:-38,y:6},{motion:'water.froth',spread:.6,edge:.8}],['kit-water-crown',{x:-38},{motion:'water.splash',edge:.8}],
    ['kit-water-stem',{x:14},{motion:'water.gush',life:.4,spread:.9,edge:.8}],['kit-water-bubble',{x:52,y:4},{motion:'water.climb',life:.4,spread:.9,edge:.8}]]},
  // the end of a link is where the next one takes hold: 70 pixels at the usual spread
  {id:'volt-only-chain',name:'전기 재료만으로 만든 낙뢰와 연쇄',base:null,frames:[0,1,2,3,4,6,8,10,13,19],add:[
    ['kit-volt-arc',{under:true,delay:at(STRUCK),x:-54},{motion:'volt.run',spread:.7}],['kit-volt-bolt',{x:-54},{motion:'volt.strike',spread:.62}],
    ['kit-volt-bolt',{delay:at(STRUCK+1),x:-54,y:-18,duration:at(12)},{motion:'volt.link',spread:.8}],['kit-volt-bolt',{delay:at(STRUCK+3),x:2,y:-18,duration:at(12)},{motion:'volt.link',spread:.8,seed:4}],
    ['kit-volt-arc',{delay:at(STRUCK+4),x:58,y:-18},{motion:'volt.burst',spread:.45}],['kit-volt-arc',{delay:at(STRUCK+7),x:58},{motion:'volt.linger',spread:.8}]]},
  {id:'hammer-current',name:'내려치기 + 바닥을 타고 뻗는 전류',base:'pixelfx-melee-hammer-smash',frames:[3,4,5,6,7,8,10,13,17,24],add:[
    ['kit-volt-arc',{delay:at(SMASH),x:22,y:2},{motion:'volt.run',spread:1.2,size:1.3,edge:.5}],['kit-volt-arc',{delay:at(SMASH+4),x:22,y:2},{motion:'volt.linger',spread:.6,life:.8}]]},
  {id:'glitch-climb',name:'화면 오류의 인물 + 몸을 타고 오르는 전류',base:'pixelfx-scifi-glitch',view:[-45,-66,90,78],frames:[0,4,8,12,16,20,26,32,40,48],add:[
    ['kit-volt-wrap',{duration:2},{motion:'volt.climb',tint:'green',spread:.95}]]},
  {id:'disc-current',name:'에너지 원반 + 둘레를 감싸는 전류',base:'pixelfx-projectiles-energy-disc',frames:[0,1,2,3,4,5,6,8,10,12],add:[
    ['kit-volt-wrap',{duration:at(14)},{motion:'volt.circle',form:'core',spread:.95}]]},
  {id:'shield-current',name:'방어막 충돌 + 맞은 자리에서 뻗는 전류',base:'pixelfx-impacts-shield-block',frames:[0,1,2,3,4,6,8,11,15,20],add:[
    ['kit-volt-arc',{x:30,y:-22},{motion:'volt.burst',spread:.55}],['kit-volt-arc',{delay:at(6),x:14},{motion:'volt.linger',spread:.6,life:.6}]]},
  {id:'portal-threads',name:'차원문 + 안에서 더듬어 나오는 전류',base:'pixelfx-portal',view:[-62,-92,124,104],frames:[0,6,12,18,24,30,38,46,54,62],add:[
    ['kit-volt-bolt',{y:-36,duration:3},{motion:'volt.grope',tint:'plasma',form:'glow',size:.8,spread:1.2}]]},
  {id:'volt-grounds',name:'세 배경 위의 전류와 어두운 테',base:null,plain:{edge:0},grounds:GROUNDS,frames:[1,3,4,5,6,8,9,12,16,20],add:[
    ['kit-volt-bolt',{x:-48},{motion:'volt.strike',spread:.5,size:.8,edge:.8}],['kit-volt-arc',{x:-48,delay:at(STRUCK)},{motion:'volt.run',spread:.5,edge:.8}],
    ['kit-volt-arc',{x:12,y:-26,delay:at(STRUCK)},{motion:'volt.burst',spread:.45,edge:.8}],['kit-volt-arc',{x:14},{motion:'volt.linger',spread:.8,edge:.8}],['kit-volt-wrap',{x:58,y:-28,duration:1},{motion:'volt.circle',form:'core',tint:'plasma',edge:.8}]]},
  {id:'ice-only-nova',name:'얼음 재료만으로 만든 서리 파동',base:null,frames:[0,4,10,16,20,22,25,30,44,64],add:[
    ['kit-ice-frost',{under:true,delay:at(GATHERED)},{motion:'ice.creep',spread:1.5,life:1.1}],['kit-ice-flake',{y:-34},{motion:'ice.crest',life:.6}],
    ['kit-ice-spike',{delay:at(GATHERED)},{motion:'ice.ringed',spread:1.25}],['kit-ice-splinter',{delay:at(GATHERED),y:-16},{motion:'ice.shatter',spread:1.9,land:1}],
    ['kit-ice-flake',{delay:at(GATHERED),y:-34},{motion:'ice.scatter',spread:1.2,amount:.7}]]},
  {id:'ice-only-shatter',name:'얼음 재료만으로 만든 빙결과 붕괴',base:null,frames:[0,3,7,12,16,18,22,27,36,52],add:[
    ['kit-ice-frost',{under:true},{motion:'ice.creep',spread:.55,life:1.2}],['kit-ice-spike',{duration:at(SEALED)},{motion:'ice.ringed',spread:.36,size:1.15}],
    ['kit-ice-crack',{delay:at(SEALED-7),y:-18,duration:at(7)},{motion:'ice.fracture',spread:.36}],['kit-ice-shard',{delay:at(SEALED)},{motion:'ice.shatter',form:'chunk',spread:1}]]},
  {id:'hammer-ice-row',name:'망치 강타 + 갈라진 바닥에서 줄지어 솟는 얼음',base:'pixelfx-melee-hammer-smash',frames:[3,5,7,9,12,16,24,38,44,56],add:[
    ['kit-ice-crack',{under:true,delay:at(SMASH),x:22,y:2},{motion:'ice.split',form:'deep',spread:.8,life:1.4}],['kit-ice-spike',{delay:at(SMASH+1),x:26},{motion:'ice.march',spread:.95}]]},
  {id:'slash-ice-spray',name:'초승달 베기 + 벤 쪽으로 튀는 얼음',base:'pixelfx-melee-sword-slash',view:[-60,-78,160,112],frames:[0,2,4,5,6,8,11,15,20,26],add:[
    ['kit-ice-shard',{delay:at(4),x:22,y:-20},{motion:'ice.spray',turn:-25}],['kit-ice-splinter',{delay:at(4),x:22,y:-20},{motion:'ice.spray',turn:-25,spread:1.3,seed:3}]]},
  {id:'hit-ice-sprout',name:'타격 불꽃 + 맞은 자리에서 돋는 얼음',base:'pixelfx-impacts-hit-spark',frames:[0,1,2,4,7,14,22,28,32,40],add:[
    ['kit-ice-spike',{x:2,y:-2},{motion:'ice.sprout',turn:-150}],['kit-ice-splinter',{x:2,y:-2},{motion:'ice.spray',turn:-150,spread:1.2}]]},
  {id:'landing-frost',name:'무거운 착지 + 번지는 서리와 튀는 부스러기',base:'pixelfx-impacts-heavy-landing',frames:[0,1,2,4,7,11,17,26,38,52],add:[
    ['kit-ice-frost',{under:true},{motion:'ice.creep',spread:1.25}],['kit-ice-splinter',{},{motion:'ice.shatter',spread:1.4,size:1.2}]]},
  {id:'crystal-snow',name:'얼음 결정 + 둘레에 내리는 눈결정',base:'pixelfx-ice-ice-crystal',view:[-80,-104,160,118],frames:[0,9,18,27,36,45,54,63,72,81],add:[
    ['kit-ice-flake',{under:true,duration:3},{motion:'ice.snowing',spread:.8,size:.9,amount:.7}]]},
  {id:'ice-grounds',name:'세 배경 위의 얼음과 어두운 테',base:null,plain:{edge:0},grounds:GROUNDS,frames:[0,2,4,7,10,14,19,26,34,46],add:[
    ['kit-ice-frost',{under:true,x:-52},{motion:'ice.creep',spread:.6,edge:.8}],['kit-ice-spike',{x:-86},{motion:'ice.march',spread:.6,size:.8,edge:.8}],
    ['kit-ice-shard',{x:34},{motion:'ice.shatter',spread:.7,edge:.8}],['kit-ice-crack',{x:34,y:-20,duration:at(4)},{motion:'ice.fracture',spread:.3,edge:.8}],['kit-ice-flake',{x:66,y:-46},{motion:'ice.scatter',spread:.45,size:.9,edge:.8}]]},
  {id:'drift-only-autumn',name:'나뭇잎 재료만으로 만든 가을 돌풍',base:null,frames:[4,16,28,40,46,52,58,66,78,96],add:[
    ['kit-drift-leaf',{under:true,duration:4},{motion:'drift.gale',spread:.75,size:.8,amount:.7}],['kit-drift-leaf',{delay:at(GUST),y:-34},{motion:'drift.gust',turn:-15,seed:5}],['kit-drift-leaf',{delay:at(GUST+10)},{motion:'drift.toss',spread:1.2,land:1.4,seed:9}]]},
  {id:'drift-only-snowstorm',name:'눈 재료만으로 만든 눈보라',base:null,view:[-105,-112,210,124],frames:[0,9,18,27,36,45,54,63,72,81],add:[
    ['kit-drift-snow',{under:true,duration:4},{motion:'drift.fall',spread:.9}],['kit-drift-snow',{duration:4},{motion:'drift.gale',spread:.8,amount:.8}],['kit-ice-flake',{duration:4},{motion:'ice.snowing',tint:'glass',spread:1.2,size:.8,amount:.6}]]},
  {id:'slash-petals',name:'초승달 베기 + 벤 바람에 쓸려 가는 꽃잎',base:'pixelfx-melee-sword-slash',view:[-50,-104,240,132],frames:[0,2,4,6,9,13,19,27,37,48],add:[
    ['kit-drift-petal',{delay:at(3),x:20,y:-24},{motion:'drift.gust',turn:-20,spread:.75}]]},
  {id:'landing-leaves',name:'무거운 착지 + 떠올랐다 내려앉는 나뭇잎',base:'pixelfx-impacts-heavy-landing',view:[-110,-112,220,130],frames:[0,2,4,7,12,20,32,48,66,88],add:[
    ['kit-drift-leaf',{},{motion:'drift.toss'}]]},
  {id:'smite-feathers',name:'천벌 + 내리꽂힌 자리에서 흩어지는 깃털',base:'pixelfx-holy-smite',frames:[0,8,14,16,18,21,28,40,56,72],add:[
    ['kit-drift-feather',{delay:at(SMITTEN),y:-34},{motion:'drift.burst',spread:.85}]]},
  {id:'level-up-petals',name:'레벨 상승 + 둘레를 감아 오르는 꽃잎',base:'pixelfx-ui-level-up',frames:[0,6,12,18,24,32,40,48,58,68],add:[
    ['kit-drift-petal',{delay:at(4)},{motion:'drift.spiral',form:'long',amount:.8}]]},
  {id:'hammer-snow',name:'내려치기 + 솟았다 가라앉는 눈',base:'pixelfx-melee-hammer-smash',frames:[3,5,7,9,12,17,24,34,48,66],add:[
    ['kit-drift-snow',{delay:at(SMASH),x:22},{motion:'drift.toss',spread:.8}]]},
  {id:'drift-grounds',name:'세 배경 위의 꽃잎, 나뭇잎, 깃털, 눈송이와 어두운 테',base:null,plain:{edge:0},grounds:GROUNDS,frames:[0,3,6,10,15,21,28,37,48,62],add:[
    ['kit-drift-petal',{x:-104,y:-44},{motion:'drift.burst',spread:.4,amount:.6,edge:.8}],['kit-drift-leaf',{x:-34},{motion:'drift.toss',spread:.4,size:.9,amount:.6,edge:.8}],
    ['kit-drift-feather',{x:38,y:-48},{motion:'drift.burst',spread:.4,amount:.5,edge:.8}],['kit-drift-snow',{x:106,y:-44},{motion:'drift.burst',spread:.4,edge:.8}]]},
  {id:'loot-only-reward',name:'획득물 재료만으로 만든 처치 보상',base:null,view:[-90,-80,180,104],frames:[1,5,10,15,20,26,34,48,66,76],add:[
    ['kit-loot-coin',{},{motion:'loot.spill',spread:1.1}],['kit-loot-gem',{delay:at(3)},{motion:'loot.spill',form:'mixed',tint:'mixed',amount:.45,spread:.7,seed:4}],
    ['kit-glint-star',{y:-10},{motion:'glint.burst',tint:'gold',size:1.3}]]},
  {id:'loot-only-collect',name:'획득물 재료만으로 만든 동전 획득',base:null,view:[-85,-72,176,84],frames:[2,8,14,20,26,32,38,46,50,54],add:[
    ['kit-loot-coin',{x:56,y:-34},{motion:'loot.gather',spread:1.1}],['kit-loot-gem',{delay:at(4),x:56,y:-34},{motion:'loot.gather',tint:'sapphire',amount:.35,spread:1.1,seed:3}],
    ['kit-glint-cross',{delay:at(PAID),x:56,y:-34},{motion:'glint.flash',tint:'gold',size:1.7}]]},
  {id:'crit-coins',name:'치명타 + 맞은 자리에서 튀는 동전',base:'pixelfx-impacts-crit-hit',frames:[0,1,3,5,8,11,15,19,24,30],add:[
    ['kit-loot-coin',{y:-28},{motion:'loot.burst'}]]},
  {id:'barrel-loot',name:'폭발 통 + 쏟아지는 동전과 보석',base:'pixelfx-explosions-barrel-explosion',frames:[20,24,28,33,38,44,52,64,84,100],add:[
    ['kit-loot-coin',{delay:at(BURST)},{motion:'loot.spill',spread:1.4,land:1.3,life:1.4}],['kit-loot-gem',{delay:at(BURST+2)},{motion:'loot.spill',tint:'mixed',amount:.5,spread:1.2,life:1.4,seed:6}]]},
  {id:'shatter-crystals',name:'얼음 파열 + 떨어지는 푸른 결정',base:'pixelfx-ice-ice-shatter',frames:[16,20,22,25,29,34,40,48,64,84],add:[
    ['kit-loot-gem',{delay:at(CRACKED),x:14},{motion:'loot.spill',form:'column',tint:'sapphire'}]]},
  {id:'blessing-hearts',name:'축복 + 떠오르다 사라지는 하트',base:'pixelfx-holy-blessing',frames:[0,9,18,27,36,45,54,63,72,81],add:[
    ['kit-loot-heart',{duration:3},{motion:'loot.rise',tint:'pink'}]]},
  {id:'beam-coins',name:'전리품 광선 + 둘레를 도는 동전',base:'pixelfx-pickups-loot-beam',frames:[0,7,14,21,28,35,42,49,56,63],add:[
    ['kit-loot-coin',{duration:2.4,y:6},{motion:'loot.orbit'}]]},
  {id:'loot-grounds',name:'세 배경 위의 동전, 보석, 하트와 어두운 테',base:null,plain:{edge:0},grounds:GROUNDS,frames:[0,3,6,10,15,21,28,37,48,66],add:[
    ['kit-loot-coin',{x:-72},{motion:'loot.spill',spread:.6,edge:.8}],['kit-loot-gem',{x:16},{motion:'loot.spill',spread:.6,amount:.7,edge:.8}],['kit-loot-heart',{x:86,y:-32,duration:2.4},{motion:'loot.beat',edge:.8,size:.9}]]},
  {id:'glyph-only-cast',name:'문양 재료만으로 만든 마법진 발동',base:null,frames:[2,6,11,18,32,48,50,54,60,68],add:[
    ['kit-glyph-ring',{},{motion:'glyph.draw',form:'ticks'}],['kit-glyph-star',{delay:at(8)},{motion:'glyph.draw',life:.8}],['kit-glyph-rune',{delay:at(6)},{motion:'glyph.draw',life:.8}],
    ['kit-glyph-ring',{delay:at(CAST)},{motion:'glyph.flare',form:'ticks'}],['kit-glyph-star',{delay:at(CAST)},{motion:'glyph.flare'}],['kit-glyph-rune',{delay:at(CAST)},{motion:'glyph.flare'}],
    ['kit-glint-mote',{delay:at(CAST)},{motion:'glint.rise',tint:'violet',size:1.6}],['kit-glint-star',{delay:at(CAST),y:-8},{motion:'glint.flash',tint:'violet',size:2}]]},
  {id:'glyph-only-seal',name:'문양 재료만으로 만든 허공의 저주 문양',base:null,view:[-75,-116,150,130],frames:[2,7,12,18,28,40,48,50,54,62],add:[
    ['kit-glyph-ring',{y:-52},{motion:'glyph.draw',tilt:1}],['kit-glyph-star',{delay:at(8),y:-52},{motion:'glyph.draw',form:'seven',tilt:1,life:.8}],['kit-glyph-rune',{delay:at(12),y:-52},{motion:'glyph.draw',form:'sign',tilt:1,life:.6}],
    ['kit-glyph-star',{delay:at(CAST),y:-52},{motion:'glyph.flare',form:'seven',tilt:1}],['kit-glyph-ring',{delay:at(CAST),y:-52},{motion:'glyph.flare',tilt:1}],['kit-glint-star',{delay:at(CAST),y:-52},{motion:'glint.burst',tint:'violet',size:1.4}]]},
  {id:'pillar-brands',name:'불기둥 + 바닥에 타들어 가는 낙인',base:'pixelfx-fire-flame-pillar',frames:[2,6,12,18,24,32,44,60,90,120],add:[
    ['kit-glyph-ring',{under:true},{motion:'glyph.draw',tint:'ember',spread:.9,life:1.6}],['kit-glyph-rune',{under:true,delay:at(6)},{motion:'glyph.draw',tint:'ember',form:'brand',spread:.95,life:1.5}],
    ['kit-glyph-ring',{under:true,delay:at(ERUPT)},{motion:'glyph.flare',tint:'ember',spread:.9}]]},
  {id:'smite-mark',name:'천벌 + 떨어질 자리를 알리는 문양',base:'pixelfx-holy-smite',frames:[2,6,10,14,16,18,22,30,42,60],add:[
    ['kit-glyph-ring',{under:true},{motion:'glyph.draw',tint:'gold',form:'ticks',life:.5}],['kit-glyph-star',{under:true},{motion:'glyph.draw',tint:'gold',life:.5}],
    ['kit-glyph-ring',{under:true,delay:at(SMITTEN)},{motion:'glyph.flare',tint:'gold',form:'ticks'}],['kit-glyph-star',{under:true,delay:at(SMITTEN)},{motion:'glyph.flare',tint:'gold'}]]},
  {id:'respawn-runes',name:'부활 광선 + 발밑에 켜지는 룬',base:'pixelfx-spawn-respawn-beam',frames:[2,6,12,20,30,40,46,52,60,70],add:[
    ['kit-glyph-ring',{under:true},{motion:'glyph.draw',tint:'mint',form:'broken',spread:.8}],['kit-glyph-rune',{},{motion:'glyph.draw',tint:'mint',form:'seal',spread:.8}]]},
  {id:'shield-runes',name:'신성 보호막 + 둘레를 도는 룬',base:'pixelfx-holy-divine-shield',view:[-60,-80,120,110],frames:[0,7,14,21,28,35,42,49,56,63],add:[
    ['kit-glyph-rune',{duration:2.4},{motion:'glyph.turn',tint:'gold',spread:.9}]]},
  {id:'glyph-grounds',name:'세 배경 위의 문양과 어두운 테',base:null,plain:{edge:0},grounds:GROUNDS,view:[-165,-62,330,90],frames:[2,5,9,14,22,40,52,60],add:[
    ['kit-glyph-rune',{x:-108},{motion:'glyph.draw',edge:.8}],['kit-glyph-star',{},{motion:'glyph.draw',spread:1.4,edge:.8}],['kit-glyph-ring',{x:108},{motion:'glyph.draw',form:'ticks',edge:.8}]]},
  {id:'beam-only-cast',name:'재료만으로 만든 마법진과 빛기둥',base:null,frames:[6,18,36,47,48,49,52,60,74,86],add:[
    ['kit-glyph-ring',{},{motion:'glyph.draw',form:'ticks',life:1.2}],['kit-glyph-star',{delay:at(8)},{motion:'glyph.draw',life:1.2}],['kit-glyph-rune',{delay:at(6)},{motion:'glyph.draw',life:1.2}],
    ['kit-beam-hoop',{delay:at(CAST+2)},{motion:'beam.climb',side:'far',spread:.9}],['kit-beam-shaft',{delay:at(CAST)},{motion:'beam.burst',plate:0}],['kit-beam-hoop',{delay:at(CAST+2)},{motion:'beam.climb',side:'near',spread:.9}],
    ['kit-glyph-ring',{delay:at(CAST)},{motion:'glyph.flare',form:'ticks'}],['kit-glint-star',{delay:at(CAST+2)},{motion:'glint.rise',tint:'violet',size:1.4}]]},
  {id:'beam-only-rescue',name:'재료만으로 만든 구원의 빛',base:null,frames:[0,1,2,3,6,12,24,34,38,42],add:[
    ['kit-beam-shaft',{},{motion:'beam.strike',tint:'gold',form:'woven'}],['kit-glyph-ring',{delay:at(2)},{motion:'glyph.flare',tint:'gold',spread:.7}],
    ['kit-drift-feather',{delay:at(4)},{motion:'drift.fall',tint:'shine',spread:.8}],['kit-glint-cross',{delay:at(4)},{motion:'glint.rise',size:1.4}]]},
  {id:'blink-hoop',name:'점멸 등장 + 몸을 훑고 지나가는 고리',base:'pixelfx-arcane-blink-in',view:[-50,-76,100,96],frames:[8,HERE,HERE+2,HERE+4,HERE+6,HERE+8,HERE+10,HERE+13,HERE+17,HERE+20],add:[
    ['kit-beam-hoop',{under:true,delay:at(HERE)},{motion:'beam.scan',tint:'indigo',form:'veil',side:'far',spread:.6,tall:.85,life:.6}],['kit-beam-hoop',{delay:at(HERE)},{motion:'beam.scan',tint:'indigo',form:'veil',side:'near',spread:.6,tall:.85,life:.6}]]},
  {id:'chest-beacon',name:'상자 열기 + 뒤에서 솟는 빛기둥',base:'pixelfx-pickups-chest-open',frames:[20,29,30,31,33,38,46,56,66,74],add:[
    ['kit-beam-shaft',{under:true,delay:at(OPEN),y:-8},{motion:'beam.burst',tint:'gold',form:'pulse',size:1.3,plate:0}]]},
  {id:'summon-shaft',name:'소환 등장 + 불씨빛 기둥과 고리',base:'pixelfx-spawn-summon-rise',frames:[30,44,48,49,52,58,66,78,92,104],add:[
    ['kit-beam-shaft',{under:true,delay:at(CAST)},{motion:'beam.burst',tint:'ember',form:'clear',size:1.5,life:1.6,plate:.5}],['kit-beam-hoop',{under:true,delay:at(CAST+3)},{motion:'beam.climb',tint:'ember',form:'band',side:'far',spread:1.2}],
    ['kit-beam-hoop',{delay:at(CAST+3)},{motion:'beam.climb',tint:'ember',form:'band',side:'near',spread:1.2}]]},
  {id:'charge-ray',name:'주문 충전 + 옆으로 쏘는 빛',base:'pixelfx-arcane-spell-charge',view:[-60,-80,250,104],frames:[20,40,LOOSED,LOOSED+1,LOOSED+3,LOOSED+6,LOOSED+12,LOOSED+17,LOOSED+20,LOOSED+23],add:[
    ['kit-beam-shaft',{delay:at(LOOSED),y:-24},{motion:'beam.burst',turn:90,size:.7,life:.5,plate:0}]]},
  {id:'beam-grounds',name:'세 배경 위의 빛기둥, 오르는 고리와 어두운 테',base:null,plain:{edge:0},grounds:GROUNDS,view:[-165,-168,330,196],frames:[0,3,12,24,36,42],add:[
    ['kit-beam-shaft',{x:-120},{motion:'beam.burst',edge:.8}],['kit-beam-shaft',{x:-40},{motion:'beam.strike',tint:'mint',form:'clear',edge:.8}],['kit-beam-shaft',{x:40},{motion:'beam.burst',tint:'gold',form:'woven',edge:.8}],['kit-beam-hoop',{x:120},{motion:'beam.climb',form:'band',edge:.8}]]},
  // ---- the marks of a cut: the crescent slash and the crossed slash made of nothing but materials, a quick round on every way, two effects that get a cut they never had, and one that keeps its own and gets the afterimages
  {id:'blade-only-crescent',name:'재료만으로 만든 초승달 베기',base:null,view:[-62,-60,130,104],frames:[0,1,2,3,4,6,8,10,13,16],add:[
    ['kit-blade-echo',{under:true},{}],['kit-blade-cut',{},{}],['kit-blade-sliver',{},{}],['kit-blade-sliver',{},{motion:'blade.spray',form:'spark',tint:'ember'}],
    ['kit-glint-needle',{delay:at(2),x:29,y:11},{motion:'glint.fan',tint:'blue',size:.7}]]},
  {id:'blade-only-cross',name:'재료만으로 만든 교차 베기',base:null,view:[-60,-52,124,104],frames:[0,1,2,4,6,7,8,10,13,17],add:[
    ['kit-blade-echo',{under:true},{path:'down',tint:'blue'}],['kit-blade-echo',{under:true,delay:at(CROSSED)},{path:'up',tint:'rose'}],['kit-blade-cut',{},{path:'down',tint:'blue',size:1.2}],['kit-blade-cut',{delay:at(CROSSED)},{path:'up',tint:'rose',size:1.2}],
    ['kit-blade-sliver',{},{path:'down',tint:'blue'}],['kit-blade-sliver',{delay:at(CROSSED)},{motion:'blade.spray',form:'spark',path:'up',tint:'rose'}],['kit-glint-needle',{delay:at(CROSSED+1)},{motion:'glint.fan',tint:'pink',size:1.1}]]},
  {id:'blade-only-round',name:'재료만으로 만든 다섯 번 베기',base:null,view:[-62,-62,130,124],frames:[1,4,7,10,13,16,18,20,23,27],add:[
    ...['down','up','flat','under','over'].flatMap((path,i)=>[['kit-blade-cut',{delay:at(i*4),y:path==='flat'?6:0},{path,tint:'violet',life:i<4?.6:1,size:i<4?.9:1.3}]]),
    ['kit-blade-echo',{under:true,delay:at(16)},{path:'over',tint:'violet',size:1.2}],['kit-blade-sliver',{delay:at(16)},{motion:'blade.spray',form:'spark',path:'over',tint:'violet',spread:1.2}]]},
  {id:'barrel-cut',name:'폭발 통 + 통을 가르는 검광',base:'pixelfx-explosions-barrel-explosion',frames:[CLEFT-1,CLEFT,CLEFT+1,CLEFT+2,CLEFT+4,CLEFT+6,CLEFT+8,CLEFT+11,CLEFT+15,CLEFT+22],add:[
    ['kit-blade-echo',{delay:at(CLEFT),y:-26},{path:'flat',tint:'blue',turn:-15}],['kit-blade-cut',{delay:at(CLEFT),y:-26},{path:'flat',tint:'blue',turn:-15,size:.8}],['kit-blade-sliver',{delay:at(CLEFT),y:-26},{motion:'blade.spray',form:'spark',path:'flat',tint:'ember',turn:-15}]]},
  {id:'slime-cut',name:'슬라임 + 비스듬히 내려긋는 검광',base:'pixelfx-critters-slime',frames:[8,9,10,11,12,14,16,18,22,26],add:[
    ['kit-blade-echo',{delay:at(8),y:-12},{path:'down',tint:'teal'}],['kit-blade-cut',{delay:at(8),y:-12},{path:'down',tint:'teal',size:1.3}],['kit-blade-sliver',{delay:at(8),y:-12},{path:'down',tint:'teal'}],['kit-water-drop',{delay:at(9),y:-8},{motion:'water.burst',tint:'acid',size:.8,spread:.6,amount:.6}]]},
  {id:'cleave-echo',name:'강한 베기 + 늦게 남는 베기 잔상',base:'pixelfx-melee-heavy-cleave',frames:[6,8,9,10,11,12,14,16,19,23],add:[
    ['kit-blade-echo',{under:true,delay:at(9),x:-6,y:-30},{path:'over',tint:'gold',turn:40,life:1.4}]]},
  {id:'blade-grounds',name:'세 배경 위의 검광, 베기 잔상, 칼빛 조각과 어두운 테',base:null,plain:{edge:0},grounds:GROUNDS,view:[-165,-60,330,110],frames:[0,2,3,5,7,10],add:[
    ['kit-blade-echo',{x:-108},{edge:.8}],['kit-blade-cut',{x:-108},{edge:.8}],['kit-blade-cut',{x:0},{path:'up',tint:'rose',edge:.8}],['kit-blade-sliver',{x:0},{path:'up',tint:'rose',edge:.8}],
    ['kit-blade-echo',{x:108},{path:'flat',tint:'gold',edge:.8}],['kit-blade-cut',{x:108},{path:'flat',tint:'gold',edge:.8}],['kit-blade-sliver',{x:108},{motion:'blade.spray',form:'spark',path:'flat',tint:'ember',edge:.8}]]},
  {id:'moves-only-upheaval',name:'재료만으로 만든 땅 터짐',base:null,frames:[0,1,3,5,8,12,17,24,34,50],add:[
    ['kit-smoke-grain',{under:true},{motion:'dust.ground',size:.8,spread:.7,warm:0}],['kit-stone-chip',{},{motion:'stones.ground',size:1.2,spread:.8,warm:0}],['kit-earth-crumb',{},{motion:'crumb.ground'}]]},
  {id:'moves-only-crater',name:'재료만으로 만든 운석 자국',base:null,frames:[0,2,4,7,11,16,24,36,54,80],add:[
    ['kit-floor-crack',{under:true},{motion:'cracks.rocket'}],['kit-smoke-curl',{},{motion:'column.rocket'}],['kit-fire-torn',{y:-25},{motion:'burst.round',size:.65,spread:.5}],
    ['kit-stone-facet',{},{motion:'stones.rocket'}],['kit-earth-crumb',{},{motion:'crumb.rocket'}],['kit-flame-clean',{},{motion:'fires.rocket'}]]},
  {id:'cleave-debris',name:'강한 베기 + 찢어지는 빛과 튀는 조각',base:'pixelfx-melee-heavy-cleave',frames:[8,10,11,12,14,16,19,23,29,38],add:[
    ['kit-smoke-curl',{under:true,delay:at(CLOVEN),x:10},{motion:'dust.rocket',size:.7,spread:.6,warm:0}],['kit-light-gash',{delay:at(CLOVEN),x:14,y:-4},{motion:'contact.ground'}],
    ['kit-stone-facet',{delay:at(CLOVEN),x:14},{motion:'stones.rocket',spread:.7}],['kit-spark-streak',{delay:at(CLOVEN),x:14},{motion:'sparks.rocket',spread:.7,amount:.6}]]},
  // ---- the sparks of a blow: a whole blow made of nothing but materials, one effect for each of the ways they fly, and what they are on three grounds
  {id:'blow-only-strike',name:'재료만으로 만든 한 방',base:null,view:[-70,-62,180,90],frames:[0,1,2,3,4,5,7,9,11,14],add:[
    ['kit-light-gash',{},{motion:'contact.ground',size:.8,warm:0}],['kit-glint-needle',{y:-5},{motion:'glint.strike',size:.7,spread:.8}],['kit-blow-spark',{y:-5},{motion:'blow.ahead',spread:1.2,turn:-5}],['kit-blow-spark',{x:6},{motion:'blow.skim',spread:.8,amount:.6}]]},
  {id:'shield-rebound',name:'방어막 충돌 + 되튀는 푸른 불티',base:'pixelfx-impacts-shield-block',view:[-20,-70,130,90],frames:[0,1,2,3,4,5,6,8,11,15],add:[
    ['kit-blow-spark',{x:29,y:-21},{motion:'blow.rebound',tint:'blue',turn:180,spread:1.1}]]},
  {id:'spear-skim',name:'하단 휩쓸기 + 바닥을 스치는 불티',base:'pixelfx-melee-spear-sweep',frames:[2,4,5,6,7,8,10,12,15,20],add:[
    ['kit-blow-spark',{delay:at(SWEPT),x:44,y:-1},{motion:'blow.skim',spread:.9}]]},
  {id:'blunt-scatter',name:'둔탁한 타격 + 흩어져 남는 잔불',base:'pixelfx-impacts-blunt-hit',view:[-85,-70,190,90],frames:[0,1,2,3,4,6,9,13,18,21],add:[
    ['kit-blow-spark',{under:true,y:-21},{motion:'blow.scatter',tint:'crimson',size:1.8}]]},
  {id:'blow-grounds',name:'세 배경 위의 타격 불티와 어두운 테',base:null,plain:{edge:0},grounds:GROUNDS,view:[-150,-55,330,100],frames:[1,3,5,8,12],add:[
    ['kit-blow-spark',{x:-125},{motion:'blow.ahead',edge:.8}],['kit-blow-spark',{x:20},{motion:'blow.rebound',tint:'blue',edge:.8}],['kit-blow-spark',{x:25,y:22},{motion:'blow.skim',tint:'gold',edge:.8,spread:.6}],['kit-blow-spark',{x:115},{motion:'blow.scatter',tint:'crimson',edge:.8,spread:.6}]]},
  // ---- the dust that a blow drives over the floor: a whole blow made of materials alone, one effect for each of four ways it moves, and all but one of them on three grounds
  {id:'dust-only-slam',name:'재료만으로 만든 내리찍기',base:null,frames:[0,1,2,4,7,11,16,22,29,36],add:[
    ['kit-floor-crack',{under:true},{motion:'cracks.ground',warm:0}],['kit-dust-roll',{},{motion:'dust.press',tint:'stone',size:1.2,spread:1.2}],['kit-stone-facet',{},{motion:'stones.ground',spread:.7,warm:0}],['kit-light-gash',{},{motion:'contact.ground',size:.8,warm:0}]]},
  {id:'respawn-ring',name:'부활 광선 + 발밑을 둘러 퍼지는 먼지',base:'pixelfx-spawn-respawn-beam',frames:[5,8,10,12,14,17,20,24,28,34],add:[
    ['kit-dust-roll',{under:true,delay:at(BEAMED)},{motion:'dust.ring',side:'far',tint:'ash',spread:1.2}],['kit-dust-roll',{delay:at(BEAMED)},{motion:'dust.ring',side:'near',tint:'ash',spread:1.2}]]},
  {id:'spikes-trail',name:'얼음 가시 + 가시를 따라 이어지는 먼지',base:'pixelfx-ice-ice-spikes',frames:[2,4,6,8,10,13,17,22,28,36],add:[
    ['kit-dust-roll',{delay:at(3),x:62,y:3},{motion:'dust.trail',tint:'ash',size:.8,spread:1.1}]]},
  {id:'uppercut-heave',name:'올려치기 + 솟았다가 흩어지는 먼지',base:'pixelfx-melee-uppercut',view:[-85,-120,170,134],frames:[0,2,4,6,8,11,15,20,27,36],add:[
    ['kit-dust-roll',{under:true},{motion:'dust.heave',size:.8,spread:.9}]]},
  {id:'frog-landing',name:'개구리 + 내려앉을 때 눌려 퍼지는 먼지',base:'pixelfx-critters-frog',view:[-55,-55,110,66],frames:[40,44,46,48,50,52,55,59,64,70],add:[
    ['kit-dust-roll',{under:true,delay:at(LANDED)},{motion:'dust.press',tint:'sand',size:.5,spread:.5,life:.7}]]},
  {id:'dust-grounds',name:'세 배경 위의 구르는 먼지',base:null,grounds:GROUNDS,view:[-200,-60,400,140],frames:[2,7,13,22,31],add:[
    ['kit-dust-roll',{x:-110},{motion:'dust.press'}],['kit-dust-roll',{x:105},{motion:'dust.drive',tint:'stone',path:'left'}],['kit-dust-roll',{x:-124,y:66},{motion:'dust.trail',tint:'loam',spread:.8}],
    ['kit-dust-roll',{x:26,y:66},{motion:'dust.ring',tint:'ash',spread:.8}],['kit-dust-roll',{x:128,y:66},{motion:'dust.sink',tint:'sand',spread:.8}]]},
  // ---- the smoke that hangs in the air: a blast and a shot made of materials alone, one effect for each of the ways it moves, and both of its shapes on three grounds
  {id:'fume-only-blast',name:'재료만으로 만든 폭발',base:null,frames:[0,1,3,5,8,12,18,26,36,50],add:[
    ['kit-dust-roll',{under:true},{motion:'dust.press',tint:'stone'}],['kit-fume-cloud',{},{motion:'fume.burst'}],['kit-fire-torn',{y:-14},{motion:'burst.round',size:.8,spread:.6}],['kit-spark-streak',{y:-8},{motion:'sparks.fireball',spread:.8}],['kit-stone-chip',{},{motion:'stones.ground',size:1.2,spread:.8}]]},
  {id:'fume-only-shot',name:'재료만으로 만든 발사',base:null,frames:[0,1,2,4,7,11,16,22,30,40],add:[
    ['kit-fume-cloud',{},{motion:'fume.shove'}],['kit-fume-band',{delay:at(4)},{motion:'fume.hook'}],['kit-blow-spark',{},{motion:'blow.ahead',tint:'gold'}],['kit-light-gash',{},{motion:'contact.ground',size:.6}]]},
  {id:'implosion-burst',name:'내파 + 되튀며 솟는 보랏빛 연기',base:'pixelfx-explosions-implosion',frames:[18,26,30,32,35,39,45,53,63,75],add:[
    ['kit-fume-cloud',{under:true,delay:at(30),y:8},{motion:'fume.burst',tint:'violet',form:'cold'}]]},
  {id:'lightning-rise',name:'낙뢰 + 맞은 자리에서 빨려 오르는 연기',base:'pixelfx-lightning-lightning-strike',frames:[22,23,26,30,35,41,49,59,70,84],add:[
    ['kit-fume-cloud',{under:true,delay:at(BOLT)},{motion:'fume.rise',tint:'coal',size:.8,spread:.8}]]},
  {id:'arrow-signal',name:'화살 비행 + 뒤로 흘러나오는 신호 연기',base:'pixelfx-projectiles-arrow',view:[-130,-45,150,70],frames:[0,1,3,5,7,9,11,13,15,17],add:[
    ['kit-fume-cloud',{under:true,x:-30,duration:.6},{motion:'fume.stream',tint:'rose',form:'cold',size:1.1,spread:1.3,turn:-90}]]},
  {id:'arrow-trail',name:'화살 발사 + 지나간 길에 걸리는 연기',base:'pixelfx-moves-arrow-shot',view:[-20,-60,230,80],frames:[18,20,22,24,27,32,38,46,56,68],add:[
    ['kit-fume-band',{under:true,delay:at(20),x:100,y:-27},{motion:'fume.trail'}]]},
  {id:'candle-thread',name:'촛불 + 심지에서 오르는 가는 연기',base:'pixelfx-fire-candle',view:[-45,-110,90,120],frames:[0,4,8,14,20,28,36,46,56,68],add:[
    ['kit-fume-band',{y:-40},{motion:'fume.thread',size:.6,spread:.5}]]},
  {id:'smg-hook',name:'연속 발사광 + 마지막 발 뒤에 말리는 연기',base:'pixelfx-projectiles-muzzle-smg',view:[-55,-85,130,105],frames:[18,23,28,30,33,37,42,49,57,66],add:[
    ['kit-fume-band',{delay:at(28),y:-26},{motion:'fume.hook'}]]},
  {id:'fume-grounds',name:'세 배경 위의 엉긴 연기와 연기 띠',base:null,grounds:GROUNDS,view:[-170,-150,340,164],frames:[4,10,18,28,40],add:[
    ['kit-fume-cloud',{x:-120},{motion:'fume.burst'}],['kit-fume-cloud',{x:-52},{motion:'fume.rise',tint:'coal'}],['kit-fume-cloud',{x:-18,y:-88},{motion:'fume.shove',tint:'violet'}],['kit-fume-cloud',{x:-8},{motion:'fume.stream',tint:'rose',form:'cold',size:.8,spread:.8}],
    ['kit-fume-band',{x:88,y:-3},{motion:'fume.trail',spread:.8}],['kit-fume-band',{x:60,y:-40},{motion:'fume.hook'}],['kit-fume-band',{x:128,y:-20},{motion:'fume.thread'}]]},
  // ---- fire that is one body: a ball that flies, a blast and a camp fire made of materials alone, one effect for each of the ways it moves, and all five on three grounds
  {id:'burn-only-fireball',name:'재료만으로 만든 불덩이',base:null,view:[-120,-50,160,90],frames:[0,3,6,9,12,15,18,21,24,27],add:[
    ['kit-burn-fork',{under:true},{motion:'burn.trail'}],['kit-burn-ember',{under:true},{motion:'burn.shed'}],['kit-burn-layer',{},{motion:'burn.flare',size:.9,spread:.8}],['kit-fire-ball',{},{size:.6}]]},
  {id:'burn-only-blast',name:'재료만으로 만든 불 폭발',base:null,frames:[0,2,4,7,11,16,22,30,42,58],add:[
    ['kit-fume-cloud',{under:true,delay:at(4)},{motion:'fume.burst'}],['kit-burn-fork',{},{motion:'burn.burst'}],['kit-burn-puff',{},{motion:'burn.linger'}],['kit-burn-ember',{y:-20},{motion:'burn.waft'}],['kit-spark-streak',{y:-8},{motion:'sparks.fireball',spread:.8}]]},
  {id:'burn-only-camp',name:'재료만으로 만든 화톳불',base:null,frames:[0,6,12,18,24,30,36,42,48,54],add:[
    ['kit-fume-band',{under:true,y:-46},{motion:'fume.thread',size:.7,spread:.6}],['kit-burn-log',{},{}],['kit-burn-ember',{y:-20,duration:2},{motion:'loop'}]]},
  {id:'arrow-flame',name:'화살 비행 + 뒤로 펄럭이는 불과 흘리는 불씨',base:'pixelfx-projectiles-arrow',view:[-130,-45,150,70],frames:[0,1,3,5,7,9,11,13,15,17],add:[
    ['kit-burn-ember',{under:true,duration:.6},{motion:'burn.shed',spread:.8}],['kit-burn-layer',{duration:.6},{motion:'burn.flare',size:.6,spread:.6}]]},
  {id:'shotgun-breath',name:'넓은 발사광 + 앞으로 뿜는 불과 말려 오르는 불방울',base:'pixelfx-projectiles-muzzle-shotgun',view:[-50,-90,210,120],frames:[0,1,3,5,8,12,17,23,30,38],add:[
    ['kit-burn-puff',{under:true,delay:at(3),x:62,y:-27},{motion:'burn.curl'}],['kit-burn-fork',{under:true,delay:at(1),x:6,y:-27},{motion:'burn.gush'}]]},
  {id:'slam-fire-ring',name:'지면 강타 + 발밑에서 번지는 불 고리',base:'pixelfx-impacts-ground-slam',frames:[4,8,12,16,20,26,32,40,48,58],add:[
    ['kit-burn-fork',{delay:at(8)},{motion:'burn.ring'}]]},
  {id:'lightning-embers',name:'낙뢰 + 떨어진 자리에 남는 불과 떠도는 불씨',base:'pixelfx-lightning-lightning-strike',frames:[22,24,27,32,40,50,60,72,85,98],add:[
    ['kit-burn-puff',{delay:at(BOLT)},{motion:'burn.linger'}],['kit-burn-ember',{delay:at(BOLT),y:-8},{motion:'burn.waft'}]]},
  {id:'rune-tower',name:'룬 마법진 + 가장자리를 두르는 불혀와 치솟는 불기둥',base:'pixelfx-arcane-rune-circle',view:[-90,-150,180,190],frames:[20,26,32,36,40,45,51,58,66,76],add:[
    ['kit-burn-layer',{delay:at(20),duration:2},{motion:'burn.skirt',tint:'violet',spread:1.5}],['kit-burn-fork',{delay:at(30)},{motion:'burn.tower',tint:'violet'}]]},
  {id:'beam-lick',name:'마력 광선 + 줄기를 타고 일어나는 불혀',base:'pixelfx-arcane-arcane-beam',frames:[6,10,14,18,22,26,30,34,38,42],add:[
    ['kit-burn-layer',{x:84,y:-29,duration:1.27},{motion:'burn.lick',spread:1.3,size:1.2}]]},
  {id:'tornado-fling',name:'회오리바람 + 튕겨 나가는 불방울',base:'pixelfx-nature-tornado',frames:[2,6,10,14,18,22,26,30,34,38],add:[
    ['kit-burn-puff',{duration:2,y:-8},{motion:'burn.fling',spread:1.2}]]},
  {id:'thorns-fire',name:'가시 지대 + 줄지어 옮겨 타는 불',base:'pixelfx-nature-thorns',frames:[10,18,26,32,38,44,50,56,62,70],add:[
    ['kit-burn-log',{delay:at(24),x:22,duration:1.2},{motion:'burn.stick',size:.8,spread:.7}],['kit-burn-log',{delay:at(28),x:64,duration:1.2},{motion:'burn.stick',spread:.9}],['kit-burn-log',{delay:at(32),x:104,duration:1.2},{motion:'burn.stick',spread:1.1}]]},
  {id:'circle-bowl',name:'마법진 발동 + 빛이 걷힌 자리에 타는 푸른 불',base:'pixelfx-arcane-magic-circle-cast',frames:[40,48,60,72,78,84,90,96,104,112],add:[
    ['kit-burn-log',{delay:at(76),duration:2},{motion:'burn.bowl',tint:'blue'}]]},
  {id:'burn-grounds',name:'세 배경 위의 불 재료 다섯 가지',base:null,grounds:GROUNDS,frames:[4,9,15,22,30],add:[
    ['kit-burn-fork',{x:-120},{motion:'burn.burst'}],['kit-burn-fork',{x:-96,y:-92},{motion:'burn.trail',tint:'blue',spread:.8}],['kit-burn-layer',{x:0,y:-88},{motion:'burn.flare',tint:'violet'}],['kit-burn-puff',{x:-10},{motion:'burn.linger'}],
    ['kit-burn-log',{x:78,duration:2},{}],['kit-burn-log',{x:126},{motion:'burn.stick',tint:'green'}],['kit-burn-ember',{x:128,y:-84},{motion:'burn.waft'}]]},
  // ---- stones: the ground that bursts and a wall that breaks, made of materials alone, one effect for each of the ways they move, and both on three grounds. From here on no sheet cuts anything off
  {id:'rock-only-upheaval',name:'재료만으로 만든 땅 터짐 · 깎은 바위',base:null,frames:[0,1,3,5,8,12,18,26,38,58],add:[
    ['kit-floor-crack',{under:true},{motion:'cracks.ground',warm:0}],['kit-dust-roll',{},{motion:'dust.press',tint:'stone',size:1.2,spread:1.2}],['kit-rock-hewn',{},{motion:'rock.heave'}],['kit-earth-crumb',{},{motion:'crumb.ground',warm:0}],['kit-light-gash',{},{motion:'contact.ground',size:.8,warm:0}]]},
  {id:'rock-only-breach',name:'재료만으로 만든 벽 파괴',base:null,frames:[0,1,2,4,6,9,13,18,26,38],add:[
    ['kit-fume-cloud',{under:true,y:-26},{motion:'fume.shove',size:.9}],['kit-rock-hewn',{},{motion:'rock.spall',tint:'brown'}],['kit-rock-hewn',{x:-2,y:-26},{motion:'rock.spall',tint:'brown',size:.6,spread:.8,amount:.7,seed:5}],['kit-blow-spark',{y:-26},{motion:'blow.ahead'}]]},
  {id:'thrust-spall',name:'찌르기 + 찔린 곳에서 떨어져 나오는 돌',base:'pixelfx-melee-thrust',frames:[2,4,6,7,8,10,13,17,23,32],add:[
    ['kit-rock-hewn',{delay:at(4),x:66,y:6},{motion:'rock.spall',tint:'grey',size:.8,spread:.8}]]},
  {id:'circle-rocks',name:'마법진 발동 + 빛기둥에 밀려 솟는 푸른 돌',base:'pixelfx-arcane-magic-circle-cast',frames:[44,48,50,53,57,62,68,76,86,104],add:[
    ['kit-rock-hewn',{under:true,delay:at(47)},{motion:'rock.heave',tint:'blue',size:.8,side:'far'}],['kit-rock-hewn',{delay:at(47)},{motion:'rock.heave',tint:'blue',size:.8,side:'near'}]]},
  {id:'rune-boulders',name:'룬 마법진 + 둘레에서 들썩이는 돌',base:'pixelfx-arcane-rune-circle',frames:[16,24,32,40,48,56,64,72,80,88],add:[
    ['kit-rock-hewn',{delay:at(16),duration:2,y:8},{motion:'loop',tint:'blue',size:.9}]]},
  {id:'star-pebbles',name:'별똥별 낙하 + 떨어진 자리에서 튀는 돌멩이',base:'pixelfx-arcane-star-fall',frames:[14,18,20,22,25,28,32,37,44,56],add:[
    ['kit-rock-pebble',{delay:at(17),x:13},{motion:'rock.fling',tint:'violet',form:'cornered',size:.8,spread:.6}],['kit-rock-pebble',{delay:at(18),x:42},{motion:'rock.fling',tint:'violet',size:.8,spread:.5,seed:4}]]},
  {id:'slime-pebbles',name:'슬라임 + 내려앉을 때 튀어 가는 돌멩이',base:'pixelfx-critters-slime',frames:[30,40,42,44,46,48,50,53,56,58],add:[
    ['kit-rock-pebble',{under:true,delay:at(43)},{motion:'rock.skip',size:.7,spread:.6,life:.5}]]},
  {id:'rock-grounds',name:'세 배경 위의 깎은 바위와 튀는 돌멩이',base:null,grounds:GROUNDS,frames:[2,6,12,20,34],add:[
    ['kit-rock-hewn',{x:-120},{motion:'rock.heave',spread:.7}],['kit-rock-hewn',{x:-26},{motion:'rock.spall',tint:'brown',spread:.8}],['kit-rock-pebble',{x:112},{motion:'rock.fling',tint:'soil',form:'cornered',spread:.7}],
    ['kit-rock-hewn',{x:-120,y:52,duration:2},{motion:'loop',tint:'blue',size:.8}],['kit-rock-pebble',{x:34,y:52},{motion:'rock.skip'}],['kit-rock-pebble',{x:122,y:52,duration:2},{motion:'loop',tint:'violet'}]]},
  // ---- the lights that were left: two fireworks made of materials alone, a finished effect with each of the ways the new ones look and move, and all of them on three grounds
  {id:'light-only-palm',name:'재료만으로 만든 야자수 불꽃놀이',base:null,frames:[0,2,5,9,15,22,30,40,52,64],add:[
    ['kit-firework-comet',{},{motion:'firework.palm'}],['kit-glint-broad',{},{motion:'glint.flash',form:'thin',size:.8}],['kit-glint-star',{},{motion:'glint.burst',form:'solid',tint:'gold',spread:.7,amount:.6}]]},
  {id:'light-only-shell',name:'재료만으로 만든 두 겹 불꽃놀이',base:null,frames:[0,2,5,8,11,14,20,28,40,52],add:[
    ['kit-firework-comet',{},{motion:'firework.shell',tint:'pink',spread:1.2}],['kit-glint-broad',{},{motion:'glint.flash',form:'thin',tint:'pink'}],['kit-firework-comet',{delay:at(7)},{motion:'firework.shell',tint:'mint',spread:.6,amount:.5,seed:4}]]},
  {id:'level-comet',name:'레벨 상승 + 뒤에서 터지는 불꽃',base:'pixelfx-ui-level-up',frames:[12,20,26,32,38,44,52,60,70,80],add:[
    ['kit-firework-comet',{under:true,delay:at(18),x:-46,y:-86},{motion:'firework.shell',tint:'blue',spread:.6,amount:.6}],['kit-firework-comet',{under:true,delay:at(28),x:50,y:-96},{motion:'firework.shell',tint:'gold',spread:.6,amount:.6,seed:5}]]},
  {id:'smite-gather',name:'신성 강타 + 치기 전에 모여드는 빛줄기',base:'pixelfx-moves-holy-smite',frames:[2,5,8,11,14,17,20,24,30,38],add:[
    ['kit-glint-mote',{x:120,y:-108},{motion:'glint.gather',form:'tip',tint:'gold'}]]},
  {id:'hatch-halves',name:'부화 + 껍데기에서 떠오르는 빛',base:'pixelfx-spawn-egg-hatch',frames:[44,54,58,62,66,72,78,84,92,100],add:[
    ['kit-glint-mote',{delay:at(56)},{motion:'glint.rise',form:'halves',tint:'gold'}]]},
  {id:'parry-warmth',name:'튕겨내기 + 부딪친 자리의 온기',base:'pixelfx-impacts-parry',frames:[0,1,2,3,4,5,7,10,14,20],add:[
    ['kit-blow-warmth',{under:true,x:3,y:-22},{motion:'blow.flare',tint:'gold',turn:-90}]]},
  {id:'slam-warmth',name:'지면 강타 + 바닥에 남아 식는 온기',base:'pixelfx-impacts-ground-slam',frames:[2,4,6,9,13,18,24,30,38,48],add:[
    ['kit-blow-warmth',{under:true,delay:at(3)},{motion:'blow.linger',form:'floor',spread:1.8,life:1.6}]]},
  {id:'light-grounds',name:'세 배경 위의 늘어지는 불꽃 · 번지는 온기 · 새 꼬리와 빛살',base:null,grounds:GROUNDS,frames:[1,4,9,16,30],add:[
    ['kit-firework-comet',{x:-120},{motion:'firework.palm',spread:.7}],['kit-firework-comet',{x:-20},{motion:'firework.shell',tint:'violet',spread:.6,amount:.6}],['kit-glint-broad',{x:74},{motion:'glint.flash',form:'thin',size:.8,life:1.6}],
    ['kit-blow-warmth',{x:-124,y:74},{motion:'blow.flare',life:1.6}],['kit-blow-warmth',{x:-50,y:78},{motion:'blow.linger',form:'floor',spread:1.4,life:1.5}],['kit-blow-warmth',{x:10,y:70},{motion:'blow.flare',form:'wall',life:1.6}],
    ['kit-glint-mote',{x:70,y:66},{motion:'glint.gather',form:'tip',spread:.7}],['kit-glint-mote',{x:126,y:70},{motion:'glint.burst',form:'halves',tint:'pink',spread:.8,life:1.4}]]},
  // ---- the water that was left: the drop with a tail in works made of materials alone, on finished effects, and beside the other drops on three grounds
  {id:'water-only-surge',name:'재료만으로 만든 물 폭발',base:null,frames:[0,2,4,6,9,12,16,21,27,34],add:[
    ['kit-water-foam',{},{motion:'water.froth',spread:1.2}],['kit-water-ring',{},{motion:'water.spread',form:'swell',spread:1.4}],['kit-water-crown',{},{motion:'water.splash',size:1.3}],
    ['kit-water-drop',{},{motion:'water.burst',form:'pearl',size:2,spread:1.2}]]},
  {id:'water-only-spray',name:'재료만으로 만든 옆으로 뿜는 물',base:null,frames:[0,2,4,6,8,11,14,18,23,29],add:[
    ['kit-water-drop',{x:-90,y:30},{motion:'water.burst',form:'pearl',turn:60,spread:1.3,amount:1}],['kit-water-drop',{x:-90,y:30,delay:at(4)},{motion:'water.burst',form:'pearl',turn:50,spread:1,seed:5}],
    ['kit-water-ring',{under:true,x:-52,y:34,delay:at(6)},{motion:'water.spread',spread:1.1}]]},
  {id:'whirl-pearls',name:'소용돌이 + 가장자리에서 튀는 구슬',base:'pixelfx-water-whirlpool',frames:[0,3,6,9,12,16,20,25,30,36],add:[
    ['kit-water-drop',{x:-34,y:4,delay:at(2)},{motion:'water.burst',form:'pearl',size:1.4,spread:.7,turn:-35,land:0}],['kit-water-drop',{x:36,y:6,delay:at(10)},{motion:'water.burst',form:'pearl',size:1.4,spread:.7,turn:35,land:0,seed:4}]]},
  {id:'uppercut-pearls',name:'올려치기 + 젖은 바닥에서 따라 솟는 구슬',base:'pixelfx-melee-uppercut',frames:[0,2,4,6,8,10,13,16,20,26],add:[
    ['kit-water-drop',{under:true,x:16,y:-1,delay:at(1)},{motion:'water.burst',form:'pearl',size:1.8,spread:1.3,turn:20}]]},
  {id:'stomp-pearls',name:'대지 강타 + 얕은 물에서 튀는 구슬',base:'pixelfx-moves-earth-stomp',frames:[8,12,15,17,19,22,26,31,38,48],add:[
    ['kit-water-ring',{under:true,delay:at(15),x:110,y:2},{motion:'water.spread',form:'swell',spread:1.2}],['kit-water-drop',{delay:at(15),x:110,y:2},{motion:'water.burst',form:'pearl',size:1.8,spread:1.2}]]},
  {id:'pearl-grounds',name:'세 배경 위의 네 가지 물방울',base:null,grounds:GROUNDS,frames:[2,6,10,16,24],add:[
    ['kit-water-drop',{x:-120,y:-10},{motion:'water.burst',form:'clear',spread:.6}],['kit-water-drop',{x:-40,y:-10},{motion:'water.burst',form:'thick',spread:.6,tint:'acid'}],['kit-water-drop',{x:40,y:-10},{motion:'water.burst',form:'bright',spread:.6}],
    ['kit-water-drop',{x:120,y:-10},{motion:'water.burst',form:'pearl',spread:.6}],['kit-water-drop',{x:-110,y:90},{motion:'water.fall',form:'pearl',spread:.6,size:1.6}],['kit-water-drop',{x:-10,y:90},{motion:'water.burst',form:'pearl',spread:.7,size:2,tail:2}],
    ['kit-water-drop',{x:100,y:90},{motion:'water.burst',form:'pearl',spread:.7,tint:'blood',edge:1}]]},
  // ---- straight sparks and sand: two blows made of materials alone, three finished effects that had neither, the same work with the first and the other look, and all of it on three grounds
  {id:'flung-only-shell',name:'재료만으로 만든 모래밭 포탄',base:null,frames:[0,2,4,6,9,13,18,24,31,40],add:[
    ['kit-dust-roll',{},{motion:'dust.heave',tint:'sand',spread:1.1}],['kit-fire-grain',{},{motion:'blast.fireball',size:.8}],['kit-earth-crumb',{},{motion:'crumb.settle',form:'grit',spread:1.5}],
    ['kit-spark-streak',{},{motion:'spark.hop',form:'dart',spread:1.3}],['kit-glint-broad',{},{motion:'glint.flash',form:'thin'}]]},
  {id:'flung-only-anvil',name:'재료만으로 만든 모루 치기',base:null,frames:[0,1,2,4,6,8,11,14,18,22],add:[
    ['kit-blow-warmth',{},{motion:'blow.linger',form:'floor'}],['kit-spark-streak',{},{motion:'spark.hop',form:'dart',spread:1.2}],['kit-spark-streak',{delay:at(3)},{motion:'spark.hop',form:'dart',spread:.6,amount:.5,seed:4}],
    ['kit-glint-broad',{},{motion:'glint.flash',form:'thin',size:.8}]]},
  {id:'uppercut-sand',name:'올려치기 + 발밑에서 차올린 모래',base:'pixelfx-melee-uppercut',frames:[0,1,2,4,6,9,12,16,22,26],add:[
    ['kit-earth-crumb',{under:true,x:12,delay:at(1)},{motion:'crumb.settle',form:'grit',spread:.9}]]},
  {id:'parry-hop',name:'튕겨내기 + 바닥에서 되튀는 불티',base:'pixelfx-impacts-parry',frames:[0,1,2,3,5,7,10,13,17,21],add:[
    ['kit-spark-streak',{x:3,y:4,delay:at(1)},{motion:'spark.hop',form:'dart',spread:.8}]]},
  {id:'coil-hop',name:'전기 코일 + 발치에서 튀는 불티',base:'pixelfx-lightning-tesla-coil',frames:[3,6,9,12,15,18,22,27,33,40],add:[
    ['kit-spark-streak',{delay:at(5),x:-14,y:8},{motion:'spark.hop',form:'dart',tint:'blue',spread:.5,amount:.5}],['kit-spark-streak',{delay:at(17),x:16,y:8},{motion:'spark.hop',form:'dart',tint:'blue',spread:.5,amount:.5,seed:6}]]},
  {id:'flung-look-spark',name:'같은 작업의 얇아지는 선과 곧은 불티',base:null,plain:{form:'streak'},frames:[1,3,5,8,11,14,18,22],add:[
    ['kit-spark-streak',{x:-110},{motion:'spark.hop',form:'dart'}],['kit-spark-streak',{x:20},{motion:'sparks.fireball',form:'dart',spread:.7}],['kit-spark-streak',{x:124},{motion:'sparks.ground',form:'dart',spread:.5}]]},
  {id:'flung-look-sand',name:'같은 작업의 흙 알갱이와 모래 알갱이',base:null,plain:{form:'crumb'},frames:[1,4,8,12,17,23,30,38],add:[
    ['kit-earth-crumb',{x:-100},{motion:'crumb.settle',form:'grit'}],['kit-earth-crumb',{x:20},{motion:'crumb.settle',form:'grit',size:1}],['kit-earth-crumb',{x:124},{motion:'crumb.ground',form:'grit',spread:.5}]]},
  {id:'flung-grounds',name:'세 배경 위의 불티와 모래의 모양과 움직임',base:null,grounds:GROUNDS,frames:[2,6,11,17,25],add:[
    ['kit-spark-streak',{x:-120},{motion:'spark.hop',spread:.6}],['kit-spark-streak',{x:-30},{motion:'spark.hop',form:'dart',spread:.6}],['kit-spark-streak',{x:54},{motion:'spark.hop',form:'dart',spread:.5,size:2}],['kit-spark-streak',{x:124,y:10,duration:2},{motion:'loop',form:'dart',size:.8}],
    ['kit-earth-crumb',{x:-120,y:70},{motion:'crumb.settle'}],['kit-earth-crumb',{x:-30,y:70},{motion:'crumb.settle',form:'grit'}],['kit-earth-crumb',{x:54,y:70},{motion:'crumb.settle',form:'grit',size:1,spread:1.2}],['kit-earth-crumb',{x:124,y:70,duration:2},{motion:'loop',form:'grit'}]]},
  // ---- the ring of a blow, which is no material of the kit but a set of values of the ground ring: two blows made of materials alone, three finished effects that had none, the same work with the ring of the big blast in its place, and its
  // colours, halves and ways on three grounds. Its far half lies behind what stands in it and its near half before
  {id:'ring-only-blast',name:'재료만으로 만든 지면 폭발과 바닥 충격',base:null,frames:[0,1,2,3,5,7,9,12,15,22],add:[
    ['part-ring',{},{profile:'floor-v1',style:'뒤쪽 절반',radius:100,width:5}],['kit-dust-roll',{},{motion:'dust.heave',spread:.9}],['kit-fire-grain',{},{motion:'blast.fireball',size:.8}],['kit-spark-streak',{},{motion:'spark.hop',form:'dart',spread:1.2}],
    ['part-ring',{},{profile:'floor-v1',style:'앞쪽 절반',radius:100,width:5}]]},
  {id:'ring-only-stomp',name:'재료만으로 만든 발 구르기',base:null,frames:[0,1,2,3,5,7,9,12,15,20],add:[
    ['part-ring',{},{profile:'floor-v1',style:'뒤쪽 절반',color:'#ada6bd',radius:66,width:3,aspect:20}],['kit-dust-roll',{},{motion:'dust.heave',spread:.6,size:.7}],['kit-rock-pebble',{},{motion:'rock.skip',size:.8,spread:.8}],
    ['part-ring',{},{profile:'floor-v1',style:'앞쪽 절반',color:'#ada6bd',radius:66,width:3,aspect:20}]]},
  {id:'slime-ring',name:'슬라임 + 내려앉을 때 발밑을 도는 바닥 충격',base:'pixelfx-critters-slime',frames:[40,42,43,44,45,46,47,49,51,53],add:[
    ['part-ring',{under:true,delay:at(43),duration:.4},{profile:'floor-v1',style:'뒤쪽 절반',color:'#ada6bd',radius:62,width:3,aspect:18}],['part-ring',{delay:at(43),duration:.4},{profile:'floor-v1',style:'앞쪽 절반',color:'#ada6bd',radius:62,width:3,aspect:18}]]},
  {id:'hatch-ring',name:'부화 + 깨지는 순간의 금빛 바닥 충격',base:'pixelfx-spawn-egg-hatch',frames:[58,60,61,62,63,65,67,70,73,80],add:[
    ['part-ring',{under:true,delay:at(HATCH)},{profile:'floor-v1',style:'뒤쪽 절반',color:'#ffd25e',radius:56,width:3,aspect:20}],['part-ring',{delay:at(HATCH)},{profile:'floor-v1',style:'앞쪽 절반',color:'#ffd25e',radius:56,width:3,aspect:20}]]},
  {id:'uppercut-ring',name:'올려치기 + 디딘 발에서 퍼지는 바닥 충격',base:'pixelfx-melee-uppercut',frames:[0,1,2,3,4,6,8,10,13,18],add:[
    ['part-ring',{under:true,x:12,delay:at(1)},{profile:'floor-v1',style:'뒤쪽 절반',radius:60,width:3}],['part-ring',{x:12,delay:at(1)},{profile:'floor-v1',style:'앞쪽 절반',radius:60,width:3}]]},
  {id:'ring-look-blast',name:'같은 작업의 대폭발 고리와 바닥 충격',base:null,plain:{profile:'blast-v1'},frames:[0,1,2,4,6,9,12,14],add:[
    ['part-ring',{x:-84,y:-14},{profile:'floor-v1',radius:80,width:4}],['part-ring',{x:84,y:-14},{profile:'floor-v1',color:'#7cc0ff',radius:80,width:4}],['part-ring',{x:0,y:26},{profile:'floor-v1',color:'#ada6bd',radius:66,width:3,aspect:20}]]},
  {id:'ring-grounds',name:'세 배경 위의 바닥 충격 · 색과 절반, 겹친 고리',base:null,grounds:GROUNDS,frames:[1,3,6,9,13],add:[
    ['part-ring',{x:-96,y:-40},{profile:'floor-v1',radius:80,width:5}],['part-ring',{x:84,y:-40},{profile:'floor-v1',color:'#7cc0ff',radius:80,width:5}],
    ['part-ring',{x:-96,y:2},{profile:'floor-v1',color:'#ffd25e',radius:80,width:5}],['part-ring',{x:84,y:2},{profile:'floor-v1',color:'#a35cff',radius:80,width:5}],
    ['part-ring',{x:-96,y:44},{profile:'floor-v1',style:'뒤쪽 절반',radius:80,width:5}],['part-ring',{x:-96,y:62},{profile:'floor-v1',style:'앞쪽 절반',radius:80,width:5}],['part-ring',{x:84,y:52},{profile:'floor-v1',color:'#ada6bd',radius:80,width:5,count:2}]]},
  // The dust that is cut out of a depth: a wall that comes down and a small thundercloud of materials alone, laid over finished effects that have no such dust, beside the rolling dust, and its colours and movements on the three grounds.
  {id:'billow-only-collapse',name:'재료만으로 만든 돌벽 붕괴',base:null,frames:[0,2,4,7,10,15,21,28,36,46],add:[
    ['kit-billow-hewn',{},{motion:'dust.heave',tint:'earth',flash:0,spread:1.1}],['kit-rock-hewn',{},{motion:'rock.heave',tint:'brown'}],
    ['kit-billow-hewn',{delay:at(3)},{motion:'dust.press',tint:'earth',flash:0,size:1.1,spread:1.1}],['kit-earth-crumb',{},{motion:'crumb.settle',form:'grit',spread:1.2}]]},
  {id:'billow-only-thunderhead',name:'재료만으로 만든 작은 뇌운',base:null,frames:[0,10,19,20,21,22,24,26,32,44],add:[
    ['kit-volt-bolt',{delay:at(20),y:26},{motion:'volt.strike'}],['kit-billow-hewn',{y:-94,duration:2},{motion:'loop',tint:'storm',size:1.2}]]},
  {id:'quake-billow',name:'지진 + 갈라진 틈에서 솟는 깎은 먼지',base:'pixelfx-nature-quake',frames:[4,8,12,18,24,32,40,50,62,76],add:[
    ['kit-billow-hewn',{under:true,delay:at(6)},{motion:'dust.heave',flash:.6,size:.9,spread:1.1}]]},
  {id:'hands-billow',name:'그림자 손 + 발밑을 두르는 보랏빛 어둠',base:'pixelfx-shadow-grasping-hands',frames:[2,6,10,16,22,30,38,48,60,74],add:[
    ['kit-billow-hewn',{under:true,delay:at(4)},{motion:'dust.ring',tint:'void',side:'far',spread:1.1}],['kit-billow-hewn',{delay:at(4)},{motion:'dust.ring',tint:'void',side:'near',spread:1.1}]]},
  {id:'crash-billow',name:'부서지는 파도 + 부푼 포말',base:'pixelfx-water-wave-crash',frames:[20,28,36,40,44,50,56,64,74,86],add:[
    ['kit-billow-hewn',{under:true,delay:at(40),x:30},{motion:'dust.press',tint:'foam',flash:0}]]},
  {id:'billow-look-dust',name:'같은 움직임의 구르는 먼지와 깎은 먼지',base:null,frames:[1,4,8,14,22,30,40,52],add:[
    ['kit-dust-roll',{x:-92},{motion:'dust.heave',tint:'ash'}],['kit-billow-hewn',{x:92},{motion:'dust.heave',tint:'ash',flash:0}]]},
  {id:'billow-grounds',name:'세 배경 위의 깎은 먼지 · 여섯 색과 움직임',base:null,grounds:GROUNDS,frames:[2,7,14,24,40],add:[
    ['kit-billow-hewn',{x:-112,y:-46},{motion:'dust.heave'}],['kit-billow-hewn',{x:4,y:-46},{motion:'dust.press',tint:'earth',spread:.8}],['kit-billow-hewn',{x:120,y:-46,duration:2},{motion:'loop',tint:'storm'}],
    ['kit-billow-hewn',{x:-112,y:52},{motion:'fume.burst',tint:'void',size:.9}],['kit-billow-hewn',{x:4,y:52},{motion:'dust.ring',tint:'silver',spread:.9}],['kit-billow-hewn',{x:120,y:52},{motion:'dust.sink',tint:'foam'}]]},
  // The rhombus of the small stones: ice that breaks and an idol that comes down, of materials alone, laid over finished effects that have no such piece, beside the two stones and the splinter of ice, and its colours and movements on the three grounds.
  {id:'chip-only-icebreak',name:'재료만으로 만든 얼음 깨짐',base:null,frames:[0,1,2,4,7,10,15,22,32,44],add:[
    ['kit-ice-shard',{},{motion:'ice.shatter'}],['kit-rock-pebble',{},{motion:'rock.fling',form:'chip',tint:'ice',size:1.4}],['kit-ice-frost',{under:true},{}],['kit-glint-broad',{duration:at(8)},{}]]},
  {id:'chip-only-idol',name:'재료만으로 만든 석상 무너짐',base:null,frames:[0,2,4,7,10,15,21,28,40,54],add:[
    ['kit-rock-hewn',{},{motion:'rock.heave',tint:'grey',size:.8}],['kit-rock-pebble',{},{motion:'rock.fling',form:'chip',tint:'grey',size:1.5}],['kit-dust-roll',{under:true,delay:at(2)},{motion:'dust.heave',tint:'ash',size:.8}]]},
  {id:'icicle-chip',name:'고드름 낙하 + 부서져 튀는 마름모 조각',base:'pixelfx-ice-icicle-fall',frames:[24,28,30,32,34,37,41,46,54,62],add:[
    ['kit-rock-pebble',{delay:at(29),y:2},{motion:'rock.fling',form:'chip',tint:'ice',size:1.2,spread:.6,life:.6}]]},
  {id:'frozen-chip',name:'한기 + 얼음이 풀리며 깨지는 조각',base:'pixelfx-status-frozen',frames:[40,54,57,59,61,64,68,74,82,94],add:[
    ['kit-rock-pebble',{delay:at(57),y:8},{motion:'rock.fling',form:'chip',tint:'ice',size:1.3,spread:.7}]]},
  {id:'rage-chip',name:'분노 + 발밑에서 밀려나는 돌 조각',base:'pixelfx-status-rage',frames:[4,7,9,11,14,17,21,26,32,40],add:[
    ['kit-rock-pebble',{delay:at(6),y:6},{motion:'rock.skip',form:'chip',tint:'brown',size:1.2,spread:.6}]]},
  {id:'chip-look-forms',name:'같은 움직임의 세 모양과 얼음 부스러기의 마름모',base:null,frames:[2,5,9,14,20,30],add:[
    ['kit-rock-pebble',{x:-120},{motion:'rock.fling',tint:'ice',size:1.5,spread:.45}],['kit-rock-pebble',{x:-40},{motion:'rock.fling',form:'cornered',tint:'ice',size:1.5,spread:.45}],
    ['kit-rock-pebble',{x:40},{motion:'rock.fling',form:'chip',tint:'ice',size:1.5,spread:.45}],['kit-ice-splinter',{x:120},{motion:'ice.shatter',form:'kite',spread:.45}]]},
  {id:'chip-grounds',name:'세 배경 위의 마름모 조각 · 여섯 색과 움직임',base:null,grounds:GROUNDS,frames:[2,6,11,18,30],add:[
    ['kit-rock-pebble',{x:-104,y:-28},{motion:'rock.fling',form:'chip',tint:'ice',size:1.3,spread:.6}],['kit-rock-pebble',{x:0,y:-28},{motion:'rock.fling',form:'chip',tint:'violet',size:1.3,spread:.6}],['kit-rock-pebble',{x:104,y:-28},{motion:'rock.fling',form:'chip',tint:'brown',size:1.3,spread:.6}],
    ['kit-rock-pebble',{x:-104,y:32},{motion:'rock.skip',form:'chip',size:1.3,spread:.5}],['kit-rock-pebble',{x:0,y:32,duration:2},{motion:'loop',form:'chip',tint:'blue',size:1.3}],['kit-rock-pebble',{x:104,y:32},{motion:'rock.skip',form:'chip',tint:'soil',size:1.3,spread:.5}]]},
  // The round puffs, which are no material of their own: a rock that comes down and a hot thing that is put out, of materials and particle layers alone, laid over finished effects that have none, the piece of a finished
  // effect beside the layer whose numbers are open, and the three kinds on the three grounds.
  {id:'puffs-only-rockfall',name:'재료와 파티클만으로 만든 돌 떨어짐',base:null,frames:[0,2,4,7,10,14,19,26,35,46],add:[
    ['kit-rock-hewn',{},{motion:'rock.heave',tint:'brown',size:.7}],['kit-rock-pebble',{},{motion:'rock.skip',tint:'brown',size:1.2,spread:.7}],
    [grain('dust','발치의 먼지',...kicked({color:SOIL,count:22,speed:190,size:3,life:1})),{under:true}]]},
  {id:'puffs-only-quench',name:'재료와 파티클만으로 만든 불 꺼짐',base:null,frames:[0,2,4,7,11,16,23,32,42,54],add:[
    ['kit-water-crown',{},{motion:'water.splash',size:.7}],['kit-water-drop',{},{motion:'water.burst'}],
    [grain('vapour','피어나는 김',{color:MIST,count:40,speed:95,direction:-90,spread:170,size:3.5,life:1.3,gravity:-25}),{under:true}],
    [grain('smoke','남은 연기',{colorMode:'native',mode:'stream',duration:1.2,count:26,speed:60,direction:-90,spread:50,size:2.5,life:1.1,gravity:-25}),{under:true,delay:at(8)}]]},
  {id:'icicle-vapour',name:'고드름 낙하 + 부서진 자리의 김',base:'pixelfx-ice-icicle-fall',frames:[24,28,30,32,34,37,41,46,54,62],add:[
    [grain('vapour','부서진 자리의 김',{color:MIST,count:40,speed:130,direction:-90,spread:180,size:3.5,life:1,gravity:-25}),{delay:at(29),y:4,under:true}]]},
  {id:'uppercut-dust',name:'올려치기 + 발을 구른 먼지',base:'pixelfx-melee-uppercut',frames:[0,2,4,6,8,11,15,20,26,34],add:[
    [grain('dust','발을 구른 먼지',...kicked({color:SOIL,count:14,speed:140,size:2.5,life:.8})),{under:true,x:14}]]},
  {id:'puffs-ways',name:'효과의 먼지 조각과 파티클의 먼지 · 개수와 퍼짐',base:null,frames:[2,5,9,14,20,30],add:[
    ['extracted-quake-sim-dust',{x:-120},{}],[grain('dust','스무 개',{color:SOIL,count:20,speed:80,size:2.5}),{x:-24}],[grain('dust','예순 개',{color:SOIL,count:60,speed:80,size:2.5}),{x:48}],
    [grain('dust','위로만 멀리',{color:SOIL,count:20,speed:170,direction:-90,spread:140,size:2.5}),{x:120}]]},
  {id:'puffs-grounds',name:'세 배경 위의 먼지 · 김 · 연기',base:null,grounds:GROUNDS,frames:[2,6,11,18,30],add:[
    [grain('dust','먼지',{color:SOIL,count:44,speed:95,size:3}),{x:-64}],[grain('vapour','증기',{color:MIST,count:44,speed:95,size:3.5}),{x:0}],[grain('smoke','연기',{colorMode:'native',count:44,speed:95,size:3}),{x:64}]]},
  // The burnt floor: a blast and a bolt that leave one, of materials alone, laid under finished effects that have none, beside the three floors that were there, and in its colours and sizes on the three grounds.
  {id:'scorch-only-blast',name:'재료만으로 만든 폭발과 탄 바닥',base:null,frames:[0,1,3,6,10,16,26,40,58,82],add:[
    ['kit-floor-scorch',{under:true},{motion:'scorch.cool',size:1.2}],['kit-burn-fork',{},{motion:'burn.burst',size:.8}],['kit-spark-streak',{},{motion:'spark.hop',form:'dart'}],['kit-earth-crumb',{},{motion:'crumb.settle',form:'grit'}]]},
  {id:'scorch-only-bolt',name:'재료만으로 만든 벼락과 탄 바닥',base:null,frames:[0,2,3,4,6,10,18,30,46,70],add:[
    ['kit-floor-scorch',{under:true,delay:at(STRUCK)},{motion:'scorch.cool',spread:.7,life:.8}],['kit-volt-bolt',{},{motion:'volt.strike',spread:.8}],['kit-volt-arc',{delay:at(STRUCK)},{motion:'volt.run',spread:.6}],['kit-spark-streak',{delay:at(STRUCK)},{motion:'spark.hop',form:'dart',amount:.6}]]},
  {id:'ball-scorch',name:'구형 번개 + 벼락이 닿은 자리의 탄 바닥',base:'pixelfx-ball-lightning',frames:[56,61,62,64,68,74,82,92,102,114],add:[
    ['kit-floor-scorch',{under:true,delay:at(62),x:-4,y:1},{motion:'scorch.cool',spread:.45,life:.6}]]},
  {id:'star-scorch',name:'별똥별 낙하 + 큰 별이 남긴 보랏빛 탄 바닥',base:'pixelfx-arcane-star-fall',frames:[18,21,23,27,31,36,43,50,58,70],add:[
    ['kit-floor-scorch',{under:true,delay:at(21),x:-41},{motion:'scorch.cool',tint:'violet',spread:.35,life:.6}],['kit-floor-scorch',{under:true,delay:at(31),x:35,y:-1},{motion:'scorch.cool',tint:'violet',spread:.35,life:.6}],['kit-floor-scorch',{under:true,delay:at(43),x:25,y:-1},{motion:'scorch.cool',tint:'violet',spread:.35,life:.6}]]},
  {id:'scorch-ways',name:'한 재료의 네 바닥 · 패인 셋과 알알이 식는 하나',base:null,frames:[1,8,20,40,60,86],add:[
    ['kit-floor-scorch',{x:-64,y:-20},{motion:'scorch.ground'}],['kit-floor-scorch',{x:64,y:-20},{motion:'scorch.fireball'}],['kit-floor-scorch',{x:-64,y:20},{motion:'scorch.rocket'}],['kit-floor-scorch',{x:64,y:20},{motion:'scorch.cool'}]]},
  {id:'scorch-grounds',name:'세 배경 위의 탄 바닥 · 크기와 퍼짐, 양과 색',base:null,grounds:GROUNDS,frames:[1,10,26,48,76],add:[
    ['kit-floor-scorch',{x:-90,y:-24},{motion:'scorch.cool',size:.6}],['kit-floor-scorch',{x:0,y:-24},{motion:'scorch.cool'}],['kit-floor-scorch',{x:100,y:-24},{motion:'scorch.cool',size:2,spread:.7}],
    ['kit-floor-scorch',{x:-90,y:24},{motion:'scorch.cool',amount:.1}],['kit-floor-scorch',{x:0,y:24},{motion:'scorch.cool',tint:'blue'}],['kit-floor-scorch',{x:100,y:24},{motion:'scorch.cool',tint:'violet',life:.6}]]},
  // The cloud that carries its fire, and the later forms of the ball and the ember: a big blast and a mushroom of materials alone, a finished effect that gets one, the forms beside each other and three backgrounds.
  {id:'cloud-only-blast',name:'재료만으로 만든 큰 폭발 · 불 품은 구름과 불붙은 조각',base:null,frames:[0,2,5,9,14,20,28,40,56,76],add:[
    ['kit-floor-scorch',{under:true},{motion:'scorch.cool',size:1.4}],['kit-burn-cloud',{},{motion:'burn.roll',size:.8,spread:.8}],['kit-burn-puff',{},{motion:'burn.toss',form:'rimmed',spread:1.3}],['kit-burn-ember',{y:-20},{motion:'burn.waft',form:'chunk',amount:.5}]]},
  {id:'cloud-only-mushroom',name:'재료만으로 만든 버섯구름 · 기둥과 갓',base:null,frames:[0,4,9,16,24,34,46,60,74,86],add:[
    ['kit-burn-cloud',{under:true,delay:at(16)},{motion:'burn.stem',form:'cel',spread:.62,size:1.2}],['kit-burn-cloud',{},{motion:'burn.roll',form:'cel',spread:.6,size:1.1}],['kit-dust-roll',{},{motion:'dust.press',spread:1.3}]]},
  {id:'grenade-cloud',name:'소형 폭발 + 터진 자리에서 말려 오르는 불덩이와 튀는 조각',base:'pixelfx-explosions-grenade',frames:[46,51,54,58,63,69,77,88,102,120],add:[
    ['kit-burn-cloud',{delay:at(BLAST+2),x:32},{motion:'burn.roll',size:.8,spread:.6}],['kit-burn-puff',{delay:at(BLAST+2),x:32},{motion:'burn.toss',form:'rimmed',spread:1.4}]]},
  {id:'cloud-forms',name:'불방울 셋, 불씨 셋, 구름 둘 · 모양만 바꾼 것',base:null,frames:[2,8,16,26,40],add:[
    ['kit-burn-puff',{x:-120,y:-90},{motion:'burn.linger',size:1.6}],['kit-burn-puff',{x:0,y:-90},{motion:'burn.linger',form:'rimmed',size:1.6}],['kit-burn-puff',{x:120,y:-90},{motion:'burn.linger',form:'shred',size:1.6}],
    ['kit-burn-ember',{x:-120,y:10},{motion:'burn.waft',spread:.5}],['kit-burn-ember',{x:0,y:10},{motion:'burn.waft',form:'dot',spread:.5}],['kit-burn-ember',{x:120,y:10},{motion:'burn.waft',form:'chunk',spread:.5}],
    ['kit-burn-cloud',{x:-80,y:125,duration:2},{}],['kit-burn-cloud',{x:80,y:125,duration:2},{form:'cel'}]]},
  {id:'cloud-grounds',name:'세 배경 위의 불 품은 구름과 날아가는 조각 · 색과 크기',base:null,grounds:GROUNDS,frames:[3,10,20,34,54],add:[
    ['kit-burn-cloud',{x:-125,y:40},{motion:'burn.roll',size:.7,spread:.7}],['kit-burn-cloud',{x:-40,y:40},{motion:'burn.roll',form:'cel',size:.7,spread:.7,tint:'blue'}],['kit-burn-cloud',{x:32,y:40,duration:2},{motion:'burn.stem',spread:.8}],
    ['kit-burn-puff',{x:115,y:40},{motion:'burn.toss',form:'rimmed',spread:.7}],['kit-burn-puff',{x:115,y:-70},{motion:'burn.toss',form:'shred',tint:'violet',spread:.7}]]},
  // The lights that stayed pieces of the drawings they are from: a blast and a shot that are laid from them and from materials, a healing that had no light on its floor, and three backgrounds.
  {id:'lights-only-blast',name:'효과 조각과 재료로 만든 폭발 · 섬광 돔과 바닥에 깔린 빛',base:null,frames:[0,1,2,3,5,8,14,24,40,60],add:[
    ['extracted-barrel-explosion-pool',{under:true},{}],['extracted-big-explosion-dome',{scale:.6},{}],['kit-burn-cloud',{delay:at(1)},{motion:'burn.roll'}],['kit-stone-chip',{delay:at(1)},{motion:'stones.fireball',spread:.8}]]},
  {id:'lights-only-shot',name:'효과 조각과 재료로 만든 발사 · 총구의 순간광과 뿜긴 연기',base:null,frames:[0,1,2,3,4,6,9,13,18,26],add:[
    ['kit-fume-cloud',{delay:at(1)},{motion:'fume.shove',size:.7,spread:.7}],['extracted-muzzle-shotgun-flash',{y:26},{}],['kit-blow-spark',{delay:at(1),x:14},{motion:'blow.ahead',spread:.8}]]},
  {id:'heal-floor-light',name:'치유 + 초록으로 바꿔 끼운 바닥광',base:'pixelfx-holy-heal',frames:[0,8,16,24,32,40,48,56,64,72],add:[
    ['extracted-flame-pillar-floor-light',{under:true,scale:1.2},{color:'#7dff9a',speed:2}]]},
  {id:'lights-grounds',name:'세 배경 위의 바닥에 깔린 빛, 섬광 돔, 총구의 순간광 · 색과 크기',base:null,grounds:GROUNDS,frames:[0,1,2,5,9,16],add:[
    ['extracted-grenade-pool',{x:-110,y:60,scale:.6},{}],['extracted-grenade-pool',{y:60,scale:.6},{color:'#8fc8ff'}],['extracted-fire-tornado-floor-light',{x:110,y:60},{}],
    ['extracted-dirt-explosion-dome',{x:-110,scale:1.5},{}],['extracted-big-explosion-dome',{scale:.55},{}],['extracted-big-explosion-dome',{x:110,scale:.55},{color:'#8fc8ff'}],
    ['extracted-muzzle-pistol-flash',{x:-125,y:-50},{}],['extracted-muzzle-shotgun-flash',{x:-45,y:-50},{}],['extracted-muzzle-smg-flash',{x:35,y:-50},{}],['extracted-cannonball-flash',{x:95,y:-60},{}]]},
  // What a weapon and a bolt leave on their way are pieces as well. A blow and a strike of lightning that are laid from them and from materials, a wave of frost that got the way of a spear, and three backgrounds.
  {id:'marks-only-blow',name:'효과 조각과 재료로 만든 대검 내려치기 · 지나간 자국과 길의 점',base:null,frames:[0,1,2,3,4,6,8,11,15,20],add:[
    ['kit-dust-roll',{under:true,delay:at(3),x:30},{motion:'dust.press',spread:.7}],['extracted-heavy-cleave-trace',{delay:at(6)},{}],['extracted-heavy-cleave-arc',{},{}],['kit-blow-spark',{delay:at(3),x:34},{motion:'blow.ahead',spread:.8}]]},
  {id:'marks-only-bolt',name:'효과 조각과 재료로 만든 벼락 · 줄기가 지나간 길이 식는 선',base:null,frames:[0,2,6,8,14,18,22,27,32,37],add:[
    ['kit-floor-scorch',{under:true},{motion:'scorch.cool',spread:.5,life:.6}],['extracted-lightning-strike-bolt',{},{}],['extracted-lightning-strike-cooling',{delay:at(22)},{}],['kit-volt-arc',{delay:at(1)},{motion:'volt.run',spread:.5}]]},
  {id:'nova-spear-mark',name:'서리 파동 + 얼음빛으로 바꿔 끼운 창 휩쓸기 자국',base:'pixelfx-ice-frost-nova',frames:[0,1,3,5,7,9,12,16,24,40],add:[
    ['extracted-spear-sweep-slash',{},{palette:['#0d2b57','#1a4c8f','#2f78c8','#58a6f2','#8fd0ff','#c9ecff','#ffffff']}]]},
  {id:'marks-grounds',name:'세 배경 위의 무기 자국과 번개가 지나간 선 · 색과 크기',base:null,grounds:GROUNDS,frames:[1,3,5,7,9,12],add:[
    ['extracted-hammer-smash-smear',{x:-120,y:10},{}],['extracted-hammer-smash-smear',{x:-70,y:10,scale:.6},{color:'#ffd27a'}],['extracted-heavy-cleave-arc',{x:-15,y:10},{}],['extracted-heavy-cleave-trace',{x:55,y:10},{}],
    ['extracted-spear-sweep-slash',{x:-90,y:60},{}],['extracted-spear-sweep-slash',{x:30,y:60,scale:.7},{color:'#ff9ad0'}],['extracted-chain-lightning-trace',{x:-128,y:100},{}],['extracted-chain-lightning-trace',{x:20,y:100},{color:'#7dff9a'}],
    ['extracted-lightning-strike-cooling',{x:125,y:60,scale:.6},{}]]},
  // Drops of tar: a portal and a pool of poison they were not in, a pool that is laid from materials alone, and three backgrounds. And what melting ice has in it, on a crystal that did not melt.
  {id:'portal-tar',name:'소환문 + 열리며 튀어 오르는 그림자 방울',base:'pixelfx-spawn-spawn-portal',frames:[36,43,45,48,51,54,58,62,68,76],add:[
    ['kit-tar-drop',{delay:at(43)},{motion:'tar.leap',size:2,spread:1.6}]]},
  {id:'puddle-tar',name:'독 웅덩이 + 끊임없이 튀는 걸쭉한 방울',base:'pixelfx-nature-toxic-puddle',frames:[0,6,12,18,24,30,36,42,48,54],add:[
    ['kit-tar-drop',{duration:4},{motion:'loop',tint:'acid'}]]},
  {id:'tar-only-pool',name:'재료만으로 만든 그림자 웅덩이 · 끓는 방울과 떨어지는 방울',base:null,frames:[0,6,12,18,24,30,36,42,48,56],add:[
    ['kit-glyph-ring',{under:true,duration:2},{motion:'loop',tint:'violet',form:'broken',size:.6}],['kit-tar-drop',{duration:2},{motion:'loop',size:2}],['kit-tar-drop',{y:-72},{motion:'tar.wring',form:'tailed',size:2}]]},
  {id:'tar-grounds',name:'세 배경 위의 그림자 방울 · 두 모양과 색',base:null,grounds:GROUNDS,frames:[3,8,14,20,28],add:[
    ['kit-tar-drop',{x:-70,y:36},{motion:'tar.leap',size:2}],['kit-tar-drop',{x:36,y:36},{motion:'tar.leap',form:'tailed',size:2}],['kit-tar-drop',{x:96,y:-36},{motion:'tar.wring',size:2}],['kit-tar-drop',{x:122,y:-36},{motion:'tar.wring',form:'tailed',size:2}],
    ['kit-tar-drop',{x:-70,y:-22},{motion:'tar.leap',tint:'acid',spread:.7}],['kit-tar-drop',{x:36,y:-22},{motion:'tar.leap',tint:'blood',form:'tailed',spread:.7}]]},
  {id:'crystal-melts',name:'얼음 결정 + 맺혔다가 떨어지는 물방울과 옅어지는 작은 십자 빛',base:'pixelfx-ice-ice-crystal',frames:[8,16,24,30,36,42,48,54,60,68],add:[
    ['kit-water-drop',{under:true,delay:at(10),x:-2},{motion:'water.fall',form:'pearl',size:1,spread:.6}],['kit-water-drop',{under:true,delay:at(38),x:3},{motion:'water.fall',form:'pearl',size:1,spread:.6}],['kit-glint-star',{delay:at(20),y:-8},{motion:'glint.sift',tint:'blue',spread:.5,size:1.4}]]}
];
/** The work before and after: the layer of the finished effect is the same in both, and so is every layer with `plain` but for that one setting. */
export function build(example){
  const after=compose(example);
  return {before:example.plain?compose({...example,add:example.add.map(([effect,where,changes])=>[effect,where,{...changes,...example.plain}])}):compose({...example,add:[]}),after};
}
// Those up to this one were published before a new layer had room for every seed (see `margin` in src/effects/kit-materials.js). They stay the
// works they were. Later four materials got more room still, and those up to the second one have these with the word they had before.
// Whatever is added behind it is made of layers as they are added now.
const upTo=last=>new Set(examples.slice(0,examples.findIndex(e=>e.id===last)+1).map(e=>e.id)),published=upTo('loot-grounds'),second=upTo('crystal-melts');
const HAD={'kit-glint-cross':'full','kit-glint-star':'full','kit-glint-mote':'full','kit-fire-ball':undefined};
function compose({id,name,base,add}){
  let after={...createLayerDocument(),id:'shared-'+id,name};
  if(base)after=addEffect(after,base,'impact').document;
  for(const [effect,{x=0,y=0,delay=0,duration,under,scale,turn},changes] of add){
    // what is no material is a particle layer
    const next=typeof effect==='string'?placeChoice(after,{type:'add',stage:'impact'},{effect,changes}):placeSource(after,effect,'impact'),cue=next.document.cues.find(c=>c.id===next.cueId);
    Object.assign(cue,{offsetX:x,offsetY:y,delay,duration:duration??cue.duration});
    if(scale||turn)cue.placement={...defaultPlacement,...cue.placement,...scale&&{scale},...turn&&{rotation:turn}};
    if(published.has(id))setMargin(cue.options);
    else if(second.has(id)&&Object.hasOwn(HAD,effect))setMargin(cue.options,HAD[effect]);
    if(under)next.document.cues.sort((a,b)=>(b===cue)-(a===cue));
    after=next.document;
  }
  return after;
}

// Some of the first sheets show a piece of the scene that was chosen by hand and holds everything. What is new has no `view`.
const measured=new Map();
/** What a sheet shows of the scene, [left, top, width, height] from its middle: every cell of its pictures that is another than the ground, even by the last of a glow, and four cells of ground round all that has a colour. */
export function viewOf(example){
  if(example.view)return example.view;
  let view=measured.get(example.id);if(view)return view;
  const colour=[-8,-8,8,8],all=[0,0,0,0],{before,after}=build(example),reach=(box,x,y)=>{box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],y);box[2]=Math.max(box[2],x+1);box[3]=Math.max(box[3],y+1);};
  for(const doc of example.base||example.plain?[before,after]:[after]){
    const {recipe,scenario}=compileGuidedDocument(doc),show=prepareRecipePreview(recipe);
    for(const n of example.frames){
      const time=(n+.5)/30;if(time>scenario.duration)continue;
      for(const background of [null,...groundsOf(example)]){
        const {rgba,width,height}=show(scenario.id,time,{...recipe.preview,background,pass:'composite'}),rest=background&&rgb(background);
        for(let i=0;i<rgba.length;i+=4)if(rest?differs(rgba,i,rest):rgba[i+3]>8)reach(rest?all:colour,(i>>2)%width-width/2,Math.floor((i>>2)/width)-height/2);
      }
    }
  }
  const [l,t]=[0,1].map(i=>Math.min(colour[i]-4,all[i])),[r,b]=[2,3].map(i=>Math.max(colour[i]+4,all[i]));
  view=[l,t,r-l,b-t];measured.set(example.id,view);return view;
}
const groundsOf=example=>example.grounds??[GROUNDS[0]],rgb=ground=>ground.match(/\w\w/g).map(v=>parseInt(v,16)),differs=(rgba,i,rest)=>rgba[i]!==rest[0]||rgba[i+1]!==rest[1]||rgba[i+2]!==rest[2];
/** The pictures of a sheet. One that does not hold all that is drawn is an error, whoever chose what it shows. */
export function pictures(doc,example,background=GROUNDS[0]){
  const [x,y,w,h]=viewOf(example),{frames}=example,{recipe,scenario}=compileGuidedDocument(doc),show=prepareRecipePreview(recipe);
  return frames.map(n=>{
    const out=new Uint8ClampedArray(w*h*4),time=(n+.5)/30,rest=[...rgb(background),255];
    for(let i=0;i<out.length;i+=4)out.set(rest,i);
    if(time>scenario.duration)return out;
    const {rgba,width,height}=show(scenario.id,time,{...recipe.preview,background,pass:'composite'});
    const left=width/2+x,top=height/2+y;
    for(let i=0;i<rgba.length;i+=4){
      const col=(i>>2)%width-left,row=Math.floor((i>>2)/width)-top;
      if((col<0||row<0||col>=w||row>=h)&&differs(rgba,i,rest))throw Error(example.id+', frame '+n+': the sheet does not hold '+[col+x,row+y]);
    }
    for(let row=0;row<h;row++){const from=((top+row)*width+left)*4;out.set(rgba.subarray(from,from+w*4),row*w*4);}
    return out;
  });
}
function sheet(rows,[,,w,h]){
  const gap=4,W=rows[0].length*(w+gap)-gap,H=rows.length*(h+gap)-gap,out=new Uint8ClampedArray(W*H*4).fill(255);
  rows.forEach((row,r)=>row.forEach((cells,c)=>{for(let y=0;y<h;y++)out.set(cells.subarray(y*w*4,(y+1)*w*4),((r*(h+gap)+y)*W+c*(w+gap))*4);}));
  return Buffer.concat(pngParts(W,H,deflateSync(pngScanlines(W,H,out))).flat(9).map(p=>Buffer.from(p.buffer??p,p.byteOffset??0,p.byteLength??p.length)));
}

/** A work that was saved before a setting came to a material has it at its usual value once it is opened. Such a file stays as it was saved. */
function saysTheSame(kept,data){try{return isDeepStrictEqual(...[kept,data].map(text=>parseGuidedDocument(text.toString('utf8'))));}catch{return false;}}

if(process.argv[1]?.endsWith('examples.mjs')){
  const check=process.argv.includes('--check'),names=process.argv.slice(2).filter(a=>a!=='--check'),asked=examples.filter(e=>!names.length||names.some(n=>e.id.includes(n)));let old=0;
  mkdirSync(folder,{recursive:true});
  for(const example of asked){
    const {before,after}=build(example);
    for(const [file,data] of [[example.id+'.guided.json',Buffer.from(serializeGuidedDocument(after)+'\n')],
      [example.id+'.png',sheet(groundsOf(example).flatMap(ground=>[...(example.base||example.plain?[pictures(before,example,ground)]:[]),pictures(after,example,ground)]),viewOf(example))]]){
      let kept=null;try{kept=readFileSync(new URL(file,folder));}catch{}
      if(kept?.equals(data)||kept&&file.endsWith('.json')&&saysTheSame(kept,data))continue;
      old++;if(check)console.error('out of date:',file);else writeFileSync(new URL(file,folder),data);
    }
  }
  console.log(asked.length+' examples, '+old+(check?' files out of date':' files written'));
  if(check&&old)process.exitCode=1;
}
