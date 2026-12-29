// How the second drawing of the plasma's arcs looks, measured beside the original and the
// first one: tools/plasma-arcs/report.mjs holds the measures. Its reason are the large rings
// two arcs closed that crossed and stayed. What the first one had won has to stay as well:
// the new flare on every beat, the path that is kept, the strength of the first frames and
// the way it draws back into the heart. The seeds are those of the page and of what was found
// by others, and forty nobody had picked.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createPart,materialFrame} from '../src/effects/material-parts/index.js';
import {editionStyle} from '../src/effects/material-parts/editions.js';
import {createPartedArcs} from '../src/effects/material-parts/parted-arcs.js';
import {restCalls} from '../src/effects/material-parts/short-arcs.js';
import {effects,forms,layerId} from '../tools/plasma-arcs/drawings.js';
import {longest,measure} from '../tools/plasma-arcs/report.mjs';

const seeds=[...new Set([...effects.plasma.seeds,18,122,139,194,199,...Array.from({length:40},(_,i)=>i+1)])],frames=measure(seeds);
const mean=list=>list.reduce((n,v)=>n+v,0)/(list.length||1),round=v=>Math.round(v*1000)/1000,called=({seed,n})=>'s'+seed+' F'+n;
const all=(key,keep=()=>true)=>forms.map((_,k)=>mean(frames.filter(keep).map(f=>f.of[k][key]).filter(v=>v!==null))),said=list=>list.map(round).join(' → ');
const top=(value,list=frames)=>list.reduce((a,b)=>value(b)>value(a)?b:a),part=(from,to)=>({n})=>n>=from&&n<=to,at=(seed,n)=>frames.find(f=>f.seed===seed&&f.n===n);

test('the arcs close no large ring on any frame, and no small one stays',()=>{
  const worst=top(f=>f.of[2].ring),share=forms.map((_,k)=>mean(frames.map(f=>+(f.of[k].ring>0)))),run=longest(frames,f=>f.of[2].ring>0);
  assert.ok(worst.of[2].ring<50,called(worst)+' '+worst.of[2].ring);
  assert.ok(share[2]<.02&&share[0]>.4&&share[1]>.4,said(share));
  assert.ok(run[0]<=2,run.join(' s'));
  assert.ok(all('ring')[2]<.3,said(all('ring')));
  // The scenes that were named. The original has two frames of 600 cells and more on them, the
  // first drawing five.
  const large=k=>frames.filter(f=>f.of[k].ring>=600).map(called);
  assert.deepEqual(large(0),['s35 F0','s35 F1']);
  assert.deepEqual(large(1),['s35 F0','s35 F1','s35 F2','s35 F3','s35 F4']);
  assert.deepEqual([[35,0],[35,1],[35,4],[4,8]].map(([seed,n])=>at(seed,n).of.map(m=>m.ring)),[[761,714,0],[759,724,0],[142,740,0],[83,414,0]]);
});

test('where a gap of a cell or two is all that is left the eye closes it, and that is rare too',()=>{
  const near=all('near'),share=forms.map((_,k)=>mean(frames.map(f=>+(f.of[k].near>0)))),worst=top(f=>f.of[2].near),large=forms.map((_,k)=>frames.filter(f=>f.of[k].near>=100).length),run=longest(frames,f=>f.of[2].near>=100);
  assert.ok(near[2]<4&&near[2]<near[1]*.15&&near[2]<near[0]*.15,said(near));
  assert.ok(share[2]<.12&&share[1]>.4,said(share));
  assert.ok(worst.of[2].near<160&&large[2]<=8&&large[2]<large[1]*.1&&run[0]<=2,[called(worst),worst.of[2].near,...large,...run].join(' '));
});

test('it is as strong as the first drawing: as many cells, as bright, as white, as far out, on the first frames above all',()=>{
  const early=part(0,10),cells=all('cells',early),out=all('out',early);
  assert.ok(cells[2]>cells[1]*.98&&cells[2]>cells[0]*1.2&&cells[2]<cells[1]*1.08,said(cells));
  assert.ok(Math.abs(out[2]-out[1])<1&&Math.abs(out[2]-out[0])<1,said(out));
  for(const f of frames.filter(early))assert.ok(f.of[2].cells>f.of[1].cells*.88&&f.of[2].cells>f.of[0].cells*.8,called(f)+' '+f.of.map(m=>m.cells));
  const ink=all('ink'),white=all('white'),dark=top(f=>-f.of[2].ink);
  assert.ok(ink[2]>ink[1]-1.5&&white[2]>white[1]-1.5,said(ink)+' | '+said(white));
  assert.ok(dark.of[2].ink>170,called(dark)+' '+round(dark.of[2].ink));
  // On no single frame is it much duller than the first one.
  const dull=top(f=>f.of[1].ink-f.of[2].ink);
  assert.ok(dull.of[1].ink-dull.of[2].ink<10,called(dull)+' '+said(dull.of.map(m=>m.ink)));
});

