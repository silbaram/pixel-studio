import test from 'node:test';
import assert from 'node:assert/strict';
import {CARD,HEAD,arrangeNodes,bareWork,foldGroup,foldKey,freeSpot,isFree,lanesOf,layoutOf,placeAround,placeNodes,settleBoard,shifted,wayOf,wiresOf} from '../studio/easy/node-board.js';
import {FULL,dropLayer} from '../studio/easy/node-drop.js';
import {GROUP_NAME,groupLayers,groupsOf,renameGroup,ungroupLayers} from '../studio/easy/layer-groups.js';
import {followLayer,linkLayer} from '../studio/easy/layer-links.js';
import {copyLayers,editLayers,pasteLayers} from '../studio/easy/layer-batch.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {addEffect,createStarterSkill,effectById,placeChoice,withoutRoom} from '../studio/easy/easy-model.js';
import {compileGuidedDocument,parseGuidedDocument,serializeGuidedDocument,validateGuidedDocument} from '../src/core/guided-authoring.js';

const same=(a,b)=>assert.deepEqual(a,b);
const name=cue=>effectById(cue.effect).label??cue.effect;
function work(...effects){
  let doc=createLayerDocument();
  for(const effect of effects)doc=addEffect(doc,effect,'impact').document;
  return doc;
}
const spots=doc=>Object.fromEntries([...layoutOf(doc).places].map(([id,{x,y}])=>[id,[x,y]]));
/** Eight layers with the connections of a fireball: a flight with a tail, three on the hit, one of which follows another. */
function fireball(){
  let doc=work('part-trail','kit-fire-ball','kit-fire-grain','kit-stone-facet','kit-smoke-grain','kit-spark-ember');
  const [tail,ball,boom,stone,smoke]=doc.cues.map(c=>c.id);
  for(const [id,key] of [[ball,'flight'],[tail,'flight'],[boom,'hit'],[stone,'hit'],[smoke,'hit']])doc=linkLayer(doc,id,key);
  for(const [id,body] of [[tail,ball],[smoke,stone]])doc=followLayer(doc,id,body).document;
  return doc;
}
const lapping=doc=>{const {cards}=layoutOf(doc);return cards.flatMap((a,i)=>cards.slice(i+1).filter(b=>Math.abs(a.x-b.x)<CARD.width&&Math.abs(a.y-b.y)<CARD.height).map(b=>[a.key,b.key]));};

test('a work that nobody arranged has its nodes in one column and no word about them in its file',()=>{
  const doc=fireball(),ids=doc.cues.map(c=>c.id);
  assert.equal(isFree(doc),false);
  same(Object.values(spots(doc)),ids.map((_,i)=>[0,i*56]));
  same(settleBoard(doc),doc);same(arrangeNodes(doc),doc);
  assert.equal(serializeGuidedDocument(doc).includes('board'),false);
  // A group stands together where its first layer is, with a line for its name.
  const {document,id}=groupLayers(doc,[ids[1],ids[4]]);
  same(spots(document),{[ids[0]]:[0,0],[ids[1]]:[0,56+HEAD],[ids[4]]:[0,112+HEAD],[ids[2]]:[0,168+HEAD+8],[ids[3]]:[0,224+HEAD+8],[ids[5]]:[0,280+HEAD+8]});
  const shut=foldGroup(document,id,true);
  same(layoutOf(shut).cards.map(c=>[c.key,c.y]),[[ids[0],0],[ids[2],112],[ids[3],168],[ids[5],224],[foldKey(id),56]]);
  same([lapping(doc),lapping(document),lapping(shut)],[[],[],[]]);
  same(foldGroup(shut,id,false),document);
});

