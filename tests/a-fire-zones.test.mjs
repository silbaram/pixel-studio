import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fireZones,origin,size,hold,period,stop,last} from '../tools/material-research/fire-zones.js';
import {fireInk} from '../tools/material-research/study-paint.js';
import {composite} from '../upstream/src/core/fx.js';

const seeds=[53,5,17,79,3,73],shapes=['floor','strip','wall'];
const empty=f=>!f.color.some(Boolean)&&!f.light.some(Boolean);
const area=f=>f.color.reduce((n,c)=>n+Number((c>>>24)>=128),0);
function height(f){
  const top=f.color.findIndex(Boolean),end=f.color.findLastIndex(Boolean);
  return top<0?0:Math.floor(end/f.w)-Math.floor(top/f.w)+1;
}
function changed(a,b){
  return a.color.reduce((n,c,i)=>n+Number(c!==b.color[i]),0);
}
function edge(f){
  const w=f.w,h=f.h;
  for(const a of [f.color,f.light]){
    for(let x=0;x<w;x++)if(a[x]||a[(h-1)*w+x])return true;
    for(let y=0;y<h;y++)if(a[y*w]||a[(y+1)*w-1])return true;
  }
  return false;
}

test('one seed and one set of sites isolate the footprint from the taller wall',()=>{
  for(const seed of [...seeds,0,4294967295]){
    const s=fireZones(seed);
    for(const n of [8,32,120,stop+9,stop+18]){
      assert.deepEqual(s.read(n,0,'floor'),s.read(n,0,'strip'));
    }
    for(const a of [0,15,30,45,60,90,37]){
      const ground=h=>s.read(120,a,h,'ground');
      const disk=ground('floor'),strip=ground('strip');
      assert.deepEqual(strip,ground('wall'));
      const ratio=Math.sin(a*Math.PI/180);
      assert.ok(Math.abs(height(disk)-128*ratio)<=4);
      assert.ok(Math.abs(height(strip)-12*ratio)<=2);
      assert.ok(disk.color[origin[1]*disk.w+origin[0]]);
    }
    const base=height(s.read(120,0,'floor','flame')),wall=height(s.read(120,0,'wall','flame'));
    console.log('seed',seed,'at 120 side flame height',base,wall);
    assert.ok(wall>base*1.5);
  }
});

test('hold loop repeats exactly, including sparks released in the previous cycle',()=>{
  for(const seed of seeds){
    const s=fireZones(seed);
    for(const h of shapes){
      const first=s.read(hold,30,h),before=s.read(hold-1,30,h),end=s.read(stop-1,30,h);
      assert.equal(stop-hold,period);
      assert.deepEqual(before,end);
      assert.deepEqual(s.read(hold-4,30,h),s.read(stop-4,30,h));
      assert.equal(changed(end,first),changed(before,first));
      assert.ok(changed(end,first)>0);
      assert.deepEqual(s.read(hold-1,60,h,'ash'),s.read(stop-1,60,h,'ash'));
    }
  }
});

test('feed starts in the middle, stops at 180 and leaves independently ageing debris',()=>{
  const palette=new Set(fireInk.slice(0,7).map(c=>c>>>0));
  for(const seed of seeds){
    const s=fireZones(seed);
    assert.ok(s.events.length&&s.events.every(q=>q.at<stop&&q.at+q.life<=last));
    assert.ok(s.events.some(q=>q.at+q.life>stop+30&&q.smoke));
    for(const h of shapes){
      const ground=n=>s.read(n,45,h,'ground');
      assert.ok(empty(s.read(0,45,h)));
      assert.ok(area(ground(8))<area(ground(20)));
      assert.ok(area(ground(20))<area(ground(32)));
      assert.ok(area(ground(stop+12))<area(ground(stop)));
      assert.ok(empty(ground(stop+29)));
      assert.ok(empty(s.read(stop+29,45,h,'flame')));
      assert.ok(!empty(s.read(stop+19,45,h,'ash')));
      assert.ok(empty(s.read(last,45,h)));
      assert.ok(s.read(120,45,h,'flame').color.every(c=>!c||palette.has(c)));
    }
  }
});

