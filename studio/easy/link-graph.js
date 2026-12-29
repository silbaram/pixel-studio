import {CARD,HEAD,STEP,arrangeNodes,foldGroup,foldKey,isFree,lanesOf,layoutOf,movedNodes,placeAround,placeNodes,shifted,wayOf,wiresOf} from './node-board.js';
import {createGraphCards,el,foldEnd,svg} from './graph-cards.js';
import {DOCK,createGraphView} from './graph-view.js';
import {groupColour} from './layer-groups.js';
import {joinGroup} from './node-drop.js';
import {followRefusal,linkNames,linkRefusal,linkText} from './layer-links.js';
import {dragGesture,pointerGesture} from './edit-gesture.js';
import {josa} from '../josa.js';

// The nodes of VFX 제작: the layers of a work and the two moments they keep to. It is another way to look at `beats`, `link` and `follow`. Of its
// own it has only where the nodes stand and which groups are folded, see node-board.js. What is inside one material is the matter of node-editor.js.
const KEY='pixel-vfx-studio.track-view';
export const MOMENTS=['launch','flight','hit'];

/**
 * What a wire from one end to another would do. An end is a moment {key}, the time of a layer {time}, its place as a follower {in} or as the
 * followed one {out}. The other end is a moment {key}, a layer {id}, a folded group {group} or an empty spot {}. Gives {kind, id, value, text}, {refusal}, or null.
 */
export function wireOf(doc,name,from,to){
  const cueOf=id=>doc.cues.find(c=>c.id===id),quoted=id=>'「'+name(cueOf(id))+'」',word=(id,particle)=>quoted(id)+josa(name(cueOf(id)),particle);
  const own=from.time??from.in??from.out,free=!to.key&&!to.id;
  if(to.group)return {refusal:'접힌 묶음입니다. 펼친 뒤 그 안의 레이어에 이으세요.'};
  if(to.key&&to.key===from.key||to.id&&to.id===own)return null;
  if(from.key||from.time){
    if(from.time&&free)return cueOf(own).link?{kind:'time',id:own,value:'',text:quoted(own)+'의 시간 연결을 풉니다. 지금 시간에 그대로 있습니다.'}:null;
    const id=from.time??to.id,value=from.key??to.key;
    if(free)return null;
    if(!id||!value)return {refusal:from.key?'기준은 레이어 노드에 연결합니다.':'왼쪽 점은 시간 연결입니다. 발사, 비행, 충돌 가운데 하나에 놓으세요.'};
    const refusal=linkRefusal(doc,id,value),cue=cueOf(id);
    if(refusal)return {refusal};
    if(cue.link===value)return {kind:'time',id,value,same:true,text:word(id,'은')+' 이미 '+linkNames[value]+'에 연결되어 있습니다.'};
    return {kind:'time',id,value,text:word(id,'을')+' '+linkNames[value]+'에 연결 · '+(doc.beats?linkText(doc,{...cue,link:value})+' · ':'')+'시간은 그대로입니다.'};
  }
  if(free)return from.in&&cueOf(own).follow?{kind:'place',id:own,value:'',text:word(own,'을')+' 시작할 때 자리에 고정합니다.'}:null;
  if(!to.id)return {refusal:'오른쪽 점은 위치 연결입니다. 다른 레이어 노드에 놓으세요.'};
  const id=from.in??to.id,body=from.out??to.id,refusal=followRefusal(doc,id,body);
  if(refusal)return {refusal};
  if(cueOf(id).follow===body)return {kind:'place',id,value:body,same:true,text:word(id,'은')+' 이미 '+word(body,'을')+' 따라갑니다.'};
  return {kind:'place',id,value:body,text:word(id,'이')+' '+quoted(body)+'의 위치를 따라갑니다 · 시작할 때의 거리 유지'};
}

// The moments stay at the left edge. Beside them there is room for their three lanes, and then the nodes begin. All of this is in the measure of
// the nodes, which graph-view.js shows larger or smaller.
const LEFT=176,TOP=8,PORT=7,IN=13,OUT=CARD.height-13;
/** The corners of a line made round. */
function drawn(points){
  let d='M'+points[0].join(' ');
  for(let i=1;i<points.length-1;i++){
    const [a,b,c]=[points[i-1],points[i],points[i+1]],far=(p,q)=>Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1]),r=Math.min(7,far(a,b)/2,far(b,c)/2);
    const to=(p,q)=>[q[0]+Math.sign(p[0]-q[0])*r,q[1]+Math.sign(p[1]-q[1])*r];
    d+='L'+to(a,b).join(' ')+'Q'+b.join(' ')+' '+to(c,b).join(' ');
  }
  return d+'L'+points.at(-1).join(' ');
}
const curve=(x0,y0,x1,y1)=>{const d=Math.max(20,(x1-x0)*.55);return `M${x0} ${y0}C${x0+d} ${y0} ${x1-d} ${y1} ${x1} ${y1}`;};

