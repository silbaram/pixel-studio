import test from 'node:test';
import assert from 'node:assert/strict';
import {DOCK,LEAST,MOST,ZOOMS,cornered,fitZoom,inner,outer,stepZoom,wheelZoom} from '../studio/easy/graph-view.js';
import {CARD,HEAD,foldGroup,foldKey,layoutOf,placeNodes,seatsIn,wiresOf} from '../studio/easy/node-board.js';
import {FULL,dropLayer,joinGroup} from '../studio/easy/node-drop.js';
import {enterGroup,groupLayers,groupsOf} from '../studio/easy/layer-groups.js';
import {followLayer,linkLayer} from '../studio/easy/layer-links.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {addEffect,effectById,placeChoice} from '../studio/easy/easy-model.js';
import {compileGuidedDocument} from '../src/core/guided-authoring.js';

const same=(a,b)=>assert.deepEqual(a,b);
const name=cue=>effectById(cue.effect).label??cue.effect;
const bare=cues=>cues.map(({group,...c})=>c);
/** A flight of two and an impact of two in groups, and three layers in none: one of them on the hit, one that follows. */
function fireball(){
  let doc=createLayerDocument();
  for(const effect of ['part-trail','kit-fire-ball','kit-fire-grain','kit-stone-facet','kit-smoke-grain','kit-spark-ember','kit-smoke-curl'])doc=addEffect(doc,effect,'impact').document;
  const [tail,ball,boom,stone,smoke,ember,curl]=doc.cues.map(c=>c.id);
  for(const [id,key] of [[ball,'flight'],[tail,'flight'],[boom,'hit'],[stone,'hit'],[smoke,'hit']])doc=linkLayer(doc,id,key);
  for(const [id,body] of [[tail,ball],[smoke,stone]])doc=followLayer(doc,id,body).document;
  const one=groupLayers(doc,[tail,ball]),two=groupLayers(one.document,[boom,stone]);
  return {doc:two.document,flight:one.id,burst:two.id,ids:{tail,ball,boom,stone,smoke,ember,curl}};
}
const boxes=doc=>layoutOf(doc).cards.map(c=>({...c,...CARD}));
const lapping=list=>list.some((a,i)=>list.slice(i+1).some(b=>Math.abs(a.x-b.x)<CARD.width&&Math.abs(a.y-b.y)<CARD.height));

test('the buttons go through the sizes and the wheel through all between them',()=>{
  let zoom=1;const up=[],down=[];
  while(zoom<MOST)up.push(zoom=stepZoom(zoom,1));
  while(zoom>LEAST)down.push(zoom=stepZoom(zoom,-1));
  same(up,ZOOMS.filter(z=>z>1));same(down,ZOOMS.slice(0,-1).reverse());
  same([stepZoom(MOST,1),stepZoom(LEAST,-1),stepZoom(.69,1),stepZoom(.69,-1)],[MOST,LEAST,.8,.65]);
  // As many notches back as forth end where they began, whatever a notch is worth to the mouse.
  for(const [deltaY,deltaMode] of [[100,0],[3,1],[1,2]])assert.ok(Math.abs(wheelZoom(wheelZoom(1,{deltaY,deltaMode}),{deltaY:-deltaY,deltaMode})-1)<1e-9);
  assert.ok(wheelZoom(1,{deltaY:-100})>1.1&&wheelZoom(1,{deltaY:100})<.9);
  assert.ok(Math.abs(wheelZoom(1,{deltaY:-2})-1.02)<.001,'a touchpad goes on in small steps');
  same([wheelZoom(MOST,{deltaY:-100}),wheelZoom(LEAST,{deltaY:100})],[MOST,LEAST]);
  for(const z of ZOOMS)for(const x of [0,DOCK,176,900])assert.ok(Math.abs(inner(outer(x,z),z)-x)<1e-9);
  assert.ok(ZOOMS.every(z=>outer(DOCK,z)===DOCK),'the moments are where they were');
});

