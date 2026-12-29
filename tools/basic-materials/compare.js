// The twelve basic materials before and after: the drawing of a layer from before the versions beside the one a new layer has.
import {basicItems} from '../../studio/materials/library-items.js';
import {compileProject,frameToRGBA,renderProject} from '../../src/core/runtime.js';
import {createCatalogCueProject,createDefaultCue,createGuidedCue,guidedEffect} from '../../src/core/guided-authoring.js';
import {setOption} from '../../src/effects/material-options.js';
import {redrawnOf} from '../../src/effects/basic-materials/edition.js';

const $=id=>document.getElementById(id),el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
const FPS=30,TILES=8,TINTS=[['','기본색'],['#4b9dff','파랑'],['#69d36d','초록'],['#ff70b7','분홍'],['#e9edf5','흰색']];
// The pieces of the first Studio have three palettes in place of a colour.
const PALETTES=['','ice','ice','violet','ice'];
const shapesOf=id=>guidedEffect({},id).options.find(o=>o.key==='style')?.values??[null];
const all=basicItems.flatMap(item=>shapesOf(item.id).map(style=>({key:style?item.id+'/'+style:item.id,item,style})));
const given=new URLSearchParams(location.search),number=(key,fallback)=>given.has(key)&&Number.isFinite(+given.get(key))?+given.get(key):fallback;
const state={
  view:['one','all','cards'].includes(given.get('view'))?given.get('view'):'one',
  shape:all.find(s=>s.key===given.get('shape'))??all[0],seed:Math.max(0,Math.floor(number('seed',5))),tint:number('tint',0),
  ground:given.get('ground')??'#101722',pass:given.get('pass')??'composite',gray:given.get('gray')==='1',
  zoom:number('zoom',2),speed:number('speed',1),frame:number('frame',-1),playing:given.get('play')!=='0'&&!given.has('frame')
};

// ---- one drawing: the same cue but for its version
const cueOf=({item,style},redrawn)=>{
  const cue=(redrawn?createDefaultCue:createGuidedCue)(item.id),spec=guidedEffect({},item.id);
  if(style)setOption(spec,cue,'style',style);
  if(state.tint){
    if('color' in cue.options)cue.options.color=TINTS[state.tint][0];
    else if(spec.options.find(o=>o.key==='palette')?.values.includes(PALETTES[state.tint]))cue.options.palette=PALETTES[state.tint];
  }
  return cue;
};
const drawing=(shape,redrawn)=>{
  const project=createCatalogCueProject(cueOf(shape,redrawn),state.seed),compiled=compileProject(project),frames=Math.max(1,Math.round(project.duration*FPS));
  return {project,frames,paint(canvas,n){
    const {frame}=renderProject(project,Math.min(n/FPS+1e-4,project.duration-1e-4),{compiled,planesOnly:true});
    if(canvas.width!==project.width||canvas.height!==project.height){canvas.width=project.width;canvas.height=project.height;}
    canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(frameToRGBA(frame,state.pass,state.pass==='light'?'#000000':state.ground)),project.width,project.height),0,0);
  }};
};
// The part of the picture that any of these frames uses, the same for all of them, so that both rows are cut alike.
const cutOf=pictures=>{
  let x0=1e9,y0=1e9,x1=0,y1=0;
  for(const c of pictures){
    const {width:w,height:h}=c,d=new Uint32Array(c.getContext('2d').getImageData(0,0,w,h).data.buffer),empty=d[0];
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++)if(d[i]!==empty){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  }
  const {width,height}=pictures[0],x=Math.max(0,x0-6),y=Math.max(0,y0-6);
  return x1<x0?[0,0,width,height]:[x,y,Math.min(width,x1+7)-x,Math.min(height,y1+7)-y];
};
const film=(shape,pair,wide)=>{
  const box=el('div',null,'film'),at=Array.from({length:TILES},(_,i)=>Math.floor((i+.35)/TILES*pair[0].frames)),pictures=[];
  for(const [row,d] of pair.entries())for(const n of at){
    const b=el('button'),canvas=el('canvas');
    b.setAttribute('aria-label',(row?'다시 그린 그림 ':'이전 그림 ')+n+'프레임');b.dataset.frame=n;
    b.onclick=()=>{Object.assign(state,{view:'one',shape,frame:n,playing:false});show();scrollTo(0,0);};
    d.paint(canvas,n);pictures.push(canvas);b.append(canvas);box.append(b);
  }
  // Whole steps only: a pixel of the picture is a square of whole pixels on the screen.
  const [x,y,w,h]=cutOf(pictures),zoom=Math.max(1,Math.min(4,Math.floor(wide/TILES/w)));
  for(const canvas of pictures){
    const part=canvas.getContext('2d').getImageData(x,y,w,h);
    canvas.width=w;canvas.height=h;canvas.getContext('2d').putImageData(part,0,0);
    canvas.style.width=w*zoom+'px';
  }
  box.append(...at.map(n=>el('span',n+'F · '+(n/FPS).toFixed(2)+'초')));
  return box;
};

