// How the third drawing of the bolts of a charge looks, measured beside the original and the
// two drawings before it: tools/charge-bolts/report.mjs holds the measures. The makers of the
// earlier reviews liked the burst of the original better, so it has to be back here: the
// white, the forks, the light of the later frames. What the second drawing had won has to
// stay: the path, the cooling, the light on the bolt. Each has its own test, so that none is
// bought with another. The seeds are those of the reviews and others nobody had picked.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createBurstBolts} from '../src/effects/material-parts/burst-bolts.js';
import {effects,forms} from '../tools/charge-bolts/drawings.js';
import {burst,mean,most,only,own,reader,versions,whole} from '../tools/charge-bolts/report.mjs';

const seeds=[...new Set([...effects.charge.seeds,1,2,3,5,6,7,9,34,61,120])],late=({n})=>n>=52,round=v=>Math.round(v*100)/100;
const frames=forms.map(form=>seeds.flatMap(seed=>burst(seed,form))),[original,first,second,now]=frames;
const all=(key,keep=()=>true)=>frames.map(list=>mean(list.filter(keep).map(o=>o[key]).filter(v=>v!==null))),called=o=>o.seed+'/F'+o.n,said=list=>list.map(round).join(' → ');
const inked=v=>v>>>24>=40;

test('the later frames are as bright as they have to be: nearer to the original than to the drawing before, on every seed',()=>{
  const shine=all('shine'),later=all('shine',late),white=all('white');
  assert.ok(later[3]>later[2]+7&&later[0]-later[3]<12,said(later));
  assert.ok(shine[3]>shine[2]+3&&shine[3]<=shine[0],said(shine));
  for(const seed of seeds){const [a,,c,d]=all('shine',o=>o.seed===seed&&late(o));assert.ok(d>c+4&&d>a-16,seed+' '+said([a,c,d]));}
  // The darkest frame of all is not a dim one.
  const dark=most(now,o=>-o.shine),was=most(second,o=>-o.shine);
  assert.ok(dark.shine>was.shine+4&&dark.shine>132,[dark.shine,called(dark),was.shine,called(was)].join(' '));
  // It is not white all over. The original has more of that.
  assert.ok(white[3]>white[2]+4&&white[3]<white[0]-5,said(white));
});

test('the whole effect of thirteen layers gives nearly as much light as the original, and is not whiter than it',()=>{
  const list=forms.map(form=>seeds.slice(0,10).flatMap(seed=>whole(seed,form))),sum=list.map(l=>mean(l.filter(late).map(o=>o.sum))),full=list.map(l=>mean(l.map(o=>o.full)));
  assert.ok(sum[3]>sum[2]+8&&sum[3]>sum[0]*.97&&sum[3]<=sum[0]*1.01,said(sum));
  assert.ok(full[3]<full[0]*.95&&full[3]>full[2],said(full));
});

test('the forks are back, about as many cells of them as in the original, and longer ones than before',()=>{
  const forks=all('forks'),later=all('forks',late);
  assert.ok(forks[3]>forks[0]*.72&&forks[3]>forks[2]*1.5&&later[3]>later[2]*1.7&&later[3]<later[0]*1.05,said(forks)+' | '+said(later));
  for(const seed of seeds){const [a,,c,d]=all('forks',o=>o.seed===seed);assert.ok(d>a*.55&&d>c,seed+' '+said([a,c,d]));}
});

test('no bolt is thicker than in the original, and what is drawn is not more',()=>{
  const width=all('width'),cells=all('cells');
  assert.ok(width[3]<width[0]&&width[3]>width[0]*.88,said(width));
  assert.ok(cells[3]<cells[0]&&cells[3]>cells[0]*.85,said(cells));
  now.forEach((o,i)=>assert.ok(o.width<original[i].width*1.15&&o.cells<original[i].cells*1.35&&o.cells>original[i].cells*.6,[called(o),o.width,original[i].width,o.cells,original[i].cells].join(' ')));
});

test('there is as much light as before, on every frame, and it is piled up nowhere',()=>{
  const list=now.map((o,i)=>[o,original[i]]).filter(([,a])=>a.light>500),share=list.map(([o,a])=>o.light/a.light);
  assert.ok(Math.abs(mean(share)-1)<.01&&Math.min(...share)>.95&&Math.max(...share)<1.05,[mean(share),Math.min(...share),Math.max(...share)].join(' '));
  // The cells that are lit as strongly as can be: on the mean as many as in the original and
  // no more than in the drawing before. On the frame with most of them there may be a sixth more.
  const full=all('full'),top=frames.map(l=>most(l,o=>o.full).full);
  assert.ok(full[3]<full[0]*1.06&&full[3]<full[2]*1.03&&top[3]<top[0]*1.17,said(full)+' | '+said(top));
  // Seed 10 on frame 51, where the light of the original already runs together.
  const [a,,c,d]=frames.map(l=>l.find(o=>o.seed===10&&o.n===51).full);
  assert.ok(d<c*1.05,said([a,c,d]));
});

