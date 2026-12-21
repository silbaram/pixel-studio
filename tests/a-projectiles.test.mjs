import test from 'node:test';
import assert from 'node:assert/strict';
import {sample} from '../docs/design-system/catalog-model.js';
import {projectileStudy,elements,routes,endings} from '../tools/material-research/projectiles.js';
import {electricTrailStudy} from '../tools/material-research/electric-trail.js';
import {iceTrailStudy} from '../tools/material-research/ice-trail.js';
import {composite} from '../upstream/src/core/fx.js';

const seeds=[5,17,53,79];
const visible=f=>f.color.some(c=>c>>>24)||f.light.some(l=>l&0xffffff);
const same=(a,b)=>['color','light'].every(k=>Buffer.from(a[k].buffer).equals(Buffer.from(b[k].buffer)));

function matches(f,source,pt){
  for(const key of ['color','light']){
    const dy=pt.y-72,dx=pt.x-88;
    for(let i=0;i<source[key].length;i++){
      const value=f[key][(Math.floor(i/source.w)+dy)*f.w+i%source.w+dx]??0;
      if(value!==source[key][i])return false;
    }
  }
  return true;
}
test('revealing the end of the ice trail at short range does not produce a second impact',()=>{
  function energy(f){
    const px=new Uint8ClampedArray(f.w*f.h*4);
    composite(f,px,0,1);
    let sum=0;
    for(let i=0;i<px.length;i+=4)sum+=.2126*px[i]+.7152*px[i+1]+.0722*px[i+2];
    return sum;
  }
  for(const seed of seeds){
    const s=projectileStudy('ice',seed,'bend',7);
    const before=energy(s.read(6));
    assert.ok(energy(s.read(7,'hit'))>before);
    for(let i=7;i<=12;i++)assert.ok(energy(s.read(i,'expire'))<before);
  }
});

// The core should still be joined to the wake after rounding on bends.
function reach(f,{x,y}){
  const w=f.w,queue=[y*w+x],seen=new Set(queue);
  const neighbors=[-w-1,-w,-w+1,1,-1,w-1,w,w+1];
  let far=0;
  for(const i of queue){
    far=Math.max(far,Math.hypot(i%w-x,Math.floor(i/w)-y));
    for(const d of neighbors){
      if(!seen.has(i+d)&&f.color[i+d]>>>24>=128){seen.add(i+d);queue.push(i+d)}
    }
  }
  return far;
}

function border(f){
  const drawn=i=>f.color[i]>>>24||f.light[i]&0xffffff;
  for(let i=0;i<f.w;i++)if(drawn(i)||drawn(f.w*(f.h-1)+i))return true;
  for(let i=0;i<f.w*f.h;i+=f.w)if(drawn(i)||drawn(i+f.w-1))return true;
  return false;
}

for(const kind of elements)for(const path of routes){
  const id=kind+' '+path;
  test(id+' uses the approved head and the original strip without its legacy preview head',()=>{
    for(const seed of seeds){
      const s=projectileStudy(kind,seed,path),orb=sample(kind+'.orb',seed);
      const trail=kind==='ice'?iceTrailStudy(seed,path):electricTrailStudy(seed,path);
      for(let i=0;i<s.stop;i++){
        const pt=s.events.hit.samples[i],note=id+' '+seed+' '+i;
        assert.ok(matches(s.read(i,'hit','front'),orb.read(i%orb.length),pt),note+' head');
        const line=s.read(i,'hit','trail');
        if(!i)assert.ok(!visible(line));
        else assert.ok(matches(line,kind==='ice'?trail.read(i).frost:trail.read(i)[1],pt),note+' trail');
        const frame=s.read(i);
        assert.ok(!border(frame)&&reach(frame,pt)>=Math.min(35,.5*pt.length),note+' connection');
        for(const end of ['expire','cancel'])assert.ok(same(frame,s.read(i,end)),note+' '+end);
      }
    }
  });

  test(id+' changing signal time preserves every preceding frame and contacts the leading pole only on hit',()=>{
    for(const seed of seeds){
      const s=projectileStudy(kind,seed,path);
      for(const stop of [1,17,25,s.stop]){
        const other=projectileStudy(kind,seed,path,stop);
        const {hit,expire,cancel}=other.events;
        assert.deepEqual([hit.reason,expire.reason,cancel.reason],['hit','expired','cancelled']);
        assert.equal(expire.contact,null);
        assert.equal(cancel.contact,null);
        assert.deepEqual(hit.samples,s.events.hit.samples.slice(0,stop+1));
        assert.deepEqual(hit.samples,expire.samples);
        assert.deepEqual(hit.samples,cancel.samples);
        const {x,y,vx,vy}=hit.samples.at(-1),speed=Math.hypot(vx,vy);
        assert.equal(hit.contact.x,x+Math.round(16*vx/speed));
        assert.equal(hit.contact.y,y+Math.round(16*vy/speed));
        assert.ok(Math.abs(hit.contact.createdAt-stop/30)<1e-6);
        for(let i=0;i<stop;i++)assert.ok(same(s.read(i),other.read(i,'cancel')));
        const frames=endings.map(end=>other.read(stop,end));
        assert.ok(frames[0].color[hit.contact.x+frames[0].w*hit.contact.y]>>>24);
        for(let i=0;i<3;i++)assert.ok(!same(frames[i],frames[(i+1)%3]));
        for(const end of endings){
          const note=[id,seed,stop,end].join(' ');
          const again=other.read(stop+2,end);
          let last=-1;
          for(let i=stop;i<other.length;i++){
            const f=other.read(i,end);
            assert.ok(!border(f),note+' border '+i);
            if(!visible(f))continue;
            assert.equal(i-stop,last+1,note+' gap '+i);
            last=i-stop;
          }
          assert.ok(same(again,other.read(stop+2,end)),note+' scrub');
          if(end==='cancel')assert.equal(last,kind==='ice'?3:1,note);
          else assert.ok(last>=9&&last<30,note+' last '+last);
          for(const layer of ['trail','front'])assert.ok(!visible(other.read(other.length-1,end,layer)));
        }
      }
    }
  });
}
test('unknown inputs never select a different study or seek beyond the recorded tape',()=>{
  for(const bad of [0,37,2.5,NaN])assert.throws(()=>projectileStudy('ice',5,'normal',bad),RangeError);
  const s=projectileStudy('ice',5);
  assert.throws(()=>s.read(-1),RangeError);
  assert.throws(()=>s.read(s.length),RangeError);
  assert.throws(()=>s.read(1,'something'),RangeError);
  assert.throws(()=>s.read(1,'hit','bad'),RangeError);
});
