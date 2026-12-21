import test from 'node:test';
import assert from 'node:assert/strict';
import {cycle} from '../tools/material-research/combinations/forms.js';
import {icePalette} from '../tools/material-research/ice-orb.js';
import {hex} from '../upstream/src/core/color.js';
import {iceTrailStudy} from '../tools/material-research/ice-trail.js';

const seeds=[53,5,17,79,3,73];
const tones=new Set([3,4,5,6].map(k=>hex(icePalette[k])&0xffffff));
const alphas=new Set([51,61,71,87,115,128,140,168,230]);
const dark=[0x10,0x17,0x22],bright=[0xec,0xe5,0xdc];
const over=(v,bg)=>{
  const k=(v>>>24)/255;
  return [v&255,v>>>8&255,v>>>16&255].map((c,j)=>c*k+bg[j]*(1-k));
};
const lum=([r,g,b])=>.2126*r+.7152*g+.0722*b;

// Mist pixels in world coordinates, so camera tracking cannot hide motion.
function world(sample,key){
  const f=sample[key],points=[];
  for(let i=0;i<f.color.length;i++){
    if(f.color[i])points.push([i%f.w-sample.pivot.x+sample.point.x,Math.floor(i/f.w)-sample.pivot.y+sample.point.y]);
  }
  return points;
}

// Average forward shift that best overlays each frame on the next one.
function drift(study,key){
  let sum=0,count=0;
  for(let n=12;n<study.length-1;n++){
    const a=world(study.read(n),key),b=new Set(world(study.read(n+1),key).map(p=>p.join()));
    let best=[-1,0];
    for(let dx=-3;dx<=10;dx++)for(let dy=-2;dy<=3;dy++){
      const hit=a.reduce((s,[x,y])=>s+Number(b.has((x+dx)+','+(y+dy))),0);
      if(hit>best[0])best=[hit,dx];
    }
    sum+=best[1];
    count++;
  }
  return sum/count;
}

test('fourth paint adds palette mist only in clear pixels, one pixel away from the crystal, on all routes',()=>{
  for(const seed of seeds)for(const route of ['solo','normal','bend']){
    const s=iceTrailStudy(seed,route);
    let frames=0;
    for(let n=0;n<s.length;n++){
      const sample=s.read(n);
      if(!sample)continue;
      const {steady,chill,fourth}=sample,{w,h}=chill,ink=steady.color,label=[seed,route,n].join('/');
      assert.deepEqual(fourth.light,steady.light,label);
      assert.deepEqual(chill.light,steady.light,label);
      frames+=Number(chill.color.some(v=>v));
      for(let i=0;i<ink.length;i++){
        const v=chill.color[i];
        assert.equal(fourth.color[i],ink[i]||v,label);
        if(!v)continue;
        assert.ok(alphas.has(v>>>24)&&tones.has(v&0xffffff),label);
        assert.ok(i>=w&&i<w*(h-1)&&i%w>0&&i%w<w-1,label);
        assert.ok(!ink[i]&&!ink[i-1]&&!ink[i+1]&&!ink[i-w]&&!ink[i+w],label+' touches the crystal');
      }
    }
    assert.ok(frames>=s.length-3,[seed,route,frames].join('/'));
  }
});

test('fourth paint: in flight the mist stays where it formed while round three travels with the orb',()=>{
  for(const seed of [53,5,17])for(const route of ['normal','bend']){
    const s=iceTrailStudy(seed,route);
    const third=drift(s,'cold'),fourth=drift(s,'chill');
    assert.ok(third>=3,[seed,route,third].join('/'));
    assert.ok(Math.abs(fourth)<=1,[seed,route,fourth].join('/'));
  }
});

test('fourth paint: cold air sinks with age and gathers below the crystal',()=>{
  const bands={above:[[],[]],below:[[],[]]};
  let below=0,total=0;
  for(const seed of seeds){
    const s=iceTrailStudy(seed,'normal');
    for(let n=14;n<s.length;n++){
      const {chill,pivot}=s.read(n);
      for(let i=0;i<chill.color.length;i++){
        if(!chill.color[i])continue;
        const back=pivot.x-i%chill.w,y=Math.floor(i/chill.w)-pivot.y;
        const band=back>=24&&back<40?0:back>=48&&back<66?1:-1;
        if(band>=0)bands[y<0?'above':'below'][band].push(y);
        below+=Number(y>0);
        total++;
      }
    }
  }
  const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
  // Older mist lies further back. Both sides sit lower there.
  assert.ok(mean(bands.above[1])>mean(bands.above[0])+.3,JSON.stringify(bands.above.map(mean)));
  assert.ok(mean(bands.below[1])>mean(bands.below[0])+.8,JSON.stringify(bands.below.map(mean)));
  assert.ok(below/total>.6,String(below/total));
});

test('fourth paint reads as tinted mist on both backgrounds instead of faint grey',()=>{
  for(const seed of [53,5,17]){
    const s=iceTrailStudy(seed);
    const chroma={cold:[0,0],chill:[0,0]};
    for(let n=0;n<cycle;n++){
      const sample=s.read(n);
      for(const key of ['cold','chill'])for(const v of sample[key].color){
        if(!v)continue;
        const c=over(v,bright);
        chroma[key][0]+=Math.max(...c)-Math.min(...c);
        chroma[key][1]++;
        if(key==='chill')assert.ok(lum(over(v,dark))-lum(dark)>=8,'seed '+seed+' frame '+n);
      }
    }
    const [cold,chill]=['cold','chill'].map(k=>chroma[k][0]/chroma[k][1]);
    assert.ok(chill>=30&&chill>=2.5*cold,[seed,cold,chill].join('/'));
  }
});

test('fourth paint: the standing loop is seamless and random access in flight matches playback',()=>{
  for(const seed of seeds){
    const s=iceTrailStudy(seed);
    let previous=s.read(cycle-1).chill.color;
    const jumps=[];
    for(let n=0;n<cycle;n++){
      const {color}=s.read(n).chill;
      jumps.push(color.reduce((sum,v,i)=>sum+Math.abs((v>>>24)-(previous[i]>>>24)),0));
      previous=color;
    }
    const typical=jumps.reduce((sum,v)=>sum+v,0)/cycle;
    assert.ok(typical>0&&jumps[0]<1.5*typical,[seed,jumps[0],typical].join('/'));
  }
  const played=iceTrailStudy(17,'bend');
  for(let n=0;n<played.length;n++)played.read(n);
  for(const n of [30,3,22,41]){
    const fresh=iceTrailStudy(17,'bend').read(n);
    assert.deepEqual(fresh.chill,played.read(n).chill);
    assert.deepEqual(fresh.fourth,played.read(n).fourth);
  }
});