test('the light lies on the bolts: hardly any of it is more than eight cells away, on the mean, on the worst frame and in strength',()=>{
  const far=all('far'),worst=frames.map(l=>most(l,o=>o.far)),strongest=frames.map(l=>most(l,o=>o.away));
  assert.ok(far[3]<.12&&far[3]<=far[2]&&far[1]>far[3]*15,said(far));
  assert.ok(worst[3].far<.8&&worst[1].far>20,worst.map(o=>round(o.far)+' '+called(o)).join(' → '));
  // A share says little where there is much light, so its strength counts by itself.
  assert.ok(strongest[3].away<strongest[0].away*1.35&&strongest[3].away<strongest[2].away,strongest.map(o=>round(o.away)+' '+called(o)).join(' → '));
});

test('no bolt closes a ring by itself, and bolts that cross close fewer than in the original and in the drawing before',()=>{
  const alone=['original','second','candidate'].map(form=>seeds.flatMap(seed=>own(seed,form))),share=alone.map(l=>100*mean(l.map(o=>+(o.ring>0)))),top=alone.map(l=>most(l,o=>o.ring));
  assert.ok(share[2]<.6&&top[2].ring<=12&&share[0]>10,said(share)+' | '+top.map(o=>o.ring+' '+called(o)+' bolt '+o.which).join(' → '));
  const ring=all('ring');
  assert.ok(ring[3]<ring[0]*.6&&ring[3]<ring[2]*1.05,said(ring));
  // Bolts next to each other may still cross and close one. The worst of it is known.
  const worst=frames.map(l=>most(l,o=>o.ring));
  assert.ok(worst[3].ring<worst[0].ring,worst.map(o=>o.ring+' '+called(o)).join(' → '));
});

test('a bolt is one piece: no part of a fork floats beside it, on the weak frames neither',()=>{
  // The cells of a bolt that cannot be reached from its largest piece.
  const loose=({w,h,color})=>{
    const seen=new Uint8Array(w*h),pieces=[];
    for(let i=0;i<w*h;i++){
      if(seen[i]||!inked(color[i]))continue;
      const stack=[i];
      let cells=0;
      seen[i]=1;
      while(stack.length){
        const j=stack.pop(),x=j%w,y=(j-x)/w;
        cells++;
        for(let v=Math.max(0,y-1);v<=Math.min(h-1,y+1);v++)for(let u=Math.max(0,x-1);u<=Math.min(w-1,x+1);u++){const q=v*w+u;if(!seen[q]&&inked(color[q])){seen[q]=1;stack.push(q);}}
      }
      pieces.push(cells);
    }
    return pieces.sort((a,b)=>b-a).slice(1);
  };
  let looked=0;
  for(const seed of [...seeds,24,36])for(let which=0;which<8;which++){
    const read=reader(seed,'candidate',only(which));
    for(let n=48;n<=56;n++){const f=read(n);if(!f.color.some(inked))continue;looked++;assert.deepEqual(loose(f),[],[seed,'F'+n,'bolt '+which].join(' '));}
  }
  assert.ok(looked>900,looked);
});

test('a bolt keeps the path it struck first, cools from its far end, lights up again on the beat of the original and never stands still',()=>{
  const kept=all('kept');
  assert.ok(kept[3]>kept[0]+8&&kept[3]>kept[2]-1,said(kept));
  // By the age of a strike: 2, 4 and 6 are the weak frames of the original, 3 and 5 the strong ones.
  const ages=new Map();
  for(const seed of seeds.slice(0,12))for(let which=0;which<8;which++){
    let strike=null;
    const read=reader(seed,'candidate',(paint,bolt,turn)=>{if(turn===which){const [{paths:[{pts}]}]=bolt;strike=[pts[0],pts.at(-1)];paint(...bolt);}});
    let age=0,before=null;
    for(let n=48;n<=56;n++){
      strike=null;
      const f=read(n);
      if(!strike)continue;
      age++;
      const [[ax,ay],[bx,by]]=strike,long=(bx-ax)**2+(by-ay)**2,row=ages.get(age)??ages.set(age,{white:[],near:[],far:[],moved:[]}).get(age),count=[0,0,0];
      let moved=0;
      f.color.forEach((v,i)=>{
        if(before)moved+=v!==before[i];
        if((v&255)!==255||!inked(v))return;
        const along=((i%f.w+f.ox-ax)*(bx-ax)+(Math.floor(i/f.w)+f.oy-ay)*(by-ay))/long;
        count[0]++;count[1]+=along<.2;count[2]+=along>.8;
      });
      row.white.push(count[0]);row.near.push(count[1]);row.far.push(count[2]);
      if(before)row.moved.push(moved);
      before=f.color.slice();
    }
  }
  const [white,near,far]=['white','near','far'].map(key=>[1,2,3,4,5,6].map(age=>mean(ages.get(age)[key]))),told=[white,near,far].map(said).join(' | ');
  // White at the strike, less on every weak frame, more again on every strong one.
  assert.ok(white[0]>white[2]&&white[1]<white[2]*.85&&white[3]<white[2]*.6&&white[4]>white[3]*1.4&&white[5]<white[4]*.5,told);
  // The far fifth of a bolt has none of it on the first two weak frames, and the fifth at
  // the hand keeps most of it. On the last one what is left of it runs out at the far end.
  assert.ok(far[1]<1&&far[3]<1&&far[2]>8&&far[4]>3&&far[5]>3,told);
  assert.ok([1,3,5].every(weak=>near[weak]>near[2]*.7),told);
  for(const age of [2,3,4,5,6])assert.ok(Math.min(...ages.get(age).moved)>15,age+' '+Math.min(...ages.get(age).moved));
});