test('all nodes at once: never larger than usual, and none under the map',()=>{
  const field={width:668,height:282},map={width:160,height:104};
  const grid=(columns,rows)=>Array.from({length:columns*rows},(_,i)=>({x:176+240*(i%columns),y:32+56*Math.floor(i/columns),...CARD}));
  const size=list=>({width:Math.max(...list.map(b=>b.x+b.width))+20,height:Math.max(...list.map(b=>b.y+b.height))+12});
  assert.equal(fitZoom(grid(1,2),size(grid(1,2)),field,map),1);
  for(const [columns,rows] of [[3,4],[1,12],[2,8],[4,4],[5,1]]){
    const list=grid(columns,rows),all=size(list),zoom=fitZoom(list,all,field,map);
    assert.ok(outer(all.width,zoom)<=field.width&&all.height*zoom<=field.height,[columns,rows].join());
    assert.ok(!cornered(list,zoom,field.width,field.height,map));
    assert.ok(fitZoom(list,all,field)>=zoom,'without the map there is as much room or more');
  }
  const wide=[{x:3000,y:2000,...CARD}];
  assert.equal(fitZoom(wide,size(wide),field,map),LEAST);
});

test('a group takes a new layer without another one being touched, open or folded',()=>{
  const {doc,burst,flight}=fireball(),make=effect=>d=>placeChoice(d,{type:'add',stage:'impact'},{effect,changes:{}}),copy=structuredClone(doc);
  const drop=(d,group,effect='kit-spark-ember')=>dropLayer(d,make(effect),{group},name);
  for(const id of [flight,burst])for(const shut of [false,true])for(const free of [false,true]){
    let base=free?placeNodes(doc,{'kit-smoke-curl-1':{x:480,y:40}}):doc;
    if(shut)base=foldGroup(base,id,true);
    const {document,cueId,text}=drop(base,id),fresh=document.cues.at(-1),own=groupsOf(base).find(g=>g.id===id),members=base.cues.filter(c=>own.ids.includes(c.id));
    same(document.cues.slice(0,-1),base.cues);same(document.beats,base.beats);
    same([fresh.id,fresh.group,fresh.delay,fresh.link,fresh.follow],[cueId,{id,name:own.name,seed:doc.seed},Math.min(...members.map(c=>c.delay)),undefined,undefined]);
    same(document.board?.folded,base.board?.folded);
    same(Object.entries(base.board?.nodes??{}).map(([k,at])=>[k,document.board.nodes[k]]),Object.entries(base.board?.nodes??{}));
    assert.equal(!!document.board?.nodes,free);
    assert.ok(!lapping(boxes(document)));
    assert.match(text,new RegExp('「'+own.name+'」 묶음에 추가 · 레이어 2개 → 3개 · .*연결 안 함'));
    const seen=layoutOf(document),{length}=seen.groups.find(g=>g.id===id).ids;
    same([length,seen.cards.some(c=>c.key===foldKey(id))],[3,shut]);
    // What the folded node says of its connections is as before.
    if(shut)same(wiresOf(document,seen).filter(w=>w.to===foldKey(id)).map(w=>w.ids),wiresOf(base,layoutOf(base)).filter(w=>w.to===foldKey(id)).map(w=>w.ids));
    compileGuidedDocument(document);
  }
  same(doc,copy);
  assert.match(dropLayer(doc,make('kit-spark-ember'),{id:'kit-stone-facet-1'},name).text,/따라가게 합니다.*묶음에는 넣지 않습니다/);
  let full=doc;
  while(full.cues.length<16)full=addEffect(full,'kit-spark-ember','impact').document;
  same(drop(full,burst),{refusal:FULL});
  same(Object.keys(drop(doc,'batch-9')),['refusal']);
  same(dropLayer(doc,()=>{throw Error('재료를 읽지 못했습니다.');},{group:burst},name),{refusal:'재료를 읽지 못했습니다.'});
  // A group that begins later than the material can be put off takes it as little as the hit does.
  const late=structuredClone(doc);
  for(const cue of late.cues)if(cue.group?.id===burst)delete cue.link,cue.delay=3;
  const early=dropLayer(late,d=>{const made=make('kit-spark-ember')(d);return made;},{group:burst},name);
  assert.ok(early.document?early.document.cues.at(-1).delay===3:/늦출 수 있어/.test(early.refusal));
});