// ---- one shape at a time
let pair,frame=0,last=0;
function paint(){
  pair[0].paint($('old'),frame);pair[1].paint($('new'),frame);
  $('time').value=frame;$('clock').textContent=frame+' / '+(pair[0].frames-1)+'F · '+(frame/FPS).toFixed(2)+'초';
  for(const b of $('strip').querySelectorAll('button'))b.classList.toggle('on',+b.dataset.frame===frame);
}
function keepAddress(){
  const p=new URLSearchParams({view:state.view});
  if(state.view==='one'){p.set('shape',state.shape.key);p.set('zoom',state.zoom);p.set('speed',state.speed);if(!state.playing){p.set('play','0');p.set('frame',frame);}}
  if(state.view!=='cards'){p.set('seed',state.seed);if(state.tint)p.set('tint',state.tint);if(state.ground!=='#101722')p.set('ground',state.ground);if(state.pass!=='composite')p.set('pass',state.pass);if(state.gray)p.set('gray','1');}
  history.replaceState(null,'','?'+p);
}
function press(){$('play').textContent=state.playing?'Ⅱ 멈춤':'▶ 재생';}
function one(){
  const {item}=state.shape,options=all.filter(s=>s.item===item);
  $('materials').replaceChildren(...basicItems.map(i=>{const b=el('button',i.title);b.setAttribute('aria-pressed',String(i===item));b.dataset.material=i.id;b.onclick=()=>pick(all.find(s=>s.item===i));return b;}));
  $('shapes').hidden=options.length<2;
  $('shapes').replaceChildren(...options.map(s=>{const b=el('button',s.style);b.setAttribute('aria-pressed',String(s===state.shape));b.dataset.shape=s.key;b.onclick=()=>pick(s);return b;}));
  pair=[drawing(state.shape,false),drawing(state.shape,true)];
  for(const [id,d] of [['old',pair[0]],['new',pair[1]]]){
    $(id).style.width=d.project.width*state.zoom+'px';
    $(id+'-size').textContent=d.project.width+'×'+d.project.height+' · '+d.project.duration.toFixed(2)+'초';
  }
  $('time').max=pair[0].frames-1;
  frame=state.frame<0?0:Math.min(state.frame,pair[0].frames-1);state.frame=-1;
  const glow=cueOf(state.shape,true).options.glow,was=cueOf(state.shape,false).options.glow;
  $('words').textContent=redrawnOf(state.shape.style??item.id).hint+(glow!==was?' 새로 추가할 때의 발광 강도만 '+(was??0)+'에서 '+glow+'로 올렸습니다.':'');
  $('strip').replaceChildren(film(state.shape,pair,$('strip').clientWidth-50));
  press();paint();
}
const pick=shape=>{state.shape=shape;show();};

// ---- all of them, drawn as they come into sight
let watch;
function overview(){
  watch?.disconnect();
  watch=new IntersectionObserver(list=>{for(const {isIntersecting,target} of list)if(isIntersecting){
    watch.unobserve(target);const shape=all.find(s=>s.key===target.dataset.shape);
    target.lastChild.replaceWith(film(shape,[drawing(shape,false),drawing(shape,true)],target.clientWidth-216));target.dataset.ready='';
  }},{rootMargin:'400px'});
  $('rows').replaceChildren(...all.map(shape=>{
    const row=el('div',null,'row'),head=el('div');
    head.append(el('h2',shape.style??shape.item.title),el('span',shape.style?shape.item.title:'Studio 조각'));
    row.dataset.shape=shape.key;row.append(head,el('div'));row.style.minHeight='170px';watch.observe(row);return row;
  }));
}

