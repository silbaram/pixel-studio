import test from 'node:test';
import assert from 'node:assert/strict';
import * as original from '../upstream/src/fx/explosions/smoke-bomb.js';
import {createFx,createFrame,composite} from '../upstream/src/core/fx.js';
import {createGuidedCue,createCatalogCueProject} from '../src/core/guided-authoring.js';
import {renderProject} from '../src/core/runtime.js';
import {standalone} from '../tools/material-research/combinations/forms.js';
import {structureFrame} from '../tools/material-research/combinations/fire-burst.js';
import {session,seeds,studies,axes,ground,width,height,parseSeed,validSeed,randomSeed,flameVariants,flameGroups,softReveal} from '../docs/design-system/study-model.js';
import {paintStudy,firePass,fireInk} from '../tools/material-research/study-paint.js';
import {coolingBurst} from '../tools/material-research/aerial-burst.js';

function equal(src,out,x,y){
  for(const plane of ['light','color']){
    for(let j=0;j<src.h;j++){
      const start=(y+j)*width+x;
      const bytes=src.w*4;
      assert.ok(Buffer.from(out[plane].buffer,start*4,bytes).equals(Buffer.from(src[plane].buffer,j*bytes,bytes)));
    }
  }
}
function measure(f){
  let light=0,ink=0,h=0;
  for(let i=0;i<f.color.length;i++){
    const a=f.color[i]>>>24,l=f.light[i];
    if(!a&&!l)continue;
    light+=(l&255)+(l>>>8&255)+(l>>>16&255);
    ink+=a;h+=Math.floor(i/width)*a;
    if(i<width||i>=width*(height-1)||i%width===0||i%width===width-1)assert.fail('edge touched');
  }
  return {light,ink,y:h/ink};
}
const pixels=f=>composite(f,new Uint8ClampedArray(width*height*4),0x221710);

