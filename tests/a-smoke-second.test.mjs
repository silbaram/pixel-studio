import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {smokeStudy,smokeScenes,defaultStep} from '../tools/material-research/smoke-study.js';

const seeds=[53,17,5,79];
// Both columns, original URLs, before introducing the second study.
const pairs={
  ground:'2e8e66312d9c23e727cb7a9e85dccb13e7b23f6c5c12bfc1aa24fce9384c9556',
  air:'a8d7f1ef26b8614e7721cd51595f48419e21f53ae4caddba0aa688475135ae7f',
  trail:'2bc2f088a0e4fec6b42a7e3585a8030e0f5850f32a517790c0c88e5924899850',
  burst:'cf18bd499a33e80b32d1006d07a5e2232a6949db49d4558459d887b63ff9d0aa',
  camp:'146109e191615129abdb413e8bb6589cd39cf67d411f6316a4fd8de86b20b330',
  torch:'a20e52c3c28ca44398709022728298ffef009e0073c89a24cbb9140a6625e4ed',
  jet:'c3f72cd9fe7a15ecc15fafa6fb5f29de8863e158423cfa67a995c873e6a80885',
  normal:'a419bee5716dbff278893d2ec160893fde95c668bd935acc358ea2a4954e4f3a'
};
const selected={ground:0,air:1,jet:1};
const mass=f=>f.color.reduce((sum,c)=>sum+(c>>>24),0)/255;
function cover(f,view){
  const [x,y]=smokeScenes[view].target;
  let sum=0,count=0;
  for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++)if(i*i+j*j<=100){
    sum+=f.color[(y+i)*f.w+x+j]>>>24;
    count++;
  }
  return sum/(count*255);
}

for(const [key,expected] of Object.entries(pairs)){
  test('smoke guide and prior comparisons retain original pixels · '+key,()=>{
    const hash=createHash('sha256'),view=key==='normal'?'trail':key;
    const firstSelection=Object.hasOwn(selected,view);
    assert.equal(defaultStep(view),'guide');
    for(const seed of seeds){
      const s=smokeStudy(view,seed,{route:key==='normal'?'normal':'bend'});
      for(let n=0;n<s.length;n++){
        const original=s.read(n,'full','all',n%91);
        for(const f of original)hash.update(f.color).update(f.light);
        if(firstSelection)assert.deepEqual(s.read(n,'guide','all',n%91),[original[selected[view]]]);
        else if(n%17===0){
          const [a,b]=s.read(n,'second','all',n%91);
          assert.deepEqual(a,original[1]);
          assert.deepEqual(s.read(n,'original','all',n%91),[original[0],b]);
        }
      }
    }
    assert.equal(hash.digest('hex'),expected);
  });
}

test('small curls persist after shutdown without covering fire or increasing the peak',()=>{
  for(const seed of seeds)for(const [view,angle] of [['torch',30],['camp',0],['camp',45],['camp',90]]){
    const s=smokeStudy(view,seed);
    const last=[0,0],peak=[0,0];
    for(let n=120;n<s.length;n++){
      const [a,b]=s.read(n,'second','all',angle);
      assert.deepEqual(a.light,b.light);
      for(let j=0;j<a.color.length;j++)if((a.color[j]>>>24)===255)assert.equal(a.color[j],b.color[j]);
      s.read(n,'second','smoke',angle).forEach((f,i)=>{
        for(const c of f.color)if(c){
          last[i]=n;
          peak[i]=Math.max(peak[i],c>>>24);
        }
      });
    }
    assert.ok(last[1]-last[0]>=5&&last[1]<s.length-1);
    assert.ok(peak[1]<=(angle===90?31:77));
    if(view==='camp'){
      const hold=smokeStudy(view,seed,{hold:true});
      for(const n of [89,90])assert.deepEqual(hold.read(n%90,'second','all',angle),s.read(n,'second','all',angle));
    }
  }
});

test('torch separates the change in fading from the directional change',()=>{
  for(const seed of seeds){
    const s=smokeStudy('torch',seed);
    for(const n of [57,72,84,136,146,152]){
      const [first,second]=s.read(n,'second','smoke');
      const [a,slower]=s.read(n,'fade','smoke');
      assert.deepEqual(a,first);
      assert.deepEqual(s.read(n,'wind','smoke'),[slower,second]);
      if(n===72)assert.notDeepEqual(second,slower);
    }
  }
});

test('wake highlights affect color only and the last releases thin gradually under the same hit',()=>{
  for(const route of ['normal','bend']){
    const stop=route==='normal'?36:42;
    for(const seed of seeds){
      const s=smokeStudy('trail',seed,{route});
      const [a,b]=s.read(29,'rim','smoke');
      assert.notDeepEqual(a,b);
      for(let j=0;j<a.color.length;j++)assert.equal(a.color[j]>>>24,b.color[j]>>>24);
      for(const step of ['life','advance'])assert.deepEqual(...s.read(29,step,'smoke'));
      const [first,second]=s.read(stop+5,'second','smoke');
      assert.ok(cover(second,'trail')<cover(first,'trail'));
      const end=s.lengthFor('impact');
      assert.equal(end,stop+60);
      let amount=0;
      for(let n=stop;n<=stop+15;n++){
        const [old,now]=s.read(n,'second','impact');
        assert.deepEqual(old.light,now.light);
        if(n===stop)assert.ok(now.light.some(Boolean));
        const weight=mass(s.read(n,'second','smoke')[1]);
        assert.ok(amount-weight<200);
        amount=weight;
      }
      assert.equal(amount,0);
      assert.ok(s.read(end-1,'second','impact').every(f=>!f.color.some(Boolean)&&!f.light.some(Boolean)));
    }
  }
});

test('rising burst preserves contact and clears the centre without thinning the whole cloud',()=>{
  for(const seed of seeds){
    const s=smokeStudy('burst',seed);
    for(let n=0;n<=17;n++)assert.deepEqual(...s.read(n,'original'));
    for(let n=18;n<=44;n++){
      const [a,b]=s.read(n,'original','smoke');
      assert.ok(mass(b)>.9*mass(a));
      if(n>=40)assert.ok(cover(b,'burst')<.15);
      for(let x=0;x<b.w;x++)assert.equal(b.color[x]|b.color[b.w*(b.h-1)+x],0);
      for(let y=0;y<b.h;y++)assert.equal(b.color[y*b.w]|b.color[(y+1)*b.w-1],0);
    }
    assert.ok(mass(s.read(50,'second','smoke')[1])>0);
    assert.equal(mass(s.read(59,'second')[1]),0);
  }
});