// ---- where every card of the earlier list went
let table;
async function cards(){
  if(!table){
    const {correspondence,counts}=await import('./correspondence.js'),n=v=>v.toLocaleString('ko-KR');
    const plain=t=>t.normalize('NFC').toLowerCase(),rows=correspondence.map(r=>({...r,terms:plain([r.name,r.source,...r.ids,...r.cards,...r.cardIds,r.shapes].join(' '))}));
    $('counts').append(...[
      ['이전 카드',n(counts.before)+'장','기본 '+counts.basic+' · 공용 '+counts.shared+' · 분리 '+counts.separate+' · 효과 조각 '+n(counts.partCards)],
      ['통합 뒤 카드',n(counts.after)+'장','여러 모양을 묶은 '+counts.joined+'장 · 한 효과에만 있는 그림 '+counts.single+'장'],
      ['고를 수 있는 모양',n(counts.shapes)+'가지','고유 모양과 공용 재료 '+counts.ownShapes+' · 효과 조각 '+n(counts.shapes-counts.ownShapes)],
      ['그림이 같은 조각',counts.alike+'쌍','기준점과 원래 시작 시점이 달라 각각 고릅니다. 목록에서 뺀 재료는 없습니다']
    ].map(([a,b,c])=>{const d=el('div'),dd=el('dd',b);dd.append(el('small',c));d.append(el('dt',a),dd);return d;}));
    let limit=200;
    table=()=>{
      const words=plain($('find').value).trim().split(/\s+/),found=rows.filter(r=>words.every(w=>r.terms.includes(w)));
      $('found').textContent=n(found.length)+'장';$('more').hidden=found.length<=limit;
      $('table').replaceChildren(...found.slice(0,limit).map(r=>{
        const tr=el('tr'),to=el('td');
        r.cards.forEach((title,i)=>{const a=el('a',title);a.href='../../pages/easy.html?layers=1&material='+encodeURIComponent(r.firsts[i]);if(i)to.append(', ');to.append(a);});
        tr.append(el('td',r.name),el('td',r.source),el('td',r.ids.length>4?r.ids.slice(0,4).join(', ')+' 외 '+(r.ids.length-4)+'개':r.ids.join(', ')),to,el('td',r.shapes));return tr;
      }));
    };
    $('find').oninput=()=>{limit=200;table();};$('more').onclick=()=>{limit+=400;table();};
  }
  table();
}

function show(){
  for(const id of ['one','all','cards'])$(id).hidden=id!==state.view;
  for(const b of $('views').children)b.setAttribute('aria-pressed',String(b.dataset.view===state.view));
  $('switches').hidden=state.view==='cards';
  const main=document.querySelector('main');
  main.style.setProperty('--ground',state.pass==='light'?'#000':state.ground);main.classList.toggle('gray',state.gray);
  if(state.view==='one')one();else if(state.view==='all')overview();else cards();
  keepAddress();
}
$('tint').append(...TINTS.map(([,name],i)=>new Option(name,i)));
for(const key of ['seed','tint','ground','pass','zoom','speed']){
  $(key).value=state[key];
  $(key).onchange=()=>{state[key]=['ground','pass'].includes(key)?$(key).value:Math.max(0,Math.floor(+$(key).value*100)/100);state.frame=frame;show();};
}
$('gray').checked=state.gray;$('gray').onchange=()=>{state.gray=$('gray').checked;state.frame=frame;show();};
for(const b of $('views').children)b.onclick=()=>{state.view=b.dataset.view;show();};
$('time').oninput=()=>{state.playing=false;frame=+$('time').value;press();paint();keepAddress();};
$('play').onclick=()=>{state.playing=!state.playing;press();keepAddress();};
let left=0;
requestAnimationFrame(function step(now){
  if(state.view==='one'&&state.playing&&!document.hidden){
    left+=Math.min(200,now-last)*state.speed/1000*FPS;
    if(left>=1){frame=(frame+Math.floor(left))%pair[0].frames;left%=1;paint();}
  }
  last=now;requestAnimationFrame(step);
});
show();
document.documentElement.dataset.ready='';