test('the first node that is moved leaves all the others where they are, and the work is the same but for that',()=>{
  const doc=fireball(),[tail,ball,boom]=doc.cues.map(c=>c.id),before=spots(doc);
  const to=shifted(doc,[boom],243,-109),moved=placeNodes(doc,to);
  same(to,{[boom]:{x:240,y:0}});
  same(spots(moved),{...before,[boom]:[240,0]});
  assert.equal(bareWork(moved),bareWork(doc));same(Object.keys(moved),[...Object.keys(doc),'board']);
  same(parseGuidedDocument(serializeGuidedDocument(moved)),moved);
  // Nodes that are moved together keep their distances, and none of them leaves the field.
  same(shifted(moved,[tail,boom],-500,31),{[tail]:{x:0,y:32},[boom]:{x:240,y:32}});
  same(shifted(moved,[tail,ball],99999,99999)[tail],{x:4000,y:4000-56});
  const back=arrangeNodes(moved);
  same(back,doc);same(settleBoard(moved),moved);
});

test('what the picture is made of does not know where the nodes stand or what is folded',()=>{
  const doc=fireball(),ids=doc.cues.map(c=>c.id),{document,id}=groupLayers(doc,ids.slice(2,5));
  const laid=foldGroup(placeNodes(document,{[ids[0]]:{x:800,y:1200},[ids[5]]:{x:0,y:0}}),id,true);
  const [now,before]=[laid,document].map(d=>{const {recipe,scenario,handoff:{guidedDocument,...handoff}}=compileGuidedDocument(d);return {recipe,scenario,handoff,guidedDocument};});
  same({...now,guidedDocument:null},{...before,guidedDocument:null});
  // The editable work that goes into a package is the only one that has them.
  same(now.guidedDocument,laid);
  // The file for older versions goes without it: they would not open it.
  assert.equal('board' in withoutRoom(laid),false);
});

test('a folded group is one node at its corner, and open again every node is where it was',()=>{
  let {document:doc,id}=groupLayers(fireball(),['kit-fire-grain-1','kit-stone-facet-1','kit-smoke-grain-1']);
  doc=placeNodes(doc,{'kit-fire-grain-1':{x:240,y:40},'kit-stone-facet-1':{x:480,y:96},'kit-smoke-grain-1':{x:240,y:160}});
  const shut=foldGroup(doc,id,true),{cards,groups:[group],holder}=layoutOf(shut);
  same(cards.map(c=>c.key),['part-trail-1','kit-fire-ball-1','kit-spark-ember-1',foldKey(id)]);
  same(cards.at(-1),{key:foldKey(id),x:240,y:40});
  same([group.x,group.y,group.width,group.height,group.folded],[240,40,240+CARD.width,120+CARD.height,true]);
  assert.equal(holder('kit-smoke-grain-1'),foldKey(id));
  same(foldGroup(shut,id,false),doc);
  // Moved as one node, all of it has moved.
  const away=foldGroup(placeNodes(shut,shifted(shut,group.ids,-80,16)),id,false);
  same(['kit-fire-grain-1','kit-stone-facet-1','kit-smoke-grain-1'].map(k=>spots(away)[k]),[[160,56],[400,112],[160,176]]);
  // The name of an open group keeps its line at the upper edge.
  assert.equal(shifted(doc,group.ids,0,-500)['kit-fire-grain-1'].y,HEAD);
  same(ungroupLayers(doc,[id]).document.board,doc.board);
  assert.equal(settleBoard(ungroupLayers(foldGroup(arrangeNodes(doc),id,true),[id]).document).board,undefined);
});

test('outside of a folded group its connections are counted, and those inside are not seen',()=>{
  const doc=fireball(),{document,id}=groupLayers(doc,['part-trail-1','kit-stone-facet-1','kit-smoke-grain-1']),key=foldKey(id);
  const seen=d=>wiresOf(d,layoutOf(d)).map(w=>[w.kind,w.from,w.to,w.ids.length]).sort();
  same(seen(document),seen(doc));
  assert.equal(seen(doc).length,7);
  same(seen(foldGroup(document,id,true)),[['place','kit-fire-ball-1',key,1],['time','flight',key,1],['time','flight','kit-fire-ball-1',1],['time','hit',key,2],['time','hit','kit-fire-grain-1',1]].sort());
});

