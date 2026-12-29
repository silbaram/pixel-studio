import test from 'node:test';
import assert from 'node:assert/strict';
import {MOMENTS,wireOf} from '../studio/easy/link-graph.js';
import {LINKS,followLayer,linkLayer,moveBeats} from '../studio/easy/layer-links.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {addEffect,effectById} from '../studio/easy/easy-model.js';
import {validateGuidedDocument} from '../src/core/guided-authoring.js';

const name=cue=>effectById(cue.effect).label??cue.effect;
function work(...effects){
  let doc=createLayerDocument();
  for(const effect of effects)doc=addEffect(doc,effect,'impact').document;
  return doc;
}
const same=(a,b)=>assert.deepEqual(a,b);

test('the nodes stand for the moments that a layer can keep to, in the order of a skill',()=>{
  same([...MOMENTS].sort(),[...LINKS].sort());
  same(MOMENTS,['launch','flight','hit']);
});

test('a wire means the same from either end, and only what the rules of the links allow',()=>{
  const doc=work('part-trail','kit-fire-ball','kit-fire-grain','pixelfx-explosions-dirt-explosion'),[tail,ball,boom,done]=doc.cues.map(c=>c.id);
  const before=structuredClone(doc),wire=(from,to)=>wireOf(doc,name,from,to);
  for(const key of MOMENTS){
    const {kind,id,value}=wire({key},{id:ball});
    same([kind,id,value],['time',ball,key]);
    same(wire({key},{id:ball}),wire({time:ball},{key}));
    // Whatever the wire says goes through.
    assert.equal(linkLayer(doc,ball,key).cues[1].link,key);
  }
  same(wire({in:tail},{id:ball}),wire({out:ball},{id:tail}));
  const place=wire({in:tail},{id:ball});
  same([place.kind,place.id,place.value],['place',tail,ball]);
  assert.match(place.text,/불꽃 꼬리|잔상/);
  // A finished effect has a length of its own.
  assert.match(wire({key:'flight'},{id:done}).refusal,/길이가 정해져/);
  assert.match(wire({time:done},{key:'flight'}).refusal,/길이가 정해져/);
  assert.equal(wire({key:'hit'},{id:done}).refusal,undefined);
  // Ends that do not belong together say where they do.
  assert.match(wire({time:tail},{id:ball}).refusal,/발사, 비행, 충돌/);
  assert.match(wire({key:'hit'},{key:'launch'}).refusal,/레이어 노드/);
  assert.match(wire({in:tail},{key:'hit'}).refusal,/다른 레이어 노드/);
  assert.match(wire({out:ball},{key:'hit'}).refusal,/다른 레이어 노드/);
  for(const from of [{key:'hit'},{time:tail},{in:tail},{out:ball}])assert.match(wire(from,{group:'batch-1'}).refusal,/접힌 묶음입니다/);
  // Back where it began, or on an empty spot with nothing to let go of, it is nothing.
  for(const [from,to] of [[{in:tail},{id:tail}],[{time:tail},{id:tail}],[{key:'hit'},{key:'hit'}],[{key:'hit'},{}],[{out:ball},{}],[{time:tail},{}],[{in:tail},{}]])assert.equal(wire(from,to),null);
  same(doc,before);
});

test('an end that has a connection takes another one or lets go, and never makes a circle',()=>{
  let doc=work('part-trail','kit-fire-ball','kit-fire-grain');
  const [tail,ball,boom]=doc.cues.map(c=>c.id);
  doc=linkLayer(doc,ball,'flight');
  doc=followLayer(doc,tail,ball).document;
  const wire=(from,to)=>wireOf(doc,name,from,to);
  same([wire({time:ball},{}).kind,wire({time:ball},{}).value],['time','']);
  same([wire({in:tail},{}).kind,wire({in:tail},{}).value],['place','']);
  assert.equal(wire({key:'flight'},{id:ball}).same,true);
  assert.equal(wire({out:ball},{id:tail}).same,true);
  assert.equal(wire({time:ball},{key:'hit'}).value,'hit');
  assert.equal(wire({in:tail},{id:boom}).value,boom);
  // The ball would follow what follows it, and the explosion something that follows itself.
  assert.match(wire({in:ball},{id:tail}).refusal,/따라가는 레이어가 있어/);
  assert.match(wire({in:ball},{id:boom}).refusal,/따라가는 레이어가 있어/);
  assert.match(wire({in:boom},{id:tail}).refusal,/그 본체를/);
  assert.match(wire({out:tail},{id:boom}).refusal,/그 본체를/);
  for(const [id,body] of [[ball,tail],[ball,boom],[boom,tail],[boom,boom]])assert.throws(()=>followLayer(doc,id,body));
  // The gap that a wire speaks of is the one that the layer gets.
  doc.cues[2].delay=1;doc=validateGuidedDocument(doc);
  assert.match(wire({key:'launch'},{id:boom}).text,/발사 \+30장/);
  assert.equal(moveBeats(linkLayer(doc,boom,'launch'),'launch',3).patches.has(boom),true);
});
