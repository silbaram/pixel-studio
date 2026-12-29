// The first of the fields of energy for the comparison page, the measurements and the tests: the
// dark ball that is pressed together, the guard that takes a blow, the flying disc and what rises
// off the pad. All four are looked at under the same conditions, the original beside the new
// drawing and beside the picture without that layer. The guard is confirmed, and what rises off the
// pad is as a complete effect. The others are not. No other layer of these effects has a version.
import {compileProject,renderProject} from '../../src/core/runtime.js';
import {createBundlePlayer} from '../../src/effects/material-parts/bundle.js';
import {energyCalls} from '../../src/effects/material-parts/energy-forms.js';
import {counts as counted} from '../ice-second/drawings.js';
import {seen} from '../ice-batch-1/drawings.js';
import {picture,smokeDrawings} from '../impact-smoke/drawings.js';
export {area,backs,edges,mass,picture,packed,reach} from '../impact-smoke/drawings.js';
export {lump,white} from '../ice-second/drawings.js';
export {seen};

export const forms=['original','candidate','hidden'];
export const called={original:'원본',candidate:'검토판',hidden:'이 재료를 숨긴 그림'};
// The first seed is the default of the effect. `spans` are the frames on which the original has
// something, over all seeds, and `parts` what the measurements tell apart. `tab` is the button.
const effect=(source,name,length,seeds,layer,edition,noun,title,[first,last],parts,more)=>({source,name,length,seeds,layer,edition,noun,title,spans:[[first,last]],parts,...more,hit:0,last,alone:noun+'만 · 단독 재료',
  kinds:{smoke:'extracted-'+source.split('/')[1]+'-'+layer,whole:'pixelfx-'+source.replace('/','-')}});
export const effects={
  fold:effect('explosions/implosion','내파',50,[2,17,5,53,1,11],'solid','folded-void','어두운 구','접히며 눌리는 어두운 장',[0,31],{'무너지는 동안':[0,23],'멈췄다 터질 때':[24,31]},{tab:'압축 · 내파',first:12,shown:[2,6,10,14,17,20,22,26,31]}),
  shell:effect('impacts/shield-block','방어막 충돌',33,[12,17,5,53,1,11],'dome','bent-shell','막','눌려 휘는 방어막',[0,25],{'맞는 순간':[0,3],'울릴 때':[4,14],'꺼질 때':[15,25]},{confirmed:true,tab:'방어 · 방어막 충돌',first:4,shown:[0,2,4,6,9,12,15,18,21,24]}),
  disc:effect('projectiles/energy-disc','에너지 원반',15,[5,17,53,1,11,3],'paint','wound-disc','원반','휘감아 도는 원반',[0,14],{'도는 동안':[0,14]},{tab:'순환 · 에너지 원반',first:3,shown:[0,1,2,3,5,7,9,11,13]}),
  veil:effect('scifi/teleporter-pad','전송 발판',72,[26,17,5,53,1,11],'pixels','risen-veil','빛기둥과 고리','걷혀 오르는 빛 막',[0,71],{'오르는 동안':[0,71]},{confirmed:'whole',tab:'상승 · 전송 발판',first:8,shown:[0,4,8,12,16,24,36,48,60]})
};
const own=smokeDrawings(effects,()=>0);
export const {layerId,cue:energyCue}=own;
// In the editor the original of some layers starts with a correction that fills gaps of one cell. The
// complete effects have none, so the layers here have none either.
export const energyBundle=(name,seed,form='original')=>{
  const all=own.bundle(name,seed,form==='candidate'?form:'original');
  return {...all,layers:all.layers.map(({quality,...layer})=>layer).filter(l=>form!=='hidden'||l.id!==layerId(name))};
};
export function energyDrawing(name,kind,seed,form='original'){
  if(form!=='hidden')return own.drawing(name,kind,seed,form);
  const base=own.drawing(name,kind,seed,'original');
  if(kind==='smoke')return {...base,read:n=>{const {w,h}=base.read(n);return {w,h,color:new Uint32Array(w*h),light:new Uint32Array(w*h)};}};
  // The disc: the complete effect itself, with the only call of this layer passed over. A run of its
  // layers lays the dither of its speed lines from another point and is up to three cells off.
  if(name==='disc'){
    const project={...base.project,source:energyCalls[layerId(name)][2].reduce((text,[from,to])=>text.replace(from,()=>to.replaceAll('OFFER(','(()=>true)(')),base.project.source)},compiled=compileProject(project);
    return {...base,project,read:n=>renderProject(project,n/30,{compiled,planesOnly:true}).frame};
  }
  // The others: every other layer in one run, in the order of the original. With all layers such a
  // run is the complete effect cell by cell in these three, which the tests hold, so what is missing
  // here is this layer alone. Their calls cannot be passed over: the same lines draw the light, and
  // the layer of the pad has more than the veil. The editor stacks its layers one by one and would
  // get another picture, so no file is offered for any of the four.
  const player=createBundlePlayer(energyBundle(name,seed,'hidden')),{w,h}=base.read(0);
  return {...base,read:n=>{
    const f=player.render(n),color=new Uint32Array(w*h),light=new Uint32Array(w*h),dx=f.ox+base.x,dy=f.oy+base.y;
    for(let y=0;y<f.h;y++)for(let x=0;x<f.w;x++){
      const X=x+dx,Y=y+dy;
      if(X<0||Y<0||X>=w||Y>=h)continue;
      color[Y*w+X]=f.color[y*f.w+x];
      light[Y*w+X]=f.light[y*f.w+x];
    }
    return {w,h,color,light};
  }};
}
// The name under which the checks of all these pages look for it.
export {energyDrawing as impactDrawing};

// The whole effect and the same without the layer: the two pictures the page shows, cell by cell at
// the same place.
export function around(name,seed,form){
  const full=energyDrawing(name,'whole',seed,form),left=energyDrawing(name,'whole',seed,'hidden');
  return n=>{const {w,h,color,light}=full.read(n);return {whole:{w,h,color:color.slice(),light:light.slice()},rest:left.read(n)};};
}
const plain=f=>({...f,light:new Uint32Array(f.light.length)});
// What the page and the measurements count: the layer on its own, and what of it can be told from
// the picture behind it in the whole effect, with the light and without.
export const counts=counted;
export const told=({whole,rest})=>({dark:seen(whole,'dark',rest),bright:seen(whole,'bright',rest),darkOff:seen(plain(whole),'dark',plain(rest)),brightOff:seen(plain(whole),'bright',plain(rest))});
// How many cells change from one frame to the next by so much that the eye can follow it.
export function moved(f,before,back='dark',by=48){
  const a=picture(plain(f),back),b=picture(plain(before),back);
  let n=0;
  for(let i=0;i<a.length;i+=4)n+=[0,1,2].some(k=>Math.abs(a[i+k]-b[i+k])>=by);
  return n;
}
