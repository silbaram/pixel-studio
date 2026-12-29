// What was already cut or left out before the vapour and the dust were redrawn, measured on
// both sides of the comparison. Nothing is changed by it.
//   node tools/smoke-batch-6/limits.mjs
// 1 The light of the palm firework that lies over the upper border of the editing area.
// 2 The stones of the thorns that lie beside their picture.
// 3 The vapour and the dust outside of the frames a material plays when it is added alone.
import {compileGuidedDocument} from '../../src/core/guided-authoring.js';
import {prepareRecipePreview} from '../../src/core/skill-recipe.js';
import {createBundlePlayer} from '../../src/effects/material-parts/bundle.js';
import {getMaterial} from '../../src/effects/material-parts/catalog.js';
import {createParts} from '../../src/effects/material-parts/index.js';
import {clearFrame,createFrame} from '../../upstream/src/core/fx.js';
import {effects,impactBundle,layerId} from './drawings.js';
import {impactDocument} from './review.js';

const forms=['original','candidate'],ranges=list=>list.length?'F'+list[0]+'~'+list.at(-1):'-',strongest=v=>Math.max(v&255,v>>>8&255,v>>>16&255);

// The same file in a preview that is higher by `more` rows on both ends.
export function overStage(seed,form,more=48){
  const {recipe,scenario}=compileGuidedDocument(impactDocument('rocket','whole',seed,form)),high=structuredClone(recipe),rows=[];
  high.preview.height+=more*2;
  for(const {event} of high.scenarios[0].events)if(event.y!==undefined)event.y+=more;
  const [usual,wide]=[recipe,high].map(r=>{const draw=prepareRecipePreview(r);return n=>draw(scenario.id,n/30,{...r.preview,planesOnly:true,includeFrame:true});});
  for(let n=0;n<effects.rocket.length;n++){
    const {frame,stats}=usual(n),{frame:all}=wide(n),row={n,touches:stats.edgePixels>0,color:0,light:0,most:0};
    for(let i=0;i<more*all.w;i++){
      row.color+=all.color[i]>>>24>0;
      if(all.light[i]&0xffffff){row.light++;row.most=Math.max(row.most,strongest(all.light[i]));}
    }
    for(let i=0;i<frame.color.length;i++)if(frame.color[i]!==all.color[i+more*all.w]||frame.light[i]!==all.light[i+more*all.w])throw Error('the higher preview shows another picture, F'+n);
    rows.push(row);
  }
  return rows;
}

// The stones alone on a wide picture: the cells beyond the right border of the usual one.
export function besideThorns(seed,right=184){
  const {source,length}=effects.sunken,part=createParts(source,{seed},['draw-rock']),wide=createFrame(640,320,-320,-220),rows=[];
  for(let n=0;n<length;n++){
    if(n)part.update(1/30);
    part.draw(clearFrame(wide));
    let cells=0;
    wide.color.forEach((c,i)=>{cells+=c>>>24>0&&i%wide.w+wide.ox>=right;});
    rows.push({n,cells});
  }
  return rows;
}

// What a material added alone leaves out in a seed, as it plays the frames of its first seed.
export function outside(name,seed,form){
  const bundle=impactBundle(name,seed,form),{first,last}=getMaterial(layerId(name)),player=createBundlePlayer({...bundle,layers:bundle.layers.filter(l=>l.id===layerId(name))}),rows=[];
  for(let n=0;n<player.frames;n++){
    if(n>=first&&n<=last)continue;
    const amount=player.render(n).color.reduce((sum,c)=>sum+(c>>>24)/255,0);
    if(amount)rows.push([n,amount]);
  }
  return {first,last,rows};
}

if(process.argv[1]?.endsWith('limits.mjs')){
  console.log('light over the editing area · palm firework, ten layers');
  for(const seed of [12,17,53,15,1,34])for(const form of forms){
    const rows=overStage(seed,form),lost=rows.filter(r=>r.light||r.color);
    console.log(' ',seed,form,'| frames that touch the border',rows.filter(r=>r.touches).length,'| frames with a loss',lost.length,ranges(lost.map(r=>r.n)),'| cells of light',lost.reduce((n,r)=>n+r.light,0),'of colour',lost.reduce((n,r)=>n+r.color,0),'| strongest',Math.max(0,...lost.map(r=>r.most)));
  }
  console.log('stones beside the picture · thorns');
  for(const seed of [1,8,11,17,53]){const lost=besideThorns(seed).filter(r=>r.cells);console.log(' ',seed,'| frames',lost.length,ranges(lost.map(r=>r.n)),'| cells',lost.reduce((n,r)=>n+r.cells,0));}
  console.log('outside of the frames of the material');
  for(const [name,seed] of [['burst',53],['burst-2',53],['warp',53],['rocket',53],['dirt',17]])for(const form of forms){
    const {first,last,rows}=outside(name,seed,form);
    console.log(' ',name,seed,form,'| plays F'+first+'~'+last,'| left out',rows.map(([n,a])=>'F'+n+' '+a.toFixed(2)).join(', '));
  }
}
