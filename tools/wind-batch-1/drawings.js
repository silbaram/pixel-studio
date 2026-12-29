// The first of the wind for the comparison page, the measurements and the tests: the dust at the
// foot of the tornado and the cloud on top of it, the air that sweeps round the feet in the leaf
// storm and the bands of the blizzard. All four are looked at under the same conditions, the
// original beside the new drawing and beside the picture without that layer. The air of the leaf
// storm and the bands are confirmed, the two of the tornado are not. Two more pages put a version
// beside another one: the two of the tornado together, and the bands with the snow that is
// confirmed. `apart` says that both of these are confirmed while no list offers the complete effect
// with both.
import {createBundlePlayer} from '../../src/effects/material-parts/bundle.js';
import {counts as counted} from '../ice-second/drawings.js';
import {seen} from '../ice-batch-1/drawings.js';
import {picture,smokeDrawings} from '../impact-smoke/drawings.js';
export {area,backs,edges,mass,picture,packed,reach} from '../impact-smoke/drawings.js';
export {lump,white} from '../ice-second/drawings.js';
export {seen};

export const forms=['original','candidate','hidden'];
export const called={original:'원본',candidate:'검토판',hidden:'이 재료를 숨긴 그림'};
// The first seed is the default of the effect. All of them go round, so a layer has something on
// every frame. `tab` is its button: the tornado is there three times, the blizzard twice.
const tornado={source:'nature/tornado',name:'회오리바람',length:60,seeds:[4,17,5,53,1,11]};
const leaves={source:'nature/leaf-storm',name:'나뭇잎 폭풍',length:72,seeds:[5,17,53,1,11,3]};
const blizzard={source:'ice/blizzard-vortex',name:'눈보라 소용돌이',length:60,seeds:[17,53,5,1,11,3]};
const effect=(from,layer,edition,noun,title,more)=>({...from,tab:more.name??from.name,layer,edition,noun,title,loop:true,spans:[[0,from.length-1]],parts:{'한 바퀴':[0,from.length-1]},...more,hit:0,last:from.length-1,alone:noun+'만 · 단독 재료',
  kinds:{smoke:'extracted-'+from.source.split('/')[1]+'-'+layer,whole:'pixelfx-'+from.source.replace('/','-')}});
const round={first:20,shown:[0,8,16,24,32,37,45,52,58,59]};
export const effects={
  dust:effect(tornado,'solid','swept-skirt','흙먼지','발치에 쓸려 도는 흙먼지',{tab:'회오리바람 · 흙먼지',...round}),
  cloud:effect(tornado,'crown','coiled-cloud','윗구름','감겨 드는 구름 띠',{tab:'회오리바람 · 윗구름',...round}),
  // Both of the tornado. `whole` says what is on both sides.
  twister:effect(tornado,'crown','coiled-cloud','윗구름','감겨 드는 구름 띠',{name:'회오리바람 · 둘 함께',...round,together:'swept-skirt',beside:[{layer:'solid',edition:'swept-skirt'}],
    whole:{original:'swept-skirt',candidate:'swept-skirt-coiled-cloud',label:'흙먼지 검토판'}}),
  eddy:effect(leaves,'swirl','floor-eddy','발밑 바람','발밑을 쓸고 도는 바람',{confirmed:true,first:20,shown:[0,6,12,20,30,40,45,60,70,71]}),
  gusts:effect(blizzard,'streaks','long-gusts','바람 띠','끊기지 않고 감기는 바람 띠',{confirmed:true,tab:'눈보라 소용돌이 · 바람 띠',...round,first:16}),
  // The bands beside the snow that is confirmed in the same effect.
  snow:effect(blizzard,'streaks','long-gusts','바람 띠','끊기지 않고 감기는 바람 띠',{name:'눈보라 소용돌이 · 확정된 눈안개와',apart:true,...round,first:16,together:'swept-mist',beside:[{layer:'solid',edition:'swept-mist'}],
    whole:{original:'swept-mist',candidate:'swept-mist-long-gusts',label:'확정된 눈안개'}})
};
const own=smokeDrawings(effects,()=>0);
export const {layerId,cue:windCue,bundle:windBundle,layersDocument}=own;
// The layers as the complete effect draws them. In the editor some of the tornado and of the blizzard
// start with a correction of their colours or their gaps, and the complete effects have none.
const layered=(name,seed,form,without)=>{
  const all=windBundle(name,seed,form),layers=all.layers.map(({quality,...layer})=>layer);
  return createBundlePlayer({...all,layers:without?layers.filter(l=>l.id!==layerId(name)):layers});
};
export function windDrawing(name,kind,seed,form='original'){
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
export {windDrawing as impactDrawing};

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