test('the fixed centre stays lit through the hold, including the wall between crests',()=>{
  const [cx,cy]=origin;
  for(const seed of seeds){
    const s=fireZones(seed);
    for(const shape of ['floor','wall'])for(let n=hold;n<stop;n++){
      const f=s.read(n,30,shape);
      for(let x=cx-55;x<=cx+55;x++){
        let lit=false;
        for(let y=cy-5;y<=cy+5;y++)if(f.color[y*f.w+x]>>>24>=128){lit=true;break}
        assert.ok(lit,[seed,shape,n,x].join('/'));
      }
    }
  }
});

test('top-down, side and original samples stay within the frame across the lifecycle',()=>{
  for(const seed of seeds){
    const s=fireZones(seed);
    for(const h of ['floor','wall','ring']){
      for(let n=0;n<=last;n+=3){
        const f=s.read(n,90,h);
        assert.deepEqual([f.w,f.h],size);
        assert.ok(!edge(f),[seed,h,n].join('/'));
      }
      for(const n of [19,37,90,139,179,189,203])assert.ok(!edge(s.read(n,0,h)));
    }
  }
});

test('source ring preserves its native timing and remains deterministic when scrubbing',()=>{
  const s=fireZones(53);
  const f=s.read(38,12,'ring');
  assert.ok(!empty(f));
  s.read(14,12,'ring');
  assert.deepEqual(s.read(38,90,'ring'),f);
  assert.ok(empty(s.read(117,12,'ring')));
  assert.ok(!empty(s.read(117,12,'floor')));
  assert.throws(()=>fireZones(-1),RangeError);
  for(const args of [[-1],[last+1],[1.5],[0,91],[4,30,'invalid'],[4,30,'wall','invalid']])
    assert.throws(()=>s.read(...args),RangeError);
});

test('earlier studies and original ring retain their pre-revision ink and light',()=>{
  const references={
    floor:'096041974889f03f1f4ff91b11778a6e7d36d3c35d41c1878ee6e0108c44566b',
    wall:'93a3775854f887ea47a94992246dc5a134fbcf5f5b56115a924eb723619cc460',
    strip:'62d5ecb46172b51baf416e348886e6761cb9ffc3ad4356b7f6a920f1daa66bfe',
    floor2:'34f082f1a47f8502c927968a925e3a81cfaedfdaf3b97260a130b3ff88853741',
    wall2:'dca8fd0414506918443eb95cf91e8df13bfa3a68ee98fe713f6164fda04c0f4d',
    floor3:'704e17c219669344bb6a5c59c6b96108a527719ead6b4f622aa65cfee5bb5722',
    wall3:'479c3cb667cef669f2db18285e1f718d94423b1554fe96dd1e41f67c72410820',
    ring:'b302bca091e9fa22655f383c7d8a7b20f1843b69718bd796e4080132f4a65e30'
  };
  for(const [shape,expected] of Object.entries(references)){
    const sig=createHash('sha256');
    for(const seed of [53,17]){
      const s=fireZones(seed);
      for(const a of [0,30,45,90])for(const n of [8,32,89,120,179,180,190,195,222]){
        const f=s.read(n,a,shape);
        sig.update(f.color).update(f.light);
      }
    }
    assert.equal(sig.digest('hex'),expected,shape);
  }
});

test('the chosen floor supplement and wall keep their approved pixels and light',()=>{
  const approved={
    floorPlus:'f7660517fa8acbad5a699da38a1afc4d43690bba23d9358e88e3485c7d5e2550',
    wall3:'056e567812bc85791eaccc37702a53f4d869a6507cf2156c9d3714d14e85d772'
  };
  for(const [shape,expected] of Object.entries(approved)){
    const signature=createHash('sha256');
    for(const seed of [5,79,53]){
      const study=fireZones(seed);
      for(const a of [45,90])for(const n of [8,32,89,96,101,108,120,179,180,190,195,222]){
        const f=study.read(n,a,shape);
        signature.update(f.color).update(f.light);
      }
    }
    assert.equal(signature.digest('hex'),expected,shape);
  }
});

