// The first bundle of the fire family, confirmed as versions, for the comparison
// page, the measurements and the tests. Everything is drawn as for the bundles of
// the smoke: the layer with the fire on its own, and the complete effect.
import {placeMaterialBundle} from '../../studio/easy/library-model.js';
import {createLayerDocument} from '../../studio/easy/layer-model.js';
import {newBundle,newMaterialLayer} from '../../src/effects/material-parts/bundle.js';
import {setEdition} from '../../src/effects/material-parts/editions.js';
import {smokeDrawings} from '../impact-smoke/drawings.js';
export {area,backs,edges,forms,picture,packed,reach,round} from '../impact-smoke/drawings.js';

// The first seed is the default of the effect. `hit` is the last frame before the
// first fire, `span` when there is most of it. The kind `smoke` is the layer on its
// own, as everywhere on this page, and here it holds the fire.
const effect=(source,edition,title,label,layer,length,hit,first,span,shown,seeds,whole)=>
  ({source,edition,title,confirmed:true,name:label,length,hit,first,span,shown,seeds,layer,
    kinds:{smoke:'extracted-'+source.split('/')[1]+'-'+layer,whole}});
// The same fire over a smoke that has a version of its own. Both sides have that smoke.
const over=(base,name,smoke,both,label)=>({...base,name:base.name+' · '+name,smoke,whole:{original:smoke.edition,candidate:both,label}});
const blast=effect('explosions/small-explosion','torn-fire','찢겨 오르는 불길','지면 폭발','sim-fire',162,-1,12,[1,30],[2,6,9,12,16,20,26],[7,17,53,2,11,34],'pixelfx-small-explosion');
const missile=effect('projectiles/homing-missile','flung-fire','한쪽으로 튀는 불꽃','유도탄','sim-fire',114,34,42,[35,60],[30,36,38,42,48,54,60],[8,17,53,2,11,34],'pixelfx-projectiles-homing-missile');
const meteor=effect('fire/meteor','streaming-fire','꼬리를 끄는 불덩이','운석','pixels',150,-1,32,[2,44],[8,14,19,22,26,32,38],[9,17,53,2,11,34],'pixelfx-fire-meteor');
export const effects={
  blast,
  'blast-1':over(blast,'연기 1차',{layer:'sim-smoke',edition:'curling-smoke'},'torn-fire-curling','원본 불 · 연기 1차'),
  'blast-4':over(blast,'연기 4차',{layer:'sim-smoke',edition:'curling-smoke-4'},'torn-fire-curling-4','원본 불 · 연기 4차'),
  missile,
  'missile-trail':over(missile,'확정 연기',{layer:'cloud',edition:'hanging-trail'},'flung-fire-trail','원본 불 · 확정 연기'),
  meteor,
  'meteor-smoke':over(meteor,'확정 연기',{layer:'sim-smoke',edition:'falling-smoke'},'streaming-fire-smoke','원본 불 · 확정 연기'),
  breath:effect('fire/fire-breath','forked-breath','두 겹으로 갈라지는 불길','화염 숨결','fire-puff',45,-1,24,[0,44],[0,6,12,18,24,27,36],[6,17,53,2,11,34],'pixelfx-fire-fire-breath'),
  tornado:effect('fire/fire-tornado','whirling-fire','감겨 도는 불길','화염 회오리','pixels',60,-1,24,[0,59],[0,8,16,24,33,43,58],[4,17,53,2,11,34],'pixelfx-fire-fire-tornado')
};
export const {layerId,cue:fireCue,bundle:fireBundle,layersDocument,drawing:fireDrawing}=smokeDrawings(effects,()=>0);
// The name under which the checks of all these pages look for it.
export {fireDrawing as impactDrawing};

// The fire and the smoke of one effect as two layers, each with its new drawing or
// without: only the fire, only the smoke, both.
export const pairs={fire:'불만',smoke:'연기만',both:'동시'};
export function pairDocument(name,seed,form){
  const {source,name:label,edition,layer,smoke}=effects[name];
  const layers=[[smoke.layer,smoke.edition,'smoke'],[layer,edition,'fire']].map(([key,version,part])=>{
    const made=newMaterialLayer(source+'#'+key);
    if(form===part||form==='both')setEdition(made,version);
    return made;
  });
  const {document}=placeMaterialBundle(createLayerDocument(),{...newBundle(),name:label,timing:'original',options:{seed},layers},{type:'new'});
  return {...document,seed,name:label+' 불과 연기 · '+pairs[form]};
}

// How much of the fire is thin: the share of its cells where no disc of six cells across
// fits in. A ball of fire has almost none, a tongue has them at its end. The outline
// count of the smoke, `round`, says little here, because it takes the bent side of a
// tongue for part of a circle as well.
const disc=[];
for(let y=-3;y<3;y++)for(let x=-3;x<3;x++)if((x+.5)**2+(y+.5)**2<=9)disc.push([x,y]);
export function thin(f,limit=128){
  const {w,h}=f,on=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&f.color[y*w+x]>>>24>=limit,covered=new Uint8Array(w*h);
  let all=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(!on(x,y))continue;
    all++;
    if(disc.every(([u,v])=>on(x+u,y+v)))for(const [u,v] of disc)covered[(y+v)*w+x+u]=1;
  }
  return all<24?0:100*(1-covered.reduce((n,v)=>n+v,0)/all);
}
