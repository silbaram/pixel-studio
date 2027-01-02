import test from 'node:test';
import assert from 'node:assert/strict';
import {createEasyDocument,createEasyCue} from '../studio/easy/easy-model.js';
import {prepareStage,createStagePlayer} from '../studio/combat/stage-playback.js';
import {blendStage,sceneFigure,targetFigure} from '../studio/combat/field.js';
import {prepareLiveScene} from '../src/core/skill-recipe.js';
import {practiceTarget} from '../src/core/flight-pattern.js';
import {compileGuidedDocument} from '../src/core/guided-authoring.js';
import {groundKind} from '../src/core/stage-view.js';
import {addStageSource} from '../src/core/stage-sources.js';
import {createParticleLabDocument} from '../src/effects/particle-lab.js';

const width=480,height=216,origin={x:65,y:139},target=practiceTarget(338,139);
const ICE='pixelfx-ice-ice-spikes';
function skill({angle=45,seed=53,effects=['part-ring',ICE],edit}={}){
  const doc=createEasyDocument();
  doc.cues=[doc.cues[0],...effects.map(effect=>{
    const cue={...createEasyCue(effect,effect,'impact',doc),anchorToFeet:true};
    if(effect===ICE){cue.options.seed=seed;cue.offsetX=-75;}
    return cue;
  })];
  if(angle!==null)doc.viewElevation=angle;
  edit?.(doc);
  return doc;
}
// The moment `ms` after the cast. The skill strikes the target after about a fifth of a second.
function moment(doc,ms){
  const stage=prepareStage(doc),player=createStagePlayer(stage,{origin,target,radius:13,speed:1200});
  player.cast(target,0);
  let state;
  for(let at=0;at<=ms;at+=1000/60)state=player.advance(at);
  const {bodies,trails,impacts}=state,live=prepareLiveScene(stage.recipe);
  return (figures,size={width,height})=>live({bodies,trails,impacts},{...size,planesOnly:true,...(figures&&{figures})});
}
const standing=(dy=0)=>{const {x,y,box}=targetFigure({...target,groundY:target.groundY+dy},false);return {x,y,box};};
const filled=front=>front.color.reduce((n,c)=>n+Number(c>>>24>0),0);
// The dummy as field.js draws it, without a canvas.
function silhouette(point){
  const cells=[];
  targetFigure(point,false).draw({fillRect(x,y,w,h){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)cells.push(j*width+i);}});
  return [...new Set(cells)];
}
const body=silhouette(target);
const hidden=(front)=>body.reduce((n,i)=>{
  const x=i%width-front.ox,y=Math.floor(i/width)-front.oy;
  return n+(front.color[y*front.w+x]>>>24)/255;
},0)/body.length;

test('figures never change the scene itself, and are left out unless asked for',()=>{
  for(const angle of [null,0,45,90])for(const ms of [420,1000,1750]){
    const draw=moment(skill({angle}),ms),plain=draw(),asked=draw([standing()]);
    assert.ok(!('fronts' in plain));
    assert.deepEqual(asked.frame,plain.frame);
    assert.equal(asked.fronts.length,1);
    if(angle===null)assert.equal(asked.fronts[0],null);
  }
  const draw=moment(skill(),1000);
  for(const figures of [{},[{x:1,y:1}],[{...standing(),x:NaN}],[{...standing(),box:{x:0,y:0,width:0,height:4}}],Array(9).fill(standing())])
    assert.throws(()=>draw(figures),/Invalid figures/);
});

test('the nearer somebody stands, the less of the spikes is in front',()=>{
  for(const angle of [0,30,60,90]){
    // Keep the cells and move only the ground line.
    const draw=moment(skill({angle,effects:[ICE]}),1000);
    const amounts=[-80,-14,-8,-3,0,3,8,80].map(dy=>filled(draw([standing(dy)]).fronts[0]));
    assert.deepEqual(amounts,[...amounts].sort((a,b)=>b-a),angle+'°');
    assert.ok(amounts[0]>0&&amounts.at(-1)===0);
  }
});

test('spikes that burst out under somebody leave the body in sight',()=>{
  for(const seed of [5,53,207,340,991])for(const angle of [0,15,45,80]){
    const draw=moment(skill({seed,angle,effects:[ICE]}),1000),{frame,fronts:[front]}=draw([standing()]);
    const before=body.reduce((n,i)=>n+(frame.color[i]>>>24)/255,0)/body.length;
    assert.ok(before>.2,`${seed} ${angle}° ${before}`);
    assert.ok(hidden(front)<.15,`${seed} ${angle}° ${hidden(front)}`);
  }
  // The flying pieces do come forward.
  const broken=moment(skill({effects:[ICE]}),1750)([standing()]).fronts[0];
  assert.ok(hidden(broken)>.1&&hidden(broken)<.35);
});

