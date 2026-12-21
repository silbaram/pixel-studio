import test from 'node:test';
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
import {inspectFrame,frameToRGBA} from '../src/core/runtime.js';
import {shapes,materials,scenarios,scene,standalone,source,reach,wake,cycle} from '../tools/material-research/combinations/forms.js';
import {render} from '../tools/material-research/combinations/render.js';
import {flashes} from '../tools/material-research/combinations/electric.js';
import {archive,sheets} from '../tools/material-research/combinations/sheets.js';
import {pngScanlines} from '../src/core/png.js';

const names=Object.keys(materials);
const all=m=>({orb:m,trail:m,burst:m});
const seeds=[53,5,79];
const labels=['normal','near','far','bend','miss','cancel'];
const stops=[36,5,66,42,36,24];

test('all 64 mixes preserve flight, origin, one confirmed contact or none, and snapshot lifetime',()=>{
  assert.deepEqual(Object.keys(scenarios),labels);
  for(const orb of names)for(const trail of names)for(const burst of names){
    for(const [j,mode] of labels.entries()){
      const {states,stop,finish,target}=scene({orb,trail,burst},mode);
      const hit=j<4;
      assert.equal(stop,stops[j]);
      assert.deepEqual(target,{x:[348,120,392,348,348,348][j],y:135});
      const events=states.flatMap(s=>s.events);
      assert.deepEqual(events.filter(e=>e.type!=='move').map(e=>e.type),
        hit?['shot','contact','end']:['shot',j===4?'expire':'cancel']);
      assert.ok(events.every((e,i)=>e.origin==='preview'&&e.sequence===i+1));
      assert.equal(finish,stop+(hit?materials[burst].life:0));
      assert.deepEqual(states[0].parts.orb.point,source);
      assert.equal(states[0].parts.trail,undefined);
      for(const {n,parts:p,hits,events:sent} of states){
        assert.equal(hits,Number(hit&&n>=stop));
        if(n<stop){
          assert.equal(p.orb.material,orb);
          assert.equal(p.orb.age,n);
          assert.equal(p.orb.radius,16);
          assert.equal(p.burst,undefined);
          if(n){
            assert.equal(p.trail.material,trail);
            assert.deepEqual(p.trail.point,p.orb.point);
            assert.equal(p.trail.speed,p.orb.speed);
            assert.ok(p.trail.length<=reach);
            assert.deepEqual(p.trail.path[0],{x:0,y:0});
            assert.deepEqual(p.orb.point,{x:sent[0].x,y:sent[0].y});
          }
        }else if(n<finish){
          assert.deepEqual(Object.keys(p),['burst']);
          assert.equal(p.burst.material,burst);
          assert.equal(p.burst.age,n-stop);
          assert.deepEqual(p.burst.point,target);
          if(n===stop){
            const event=sent.find(e=>e.type==='contact');
            assert.ok(event.confirmed&&event.attachment==='snapshot');
            assert.deepEqual([event.x,event.y],[target.x,target.y]);
          }
        }else assert.deepEqual(p,{});
      }
    }
  }
});

test('trails follow visited waypoints without extending before launch or bridging a teleport',()=>{
  const a=scene(all('ice'),'bend'),b=scene(all('ice'),'cancel');
  assert.deepEqual(a.states.slice(0,24),b.states.slice(0,24));
  const t=a.states[21].parts.trail;
  assert.deepEqual(t.point,{x:225,y:78});
  assert.ok(t.path.some(p=>p.x===-32&&p.y===0));
  assert.ok(t.path.at(-1).y>18);
  const frame=render(t);
  assert.ok(frame.color[(t.pivot.y+14)*frame.w+t.pivot.x-60]);
  assert.equal(frame.color[t.pivot.y*frame.w+t.pivot.x-60],0);
  assert.deepEqual(wake({x:14,y:0},[{x0:0,y0:0,x1:4,y1:0},{x0:12,y0:0,x1:14,y1:0}]),
    {length:2,path:[{x:0,y:0},{x:-2,y:0}]});
  for(const name of names){
    const near=scene(all(name),'near');
    for(const {parts} of near.states.slice(1,near.stop)){
      const p=parts.trail;
      assert.equal(p.point.x-p.length,source.x);
      const {bounds}=inspectFrame(render(p));
      assert.ok(p.point.x-p.pivot.x+bounds.x>=source.x);
    }
  }
});

test('all 12 samples stay visible with margins in world space across all six paths and three seeds',()=>{
  for(const m of names)for(const seed of seeds)for(const mode of labels){
    const clip=scene(all(m),mode,seed);
    for(const state of clip.states)for(const p of Object.values(state.parts)){
      const label=[m,seed,mode,state.n,p.shape].join('/');
      const frame=render(p);
      const {bounds:b,colorPixels,clipped}=inspectFrame(frame);
      assert.ok(colorPixels>0&&!clipped,label);
      const x=p.point.x-p.pivot.x+b.x,y=p.point.y-p.pivot.y+b.y;
      assert.ok(x>0&&x+b.width<480&&y>0&&y+b.height<216,label);
      if(mode==='normal'&&(p.shape!=='trail'||p.length===reach))
        assert.deepEqual(frame,render(standalone(p.shape,m,seed,p.age)),label);
    }
  }
});

