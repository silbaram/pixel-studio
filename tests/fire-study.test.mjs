import test from 'node:test';
import assert from 'node:assert/strict';
import {composite} from '../upstream/src/core/fx.js';
import {descriptor,standalone} from '../tools/material-research/combinations/forms.js';
import {fireFrame,firePair,versions} from '../tools/material-research/combinations/fire-study.js';
import {emberTracks} from '../tools/material-research/combinations/fire-embers.js';
import {brush} from '../tools/style-scenes/brush.js';

const luma=(r,g,b)=>Math.round(.2126*r+.7152*g+.0722*b);
const brightness=c=>luma(c&255,c>>8&255,c>>16&255);

// Reproduce FIRE-STUDY.md using raw coverage for area and the displayed
// unlit grayscale image for differences. Never count the neutral background.
function measure({color,light,w,h},total){
  assert.deepEqual([w,h],[176,144]);
  const rgba=new Uint8ClampedArray(w*h*4),mono=new Uint8Array(w*h);
  composite({color,light,w,h},rgba,0x161616,0);
  let sum=0;
  for(let i=0;i<color.length;i++){
    const j=i*4,c=color[i],a=c>>>24;
    mono[i]=luma(rgba[j],rgba[j+1],rgba[j+2]);
    if(a||light[i])assert.ok(i%w>0&&i%w<w-1&&i>=w&&i<w*(h-1),'study margin');
    if(a){total.pixels++;sum+=brightness(c)*a}
    total.light+=brightness(light[i]);
  }
  assert.ok(mono.some(v=>v!==22),'empty frame');
  total.luma+=Math.round(sum/255);
  return mono;
}

test('fire studies reject non-fire materials, trails and mismatched versions',()=>{
  for(const part of [null,standalone('orb','ice',53,2),standalone('trail','fire',53,0)])
    assert.throws(()=>fireFrame(part,'base'),/Unknown/);
  assert.throws(()=>fireFrame(standalone('burst','fire',53,2),'tips'),/Unknown/);
  assert.throws(()=>fireFrame(standalone('orb','fire',53,2),'heat'),/Unknown/);
});

const expected={
  orb:{base:[101532,16800492,1812270],round:[101406,16774830,1806482],tips:[120578,19539312,1559882],bare:[91516,15189648,1982542]},
  burst:{base:[106564,11519987,174781],embers:[94384,10761339,216964],dots:[93467,9437520,229755],rays:[121378,13871096,133402],thin:[106538,8065781,174781],heat:[106564,12869005,174781]}
};
for(const shape of ['orb','burst'])test(shape+' · compare every study frame to the corresponding baseline',()=>{
  const frames=descriptor(shape,'fire').frames;
  const keys=Object.keys(versions[shape]);
  const totals=Object.fromEntries(keys.map(k=>[k,{pixels:0,luma:0,light:0}]));
  for(const seed of [5,53,79]){
    const firstHalf={},delta=Object.fromEntries(keys.map(k=>[k,[]]));
    for(let n=0;n<frames;n++){
      const part=standalone(shape,'fire',seed,n);
      const base=fireFrame(part,'base'),ref=measure(base,totals.base);
      const heat=shape==='burst'?measure(fireFrame(part,'heat'),{pixels:0,luma:0,light:0}):null;
      for(const key of keys.slice(1)){
        const left=key==='embers'?heat:ref;
        const frame=fireFrame(part,key),view=measure(frame,totals[key]);
        let diff=0;
        for(let i=0;i<view.length;i++){
          if(view[i]!==left[i])diff++;
          if(frame.color[i]===base.color[i])continue;
          if(key==='heat')assert.equal(frame.color[i]>>>24,base.color[i]>>>24);
          if(key==='thin')assert.ok((frame.color[i]>>>24)<=(base.color[i]>>>24));
          if(key==='round'||key==='tips')assert.ok(i%frame.w<88);
          if(key==='bare')assert.ok(Math.hypot(i%frame.w-87.5,Math.floor(i/frame.w)-71.5)>16);
        }
        delta[key].push(diff);
        if(shape==='orb'){
          assert.ok(diff>0);
          if(n===0)firstHalf[key]=[];
          if(n<18)firstHalf[key].push(view);
          else assert.deepEqual(view,firstHalf[key][n-18]);
        }
        if(key==='heat'||key==='thin'){
          assert.deepEqual(frame.light,base.light);
          const active=n>=5&&(key==='thin'||n<16);
          assert.equal(diff>0,active);
          if(!active)assert.deepEqual(frame.color,base.color);
        }
      }
    }
    if(seed===53&&shape==='orb'){
      assert.deepEqual(['round','tips','bare'].map(k=>[Math.min(...delta[k]),Math.max(...delta[k])]),[[39,59],[222,287],[87,95]]);
    }
    if(seed===53&&shape==='burst'){
      for(const [key,values] of Object.entries({embers:[5334,2048,396],dots:[3602,1007,79],rays:[5014,1326,165],thin:[1093,9490,15723],heat:[698,4307,0]})){
        const sum=(a,b)=>delta[key].slice(a,b).reduce((s,v)=>s+v,0);
        assert.deepEqual([sum(0,8),sum(8,16),sum(16,34)],values);
      }
      assert.equal(delta.rays.findLastIndex(Boolean),23);
      assert.equal(delta.dots.findLastIndex(Boolean),21);
    }
  }
  for(const [key,{pixels,luma,light}] of Object.entries(totals))
    assert.deepEqual([pixels,luma,light],expected[shape][key],key);
});

test('large sparks arc from impact while delayed cinders rise and all tracks stay in bounds',()=>{
  for(const seed of [0,5,53,79,0xffffffff]){
    const tracks=emberTracks(brush('fireball','detail',seed).rand);
    assert.ok(new Set(tracks.map(t=>Math.ceil(t.start))).size>=4);
    assert.equal(tracks.filter(t=>t.large).length,7);
    assert.equal(tracks.filter(t=>t.loft).length,6);
    for(const {start,life,loft,position} of tracks){
      assert.ok(start+life<26);
      if(loft)assert.ok(start>=4);
      else assert.equal(Math.hypot(...Object.values(position(0))),0);
      for(let t=1;t<life;t++){
        const {x,y}=position(t);
        assert.ok(Math.abs(x)<84&&Math.abs(y)<68);
        if(loft)assert.ok(y<position(t-1).y);
      }
    }
  }
});

test('new spark comparison keeps the prior heat shot intact, including uncovered pixels and the final smoke',()=>{
  for(const seed of [5,53,79])for(let n=0;n<34;n++){
    const part=standalone('burst','fire',seed,n);
    const [prior,next]=firePair(part,'embers');
    assert.deepEqual(prior,fireFrame(part,'heat'));
    const [oldOnly,newOnly]=firePair(part,'embers',true);
    if(n>=26)assert.ok(!newOnly.color.some(Boolean));
    if(n===0)assert.ok(!newOnly.color.some(Boolean));
    if(n===4)assert.ok(newOnly.color.some(Boolean));
    for(let i=0;i<prior.color.length;i++){
      if(oldOnly.color[i]||newOnly.color[i])continue;
      if(next.color[i]!==prior.color[i]||next.light[i]!==prior.light[i])
        assert.fail('non-particle change at '+[seed,n,i]);
    }
  }
});
