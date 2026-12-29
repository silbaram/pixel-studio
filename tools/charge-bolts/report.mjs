// Numbers of the bolts of a charge, original → first → second → new, on the same frames:
//   node tools/charge-bolts/report.mjs [first seed] [last seed]
// Every number has its own line, so that a good one does not hide a bad one: how bright the
// bolts are and when, how thick, how much of them are forks, how much is held from frame to
// frame, how much light there is and how far it lies from the bolts, and the patches a line
// closes in, those of one bolt by itself apart from those of bolts that cross.
import {pathToFileURL} from 'node:url';
import {stroke} from '../../upstream/src/fx/lightning/_lib.js';
import {editionStyle} from '../../src/effects/material-parts/editions.js';
import {createParts,materialFrame} from '../../src/effects/material-parts/index.js';
import {enclosed} from '../bolt-batch-1-lit/report.mjs';
import {area,boltDrawing,called,effects,forms,kept,lightOf,picture,shine,strayed} from './drawings.js';

const {source,layer,earlier,second,edition,spans:[[from,to]]}=effects.charge;
export const versions={original:undefined,first:earlier.edition,second:second.edition,candidate:edition};
export const copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()});
const inked=v=>v>>>24>=40;
// The layer of a version, read frame by frame. `offer` may look at every bolt and change it:
// it gets the way to paint, what the original hands over, and which of the bolts it is.
export function reader(seed,form,offer){
  const own=versions[form]?editionStyle(source,[{id:source+'#'+layer,edition:versions[form]}],{seed}):null,ends=[];
  const fx=createParts(source,{seed,stylePass(view,key,t){
    if(key!==layer)return;
    own?.(view,key,t);
    if(!offer)return;
    const paint=view.bolt??((bolt,k,C,s,o)=>stroke(view,bolt,k,C,s,o));
    view.bolt=(...bolt)=>{
      // The end of a bolt stays while its path does not.
      const end=bolt[0].paths[0].pts.at(-1).map(v=>v.toFixed(2)).join();
      if(!ends.includes(end))ends.push(end);
      offer(paint,bolt,ends.indexOf(end));
    };
  }},[layer]),frame=materialFrame(source);
  let n=0;
  return at=>{for(;n<at;n++)fx.update(1/30);frame.color.fill(0);frame.light.fill(0);fx.draw(frame);return frame;};
}
const trunk=({paths:[first]})=>({paths:[first]});
export const only=which=>(paint,bolt,turn)=>{if(turn===which)paint(...bolt);};
export const unforked=(paint,[bolt,k,C,s,o,at,...more])=>paint(trunk(bolt),k,C,s,o,at&&(m=>trunk(at(m))),...more);
// Twice what is drawn over the sides of it that are free: the width of a line.
export function width({w,h,color}){
  let cells=0,free=0;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++)if(inked(color[i])){
    cells++;
    free+=!x||!inked(color[i-1]);free+=x===w-1||!inked(color[i+1]);
    free+=!y||!inked(color[i-w]);free+=y===h-1||!inked(color[i+w]);
  }
  return free?2*cells/free:0;
}
const peak=v=>Math.max(v&255,v>>>8&255,v>>>16&255);
export function measure(f){
  const bright=picture(f,'bright'),cells=area(f,40),light=lightOf(f),far=strayed(f);
  let white=0,lost=0,full=0;
  f.color.forEach((v,i)=>{if(inked(v)){white+=(v&255)>200;lost+=Math.min(bright[i*4],bright[i*4+1],bright[i*4+2])>=248;}});
  for(const v of f.light)full+=peak(v)>=250;
  return {cells,shine:shine(f),width:width(f),white:cells?100*white/cells:0,lost:cells?100*lost/cells:0,light,far,away:light*far/100,full,ring:enclosed(f)};
}
// One seed in one version: every frame of the burst, and what is left of it without its forks.
export function burst(seed,form){
  const all=reader(seed,form),bare=reader(seed,form,unforked),out=[];
  let before=null;
  for(let n=from;n<=to;n++){
    const f=copy(all(n)),base=area(bare(n),40);
    if(!f.color.some(inked)){before=null;continue;}
    const now=measure(f);
    out.push({seed,n,...now,forks:now.cells-base,kept:before?kept(f,before):null});
    before=f;
  }
  return out;
}
// The frames on which a bolt closes a patch by itself, of all the frames that show it.
export function own(seed,form){
  const out=[];
  for(let which=0;which<8;which++){
    const read=reader(seed,form,only(which));
    for(let n=from;n<=to;n++){const f=read(n);if(f.color.some(inked))out.push({seed,n,which,ring:enclosed(f)});}
  }
  return out;
}
// The whole effect of thirteen layers before a background: how much brighter it is than that
// background, and how many cells are as white as can be.
export function whole(seed,form,back='dark'){
  const drawing=boltDrawing('charge','whole',seed,form),out=[],weigh=(r,g,b)=>.2126*r+.7152*g+.0722*b;
  for(let n=from;n<=to;n++){
    const p=picture(drawing.read(n),back),ground=weigh(p[0],p[1],p[2]);
    let sum=0,full=0;
    for(let i=0;i<p.length;i+=4){sum+=weigh(p[i],p[i+1],p[i+2])-ground;full+=p[i]===255&&p[i+1]===255&&p[i+2]===255;}
    out.push({seed,n,sum:sum/1000,full});
  }
  return out;
}
export const mean=list=>list.reduce((n,v)=>n+v,0)/(list.length||1);
export const most=(list,value)=>list.reduce((a,b)=>value(b)>value(a)?b:a);
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [first=1,last=first]=process.argv.slice(2).map(Number),seeds=Array.from({length:last-first+1},(_,i)=>first+i);
  const all=forms.map(form=>seeds.flatMap(seed=>burst(seed,form))),rings=forms.map(form=>seeds.flatMap(seed=>own(seed,form))),full=forms.map(form=>seeds.flatMap(seed=>whole(seed,form)));
  const line=(label,read,digits=1)=>console.log('  '+label.padEnd(26),all.map((list,i)=>read(list,i).toFixed(digits).padStart(8)).join(' ')),late=list=>list.filter(({n})=>n>=52);
  const at=(label,key,sign=1)=>console.log('  '+label.padEnd(26),all.map(list=>{const v=most(list,o=>sign*o[key]);return (v[key].toFixed(1)+' '+v.seed+'/'+v.n).padStart(14);}).join(' '));
  console.log('전기 충전 · 시드 '+first+'~'+last+' · '+all[0].length+'장 · '+forms.map(form=>called[form]).join(' → '));
  line('줄기의 밝기',l=>mean(l.map(o=>o.shine)));line('밝기 · 52번부터',l=>mean(late(l).map(o=>o.shine)));at('가장 어두운 장','shine',-1);
  line('흰 심 %',l=>mean(l.map(o=>o.white)));line('굵기',l=>mean(l.map(o=>o.width)),2);line('칸',l=>mean(l.map(o=>o.cells)),0);
  line('가지의 칸',l=>mean(l.map(o=>o.forks)),0);line('가지의 칸 · 52번부터',l=>mean(late(l).map(o=>o.forks)),0);
  line('앞 장과 겹침 %',l=>mean(l.flatMap(o=>o.kept??[])));
  const ratio=all.map(list=>list.map((o,i)=>[all[0][i].light>500?100*o.light/all[0][i].light:100]).flat());
  line('빛의 양 %',(_,i)=>mean(ratio[i]));line('  가장 적은 장',(_,i)=>Math.min(...ratio[i]));line('  가장 많은 장',(_,i)=>Math.max(...ratio[i]));
  line('줄기에서 먼 빛 %',l=>mean(l.map(o=>o.far)),2);at('  가장 먼 장 %','far');at('  가장 센 장 · 절대 세기','away');
  line('빛이 가득 찬 칸',l=>mean(l.map(o=>o.full)),0);at('  가장 많은 장','full');line('밝은 배경에 묻힌 칸 %',l=>mean(l.map(o=>o.lost)));
  line('선이 가둔 칸',l=>mean(l.map(o=>o.ring)));at('  가장 많은 장','ring');
  line('줄기 하나가 가둔 장 %',(_,i)=>100*mean(rings[i].map(o=>+(o.ring>0))),2);line('  가둔 칸',(_,i)=>mean(rings[i].map(o=>o.ring)),2);line('  가장 많은 장',(_,i)=>most(rings[i],o=>o.ring).ring,0);
  line('전체 효과의 빛',(_,i)=>mean(full[i].map(o=>o.sum)),0);line('전체 · 52번부터',(_,i)=>mean(late(full[i]).map(o=>o.sum)),0);line('전체의 새하얀 칸',(_,i)=>mean(full[i].map(o=>o.full)),0);
}
