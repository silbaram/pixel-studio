import test from 'node:test';
import assert from 'node:assert/strict';
import {compileGuidedDocument} from '../src/core/guided-authoring.js';
import {renderProject} from '../src/core/runtime.js';
import {createStarterSkill} from '../studio/easy/easy-model.js';

function fireball(scale=1,angle=0){
  const doc=createStarterSkill();
  Object.assign(doc.cues[0].options,{studioScale:scale,studioAngle:angle});
  return compileGuidedDocument(doc).recipe.assets[0].project;
}

test('the whole fireball loop keeps its original centre and restores only missing light',()=>{
  const project=fireball();
  assert.deepEqual(project.provenance.originalSize,[136,56]);
  assert.deepEqual(project.provenance.originalOrigin,[112,28]);
  assert.equal(project.width,224);
  const margin=(project.height-56)*project.width/2;
  assert.ok(margin>0);
  for(let i=0;i<36;i++){
    const {frame,stats}=renderProject(project,i/30);
    const old=renderProject({...project,height:56},i/30).frame;
    assert.equal(stats.clipped,false);
    for(const pass of ['color','light']){
      const pixels=frame[pass];
      assert.deepEqual(pixels.subarray(margin,pixels.length-margin),old[pass]);
      assert.equal(pixels.subarray(0,margin).some(Boolean),pass==='light');
      assert.equal(pixels.subarray(pixels.length-margin).some(Boolean),pass==='light');
    }
  }
});

test('fireball source transforms retain both passes compared to a larger reference',()=>{
  for(const [scale,angle] of [[1,0],[.5,-30],[2,0],[1.5,90],[2,45]]){
    const p=fireball(scale,angle);
    for(const t of [.12,.6,1.1]){
      const {frame,stats}=renderProject(p,t);
      const larger=renderProject({...p,width:p.width+32,height:p.height+32},t);
      assert.equal(stats.clipped,false);
      assert.equal(stats.colorPixels,larger.stats.colorPixels);
      assert.equal(stats.lightPixels,larger.stats.lightPixels);
      for(const pass of ['color','light'])for(let y=0;y<p.height;y++){
        const start=(y+16)*(p.width+32)+16;
        assert.deepEqual(frame[pass].subarray(y*p.width,(y+1)*p.width),larger.frame[pass].subarray(start,start+p.width));
      }
    }
  }
});
