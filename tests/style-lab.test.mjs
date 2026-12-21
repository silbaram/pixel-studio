import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {compileProject,fx,inspectFrame,renderProject} from '../src/core/runtime.js';
import {buildAtlas} from '../src/core/export.js';
import {makeSurface} from '../tools/style-lab/paint.js';
import {materials,elements,variants,fps,frames,studyProject,cropFor,studyProfile} from '../tools/style-lab/project.js';

function player(project){
  const compiled=compileProject(project);
  return (i,overrides={})=>renderProject({...project,...overrides},i/fps,{compiled,planesOnly:true}).frame;
}
function checkCrop(frame,crop){
  const {bounds:b,clipped,colorPixels}=inspectFrame(frame);
  assert.ok(colorPixels>0&&!clipped);
  assert.ok(crop.x>=0&&crop.y>=0&&crop.x+crop.width<=frame.w&&crop.y+crop.height<=frame.h);
  assert.ok(b.x>crop.x&&b.y>crop.y&&b.x+b.width<crop.x+crop.width&&b.y+b.height<crop.y+crop.height);
}
function checkFlat(frame,swatches){
  const {color,light,w,h}=frame;
  assert.ok(!light.some(Boolean));
  const colours=new Set(color);
  colours.delete(0);
  assert.deepEqual(colours,new Set(swatches.map(c=>fx.hex(c)>>>0)));
  for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
    const i=y*w+x,c=color[i];
    if(c!==color[i+1]||c!==color[i+w]||c!==color[i+w+1])assert.fail('Broken 2px cell');
  }
}

for(const material of materials)for(const element of elements){
  test(material+' '+element+' keeps coverage under palette changes and simplifies geometry on the retro grid',()=>{
    const projects=variants.map(variant=>studyProject(material,element,variant));
    const players=projects.map(player);
    const crop=cropFor(material,projects[0]);
    const retro=studyProfile(material,element,'retro');
    const first=players.map(play=>play(0));
    let translucent=false;
    for(let i=0;i<frames;i++){
      const all=players.map(play=>play(i));
      const [a,palette,paint,b]=all;
      for(const frame of all)checkCrop(frame,crop);
      assert.ok(a.color.every((c,j)=>c>>>24===palette.color[j]>>>24));
      assert.ok(a.light.every((c,j)=>Boolean(c&0xffffff)===Boolean(palette.light[j]&0xffffff)));
      assert.notDeepEqual(a.color,palette.color);
      if(material==='body'){
        assert.ok(a.light.some(Boolean));
        const off=players[0](i,{params:{intensity:0}});
        assert.deepEqual(a.color,off.color);
        assert.ok(!off.light.some(Boolean));
      }else{
        assert.ok(!a.light.some(Boolean));
        translucent||=a.color.some(c=>(c>>>24)>0&&(c>>>24)<255);
      }
      checkFlat(paint,retro.palette);
      checkFlat(b,retro.palette);
      assert.ok(paint.color.some((c,j)=>Boolean(c)!==Boolean(b.color[j])));
    }
    if(material==='trail')assert.ok(translucent);
    players.forEach((play,v)=>{
      assert.notDeepEqual(play(5).color,first[v].color);
      assert.deepEqual(play(0),first[v]);
      assert.equal(inspectFrame(play(frames)).bounds,null);
    });
  });
}

test('fire carries bright ridges backward while the centre stays level, including the loop seam',()=>{
  for(const variant of variants){
    const project=studyProject('trail','fire',variant);
    const compiled=compileProject(project);
    const {width:w,height:h}=project;
    const clip=Array.from({length:frames},(_,i)=>
      renderProject(project,i/fps,{compiled,background:'#101721'}).rgba);
    const shifts=[-6,-4,-2,0,2,4,6];
    const error=shifts.map(()=>0);
    const centres=[];
    for(const [i,a] of clip.entries()){
      const b=clip[(i+1)%frames];
      let weight=0,moment=0;
      // Match the middle of the flame, excluding the fixed root and last sparks.
      for(let y=-16;y<16;y++)for(let d=18;d<=65;d++){
        const p=4*((h/2+y)*w+w/2-d);
        for(const [n,dx] of shifts.entries()){
          const q=p+4*dx;
          error[n]+=Math.abs(a[p]-b[q])+Math.abs(a[p+1]-b[q+1])+Math.abs(a[p+2]-b[q+2]);
        }
        if(d<=55){
          const warmth=Math.max(0,a[p]+a[p+1]-0x10-0x17);
          weight+=warmth;
          moment+=(y+.5)*warmth;
        }
      }
      centres.push(moment/weight);
    }
    assert.equal(shifts[error.indexOf(Math.min(...error))],-4,variant);
    assert.ok(Math.max(...centres)-Math.min(...centres)<2,variant);
  }
});

