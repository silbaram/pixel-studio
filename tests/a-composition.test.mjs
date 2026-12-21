import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {aerialBurst,coolingBurst,length} from '../tools/material-research/aerial-burst.js';
import {composite} from '../upstream/src/core/fx.js';
import {session,width,height,ground,seeds,fireLayers,originalReveal,softReveal} from '../docs/design-system/study-model.js';
import {paintStudy,firePass,fireInk} from '../tools/material-research/study-paint.js';

const sourceHashes={
  5:'1433e7ab8f818e3cd645786cd6ea4c865dac3a789c5aaf3cbdc9d074bf952dce',
  3:'b2b3d608885bda23d0b1d203f9b02154201fc170aa704b8e38c956a9a1076ca3',
  17:'858464201161b04370fc262fd46bab3dcc0126399fb084d3b2e3cc662b5e342a',
  73:'bf1375e9adea2b984d1e7b9ec3ff460c241431a4f06136a571912d6599431838'
};
const lit=p=>p>>>24>=128;
const luma=c=>.2126*(c&255)+.7152*((c>>>8)&255)+.0722*((c>>>16)&255);
const line=width*ground.fire;
function measure(frame){
  let occupied=0,low=0,y=0,brightest=0,red=0,power=0;
  for(let i=0;i<frame.color.length;i++){
    const c=frame.color[i],l=frame.light[i];
    if(!(c>>>24)&&!l)continue;
    if(i<width||i>=width*(height-1)||i%width===0||i%width===width-1)assert.fail('stage edge');
    power+=(l&255)+(l>>>8&255)+(l>>>16&255);
    if(!lit(c))continue;
    occupied++;
    if(i>=line)low++;
    y+=Math.floor(i/width);
    brightest=Math.max(brightest,luma(c));
    if((c&255)-(c>>>16&255)>40)red++;
  }
  return {occupied,low,y:y/occupied,brightest,red,power};
}
test('combination is a separate fire-only view and rejects out-of-range samples',()=>{
  const s=session('fire','combine','start',5);
  assert.equal(s.len,60);
  for(const args of [['smoke','combine','start',5],['fire','combine','end',3],['fire','combine','start',-1]])
    assert.throws(()=>session(...args),RangeError);
  for(const i of [-1,2.4,60])assert.throws(()=>s.read(i),RangeError);
  assert.throws(()=>s.read(0,'invalid'),RangeError);
  assert.throws(()=>firePass(34,5,'fire'),RangeError);
});

test('custom seed 1 keeps the last rising smoke curl inside both stages',()=>{
  for(const draw of [aerialBurst(1,softReveal),coolingBurst(1,softReveal)]){
    for(let n=48;n<length;n++)measure(draw(n,'smoke'));
  }
});

test('reject invalid smoke timing and keep a session isolated from later edits',()=>{
  for(const [delay,rise] of [[-1,6],[5,6],[1.5,10],[0,3],[0,17],[0,6.5]]){
    assert.throws(()=>aerialBurst(5,{delay,rise}),RangeError);
  }
  const options={...softReveal},draw=aerialBurst(5,options);
  options.rise=4;
  assert.deepEqual(draw(14),aerialBurst(5,softReveal)(14));
});

