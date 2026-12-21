import test from 'node:test';
import assert from 'node:assert/strict';
import {createFrame,createFx} from '../upstream/src/core/fx.js';
import * as original from '../upstream/src/fx/fire/flamethrower.js';
import {fireInk} from '../tools/material-research/study-paint.js';
import {fireJet,loop,turn,stop,last,nozzle,width,height} from '../tools/material-research/fire-jet.js';

const seeds=[53,5,17,79,3,73];
const empty=f=>!f.color.some(Boolean)&&!f.light.some(Boolean);
function sample(f,n){
  const q=nozzle(n);
  const covered=new Set();
  let a=0,near=0,wide=0,root=Infinity,end=-Infinity,top=Infinity;
  let startY=0,headY=0,starts=0,heads=0;
  for(let i=0;i<f.color.length;i++)if(f.color[i]){
    const x=i%width-q.x,y=Math.floor(i/width)-q.y;
    if(i%width>=46&&i%width<=126)covered.add(i%width);
    a++;
    if(x===4)near++;
    if(x===80)wide++;
    if(x>=8&&x<11){starts++;startY+=y}
    if(x>=85){heads++;headY+=y;top=Math.min(top,y)}
    root=Math.min(root,x);
    end=Math.max(end,x);
  }
  return {a,near,wide,root,end,top,columns:covered.size,startY:startY/starts,headY:headY/heads};
}

test('jet pairs preserve the upstream loop, pose and standard stop fade',()=>{
  for(const seed of seeds){
    const study=fireJet(seed);
    for(const n of [0,17,96,206,224,239,264,269,273]){
      const {x,y,angle}=nozzle(n);
      const fx=createFx(original,{seed,x,y,angle});
      fx.update(Math.min(n,stop)/30);
      if(n>=stop){fx.stop();fx.update((n-stop)/30)}
      const src=createFrame(width,height);
      if(!fx.done())fx.draw(src);
      const [ref,draft]=study.pair(n);
      assert.deepEqual(ref,src);
      assert.deepEqual(draft,study.read(n));
    }
  }
});

test('the jet starts locally and opens out from a narrow hot mouth to a rising, cooler tip',()=>{
  for(const seed of seeds){
    const s=fireJet(seed);
    const at=n=>sample(s.read(n,'flame'),n);
    assert.ok(at(0).end<=3&&at(6).end<70&&at(12).end>80&&at(18).end>100);
    const widths=[];
    for(let n=loop;n<turn;n++){
      const f=s.read(n,'flame'),m=sample(f,n);
      assert.equal(f.color[126*width+46],fireInk[8]>>>0);
      assert.equal(m.columns,81);
      assert.ok(m.near<=6&&m.wide>m.near*3&&m.top< -25);
      assert.ok(m.end>=100&&m.end<145);
      widths.push(m.wide);
    }
    assert.ok(Math.max(...widths)-Math.min(...widths)>=10);
  }
});

test('two original cycles align with one seamless 96-frame research loop including detached smoke',()=>{
  for(const seed of seeds){
    const s=fireJet(seed);
    assert.deepEqual(s.pair(loop),s.pair(turn));
    for(let i=1;i<=18;i++)assert.deepEqual(s.read(loop-i),s.read(turn-i));
    const f=s.read(loop+20);
    s.read(last);
    assert.deepEqual(s.read(loop+20),f);
  }
});

test('the nozzle turns first, the far flame still follows its previous launch',()=>{
  for(const seed of seeds){
    const s=fireJet(seed);
    const up=sample(s.read(206,'flame'),206);
    const down=sample(s.read(239,'flame'),239);
    const level=sample(s.read(256,'flame'),256);
    assert.ok(up.startY< -2&&up.headY> -12);
    assert.ok(down.startY>1&&down.headY< -25);
    assert.ok(Math.abs(level.startY)<1&&level.headY>8);
    for(let n=turn;n<stop;n++){
      const q=nozzle(n),f=s.read(n,'flame');
      assert.ok(f.color[Math.round(q.y)*width+Math.round(q.x)]);
      assert.equal(sample(f,n).columns,81);
    }
  }
});

test('stopping cuts off new fuel, not the moving jet or its airborne particles',()=>{
  for(const seed of seeds){
    const s=fireJet(seed);
    const at=n=>sample(s.read(n,'flame'),n);
    const start=at(stop);
    assert.ok(at(stop+1).root>=7&&at(stop+6).root>30);
    assert.ok(at(stop+12).a>start.a*.35&&at(stop+18).a<start.a*.4);
    assert.ok(at(stop+24).a>0&&at(stop+24).a<start.a*.15);
    assert.ok(empty(s.pair(stop+9)[0]));
    assert.ok(empty(s.read(stop+30,'flame')));
    assert.ok(!empty(s.read(stop+40,'ash')));
    assert.ok(empty(s.read(last)));
    for(let n=stop;n<=last;n++){
      const ash=s.particles(n);
      assert.ok(ash.every(q=>q.birth<stop&&q.age>=0&&q.age<q.life));
      if(n>=stop+30)assert.ok(ash.every(q=>q.smoke));
    }
    assert.deepEqual(s.read(stop+40),s.read(stop+40,'ash'));
  }
});

test('neither surface clips color or light across the full sequence',()=>{
  for(const seed of seeds){
    const s=fireJet(seed);
    for(let n=0;n<=last;n++){
      for(const f of s.pair(n)){
        for(const a of [f.color,f.light]){
          for(let i=0;i<width;i++)if(a[i]||a[a.length-width+i])assert.fail('top or bottom '+seed+'/'+n);
          for(let j=0;j<a.length;j+=width)if(a[j]||a[j+width-1])assert.fail('left or right '+seed+'/'+n);
        }
      }
    }
  }
});

test('invalid jet frames, layers and seeds fail without silently changing the comparison',()=>{
  for(const seed of [-1,1.2,4294967296])assert.throws(()=>fireJet(seed),RangeError);
  for(const seed of [0,4294967295]){
    const s=fireJet(seed);
    for(const n of [-1,.5,last+1])assert.throws(()=>s.read(n),RangeError);
    assert.throws(()=>s.read(10,'wall'),RangeError);
    assert.deepEqual(s.read(loop),s.read(turn));
  }
});
