import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createFx,clearFrame} from '../../upstream/src/core/fx.js';
import {root,files,frameFor,frameCount,measure} from './survey.mjs';

// Drawing boundaries in the three reviewed originals only. Keep particle setup,
// shared positions and simulation updates outside the independent draw switches.
// Names and order correspond to the three rows in candidates.txt.
const examples={
  'fire/fireball':{
    alternate:{radius:7,speed:93},
    shared:'같은 불꽃 입자가 식어 연기가 됩니다. 불꽃과 연기는 발생 시각과 이동 계산을 공유합니다. 중심 위치와 난수 시드도 함께 유지합니다.',
    markers:[
      '  for (const [sa, x, y, q] of smoke)',
      '  fire.sort(',
      '  BODY.forEach(',
      '  CORONA.forEach(',
      '  head(p, H, t, R0, S, hx, hy);',
      '  looped(t, D, 26, S + 200,',
      '  looped(t, D, 30, S + 300,',
      '  const fl = 0.85 +'
    ]
  },
  'ice/ice-lance':{
    alternate:{length:30},
    shared:'창 본체와 발광이 빛의 이동 위치를 공유합니다. 서리 잔상과 파편의 출발점도 창 길이에 따라 바뀝니다.',
    markers:[
      '  p.each(-L - 100',
      '  cycle(t, D, 14, S,',
      '  cycle(t, D, 9, S + 1,',
      '  cycle(t, D, 12, S + 2,',
      '  for (let i = 0; i < 3; i++) {',
      '  for (const [dy, l, w] of [[-1, 10, 4]',
      '  spear(p, C, L, pulse, glint);',
      '  p.glowLine(-L, 0, 0, 0, 10,'
    ]
  },
  'impacts/hit-spark':{
    alternate:{aim:-.25},
    shared:'불티와 작은 파편은 한 입자 시스템으로 묶여 있습니다. 십자 섬광과 중심핵은 같은 시간 구간에서 변하며 잔광은 별도로 갱신됩니다.',
    markers:['      ps.draw(p);','      if (t < 0.025) {','      const pop = Math.exp','      lights.draw(p);']
  }
};

export async function isolate(id){
  const {markers,alternate}=examples[id];
  const path='src/fx/'+id+'.js';
  const url=new URL(path,root);
  const bytes=readFileSync(url);
  if(createHash('sha256').update(bytes).digest('hex')!==files[path])throw Error('Review changed original: '+path);
  const source=bytes.toString('utf8');
  let text=source;
  const lines=markers.map(marker=>{
    const at=text.indexOf(marker);
    if(at<0||at!==text.lastIndexOf(marker))throw Error('Ambiguous drawing boundary: '+marker);
    return text.slice(0,at).split('\n').length;
  });
  // The moving highlight is used both by spear() and glow(). Calculate it once
  // before the switches. All edits are in memory, never applied to upstream/.
  if(id==='ice/ice-lance'){
    const [pulse]=text.match(/  const pulse = -L [^\n]+/);
    text=text.replace(pulse,'').replace(markers[0],pulse+'\n'+markers[0]);
  }
  const end=text.lastIndexOf(id==='impacts/hit-spark'?'    },':'\n}');
  text=text.slice(0,end)+'\n  }\n'+text.slice(end);
  for(const [i,marker] of markers.entries()){
    text=text.replace(marker,(i?'  }\n':'')+'  if(selected==='+i+'){\n'+marker);
  }
  text=text.replace(/from "(\..+?)"/g,(_,relative)=>'from "'+new URL(relative,url).href+'"');
  text+='\nlet selected;export function select(i){selected=i;}';
  const mod=await import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'));
  return {mod,lines,original:await import(url),source,markers,url,alternate};
}

const equal=(a,b)=>Buffer.from(a.buffer).equals(Buffer.from(b.buffer));
export const proofIds=Object.keys(examples);

export async function prove(id,labels,onFrame=()=>{}){
  const {markers,alternate,shared}=examples[id];
  if(markers.length!==labels.length)throw Error('Mismatched labels: '+id);
  const {mod,original,lines}=await isolate(id);
  const {meta}=original;
  const count=frameCount(meta);
  const layers=lines.map((line,i)=>({line,label:labels[i],visible:0,light:0,peak:0}));
  const strength=layers.map(()=>-1);
  const variants=[{},{seed:72},{seed:103,...alternate}];
  let exact=0;
  for(const [v,params] of variants.entries()){
    const baseline=createFx(original,params);
    const instances=layers.map(()=>createFx(mod,params));
    const ref=frameFor(meta),combined=frameFor(meta),solo=frameFor(meta);
    for(let i=0;i<count;i++){
      if(i)for(const fx of [baseline,...instances])fx.update(1/meta.fps);
      baseline.draw(clearFrame(ref));
      if(!v)onFrame(ref,0,i);
      // Draw in original order directly onto the same two planes. Flattening
      // separate transparent images first can round intermediate color values.
      clearFrame(combined);
      for(const [j,fx] of instances.entries()){
        mod.select(j);
        fx.draw(combined);
        if(v)continue;
        fx.draw(clearFrame(solo));
        const m=measure(solo);
        if(m.visible)layers[j].visible++;
        if(m.lit)layers[j].light++;
        if(m.energy>strength[j]){strength[j]=m.energy;layers[j].peak=i;}
        onFrame(solo,j+1,i);
      }
      if(!equal(ref.color,combined.color)||!equal(ref.light,combined.light))
        throw Error('Recomposition mismatch: '+id+' variant '+v+' frame '+i);
      exact++;
    }
  }
  if(layers.some(layer=>!layer.visible))throw Error('Empty isolated layer: '+id);
  return {shared,layers,variants,exact};
}
