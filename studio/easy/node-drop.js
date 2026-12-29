import {cueDurationLimit,guidedEffect,validateGuidedDocument} from '../../src/core/guided-authoring.js';
import {FPS,bothText,frameText,frameTime} from './frame-time.js';
import {followRefusal,linkLayer,linkNames,linkRefusal} from './layer-links.js';
import {enterGroup,groupsOf} from './layer-groups.js';
import {freeSpot,isFree,layoutOf,placeNodes,seatsIn} from './node-board.js';
import {josa} from '../josa.js';

export const LAYER_LIMIT=16,FULL='레이어가 '+LAYER_LIMIT+'개라 더 추가할 수 없습니다. 쓰지 않는 레이어를 지운 뒤 놓으세요.';
/** The hit of a work that has no moments yet, when its first layer is put on the hit: a flight of this many pictures lies before it. */
const FIRST_FLIGHT=24;

/**
 * What putting a new layer down in the node view does: {document, cueId, text} or {refusal}. `make` gives the work with the layer in it. It goes to
 * an empty spot {at} (`near` the name of a group whose frame is there), a moment {key}, another layer {id} or a {group}, open or folded. Nothing is
 * written here: what the text says is what is taken over, as one step.
 */
export function dropLayer(doc,make,to,name){
  if(doc.cues.length>=LAYER_LIMIT)return {refusal:FULL};
  if(!to)return {refusal:'노드 화면의 빈 곳이나 발사·비행·충돌, 묶음 제목, 레이어 노드에 놓으세요.'};
  const groups=groupsOf(doc),group=to.group&&groups.find(g=>g.id===to.group);
  if(to.group&&!group)return {refusal:'레이어를 넣을 묶음을 찾지 못했습니다.'};
  try{
    const {document:made,cueId}=make(doc),next=structuredClone(made),cue=next.cues.find(c=>c.id===cueId),spec=guidedEffect(next,cue.effect);
    const title=name(cue),added='「'+title+'」'+josa(title,'을')+' 추가',limit=spec.delayLimit??3,begin=(time,what)=>{
      if(time>limit+1e-9)throw Error('이 재료는 시작을 '+bothText(limit)+'까지만 늦출 수 있어 '+what+' '+frameText(time)+'에 놓을 수 없습니다.');
      cue.delay=time;
    };
    if(to.key){
      const refusal=linkRefusal(next,cueId,to.key);
      if(refusal)return {refusal};
      const first=!next.beats;
      if(first&&to.key==='hit')next.beats={launch:0,hit:frameTime(FIRST_FLIGHT)};
      if(next.beats){
        const {launch,hit}=next.beats;
        begin(to.key==='hit'?hit:launch,to.key==='hit'?'충돌':'발사');
        if(to.key==='flight'){
          const min=spec.minDuration??.05,max=cueDurationLimit(spec,cue),time=Math.round((hit-launch)*FPS)/FPS;
          if(time<min-1e-9||time>max+1e-9)return {refusal:'이 재료의 길이는 '+bothText(min)+'부터 '+bothText(max)+'까지라서 비행 '+frameText(time)+'에 맞출 수 없습니다.'};
          cue.duration=Math.max(min,Math.min(max,time));
        }
      }
      const document=linkLayer(next,cueId,to.key),own=document.cues.find(c=>c.id===cueId),{beats}=document;
      return {cueId,document,text:added+'하고 '+linkNames[to.key]+'에 연결 · '+(to.key==='flight'?frameText(own.delay)+'부터 '+frameText(own.delay+own.duration)+'까지':frameText(own.delay)+'에 시작')+
        (first?' · 기준을 새로 정합니다: 발사 '+frameText(beats.launch)+', 충돌 '+frameText(beats.hit):'')};
    }
    if(group){
      // With the first of the group, and connected to nothing: what the others keep to is their own.
      begin(Math.min(...doc.cues.filter(c=>group.ids.includes(c.id)).map(c=>c.delay)),'묶음의 시작');
      const fresh=next.cues.filter(c=>!doc.cues.some(old=>old.id===c.id)).map(c=>c.id),{document,count}=enterGroup(next,group.id,fresh);
      return {cueId,document:isFree(doc)?placeNodes(document,seatsIn(doc,group.id,fresh)):document,
        text:'「'+title+'」'+josa(title,'을')+' 「'+group.name+'」 묶음에 추가 · '+counted(group.ids.length,count)+' · '+frameText(cue.delay)+'에 시작, 연결 안 함'};
    }
    if(to.id){
      const refusal=followRefusal(next,cueId,to.id);
      if(refusal)return {refusal};
      const body=next.cues.find(c=>c.id===to.id);
      begin(body.delay,'본체의 시작');
      Object.assign(cue,{follow:to.id,offsetX:0,offsetY:0});
      const document=isFree(doc)?placeNodes(next,{[cueId]:freeSpot([...layoutOf(doc).places.values()],layoutOf(doc).places.get(to.id))}):validateGuidedDocument(next);
      return {cueId,document,text:added+'하고 「'+name(body)+'」 위치를 따라가게 합니다 · 본체 가운데에서 '+frameText(cue.delay)+'에 시작'+(groups.some(g=>g.ids.includes(to.id))?' · 묶음에는 넣지 않습니다':'')};
    }
    return {cueId,document:placeNodes(next,{[cueId]:to.at}),text:added+' · 이 자리에 놓습니다 · '+frameText(cue.delay)+'에 시작, 연결 안 함'+(to.near?' · 「'+to.near+'」에 넣으려면 묶음 제목에 놓으세요':'')};
  }catch(error){return {refusal:error.message};}
}
const counted=(from,to)=>'레이어 '+from+'개 → '+to+'개';

/**
 * What putting nodes of the work on a group does: {document, text} or {refusal}. Their time, place, order, seed and connections stay, and so does
 * everything of the layers that are in the group. Nodes that are in a group already are taken from none.
 */
export function joinGroup(doc,groupId,ids,name){
  const groups=groupsOf(doc),group=groups.find(g=>g.id===groupId),quoted=id=>'「'+name(doc.cues.find(c=>c.id===id))+'」';
  if(!group)return {refusal:'레이어를 넣을 묶음을 찾지 못했습니다.'};
  for(const other of groups){
    const inside=other.ids.filter(id=>ids.includes(id)),[id]=inside;
    if(!inside.length)continue;
    if(other===group)return {refusal:quoted(id)+josa(name(doc.cues.find(c=>c.id===id)),'은')+' 이미 「'+group.name+'」 묶음에 있습니다. 묶음에 없는 노드만 골라 놓으세요.'};
    if(inside.length===other.ids.length)return {refusal:'묶음끼리는 합칠 수 없습니다. 「'+other.name+'」 묶음을 푼 뒤 그 노드를 놓으세요.'};
    return {refusal:quoted(id)+josa(name(doc.cues.find(c=>c.id===id)),'은')+' 「'+other.name+'」 묶음에 있습니다. 그 묶음을 푼 뒤 놓으세요.'};
  }
  try{
    const {document,count}=enterGroup(doc,groupId,ids),what=ids.length>1?'노드 '+ids.length+'개를':quoted(ids[0])+josa(name(doc.cues.find(c=>c.id===ids[0])),'을');
    return {document:isFree(doc)?placeNodes(document,seatsIn(doc,groupId,ids)):document,text:what+' 「'+group.name+'」 묶음에 넣기 · '+counted(group.ids.length,count)+' · 시간·위치·연결은 그대로'};
  }catch(error){return {refusal:error.message};}
}