test('A-5 creation rejects unknown views and seeks',()=>{
  for(const args of [['dust','all','start',5],['smoke','all','x',5],['fire','unknown','start',5],['smoke','shape','start',-1]])
    assert.throws(()=>session(...args),RangeError);
  const s=session('smoke','all','start',5);
  for(const n of [-1,41,.5,NaN])assert.throws(()=>s.read(n),RangeError);
  for(const args of [['smoke','flame','start',5],['fire','flame','end',5],['fire','flame','start',5,{delay:0,rise:14}]])
    assert.throws(()=>session(...args),RangeError);
  const flames=session('fire','flame','start',5);
  for(const n of [-1,34,1.2,NaN])assert.throws(()=>flames.read(n),RangeError);
  assert.equal(axes.length,6);
  assert.deepEqual(flameGroups.map(([id])=>id),['flame-rim','flame-flow','flame-timing','flame-shade','flame-material','flame-detail']);
  assert.deepEqual(flameGroups.flat().sort(),Object.keys(flameVariants).sort());
  assert.throws(()=>coolingBurst(5,softReveal,'flame-detail'),RangeError);
  for(const cut of Object.keys(flameVariants)){
    assert.throws(()=>session('smoke',cut,'start',5),RangeError);
    assert.throws(()=>session('fire',cut,'end',5),RangeError);
    assert.throws(()=>session('fire',cut,'start',5,{delay:0,rise:14}),RangeError);
    assert.throws(()=>paintStudy('fire',12,5,cut),RangeError);
    assert.throws(()=>firePass(12,5,'all',cut),RangeError);
  }
  assert.equal(ground.smoke,156);
  for(const cut of ['dissolve','contour','onset','expansion','grain','wisps']){
    assert.throws(()=>session('fire',cut,'start',5),RangeError);
    assert.throws(()=>paintStudy('fire',12,5,cut),RangeError);
  }
});
test('A-5 seed input shares the unsigned 32-bit project range',()=>{
  assert.deepEqual(seeds,[5,3,17,73]);
  for(const s of [null,undefined,'','  ','12.5','NaN','1e2','-1','0xff','1,000','4294967296'])assert.equal(parseSeed(s),null);
  assert.equal(parseSeed(' 00042 '),42);
  for(const bad of [-1,1.5,Infinity,NaN,'17',0x100000000]){
    assert.equal(validSeed(bad),false);
    for(const axis of ['all','flame','combine','cooling'])assert.throws(()=>session('fire',axis,'start',bad),RangeError);
  }
  for(const value of [0,1,42,0x80000000,0xffffffff]){
    assert.equal(parseSeed(String(value)),value);
    const next=randomSeed(value);
    assert.ok(validSeed(next)&&next!==value);
  }
});
test('custom seeds reproduce all panes across comparisons and nonsequential seeks',()=>{
  const views=[['smoke','all'],['fire','all'],['fire','flame'],['fire','combine'],['fire','cooling'],
    ['smoke','shape'],['smoke','dissolve'],['smoke','contour'],['smoke','onset'],['smoke','expansion'],
    ['smoke','grain'],['smoke','wisps'],...Object.keys(flameVariants).map(axis=>['fire',axis])];
  for(const [key,axis] of views){
    for(const value of [0,42,0xffffffff]){
      const scene=session(key,axis,'start',value);
      const copy=session(key,axis,'start',value);
      const before=scene.read(scene.mark);
      copy.read(scene.len-1);copy.read(1);
      const after=copy.read(scene.mark);
      for(const [i,f] of before.frames.entries()){
        assert.deepEqual(after.frames[i],f);
        measure(f);
      }
    }
  }
});
for(const seed of seeds){
  test('smoke detail separates surface texture from departing wisps · '+seed,()=>{
    const texture=session('smoke','grain','start',seed);
    const wisps=session('smoke','wisps','start',seed);
    assert.equal(texture.len,41);
    assert.equal(wisps.len,41);
    const equalInk=(a,b)=>Buffer.from(a.color.buffer).equals(Buffer.from(b.color.buffer));
    for(let n=0;n<41;n++){
      const [full,smooth]=texture.read(n).frames;
      const [same,body]=wisps.read(n).frames;
      const neither=paintStudy('smoke',n,seed,'detail');
      assert.deepEqual(full,paintStudy('smoke',n,seed));
      assert.deepEqual(same,full);
      assert.deepEqual(smooth.light,full.light);
      assert.deepEqual(body.light,full.light);
      const ink=[full,smooth,body,neither].map(f=>measure(f).ink);
      if(n===0||n===40)assert.deepEqual(ink,[0,0,0,0]);
      // No curls have emerged yet. Only the texture can differ.
      if(n<=4){
        assert.deepEqual(full,body);
        assert.deepEqual(smooth,neither);
        if(n===4)assert.ok(!equalInk(full,smooth));
      }
      if(n===texture.mark||n===wisps.mark){
        assert.ok(ink[0]>ink[2]&&ink[1]>ink[3]);
        assert.ok(!equalInk(full,smooth)&&!equalInk(body,neither));
      }
    }
  });
  test('smoke onset and expansion keep a common reference and distinct timing · '+seed,()=>{
    const onset=session('smoke','onset','start',seed);
    const expansion=session('smoke','expansion','start',seed);
    assert.equal(onset.len,41);
    assert.equal(expansion.len,41);
    for(let n=0;n<41;n++){
      const [full,together]=onset.read(n).frames;
      const [same,linear]=expansion.read(n).frames;
      assert.deepEqual(full,paintStudy('smoke',n,seed));
      assert.deepEqual(same,full);
      const combined=paintStudy('smoke',n,seed,'timing');
      const ink=[full,together,linear,combined].map(f=>measure(f).ink);
      if(n===0||n===40)assert.deepEqual(ink,[0,0,0,0]);
      // At frame 1 only the central roll has begun on the staggered side.
      // The simultaneous side grows faster than the legacy linear control.
      if(n===1)assert.ok(ink[1]>ink[0]&&ink[3]>ink[2]);
      if(n===onset.mark||n===expansion.mark){
        assert.equal(new Set(ink).size,4);
        assert.ok(ink[0]>ink[2]&&ink[1]>ink[3]);
      }
    }
  });
  test('smoke contour keeps the reduced outline but restores surface shading · '+seed,()=>{
    const pair=session('smoke','contour','start',seed);
    assert.equal(pair.len,41);
    assert.equal(pair.mark,29);
    for(let n=0;n<pair.len;n++){
      const {frames:[left,right],ticks}=pair.read(n);
      assert.deepEqual(ticks,[n,n]);
      assert.deepEqual(left,paintStudy('smoke',n,seed));
      assert.deepEqual(left.light,right.light);
      const prior=paintStudy('smoke',n,seed,'shape');
      let coverage=0,restored=0;
      for(let i=0;i<left.color.length;i++){
        const a=left.color[i],b=right.color[i],c=prior.color[i];
        if((b>>>24)!==(c>>>24))assert.fail('shading changed contour alpha');
        if((a>>>24)!==(b>>>24))coverage++;
        if(a===b&&b!==c)restored++;
      }
      if(n===pair.mark)assert.ok(coverage>0&&restored>0);
      const {ink}=measure(right);
      if(n===pair.len-1)assert.equal(ink,0);
    }
  });
  test('smoke dissolve isolates late break-up while retaining early wisps · '+seed,()=>{
    const pair=session('smoke','dissolve','start',seed);
    assert.equal(pair.len,41);
    assert.equal(pair.mark,34);
    for(let n=0;n<pair.len;n++){
      const {frames:[left,right],ticks}=pair.read(n);
      assert.deepEqual(ticks,[n,n]);
      assert.deepEqual(left,paintStudy('smoke',n,seed));
      assert.deepEqual(left.light,right.light);
      if(n<=17)assert.deepEqual(left,right);
      if(n===13){
        const old=paintStudy('smoke',n,seed,'material');
        assert.ok(!Buffer.from(old.color.buffer).equals(Buffer.from(right.color.buffer)));
      }
      const a=measure(left),b=measure(right);
      if(n===pair.mark)assert.ok(a.ink>0&&b.ink>a.ink);
      if(n===pair.len-1)assert.equal(a.ink+b.ink+a.light+b.light,0);
    }
  });
  test('untouched native smoke, studio, pivot and playback ranges · '+seed,()=>{
    const project=createCatalogCueProject(createGuidedCue('part-smoke'),seed);
    const smoke=createFx(original,{seed});
    const ranges=['start','end','phase'].map(a=>session('smoke','all',a,seed));
    const choices=[n=>29+n,n=>104+n,n=>29+Math.round(115*n/40)];
    const studio=Array.from({length:41},(_,n)=>renderProject(project,n/30,{planesOnly:true}).frame);
    for(let t=0;t<=144;t++){
      if(t)smoke.update(1/30);
      if(t<29)continue;
      const ref=createFrame(260,176,-130,-156);
      smoke.draw(ref);
      for(const [j,s] of ranges.entries())for(let n=0;n<41;n++){
        if(choices[j](n)!==t)continue;
        const {frames,ticks}=s.read(n);
        assert.deepEqual(ticks,[t,n,n]);
        equal(ref,frames[0],2,0);
        equal(studio[n],frames[1],4,60);
        assert.deepEqual(frames[2],paintStudy('smoke',n,seed));
      }
    }
    // Jump backwards before any cached intermediate frames exist.
    const jump=session('smoke','all','end',seed);
    for(const n of [38,0,14,2,40,8])assert.deepEqual(jump.read(n),ranges[1].read(n));
  });
  test('previous fire trials retain native position and clock · '+seed,()=>{
    const s=session('fire','all','start',seed);
    for(let n=0;n<34;n++){
      const {frames,ticks}=s.read(n);
      assert.deepEqual(ticks,[n,n,n]);
      for(const [i,v] of ['heated','flame'].entries())
        equal(structureFrame(standalone('burst','fire',seed,n),v),frames[i],44,56);
      assert.deepEqual(frames[2],paintStudy('fire',n,seed));
    }
  });
  test('flame pair isolates both original ink layers without light, smoke or flying sparks · '+seed,()=>{
    const pair=session('fire','flame','start',seed);
    const draw=coolingBurst(seed,{delay:0,rise:14});
    assert.equal(pair.len,34);
    const seek=session('fire','flame','start',seed);
    for(const n of [17,32,8,13,2])assert.deepEqual(seek.read(n),pair.read(n));
    for(let n=0;n<pair.len;n++){
      const {frames:[left,right],ticks}=pair.read(n);
      assert.deepEqual(ticks,[n,n]);
      const ref=structureFrame(standalone('burst','fire',seed,n),'flame','fire');
      equal(ref,left,44,56);
      const source=draw(n,'fire');
      assert.deepEqual(right.color,source.color);
      if(n===2)assert.ok(source.light.some(Boolean));
      const old=measure(left),current=measure(right);
      assert.equal(old.light+current.light,0);
      if(n>=20)assert.equal(old.ink,0);
      if(n===8)assert.ok(old.ink&&current.ink);
      if(n===23)assert.ok(current.ink);
      if(n===33)assert.equal(current.ink,0);
    }
  });
  test('isolated flame comparisons keep the chosen fire and isolate each change · '+seed,()=>{
    const source=session('fire','flame','start',seed);
    const palette=Uint32Array.from(fireInk);
    for(const axis of Object.keys(flameVariants)){
      if(flameVariants[axis].full)continue;
      const view=session('fire',axis,'start',seed);
      assert.equal(view.len,34);
      for(let n=0;n<view.len;n++){
        const {frames:[left,right],ticks}=view.read(n);
        assert.deepEqual(ticks,[n,n]);
        assert.deepEqual(left,source.read(n).frames[1]);
        const {ink,light}=measure(right);
        assert.equal(light,0);
        if(n===view.mark)assert.notDeepEqual(pixels(left),pixels(right),axis);
        if(n===33)assert.equal(ink,0);
        if(axis==='flame-shape'&&n<=8)
          assert.ok(right.color.every((c,i)=>!c||left.color[i]===c));
        if(axis==='flame-shade'){
          assert.ok(right.color.every((c,i)=>{
            const old=left.color[i];
            return c===(old===palette[7]||old===palette[8]?palette[6]:old);
          }));
        }
        if((axis==='flame-motion'&&n===0)||(axis==='flame-timing'&&(n===0||n>=8))||
           (axis==='flame-material'&&n<=6)||(axis==='flame-detail'&&n<14)||
           (axis!=='flame-detail'&&n>=21))assert.deepEqual(right,left,axis+' '+n);
        if(axis==='flame-detail'&&n>=21)assert.equal(ink,0);
      }
      const seek=session('fire',axis,'start',seed);
      for(const n of [16,12,4,20,31])assert.deepEqual(seek.read(n),view.read(n));
    }
  });
  test('corrected rim keeps the cut mask and the inner flow keeps the original outline · '+seed,()=>{
    const legacy=session('fire','flame-shape','start',seed);
    const rim=session('fire','flame-rim','start',seed);
    const flow=session('fire','flame-flow','start',seed);
    const adj=[-width,-1,1,width],palette=Uint32Array.from(fireInk);
    function hot(pixels){
      return pixels.reduce((sum,c,i)=>sum+Number(palette.indexOf(c)>=4&&adj.some(d=>!pixels[i+d])),0);
    }
    for(let n=0;n<34;n++){
      const [base,cut]=legacy.read(n).frames.map(f=>f.color);
      const cooled=rim.read(n).frames[1].color,pattern=flow.read(n).frames[1].color;
      const newEdge=i=>cut[i]&&adj.some(d=>base[i+d]&&!cut[i+d]);
      const nearEdge=(i,depth)=>newEdge(i)||(depth>0&&adj.some(d=>cut[i+d]&&nearEdge(i+d,depth-1)));
      for(let i=0;i<base.length;i++){
        if(cut[i]!==cooled[i]){
          assert.ok(n<14&&nearEdge(i,2));
          assert.equal(cut[i]>>>24,cooled[i]>>>24);
          assert.ok(palette.indexOf(cooled[i])<palette.indexOf(cut[i]));
        }
        if(base[i]!==pattern[i]){
          assert.equal(base[i]>>>24,pattern[i]>>>24);
          assert.ok(base[i]&&adj.every(d=>base[i+d]));
        }
      }
      if(n===6){
        assert.equal(hot(base),0);
        assert.equal(hot(cut),({5:19,3:16,17:23,73:18})[seed]);
        assert.equal(hot(cooled),0);
      }
      if(n===8)assert.deepEqual(pattern,base);
    }
  });
  test('white centre and remaining dots in context preserve flash, heat and sparks · '+seed,()=>{
    const original=coolingBurst(seed,softReveal);
    for(const [axis,solo] of [['burst-white','flame-shade'],['burst-embers','flame-detail']]){
      const view=session('fire',axis,'start',seed),cut=coolingBurst(seed,softReveal,axis);
      const isolated=session('fire',solo,'start',seed);
      assert.equal(view.len,60);
      for(const n of [-1,60,4.2])assert.throws(()=>view.read(n),RangeError);
      for(let n=0;n<60;n++){
        const {frames:[left,right],ticks}=view.read(n);
        assert.deepEqual(ticks,[n,n]);
        assert.deepEqual(left,original(n));
        assert.deepEqual(right,cut(n));
        assert.deepEqual(left.light,right.light);
        assert.deepEqual(cut(n,'smoke'),original(n,'smoke'));
        assert.deepEqual(cut(n,'embers'),original(n,'embers'));
        if(n<34)assert.deepEqual(cut(n,'fire').color,isolated.read(n).frames[1].color);
        if(n===view.mark)assert.notDeepEqual(pixels(left),pixels(right));
        if(axis==='burst-white'?n>=14:n<14||n>32)assert.deepEqual(left,right);
        const {ink,light}=measure(right);
        if(n===59)assert.equal(ink+light,0);
      }
      const seek=session('fire',axis,'start',seed);
      for(const n of [16,2,8,24,42,59])assert.deepEqual(seek.read(n),view.read(n));
    }
  });
  for(const key of Object.keys(studies))test('one change per view, six visible samples and native endpoints · '+key+' '+seed,()=>{
    const length=studies[key].frames;
    const full=Array.from({length},(_,i)=>paintStudy(key,i,seed));
    const stats=full.map(measure);
    const end=stats.at(-1);
    assert.equal(end.light+end.ink,0);
    if(key==='smoke'){
      assert.ok(stats[24].y<stats[7].y);
      assert.ok(stats[22].ink>stats[8].ink&&stats[22].ink>stats[33].ink);
    }
    for(const axis of axes){
      const pair=session(key,axis,'start',seed),powers=[];
      for(let n=0;n<length;n++){
        const {frames:[original,changed]}=pair.read(n);
        assert.deepEqual(original,full[n]);
        if(n===pair.mark)assert.ok(!Buffer.from(pixels(original)).equals(Buffer.from(pixels(changed))),axis);
        const {light,ink}=measure(changed);
        powers.push(light);
        if(n===length-1)assert.equal(light+ink,0);
        if(key==='smoke'||axis!=='timing')assert.deepEqual(original.light,changed.light);
        if(axis==='shade')for(let i=0;i<original.color.length;i++)
          if((original.color[i]>>>24)!==(changed.color[i]>>>24))assert.fail('shade changed alpha');
      }
      if(key==='fire'){
        assert.equal(powers.indexOf(Math.max(...powers)),2);
        assert.equal(powers[2],stats[2].light);
      }
    }
  });
}
