import {BOARD_SPAN} from '../../src/core/layer-board.js';
import {validateGuidedDocument} from '../../src/core/guided-authoring.js';
import {groupsOf} from './layer-groups.js';

// Where the nodes stand. A work without places of its own has them in one column, in the order of its layers and a group together: that is the
// automatic arrangement. The first node that somebody moves gives all of them a place, so that nothing else moves with it.
export const CARD={width:208,height:48},HEAD=24,STEP=8;
const GAP=8,PITCH=CARD.height+GAP;
export const isFree=doc=>!!doc.board?.nodes;
/** The name of the one node that a folded group is. No layer can have it. */
export const foldKey=id=>'@'+id;

const apart=(a,b)=>a.x>=b.x+CARD.width+GAP||b.x>=a.x+CARD.width+GAP||a.y>=b.y+PITCH||b.y>=a.y+PITCH;
/** The place of a new node whose middle is at a spot. */
export const placeAround=(x,y)=>{
  const hold=n=>Math.max(0,Math.min(BOARD_SPAN,Math.round(n/STEP)*STEP));
  return {x:hold(x-CARD.width/2),y:hold(y-CARD.height/2)};
};
/** The next place under another one where a node covers no other. */
export function freeSpot(taken,from){
  const at={...from};
  while(taken.some(other=>!apart(at,other)))at.y+=STEP;
  return at.y<=BOARD_SPAN?at:{...from};
}

function column(doc,groups,folded){
  const places=new Map(),held=id=>groups.find(g=>g.ids.includes(id));
  let y=0;
  for(const cue of doc.cues){
    if(places.has(cue.id))continue;
    const group=held(cue.id);
    if(!group){places.set(cue.id,{x:0,y});y+=PITCH;continue;}
    const shut=folded.has(group.id),top=shut?y:y+HEAD;
    for(const [i,id] of group.ids.entries())places.set(id,{x:0,y:top+i*PITCH});
    y=shut?y+PITCH:top+group.ids.length*PITCH+GAP;
  }
  return places;
}
function placesOf(doc,groups,folded){
  const kept=doc.board?.nodes;
  if(!kept)return column(doc,groups,folded);
  const places=new Map();
  for(const {id} of doc.cues)if(kept[id])places.set(id,{x:kept[id][0],y:kept[id][1]});
  // A new layer stands under the one before it.
  for(const [i,{id}] of doc.cues.entries())if(!places.has(id))places.set(id,freeSpot([...places.values()],places.get(doc.cues[i-1]?.id)??{x:0,y:0}));
  return places;
}

/**
 * Everything that is seen, in the measure of the places: {places, groups, cards, holder}. A group has the box around its layers. `cards` are the
 * nodes that are drawn, and `holder` gives the one that stands for a layer: its own, or that of its folded group.
 */
export function layoutOf(doc){
  const folded=new Set(doc.board?.folded),found=groupsOf(doc),places=placesOf(doc,found,folded),hidden=new Map();
  const groups=found.map((group,index)=>{
    const at=group.ids.map(id=>places.get(id)),x=Math.min(...at.map(p=>p.x)),y=Math.min(...at.map(p=>p.y)),shut=folded.has(group.id);
    if(shut)for(const id of group.ids)hidden.set(id,foldKey(group.id));
    return {...group,index,folded:shut,x,y,width:Math.max(...at.map(p=>p.x))+CARD.width-x,height:Math.max(...at.map(p=>p.y))+CARD.height-y};
  });
  const cards=[...doc.cues.filter(c=>!hidden.has(c.id)).map(c=>({key:c.id,...places.get(c.id)})),...groups.filter(g=>g.folded).map(g=>({key:foldKey(g.id),x:g.x,y:g.y}))];
  return {places,groups,cards,holder:id=>hidden.get(id)??id,
    // Room for the name of a group whose nodes stand at the very top.
    room:Math.max(0,...groups.filter(g=>!g.folded).map(g=>HEAD-g.y))};
}

