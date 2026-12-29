import {categories} from '../../src/effects/material-parts/catalog.js';
import {namedShape,nearest,searchShapes} from '../materials/material-cards.js';

// More than this do not fit in the window at once. Fewer are all there to see, and need nothing to search with.
const MANY=12,HEAD=30;
const $=id=>document.getElementById('shape-'+id),count=n=>n.toLocaleString('ko-KR');
function el(tag,text='',cls=''){
  const node=document.createElement(tag);
  node.textContent=text;
  if(cls)node.className=cls;
  if(tag==='button')node.type='button';
  return node;
}
/** Searches at every key. While a Korean syllable is put together `typing` is true, and `search` says whether it went by the keys alone:
    then it is done once more when the syllable is finished, as nothing else tells of that. */
export function searchAsTyped(input,search){
  let loose=false;
  input.oninput=event=>{loose=search(!!event.isComposing);};
  input.addEventListener('compositionend',()=>{if(loose)loose=search(false);});
}

// The shapes of one material, to choose from beside the picture. Some have hundreds, which can be searched and narrowed by kind.
// That only changes what the list shows: the shape that is looked at, its settings and the work wait until another one is pressed.
export function createShapeChooser(root,{draw,elsewhere}){
  const query=$('query'),family=$('family'),list=$('list');
  // How each card was left, for the next time it is opened from the same list.
  const left=new Map();
  let card=null,from='',pick=null,shape=null,search='',narrowed=false,groups=[],picks=new Map(),before=null;
  const many=()=>card.shapes.length>MANY,seen=()=>[...picks.values()].filter(button=>!button.hidden);

  function group(title,shapes){
    if(!shapes.length)return;
    const head=el('h4',title),number=el('small'),next=el('button','다음 분류 ↓','shape-next'),one={head,number,next,shapes};
    if(many()){next.tabIndex=-1;next.onclick=()=>skip(one,1);head.append(number,next);}
    if(title)list.append(head);
    for(const s of shapes){
      const button=draw(s);
      button.dataset.shape=s.key;button.onclick=()=>choose(s);
      picks.set(s,button);list.append(button);
    }
    groups.push(one);
  }
  function build(found){
    const first=found.length<card.shapes.length?found:[],rest=card.shapes.filter(s=>!first.includes(s)),parts=rest.filter(s=>s.part);
    list.replaceChildren();groups=[];picks=new Map();family.length=1;
    group(many()?'목록에서 찾은 모양':'찾은 모양',first);
    group(many()?'기본·공용·분리 재료':'',rest.filter(s=>!s.part));
    for(const [id,name] of Object.entries(categories)){
      group(name,parts.filter(s=>s.kinds[0]===id));
      const n=card.shapes.filter(s=>s.kinds.includes(id)).length;
      if(n)family.add(new Option(name+' '+n,id));
    }
  }
  /** Shows what fits and leaves everything else as it is. */
  function filter(typing){
    search=query.value.trim();narrowed=!!(search||family.value);
    const what={search,category:family.value},all=count(card.shapes.length)+'가지';
    let found=narrowed?searchShapes(card,what):card.shapes;
    const loose=!!typing&&!found.length;
    if(loose)found=searchShapes(card,{...what,bySpelling:true});
    const fits=new Set(found);
    for(const [s,button] of picks)button.hidden=!fits.has(s);
    for(const g of groups){const n=g.shapes.filter(s=>fits.has(s)).length;g.head.hidden=!n;g.number.textContent=count(n);}
    const last=groups.findLast(g=>!g.head.hidden);
    for(const g of groups)g.next.hidden=g===last;
    $('count').textContent=narrowed?'찾은 모양 '+count(fits.size)+'가지 · 전체 '+all:'모양 '+all;
    $('reset').hidden=!narrowed;
    $('empty').hidden=fits.size>0;list.hidden=!fits.size;
    if(!fits.size)explain(all);
    note();rove();shade();
    return loose;
  }
  /** What is looked at stays, also when the search does not show it. */
  function note(){
    const away=!list.hidden&&!!picks.get(shape)?.hidden;
    $('note').hidden=!away;
    if(away)$('note').textContent='미리 보는 모양은 「'+(shape.title.startsWith(shape.source)?'':shape.source+' ')+shape.title+'」 그대로';
  }
  function explain(all){
    const kind=family.value,wider=kind?searchShapes(card,{search}).length:0,other=wider?null:elsewhere(search);
    const option=(label,action)=>{const button=el('button',label);button.onclick=action;return button;};
    $('empty').replaceChildren(el('p','「'+(kind?card.title+' · '+categories[kind]:card.title)+'」 안에는 「'+search+'」에 맞는 모양이 없습니다. 효과 이름이나 ID로도 찾을 수 있습니다.'),
      ...(wider?[option('모든 분류에서 보기 · '+count(wider)+'가지',()=>{family.value='';change();query.focus();})]:[]),
      ...(other?.count?[option('다른 재료에서 찾기 · '+count(other.count)+'종',other.go)]:[]),
      option('검색 지우고 '+all+' 모두 보기',clear));
  }
  /** Results are shown from the first one. Without a search the list goes back to where it was, or to what was picked since. */
  function change(typing){
    const was=narrowed;
    if(!was)before={shape,top:list.scrollTop};
    const loose=filter(typing);
    if(narrowed)list.scrollTop=0;
    else if(was&&before?.shape===shape)list.scrollTop=before.top;
    else if(was)reveal(picks.get(shape));
    keep();
    return loose;
  }
  function clear(){query.value=family.value='';change();query.focus();}
  function keep(){if(root.offsetParent)left.set(card,{from,query:query.value,family:family.value,shape,before,top:list.scrollTop});}

  function choose(s){if(s!==shape)pick(s);}
  function mark(s){
    shape=s;
    for(const [other,button] of picks)button.setAttribute('aria-pressed',String(other===s));
    note();rove();keep();
  }
  /** Scrolls as little as it takes. The heading of a kind stays on top, over what goes by below it. */
  function reveal(button){
    if(!button||button.hidden)return;
    const top=button.offsetTop-(many()?HEAD:0),bottom=button.offsetTop+button.offsetHeight+4-list.clientHeight;
    if(list.scrollTop>top)list.scrollTop=top;else if(list.scrollTop<bottom)list.scrollTop=bottom;
  }
  /** The heading that stays on top is set off from what goes by under it. */
  function shade(){
    const y=list.scrollTop,first=g=>g.shapes.map(s=>picks.get(s)).find(b=>!b.hidden);
    const top=list.offsetParent&&many()?groups.findLast(g=>!g.head.hidden&&first(g).offsetTop-y<HEAD-4):null;
    for(const g of groups)g.head.classList.toggle('over',g===top);
  }
  /** To the first shape of the next kind, or of the one before. */
  function skip(at,step){
    const shown=groups.filter(g=>!g.head.hidden),button=shown[shown.indexOf(at)+step]?.shapes.map(s=>picks.get(s)).find(b=>!b.hidden);
    if(button)list.scrollTop=button.offsetTop-HEAD;
    return button;
  }
  // ---- by keyboard: a long list is one stop of the Tab key, and the arrows go through it
  function rove(to){
    if(!many())return;
    const all=seen(),stop=to??[document.activeElement,picks.get(shape)].find(button=>all.includes(button))??all[0];
    for(const button of picks.values())button.tabIndex=button===stop?0:-1;
  }
  function go(button){
    if(!button)return;
    rove(button);reveal(button);button.focus({preventScroll:true});
  }
  function row(at,step){
    const all=seen(),rows=[...new Set(all.map(button=>button.offsetTop))],top=rows[rows.indexOf(at.offsetTop)+step],away=button=>Math.abs(button.offsetLeft-at.offsetLeft);
    return all.filter(button=>button.offsetTop===top).sort((a,b)=>away(a)-away(b))[0];
  }
  list.onkeydown=event=>{
    const at=event.target.closest('.shape-pick'),all=seen(),n=all.indexOf(at);
    if(n<0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
    const kind=()=>groups.find(g=>g.shapes.some(s=>picks.get(s)===at));
    const move={ArrowLeft:()=>all[n-1],ArrowRight:()=>all[n+1],ArrowUp:()=>row(at,-1)??(many()?query:null),ArrowDown:()=>row(at,1),
      Home:()=>all[0],End:()=>all.at(-1),PageUp:()=>skip(kind(),-1),PageDown:()=>skip(kind(),1)}[event.key];
    if(!move)return;
    event.preventDefault();event.stopPropagation();
    const to=move();
    if(to===query)query.focus();else go(to);
  };
  query.onkeydown=event=>{
    // While a syllable is put together, its keys belong to that.
    if(event.isComposing||event.keyCode===229)return;
    if(event.key==='ArrowDown'){
      event.preventDefault();
      go(seen().find(button=>button===picks.get(shape))??seen()[0]);
    }else if(event.key==='Enter'&&search){
      event.preventDefault();
      const fits=[...picks].filter(([,button])=>!button.hidden).map(([s])=>s),best=namedShape(fits,search)??nearest(fits,search).near[0];
      if(best){choose(best);reveal(picks.get(best));}
    }
  };
  searchAsTyped(query,change);
  family.onchange=()=>change();
  $('reset').onclick=clear;
  list.onscroll=()=>{shade();const state=root.offsetParent&&left.get(card);if(state)state.top=list.scrollTop;};

  return {
    /** The shapes of a card, those first that the list had found. The list stays as it is while one after the other is looked at. */
    show(next,{shape:s,found,list:at,onPick,open}){
      pick=onPick;
      if(card!==next||!open){
        const last=left.get(next)?.from===at?left.get(next):null;
        card=next;from=at;
        build(found);
        $('tools').hidden=!many();family.hidden=family.length<3;
        query.value=last?.query??'';family.value=last?.family??'';before=last?.before??null;
        filter();
      }
      mark(s);
      return many();
    },
    /** The window is there: the list goes to where it was left, and with many to choose from somebody can type at once. */
    opened(){
      const last=left.get(card);
      if(last?.from===from)list.scrollTop=last.top;else reveal(picks.get(shape));
      shade();keep();
      if(many()&&matchMedia('(hover:hover)').matches){query.focus({preventScroll:true});query.select();}
    },
    /** The shape of a card that was looked at last from this list. */
    last(of,at){const state=left.get(of);return state?.from===at?state.shape:null;}
  };
}