test('a change of the layers takes the places along',()=>{
  const doc=placeNodes(fireball(),{'kit-fire-ball-1':{x:240,y:0},'kit-spark-ember-1':{x:240,y:200}}),was=spots(doc);
  const added=settleBoard(addEffect(doc,'kit-glint-mote','impact').document),fresh=added.cues.at(-1).id;
  // A new one stands under the one before it.
  same(spots(added),{...was,[fresh]:[240,256]});same(lapping(added),[]);
  const less=settleBoard(editLayers(added,['kit-fire-ball-1','kit-stone-facet-1'],'delete'));
  assert.equal(Object.keys(less.board.nodes).length,less.cues.length);
  for(const c of less.cues)same(less.board.nodes[c.id],added.board.nodes[c.id]);
  const all=settleBoard(pasteLayers(added,copyLayers(added,['part-trail-1','kit-fire-grain-1'])).document);
  same(all.cues.length,9);same(lapping(all),[]);
  for(const [id,at] of Object.entries(spots(added)))same(spots(all)[id],at);
  const none=settleBoard({...added,cues:[]});
  assert.equal(none.board,undefined);
  same(freeSpot([{x:0,y:0},{x:0,y:56},{x:300,y:112}],{x:0,y:0}),{x:0,y:112});
  same(placeAround(-50,9999),{x:0,y:4000});same(placeAround(500,100),{x:400,y:80});
});

test('a file with places that are none is refused',()=>{
  const doc=fireball(),bad=[null,{},[],{nodes:[]},{nodes:{a:[1]}},{nodes:{a:[1,2.5]}},{nodes:{a:[-8,0]}},{nodes:{a:[0,4008]}},{nodes:{'../a':[0,0]}},{folded:'a'},{folded:['a','a']},{folded:[1]},{other:1},
    {nodes:Object.fromEntries(Array.from({length:65},(_,i)=>['n'+i,[0,0]]))}];
  for(const board of bad)assert.throws(()=>validateGuidedDocument({...doc,board}),undefined,JSON.stringify(board));
  // Places of layers that are gone do no harm: the next change leaves them out.
  const stale=validateGuidedDocument({...doc,board:{nodes:{gone:[0,0],'part-trail-1':[80,8]},folded:['gone']}});
  same(Object.keys(settleBoard(stale).board),['nodes']);assert.equal('gone' in settleBoard(stale).board.nodes,false);same(spots(stale)['part-trail-1'],[80,8]);
  assert.throws(()=>validateGuidedDocument({...createStarterSkill(),board:{folded:['a']}}),/자유 레이어/);
});

test('lines go round the nodes in their way, and never lie on each other beside them',()=>{
  const cards=[{key:'a',x:176,y:8},{key:'b',x:176,y:64},{key:'c',x:416,y:8},{key:'d',x:416,y:64}];
  const through=(points,skip)=>points.slice(1).some(([x,y],i)=>{const [a,b]=points[i];return a!==undefined&&cards.some(c=>!skip.includes(c.key)&&Math.max(a,x)>c.x&&Math.min(a,x)<c.x+CARD.width&&Math.max(b,y)>c.y&&Math.min(b,y)<c.y+CARD.height);});
  for(const [key,x,y] of [['c',416,32],['d',416,88]]){
    const way=wayOf([137,40],150,[x-14,y],cards,true);
    assert.equal(through(way,[]),false,key+' '+JSON.stringify(way));
    same([way[0],way.at(-1)],[[137,40],[x-14,y]]);
  }
  // Nothing in between: straight over, along the lane and on.
  same(wayOf([137,40],150,[162,32],cards,true),[[137,40],[150,40],[150,32],[162,32]]);
  same(wayOf([391,43],642,[638,77],cards)[0],[391,43]);
  assert.equal(through(wayOf([391,43],642,[638,77],cards),[]),false);
  const doc=work(...Array(9).fill('kit-spark-ember')),id=i=>doc.cues[i].id,follow=(i,b)=>{doc.cues[i].follow=id(b);};
  follow(0,1);follow(2,1);follow(4,3);follow(8,5);follow(7,6);
  const layout=layoutOf(doc),wires=wiresOf(doc,layout),lanes=lanesOf(wires,layout.cards);
  same([lanes.get(id(1)),lanes.get(id(3)),lanes.get(id(6))],Array(3).fill(CARD.width+18));assert.ok(lanes.get(id(5))>=CARD.width+18+12);
});

