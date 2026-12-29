// The five new drawings of the first water, measured beside their originals in the whole effect,
// with the light and without, before both backgrounds: what can be told of the layer, how much of it
// is solid white, whether it moves and whether a frame is empty. One mean that is high enough proves
// little, so the single frames have a floor as well, and what each drawing is about is looked at in
// itself: the barrel under the lip, the tearing foam, the column that ends in points and runs up,
// the neck that parts, the stream that frays. tools/water-batch-1/report.mjs prints the same measures.
import test from 'node:test';
import assert from 'node:assert/strict';
import {noise2,tileNoise} from '../upstream/src/core/index.js';
import {createFrayedStream,createTornFoam} from '../src/effects/material-parts/water-forms.js';
import {around,counts,effects,moved,told,waterDrawing} from '../tools/water-batch-1/drawings.js';

const two=['original','candidate'],mean=(rows,k,key)=>rows.reduce((n,r)=>n+r.of[k][key],0)/rows.length;
function measure(name,seeds,step=1){
  const {spans:[[from,to]]}=effects[name],rows=[];
  for(const seed of seeds){
    const made=two.map(form=>[waterDrawing(name,'smoke',seed,form),around(name,seed,form)]),last=[];
    for(let n=from;n<=to;n+=step)rows.push({seed,n,said:name+' s'+seed+' F'+n,of:made.map(([alone,whole],k)=>{
      const read=alone.read(n),f={w:read.w,h:read.h,color:read.color.slice(),light:read.light.slice()},all={...counts(f),...Object.fromEntries(Object.entries(told(whole(n))).map(([key,v])=>['whole'+key,v])),moved:last[k]?moved(f,last[k]):0};
      last[k]=f;
      return all;
    })});
  }
  // A frame with nothing in it is one in the original too, and the other way round.
  for(const {said,of:[was,now]} of rows)assert.equal(now.cells>0,was.cells>0,said);
  return rows.filter(r=>r.of[0].cells);
}
// The layer alone as rows of colours, with where the effect stands.
function frames(name,seed,form){
  const d=waterDrawing(name,'smoke',seed,form);
  return Array.from({length:effects[name].length},(_,n)=>{
    const {w,h,color}=d.read(n),c=color.slice(),row=y=>{let k=0;for(let x=0;x<w;x++)k+=!!c[y*w+x];return k;};
    return {w,h,c,x:d.x,y:d.y,row,cells:c.reduce((k,v)=>k+!!v,0)};
  });
}
const lit=c=>(c&255)*.3+(c>>>8&255)*.59+(c>>>16&255)*.11;
const seeds=[5,17,53,1];

test('the wave is told from what lies behind it as well as before, and moves more',()=>{
  const rows=measure('wave',seeds,2),body=rows.filter(r=>r.n<=60);
  for(const {said,of:[was,now]} of body)assert.ok(now.wholedark>=was.wholedark*.7&&now.wholebright>=was.wholebright*.68,[said,JSON.stringify([was,now])].join(' '));
  assert.ok(mean(rows,1,'wholedark')>=mean(rows,0,'wholedark')&&mean(rows,1,'wholebright')>=mean(rows,0,'wholebright')*1.03);
  assert.ok(mean(rows,1,'white')<=mean(rows,0,'white')*1.1&&mean(rows,1,'moved')>=mean(rows,0,'moved')*1.3);
});

test('under the lip there is a dark barrel while it falls, and it is gone soon after it has landed',()=>{
  for(const seed of seeds){
    const [was,now]=two.map(form=>frames('wave',seed,form)),dark=f=>f.c.reduce((k,v)=>k+(v&&lit(v)<70),0);
    // It opens from frame to frame, and the hill of the original has no such place.
    for(const [n,least] of [[30,1.35],[34,1.4],[35,1.4]])assert.ok(now[n].cells>=was[n].cells*(n>30?1.35:1.1)&&dark(now[n])>=dark(was[n])*least+200,[seed,n,dark(was[n]),dark(now[n])].join(' '));
    assert.ok(dark(now[35])>dark(now[30])&&dark(now[30])>dark(now[24]),String(seed));
    // The lip lands on frame 36.
    assert.ok(dark(now[39])<dark(now[35])*.45&&dark(now[42])<dark(now[35])*.2,[seed,dark(now[35]),dark(now[39]),dark(now[42])].join(' '));
    for(const n of [46,50,60])assert.ok(Math.abs(now[n].cells/was[n].cells-1)<.2,[seed,n].join(' '));
  }
});

