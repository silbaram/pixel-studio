import test from 'node:test';
import assert from 'node:assert/strict';
import {createCatalogCueProject,createGuidedCue} from '../src/core/guided-authoring.js';
import {renderProject} from '../src/core/runtime.js';
import {materialById} from '../src/effects/stage-materials.js';
import {materialPresets,applyMaterialPreset} from '../src/effects/material-presets.js';
import {materialRows,composeMaterials} from '../studio/easy/material-model.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';

const spec=materialById('part-beam');
const make=patch=>{
  const cue=createGuidedCue(spec.id);
  Object.assign(cue.options,patch);
  return createCatalogCueProject(cue,5);
};
const draw=(patch,q=.34)=>{
  const project=make(patch);
  return renderProject(project,q*project.duration);
};

test('beam parameters are bounded, active and independent of playback history',()=>{
  for(const {key,type,min,max} of spec.options){
    if(type!=='number')continue;
    for(const bad of [min-.01,max+.01,NaN,null,'1'])assert.throws(()=>make({[key]:bad}));
    assert.ok(!Buffer.from(draw({[key]:min}).rgba).equals(Buffer.from(draw({[key]:max}).rgba)),key);
  }
  for(const patch of [{count:1.5},{ending:'invalid'},{coreColor:'#fff'},{style:'invalid'},{caps:'invalid'}]){
    assert.throws(()=>make(patch));
  }
  const project=make({style:'나선',count:4,wobble:12});
  const before=renderProject(project,.41);
  renderProject(project,.68);
  assert.deepEqual(renderProject(project,.41).frame,before.frame);
  assert.deepEqual(renderProject(JSON.parse(JSON.stringify(project)),.41).frame,before.frame);
  assert.equal(draw({glow:0}).stats.lightPixels,0);
  assert.deepEqual(draw({glow:0}).frame.color,draw({glow:2}).frame.color);
  assert.notDeepEqual(draw({coreColor:'#ff3344'}).frame.color,draw({}).frame.color);
});

test('beam strands and glow stay in the source canvas at extreme settings',()=>{
  for(const style of spec.options[0].values){
    for(const length of [32,212]){
      for(const [count,startWidth,endWidth] of [[1,2,1],[1,24,24],[4,24,1],[4,2,24]]){
        const project=make({style,length,count,startWidth,endWidth,wobble:12,glow:2,ending:'끝으로 수축'});
        for(let i=0;i<30;i++){
          const {stats}=renderProject(project,i/30*project.duration);
          assert.ok(stats.colorPixels&&stats.lightPixels);
          assert.equal(stats.edgePixels,0,JSON.stringify({style,length,count,startWidth,endWidth,i}));
        }
      }
    }
  }
});

test('the curved tip follows the arc on extension and retraction',()=>{
  const opts={style:'곡선',length:180,glow:0,ending:'끝으로 수축'};
  // Align the middle of a held frame pair with exactly half the arc.
  for(const [index,q] of [[2,(1-Math.SQRT1_2)/5],[24,.72+.28*Math.SQRT1_2]]){
    const project=make(opts);
    project.duration=(index+.5)/30/q;
    const {frame}=renderProject(project,index/30);
    const at=y=>frame.color[(frame.h/2+y)*frame.w+frame.w/2];
    assert.ok(at(-32));
    assert.equal(at(0),0);
  }
  const project=make(opts);
  for(let i=0;i<project.duration*30;i+=2){
    const {frame}=renderProject(project,i/30);
    const q=(i+.5)/30/project.duration;
    const head=1-(1-Math.min(1,q*5))**2,tail=(Math.max(0,q-.72)/.28)**2;
    for(const u of [head,tail]){
      const x=Math.floor(frame.w/2+180*(u-.5)),y=Math.floor(frame.h/2-32*Math.sin(Math.PI*u));
      assert.ok(frame.color[y*frame.w+x],`missing tip at frame ${i}, ${x}/${y}`);
    }
  }
  assert.ok(draw({speed:.5},.05).stats.bounds.width<draw({speed:2},.05).stats.bounds.width);
  const fade=draw({ending:'서서히 사라짐'},.98);
  const hold=draw({ending:'즉시 꺼짐'},.98);
  const shrink=draw({ending:'끝으로 수축'},.98);
  const alpha=image=>image.frame.color.reduce((n,c)=>n+(c>>>24),0);
  assert.ok(alpha(fade)<alpha(hold)/4);
  assert.ok(shrink.stats.bounds.width<hold.stats.bounds.width/2);
  assert.equal(draw({ending:'즉시 꺼짐'},1).stats.bounds,null);
});