function withBoard(doc,{nodes,folded}){
  const {board,...bare}=doc,next={...(nodes?{nodes}:{}),...(folded?.length?{folded}:{})};
  return Object.keys(next).length?{...bare,board:next}:bare;
}
const written=places=>Object.fromEntries([...places].map(([id,{x,y}])=>[id,[x,y]]));
/** The same work after a change of its layers: no places of layers that are gone, one for every new layer, no folded group that is no more. */
export function settleBoard(doc){
  if(!doc.board)return doc;
  const {places,groups}=layoutOf(doc);
  return withBoard(doc,{nodes:isFree(doc)&&doc.cues.length?written(places):null,folded:groups.filter(g=>g.folded).map(g=>g.id)});
}
/** The work with other places for some nodes, {id:{x,y}}. All the others keep the one that they are seen at. */
export function movedNodes(doc,wanted){
  const {places}=layoutOf(doc);
  for(const [id,at] of Object.entries(wanted))places.set(id,at);
  return withBoard(doc,{nodes:written(places),folded:doc.board?.folded});
}
export const placeNodes=(doc,wanted)=>validateGuidedDocument(movedNodes(doc,wanted));
/** Where nodes stand after a drag. They keep their distances, the first of them comes to the grid, and none leaves the field. */
export function shifted(doc,ids,dx,dy){
  const {places,groups}=layoutOf(doc),at=ids.map(id=>places.get(id));
  // The name of an open group needs its line above the highest node.
  const top=id=>groups.some(g=>!g.folded&&g.ids.includes(id))?HEAD:0;
  const along=(axis,by,low)=>{
    const lead=at[0][axis],to=Math.round((lead+by)/STEP)*STEP-lead;
    return Math.max(...at.map((p,i)=>low(ids[i])-p[axis]),Math.min(...at.map(p=>BOARD_SPAN-p[axis]),to));
  };
  const x=along('x',dx,()=>0),y=along('y',dy,top);
  return Object.fromEntries(ids.map((id,i)=>[id,{x:at[i].x+x,y:at[i].y+y}]));
}
/**
 * Where more nodes of a group go, {id:{x,y}}: under the shortest of its columns, or beside it where the frame would come over other nodes. None of
 * the nodes that are there moves.
 */
export function seatsIn(doc,groupId,ids){
  const {places,groups}=layoutOf(doc),mine=new Set(groups.find(g=>g.id===groupId).ids),seats={};
  const over=(a,b)=>a.x<b.right&&a.right>b.x&&a.y<b.bottom&&a.bottom>b.y,card=({x,y})=>({x,y,right:x+CARD.width,bottom:y+CARD.height});
  for(const id of ids){
    const own=[...places].filter(([key])=>mine.has(key)).map(([,at])=>at),others=[...places].filter(([key])=>!mine.has(key)&&!ids.includes(key)).map(([,at])=>card(at));
    const lows=[...new Set(own.map(p=>p.x))].map(x=>({x,y:Math.max(...own.filter(p=>p.x===x).map(p=>p.y))+PITCH})).sort((a,b)=>a.y-b.y||a.x-b.x);
    const beside={x:Math.ceil((Math.max(...own.map(p=>p.x))+CARD.width+4*STEP)/STEP)*STEP,y:Math.min(...own.map(p=>p.y))};
    const free=at=>at.x<=BOARD_SPAN&&at.y<=BOARD_SPAN&&own.every(p=>apart(at,p))&&!others.some(o=>over(card(at),o)),frame=at=>{
      const all=[...own,at];
      return {x:Math.min(...all.map(p=>p.x))-GAP,y:Math.min(...all.map(p=>p.y))-HEAD,right:Math.max(...all.map(p=>p.x))+CARD.width+GAP,bottom:Math.max(...all.map(p=>p.y))+CARD.height+GAP};
    };
    const wanted=[...lows,beside].filter(free),at=wanted.find(spot=>!others.some(o=>over(frame(spot),o)))??wanted[0]??freeSpot([...places.values()],lows[0]);
    seats[id]=at;places.set(id,at);mine.add(id);
  }
  return seats;
}
/** Back to the automatic arrangement. Folded groups stay folded. */
export const arrangeNodes=doc=>withBoard(doc,{folded:doc.board?.folded});
export function foldGroup(doc,id,on){
  const folded=(doc.board?.folded??[]).filter(other=>other!==id);
  return withBoard(doc,{nodes:doc.board?.nodes,folded:on?[...folded,id]:folded});
}
/** The work without its nodes, to see whether anything else has changed. */
export const bareWork=({board,...doc})=>JSON.stringify(doc);