test('ice leaves a single connected trail that thins behind its attachment',()=>{
  for(const variant of variants){
    const play=player(studyProject('trail','ice',variant));
    for(let i=0;i<frames;i++){
      const {w,h,color}=play(i);
      const root=w*(h/2)+w/2;
      assert.ok(color[root]>>>24);
      // Walk all touching pixels from the attachment. A separate row of
      // sliding shards would leave visible pixels outside this component.
      const seen=new Set([root]);
      for(const k of seen){
        for(const n of [k-w,k-1,k+1,k+w])if(color[n]>>>24)seen.add(n);
      }
      assert.equal(seen.size,color.reduce((sum,c)=>sum+Number(!!(c>>>24)),0),variant+' @ '+i);
      const thickness=d=>{
        let total=0;
        for(let y=0;y<h;y++)total+=color[y*w+w/2-d]>>>24;
        return total;
      };
      assert.ok(thickness(12)>thickness(34)&&thickness(34)>thickness(52));
      for(let d=0;d<=52;d++)assert.ok(color[root-d]>>>24);
    }
  }
});

test('fire and ice have different silhouettes and remain inside their margins across seeds',()=>{
  for(const material of materials)for(const variant of ['detail','retro']){
    const projects=elements.map(el=>studyProject(material,el,variant));
    const players=projects.map(player),crop=cropFor(material,projects[0]);
    for(const seed of [0,47,4294967295])for(let i=0;i<frames;i++){
      const [fire,ice]=players.map(play=>play(i,{seed}));
      checkCrop(fire,crop);
      checkCrop(ice,crop);
      const difference=fire.color.reduce((n,c,j)=>n+(Boolean(c)!==Boolean(ice.color[j])),0);
      assert.ok(difference>100);
    }
  }
});

test('each serialized study draws with just the painter, hex and seeded random in a fresh realm',()=>{
  for(const material of materials)for(const element of elements)for(const variant of variants){
    const original=studyProject(material,element,variant),play=player(original);
    const project=JSON.parse(JSON.stringify(original));
    const {source,duration}=project;
    const {layers}=runInNewContext('(function(fx){"use strict";'+source+'})(fx)',{fx:{hex:fx.hex,rand:fx.rand}});
    const compiled={source,duration,layers};
    for(const i of [35,0,17,4,36,17]){
      const {frame}=renderProject(project,i/fps,{compiled,planesOnly:true});
      assert.deepEqual(frame,play(i),project.id+' @ '+i);
    }
  }
});

test('a fading fragment never erases an opaque shape underneath it',()=>{
  const g=makeSurface({left:-4,top:-4,width:8,height:8,step:1});
  const pixel=()=>{
    let cell;
    g.paint({each:(x,y,r,b,at)=>at(0,0,4,4)},(p,cells,i)=>{cell=cells[i];});
    return cell;
  };
  g.dot(0,0,g.roles.lit);
  g.dot(0,0,g.roles.spark,.2);
  assert.equal(pixel(),0xff00|g.roles.lit);
  g.dot(0,0,g.roles.hot);
  assert.equal(pixel(),0xff00|g.roles.hot);
  g.clear();
  g.dot(0,0,g.roles.spark,.2);
  assert.equal(pixel(),0x3300|g.roles.spark);
});

test('atlas preserves the attachment point and both planes of the A body',()=>{
  const project=studyProject('body','fire');
  for(const pass of ['color','light']){
    const {width,rgba,metadata,stats}=buildAtlas(project,{pass});
    assert.equal(stats.frameCount,frames);
    assert.equal(stats.clippedFrames,0);
    const {frame,pivot}=metadata.frames[17];
    assert.deepEqual(pivot,{x:.5,y:.5});
    const ref=renderProject(project,17/fps,{pass}).rgba;
    assert.ok(ref.some(Boolean));
    for(let y=0;y<frame.h;y++){
      const start=4*((frame.y+y)*width+frame.x),size=4*frame.w;
      assert.deepEqual(rgba.subarray(start,start+size),ref.subarray(y*size,(y+1)*size));
    }
  }
});

test('invalid inputs cannot select arbitrary source or settings',()=>{
  for(const key of ['__proto__','constructor','toString',{},null]){
    assert.throws(()=>studyProject(key,'fire'));
    assert.throws(()=>studyProject('trail',key));
    assert.throws(()=>studyProject('body','ice',key));
  }
  for(const seed of [-1,1.5,NaN,'3',4294967296])assert.throws(()=>studyProject('body','ice','retro',seed));
});