// Count only connected flame islands entirely above the projected strip
// (plus one pixel of tolerance). Ash, ground and additive light are excluded.
function floating(f,a){
  const near=origin[1]-Math.ceil(6*Math.sin(a*Math.PI/180))-1;
  const mask=f.color.slice(),w=f.w;
  const steps=[-w-1,-w,-w+1,-1,1,w-1,w,w+1];
  let biggest=0;
  for(let i=0;i<mask.length;i++)if(mask[i]){
    const pending=[i];
    mask[i]=0;
    let bottom=0,count=0;
    while(pending.length){
      const j=pending.pop();
      count++;
      bottom=Math.max(bottom,Math.floor(j/w));
      for(const step of steps)if(mask[j+step]){
        mask[j+step]=0;
        pending.push(j+step);
      }
    }
    if(bottom<near)biggest=Math.max(biggest,count);
  }
  return biggest;
}

test('after shutdown the wall collapses into its footprint while ash drifts independently',()=>{
  for(const seed of seeds){
    const s=fireZones(seed);
    const was=floating(s.read(190,30,'wall','flame'),30);
    assert.ok(was>300);
    for(const a of [0,30,45,90]){
      let largest=0;
      for(let n=187;n<=198;n++){
        const f=s.read(n,a,'wall2','flame');
        largest=Math.max(largest,floating(f,a));
      }
      assert.ok(largest<16,[seed,a,largest].join('/'));
      const flame=n=>s.read(n,a,'wall2','flame');
      assert.ok(height(flame(190))<height(flame(180)));
      assert.ok(empty(flame(200)));
      assert.ok(!empty(s.read(195,a,'wall2','ground')));
      assert.ok(!empty(s.read(200,a,'wall2','ash')));
    }
  }
});

test('projected plume and detached sparks shorten toward overhead without losing the disk or strip',()=>{
  for(const seed of seeds){
    const s=fireZones(seed);
    const h=(a,shape,layer='flame')=>height(s.read(120,a,shape,layer));
    assert.ok(h(0,'wall2')>2*h(0,'floor2'));
    assert.ok(h(45,'wall2')<h(45,'wall'));
    assert.ok(h(90,'wall2')<=18&&h(90,'wall2')>=10);
    assert.ok(h(90,'wall2','ash')<h(90,'wall','ash'));
    assert.ok(h(90,'floor2','ground')>120);
    for(const a of [0,30,45,90]){
      assert.deepEqual(s.read(120,a,'wall2','ground'),s.read(120,a,'wall','ground'));
      for(const shape of ['floor2','wall2']){
        assert.deepEqual(s.read(89,a,shape),s.read(179,a,shape));
        assert.deepEqual(s.read(88,a,shape),s.read(178,a,shape));
        assert.ok(empty(s.read(0,a,shape))&&empty(s.read(last,a,shape)));
        for(const n of [8,20,32,90,120,179,180,187,195,200,210]){
          assert.ok(!edge(s.read(n,a,shape)),[seed,a,n,shape].join('/'));
        }
      }
    }
  }
});

function peak(f,side){
  const top=f.color.findIndex((c,i)=>c&&(i%f.w-origin[0])*side>=46);
  return top<0?0:origin[1]-Math.floor(top/f.w);
}