// ---- lines
const ORDER=['launch','flight','hit',undefined];
/** The connections as they are seen, those of the moments first and in their order: {kind, link, from, to, ids}. Those of the layers in a folded group come together at its node, and one between
 *  two of its own layers is not drawn. `ids` are the layers that keep to a moment or follow, `bodies` those that are followed. */
export function wiresOf(doc,{holder}){
  const wires=new Map();
  const add=(key,wire,id,body)=>{
    if(!wires.has(key))wires.set(key,{...wire,ids:[],bodies:[]});
    const {ids,bodies}=wires.get(key);
    ids.push(id);
    if(body&&!bodies.includes(body))bodies.push(body);
  };
  for(const cue of doc.cues){
    const to=holder(cue.id);
    if(cue.link)add(cue.link+' '+to,{kind:'time',link:cue.link,from:cue.link,to},cue.id);
    if(!cue.follow)continue;
    const from=holder(cue.follow);
    if(from!==to)add(from+' > '+to,{kind:'place',from,to},cue.id,cue.follow);
  }
  return [...wires.values()].sort((a,b)=>ORDER.indexOf(a.link)-ORDER.indexOf(b.link));
}

const clear=(y,a,b,cards)=>!cards.some(c=>c.x<Math.max(a,b)&&c.x+CARD.width>Math.min(a,b)&&y>c.y-3&&y<c.y+CARD.height+3);
/** The way from an end sideways to a lane. Where a node stands between them it goes along the gap that is nearest. */
function leg([x,y],lane,cards){
  // The node that the end belongs to lies just behind it.
  const own=c=>y>=c.y&&y<=c.y+CARD.height&&[c.x-x,x-c.x-CARD.width].some(far=>far>0&&far<16),others=lane<x?cards.filter(c=>!own(c)||c.x<x):cards.filter(c=>!own(c)||c.x>x);
  if(clear(y,x,lane,others))return [[x,y],[lane,y]];
  const out=x+Math.sign(lane-x)*8;
  const gap=cards.flatMap(c=>[c.y-4,c.y+CARD.height+4]).filter(at=>clear(at,out,lane,cards)).sort((a,b)=>Math.abs(a-y)-Math.abs(b-y))[0];
  return gap===undefined?[[x,y],[lane,y]]:[[x,y],[out,y],[out,gap],[lane,gap]];
}
/** From one end over to a lane, along it and on to the other end, as the corners of a line. Beside the moments, `docked`, stands no node. */
export function wayOf(from,lane,to,cards,docked=false){
  const points=[...leg(from,lane,docked?[]:cards),...leg(to,lane,cards).reverse()];
  return points.filter((p,i)=>!i||p[0]!==points[i-1][0]||p[1]!==points[i-1][1]);
}
/** Beside which x each followed node has its line, so that two that would cover each other run beside each other: {key: x}. */
export function lanesOf(wires,cards){
  const at=new Map(cards.map(c=>[c.key,c])),spans=new Map(),lanes=new Map(),taken=[];
  for(const {kind,from,to} of wires)if(kind==='place'){
    const ends=[at.get(from),at.get(to)],{right=0,top=Infinity,bottom=-Infinity}=spans.get(from)??{};
    spans.set(from,{right:Math.max(right,...ends.map(c=>c.x+CARD.width)),top:Math.min(top,...ends.map(c=>c.y)),bottom:Math.max(bottom,...ends.map(c=>c.y+CARD.height))});
  }
  for(const [key,{right,top,bottom}] of [...spans].sort(([,a],[,b])=>a.bottom-a.top-(b.bottom-b.top))){
    let x=right+18;
    for(;;){
      const card=cards.find(c=>x>c.x-6&&x<c.x+CARD.width+12&&c.y<bottom&&c.y+CARD.height>top);
      if(card)x=card.x+CARD.width+18;
      else if(taken.some(t=>Math.abs(t.x-x)<12&&t.top<=bottom&&t.bottom>=top))x+=13;
      else break;
    }
    taken.push({x,top,bottom});lanes.set(key,x);
  }
  return lanes;
}