test('a material that is dropped is one new layer, or a reason and nothing at all',()=>{
  const make=(effect,changes={})=>doc=>placeChoice(doc,{type:'add',stage:'impact'},{effect,changes}),smoke=make('kit-smoke-grain');
  const doc=fireball(),copy=structuredClone(doc),{launch,hit}=doc.beats,drop=(to,d=doc,m=smoke)=>dropLayer(d,m,to,name),last=r=>r.document.cues.find(c=>c.id===r.cueId);
  const spot=drop({at:{x:480,y:40}});
  same(layoutOf(spot.document).places.get(spot.cueId),{x:480,y:40});
  same(spot.document.cues.slice(0,-1),doc.cues);assert.equal(last(spot).link,undefined);assert.match(spot.text,/연결 안 함/);
  assert.match(drop({at:{x:0,y:0},near:'비행'}).text,/「비행」에 넣으려면 묶음 제목에 놓으세요/);
  for(const [key,at] of [['launch',launch],['flight',launch],['hit',hit]]){
    const done=drop({key}),cue=last(done);
    same([cue.link,cue.delay],[key,at]);same(done.document.cues.slice(0,-1),doc.cues);same(done.document.beats,doc.beats);
    assert.equal(done.document.board,undefined,'a column stays a column');
    assert.match(done.text,/추가하고/);
  }
  assert.ok(Math.abs(last(drop({key:'flight'})).duration-(hit-launch))<1e-9);
  const tail=drop({id:'kit-fire-ball-1'}),body=doc.cues[1];
  same([last(tail).follow,last(tail).delay,last(tail).offsetX,last(tail).offsetY],[body.id,body.delay,0,0]);
  // With places of its own a work gets the new node beside what it was dropped on.
  const free=placeNodes(doc,{[body.id]:{x:640,y:0}});
  same(layoutOf(drop({id:body.id},free).document).places.get(tail.cueId),{x:640,y:56});
  // Without moments the text says which there will be.
  const bare=work('kit-fire-ball'),first=drop({key:'hit'},bare);
  same(first.document.beats,{launch:0,hit:24/30});assert.match(first.text,/기준을 새로 정합니다: 발사 0장, 충돌 24장/);
  same(first.document.cues[0],bare.cues[0]);
  // What the rules do not allow is said, and there is no document.
  const full=work(...Array(16).fill('kit-spark-ember')),reason=(to,d,m)=>{const r=drop(to,d,m);assert.equal(r.document,undefined);return r.refusal;};
  assert.equal(reason({at:{x:0,y:0}},full),FULL);
  assert.match(reason({group:'batch-1'}),/묶음을 찾지 못했습니다/);
  assert.match(reason({key:'flight'},doc,make('pixelfx-explosions-dirt-explosion')),/길이가 정해져/);
  assert.match(reason({id:'part-trail-1'}),/본체/);
  assert.match(reason(null),/빈 곳/);
  assert.equal(reason({at:{x:0,y:0}},doc,()=>{throw Error('재료를 읽지 못했습니다.');}),'재료를 읽지 못했습니다.');
  same(doc,copy);
});

test('a group takes another name on all of its layers, and no two groups the same',()=>{
  let {document:doc,id}=groupLayers(fireball(),['part-trail-1','kit-fire-ball-1']);
  const two=groupLayers(doc,['kit-fire-grain-1','kit-stone-facet-1']);
  const named=renameGroup(two.document,id,'  비행   꼬리 ');
  same(groupsOf(named.document).map(g=>g.name),['비행 꼬리','묶음 2']);
  same(named.document.cues.map(({group,...c})=>c),doc.cues.map(({group,...c})=>c));
  same(named.document.cues.map(c=>c.group?.seed),two.document.cues.map(c=>c.group?.seed));
  assert.equal(renameGroup(named.document,two.id,'비행 꼬리').name,'비행 꼬리 2');
  assert.equal(renameGroup(doc,id,'가'.repeat(50)).name.length,GROUP_NAME);
  assert.throws(()=>renameGroup(doc,id,'   '),/이름을 적어/);assert.throws(()=>renameGroup(doc,'none','비행'),/선택하세요/);
});
