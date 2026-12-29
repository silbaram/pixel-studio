// The four new drawings of the wind, measured beside their originals in the whole effect, with the
// light and without, before both backgrounds: what can be told of the layer, how much of it is solid
// white, whether it moves and whether a frame is empty. One mean that is high enough proves little,
// so the single frames have a floor as well, and what each drawing is about is looked at in itself:
// the dust that is one torn sheet and is dragged along, the arms that wind in to the eye of the
// cloud, the air that lies flat on the floor, the bands without gaps.
// tools/wind-batch-1/report.mjs prints the same measures.
import test from 'node:test';
import assert from 'node:assert/strict';
import {rng} from '../upstream/src/core/index.js';
import {createCoiledCloud,createLongGusts,createSweptDust,draggedLooks} from '../src/effects/material-parts/wind-forms.js';
import {around,counts,effects,moved,told,windDrawing} from '../tools/wind-batch-1/drawings.js';

const two=['original','candidate'],mean=(rows,k,key)=>rows.reduce((n,r)=>n+r.of[k][key],0)/rows.length;
function measure(name,seeds,step=1){
  const {length}=effects[name],rows=[];
  for(const seed of seeds){
    const made=two.map(form=>[windDrawing(name,'smoke',seed,form),around(name,seed,form)]);
    const read=(d,n)=>{const f=d.read((n+length)%length);return {w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()};};
    for(let n=0;n<length;n+=step)rows.push({seed,n,said:name+' s'+seed+' F'+n,of:made.map(([alone,whole])=>{
      const before=read(alone,n-1),f=read(alone,n);
      return {...counts(f),...Object.fromEntries(Object.entries(told(whole(n))).map(([key,v])=>['whole'+key,v])),moved:moved(f,before)};
    })});
  }
  // They go round without an end, so every frame has something.
  for(const {said,of:[was,now]} of rows)assert.ok(was.cells>0&&now.cells>0,said);
  return rows;
}
// The layer alone, with where the effect stands.
function frames(name,seed,form){
  const d=windDrawing(name,'smoke',seed,form);
  return Array.from({length:effects[name].length},(_,n)=>{const {w,h,color}=d.read(n);return {w,h,c:color.slice(),x:d.x,y:d.y};});
}
// How many cells stand alone or in twos, and the largest group, as shares of all cells.
function groups({w,h,c}){
  const seen=new Uint8Array(w*h);
  let all=0,small=0,most=0;
  for(let i=0;i<c.length;i++)if(c[i]>>>24&&!seen[i]){
    const stack=[i];let n=0;seen[i]=1;
    while(stack.length){
      const k=stack.pop(),x=k%w,y=Math.floor(k/w);n++;
      for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){
        const X=x+u,Y=y+v,j=Y*w+X;
        if(X>=0&&Y>=0&&X<w&&Y<h&&c[j]>>>24&&!seen[j]){seen[j]=1;stack.push(j);}
      }
    }
    all+=n;if(n<3)small+=n;most=Math.max(most,n);
  }
  return {all,small:small/all,most:most/all};
}
const lit=c=>(c&255)*.3+(c>>>8&255)*.59+(c>>>16&255)*.11;
const seeds=[4,5,17,53];

test('the dust is told on every frame at least as well as before, on a dark ground and on a bright one',()=>{
  const rows=measure('dust',seeds,2);
  for(const {said,of:[was,now]} of rows)assert.ok(now.wholedark>=was.wholedark*1.5&&now.wholebright>=was.wholebright*.9,[said,JSON.stringify([was,now])].join(' '));
  for(const key of ['wholedark','wholedarkOff'])assert.ok(mean(rows,1,key)>=mean(rows,0,key)*2.5,key);
  for(const key of ['wholebright','wholebrightOff'])assert.ok(mean(rows,1,key)>=mean(rows,0,key)*1.5,key);
  // It says more with fewer cells, moves, and has nothing white.
  assert.ok(mean(rows,1,'cells')<=mean(rows,0,'cells')*.95&&mean(rows,1,'moved')>=mean(rows,0,'moved')*5&&mean(rows,1,'white')===0);
});

