import {validateGuidedDocument} from '../../src/core/guided-authoring.js';

// A layer keeps its group in `group`: a name, an id that the members share and the seed of this layer. The seed counts for the picture, so a
// layer that leaves its group keeps an entry of its own when its seed is not the one of the work. One layer alone is no group on the screen.

/** The groups that hold at least two layers, in the order of their first layer. */
export function groupsOf(doc){
  const groups=new Map();
  for(const cue of doc.cues)if(cue.group){
    const {id,name}=cue.group;
    if(!groups.has(id))groups.set(id,{id,name,ids:[]});
    groups.get(id).ids.push(cue.id);
  }
  return [...groups.values()].filter(group=>group.ids.length>1);
}
/** As long as the name of a group can be typed. */
export const GROUP_NAME=20;
const COLOURS=['#ffc573','#7fe0c0','#f7a3c9','#a9b8ff','#e3dd7c','#8fd3f5'];
/** The colour of a group on the timeline and among the nodes, by its place in `groupsOf`. */
export const groupColour=index=>COLOURS[index%COLOURS.length];
export const groupOf=(doc,cueId)=>groupsOf(doc).find(group=>group.ids.includes(cueId))??null;

function freeId(doc){
  let n=1;
  while(doc.cues.some(c=>c.group?.id==='batch-'+n))n++;
  return 'batch-'+n;
}
/** Takes one layer out of its group. Its picture stays the same. */
export function leaveGroup(doc,cue){
  if(!cue.group)return;
  if(cue.group.seed===doc.seed)delete cue.group;
  else cue.group={...cue.group,id:freeId(doc)};
}

/** Puts layers into one new group. Only `group` is written: no time, place, order, setting or seed changes. */
export function groupLayers(input,ids){
  const doc=structuredClone(input),chosen=doc.cues.filter(c=>ids.includes(c.id));
  if(doc.scene?.type!=='layers'||chosen.length<2)throw Error('묶을 레이어를 두 개 이상 선택하세요.');
  const held=groupsOf(doc),taken=held.find(group=>group.ids.some(id=>ids.includes(id)));
  if(taken)throw Error('「'+taken.name+'」 묶음에 든 레이어가 있습니다. 그 묶음을 먼저 해제한 뒤 묶어 주세요.');
  let n=1;
  while(held.some(group=>group.name==='묶음 '+n))n++;
  const id=freeId(doc),name='묶음 '+n;
  for(const cue of chosen)cue.group={id,name,seed:cue.group?.seed??doc.seed};
  return {document:validateGuidedDocument(doc),id,name};
}
/** Takes layers that are in no group into one. Of these layers too only `group` is written, and the others of the group stay as they are. */
export function enterGroup(input,id,ids){
  const doc=structuredClone(input),held=groupsOf(doc),group=held.find(g=>g.id===id),chosen=doc.cues.filter(c=>ids.includes(c.id));
  if(!group||doc.scene?.type!=='layers')throw Error('레이어를 넣을 묶음을 찾지 못했습니다.');
  if(!chosen.length||chosen.length!==ids.length)throw Error('묶음에 넣을 레이어를 선택하세요.');
  const taken=held.find(g=>g.ids.some(key=>ids.includes(key)));
  if(taken)throw Error('이미 「'+taken.name+'」 묶음에 든 레이어가 있습니다.');
  for(const cue of chosen)cue.group={id,name:group.name,seed:cue.group?.seed??doc.seed};
  return {document:validateGuidedDocument(doc),name:group.name,count:group.ids.length+chosen.length};
}
/** Another name for a group, on every layer of it. */
export function renameGroup(input,id,name){
  const doc=structuredClone(input),members=doc.cues.filter(c=>c.group?.id===id),wanted=name.normalize('NFC').trim().replace(/\s+/g,' ').slice(0,GROUP_NAME);
  if(!members.length)throw Error('이름을 바꿀 묶음을 선택하세요.');
  if(!wanted)throw Error('묶음 이름을 적어 주세요.');
  // Two groups with one name could not be told apart on the timeline.
  const others=groupsOf(doc).filter(group=>group.id!==id).map(group=>group.name);
  let free=wanted;
  for(let n=2;others.includes(free);n++)free=wanted+' '+n;
  for(const cue of members)cue.group.name=free;
  return {document:validateGuidedDocument(doc),name:free};
}
/** Dissolves whole groups. */
export function ungroupLayers(input,groupIds){
  const doc=structuredClone(input),members=doc.cues.filter(c=>groupIds.includes(c.group?.id));
  if(!members.length)throw Error('해제할 묶음을 선택하세요.');
  for(const cue of members)leaveGroup(doc,cue);
  return {document:validateGuidedDocument(doc),count:members.length};
}
