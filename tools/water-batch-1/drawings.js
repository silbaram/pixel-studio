// The first five of the water for the comparison page, the measurements and the tests: the wave
// that breaks and its foam, the column of the geyser, the jet that springs back after a splash and
// the stream of the water jet. All five are looked at under the same conditions, the original
// beside the new drawing and beside the picture without that layer. The wave and the stream are
// confirmed, the others are not. The last one is the two of the wave together, which is confirmed as
// a complete effect while the foam by itself is not.
import {createBundlePlayer} from '../../src/effects/material-parts/bundle.js';
import {counts as counted} from '../ice-second/drawings.js';
import {seen} from '../ice-batch-1/drawings.js';
import {picture,smokeDrawings} from '../impact-smoke/drawings.js';
export {area,backs,edges,mass,picture,packed,reach} from '../impact-smoke/drawings.js';
export {lump,white} from '../ice-second/drawings.js';
export {seen};

export const forms=['original','candidate','hidden'];
export const called={original:'원본',candidate:'검토판',hidden:'이 재료를 숨긴 그림'};
// The first seed is the default of the effect. `spans` are where the layer has something, `loop` one
// that repeats, `air` one that is not on the floor, and `parts` what the measurements tell apart.
// `tab` is its button: the wave is there three times, with a layer each and with both.
const crash={source:'water/wave-crash',name:'부서지는 파도',length:96,seeds:[6,17,5,53,1,11]};
const effect=(from,layer,edition,noun,title,more)=>({...from,tab:more.name??from.name,layer,edition,noun,title,...more,hit:more.spans[0][0]-1,last:more.spans.at(-1)[1],alone:noun+'만 · 단독 재료',
  kinds:{smoke:'extracted-'+from.source.split('/')[1]+'-'+layer,whole:'pixelfx-water-'+from.source.split('/')[1]}});
const shape={first:30,shown:[8,16,22,26,30,35,37,39,41,44,50,60],spans:[[1,92]],parts:{'밀려올 때':[1,18],'말려 떨어질 때':[19,35],'무너질 때':[36,46],'가라앉을 때':[47,92]}};
const burst={first:44,shown:[37,38,39,41,44,48,52,56,62,70],spans:[[36,86]],parts:{'부서진 직후':[36,41],'솟는 동안':[42,55],'내려앉을 때':[56,86]}};
export const effects={
  wave:effect(crash,'body','hollow-wave','파도 몸통','속이 파여 말리는 파도',{confirmed:true,tab:'부서지는 파도 · 몸통',...shape}),
  foam:effect(crash,'billow','torn-foam','파도 거품','뜯겨 넘어가는 거품',{tab:'부서지는 파도 · 거품',...burst}),
  column:effect({source:'water/geyser',name:'간헐천',length:150,seeds:[4,17,5,53,1,11]},'column','surging-column','물기둥','갈래로 치솟는 물기둥',
    {first:50,shown:[35,37,40,46,55,65,78,84,88,92,95,98],spans:[[35,98]],parts:{'솟을 때':[35,43],'버티는 동안':[44,77],'꺼질 때':[78,98]}}),
  spring:effect({source:'water/splash',name:'물 튀김',length:75,seeds:[3,17,5,53,1,11]},'jet','necked-jet','솟는 물줄기','목이 잘록한 솟는 물줄기',
    {first:18,shown:[14,15,16,17,18,19,20,21,22,23,24,25],spans:[[14,26]],parts:{'솟을 때':[14,18],'내려앉을 때':[19,26]}}),
  stream:effect({source:'water/water-jet',name:'물 분사',length:30,seeds:[3,17,5,53,1,11]},'pixels','frayed-stream','물줄기','끝이 갈라지는 물줄기',
    {confirmed:true,first:8,loop:true,air:'축',shown:[0,3,8,11,14,17,21,25,28,29],spans:[[0,29]],parts:{'한 바퀴':[0,29]}}),
  // Both of the wave. `whole` says what is on both sides.
  both:effect(crash,'billow','torn-foam','파도 거품','뜯겨 넘어가는 거품',{name:'부서지는 파도 · 둘 함께',confirmed:'whole',...burst,together:'hollow-wave',beside:[{layer:'body',edition:'hollow-wave'}],
    whole:{original:'hollow-wave',candidate:'hollow-wave-torn-foam',label:'확정된 파도 몸통'}})
};
const own=smokeDrawings(effects,()=>0);
export const {layerId,cue:waterCue,bundle:waterBundle,layersDocument}=own;
const layered=(name,seed,form,without)=>{
  const all=waterBundle(name,seed,form);
  return createBundlePlayer(without?{...all,layers:all.layers.filter(l=>l.id!==layerId(name))}:all);
};
export function waterDrawing(name,kind,seed,form='original'){
  if(form!=='hidden')return own.drawing(name,kind,seed,form);
  const base=own.drawing(name,kind,seed,'original');
  if(kind==='smoke')return {...base,read:n=>{const {w,h}=base.read(n);return {w,h,color:new Uint32Array(w*h),light:new Uint32Array(w*h)};}};
  // The picture of the complete effect, and wherever its layers without this one are another cell
  // than all of them together, that cell. No file holds this, so the page offers none of it.
  const full=layered(name,seed,'original'),left=layered(name,seed,'original',true);
  return {...base,read:n=>{
    const f=base.read(n),out={w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()},a=full.render(n),b=left.render(n);
    for(let v=0,i=0;v<b.h;v++)for(let u=0;u<b.w;u++,i++){
      const x=u+b.ox+base.x,y=v+b.oy+base.y;
      if(x<0||y<0||x>=f.w||y>=f.h)continue;
      for(const key of ['color','light'])if(a[key][i]!==b[key][i])out[key][y*f.w+x]=b[key][i];
    }
    return out;
  }};
}
// The name under which the checks of all these pages look for it.
export {waterDrawing as impactDrawing};

// The whole effect as its layers draw it, and the same without the one that is new.
export function around(name,seed,form){
  const full=layered(name,seed,form),left=layered(name,seed,form,true);
  return n=>({whole:full.render(n),rest:left.render(n)});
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