test('the foam is less white, is told more easily before a bright background, and tears as it falls',()=>{
  const rows=measure('foam',seeds);
  for(const {said,of:[was,now]} of rows.filter(r=>r.of[0].wholedark>40))assert.ok(now.wholedark>=was.wholedark*.75&&now.wholebright>=was.wholebright*.6,[said,JSON.stringify([was,now])].join(' '));
  assert.ok(mean(rows,1,'white')<=mean(rows,0,'white')*.8&&mean(rows,1,'wholebright')>=mean(rows,0,'wholebright')*1.25&&mean(rows,1,'wholedark')>=mean(rows,0,'wholedark'));
  // Holes and rims: of its cells, more lie at an edge while it falls than in the heap of balls.
  let more=0;
  for(const seed of seeds){
    const edge=f=>f.c.reduce((k,v,i)=>k+(v&&[1,-1,f.w,-f.w].some(d=>!f.c[i+d])),0)/f.cells,[was,now]=two.map(form=>frames('foam',seed,form));
    for(const n of [54,56,58,60])more+=edge(now[n])-edge(was[n]);
    // One body right after the wave has broken.
    assert.ok(edge(now[42])<edge(was[42]),seed+' '+[edge(was[42]),edge(now[42])]);
  }
  assert.ok(more/16>.06,String(more/16));
});

test('a puff is there for as long as in the original, wherever it is, and an old one has holes',()=>{
  const draw=createTornFoam(noise2),ramp=Array.from({length:9},(_,i)=>i),cells=(x,y,vx,vy,r,g)=>{const at=new Set();draw({px:(X,Y)=>at.add(X+','+Y)},ramp,[{x,y,vx,vy,r0:r,r1:r,life:1-g,max:1,delay:0}]);return at.size;};
  // The original draws a puff until it is .6 of a cell, and a single dot below .9.
  const size=(r,g)=>{const t=Math.min(1,Math.max(0,(g-.7)/.3));return r*(1-t*t*(3-2*t));};
  let last=0,small=0;
  for(let r=2;r<5;r+=.13)for(let g=.85;g<1;g+=.005)for(const x of [3.02,3.4,3.97])for(const y of [-9.6,-2.45,-1]){
    const n=cells(x,y,14,30,r,g);
    if(size(r,g)<=.6){assert.equal(n,0,[r,g].join(' '));continue;}
    assert.ok(n>0,[r,g,x,y,size(r,g)].join(' '));
    if(size(r,g)<.9){small++;last+=n;}
  }
  assert.ok(small>30&&last/small<3,[small,last/small].join(' '));
  assert.equal(cells(3,-9,0,0,4,.2)>0&&draw({px:()=>assert.fail()},ramp,[{delay:.1}]),true);
  const share=g=>cells(3.5,-20,40,-30,6,g)/size(6,g)**2;
  assert.ok(share(.6)<share(.1)*.95,[share(.1),share(.6)].join(' '));
});

test('the column ends in points and not in a straight cut, is less of a white rod, and keeps its body',()=>{
  const rows=measure('column',seeds,2);
  for(const {said,n,of:[was,now]} of rows){
    // From its second frame to the time when it begins to tear.
    if(n>=37&&n<=88)assert.ok(now.wholedark>=was.wholedark*.65&&now.wholebright>=was.wholebright*.72,[said,JSON.stringify([was,now])].join(' '));
    // Its last frames are much smaller than the original's, but none is empty.
    assert.ok(now.cells>=was.cells*.2,[said,was.cells,now.cells].join(' '));
  }
  assert.ok(mean(rows,1,'white')<=mean(rows,0,'white')*.7&&mean(rows,1,'lump')<=mean(rows,0,'lump')*.55);
  assert.ok(mean(rows,1,'wholebright')>=mean(rows,0,'wholebright')*1.15&&mean(rows,1,'wholedark')>=mean(rows,0,'wholedark')*.92);
  for(const seed of seeds){
    const [was,now]=two.map(form=>frames('column',seed,form).slice(38,86).map(f=>{let y=0;while(!f.row(y))y++;return f.row(y);}));
    assert.ok(Math.max(...now)<=8&&was.reduce((n,v)=>n+v,0)/48>18,seed+' '+now.join());
  }
});