test('both exposed wall ends subside while the central 111 columns stay attached throughout the loop',()=>{
  for(const seed of seeds){
    const s=fireZones(seed),side=seed===53?1:-1;
    let before=0,after=0;
    for(let n=hold;n<stop;n++){
      const f=s.read(n,30,'wall2','flame');
      if(seed===53||seed===17){
        before=Math.max(before,peak(s.read(n,30,'wall','flame'),side));
        after=Math.max(after,peak(f,side));
      }
      const all=s.read(n,30,'wall2');
      for(let x=origin[0]-55;x<=origin[0]+55;x++){
        let ink=false;
        for(let y=origin[1]-5;y<=origin[1]+5;y++)if(all.color[y*f.w+x]>>>24>=128){ink=true;break}
        assert.ok(ink,[seed,n,x].join('/'));
      }
    }
    if(before){
      console.log('edge peak',seed,before,after);
      assert.ok(after<before*.85);
    }
  }
});

test('the centre stays covered, coal remains visible and short flames vary along the front lip',()=>{
  for(const a of [30,45]){
    let shown=0,count=0,lip=0,lit=0;
    const depth=Math.sin(a*Math.PI/180);
    for(const seed of seeds){
      const s=fireZones(seed);
      for(let n=hold;n<stop;n++){
        const g=s.read(n,a,'floor2','ground'),f=s.read(n,a,'floor2','flame');
        for(let y=-Math.floor(64*depth);y<=64*depth;y++)for(let x=-64;x<=64;x++){
          const i=(origin[1]+y)*g.w+origin[0]+x;
          const r2=x*x+y*y/(depth*depth);
          if(r2<=55*55&&!g.color[i]&&!f.color[i])assert.fail([a,seed,n,x,y].join('/'));
          if(g.color[i]){count++;if(!f.color[i])shown++}
          if(y>0&&r2>=52*52&&r2<=64*64){lip++;if(f.color[i])lit++}
        }
      }
    }
    console.log('angle, exposed coal, front flame coverage',a,shown/count,lit/lip);
    assert.ok(shown/count>.24&&shown/count<.36);
    assert.ok(lit/lip>.25&&lit/lip<.8);
  }
});

const luma=c=>.2126*(c&255)+.7152*((c>>>8)&255)+.0722*((c>>>16)&255);
const mean=values=>values.reduce((a,b)=>a+b,0)/values.length;

test('moving yellow in the low fire changes neither bounds nor the visible coal mask',()=>{
  for(const a of [30,45,90]){
    const sin=Math.sin(a*Math.PI/180);
    const bright=[0,0],yellow=[0,0];
    let count=0;
    for(const seed of seeds){
      const s=fireZones(seed);
      for(let n=hold;n<stop;n+=5){
        const first=s.read(n,a,'floor2'),second=s.read(n,a,'floor3');
        assert.deepEqual(first.light,second.light);
        for(let y=-32;y<=32;y++)for(let x=-32;x<=32;x++){
          if(x*x+y*y/(sin*sin)>32*32)continue;
          const i=(origin[1]+y)*first.w+origin[0]+x;
          const old=luma(first.color[i]),now=luma(second.color[i]);
          bright[0]+=Number(old>=110);
          bright[1]+=Number(now>=110);
          yellow[0]+=Number(old>=190);
          yellow[1]+=Number(now>=190);
          count++;
        }
      }
      for(const n of [15,120,179,185]){
        const ink=shape=>s.read(n,a,shape,'flame').color;
        const earlier=ink('floor2'),newer=ink('floor3');
        assert.ok(newer.every((v,i)=>(v>>>24)===(earlier[i]>>>24)));
        assert.ok(!newer.includes(fireInk[7])&&!newer.includes(fireInk[8]));
      }
    }
    assert.ok(bright[1]>bright[0]&&bright[1]/count>.35&&bright[1]/count<.47);
    if(a>=45)assert.ok(yellow[1]>yellow[0]);
  }
});

