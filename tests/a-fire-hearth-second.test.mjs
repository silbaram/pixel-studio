import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {hearthStudy,foot,stop,loop} from '../tools/material-research/fire-hearth.js';
import {fireInk} from '../tools/material-research/study-paint.js';
import {fireExample} from '../docs/design-system/fire-guide-model.js';

const seeds=[53,5,17,79,3,73],angles=[0,30,45,60,90];
const palette=new Set(fireInk.slice(0,7).map(c=>c>>>0));
const empty=f=>!f.color.some(Boolean)&&!f.light.some(Boolean);
const changed=(a,b)=>a.reduce((total,x,i)=>total+(x!==b[i]),0);

// Use only the flame layer, not detached particles or additive light. Count
// the largest 8-connected patch that never touches the support or ground.
function measure({w,color}){
  const seen=new Uint8Array(color.length);
  let height=0,root=0,front=0,air=0;
  for(let i=0;i<color.length;i++)if(color[i]&&!seen[i]){
    const q=[i];
    let attached=false;
    seen[i]=1;
    for(const j of q){
      const h=foot[1]-Math.floor(j/w);
      height=Math.max(height,h);
      root+=h===0;
      front+=h<0;
      attached||=h<=0;
      assert.ok(palette.has(color[j]));
      for(const d of [-w-1,-w,1-w,-1,1,w-1,w,w+1])if(!seen[j+d]&&color[j+d]){
        seen[j+d]=1;
        q.push(j+d);
      }
    }
    if(!attached)air=Math.max(air,q.length);
  }
  return {height,root,front,air};
}

test('original and first studies retain the pre-revision color and light sequences',()=>{
  const digests={
    width:'84e7ba11d27300a2d2e7d1793f8eac03be3cfc6b4369a6412264aa4c930c0df6',
    still:'59afa52fae98925f4e9d5e62b1a3d7b0a81ea39488eea21e8f72ac8177f74045',
    move:'ffcf44fb0348281d20b31e87ce142d4605e3fb9af9da64f875b589bc5e8ae899',
    camp:'19aa98cf49579e1d0a94e3032e52f3f7f19d3f1e4cb35c593816e20ef95af42b',
    torch:'053d7a3b0e94caa644f51014a4e3c1fd01edb4dc9f3790204cfc3aab5a46cb3d',
    contrast1:'bf0afcb3d9b66b1a13b39864c237a7943498a9a5be3ddaad1385c16ada488aa9'
  };
  for(const [view,expected] of Object.entries(digests)){
    const s=hearthStudy(17,view),hash=createHash('sha256');
    for(let n=0;n<s.length;n++)for(const f of s.read(n,n%91))hash.update(f.color).update(f.light);
    assert.equal(hash.digest('hex'),expected,view);
  }
});

test('torch II preserves motion, inherited particle velocity and the last contact until the crest settles',()=>{
  for(const seed of seeds){
    const first=hearthStudy(seed,'move'),next=hearthStudy(seed,'torch2'),guide=fireExample('torch',seed);
    for(let n=0;n<next.length;n++){
      const [l,r]=next.read(n);
      assert.deepEqual(l,first.read(n)[1]);
      if(n<=stop)assert.deepEqual(l,r);
      assert.deepEqual(guide.read(n)[0],r);
      if(n<stop)continue;
      const [oldFlame,newFlame]=next.read(n,30,'flame'),[a,b]=next.read(n,30,'ash');
      assert.deepEqual(a,b);
      const v=measure(newFlame);
      if(n<=136)assert.ok(v.root>0);
      if(n>=137)assert.ok(empty(newFlame));
      if(n===120)assert.equal(v.root,9);
      if(n===130){
        assert.ok(measure(oldFlame).air>100&&v.air===0);
        assert.ok(v.height>=10&&v.height<=14);
      }
      assert.ok(v.air<10);
      if(n===146)assert.ok(!empty(r));
      if(n===175)assert.ok(empty(r));
    }
  }
});

test('camp II projects the flame, keeps a 27px root and repeats both plume and coal motion',()=>{
  for(const seed of seeds){
    const hold=hearthStudy(seed,'camp2'),old=hearthStudy(seed,'still'),ending=hearthStudy(seed,'campEnd');
    const guide=fireExample('camp',seed);
    assert.equal(hold.length,loop);
    let previous=Infinity;
    for(const angle of angles){
      let top=0,last,changes=[];
      for(let n=0;n<=loop;n++){
        const [l,r]=hold.read(n%loop,angle);
        if(n<loop)assert.deepEqual(l,old.read(n,angle)[0]);
        if(angle===30&&n<loop)assert.deepEqual(r,guide.read(n)[0]);
        if(n===0||n===loop)assert.deepEqual(r,ending.read(n,angle)[1]);
        if(n>0)changes.push(changed(last.color,r.color));
        last=r;
        const m=measure(hold.read(n%loop,angle,'flame')[1]);
        assert.equal(m.root,27);
        assert.ok(m.front>0);
        top+=m.height;
      }
      assert.ok(top<previous);
      previous=top;
      assert.ok(changes.at(-1)<1.5*changes.reduce((s,x)=>s+x)/loop);
      assert.deepEqual(hold.read(0,angle)[1],last);
      for(let n=stop;n<=142;n++){
        const [,flame]=ending.read(n,angle,'flame');
        const v=measure(flame);
        assert.ok(v.air<12);
        if(n===130)assert.ok(v.root>0);
        if(n===136)assert.ok(!empty(flame));
        if(n>=141)assert.ok(empty(flame));
      }
      assert.ok(!empty(ending.read(146,angle,'ash')[1]));
      assert.ok(ending.read(175,angle).every(empty));
    }
  }
});