test('beam shapes and presets hold the entire drawing through release with four ink and four light tones',()=>{
  const cues=spec.options[0].values.map(style=>{
    const cue=createGuidedCue(spec.id);
    cue.options.style=style;
    return cue;
  });
  for(const preset of materialPresets(spec.id))cues.push(applyMaterialPreset(createGuidedCue(spec.id),preset));
  for(const cue of cues){
    cue.options.raySpeed=65;
    const project=createCatalogCueProject(cue,5);
    const count=Math.ceil(project.duration*30);
    for(let i=0;i<count;i+=2){
      const {frame}=renderProject(project,i/30);
      if(i+1<count)assert.deepEqual(renderProject(project,(i+1)/30).frame,frame);
      const colors=new Set(frame.color),lights=new Set(frame.light);
      colors.delete(0);lights.delete(0);
      assert.ok(colors.size<=4&&lights.size<=4);
      for(const color of colors)assert.equal(color>>>24,255);
      assert.ok(!frame.color.some((color,j)=>color&&frame.light[j]));
    }
    const {frame}=renderProject(project,project.duration*.4);
    assert.equal(new Set(frame.color).size,5);
    assert.equal(new Set(frame.light).size,5);
    assert.equal(renderProject(project,project.duration).stats.bounds,null);
  }
});

test('beam end flares can be hidden independently and rotate without rotating the shaft',()=>{
  const base={startWidth:16,endWidth:16,glow:0};
  const at=patch=>renderProject(make({...base,...patch}),.4).frame;
  const left=at({caps:'시작만'}),right=at({caps:'끝만'}),both=at({}),none=at({caps:'숨김'});
  assert.deepEqual(at({caps:'양쪽',raySpeed:0}),both);
  assert.deepEqual(at({caps:'숨김',raySpeed:90}),none);
  const cw=at({raySpeed:75}),ccw=at({raySpeed:-75});
  assert.notDeepEqual(cw,both);
  assert.notDeepEqual(cw,ccw);
  assert.notDeepEqual(left,none);
  assert.notDeepEqual(right,none);
  for(let i=0;i<both.color.length;i++){
    const x=i%both.w-both.w/2;
    assert.equal(both.color[i],(x<0?left:right).color[i]);
    assert.equal(none.color[i],(x<0?right:left).color[i]);
    if(Math.abs(x)<60)assert.equal(cw.color[i],none.color[i]);
  }
  const short=make({caps:'숨김',length:32,speed:.5});
  short.duration=1/120;
  assert.ok(renderProject(short,0).stats.colorPixels);
});

test('the narrowest unlit strands cross every column, including tightly bent sections',()=>{
  for(const style of spec.options[0].values)for(const length of [32,212]){
    const project=make({style,length,startWidth:2,endWidth:1,wobble:12,glow:0,caps:'숨김',ending:'즉시 꺼짐'});
    for(let i=6;i<27;i+=2){
      const {frame}=renderProject(project,i/30);
      let last=[];
      for(let x=(frame.w-length)/2;x<(frame.w+length)/2;x++){
        const ys=[];
        for(let y=0;y<frame.h;y++)if(frame.color[y*frame.w+x])ys.push(y);
        assert.ok(ys.length);
        if(last.length)assert.ok(last.some(y=>ys.some(next=>Math.abs(next-y)<=1)));
        last=ys;
      }
    }
  }
});

test('mixing and replacing a beam retain its core colour, timing and custom shape settings',()=>{
  const doc=createLayerDocument(),add={type:'add',stage:'impact'};
  const chosen=(d,mode,i)=>materialRows(d,mode,i).filter(r=>r.id===spec.id).map(r=>({...r,enabled:true}));
  const {document,cueId}=composeMaterials(doc,add,chosen(doc,add,2));
  const cue=document.cues[0];
  assert.equal(cue.options.style,'나선');
  Object.assign(cue.options,{count:4,coreColor:'#fedcba',ending:'즉시 꺼짐'});
  Object.assign(cue,{duration:.75,delay:.2});
  const replace={type:'replace',cueId};
  const [row]=chosen(document,replace,1);
  const result=composeMaterials(document,replace,[row]).document.cues[0];
  assert.deepEqual(result,{...cue,options:{...cue.options,style:'곡선',color:row.color}});
});
