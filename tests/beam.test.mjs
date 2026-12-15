import test from 'node:test';
import assert from 'node:assert/strict';
import {createCatalogCueProject,createGuidedCue} from '../src/core/guided-authoring.js';
import {renderProject} from '../src/core/runtime.js';
import {materialById} from '../src/effects/stage-materials.js';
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
  for(const patch of [{count:1.5},{ending:'invalid'},{coreColor:'#fff'},{style:'invalid'}]){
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
  // At half length the tip must be at the top of the 32 px arc.
  for(const q of [(1-Math.SQRT1_2)/5,.72+.28*Math.SQRT1_2]){
    const {frame}=draw(opts,q);
    const at=y=>frame.color[(frame.h/2+y)*frame.w+frame.w/2];
    assert.ok(at(-32));
    assert.equal(at(0),0);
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