test('the water in the column runs up, and the column sinks when it is over',()=>{
  // Two frames are more alike when the first one is moved up than when it is left or moved down.
  const other=(list,by)=>{
    let sum=0,k=0;
    for(let n=0;n+1<list.length;n++)for(let i=0;i<list[n].c.length;i++){const p=list[n].c[i+by*list[n].w],q=list[n+1].c[i];if(p&&q){sum+=Math.abs(lit(p)-lit(q));k++;}}
    return sum/k;
  };
  for(const seed of seeds){
    const all=frames('column',seed,'candidate'),list=all.slice(48,78),[up,still,down]=[2,0,-2].map(by=>other(list,by));
    assert.ok(up<still*.95&&up<down*.8,[seed,up,still,down].join(' '));
    const top=f=>{let y=0;while(!f.row(y))y++;return f.y-y;},tops=[36,38,40,46].map(n=>top(all[n])),ends=[78,86,90,94,97].map(n=>top(all[n]));
    assert.ok(tops.every((v,i)=>!i||v>tops[i-1])&&ends.every((v,i)=>!i||v<ends[i-1]),[seed,tops,ends].join(' | '));
    // At the moment it breaks out it is as heavy as the original.
    const was=frames('column',seed,'original');
    for(const n of [37,38,39,40])assert.ok(all[n].cells>=was[n].cells*.95,[seed,n,was[n].cells,all[n].cells].join(' '));
  }
});

test('the jet has a wide foot, a neck and a bead, parts at the neck while it falls, and is nowhere less than the original',()=>{
  const rows=measure('spring',seeds);
  for(const {said,of:[was,now]} of rows)assert.ok(now.cells>=was.cells&&now.wholedark>=was.wholedark&&now.wholebright>=was.wholebright&&now.wholedarkOff>=was.wholedarkOff*.95&&now.wholebrightOff>=was.wholebrightOff*.9&&now.lump<=80,[said,JSON.stringify([was,now])].join(' '));
  for(const seed of seeds){
    const [was,now]=two.map(form=>frames('spring',seed,form)),rows=f=>{const all=Array.from({length:f.h},(_,y)=>f.row(y)),from=all.findIndex(Boolean),to=all.findLastIndex(Boolean);return all.slice(from,to+1);};
    for(const n of [15,16,17]){
      const w=rows(now[n]),neck=Math.min(...w.slice(3,-6)),bead=Math.max(...w.slice(0,3)),foot=Math.max(...w.slice(-4));
      assert.ok(bead>neck&&foot>=neck*3,[seed,n,w].join(' '));
    }
    // Rows with nothing in them lie in between only while it falls, and never in the original.
    for(const n of [15,16,17,18,19])assert.ok(rows(now[n]).every(Boolean),seed+' '+n);
    for(const n of [21,22,23,24])assert.ok(rows(now[n]).some(v=>!v)&&rows(was[n]).every(Boolean),seed+' '+n);
    assert.ok(now[18].cells>now[22].cells&&now[22].cells>now[25].cells&&now[25].cells>now[26].cells);
  }
});

test('the stream is told more easily before both backgrounds, frays into strands and is not cut off',()=>{
  const rows=measure('stream',seeds);
  for(const {said,of:[was,now]} of rows)assert.ok(now.cells>=was.cells*.88&&now.wholedark>=was.wholedark*.87&&now.wholebright>=was.wholebright*.9&&now.lump<=490,[said,JSON.stringify([was,now])].join(' '));
  assert.ok(mean(rows,1,'wholedark')>=mean(rows,0,'wholedark')*1.03&&mean(rows,1,'wholebright')>=mean(rows,0,'wholebright')*1.12&&mean(rows,1,'moved')>=mean(rows,0,'moved')*1.25&&mean(rows,1,'lump')<mean(rows,0,'lump'));
});

test('the strands of the stream are one at the nozzle and apart at its end, and what has left them flies on',()=>{
  const draw=createFrayedStream(tileNoise),ramp=Array.from({length:9},(_,i)=>i),L=120,at=(ph,S)=>{const cells=new Set();draw({px:(x,y)=>cells.add(x+','+y)},ramp,ph,L,S);return cells;};
  // How many separate runs of cells there are in a column.
  const runs=(cells,x)=>{let k=0;for(let y=-20,on=false;y<70;y++){const now=cells.has(x+','+y);k+=now&&!on;on=now;}return k;};
  for(const S of [3,17,53]){
    let most=0,alike=[0,0,0];
    for(let n=0;n<30;n++){
      const cells=at(n/30,S),next=at((n+1)/30,S);
      for(let x=0;x<L*.35;x++)assert.equal(runs(cells,x),1,[S,n,x].join(' '));
      most+=Math.max(...Array.from({length:26},(_,i)=>runs(cells,98+i)));
      // In front of the strands: how much of it is there again on the next frame, moved on, left and moved back.
      for(const cell of cells){
        const [x,y]=cell.split(',').map(Number);
        if(x>L*1.02)[8,0,-8].forEach((by,k)=>{for(let j=-1;j<=2;j++)if(next.has(x+by+','+(y+j))){alike[k]++;break;}});
      }
    }
    assert.ok(most/30>=2.2,S+' '+most/30);
    assert.ok(alike[0]>alike[1]*1.2&&alike[0]>alike[2]*1.2,[S,alike].join(' '));
  }
});