test('nodes of the work go into a group with everything they have',()=>{
  const {doc,burst,flight,ids}=fireball(),copy=structuredClone(doc);
  const one=joinGroup(doc,burst,[ids.smoke],name),two=joinGroup(doc,burst,[ids.ember,ids.curl],name);
  for(const [{document,text},moved] of [[one,[ids.smoke]],[two,[ids.ember,ids.curl]]]){
    same(bare(document.cues),bare(doc.cues));
    same(document.cues.map(c=>c.group??null),doc.cues.map(c=>moved.includes(c.id)?{id:burst,name:'묶음 2',seed:doc.seed}:c.group??null));
    assert.equal(document.board,undefined);same(document.beats,doc.beats);
    assert.match(text,new RegExp('묶음에 넣기 · 레이어 2개 → '+(2+moved.length)+'개 · 시간·위치·연결은 그대로'));
  }
  assert.match(two.text,/^노드 2개를/);
  // The picture is the same: a seed of its own goes along.
  const own=structuredClone(doc);own.cues[4].group={id:'batch-7',name:'묶음 7',seed:99};
  same(joinGroup(own,burst,[ids.smoke],name).document.cues[4].group,{id:burst,name:'묶음 2',seed:99});
  // Folded and with places of its own.
  const free=foldGroup(placeNodes(doc,{[ids.ember]:{x:720,y:200}}),burst,true),{document}=joinGroup(free,burst,[ids.ember],name);
  same(document.board.folded,[burst]);
  for(const id of Object.values(ids))if(id!==ids.ember)same(document.board.nodes[id],free.board.nodes[id]);
  assert.ok(!lapping(boxes(document))&&layoutOf(document).groups.find(g=>g.id===burst).ids.length===3);
  // Folded, the group counts the connections of the new one, and what was between them is no longer outside.
  const outside=d=>wiresOf(d,layoutOf(d)).filter(w=>[w.from,w.to].includes(foldKey(burst))).map(w=>[w.kind,w.ids.length]);
  same(outside(foldGroup(doc,burst,true)),[['time',2],['place',1]]);same(outside(foldGroup(one.document,burst,true)),[['time',3]]);
  // Nobody is taken from another group or put in twice, and there are no groups in groups.
  const no=(group,list,words)=>{const r=joinGroup(doc,group,list,name);same(Object.keys(r),['refusal']);assert.match(r.refusal,words);};
  no(burst,[ids.tail],/「묶음 1」 묶음에 있습니다/);no(burst,[ids.boom,ids.ember],/이미 「묶음 2」 묶음에 있습니다/);
  no(burst,[ids.ember,ids.tail],/「묶음 1」 묶음에 있습니다/);no(flight,[ids.boom,ids.stone],/묶음끼리는 합칠 수 없습니다/);
  no('batch-9',[ids.ember],/찾지 못했습니다/);
  assert.throws(()=>enterGroup(doc,burst,[]),/선택하세요/);assert.throws(()=>enterGroup(doc,burst,['none']),/선택하세요/);assert.throws(()=>enterGroup(doc,burst,[ids.ball]),/이미 「묶음 1」/);
  same(doc,copy);
});

test('a new member stands under its group, or beside it where others are in the way',()=>{
  const {doc,burst,ids}=fireball(),lay=places=>placeNodes(doc,Object.fromEntries(Object.entries(places).map(([k,[x,y]])=>[ids[k],{x,y}])));
  const apart={tail:[960,40],ball:[960,96],smoke:[960,240],ember:[960,296],curl:[960,352]};
  const seat=(places,...more)=>Object.values(seatsIn(lay({...apart,...places}),burst,more)).map(p=>[p.x,p.y]);
  same(seat({boom:[0,24],stone:[0,80]},'x'),[[0,136]]);
  same(seat({boom:[0,24],stone:[0,80]},'x','y'),[[0,136],[0,192]]);
  same(seat({boom:[0,24],stone:[240,24]},'x','y'),[[0,80],[240,80]]);
  same(seat({boom:[0,24],stone:[0,80],smoke:[0,140]},'x'),[[240,24]]);
  same(seat({boom:[0,24],stone:[0,80],smoke:[0,188]},'x'),[[240,24]],'its frame would touch the one below');
  // Between others it takes the place where at least no node lies on another.
  const [[x,y]]=seat({boom:[0,24],stone:[0,80],smoke:[0,140],ember:[240,24],curl:[240,200]},'x');
  assert.ok([[0,24],[0,80],[0,140],[240,24],[240,200]].every(([a,b])=>Math.abs(a-x)>=CARD.width||Math.abs(b-y)>=CARD.height));
  assert.ok(y>=HEAD);
});