test('the last two sites trade the crest without dropping a step as the loop wraps',()=>{
  for(const seed of seeds){
    const s=fireZones(seed),left=[],right=[],middle=[];
    for(let n=hold;n<stop;n++){
      const f=s.read(n,30,'wall3','flame');
      left.push(peak(f,-1));
      right.push(peak(f,1));
      const top=f.color.findIndex((c,i)=>c&&Math.abs(i%f.w-origin[0])<=20);
      middle.push(origin[1]-Math.floor(top/f.w));
      const all=s.read(n,30,'wall3');
      for(let x=origin[0]-55;x<=origin[0]+55;x++){
        let attached=false;
        for(let y=origin[1]-5;y<=origin[1]+5;y++)if(all.color[y*f.w+x]>>>24>=128){attached=true;break}
        assert.ok(attached);
      }
    }
    for(const heights of [left,right]){
      assert.ok(Math.max(...heights)-Math.min(...heights)>=6);
      const changes=heights.map((v,i)=>Math.abs(v-heights[(i+1)%period]));
      assert.ok(Math.max(...changes)<=6,[seed,Math.max(...changes)].join('/'));
    }
    if(seed===17){
      assert.equal(peak(s.read(112,30,'wall2','flame'),-1)-peak(s.read(113,30,'wall2','flame'),-1),18);
      assert.ok(Math.abs(left[22]-left[23])<=2);
      for(let n=144;n<=147;n++)assert.ok(left[n-hold]-middle[n-hold]<6);
    }
  }
});

function topView(f){
  const pixels=new Uint8ClampedArray(f.w*f.h*4);
  composite(f,pixels,0xdce5ec);
  const rgb=new Uint32Array(pixels.buffer),contrast=[],widths=[];
  for(let x=origin[0]-55;x<=origin[0]+55;x++){
    let top=f.h,bottom=0;
    for(let y=0;y<f.h;y++)if(f.color[y*f.w+x]>>>24>=128){
      top=Math.min(top,y);
      bottom=y;
    }
    widths.push(bottom-top+1);
    for(const y of [top,bottom])contrast.push(luma(rgb[0])-luma(rgb[y*f.w+x]));
  }
  return {low:Math.min(...widths),average:mean(widths),contrast:mean(contrast)};
}

test('the top view has a slim dark lip and a thicker flame on the same ground strip',()=>{
  for(const seed of seeds){
    const s=fireZones(seed);
    for(const n of [120,145]){
      const a=topView(s.read(n,90,'wall2')),b=topView(s.read(n,90,'wall3'));
      assert.ok(b.average>a.average&&b.low>=6&&b.average<17);
      assert.ok(b.contrast>a.contrast+25);
      assert.deepEqual(s.read(n,90,'wall2','ground'),s.read(n,90,'wall3','ground'));
    }
    let prior;
    for(let a=0;a<=90;a++){
      const h=height(s.read(120,a,'wall3','flame'));
      if(prior)assert.ok(Math.abs(prior-h)<=5,[a,h,prior].join('/'));
      prior=h;
    }
  }
});

test('varied cooling keeps the tips attached and both third studies loop then clear',()=>{
  for(const seed of seeds){
    const s=fireZones(seed);
    for(const angle of [0,30,45,90]){
      for(const shape of ['floor3','wall3']){
        assert.deepEqual(s.read(89,angle,shape),s.read(179,angle,shape));
        assert.deepEqual(s.read(88,angle,shape),s.read(178,angle,shape));
        assert.ok(empty(s.read(0,angle,shape))&&empty(s.read(last,angle,shape)));
        for(const n of [19,32,120,179,180,190,200])assert.ok(!edge(s.read(n,angle,shape)));
      }
      for(let n=186;n<=198;n++){
        const flame=s.read(n,angle,'wall3','flame');
        assert.ok(floating(flame,angle)<16,[seed,angle,n].join('/'));
      }
      assert.ok(empty(s.read(200,angle,'wall3','flame')));
      assert.ok(!empty(s.read(200,angle,'wall3','ash')));
    }
    const warm=shape=>s.read(190,30,shape,'flame').color.reduce((t,c)=>t+Number(luma(c)>=110),0);
    assert.ok(warm('wall3')>warm('wall2'));
  }
});