test('changing material changes the drawing, not the clock or attachment. Electric flashes share one hit',()=>{
  for(const s of Object.keys(shapes)){
    const poses=names.map(m=>standalone(s,m,53,6));
    assert.ok(poses.every(p=>p.age===6&&p.point.x===240&&p.point.y===120));
    const pics=poses.map(p=>render(p).color);
    for(let i=0;i<4;i++)for(let j=0;j<i;j++)assert.ok(pics[i].some((v,k)=>v!==pics[j][k]));
  }
  const {stop,states}=scene(all('electric'),'far');
  const energy=f=>inspectFrame(render(states[stop+f].parts.burst)).lightPixels;
  for(const f of flashes){
    assert.ok(energy(f)>0);
    if(f)assert.ok(energy(f)>energy(f-1));
    assert.equal(states[stop+f].hits,1);
  }
  for(const p of ['orb','trail'])for(const name of names){
    assert.deepEqual(render(standalone(p,name,5,0)),render(standalone(p,name,5,cycle)));
  }
  assert.throws(()=>scene(all('bogus')));
  assert.throws(()=>scene(all('fire'),'other'));
  assert.throws(()=>standalone('line','fire',5,0));
  assert.throws(()=>standalone('orb','fire',-1,0));
});

test('local samples start on the pivot and animate without light, off-edge pixels or blank frames',()=>{
  for(const m of names)for(const seed of seeds)for(const shape of Object.keys(shapes)){
    const {pivot,frames}=standalone(shape,m,seed,0);
    let previous;
    for(let n=0;n<frames;n++){
      const f=render(standalone(shape,m,seed,n));
      const label=[m,seed,shape,n].join('/');
      const info=inspectFrame(f);
      assert.ok(info.colorPixels&&!info.clipped,label);
      if(!n)assert.ok(f.color[pivot.y*f.w+pivot.x]>>>24,label);
      if(previous)assert.ok(f.color.some((v,k)=>v!==previous[k]),label);
      previous=f.color;
    }
  }
});

test('12 standalone atlases keep local pivots, no events, exact color and additive planes',()=>{
  for(const material of names)for(const shape of Object.keys(shapes)){
    const {metadata:m,color,light}=sheets(shape,material,53);
    assert.deepEqual(m.events,[]);
    assert.equal(m.loop,shape!=='burst');
    if(!m.loop)assert.equal(standalone(shape,material,53,m.frames),null);
    for(let i=0;i<m.frames;i++){
      const p=standalone(shape,material,53,i),frame=render(p);
      assert.deepEqual(m.pivot,p.pivot);
      assert.ok(inspectFrame(frame).colorPixels);
      for(const [atlas,pass] of [[color,'color'],[light,'light']]){
        const rgba=frameToRGBA(frame,pass,pass==='light'?'#000000':null);
        const x=i%m.columns*m.width,y=Math.floor(i/m.columns)*m.height;
        for(let r=0;r<m.height;r++){
          const k=((r+y)*atlas.width+x)*4;
          assert.deepEqual(atlas.rgba.subarray(k,k+m.width*4),rgba.subarray(r*m.width*4,(r+1)*m.width*4));
        }
      }
    }
  }
});

test('downloaded archive has lossless PNG planes and standalone metadata',async()=>{
  const expected=sheets('burst','electric',5);
  const file=Buffer.from(await (await archive('burst','electric',5)).arrayBuffer());
  const paths=[];
  let pos=0;
  while(file.readUInt32LE(pos)===0x04034b50){
    const size=file.readUInt32LE(pos+18),len=file.readUInt16LE(pos+26);
    const name=file.toString('utf8',pos+30,pos+30+len);
    paths.push(name);
    pos+=30+len+file.readUInt16LE(pos+28);
    const bytes=file.subarray(pos,pos+size);
    if(name==='sample.json')assert.deepEqual(JSON.parse(bytes),expected.metadata);
    else{
      const atlas=expected[name.split('.')[0]],chunks=[];
      for(let j=8;j<bytes.length;){
        const count=bytes.readUInt32BE(j);
        if(bytes.toString('ascii',j+4,j+8)==='IDAT')chunks.push(bytes.subarray(j+8,j+8+count));
        j+=12+count;
      }
      assert.ok(inflateSync(Buffer.concat(chunks)).equals(pngScanlines(atlas.width,atlas.height,atlas.rgba)));
    }
    pos+=size;
  }
  assert.deepEqual(paths,['sample.json','color.png','light.png']);
});