test('from frame to frame it changes no more than the original does, in cells and in brightness',()=>{
  const steps=frames.map(list=>{
    const cells=[],shine=[];
    list.forEach((o,i)=>{const b=list[i-1];if(b&&b.seed===o.seed&&b.n===o.n-1){cells.push(Math.abs(o.cells-b.cells));shine.push(Math.abs(o.shine-b.shine));}});
    return [mean(cells),mean(shine),Math.max(...shine)];
  });
  assert.ok(steps[3][0]<steps[0][0]&&steps[3][1]<steps[0][1]*1.3&&steps[3][2]<steps[0][2]*1.4,steps.map(said).join(' | '));
});

test('a fork that is clear leaves as it did, and one that would come back ends before it touches',()=>{
  const line=(pts,w=1)=>({w,pts}),bend=(from,to,n)=>Array.from({length:n+1},(_,i)=>[from[0]+(to[0]-from[0])*i/n,from[1]+(to[1]-from[1])*i/n]);
  // A stroke that only puts the lights, at the points where the real one does.
  const lay=(q,{paths})=>{for(const {pts} of paths)for(let i=0;i<pts.length-1;i+=3)q.glow(...pts[i],4,'c',1);};
  const strike=(...paths)=>{
    const lights=[],cells=new Set(),bolt={paths:paths.map(([pts,w])=>line(pts,w))};
    createBurstBolts(lay)({glow:(x,y)=>lights.push([x,y]),px:(x,y)=>cells.add(x+','+y)},bolt,.9,['a','b','c','d','e','f','g','h'],1,{},()=>bolt,1);
    return {lights,cells};
  };
  const trunk=bend([0,-60],[60,-60],20),free=bend([30,-60],[45,-75],6);
  const {lights}=strike([trunk,1],[free,.55]);
  // Seven lights on the trunk, two on the fork, and none of them has moved.
  assert.deepEqual(lights.map(([x,y])=>[round(x),round(y)]),[...[0,3,6,9,12,15,18].map(i=>trunk[i]),free[0],free[3]].map(([x,y])=>[round(x),round(y)]));
  // An arch from the trunk back to the trunk closes a ring when it is drawn as it is.
  const arch=Array.from({length:13},(_,i)=>[30+12*(1-Math.cos(i/12*Math.PI)),-60-12*Math.sin(i/12*Math.PI)]);
  const closed=cells=>{
    const seen=new Set(),stack=[[-5,-90]];
    let shut=0;
    while(stack.length){const [x,y]=stack.pop(),k=x+','+y;if(x<-6||x>70||y<-95||y>-25||seen.has(k)||cells.has(k))continue;seen.add(k);stack.push([x+1,y],[x-1,y],[x,y+1],[x,y-1]);}
    for(let x=-5;x<=69;x++)for(let y=-94;y<=-26;y++)shut+=!seen.has(x+','+y)&&!cells.has(x+','+y);
    return shut;
  };
  const {cells}=strike([trunk,1],[arch,.55]),bare=strike([trunk,1]).cells;
  assert.equal(closed(cells),0);
  assert.ok(cells.size>bare.size+20,[cells.size,bare.size].join(' '));
  const ring=new Set(bare);
  for(const [x,y] of arch.flatMap((q,i)=>i?bend(arch[i-1],q,8):[q]))ring.add(Math.floor(x)+','+Math.floor(y));
  assert.ok(closed(ring)>100);
});

test('it is the same for every version of the table, and none of these measures looks at the wrong drawing',()=>{
  assert.deepEqual(versions,{original:undefined,first:'flung-bolts',second:'flung-bolts-lit',candidate:'flung-bolts-burst'});
  assert.ok(frames.every(l=>l.length===original.length)&&original.length>=seeds.length*6);
  // What the reviews found in the drawings before is found here too.
  const at=(list,seed,n)=>list.find(o=>o.seed===seed&&o.n===n);
  assert.ok(at(first,8,55).far>50&&at(second,8,55).far<1&&at(now,8,55).far<1);
  assert.ok(at(now,8,55).shine>at(second,8,55).shine+3&&at(now,8,55).shine>at(first,8,55).shine+30);
  assert.equal(only(3).length,3);
});