/** The timeline and the nodes take turns in one place. Which of them is seen is no part of the work. */
export function createLinkGraph(api){
  const $=id=>document.getElementById(id),{links,batch}=api,name=api.title;
  const root=$('link-graph'),sequence=$('timeline'),tracks=$('track-scroll'),choices={timeline:$('view-timeline'),nodes:$('view-nodes')},arrange=$('graph-arrange');
  const stage=el('div','graph-stage'),field=el('div','graph-field'),body=el('div','graph-body'),world=el('div','graph-world'),frames=el('div','graph-frames'),spot=el('div','graph-spot'),lasso=el('div','graph-lasso');
  const lines=svg('svg',{class:'graph-wires','aria-hidden':'true'}),over=svg('svg',{class:'graph-wires over','aria-hidden':'true'});
  const beats=el('div','graph-beats'),list=el('div','graph-list'),empty=el('div','graph-empty'),foot=el('div','graph-foot'),hint=el('p','graph-hint'),away=el('div','graph-away'),tag=el('div','graph-tag');
  const cards=new Map(),boxes=new Map(),moments={};
  hint.setAttribute('role','status');
  away.setAttribute('role','group');away.setAttribute('aria-label','화면 밖 노드 찾기');
  spot.hidden=lasso.hidden=tag.hidden=true;
  world.append(frames,lines,list,over,spot,lasso);body.append(beats,world);field.append(body);
  // Where it is looked at from: the size, the part that is seen and the small map.
  const lens=createGraphView({root,field,body,drawn(){drawWires();if(!wire&&!moving)say(hint.classList.contains('no')&&!!told);}});
  stage.append(field,lens.map);foot.append(away,lens.bar);root.append(stage,foot,hint);document.body.append(tag);
  const cueOf=id=>api.read().doc.cues.find(c=>c.id===id);
  let view='timeline',shown=null,held={};
  // Where everything stands: the layout of the work, and the nodes and lines of it in the measure of the field.
  let layout=null,origin={x:LEFT,y:TOP},seats=[],wires=[],lanes=new Map();
  // The end that a new wire starts from, by a drag or by a press on it, and what the pointer or the focus looks at.
  let wire=null,seen=null,told='',ended=false;
  // Nodes that are on their way to another place, and the field where a group gets its name.
  let moving=null,naming=null;
  // The group that they would go into if they were let go now: {id, plan}.
  let joining=null;

  // ---- the parts
  const groupOf=id=>layout.groups.find(g=>g.id===id);
  /** The layers that a node stands for. */
  const idsOf=key=>layout.groups.find(g=>foldKey(g.id)===key)?.ids??[key];
  const parts=createGraphCards(api,{
    // A press that ended a wire on this node is no choice of it.
    press(id,event){if(wire)land({id});else if(!event.detail||!ended)batch.pick(id,event);},
    pressFold(id,event){if(wire)land({group:id});else if(!event.detail||!ended)batch.pickAll(groupOf(id).ids);},
    set,show:id=>reveal(layout.holder(id),true),all:id=>batch.pickAll(groupOf(id).ids),fold,rename,
    dissolve:id=>batch.dissolve(id)
  });
  /** Connects a layer or lets go of it, in time or in place. It is the chosen one from then on, here and in the inspector. */
  function set(kind,id,value){
    if(api.read().selectedId!==id)api.select(id,false,true);
    return kind==='time'?links.connect(id,value):links.follow(id,value);
  }

  // ---- the moments
  for(const key of MOMENTS){
    const node=el('div','graph-moment '+key),title=el('button','graph-title',linkNames[key]),sample=svg('svg',{class:'graph-sample '+key,viewBox:'0 0 26 8','aria-hidden':'true'});
    node.dataset.moment=key;
    title.title='눌러서 '+linkNames[key]+'에 연결한 줄 보기';
    for(const part of key==='flight'?['line','core']:['line'])sample.append(svg('path',{class:part,d:'M0 4H26'}));
    const label={launch:'발사 시점',flight:'비행 길이',hit:'충돌 시점'}[key];
    const count=parts.number(label,value=>links.setBeat(key,value),steps=>links.nudge(key,steps)),row=el('div','graph-steps');
    const button=(text,by)=>{
      const b=el('button','',text);
      b.setAttribute('aria-label',label+' 1장 '+(by<0?'줄이기':'늘리기'));
      b.title='1장, Shift 5장';
      b.onclick=event=>links.nudge(key,by*(event.shiftKey?5:1));
      return b;
    };
    row.append(button('−',-1),count.node,button('＋',1));
    const none=el('small','','아직 없음'),port=el('button','graph-port out');
    port.dataset.port='key';
    title.onclick=()=>{if(wire)land({key});else look(seen?.key===key?null:{key});};
    title.append(sample);
    node.append(title,row,none,port);
    beats.append(node);
    moments[key]={node,row,none,port,count};
  }
  const tools=el('div','graph-tools'),fit=el('button'),clear=el('button','','기준 없애기');
  fit.id='graph-fit';clear.id='graph-clear';
  fit.title='선택한 줄의 시작과 끝을 발사와 충돌로 삼습니다. 충돌에 연결한 줄이면 그 시작이 충돌입니다. 레이어 시간은 바뀌지 않습니다.';
  clear.title='연결을 모두 풀고 모든 줄은 지금 시간에 둡니다.';
  fit.onclick=links.fit;clear.onclick=links.clear;
  tools.append(fit,clear);beats.append(tools);

  // ---- where everything stands
  function place(){
    const {doc}=api.read(),now=moving?movedNodes(doc,moving):doc;
    layout=layoutOf(now);origin={x:LEFT,y:TOP+layout.room};
    seats=layout.cards.map(({key,x,y})=>({key,x:origin.x+x,y:origin.y+y}));
    wires=wiresOf(now,layout);lanes=lanesOf(wires,seats);
    for(const {key,x,y} of seats)Object.assign(cards.get(key)?.node.style??{},{left:x+'px',top:y+'px'});
    for(const {id,x,y,width,height} of layout.groups)
      Object.assign(boxes.get(id)?.node.style??{},{left:origin.x+x-7+'px',top:origin.y+y-HEAD+'px',width:width+14+'px',height:height+HEAD+7+'px'});
    // While something is dragged there is always some room beyond it, and what is there does not get less.
    const more=moving?72/lens.zoom:0,size={width:Math.max(DOCK+1,...seats.map(c=>c.x+CARD.width+20),...[...lanes.values()].map(x=>x+12))+more,height:Math.max(1,...seats.map(c=>c.y+CARD.height+12))+more};
    lens.extent(size,[...seats.map(s=>({...s,...CARD})),...openFrames()],{growing:!!moving,any:!!doc.cues.length});
    drawWires();
  }

  const openFrames=()=>layout.groups.filter(g=>!g.folded).map(g=>({x:origin.x+g.x-7,y:origin.y+g.y-HEAD,width:g.width+14,height:g.height+HEAD+7,colour:groupColour(g.index)}));

  // ---- lines
  const centre=node=>{const r=node.getBoundingClientRect();return lens.at({clientX:r.left+r.width/2,clientY:r.top+r.height/2});};
  function line(cls,d,head,data={}){
    const g=svg('g',{class:'graph-wire '+cls});
    Object.assign(g.dataset,data);
    if(data.id)g.append(svg('path',{class:'reach',d}));
    g.append(svg('path',{class:'line',d}));
    if(cls.startsWith('flight'))g.append(svg('path',{class:'core',d}));
    if(head)g.append(svg('path',{class:'head',d:`M${head.x} ${head.y}l${-7*head.way} -4.5v9z`}));
    return g;
  }
  /** Everything that belongs to what is looked at: the chosen layer, or the node under the pointer. */
  function lit(){
    const {key,id}=seen??{id:api.read().selectedId},ids=key?[]:idsOf(id);
    const on=wires.filter(w=>key?w.link===key:w.ids.some(i=>ids.includes(i))||w.bodies.some(i=>ids.includes(i)));
    return {wires:new Set(on),nodes:new Set([...on.flatMap(w=>[w.from,w.to]),...(key?[key]:[layout.holder(id)])])};
  }
  function drawWires(){
    if(view!=='nodes'||!root.offsetParent||!layout)return;
    const {doc,selectedId}=api.read(),edge=lens.seen().x,on=lit(),order=[[],[]],seat=new Map(seats.map(s=>[s.key,s]));
    for(const [key,{node,port}] of Object.entries(moments)){node.classList.toggle('lit',on.nodes.has(key));port.classList.toggle('on',doc.cues.some(c=>c.link===key));}
    for(const [key,{node}] of cards)node.classList.toggle('lit',on.nodes.has(key));
    for(const w of wires){
      const strong=on.wires.has(w),to=seat.get(w.to),cls=(w.link??'place')+(strong?' lit':'')+(w.ids.some(id=>cueOf(id)?.enabled)?'':' muted'),data={id:w.ids[0],kind:w.kind};
      if(w.kind==='time'){
        // Behind the moments, where a node has been scrolled to, no line is to be seen.
        if(to.x+CARD.width<edge)continue;
        // Each moment has its own lane, so that a long list never lays the lines of two on each other.
        const a=centre(moments[w.link].port),lane=edge+7+9*MOMENTS.indexOf(w.link);
        const own=wires.filter(other=>other.kind==='time'&&other.to===w.to),y=to.y+foldEnd(own.indexOf(w),own.length),x=to.x-1;
        order[+strong].push(line(cls,drawn(wayOf([edge,a.y],lane,[x-PORT-6,y],seats,true)),{x:x-PORT+1,y,way:1},data));
      }else{
        const body=seat.get(w.from),x=to.x+CARD.width,y=to.y+IN;
        order[+strong].push(line(cls,drawn(wayOf([body.x+CARD.width+PORT,body.y+OUT],lanes.get(w.from),[x+PORT+6,y],seats)),{x:x+PORT-1,y,way:-1},data));
      }
    }
    lines.replaceChildren(...order.flat());
    over.replaceChildren();
    if(wire?.at){
      const a=centre(wire.port),b=wire.at,cls=wire.from.key??(wire.from.time?wire.to?.key??'free':'place');
      over.append(line(cls+' lit new'+(wire.plan?.refusal?' no':''),wire.from.key||wire.from.time?(a.x<b.x?curve(a.x,a.y,b.x,b.y):curve(b.x,b.y,a.x,a.y)):`M${a.x} ${a.y}Q${Math.max(a.x,b.x)+34} ${(a.y+b.y)/2} ${b.x} ${b.y}`));
    }
    drawAway();
    const chosen=layout.holder(selectedId),pile=key=>layout.groups.find(g=>foldKey(g.id)===key);
    lens.drawMap({groups:openFrames(),cards:seats.map(s=>({...s,...CARD,on:s.key===chosen,...(pile(s.key)?{fold:true,colour:groupColour(pile(s.key).index)}:{})}))});
  }

  // ---- a new wire
  const heldBy=node=>node.dataset.node?{id:node.dataset.node}:node.dataset.fold?{group:node.dataset.fold}:{key:node.dataset.moment};
  const HOLDERS='[data-node],[data-fold],[data-moment]';
  const targetAt=event=>{
    const node=document.elementFromPoint(event.clientX,event.clientY)?.closest?.(HOLDERS);
    if(node&&root.contains(node))return heldBy(node);
    const r=field.getBoundingClientRect();
    return event.clientX>=r.left&&event.clientX<=r.right&&event.clientY>=r.top&&event.clientY<=r.bottom?{}:null;
  };
  const planFor=to=>to&&wireOf(api.read().doc,name,wire.from,to);
  const sameEnd=(a,b)=>!!a&&['id','key','group'].every(k=>a[k]===b[k]);
  const holders=()=>[...[...cards.values()].map(c=>c.node),...MOMENTS.map(key=>moments[key].node)].map(node=>({node,to:heldBy(node)}));
  /** The nodes that this wire could end at, and the one that the pointer is on. */
  function mark(){
    for(const {node,to} of holders()){
      const plan=wire&&planFor(to),here=sameEnd(wire?.to,to);
      node.classList.toggle('can',!!plan&&!plan.refusal&&!plan.same);
      node.classList.toggle('no',here&&!!plan?.refusal);
      node.classList.toggle('over',here&&!!plan&&!plan.refusal);
    }
    root.classList.toggle('wiring',!!wire);
  }
  const asks={key:'이 기준에 맞출 레이어 노드를 고르세요.',time:'맞출 기준을 고르세요: 발사, 비행, 충돌.',in:'따라갈 본체 노드를 고르세요.',out:'이 위치를 따라올 레이어 노드를 고르세요.'};
  function begin(port){
    const holder=port.closest(HOLDERS),kind=port.dataset.port;
    told='';
    wire={port,from:{[kind]:holder.dataset.node??holder.dataset.moment},to:null,plan:null,at:null,kind};
    seen=heldBy(holder);
    say();mark();drawWires();
  }
  function stop(){
    if(!wire)return;
    wire.port.classList.remove('armed');
    wire=null;seen=null;
    mark();say();drawWires();
  }
  /** Ends the wire at a node or an empty spot. A connection that is not allowed changes nothing and says why. */
  function land(to){
    const plan=planFor(to);
    stop();
    if(!plan||plan.same){if(plan)tell(plan.text);return;}
    if(plan.refusal){tell('연결하지 않았습니다. '+plan.refusal,true);api.notice('연결하지 않았습니다. '+plan.refusal);return;}
    set(plan.kind,plan.id,plan.value);
  }
  function tell(text,bad=false){told=text;say(bad);}
  function say(bad=false){
    const {doc}=api.read();
    hint.classList.toggle('no',bad||!!wire?.plan?.refusal);
    hint.textContent=wire?wire.plan?.refusal??wire.plan?.text??asks[wire.kind]+' Esc 취소':told||(!doc.cues.length?'레이어끼리 시간과 위치를 잇는 곳입니다. 왼쪽 라이브러리의 재료를 여기로 끌거나 ＋로 추가하면 노드가 생깁니다.':
      !doc.beats?'왼쪽 점을 발사·비행·충돌로 끌어 보세요. 첫 연결이 기준 시간을 정하고, 레이어 시간은 그대로입니다.':
      root.classList.contains('far')?'작게 보는 중이라 이름만 나옵니다. 끌어 옮기기와 선 잇기는 그대로 되고, 숫자 칸은 80%부터 보입니다.':
      '노드를 끌어 옮기고, 묶음 제목에 놓으면 그 묶음에 넣습니다. 점 잇기: 왼쪽은 시간, 오른쪽 위는 본체, 아래는 따라올 레이어');
  }
  let rolling=0;
  /** Goes on scrolling while the pointer is held at an edge of the field. `again` gets the same pointer over what has come in. A drag that
   *  starts at an edge scrolls only if it goes on towards it. */
  function roll(at,again,from=null,left=true){
    cancelAnimationFrame(rolling);
    const r=field.getBoundingClientRect(),{clientX:x,clientY:y}=at;
    if(x<r.left||x>r.right+24||y<r.top-24||y>r.bottom+24)return;
    const {scrollLeft,scrollTop}=field;
    const on=(edge,by)=>edge&&(!from||by>4)?7:0;
    field.scrollLeft+=on(x>r.right-24,x-from?.clientX)-(left?on(x<r.left+DOCK+18&&x>r.left+DOCK-60,from?.clientX-x):0);
    field.scrollTop+=on(y>r.bottom-22,y-from?.clientY)-on(y<r.top+22,from?.clientY-y);
    if(field.scrollLeft===scrollLeft&&field.scrollTop===scrollTop)return;
    rolling=requestAnimationFrame(()=>again(at));
  }
  const still=()=>cancelAnimationFrame(rolling);
  function follow(event){
    wire.at=lens.at(event);
    wire.to=targetAt(event);wire.plan=planFor(wire.to);
    mark();say();drawWires();
  }
  let pressed=null;
  const pull=event=>{if(!wire)return;follow(event);roll(event,pull,pressed,false);};
  const cancel=pointerGesture(field,event=>{
    const port=event.target.closest('[data-port]');
    ended=!!wire;
    // A press on an end before: now the other one is pressed.
    if(wire){const to=targetAt(event);if(to)land(to);else stop();return {move(){}};}
    if(!port)return;
    port.focus({preventScroll:true});
    begin(port);pressed=event;
    let moved=false;
    return {
      move(e){
        if(!moved&&Math.hypot(e.clientX-event.clientX,e.clientY-event.clientY)<4)return;
        moved=true;pull({clientX:e.clientX,clientY:e.clientY});
      },
      end(e){
        still();
        if(!wire)return;
        if(!moved)return port.classList.add('armed');
        const to=targetAt(e);
        if(to)land(to);else stop();
      },
      cancel(){still();stop();}
    };
  });
  field.addEventListener('pointermove',event=>{if(wire&&!event.buttons)follow(event);});
  // The keyboard presses an end and then the name of the other one.
  field.addEventListener('click',event=>{
    const port=event.target.closest('[data-port]');
    if(!port||event.detail)return;
    if(!wire){begin(port);port.classList.add('armed');return;}
    land(heldBy(port.closest(HOLDERS)));
  });
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||!wire)return;
    event.preventDefault();event.stopImmediatePropagation();
    const {port}=wire;
    stop();port.focus({preventScroll:true});
  },true);
  field.addEventListener('keydown',event=>{
    const port=event.target.closest('[data-port]');
    if(!port||!['Delete','Backspace'].includes(event.key)||!['time','in'].includes(port.dataset.port))return;
    event.preventDefault();
    stop();
    const id=port.closest('[data-node]').dataset.node,cue=cueOf(id),time=port.dataset.port==='time';
    if(time?cue.link:cue.follow)set(time?'time':'place',id,'');
  });
  lines.addEventListener('click',event=>{
    const g=event.target.closest('[data-id]');
    if(g&&!wire)api.select(g.dataset.id,true);
  });

  // ---- nodes on the move
  /** The group whose name line, or whose one node when it is folded, lies at a spot. However small the nodes are seen, the line can be hit. */
  function groupAt({x,y}){
    const px=x-origin.x,py=y-origin.y,tall=Math.max(HEAD-4,24/lens.zoom);
    return layout.groups.find(g=>g.folded?px>=g.x&&px<=g.x+CARD.width&&py>=g.y&&py<=g.y+CARD.height:px>=g.x-7&&px<=g.x+g.width+7&&py<=g.y-4&&py>=g.y-4-tall);
  }
  /** The open group whose frame lies at a spot. */
  const frameAt=({x,y})=>{const px=x-origin.x,py=y-origin.y;return layout.groups.find(g=>!g.folded&&px>=g.x-7&&px<=g.x+g.width+7&&py>=g.y-HEAD&&py<=g.y+g.height+7);};
  const overField=({clientX,clientY})=>{const r=field.getBoundingClientRect();return clientX>r.left+DOCK&&clientX<r.right&&clientY>r.top&&clientY<r.bottom;};
  /** Shows which group is meant, `refused` or not. */
  function markGroup(id,refused=false){
    for(const g of layout.groups){
      const node=g.folded?cards.get(foldKey(g.id))?.node:boxes.get(g.id)?.node;
      node?.classList.toggle('over',g.id===id&&!refused);node?.classList.toggle('no',g.id===id&&refused);
    }
  }
  /** The node that is held comes to the grid, and the others that are chosen with it go along. */
  const withChosen=ids=>{
    const {doc}=api.read(),chosen=batch.ids;
    return chosen.length>1&&ids.every(id=>chosen.includes(id))?[...ids,...doc.cues.map(c=>c.id).filter(id=>chosen.includes(id)&&!ids.includes(id))]:ids;
  };
  function carry(ids,press){
    const start=lens.at(press),rest='놓으면 그 자리에 둡니다. 효과의 위치·시간·순서는 그대로입니다. Esc 취소';
    let last=null,near='';
    /** A node that is let go on the name of a group, or on a folded one, goes into it. Its own group is no place to go to. */
    function aim(event){
      const at=overField(event)?lens.at(event):null,group=at&&groupAt(at),id=group&&!ids.every(key=>group.ids.includes(key))?group.id:null;
      // Inside of its frame a node only looks as if it were one of the group.
      const beside=at&&!id&&root.classList.contains('adopting')?frameAt(at)?.name??'':'';
      if(id!==(joining?.id??null)||beside!==near){
        near=beside;
        joining=id&&{id,plan:joinGroup(api.read().doc,id,ids,name)};
        markGroup(id,!!joining?.plan.refusal);
        tell(joining?joining.plan.refusal??joining.plan.text:near?'놓으면 이 자리에만 둡니다. 「'+near+'」에 넣으려면 묶음 제목에 놓으세요. Esc 취소':rest,!!joining?.plan.refusal);
        tag.hidden=!joining;tag.textContent=joining?joining.plan.refusal??joining.plan.text:'';
        tag.classList.toggle('no',!!joining?.plan.refusal);
      }
      if(joining)Object.assign(tag.style,{left:Math.max(4,Math.min(innerWidth-tag.offsetWidth-4,event.clientX+16))+'px',top:(event.clientY+24+tag.offsetHeight>innerHeight?event.clientY-tag.offsetHeight-14:event.clientY+24)+'px'});
    }
    const go=event=>{
      last=event;
      const at=lens.at(event);
      moving=shifted(api.read().doc,ids,at.x-start.x,at.y-start.y);
      place();aim(event);
      roll(event,go,press);
    };
    const finish=()=>{
      still();markGroup(null);
      root.classList.remove('moving','adopting');tag.hidden=true;tag.textContent='';
      for(const {node} of cards.values())node.classList.remove('held');
      moving=joining=null;
    };
    return {
      begin(){
        look(null);
        ids=withChosen(ids);
        root.classList.add('moving');
        root.classList.toggle('adopting',!layout.groups.some(g=>g.ids.some(id=>ids.includes(id))));
        for(const id of ids)cards.get(layout.holder(id))?.node.classList.add('held');
        tell(rest);
      },
      move:event=>go({clientX:event.clientX,clientY:event.clientY}),
      end(){
        const to=moving,into=joining?.plan;
        finish();
        if(into?.refusal){place();tell('옮기지 않았습니다. '+into.refusal,true);api.notice('옮기지 않았습니다. '+into.refusal);}
        else if(into){told='';if(!batch.take(into.document,into.text+' · 실행 취소로 되돌릴 수 있습니다.'))draw();else reveal(layout.holder(ids[0]));}
        else if(to&&last)settle(ids,to);else place();
      },
      cancel(){finish();told='';say();place();}
    };
  }
  function settle(ids,to,coalesce=''){
    const {doc}=api.read(),n=new Set(ids.map(layout.holder)).size;
    told='';
    if(!api.setBoard(placeNodes(doc,to),{coalesce,message:coalesce?'':'노드 '+(n>1?n+'개':'「'+(idsOf(layout.holder(ids[0])).length>1?layout.groups.find(g=>g.ids.includes(ids[0])).name:name(cueOf(ids[0])))+'」')+'의 자리를 옮겼어요. 효과의 위치·시간·순서는 그대로입니다.'}))draw();
  }
  /** Drawn over nodes, a rectangle chooses them. */
  function catching(press){
    const start=lens.at(press),also=press.ctrlKey||press.metaKey||press.shiftKey?batch.ids:[];
    let caught=[];
    const go=event=>{
      const at=lens.at(event),all=lens.at({clientX:body.getBoundingClientRect().right,clientY:body.getBoundingClientRect().bottom}),box={x:Math.max(lens.seen().x-8/lens.zoom,Math.min(start.x,at.x)),y:Math.max(Math.min(0,lens.seen().y),Math.min(start.y,at.y))};
      Object.assign(box,{right:Math.min(all.x,Math.max(start.x,at.x)),bottom:Math.min(all.y,Math.max(start.y,at.y))});
      Object.assign(lasso.style,{left:box.x+'px',top:box.y+'px',width:box.right-box.x+'px',height:box.bottom-box.y+'px'});
      const on=seats.filter(s=>s.x<box.right&&s.x+CARD.width>box.x&&s.y<box.bottom&&s.y+CARD.height>box.y).map(s=>s.key);
      const ids=[...also,...on.flatMap(idsOf)];
      caught=api.read().doc.cues.map(c=>c.id).filter(id=>ids.includes(id));
      for(const [key,{node}] of cards)node.classList.toggle('caught',on.includes(key));
      tell(caught.length?'레이어 '+caught.length+'개 · 놓으면 함께 선택합니다. Esc 취소':'고를 노드를 네모로 감싸세요. Esc 취소');
      roll(event,go,press);
    };
    const finish=()=>{still();lasso.hidden=true;root.classList.remove('catching');for(const {node} of cards.values())node.classList.remove('caught');told='';say();};
    return {
      begin(){lasso.hidden=false;root.classList.add('catching');},
      move:event=>go({clientX:event.clientX,clientY:event.clientY}),
      end(){finish();if(caught.length>1)batch.pickAll(caught);else if(caught.length)api.select(caught[0],true);},
      cancel:finish
    };
  }
  const cancelDrag=dragGesture(field,event=>{
    const {target}=event;
    if(ended||wire||target.closest('input,form,[data-port],.graph-beats,.graph-empty,.reach'))return null;
    // The bars of the field are no part of what is in it.
    const r=field.getBoundingClientRect();
    if(event.clientX>r.left+field.clientLeft+field.clientWidth||event.clientY>r.top+field.clientTop+field.clientHeight)return null;
    const node=target.closest('[data-node],[data-fold]'),head=target.closest('.graph-head');
    if(node)return carry(node.dataset.node?[node.dataset.node]:groupOf(node.dataset.fold).ids,event);
    return head?carry(groupOf(head.parentNode.dataset.group).ids,event):catching(event);
  });
  const ARROWS={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  field.addEventListener('keydown',event=>{
    const node=event.target.closest('.graph-name')?.closest('[data-node],[data-fold]'),way=ARROWS[event.key];
    if(!node||!way||wire||event.ctrlKey||event.metaKey||event.altKey)return;
    event.preventDefault();
    const ids=withChosen(node.dataset.node?[node.dataset.node]:groupOf(node.dataset.fold).ids),by=STEP*(event.shiftKey?5:1),to=shifted(api.read().doc,ids,way[0]*by,way[1]*by);
    settle(ids,to,'nodes '+ids.join());
    const {x,y}=to[ids[0]];
    tell('노드의 자리 가로 '+x+', 세로 '+y+' · 화살표 키로 옮기는 중');
    reveal(layout.holder(ids[0]));
  });
  arrange.onclick=()=>{
    api.setBoard(arrangeNodes(api.read().doc),{message:'노드를 레이어 순서대로 다시 정렬했어요. 실행 취소로 놓았던 자리로 돌아갑니다.'});
    lens.home();
    reveal(layout.holder(api.read().selectedId));
  };

  // ---- groups
  function fold(id,on){
    const {doc}=api.read(),{name:title}=groupOf(id);
    closeName();
    api.setBoard(foldGroup(doc,id,on),{message:'「'+title+'」'+josa(title,'을')+(on?' 접었어요. 레이어와 연결은 그대로이고, ▸로 다시 펼칩니다.':' 펼쳤어요. 노드가 접기 전 자리로 돌아왔습니다.')});
    const next=on?cards.get(foldKey(id))?.open:boxes.get(id)?.fold;
    reveal(on?foldKey(id):groupOf(id).ids[0]);
    next?.focus({preventScroll:true});
  }
  function closeName(){naming?.node.remove();naming=null;}
  function rename(id){
    closeName();
    const group=groupOf(id),box=boxes.get(id);
    if(!group||!box)return;
    const {node,input}=parts.nameField(group,text=>{
      if(naming?.node!==node)return;
      closeName();
      if(text!==null&&text.trim()!==group.name)batch.rename(id,text);
      boxes.get(id)?.rename.focus({preventScroll:true});
    });
    naming={id,node,input,was:group.name};
    box.node.append(node);
    bring(node.getBoundingClientRect());
    input.focus({preventScroll:true});input.select();
  }
  // A press beside it is as good as 확인.
  document.addEventListener('pointerdown',event=>{
    if(naming&&!naming.node.contains(event.target)){const {id,input,was}=naming;closeName();if(input.value.trim()&&input.value.trim()!==was)batch.rename(id,input.value);}
  },true);

  // ---- what is looked at
  function look(next){
    if(wire||moving||JSON.stringify(next)===JSON.stringify(seen))return;
    seen=next;drawWires();
  }
  field.addEventListener('pointerover',event=>{
    if(wire||event.buttons)return;
    const node=event.target.closest(HOLDERS),g=event.target.closest('.graph-wire[data-id]');
    look(node?.dataset.moment?{key:node.dataset.moment}:node?{id:node.dataset.node??node.dataset.key}:g?{id:g.dataset.id}:null);
  });
  field.addEventListener('pointerleave',()=>look(null));
  field.addEventListener('scroll',()=>drawWires(),{passive:true});
  new ResizeObserver(()=>{
    if(view!=='nodes'||!field.clientHeight)return;
    field.style.setProperty('--seen',field.clientHeight+'px');
    lens.resize(!!moving);drawWires();
  }).observe(field);
  /** Scrolls the field alone until a box can be seen beside the moments. */
  function bring(r){
    const f=field.getBoundingClientRect(),room=8,low=f.left+DOCK+room,right=f.left+field.clientWidth-room-PORT,bottom=f.top+field.clientHeight-room;
    if(r.left<low)field.scrollLeft-=low-r.left;else if(r.right>right)field.scrollLeft+=Math.min(r.right-right,r.left-low);
    if(r.top<f.top+room)field.scrollTop-=f.top+room-r.top;else if(r.bottom>bottom)field.scrollTop+=r.bottom-bottom;
  }
  /** What the map lies over comes out beside it, or above it where the moments are in the way. */
  function clearOf(node){
    const m=lens.covered,r=node.getBoundingClientRect(),f=field.getBoundingClientRect(),room=8;
    if(!m||r.right<=m.left||r.bottom<=m.top)return;
    if(r.left-(r.right-m.left)-room>=f.left+DOCK)field.scrollLeft+=r.right-m.left+room;else field.scrollTop+=r.bottom-m.top+room;
  }
  function reveal(key,flash=false){
    const card=cards.get(key);
    if(!card)return;
    bring(card.node.getBoundingClientRect());clearOf(card.node);
    if(!flash)return;
    card.node.classList.remove('flash');void card.node.offsetWidth;card.node.classList.add('flash');
    card.pick.focus({preventScroll:true});
  }
  const SIDES={up:'▲',down:'▼',left:'◀',right:'▶'},WORDS={up:'위',down:'아래',left:'왼쪽',right:'오른쪽'},finders={};
  away.append(el('span','','화면 밖'));
  for(const [side,sign] of Object.entries(SIDES)){
    const b=finders[side]=el('button');
    b.dataset.side=side;b.dataset.sign=sign;
    b.onclick=()=>{const next=outside()[side][0];if(next)reveal(next.key,true);};
    away.append(b);
  }
  /** The nodes whose middle cannot be seen, on the side where they are, the nearest first. */
  function outside(){
    const {x,y,width,height}=lens.seen(),found={up:[],down:[],left:[],right:[]};
    for(const s of seats){
      const cx=s.x+CARD.width/2,cy=s.y+CARD.height/2;
      const far={up:y-cy,down:cy-y-height,left:x-cx,right:cx-x-width},[side,by]=Object.entries(far).sort((a,b)=>b[1]-a[1])[0];
      if(by>0)found[side].push({key:s.key,by});
    }
    for(const group of Object.values(found))group.sort((a,b)=>a.by-b.by);
    return found;
  }
  function drawAway(){
    const found=outside();
    away.hidden=!Object.values(found).some(l=>l.length);
    for(const [side,b] of Object.entries(finders)){
      const n=found[side].length,text=b.dataset.sign+' '+n+'개';
      b.hidden=!n;
      if(b.textContent!==text)b.textContent=text;
      b.title=WORDS[side]+'에 노드 '+n+'개가 더 있습니다. 눌러서 가까운 것부터 보기';b.setAttribute('aria-label',b.title);
    }
  }

  empty.append(el('b','','아직 레이어가 없습니다'),el('span','','왼쪽 라이브러리의 재료를 여기로 끌어 놓거나 ＋로 추가하면 노드가 생기고, 왼쪽 점을 발사·비행·충돌에 이으면 함께 움직입니다.'));
  const first=el('button','primary','＋ 첫 재료 선택하기');
  first.id='graph-first';first.onclick=()=>$('layer-empty').click();
  empty.append(first);

  /** One part for every key, in this order. Those that are there already keep their focus. */
  function keep(parts,holder,keys,make){
    for(const [key,part] of parts)if(!keys.includes(key)){part.node.remove();parts.delete(key);}
    for(const [i,key] of keys.entries()){
      if(!parts.has(key))parts.set(key,make(key));
      const {node}=parts.get(key);
      if(holder.children[i]!==node)holder.insertBefore(node,holder.children[i]??null);
    }
  }
  function draw(){
    if(view!=='nodes')return;
    if(wire)cancel(),stop();
    if(moving)cancelDrag();
    const now=api.read(),{doc,selectedId}=now,names=doc.cues.map(name),twins=new Set(names.filter((n,i)=>names.indexOf(n)!==i));
    if(shown&&shown.doc!==doc)told='';
    if(shown&&shown.doc.id!==doc.id)lens.home();
    layout=layoutOf(doc);
    if(naming&&!layout.groups.some(g=>g.id===naming.id&&!g.folded))closeName();
    empty.remove();
    keep(cards,list,[...new Set(doc.cues.map(c=>layout.holder(c.id)))],key=>{const group=layout.groups.find(g=>foldKey(g.id)===key);return group?parts.makeFold(group.id):parts.makeCard(key);});
    keep(boxes,frames,layout.groups.filter(g=>!g.folded).map(g=>g.id),parts.makeFrame);
    const all=wiresOf(doc,layout);
    for(const cue of doc.cues)if(cards.has(cue.id))parts.fillCard(cards.get(cue.id),cue,now,layout.groups,twins);
    for(const group of layout.groups)if(group.folded)parts.fillFold(cards.get(foldKey(group.id)),group,now,all);else parts.fillFrame(boxes.get(group.id),group,now);
    if(!doc.cues.length)body.append(empty);
    arrange.disabled=!isFree(doc);
    root.classList.toggle('without-beats',!doc.beats);root.classList.toggle('in-seconds',links.unit!=='frame');
    for(const [key,{row,none,port,count}] of Object.entries(moments)){
      row.hidden=!doc.beats;none.hidden=!!doc.beats;
      port.disabled=!doc.cues.length;
      port.setAttribute('aria-label',linkNames[key]+' 연결점');
      port.title='레이어 노드로 끌면 그 레이어가 '+linkNames[key]+'에 맞춰집니다.';
      if(doc.beats)count.set('',{launch:doc.beats.launch,flight:doc.beats.hit-doc.beats.launch,hit:doc.beats.hit}[key],false,({launch:'발사만 옮기기 · 비행 길이가 바뀝니다',flight:'비행 길이를 바꾸면 충돌이 옮겨집니다',hit:'충돌만 옮기기 · 비행 길이가 바뀝니다'})[key]+' · ↑↓ 1장, Shift 5장');
    }
    fit.textContent=doc.beats?'줄에 맞춤':'선택한 줄로 기준 만들기';
    fit.disabled=!selectedId;clear.hidden=!doc.beats;
    place();
    if(shown?.selectedId!==selectedId)reveal(layout.holder(selectedId));
    shown={doc,selectedId};
    say(hint.classList.contains('no')&&!!told);
  }
  /** Only what is seen changes: not the work, the choice, the moment that is looked at or the steps back. */
  function setView(next){
    if(next===view)return;
    if(view==='timeline')held.tracks=[tracks.scrollTop,tracks.scrollLeft];
    else{held.nodes=[field.scrollTop,field.scrollLeft];cancel();cancelDrag();stop();closeName();}
    view=next;
    root.hidden=arrange.hidden=view!=='nodes';
    sequence.classList.toggle('as-nodes',view==='nodes');
    for(const [key,button] of Object.entries(choices))button.setAttribute('aria-pressed',String(key===view));
    if(view==='nodes'){draw();if(held.nodes)[field.scrollTop,field.scrollLeft]=held.nodes;reveal(layout.holder(api.read().selectedId));}
    else if(held.tracks)[tracks.scrollTop,tracks.scrollLeft]=held.tracks;
  }
  for(const [key,button] of Object.entries(choices))button.onclick=()=>{
    setView(key);
    try{localStorage.setItem(KEY,key);}catch{}
  };
  return {draw,cancel(){cancel();cancelDrag();stop();},rename,get view(){return view;},
    /** The view that was used last. */
    restore(){try{if(localStorage.getItem(KEY)==='nodes')setView('nodes');}catch{}},
    /** What a material that is dragged here from the library is over: a moment {key}, a layer {id}, a {group} by its name line or folded, or an empty spot {at}. */
    under(event){
      const hit=view==='nodes'&&document.elementFromPoint(event.clientX,event.clientY);
      if(!hit||!field.contains(hit))return null;
      const node=hit.closest(HOLDERS);
      if(node)return heldBy(node);
      if(hit.closest('.graph-beats'))return null;
      const at=lens.at(event),px=at.x-origin.x,py=at.y-origin.y,group=groupAt(at);
      if(group)return {group:group.id};
      return {at:placeAround(px,py),near:frameAt(at)?.name};
    },
    /** Shows what letting go there would do. Without a pointer the drag is over. */
    aim(event,to,plan,again){
      still();
      root.classList.toggle('receiving',!!event);
      // Where nothing can be added at all no group offers itself.
      root.classList.toggle('shut',!!event&&!to&&!!plan?.refusal);
      markGroup(to?.group,!!plan?.refusal);
      for(const {node,to:own} of holders())if(!own.group){node.classList.toggle('over',!!to&&sameEnd(to,own)&&!plan.refusal);node.classList.toggle('no',!!to&&sameEnd(to,own)&&!!plan.refusal);}
      spot.hidden=!to?.at||!!plan.refusal;
      if(!spot.hidden)Object.assign(spot.style,{left:origin.x+to.at.x+'px',top:origin.y+to.at.y+'px'});
      tell(plan?.refusal??plan?.text??'',!!plan?.refusal);
      if(event&&view==='nodes')roll(event,again);
    }};
}
