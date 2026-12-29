import {effects,route} from './catalog.js';
const $=id=>document.getElementById(id);
const node=(tag,cls,text)=>{const el=document.createElement(tag);el.className=cls;if(text)el.textContent=text;return el;};
const params=new URLSearchParams(location.search), sections=['전체',...new Set(effects.map(e=>e.section))];
let section=sections.includes(params.get('group'))?params.get('group'):'전체';
$('search').value=params.get('q')||'';
// Links made before the registration still name the old recommendations, or no state at all.
const former={'추천':'확정','조건부':'미확정','보류':'미확정'},asked=params.get('status');
$('status').value=former[asked]??(['확정','미확정'].includes(asked)?asked:'');
const open=effects.filter(e=>!e.approved);
$('ready').textContent=effects.length-open.length;
$('scope').textContent=open.length?'미확정 '+open.length+'종':'미확정 없음';
for(const name of sections){
  const btn=node('button','',name);
  btn.onclick=()=>{section=name;filter();};
  $('sections').append(btn);
}
const worker=new Worker(new URL('./renderer.js',import.meta.url),{type:'module'});
const queued=new Set(),cards=new Map();
let busy=false;
function next(){
  if(busy||document.hidden||!queued.size)return;
  const entry=queued.values().next().value;
  queued.delete(entry);
  busy=true;
  worker.postMessage({type:'thumb',revised:true,id:entry.key,n:entry.pose,seed:entry.seed});
}
worker.onmessage=({data:m})=>{
  busy=false;
  const slot=cards.get(m.id)?.querySelector('.stub');
  if(slot&&m.type==='thumb'){
    const c=node('canvas','');c.width=m.w;c.height=m.h;
    c.getContext('2d').putImageData(new ImageData(m.rgba,m.w,m.h),0,0);
    slot.replaceWith(c);
  }else if(slot)slot.textContent='비교 화면 열기 ↗';
  next();
};
document.addEventListener('visibilitychange',next);
const observer=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){
    observer.unobserve(e.target);queued.add(effects[Number(e.target.dataset.pos)]);
  }
  next();
},{rootMargin:'150px'});
for(const [i,item] of effects.entries()){
  const card=node(item.ready?'a':'article','card');
  const status=item.state;
  const art=node('div','art'),copy=node('div','copy'),heading=node('div','heading'),sub=node('div','sub');
  card.dataset.pos=i;card.dataset.status=status;
  art.append(node('span','number',String(i+1).padStart(2,'0')),node('span','stub',item.ready?'불러오는 중':'원화 준비 중'));
  heading.append(node('span','title',item.title),node('span','grade',item.grade));
  const decision=node('span','verdict',(item.revision?'보완 후 ':'')+status+(item.ready?' ↗':''));
  decision.dataset.kind=status;
  sub.append(node('span','',item.section+' · '+item.frames+'F '+(item.loop?'반복':'단발')),decision);
  copy.append(heading,node('p','',item.revision?.detail||item.detail||item.text),sub);
  card.append(art,copy);
  cards.set(item.key,card);
  if(item.ready){card.href=route(item);observer.observe(card);}
}
function filter(){
  const q=$('search').value.trim().toLowerCase(),status=$('status').value,params=new URLSearchParams();
  const shown=effects.filter(item=>!status||item.state===status);
  if(section!=='전체'&&!shown.some(item=>item.section===section))section='전체';
  for(const b of $('sections').children){
    b.hidden=b.textContent!=='전체'&&!shown.some(item=>item.section===b.textContent);
    b.setAttribute('aria-pressed',String(b.textContent===section));
  }
  const list=shown.filter(item=>(section==='전체'||section===item.section)&&(item.title+' '+item.source+' '+item.group).includes(q));
  $('grid').replaceChildren(...list.map(item=>cards.get(item.key)));
  $('total').textContent=list.length+'종 표시';$('empty').hidden=!!list.length;
  if(q)params.set('q',q);params.set('status',status||'all');if(section!=='전체')params.set('group',section);
  history.replaceState(null,'',location.pathname+(params.size?'?'+params:''));
}
$('search').oninput=$('status').onchange=filter;
$('clear').onclick=()=>{section='전체';$('search').value=$('status').value='';filter();};
filter();