test('the dust holds together as torn sheets with their light above, and lies low',()=>{
  for(const seed of seeds){
    const now=frames('dust',seed,'candidate'),was=frames('dust',seed,'original');
    let above=0,below=0,most=0;
    now.forEach((f,n)=>{
      const g=groups(f);
      assert.ok(g.small<.03,[seed,n,g.small].join(' '));
      most+=g.most;
      for(let i=f.w;i<f.c.length-f.w;i++)if(f.c[i]){
        const top=!f.c[i-f.w],foot=!f.c[i+f.w];
        if(top&&!foot)above+=lit(f.c[i])/1e3;else if(foot&&!top)below+=lit(f.c[i])/1e3;
      }
      // No higher than the original goes, by more than a cell or two.
      const first=q=>Math.floor(q.c.findIndex(v=>v)/q.w)-q.y;
      assert.ok(first(f)>=first(was[n])-3,[seed,n,first(f),first(was[n])].join(' '));
    });
    assert.ok(most/now.length>.6&&above>below*1.15,[seed,most/now.length,above,below].join(' '));
  }
});

// One puff that goes round: what is drawn, and where its head is.
function puff(age,back,look=draggedLooks['nature/tornado#solid']){
  const cells=[],one=(t,loop,n,seed,life,draw)=>draw(age,1,{range:(a,b)=>(a+b)/2},0);
  createSweptDust(one,rng,{...look,tear:0,arcs:0})({px:(x,y,c)=>cells.push([x,y,c])},['0','1','2','3','4'],0,0,1,back);
  const {turn:[a,b]}=look;
  return {cells,angle:Math.PI+(a+b)/2*age};
}
test('a puff of dust is dragged behind its head, the way the wind of the original turns, and is drawn once',()=>{
  // Straight in front it goes to the left, so its tail lies to the right, and behind the other way round.
  for(const [back,at] of [[false,.5*Math.PI],[true,1.5*Math.PI]]){
    let found=0;
    for(let age=.2;age<.9;age+=.01){
      const {cells,angle}=puff(age,back),a=angle%(2*Math.PI);
      if(Math.abs(a-at)>.12||!cells.length)continue;
      const xs=cells.map(([x])=>x),side=back?-1:1;
      found++;
      assert.ok(Math.max(...xs)*side+Math.min(...xs)*side>2,[back,age,Math.min(...xs),Math.max(...xs)].join(' '));
      assert.equal(new Set(cells.map(([x,y])=>x+','+y)).size,cells.length);
    }
    assert.ok(found,String(back));
  }
});

test('the cloud is told better on a dark ground and no worse on a bright one, moves more, and nothing of it is white',()=>{
  const rows=measure('cloud',seeds,2);
  for(const {said,of:[was,now]} of rows)assert.ok(now.wholedark>=was.wholedark*.72&&now.wholebright>=was.wholebright*.68,[said,JSON.stringify([was,now])].join(' '));
  for(const key of ['wholedark','wholedarkOff'])assert.ok(mean(rows,1,key)>=mean(rows,0,key)*1.12,key);
  for(const key of ['wholebright','wholebrightOff'])assert.ok(mean(rows,1,key)>=mean(rows,0,key)*.98,[key,mean(rows,0,key),mean(rows,1,key)].join(' '));
  assert.ok(mean(rows,1,'moved')>=mean(rows,0,'moved')*1.5&&mean(rows,1,'white')===0);
  assert.ok(Math.abs(mean(rows,1,'cells')/mean(rows,0,'cells')-1)<.15);
});

