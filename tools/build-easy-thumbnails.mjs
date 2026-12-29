import{mkdir,writeFile}from'node:fs/promises';
import{catalog,createDefaultGuidedDocument,createDefaultCue,compileGuidedDocument}from'../src/core/guided-authoring.js';
import{approvedSeries}from'../src/effects/material-parts/approved-series.js';
import{renderProject,compileProject}from'../src/core/runtime.js';
import{encodePNG}from'./png.mjs';
const out=new URL('../studio/thumbnails/',import.meta.url);await mkdir(out,{recursive:true});let count=0;const times={};
// A card shows what adding the effect gives: the settled version. A complete redraw is shown with
// the seed and at the pose it was confirmed at.
const poses=new Map(approvedSeries.map(row=>[row.effect+' '+row.id,row]));
// The others keep the clock of the drawing before them. Transitions are shown half closed, moves at
// their blow. These frames were chosen by eye.
const frames={
  // Where the part that was redrawn can be seen.
  'explosions-grenade':77,'smoke-bomb':90,'explosions-barrel-explosion':56,'ball-lightning':63,'lightning-chain-lightning':32,
  'lightning-lightning-strike':26,'spawn-spawn-portal':63,'holy-smite':22,'nature-boulder':20,'nature-root-snare':58,
  'scifi-scanner':45,'scifi-glitch':52,'scifi-warp-out':36,'impacts-hit-flash':1,'shadow-life-steal':29,
  'transitions-burn-away':20,'transitions-iris':12,'transitions-star-iris':20,'transitions-diamond-wipe':16,'transitions-blinds':12,
  'transitions-glitch-wipe':20,'transitions-slash-wipe':38,'transitions-shatter-wipe':52,'transitions-pixel-dissolve':14,'transitions-crt-off':9,
  'moves-dash-strike':8,'moves-sword-combo':42,'moves-ground-pound':25,'moves-arrow-shot':25,'moves-pistol-shots':18,'moves-rocket-launcher':42,
  'moves-earth-stomp':20,'moves-fireball-throw':46,'moves-lightning-call':24,'moves-holy-smite':18,'moves-meteor-call':63,
  'moves-ice-lance-throw':45};
// The wings first open after the regular preview window.
function samples(e,p){
  const chosen=frames[e.id.replace('pixelfx-','')];
  if(chosen!==undefined)return [chosen/30];
  if(e.id==='pixelfx-spawn-respawn-beam')return [32/30];
  if(e.id==='pixelfx-spawn-disintegrate')return [35/30];
  if(e.id==='pixelfx-spawn-soul-rise')return [50/30];
  if(e.id==='pixelfx-status-frozen')return [24/30];
  if(e.id==='pixelfx-arcane-blink-in')return [19/30];
  if(e.id==='pixelfx-arcane-blink-out')return [18/30];
  if(e.id==='pixelfx-status-burning')return [7/30];
  if(e.id==='pixelfx-status-poisoned')return [9/30];
  if(e.id==='pixelfx-status-bleeding')return [29/30];
  if(e.id==='pixelfx-status-charmed')return [40/30];
  if(e.id==='pixelfx-status-rage')return [9/30];
  if(e.id==='pixelfx-status-cursed')return [28/30];
  if(e.id==='pixelfx-status-haste')return [3/30];
  if(e.id==='pixelfx-status-slowed')return [16/30];
  if(e.id==='pixelfx-lightning-electrified')return [3/30];
  if(e.id==='pixelfx-weather-aurora')return [144/30];
  // Use the large meteor and the first strike, after the quiet opening.
  if(e.id==='pixelfx-weather-shooting-stars')return [160/30];
  if(e.id==='pixelfx-weather-storm')return [91/30];
  // Let the last letter land before sampling the title.
  if(e.id==='pixelfx-ui-level-up')return [Math.min(p.duration*.6,1.3)];
  if(e.id==='pixelfx-holy-resurrection')return [Math.min(p.duration*.6,1.6)];
  return [.12,.3,.55,.75].map(k=>Math.min(p.duration*.6,k));
}
// Named effects only, if any are given: node tools/build-easy-thumbnails.mjs pixelfx-moves-dash-strike ...
const only=process.argv.slice(2);
if(only.length)Object.assign(times,(await import('../studio/easy/preview-times.js')).previewTimes);
for(const e of catalog.effects){if(only.length&&!only.includes(e.id))continue;const d=createDefaultGuidedDocument();d.cues=[createDefaultCue(e.id)];const pose=poses.get(e.id+' '+d.cues[0].options.edition);if(pose)d.seed=pose.seed;const p=compileGuidedDocument(d).recipe.assets[0].project,compiled=compileProject(p);let best=null,area=0,bestTime=.15;for(const t of pose?[pose.pose/30]:samples(e,p)){const r=renderProject(p,t,{compiled,pass:'composite'});let n=0;for(let i=3;i<r.rgba.length;i+=4)if(r.rgba[i]>10)n++;if(n>area){best=r;area=n;bestTime=t;}}if(!best)best=renderProject(p,0,{compiled,pass:'composite'});let x0=best.width,y0=best.height,x1=0,y1=0;for(let y=0;y<best.height;y++)for(let x=0;x<best.width;x++){if(best.rgba[(y*best.width+x)*4+3]>10){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}}if(!area){x0=0;y0=0;x1=best.width-1;y1=best.height-1;}const w=160,h=100,rgba=new Uint8ClampedArray(w*h*4),sw=x1-x0+1,sh=y1-y0+1,scale=Math.min(2,(w-16)/sw,(h-16)/sh),dw=Math.max(1,Math.floor(sw*scale)),dh=Math.max(1,Math.floor(sh*scale)),dx=Math.floor((w-dw)/2),dy=Math.floor((h-dh)/2);for(let i=0;i<w*h;i++)rgba.set([16,23,34,255],i*4);for(let y=0;y<dh;y++)for(let x=0;x<dw;x++){const src=((y0+Math.min(sh-1,Math.floor(y/scale)))*best.width+x0+Math.min(sw-1,Math.floor(x/scale)))*4,dst=((y+dy)*w+x+dx)*4,a=best.rgba[src+3]/255;for(let k=0;k<3;k++)rgba[dst+k]=Math.round(best.rgba[src+k]*a+rgba[dst+k]*(1-a));}times[e.id]=bestTime;await writeFile(new URL(e.id+'.png',out),encodePNG(w,h,rgba));console.log(++count,e.id);}

await writeFile(new URL("../studio/easy/preview-times.js",import.meta.url),"// Representative early source frames measured from real default renders.\nexport const previewTimes="+JSON.stringify(times,null,2)+";\n");