test('it flares up on the same beats, eighteen a second, cools between them, and keeps its path as long',()=>{
  // White where the first one is white, on every frame, and a new path where that has one.
  const other=top(f=>Math.abs(f.of[2].white-f.of[1].white));
  assert.ok(Math.abs(other.of[2].white-other.of[1].white)<12,called(other)+' '+said(other.of.map(m=>m.white)));
  const follow=frames.filter(f=>f.of[1].kept!==null&&f.n<18),same=follow.filter(f=>(f.of[1].kept>45)===(f.of[2].kept>45));
  assert.ok(same.length>follow.length*.97,same.length+' of '+follow.length);
  const beat=n=>n/30*18-Math.floor(n/30*18+1e-9)<.55,white=[true,false].map(on=>all('white',f=>f.n>1&&f.n<16&&beat(f.n)===on)[2]);
  assert.ok(white[0]>white[1]+12,said(white));
  const kept=all('kept');
  assert.ok(kept[2]>kept[0]+17&&kept[2]>kept[1]-1,said(kept));
  // The centre of what is drawn wanders no more than it did.
  const moves=forms.map((_,k)=>mean(frames.flatMap((f,i)=>{const was=frames[i-1];return was?.seed===f.seed?[Math.hypot(...f.of[k].centre.map((v,j)=>v-was.of[k].centre[j]))]:[];})));
  assert.ok(moves[2]<moves[1]+.1&&moves[2]<moves[0]*.45,said(moves));
});

test('it draws back into the heart over the last five frames, and there is nothing from the twenty-third on',()=>{
  assert.deepEqual([...new Set(frames.map(f=>f.n))].length,23);
  assert.ok(frames.every(f=>f.n<=22&&f.of.every(m=>m.cells&&m.light)));
  for(const seed of seeds){
    const [,then,out]=forms.map((_,k)=>Array.from({length:23},(_,n)=>at(seed,n).of[k]));
    assert.ok(out[22].out<12&&out[22].out<out[17].out*.55&&out[20].out<out[17].out,'s'+seed+' '+[17,18,20,22].map(n=>round(out[n].out)));
    assert.ok(Math.abs(out[22].out-then[22].out)<4,['s'+seed,then[22].out,out[22].out].join(' '));
    assert.ok(out[22].cells<out[18].cells&&out[22].light<out[18].light*.6,'s'+seed);
  }
  const late=all('cells',part(18,22)),light=all('light',part(18,22));
  assert.ok(late[2]>late[1]*.95&&late[2]<late[1]*1.12,said(late));
  assert.ok(Math.abs(light[2]/light[1]-1)<.03,said(light));
});

test('there is as much light as in the first drawing on every frame, and none of it away from an arc',()=>{
  const lit=frames.filter(f=>f.of[0].light>500),share=lit.map(f=>f.of[2].light/f.of[0].light);
  assert.ok(mean(share)>.92&&mean(share)<1&&Math.min(...share)>.58&&Math.max(...share)<1.2,said([mean(share),Math.min(...share),Math.max(...share)]));
  for(const f of frames)assert.ok(Math.abs(f.of[2].light/f.of[1].light-1)<.1,called(f)+' '+f.of.map(m=>m.light));
  // More than eight cells from everything drawn. The first drawing had some on two of the scenes.
  assert.ok(frames.every(f=>f.of[2].far===0));
  assert.ok(at(1322,19).of[1].far>0&&at(99,22).of[0].far>0);
});

test('the original is asked for the same light, as often, in the same order, as wide, as strong and in the same colour',()=>{
  const {source,layer:key,edition}=effects.plasma;
  let spots=0,moved=0;
  for(const seed of [...effects.plasma.seeds,18]){
    const style=editionStyle(source,[{id:layerId('plasma'),edition}],{seed}),lists=[[],[]];
    const read=lists.map((list,i)=>{
      const fx=createPart(source,key,{seed,stylePass(view,pass,t){
        const done=i?style(view,pass,t):undefined;
        if(pass!==key)return done;
        let inside=0;
        for(const word of ['glow','glowLine','add','light','lightDisc','lightRing']){
          const draw=view[word];
          if(typeof draw==='function')view[word]=function(...args){
            if(!inside)list.push([word,...args]);
            inside++;
            try{return draw.apply(this,args);}finally{inside--;}
          };
        }
        return done;
      }}),frame=materialFrame(source);
      return n=>{if(n)fx.update(1/30);frame.color.fill(0);frame.light.fill(0);list.length=0;fx.draw(frame);};
    });
    for(let n=0;n<effects.plasma.length;n++){
      read.forEach(draw=>draw(n));
      const [was,now]=lists,said='s'+seed+' F'+n;
      assert.equal(now.length,was.length,said);
      now.forEach(([word,...args],i)=>{
        const [before,...old]=was[i],places=word==='glowLine'?4:2;
        assert.deepEqual([word,args.slice(places)],[before,old.slice(places)],said+' '+i);
        spots++;moved+=Math.hypot(args[0]-old[0],args[1]-old[1])>1;
      });
    }
  }
  assert.ok(spots>5000&&moved>spots*.3,[spots,moved].join(' '));
  assert.ok(typeof createPartedArcs==='function'&&restCalls[source][1]==='arcs');
});