// The cloud by itself, half by half, in steps instead of colours.
const g={FH:100,ax:()=>0,rad:()=>40},ramp=['0','1','2','3','4','5','6','7','8'];
function cloud(t,back,flash=0,seed=30){
  const px=new Map(),blend=new Map();
  assert.equal(createCoiledCloud(rng,(a,b,k)=>k?a+'>'+b+'*'+k.toFixed(3):a)({px:(x,y,c)=>px.set(x+','+y,c),blend:(x,y,c,a)=>blend.set(x+','+y,[c,a])},ramp,g,t,seed,back,flash),true);
  return {px,blend};
}
test('its arms are steps of light and shade, the flash leaves their undersides dark, and the eye lets the air behind through',()=>{
  for(const t of [0,.4,1.1,1.7]){
    const [far,near]=[true,false].map(back=>cloud(t,back));
    // The eye belongs to the far half, and is no solid spot.
    assert.ok(far.blend.size>200&&!near.blend.size&&[...far.blend.values()].every(([,a])=>a<1),String(t));
    // From the top of an arm to its underside it gets darker.
    let down=0,up=0;
    for(const [key,c] of near.px){const [x,y]=key.split(',').map(Number),under=near.px.get(x+','+(y+1));if(under!==undefined&&under!==c)+under<+c?down++:up++;}
    assert.ok(down>up*2,[t,down,up].join(' '));
    assert.ok(new Set(near.px.values()).size>=5);
    const lit=cloud(t,false,1);
    assert.equal(lit.px.size,near.px.size);
    const share=[...lit.px.values()].map(v=>[+v[0],+v.split('*')[1]]),of=(a,b)=>{const own=share.filter(([s])=>s>=a&&s<=b);return own.reduce((n,[,k])=>n+k,0)/own.length;};
    assert.ok(of(5,6)>.5&&of(1,2)<.15,[of(5,6),of(1,2)].join(' '));
  }
});

test('the arms wind in to the eye and turn as the cloud of the original does, half a round in a second',()=>{
  // After a whole loop everything is where it was; the two long arms are there again after half of one, but not as they were.
  const cells=(t,back)=>[...cloud(t,back).px.keys()],same=(a,b)=>{const s=new Set(b);return a.filter(k=>s.has(k)).length/a.length;};
  for(const back of [false,true])assert.ok(same(cells(0,back),cells(2,back))>.999&&same(cells(0,back),cells(.5,back))<.95);
  // An arm lies further out at its tail than at its head: the rim in front moves to the left, as in the original.
  const {length}=effects.cloud;
  for(const seed of [4,17]){
    const shift=two.map(form=>{
      const all=frames('cloud',seed,form);let sum=0;
      for(let n=0;n<length;n+=4){
        const a=all[n],b=all[(n+1)%length];let best=0,most=-1;
        // The front of the cloud: how far a row of light and shade has gone from one frame to the next.
        for(let d=-5;d<=5;d++){let hit=0;for(let y=a.y-103;y<a.y-88;y++)for(let x=a.x-22;x<a.x+22;x++){const i=y*a.w+x;if(a.c[i]&&b.c[i+d])hit-=Math.abs(lit(a.c[i])-lit(b.c[i+d]));else hit-=60;}if(!best&&most===-1||hit>most){most=hit;best=d;}}
        sum+=best;
      }
      return sum/(length/4);
    });
    assert.ok(shift[1]<-.8&&shift[0]<=0,[seed,...shift].join(' '));
  }
});

