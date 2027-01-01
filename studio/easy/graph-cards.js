import {bothText,frameTime,framesOf} from './frame-time.js';
import {gapsOf,linkNames,linkText} from './layer-links.js';
import {GROUP_NAME,groupColour} from './layer-groups.js';
import {foldKey} from './node-board.js';
import {josa} from '../josa.js';

// What a node shows. Where it stands and what a drag does to it is the matter of link-graph.js.
export const el=(tag,cls='',text)=>{
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(text!==undefined)node.textContent=text;
  if(tag==='button')node.type='button';
  return node;
};
export const svg=(tag,attrs)=>{
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
  return node;
};
const small=(cls,text,title,act)=>{const b=el('button',cls,text);b.title=title;b.setAttribute('aria-label',title);b.onclick=act;return b;};
const kinds={launch:'발사에 맞춤',flight:'비행 길이에 맞춤',hit:'충돌에 맞춤'};
/** There is no room in a node for the longer name. */
const short=key=>linkNames[key].replace(/\(.*/,'');
export const GROUP_IDEAS=['발사','비행','폭발','잔여 효과'];

/** `act` is what the parts of a node can do: press, set, show, fold, all, rename, dissolve. */
export function createGraphCards(api,act){
  const {links,batch}=api,name=api.title;
  const cueOf=id=>api.read().doc.cues.find(c=>c.id===id);
  const frames=()=>links.unit==='frame';
  const show=(time,signed)=>{
    const n=frames()?framesOf(time).count:Number(time.toFixed(3));
    return (n<0?'−':signed&&n>0?'+':'')+Math.abs(n);
  };
  const span=(from,to)=>show(from)+'~'+show(to),unit=()=>frames()?'장':'초';

  /** A number that is typed, or moved with the arrow keys. `take` gets it in the unit that is on, `step` a number of steps. */
  function number(label,take,step){
    const wrap=el('label','graph-number'),text=el('span'),input=el('input'),unit=el('i');
    input.type='text';input.inputMode='decimal';input.autocomplete='off';
    input.dataset.value='';
    const back=()=>{input.value=input.dataset.value;};
    input.onchange=()=>{
      const typed=input.value.replace(/[−–]/,'-').replace(/[+장초\s]/g,''),value=Number(typed);
      const same=value===Number(input.dataset.value.replace('−','-'));
      if(!typed||!Number.isFinite(value)||frames()&&!Number.isInteger(value)||same||!take(value))back();
    };
    input.onkeydown=event=>{
      if(event.key==='Escape'){back();return;}
      if(event.key==='Enter'){input.blur();input.focus();input.select();return;}
      if(!['ArrowUp','ArrowDown'].includes(event.key)||input.value!==input.dataset.value)return;
      event.preventDefault();
      step((event.key==='ArrowUp'?1:-1)*(event.shiftKey?5:1));
    };
    input.onfocus=()=>input.select();
    wrap.append(text,input,unit);
    return {node:wrap,input,set(caption,time,signed,about){
      const value=show(time,signed);
      text.textContent=caption;unit.textContent=frames()?'장':'초';
      // What somebody is typing at this moment stays.
      if(document.activeElement!==input||input.value===input.dataset.value)input.value=value;
      input.dataset.value=value;
      if(signed)input.style.width=Math.max(24,9+7*value.length)+'px';
      input.setAttribute('aria-label',label+' ('+unit.textContent+')');
      wrap.title=about;
    }};
  }

  // ---- a layer
  function makeCard(id){
    const node=el('div','graph-node'),pick=el('button','graph-name'),title=el('b'),note=el('small'),art=el('span','graph-art'),order=el('i','graph-order'),picture=el('span'),words=el('span','graph-words');
    node.dataset.node=id;
    art.append(picture,order);words.append(title,note);pick.append(art,words);
    // Any spot of the node that does nothing of its own chooses it.
    node.onclick=event=>{if(!event.target.closest('button:not(.graph-name),input,label'))act.press(id,event);};
    const row=el('div','graph-row'),time=el('div','graph-time'),kept=el('b'),gaps=el('div','graph-gaps');
    const ports={time:el('button','graph-port time'),in:el('button','graph-port in'),out:el('button','graph-port out')};
    const free=small('graph-free','✕','시간 연결 풀기',()=>{if(act.set('time',id,''))ports.time.focus({preventScroll:true});});
    const gapStep=(which,steps)=>{
      const doc=api.read().doc,now=gapsOf(doc,cueOf(id))[which],by=frames()?frameTime(steps):steps/100;
      links.setGap(id,which,now+by,{coalesce:'gap-'+which+id});
    };
    const gap=which=>number({start:'기준에서 시작까지',end:'충돌에서 끝까지'}[which],value=>links.setGap(id,which,frames()?frameTime(value):value),steps=>gapStep(which,steps));
    const start=gap('start'),end=gap('end');
    gaps.append(start.node,end.node);time.append(kept,free,gaps);
    for(const {input} of [start,end])input.addEventListener('focus',()=>{if(api.read().selectedId!==id)api.select(id,false,true);});
    const place=el('div','graph-place'),target=el('button','graph-target'),still=small('graph-free','✕','위치 따라가기 풀기',()=>{if(act.set('place',id,''))ports.in.focus({preventScroll:true});});
    place.append(target,still);row.append(time,place);
    for(const [key,port] of Object.entries(ports))port.dataset.port=key;
    node.append(pick,row,...Object.values(ports));
    return {id,node,pick,title,note,picture,order,time,kept,free,gaps,start,end,place,target,still,ports};
  }
  function fillCard(card,cue,{doc,selectedId},groups,twins){
    const {node}=card,n=doc.cues.indexOf(cue)+1,title=name(cue)+(twins.has(name(cue))?' · '+n+'번째 줄':'');
    node.dataset.link=cue.link??'';
    node.classList.toggle('muted',!cue.enabled);
    node.classList.toggle('primary',cue.id===selectedId);
    node.classList.toggle('chosen',batch.has(cue.id));
    card.title.classList.toggle('user-label',!!api.literalTitle?.(cue));
    card.pick.dataset.userPrefix=api.literalTitle?.(cue)?name(cue):'';
    card.title.textContent=name(cue);card.order.textContent=n;
    card.note.textContent=cue.enabled?span(cue.delay,cue.delay+cue.duration):'꺼짐';
    card.pick.title=title+' · '+n+'번째 줄 · 시작 '+bothText(cue.delay)+' · 길이 '+bothText(cue.duration)+(cue.enabled?'':' · 꺼짐')+'\n끌어서 옮기기 · 화살표 키 한 칸, Shift 다섯 칸';
    card.pick.setAttribute('aria-label',title+' 노드 선택');
    card.pick.setAttribute('aria-pressed',String(batch.has(cue.id)));
    // The picture is drawn again only when the material itself has changed.
    const look=lookOf(doc,cue);
    if(card.look!==look){card.look=look;card.picture.replaceChildren(api.thumb(cue));}
    const at=groups.findIndex(g=>g.ids.includes(cue.id));
    node.classList.toggle('grouped',at>=0);
    if(at>=0)node.style.setProperty('--group',groupColour(at));
    // ---- the time
    const gap=gapsOf(doc,cue),flies=cue.link==='flight';
    card.kept.textContent=cue.link?short(cue.link):'연결 안 함';
    card.free.hidden=!cue.link;card.gaps.hidden=!gap;card.end.node.hidden=!flies;
    if(gap){
      const from=flies?'발사':linkNames[cue.link],keys=' · ↑↓ 1장, Shift 5장';
      card.start.set('',gap.start,true,from+'에서 시작까지'+(frames()?keys:''));
      if(flies)card.end.set('~',gap.end,true,'충돌에서 끝까지'+(frames()?keys:''));
    }
    card.time.title=cue.link?linkText(doc,cue,frames())+' · '+kinds[cue.link]:'발사, 비행, 충돌에 연결하지 않은 줄입니다. 기준을 옮겨도 그대로 있습니다.';
    // ---- the place
    const followers=doc.cues.filter(c=>c.follow===cue.id),followed=cue.follow&&cueOf(cue.follow);
    node.classList.toggle('follows',!!followed);node.classList.toggle('leads',!!followers.length);
    card.place.hidden=!followed&&!followers.length;
    card.target.textContent=followed?'↳ '+name(followed):'본체 '+followers.length;
    card.target.title=followed?'「'+name(followed)+'」의 위치를 따라감 · 거리 가로 '+cue.offsetX+', 세로 '+cue.offsetY+'px · 눌러서 본체 노드 보기':
      followers.length?followers.map(c=>'「'+name(c)+'」').join(', ')+josa(name(followers.at(-1)),'이')+' 이 위치를 따라옴 · 눌러서 보기':'';
    card.target.onclick=()=>{
      const next=followed??followers[(followers.findIndex(c=>c.id===card.went)+1)%followers.length];
      card.went=next.id;act.show(next.id);
    };
    card.still.hidden=!followed;
    const {time,in:into,out}=card.ports;
    time.setAttribute('aria-label','「'+title+'」 시간 연결점 · '+(cue.link?linkNames[cue.link]+'에 연결됨':'연결 안 함'));
    time.title=cue.link?'다른 기준으로 끌면 바뀌고, 빈 곳에 놓으면 풀립니다.':'발사, 비행, 충돌로 끌어 연결하세요.';
    into.setAttribute('aria-label','「'+title+'」 따라가기 연결점 · '+(followed?'「'+name(followed)+'」'+josa(name(followed),'을')+' 따라감':'연결 안 함'));
    into.title=followed?'다른 본체로 끌면 바뀌고, 빈 곳에 놓으면 풀립니다.':'본체로 끌면 이 레이어가 그 위치를 따라갑니다.';
    out.setAttribute('aria-label','「'+title+'」 본체 연결점 · '+(followers.length?followers.length+'줄이 따라옴':'따라오는 줄 없음'));
    out.title='다른 레이어로 끌면 그 레이어가 이 위치를 따라옵니다.';
    time.classList.toggle('on',!!cue.link);into.classList.toggle('on',!!followed);out.classList.toggle('on',!!followers.length);
  }
  const lookOf=(doc,cue)=>JSON.stringify([cue.effect,cue.options,cue.group?.seed??doc.seed]);
  const members=(doc,group)=>doc.cues.filter(c=>group.ids.includes(c.id));
  /** How many layers there are in a group, and their time where there is room for it. */
  const sayMembers=(note,cues)=>note.replaceChildren(cues.length+'개',el('span','graph-span',' · '+span(Math.min(...cues.map(c=>c.delay)),Math.max(...cues.map(c=>c.delay+c.duration)))+unit()));

  // ---- a group that is folded: one node for all of its layers
  function makeFold(id){
    const node=el('div','graph-node graph-fold'),pick=el('button','graph-name'),title=el('b'),note=el('small'),art=el('span','graph-art'),words=el('span','graph-words'),outside=el('div','graph-row graph-outside');
    const open=small('graph-open','▸','',()=>act.fold(id,false)),dots=el('span','graph-dots');
    node.dataset.fold=id;node.dataset.key=foldKey(id);
    words.append(title,note);pick.append(art,words);
    node.onclick=event=>{if(!event.target.closest('button:not(.graph-name)'))act.pressFold(id,event);};
    open.setAttribute('aria-expanded','false');
    node.append(pick,open,outside,dots);
    return {id,node,pick,title,note,art,outside,open,dots};
  }
  /** The connections that go out of a group are told apart from what is in it. */
  function fillFold(card,group,{doc,selectedId},wires){
    const cues=members(doc,group),{node}=card,key=node.dataset.key,own=wires.filter(w=>w.to===key||w.from===key);
    node.style.setProperty('--group',groupColour(group.index));
    node.classList.toggle('primary',group.ids.includes(selectedId));
    node.classList.toggle('chosen',group.ids.every(id=>batch.has(id)));
    node.classList.toggle('muted',cues.every(c=>!c.enabled));
    card.title.dataset.literal='';card.title.textContent=group.name;sayMembers(card.note,cues);
    const look=cues.slice(0,4).map(c=>lookOf(doc,c)).join();
    if(card.look!==look){card.look=look;card.art.replaceChildren(...cues.slice(0,4).map(c=>{const box=el('span');box.append(api.thumb(c));return box;}));}
    const outside=[...own.filter(w=>w.kind==='time').map(w=>[w.link,short(w.link)+' '+w.ids.length]),
      ...[['place','따라감',own.filter(w=>w.kind==='place'&&w.to===key).reduce((n,w)=>n+w.ids.length,0)],['place','본체',own.filter(w=>w.kind==='place'&&w.from===key).reduce((n,w)=>n+w.ids.length,0)]]
        .filter(([,,n])=>n).map(([cls,word,n])=>[cls,word+' '+n])];
    card.outside.title=outside.length?'묶음 밖과 이은 선 · '+outside.map(([,text])=>text).join(', ')+'\n묶음 안에서 이은 선은 펼치면 보입니다.':'묶음 밖과 이은 선이 없습니다.';
    card.outside.replaceChildren(el('small','',outside.length?'밖':'밖과 이은 선 없음'),...outside.map(([cls,text])=>el('b',cls,text)));
    const all='「'+group.name+'」 묶음 · 레이어 '+cues.length+'개: '+cues.map(name).join(', ');
    card.pick.title=all+'\n눌러서 모두 선택 · 끌어서 함께 옮기기';
    card.pick.setAttribute('aria-label','접힌 묶음 「'+group.name+'」 레이어 '+cues.length+'개 모두 선택');
    card.pick.setAttribute('aria-pressed',String(group.ids.every(id=>batch.has(id))));
    card.open.title='「'+group.name+'」 펼치기 · 노드가 접기 전 자리로 돌아옵니다';card.open.setAttribute('aria-label',card.open.title);
    // One end for each moment, and one on the side of the places.
    const ends=own.filter(w=>w.kind==='time').map(w=>w.link);
    card.dots.replaceChildren(...ends.map((link,i)=>{const dot=el('i',link);dot.style.top=foldEnd(i,ends.length)+'px';return dot;}),
      ...[['in',w=>w.to===key],['out',w=>w.from===key]].filter(([,is])=>own.some(w=>w.kind==='place'&&is(w))).map(([side])=>el('i','place '+side)));
  }

  // ---- a group that is open: a frame around its nodes
  function makeFrame(id){
    const node=el('div','graph-frame'),head=el('div','graph-head'),title=el('button','graph-group'),note=el('small');
    const fold=small('graph-tuck','▾','',()=>act.fold(id,true)),rename=small('','✎','',()=>act.rename(id)),dissolve=small('','✕','',()=>act.dissolve(id));
    node.dataset.group=id;
    fold.setAttribute('aria-expanded','true');
    title.onclick=()=>act.all(id);
    head.append(fold,title,note,rename,dissolve);node.append(head);
    return {id,node,head,title,note,fold,rename,dissolve};
  }
  function fillFrame(frame,group,{doc}){
    const cues=members(doc,group),{node}=frame;
    node.style.setProperty('--group',groupColour(group.index));
    frame.title.dataset.literal='';frame.title.textContent=group.name;sayMembers(frame.note,cues);
    frame.head.title='「'+group.name+'」 묶음 · 이 줄을 끌면 노드 '+cues.length+'개가 함께 옮겨집니다\n라이브러리의 재료나 묶음 밖의 노드를 이 줄에 놓으면 묶음에 들어갑니다';
    for(const [button,text] of [[frame.title,'「'+group.name+'」의 레이어 '+cues.length+'개 모두 선택'],[frame.fold,'「'+group.name+'」 접기'],[frame.rename,'「'+group.name+'」 이름 바꾸기'],[frame.dissolve,'「'+group.name+'」 묶음 해제 · 레이어는 그대로']]){
      button.title=text;button.setAttribute('aria-label',text);
    }
  }

  /** The name of a group is typed or taken from the usual ones. `done` gets it, or nothing if it is to stay. */
  function nameField(group,done){
    const form=el('form','graph-naming'),input=el('input'),ok=el('button','primary','확인'),ideas=el('div','graph-ideas');
    input.value=group.name;input.maxLength=GROUP_NAME;input.setAttribute('aria-label','묶음 이름');input.autocomplete='off';
    ok.type='submit';
    form.onsubmit=event=>{event.preventDefault();done(input.value);};
    form.onkeydown=event=>{
      if(event.key!=='Escape')return;
      event.preventDefault();event.stopPropagation();done(null);
    };
    for(const text of GROUP_IDEAS){const b=el('button','',text);b.onclick=()=>done(text);ideas.append(b);}
    form.append(input,ok,ideas);
    return {node:form,input};
  }
  return {number,makeCard,fillCard,makeFold,fillFold,makeFrame,fillFrame,nameField};
}
/** Where the ends of a folded node are, from its top. */
export const foldEnd=(i,count)=>24+(i-(count-1)/2)*12;