test('floor supplement is confined to existing interior ink and preserves timing, ash, light and the lip',()=>{
  for(const seed of seeds){
    const s=fireZones(seed);
    for(const a of [0,30,45,90]){
      const read=(n,shape,layer)=>s.read(n,a,shape,layer);
      for(const n of [0,10,20,32,187,200,last]){
        assert.deepEqual(read(n,'floorPlus'),read(n,'floor3'));
      }
      assert.deepEqual(read(89,'floorPlus'),read(179,'floorPlus'));
      assert.deepEqual(read(88,'floorPlus'),read(178,'floorPlus'));
      for(const n of [96,101,108,120,180,184]){
        assert.deepEqual(read(n,'floorPlus','ash'),read(n,'floor3','ash'));
        const before=read(n,'floor3'),after=read(n,'floorPlus');
        assert.deepEqual(before.light,after.light);
        const sin=Math.sin(a*Math.PI/180);
        let delta=0;
        for(let i=0;i<after.color.length;i++){
          if(before.color[i]===after.color[i])continue;
          delta++;
          assert.equal(before.color[i]>>>24,after.color[i]>>>24);
          const x=i%after.w-origin[0],z=(Math.floor(i/after.w)-origin[1])/sin;
          assert.ok(Math.hypot(x,z)<53);
        }
        if(a===0)assert.equal(delta,0);
      }
    }
  }
});

// A narrow, bent streak may span the same box as a solid patch. Measure
// the largest *filled* rectangle near the right of the centre separately.
function solidPatch(f){
  const heights=new Uint8Array(28);
  let largest=0;
  for(let y=-26;y<=-6;y++){
    for(let j=0;j<heights.length;j++){
      const c=f.color[(origin[1]+y)*f.w+origin[0]+4+j];
      heights[j]=luma(c)>=160?heights[j]+1:0;
      for(let left=j,h=heights[j];left>=0&&h;left--){
        h=Math.min(h,heights[left]);
        largest=Math.max(largest,h*(1+j-left));
      }
    }
  }
  return largest;
}

function floorRegions(f){
  let hot=0,upper=0,lower=0,dark=0,count=0,top=0,ul=0;
  for(let y=-54;y<=54;y++)for(let x=-54;x<=54;x++){
    if(x*x+y*y>54*54)continue;
    const value=luma(f.color[(origin[1]+y)*f.w+x+origin[0]]);
    count++;
    if(y<0)top++;
    if(y<0&&x<0){ul++;if(value<80)dark++}
    if(value>=160){
      hot++;
      if(y<0)upper++;else lower++;
    }
  }
  return {hot:hot/count,dark:dark/ul,uneven:Math.abs(upper/top-lower/(count-top))};
}

test('the same shading distributes highlights across seeds and top and bottom halves',()=>{
  const ratios=new Map();
  for(const seed of seeds){
    const s=fireZones(seed);
    const [before,after]=['floor3','floorPlus'].map(shape=>{
      const samples=[],areas=[];
      for(let n=hold;n<stop;n++){
        const f=s.read(n,90,shape);
        samples.push(floorRegions(f));
        if(seed===79&&n>=96&&n<=108)areas.push(solidPatch(f));
      }
      const avg=k=>mean(samples.map(m=>m[k]));
      return {hot:avg('hot'),uneven:avg('uneven'),dark:avg('dark'),areas};
    });
    ratios.set(seed,[before.hot,after.hot]);
    if(seed===79){
      assert.ok(after.dark<before.dark-.1);
      assert.ok(mean(after.areas)<mean(before.areas)*.7);
      assert.ok(Math.max(...after.areas)<Math.max(...before.areas));
    }
    if(seed===17||seed===73)assert.ok(after.uneven<before.uneven*.5);
  }
  const diff=i=>Math.abs(ratios.get(5)[i]-ratios.get(79)[i]);
  assert.ok(diff(1)<diff(0)*.5);
});