test('what is in front is a part of the picture, with no light of its own',()=>{
  for(const ms of [420,1000,1600,1750]){
    const {frame,fronts:[front]}=moment(skill({effects:[ICE]}),ms)([standing(-6)]);
    for(let y=0;y<front.h;y++)for(let x=0;x<front.w;x++){
      const i=y*front.w+x,j=(y+front.oy)*width+x+front.ox;
      if(front.color[i]>>>24)assert.ok(frame.color[j]>>>24);
      for(const s of [0,8,16])assert.ok((front.light[i]>>>s&255)<=(frame.light[j]>>>s&255));
    }
  }
});

test('a ring lies under everybody and other effects stay in front',()=>{
  const ring=moment(skill({effects:['part-ring']}),330)([standing()]);
  assert.equal(filled(ring.fronts[0]),0);
  const flash=moment(skill({effects:['flash']}),330)([standing()]);
  assert.equal(flash.fronts[0],null);
  // A figure the spikes do not reach needs no picture of its own.
  const far={x:20,y:60,box:{x:5,y:20,width:30,height:40}};
  assert.equal(moment(skill(),1000)([far]).fronts[0],null);
  const both=moment(skill({effects:['part-ring','flash']}),330)([standing()]),{fronts:[front]}=both;
  const alone=moment(skill({effects:['flash']}),330)().frame;
  for(let y=0;y<front.h;y++)for(let x=0;x<front.w;x++){
    const i=y*front.w+x,j=(y+front.oy)*width+x+front.ox;
    assert.equal(front.color[i],alone.color[j]);
    assert.equal(front.light[i],alone.light[j]);
  }
});

test('a particle work keeps its place in front, though it has an angle of its own',()=>{
  const doc=skill({effects:['part-ring','flash'],edit:d=>{
    const source=addStageSource(d,{...createParticleLabDocument(),viewElevation:45});
    Object.assign(d.cues.at(-1),{effect:source.id,options:{}});
  }});
  const kinds=compileGuidedDocument(doc).recipe.assets.map(({project})=>groundKind(project));
  assert.deepEqual(kinds.filter(Boolean),['flat']);
  doc.cues.splice(-2,1);
  const {frame,fronts}=moment(doc,420)([standing()]);
  assert.ok(filled(frame)>0);
  assert.equal(fronts[0],null);
});

test('size, rotation and the smaller field keep the ground line of the spikes',()=>{
  // Turned on its side, the picture says nothing about the ground any more.
  const turned=moment(skill({effects:[ICE],edit:doc=>{doc.cues.at(-1).placement={scale:1,rotation:60,pivotX:0,pivotY:0};}}),1000);
  assert.equal(turned([standing()]).fronts[0],null);
  // Tilted by 10°, the wave passes 13 px under the feet of the dummy 75 px along it, and
  // as much above them the other way round.
  for(const scale of [.6,1,2])for(const rotation of [-10,0,10]){
    const draw=moment(skill({effects:[ICE],edit:doc=>{doc.cues.at(-1).placement={scale,rotation,pivotX:0,pivotY:0};}}),1000);
    const line=75*Math.tan(rotation*Math.PI/180);
    const [behind,on,before]=[-16,0,45].map(dy=>filled(draw([standing(line+dy)]).fronts[0]));
    assert.ok(behind>on&&on>=before&&before===0,`${scale} ${rotation}° ${[behind,on,before]}`);
  }
  const person=targetFigure(target,false),half=sceneFigure(person,.5);
  assert.deepEqual([half.x,half.y,half.box.width],[676,314,2*person.box.width]);
});

test('on the field only the cells of a figure change, and a blow still lights it up',()=>{
  const {frame,fronts}=moment(skill(),420)([standing()]);
  const owner=new Uint8Array(width*height);
  for(const i of body)owner[i]=1;
  const ground=new Uint8ClampedArray(width*height*4).fill(60),plain=ground.slice(),split=ground.slice();
  blendStage(plain,width,height,frame);
  blendStage(split,width,height,frame,{owner,fronts});
  let light=0,full=0;
  for(let i=0;i<width*height;i++){
    const cell=[0,1,2,3].map(k=>4*i+k);
    if(!owner[i]){assert.ok(cell.every(k=>split[k]===plain[k]));continue;}
    light+=split[4*i+1]-60;
    full+=plain[4*i+1]-60;
  }
  assert.ok(light>full*.4&&light<full*.95,`${light} of ${full}`);
  // Somebody who has walked out of the picture that was drawn is covered as before.
  const late=ground.slice();
  blendStage(late,width,height,frame,{owner,fronts:[{...fronts[0],ox:0,oy:0}]});
  assert.deepEqual(late,plain);
});