for(const seed of seeds){
  test('residual heat stays with the flame, fades without a second flash and survives seeking · '+seed,()=>{
    const s=session('fire','cooling','start',seed);
    const soft=aerialBurst(seed,softReveal),draw=coolingBurst(seed,softReveal);
    const palette=new Set(fireInk.map(c=>c>>>0));
    const warm=[],delta=[];
    let prev;
    for(let n=0;n<length;n++){
      const frame=draw(n),cloud=draw(n,'smoke'),flame=draw(n,'fire');
      measure(frame);
      if(n<=8)assert.deepEqual(frame,soft(n));
      assert.deepEqual(frame.light,soft(n).light);
      if(n>=14&&n<=32)assert.ok(flame.color.some(Boolean));
      if(n>32)assert.ok(!flame.color.some(Boolean));
      if(n===59)assert.ok(!frame.color.some(Boolean));
      const rgb=composite(frame,new Uint8ClampedArray(frame.color.length*4),0x221710);
      let count=0,changed=0;
      for(let i=0,j=0;i<cloud.color.length;i++,j+=4){
        const c=cloud.color[i],f=flame.color[i];
        if(f&&!palette.has(f))assert.fail('unexpected fire colour or alpha');
        if(lit(c)&&(c&255)>1.35*(c>>>8&255))count++;
        if(prev&&Math.abs(rgb[j]-prev[j])+Math.abs(rgb[j+1]-prev[j+1])+Math.abs(rgb[j+2]-prev[j+2])>=48)changed++;
      }
      prev=rgb;warm.push(count);delta.push(changed);
    }
    assert.ok(Math.max(...delta.slice(11))<=Math.max(delta[9],delta[10]));
    // Compare while the embers are visible. Every finite tail eventually
    // goes from one qualifying pixel to zero.
    assert.ok(warm[18]>0&&warm[32]>0&&warm[32]<warm[24]&&warm[24]<warm[20]);
    for(let n=17;n<=32;n++)assert.ok(warm[n]>=warm[n-1]/2);
    assert.equal(warm[46],0);
    for(const n of [19,12,10,17,32,59,8])for(const layer of fireLayers){
      const {frames:[a,b]}=s.read(n,layer);
      assert.deepEqual(a,soft(n,layer));
      assert.deepEqual(b,draw(n,layer));
      if(layer==='embers')assert.deepEqual(a,b);
    }
  });
  test('adjustable smoke timing preserves fire, sparks and the end of the clip · '+seed,()=>{
    const base=aerialBurst(seed),soft=aerialBurst(seed,softReveal);
    const delayed=aerialBurst(seed,{delay:4,rise:16}),early=aerialBurst(seed,{delay:0,rise:4});
    const pair=session('fire','combine','start',seed,softReveal);
    const reset=session('fire','combine','start',seed,originalReveal);
    for(const n of [0,8,11,14,17,21,27,33,34,46,59]){
      const {frames:[left,right],ticks}=pair.read(n);
      assert.deepEqual(ticks,[n,n]);
      assert.deepEqual(left,base(n));
      assert.deepEqual(right,soft(n));
      assert.deepEqual(left.light,right.light);
      if(n<=8||n>=27)assert.deepEqual(left,right);
      if(n>=33)assert.deepEqual(left,delayed(n));
      const [a,b]=reset.read(n).frames;
      assert.deepEqual(a,b);
      for(const layer of ['fire','embers']){
        const [l,r]=pair.read(n,layer).frames;
        assert.deepEqual(l,r);
      }
    }
    const density=draw=>draw(14,'smoke').color.reduce((sum,c)=>sum+(c>>>24),0);
    assert.ok(density(early)>density(base)&&density(base)>density(soft)&&density(soft)>density(delayed));
    assert.ok(!delayed(12,'smoke').color.some(Boolean));
  });
  test('34-frame original unchanged and all four layers survive switching and seeking · '+seed,()=>{
    const s=session('fire','combine','start',seed),draw=aerialBurst(seed),h=createHash('sha256');
    const read=[15,0,2,8,11,18,33,34,46,59,9];
    for(let n=0;n<34;n++){
      const baseline=paintStudy('fire',n,seed),[original]=s.read(n).frames;
      h.update(original.color);h.update(original.light);
      assert.deepEqual(original,baseline);
    }
    assert.equal(h.digest('hex'),sourceHashes[seed]);
    for(const layer of [...fireLayers,'all'])for(const n of read){
      const {frames:[old,fresh],ticks}=s.read(n,layer);
      assert.deepEqual(ticks,[n<34?n:null,n]);
      if(n<34)assert.deepEqual(old,firePass(n,seed,layer));
      else assert.ok(!old.color.some(Boolean)&&!old.light.some(Boolean));
      assert.deepEqual(fresh,draw(n,layer));
    }
  });

  test('handoff preserves the single impact, carries the lower flame, cools and rises · '+seed,()=>{
    const draw=aerialBurst(seed),flames=[],smoke=[],glow=[];
    const footprint=[new Set(),new Set()];
    const sizes=Array.from({length:34},(_,n)=>measure(firePass(n,seed,'fire')).occupied);
    const peak=sizes.indexOf(Math.max(...sizes));
    for(let n=0;n<length;n++){
      const [all,body,cloud,sparks]=fireLayers.map(k=>draw(n,k));
      const stats=measure(all),fire=measure(body),ash=measure(cloud);
      measure(sparks);
      if(n<8)assert.deepEqual(all,firePass(n,seed,'all'));
      if(n<34)assert.deepEqual(sparks,firePass(n,seed,'embers'));
      if(n<34)assert.deepEqual(body.light,firePass(n,seed,'fire').light);
      assert.deepEqual(all.light,body.light);
      assert.ok(!cloud.light.some(Boolean)&&!sparks.light.some(Boolean));
      assert.ok(ash.brightest<luma(0x1560ff),'smoke must stay below #ff6015');
      if(n>=21)assert.equal(ash.red,0);
      if(n<=8)assert.ok(!cloud.color.some(Boolean));
      for(let i=0;i<body.color.length;i++){
        const any=(body.color[i]|cloud.color[i]|sparks.color[i])>>>24;
        if(Boolean(any)!==Boolean(all.color[i]>>>24))assert.fail('unexpected composite coverage');
        if(lit(cloud.color[i])&&n>=peak&&n<=28)footprint[1].add(i);
      }
      if(n>=peak&&n<=28){
        const old=firePass(n,seed,'smoke');
        old.color.forEach((c,i)=>{if(lit(c))footprint[0].add(i)});
      }
      flames.push(fire);smoke.push(ash);glow.push(stats.power);
      if(n===59)assert.ok(!all.color.some(Boolean)&&!all.light.some(Boolean));
    }
    assert.equal(glow.indexOf(Math.max(...glow)),2);
    assert.equal(glow.filter(v=>v===glow[2]).length,1);
    assert.ok(peak===8||peak===9);
    assert.ok(smoke[13].red>0&&smoke[16].low>0&&smoke[40].y<smoke[20].y);
    assert.ok(smoke.findLastIndex(a=>a.occupied)>2*flames.findLastIndex(a=>a.occupied));
    const peakCells=firePass(peak,seed,'fire').color;
    for(const lower of [false,true]){
      const cells=[];
      peakCells.forEach((c,i)=>{if(lit(c)&&(i>=line)===lower)cells.push(i)});
      const [old,now]=footprint.map(set=>cells.filter(i=>set.has(i)).length/cells.length);
      assert.ok(now>.9);
      if(lower)assert.ok(old<.05&&now>old);
    }
  });
}
