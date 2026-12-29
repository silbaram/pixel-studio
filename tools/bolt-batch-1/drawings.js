// The first bundle of lightning, under review, for the comparison page, the measurements
// and the tests: the bolt of a zap, the two strikes of a coil to the ground, what a charge
// and a thunderclap throw out, and the arc that climbs between two rods. The zap and the
// charge have a confirmed smoke. Each stands here once more with it on both sides.
import {placeMaterialBundle} from '../../studio/easy/library-model.js';
import {createLayerDocument} from '../../studio/easy/layer-model.js';
import {newBundle,newMaterialLayer} from '../../src/effects/material-parts/bundle.js';
import {setEdition} from '../../src/effects/material-parts/editions.js';
import {smokeDrawings} from '../impact-smoke/drawings.js';
export {area,backs,edges,forms,picture,packed,reach,round} from '../impact-smoke/drawings.js';

// The first seed is the default of the effect. `hit` is the last frame that is still the
// original, `spans` where there is something new, `loop` one that repeats.
const effect=(name,edition,title,label,length,first,spans,shown,seeds,alone,more)=>
  ({source:'lightning/'+name,edition,title,name:label,layer:'stroke',length,first,hit:spans[0][0]-1,spans,last:spans.at(-1)[1],shown,seeds,alone,...more,
    kinds:{smoke:'extracted-'+name+'-stroke',...more?.layers?{}:{whole:'pixelfx-lightning-'+name}}});
const zap=effect('zap-hit','gripping-arc','물고 놓지 않는 전류','전기 타격',27,4,[[2,9]],[1,2,3,4,5,6,8],[3,5,17,53,1,11],'전기 줄기만 · 단독 재료');
const coil=effect('tesla-coil','rooted-bolt','제자리에서 식는 방전','전기 코일',72,16,[[14,19],[47,52]],[14,15,16,17,19,47,49],[4,5,17,53,1,11],'방전이 든 재료 · 고리에서 뻗는 방전 포함',{loop:true});
const charge=effect('charge-up','flung-bolts','뻗은 길에 남는 번개','전기 충전',81,52,[[48,56]],[49,50,51,52,53,54,55],[4,5,17,53,1,11],'터진 줄기만 · 단독 재료',{layers:true});
const thunder=effect('thunderclap','clapped-bolts','내리친 길에 남는 번개','천둥 파동',57,7,[[3,11]],[4,5,6,7,8,9,10],[6,5,17,53,1,11],'번개 줄기만 · 단독 재료',{layers:true});
const spark=effect('spark-arc','climbing-arc','모양을 이어 오르는 전류','상승 전류',60,36,[[0,42]],[0,12,24,34,36,40,42],[2,5,17,53,1,11],'두 막대 사이의 전류만 · 단독 재료',{loop:true});
const beside=(base,before,both,other)=>{
  const label='원본 번개 · '+other.called;
  return {...base,name:base.name+' · '+other.called,beside:[other],...both?{whole:{original:before,candidate:both,label}}:{},base:label};
};
export const effects={
  zap,
  'zap-smoke':beside(zap,'contact-wisp','gripping-arc-contact-wisp',{layer:'sim-smoke',edition:'contact-wisp',called:'확정 연기'}),
  coil,
  charge,
  // It has no complete effect, so there is no version of both. Its file holds them.
  'charge-smoke':beside(charge,'','',{layer:'sim-smoke',edition:'spent-haze',called:'확정 연기'}),
  thunder,
  spark
};
export const {layerId,cue:boltCue,bundle:boltBundle,layersDocument,drawing:boltDrawing}=smokeDrawings(effects,()=>0);
// The name under which the checks of all these pages look for it.
export {boltDrawing as impactDrawing};

// Of every layer of the effect one file for each choice: which of the two have a version.
export const pairs={none:'모두 원본',bolt:'새 전류만',beside:'확정 연기만',both:'함께'};
export const pairFiles=effects=>(name,seed,form)=>{
  const {source,name:label,edition,layer,beside:others=[]}=effects[name];
  const chosen=new Map([[layer,form==='bolt'||form==='both'?edition:undefined],...others.map(o=>[o.layer,form==='beside'||form==='both'?o.edition:undefined])]);
  const layers=[...chosen].map(([key,version])=>{
    const made=newMaterialLayer(source+'#'+key);
    setEdition(made,version);
    return made;
  });
  const {document}=placeMaterialBundle(createLayerDocument(),{...newBundle(),name:label,timing:'original',options:{seed},layers},{type:'new'});
  return {...document,seed,name:label+' 재료별 · '+pairs[form]};
};
export const pairDocument=pairFiles(effects);

const inked=v=>v>>>24>=40;
// How much of the bolt lies where it was a frame ago, of all that either of them covers.
export function kept(f,before){
  let both=0,either=0;
  f.color.forEach((v,i)=>{const a=inked(v),b=inked(before.color[i]);both+=a&&b;either+=a||b;});
  return either?100*both/either:null;
}
// Where the brightest cell stands at thirteen places between the two ends, for an arc whose
// ends move apart. It is counted from the left end, in shares of the width.
export function bends(f){
  let left=f.w,right=-1;
  const bright=v=>(v&255)+(v>>>8&255)+(v>>>16&255),column=x=>{
    let best=-1,sum=0,n=0;
    for(let y=0;y<f.h;y++){
      const v=f.color[y*f.w+x];
      if(!inked(v))continue;
      const b=bright(v);
      if(b>best){best=b;sum=0;n=0;}
      if(b===best){sum+=y;n++;}
    }
    return n?sum/n:null;
  };
  f.color.forEach((v,i)=>{if(inked(v)){left=Math.min(left,i%f.w);right=Math.max(right,i%f.w);}});
  const wide=right-left,low=column(left);
  return {wide,at:Array.from({length:13},(_,i)=>{const y=column(Math.round(left+wide*(i+2)/16));return y===null?null:(y-low)/wide;})};
}
// The share of the light that is more than eight cells from everything drawn.
export function strayed({w,h,color,light},far=8){
  // The nearest drawn cell in every column, then the nearest of those within reach.
  const near=new Float64Array(w*h).fill(1e6);
  for(let x=0;x<w;x++)for(const [from,to,step] of [[0,h,1],[h-1,-1,-1]]){
    let seen=-1e6*step;
    for(let y=from;y!==to;y+=step){const i=y*w+x;if(inked(color[i]))seen=y;near[i]=Math.min(near[i],Math.abs(y-seen));}
  }
  let all=0,away=0;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
    const v=light[i];
    if(!v)continue;
    const k=Math.max(v&255,v>>>8&255,v>>>16&255);
    all+=k;
    let hit=false;
    for(let u=Math.max(0,x-far);u<=Math.min(w-1,x+far)&&!hit;u++)hit=(x-u)**2+near[y*w+u]**2<=far*far;
    if(!hit)away+=k;
  }
  return all?100*away/all:0;
}