test('the air at the feet can be told at last, on every frame and on both grounds, and lies flat on the floor',()=>{
  const rows=measure('eddy',[5,17,53,1]);
  for(const {said,of:[was,now]} of rows)assert.ok(now.wholedark>=was.wholedark+15&&now.wholebright>=was.wholebright+15,[said,JSON.stringify([was,now])].join(' '));
  for(const key of ['wholedark','wholebright','wholedarkOff','wholebrightOff'])assert.ok(mean(rows,1,key)>=mean(rows,0,key)*3.5,key);
  assert.ok(mean(rows,1,'moved')>=mean(rows,0,'moved')*2.5&&Math.abs(mean(rows,1,'cells')/mean(rows,0,'cells')-1)<.2&&mean(rows,1,'white')===0);
  for(const seed of [5,17,53]){
    const wide=[],high=[];
    for(const f of frames('eddy',seed,'candidate')){
      const on=[...f.c.keys()].filter(i=>f.c[i]),xs=on.map(i=>i%f.w-f.x),ys=on.map(i=>Math.floor(i/f.w)-f.y);
      wide.push(Math.max(...xs)-Math.min(...xs)+1);high.push(Math.max(...ys)-Math.min(...ys)+1);
      assert.ok(Math.min(...ys)>=-16,String(seed));
    }
    const sum=a=>a.reduce((n,v)=>n+v,0);
    assert.ok(sum(wide)>sum(high)*2.4,[seed,sum(wide),sum(high)].join(' '));
  }
});

test('the bands of the blizzard are whole lines and no dots, and are told on every frame at least as well',()=>{
  const rows=measure('gusts',[17,53,5,1]);
  for(const {said,of:[was,now]} of rows)assert.ok(now.wholedark>=was.wholedark&&now.wholebright>=was.wholebright,[said,JSON.stringify([was,now])].join(' '));
  for(const key of ['wholedark','wholedarkOff'])assert.ok(mean(rows,1,key)>=mean(rows,0,key)*1.6,key);
  for(const key of ['wholebright','wholebrightOff'])assert.ok(mean(rows,1,key)>=mean(rows,0,key)*1.8,key);
  // Their heads are white, as in the original, and there are more cells of them now.
  assert.ok(mean(rows,1,'white')<=mean(rows,0,'white')*1.9);
  for(const seed of [17,53,5]){
    const [was,now]=two.map(form=>frames('gusts',seed,form).map(groups)),share=(list,key)=>list.reduce((n,g)=>n+g[key],0)/list.length;
    assert.ok(share(now,'small')<=share(was,'small')*.5&&share(now,'small')<.14,[seed,share(was,'small'),share(now,'small')].join(' '));
  }
});

test('one band by itself: without a gap to where its tail breaks up, every third one strong, the same way round as before',()=>{
  const band=(i,front,age=.3)=>{
    const cells=[],one=(t,loop,n,seed,life,draw)=>draw(age,.7,{range:(a,b)=>(a+b)/2},i);
    createLongGusts(one)({px:(x,y,c)=>cells.push([x,y,+c])},ramp,0,96,1,front,(h,H)=>4+28*(h/H)**1.35,()=>0);
    return cells;
  };
  let strong=0,thin=0;
  for(const age of [.1,.2,.3,.4,.5])for(const front of [false,true])for(const i of [0,1]){
    const cells=band(i,front,age);
    if(!cells.length)continue;
    const line=cells.filter(([, ,c])=>front?c>4:c>2);
    // The head of the band: each cell touches the one before it.
    for(let k=1;k<Math.floor(line.length*.6);k++)assert.ok(Math.abs(line[k][0]-line[k-1][0])<=1&&Math.abs(line[k][1]-line[k-1][1])<=1,[i,front,age,k].join(' '));
    if(front){if(i%3)thin+=cells.length-line.length;else strong+=cells.length-line.length;}
  }
  // The shade under a strong band is what makes it thick; a thin one has none.
  assert.ok(strong>40&&thin===0,[strong,thin].join(' '));
});

test('beside the snow that is confirmed the bands are told as well as beside the original',()=>{
  const rows=measure('snow',[17,5,1],3);
  assert.ok(mean(rows,1,'wholedark')>=mean(rows,0,'wholedark')*1.5&&mean(rows,1,'wholebright')>=mean(rows,0,'wholebright')*1.5,JSON.stringify([0,1].map(k=>[mean(rows,k,'wholedark'),mean(rows,k,'wholebright')])));
});
