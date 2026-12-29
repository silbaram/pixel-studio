// The trial page: on the left the confirmed drawing, on the right the same effect put together from modules, both at the same frame and
// seed. Below, the assembly, the settings of one module, and everything that can be put in. The page holds plain documents only; all
// drawing is done by the workers.
import {MODULES} from './kit/modules.js';
import {MATERIALS,GROUPS,BOARD} from './kit/materials.js';
import {STAGES,EVENTS} from './kit/stages.js';
import {TINTS} from './kit/bench.js';
import {RECIPES,CONFIRMED,EXAMPLES} from './kit/recipes.js';
import {ASSEMBLY_SCHEMA,KNOBS,COMMON,MOST,addModule,parseAssembly,placesFor,serializeAssembly,swapModule,tidy,validateAssembly} from './kit/document.js';
import {applySteps} from './kit/edit.js';
import {ORIGINS,PHASES,ROLES,lookAt,phaseOf,sharedBy} from './kit/roles.js';
import {Clock,Side,difference} from './player.js';
import {earlyText,lengthOf,longText,overText,spanOf} from './kit/length.js';
import {saves} from './saves.js';
import {createDocumentAutosave} from '../../studio/document-autosave.js';
import {parseSeed,randomSeed} from '../../src/core/seed.js';

const $=id=>document.getElementById(id),el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids.filter(k=>k!==null&&k!==undefined));return n;};
const press=(b,on)=>b.setAttribute('aria-pressed',String(!!on));
const link=new URLSearchParams(location.search),KEY='vfx-studio.assembly-trial.work.v1',WORK='vfx-studio/assembly-trial-work@1';
const copy=v=>structuredClone(v);

// ---- state
const S={stage:Object.hasOwn(STAGES,link.get('effect')??'')?link.get('effect'):'fireball',seed:parseSeed(link.get('seed')??'')??1,locked:false,
  work:Object.fromEntries(Object.keys(RECIPES).map(k=>[k,copy(RECIPES[k])])),past:[],picked:null,solo:null,sides:['confirmed','assembled'].includes(link.get('side'))?link.get('side'):'both',
  diff:link.get('diff')==='1',figure:['old','new'].includes(link.get('figure'))?link.get('figure'):'',background:'#0c1221',light:true,hits:link.get('loop')==='hit',kind:link.has('material')?'material':'module',
  module:MODULES.has(link.get('module'))?link.get('module'):null,material:MATERIALS.has(link.get('material'))?link.get('material'):null,paint:{size:1,tint:'fire',seed:1}};
const now=()=>S.work[S.stage],slotOf=id=>now().slots.find(s=>s.id===id),stage=()=>STAGES[S.stage];
const same=(a,b)=>JSON.stringify({...tidy(a),name:'',seed:0})===JSON.stringify({...tidy(b),name:'',seed:0});

// ---- the two sides and their clock
const figures=Object.fromEntries([...document.querySelectorAll('#stage figure')].map(f=>[f.dataset.side,{box:f,pane:f.querySelector('.pane'),canvas:f.querySelector('canvas'),ctx:f.querySelector('canvas').getContext('2d')}]));
const trouble=text=>{$('trouble').hidden=!text;$('trouble').textContent=text??'';};
const heard=(what,side)=>{
  if(what==='error'){trouble(side.error);clock.pause();return;}
  if(what==='ready'){bounds();clock.aim();}else clock.arrived();
  numbers();
};
const left=new Side(heard),right=new Side(heard),sides={confirmed:left,assembled:right};
// Until the assembled side has said how long it is, the settings say it.
const total=()=>Math.max(stage().frames,left.frames,S.sides==='confirmed'?0:right.frames||lengthOf(now(),{only:S.solo}).frames);
const clock=new Clock({sides:()=>[left,right],range:()=>S.hits?CONFIRMED[S.stage].span:[0,total()-1],show:draw,changed:controls});
const view=()=>({figure:S.figure,light:S.light,background:S.background||null});
function openLeft(){S.sides==='assembled'?left.close():left.open({kind:'confirmed',stage:S.stage,seed:S.seed},view(),S.stage);}
function openRight(){S.sides==='confirmed'?right.close():right.open({kind:'assembly',document:{...now(),seed:S.seed},only:S.solo},view(),S.stage);}
// Both sides begin anew, or only the assembled one when nothing but the assembly was changed.
function reopen(both=true){trouble();if(both)openLeft();openRight();clock.wait();clock.aim();}
function bounds(){const last=total()-1;$('seek').max=last;if(clock.n>last)clock.n=last;controls();}

function put({canvas,ctx},p,W,H){if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}else ctx.clearRect(0,0,W,H);if(p)ctx.putImageData(p.image??=new ImageData(new Uint8ClampedArray(p.rgba.buffer),p.w,p.h),p.x,p.y);}
let shown='';
function draw(n){
  const {W,H}=stage(),key=[left.run,right.run,n,S.diff].join();if(key===shown)return;shown=key;
  for(const [name,side] of Object.entries(sides))if(side.job)put(figures[name],side.get(n),W,H);
  $('seek').value=n;$('counter').value='F'+n+' / '+(total()-1);
  compare(n);if(!clock.playing)address();
}
// How many cells differ. While it plays this is worked out only if the third picture is open, for it costs time on this page.
function compare(n){
  const both=S.sides==='both',out=$('cells');
  if(!both||clock.playing&&!S.diff){$('built').textContent=label();return;}
  const {W,H}=stage(),d=difference(left.get(n),right.get(n),W,H,S.background);
  $('built').textContent=label()+' · '+(d.cells?'다른 칸 '+d.cells.toLocaleString():'확정판과 모든 칸이 같습니다');
  Object.assign(document.documentElement.dataset,{cells:d.cells,frame:n,run:left.run+'.'+right.run});
  if(S.diff){const f=figures.diff;if(f.canvas.width!==W||f.canvas.height!==H){f.canvas.width=W;f.canvas.height=H;}f.ctx.putImageData(new ImageData(d.rgba,W,H),0,0);out.textContent=d.cells?d.cells.toLocaleString()+'칸':'없음';}
}
const label=()=>S.solo?'「'+MODULES.get(slotOf(S.solo)?.module)?.name+'」만':same(now(),RECIPES[S.stage])?'기본 조합':now().name;
function controls(){
  $('play').textContent=clock.playing?(clock.waiting?'준비 중':'멈춤'):'재생';press($('hits'),S.hits);
  for(const b of $('speed').children)press(b,Number(b.dataset.v)===clock.rate);
  $('counter').value='F'+clock.n+' / '+(total()-1);numbers();
}
let later=0;
const sec=ms=>(ms/1000).toFixed(2)+'초';
function numbers(){
  later||=setTimeout(()=>{
    later=0;
    const part=(name,s)=>{const q=s.numbers();return s.job&&q.pictures?name+' '+q.all.mean.toFixed(1)+'ms, 최대 '+q.all.max.toFixed(0)+'ms':null;},c=clock.count;
    $('numbers').value=[part('확정판 한 장',left),part('재조립판 한 장',right),c.shown?'준비 '+sec(c.ready)+', 놓친 장 '+c.missed+', 멈춤 '+c.waits+'번'+(c.waits?' '+sec(c.stood):''):null,c.rounds?'한 바퀴 '+sec(c.round)+' (제 길이 '+sec(c.due)+')':null].filter(Boolean).join(' · ');
  },120);
}
globalThis.assemblyTrial={get numbers(){return {confirmed:left.numbers(),assembled:right.numbers(),...clock.count,run:left.run+'.'+right.run,playing:clock.playing&&!clock.waiting,frame:clock.n,total:total()};},get document(){return copy({...now(),seed:S.seed});}};

function layout(){
  const {W,H,events:{hit}}=stage(),zoom=Number($('zoom').value);
  for(const [name,f] of Object.entries(figures)){
    f.box.hidden=name==='diff'?!(S.diff&&S.sides==='both'):!(S.sides==='both'||S.sides===name);if(f.box.hidden)continue;
    const scale=zoom||Math.min(1,(f.pane.clientWidth-4)/W,(f.pane.clientHeight-4)/H);
    f.canvas.style.width=Math.round(W*scale)+'px';f.canvas.style.height=Math.round(H*scale)+'px';f.canvas.classList.toggle('soft',scale<1);
    if(zoom){f.pane.scrollLeft=hit.x*scale-f.pane.clientWidth/2;f.pane.scrollTop=(stage().floor+30)*scale-f.pane.clientHeight;}
  }
  document.body.classList.toggle('clear',!S.background);$('stage').style.setProperty('--back',S.background||'transparent');
}
for(const f of Object.values(figures))f.pane.onscroll=()=>{for(const o of Object.values(figures))if(o!==f&&!o.box.hidden){o.pane.scrollLeft=f.pane.scrollLeft;o.pane.scrollTop=f.pane.scrollTop;}};
addEventListener('resize',layout);

// ---- the address says which effect, seed and frame are open, so that a view can be opened again and passed on
let example=link.get('example');
function address(){
  const u=new URL(location.href),q=u.searchParams,set=(k,v)=>v===''||v===null||v===undefined||v===false?q.delete(k):q.set(k,v);
  set('effect',S.stage);set('seed',S.seed);set('frame',clock.n);set('side',S.sides==='both'?'':S.sides);set('loop',S.hits?'hit':'');set('diff',S.diff?1:'');set('figure',S.figure);set('example',example);
  set('module',S.kind==='module'?S.module:'');set('material',S.kind==='material'?S.material:'');q.delete('play');
  if(u.href!==location.href)history.replaceState(history.state,'',u);
}

// ---- keeping the work of this page
const auto=createDocumentAutosave(KEY,$('status'),$('copies'));
const packed=()=>JSON.stringify({schema:WORK,stage:S.stage,seed:S.seed,locked:S.locked,work:Object.fromEntries(Object.entries(S.work).filter(([k,d])=>!same(d,RECIPES[k])||d.name!==RECIPES[k].name).map(([k,d])=>[k,tidy(d)]))});
function unpack(text){
  const o=JSON.parse(text);if(o?.schema!==WORK)throw Error('자동 저장한 작업을 읽을 수 없습니다.');
  const work={};for(const [k,d] of Object.entries(o.work??{}))if(Object.hasOwn(RECIPES,k)&&validateAssembly(d).stage===k)work[k]=d;
  Object.assign(S.work,Object.fromEntries(Object.keys(RECIPES).map(k=>[k,copy(RECIPES[k])])),work);
  if(!link.has('effect')&&Object.hasOwn(STAGES,o.stage))S.stage=o.stage;
  if(!link.has('seed')&&parseSeed(String(o.seed))!==null)S.seed=o.seed;S.locked=o.locked===true;
}
const keep=()=>auto.save(packed());

// ---- changing the assembly
let gate=0;
/** Every change goes through here: it is checked, can be taken back, is kept, and the assembled side is drawn anew. */
function change(next,{same:key=null,quiet=false}={}){
  try{validateAssembly(next);}catch(e){trouble(e.message);return false;}
  const last=S.past.at(-1);
  if(!(key&&last?.key===key&&last.stage===S.stage&&Date.now()-last.at<1500))S.past.push({stage:S.stage,document:now(),key,at:Date.now(),example});else last.at=Date.now();
  if(S.past.length>80)S.past.shift();
  example=null;S.work[S.stage]=next;if(S.picked&&!slotOf(S.picked))S.picked=null;if(S.solo&&!slotOf(S.solo))S.solo=null;
  settle(quiet);return true;
}
function settle(quiet){
  keep();clearTimeout(gate);gate=setTimeout(()=>reopen(false),quiet?90:0);
  renderSlots();if(quiet)refresh();else renderInspector();renderStages();renderTargets();renderLength();$('name').value=now().name;$('undo').disabled=!S.past.some(p=>p.stage===S.stage);address();
}
const edit=(id,fn,options)=>{const d=copy(now());fn(d.slots.find(s=>s.id===id));return change(tidy(d),options);};
function undo(){
  const i=S.past.findLastIndex(p=>p.stage===S.stage);if(i<0)return;const [p]=S.past.splice(i,1);
  S.work[S.stage]=p.document;example=p.example;if(S.picked&&!slotOf(S.picked))S.picked=null;if(S.solo&&!slotOf(S.solo))S.solo=null;settle(false);
}
function openAssembly(d){
  if(d.stage!==S.stage)goStage(d.stage,false);
  if(!S.locked&&d.seed!==S.seed)setSeed(d.seed,false);
  S.solo=null;S.picked=null;change(d);renderAll();reopen(true);
}
function setSeed(n,draw=true){S.seed=n;$('seed').value=n;S.paint.seed=n;if(draw){keep();reopen(true);look();address();}}
function goStage(k,draw=true){
  if(k===S.stage)return;S.stage=k;S.solo=S.picked=null;example=null;
  if(draw){clock.n=S.hits?CONFIRMED[k].span[0]:CONFIRMED[k].pose;keep();renderAll();reopen(true);}
}

// ---- lists
function renderStages(){
  $('stages').replaceChildren(...Object.keys(RECIPES).map(k=>{const b=el('button',{onclick:()=>goStage(k)},el('b',{textContent:RECIPES[k].name}),el('span',{textContent:CONFIRMED[k].label+(same(S.work[k],RECIPES[k])?'':' · 조립을 바꿈')}));b.setAttribute('aria-current',String(k===S.stage));return b;}));
}
function renderKeys(){
  const {keys}=CONFIRMED[S.stage],hits=Object.values(stage().events).map(e=>e.frame);
  $('keys').replaceChildren(...keys.map(([n,name])=>el('button',{textContent:'F'+n+' '+name,className:hits.includes(n)?'big':'',onclick:()=>{clock.pause();if(S.hits&&(n<CONFIRMED[S.stage].span[0]||n>CONFIRMED[S.stage].span[1]))S.hits=false;clock.seek(n);}})));
  $('edition').textContent=CONFIRMED[S.stage].label+' ('+CONFIRMED[S.stage].edition+')';
}
function renderExamples(){
  $('examples').replaceChildren(...EXAMPLES[S.stage].map(e=>{const b=el('button',{onclick:()=>{const d=applySteps(RECIPES[S.stage],e.steps);if(change({...d,name:e.name})){example=e.id;renderExamples();address();}}},e.name,el('small',{textContent:e.text}));b.setAttribute('aria-pressed',String(example===e.id));return b;}));
}
const materialOf=s=>s.material??MODULES.get(s.module).materials[0];
function renderSlots(){
  const {slots}=now();$('many').textContent=slots.length+' / '+MOST+'개'+(slots.some(s=>s.off)?', '+slots.filter(s=>s.off).length+'개 끔':'');
  const row=s=>{
    const m=MODULES.get(s.module),id=s.id,on=el('input',{type:'checkbox',checked:!s.off,title:'켜기와 끄기',onchange:()=>edit(id,s=>{if(s.off)delete s.off;else s.off=true;})});on.setAttribute('aria-label',m.name+' 켜기');
    const extra=[s.material?MATERIALS.get(s.material).name:null,s.tint?TINTS[s.tint].name:null,s.knobs?'조정 '+Object.keys(s.knobs).length:null,s.seed!==undefined?'따로 시드':null,!s.off&&spanOf(s,S.stage).from<0?'앞이 잘림':null].filter(Boolean).join(' · ');
    const pick=el('button',{className:'pick',title:m.name+' — '+ORIGINS[m.from]+' · '+MATERIALS.get(materialOf(s)).name,onclick:()=>choose(id)},el('span',{textContent:m.name}),el('small',{},extra?el('i',{textContent:extra}):m.from===S.stage?MATERIALS.get(materialOf(s)).name:ORIGINS[m.from]+'에서'));
    const alone=el('button',{className:'alone',textContent:'단독',title:'이 모듈만 그립니다.',onclick:()=>solo(id)});press(alone,S.solo===id);
    return el('div',{className:'slot'+(S.picked===id?' on':'')+(s.off?' off':'')},on,pick,alone);
  };
  $('slots').replaceChildren(...(slots.length?Object.entries(PHASES).flatMap(([p,name])=>{const L=slots.filter(s=>phaseOf(MODULES.get(s.module))===p);return L.length?[el('h3',{textContent:name}),...L.map(row)]:[];}):[el('p',{textContent:'비어 있습니다. 오른쪽에서 모듈을 골라 넣으세요.'})]));
}
function choose(id){S.picked=S.picked===id?null:id;renderSlots();renderInspector();renderFound();}
function solo(id){S.solo=S.solo===id?null:id;renderSlots();renderLength();reopen(false);}
// How long it is, and what does not fit in, as soon as a setting says so. Nothing is changed by itself.
function renderLength(){
  const l=lengthOf(now(),{only:S.solo}),bad=[overText(l),earlyText(l)].filter(Boolean).join(' '),box=$('length');
  box.replaceChildren(...(bad?[el('b',{textContent:bad}),' ']:[]),longText(l));
}

const options=(select,groups,value)=>{select.replaceChildren(...groups.map(([name,items])=>{const o=items.map(([v,t])=>new Option(t,v));return name?el('optgroup',{label:name},...o):o;}).flat());select.value=value;return select;};
function knobRow(name,{min,max,step,value:usual,unit='',hint},value,set){
  const show=v=>unit?(v>0?'+':'')+v+unit:'×'+v.toFixed(2),out=el('output',{textContent:show(value)}),input=el('input',{type:'range',min,max,step,value,title:hint}),row=el('label',{className:'knob'+(value===usual?'':' set'),title:hint},el('span',{textContent:name}),input,out);
  input.setAttribute('aria-label',name);input.oninput=()=>{const v=Number(input.value);out.textContent=show(v);row.classList.toggle('set',v!==usual);set(v);};
  input.ondblclick=()=>{input.value=usual;input.oninput();};return row;
}
// What the settings of the chosen module say about it, also while a slider is held and the rest of the box must stay as it is.
let refresh=()=>{};
function renderInspector(){
  const box=$('inspector'),s=S.picked&&slotOf(S.picked);refresh=()=>{};
  if(!s){box.replaceChildren(el('div',{className:'head'},el('h2',{textContent:'모듈 조정'})),el('p',{className:'dim',textContent:'왼쪽 조립에서 모듈을 고르면 다른 모듈로 바꾸거나 재료, 색, 붙는 장면과 크기를 조정할 수 있습니다.'}));return;}
  const m=MODULES.get(s.module),id=s.id,places=placesFor(m,S.stage),fit=[...MODULES.values()].filter(o=>placesFor(o,S.stage).length);
  const named=o=>[o.id,o.name+' ('+ORIGINS[o.from]+')'],alike=fit.filter(o=>o.role===m.role);
  const swap=options(el('select'),[['같은 역할 · '+ROLES[m.role][1],alike.map(named)],...Object.entries(PHASES).map(([p,name])=>[name,fit.filter(o=>phaseOf(o)===p&&!alike.includes(o)).map(named)]).filter(([,L])=>L.length)],m.id);
  swap.id='swap';swap.onchange=()=>change(swapModule(now(),id,swap.value));
  const paint=options(el('select',{id:'paint',disabled:m.materials.length<2}),[[null,m.materials.map((v,i)=>[v,MATERIALS.get(v).name+(i?'':' (기본)')])]],materialOf(s));paint.onchange=()=>edit(id,s=>{s.material=paint.value;});
  const tint=options(el('select',{id:'tint'}),[[null,Object.entries(TINTS).map(([k,v])=>[k,v.name])]],s.tint??'fire');tint.onchange=()=>edit(id,s=>{s.tint=tint.value;});
  const at=n=>n==='path'?EVENTS.path:EVENTS[n]+' F'+stage().events[n].frame,on=options(el('select',{id:'event',disabled:places.length<2}),[[null,places.map(p=>[p,at(p)])]],s.on);on.onchange=()=>edit(id,s=>{s.on=on.value;});
  const own=el('input',{value:s.seed??'',placeholder:'조립과 같은 시드',inputMode:'numeric',id:'ownseed'});own.onchange=()=>{const n=own.value.trim()===''?null:parseSeed(own.value);if(own.value.trim()&&n===null){trouble('시드는 0부터 4294967295까지의 정수입니다.');return;}edit(id,s=>{if(n===null)delete s.seed;else s.seed=n;});};
  const knob=([k,d])=>knobRow(d.name,d,s.knobs?.[k]??d.value,v=>edit(id,s=>{s.knobs={...s.knobs,[k]:v};},{same:id+k,quiet:true}));
  const reset=el('button',{textContent:'조정 지우기',onclick:()=>edit(id,s=>{for(const k of ['knobs','material','tint','seed'])delete s[k];})}),when=el('p',{className:'dim',id:'when'});
  refresh=()=>{
    const s=slotOf(id),{from,to}=spanOf(s,S.stage);reset.disabled=!s.knobs&&!s.material&&!s.tint&&s.seed===undefined;
    when.textContent=from<0?'F0보다 '+-from+'장 먼저 시작해 앞이 잘립니다. F'+to+' 안에 끝납니다.':'F'+from+'부터 F'+to+' 사이에 나옵니다.';when.classList.toggle('bad',from<0);
  };refresh();
  box.replaceChildren(
    el('div',{className:'head'},el('h2',{textContent:'모듈 조정'}),el('span',{className:'spacer'}),reset,el('button',{textContent:'빼기',id:'drop',onclick:()=>{const d=copy(now());d.slots=d.slots.filter(s=>s.id!==id);change(d);}})),
    el('div',{className:'title',textContent:m.name}),el('p',{textContent:m.note}),
    el('p',{className:'dim',textContent:sharing(m)}),
    el('div',{className:'pair'},el('span',{textContent:'바꿔 넣기'}),swap,el('span',{textContent:'재료'}),paint,el('span',{textContent:'불색'}),tint,el('span',{textContent:'붙는 장면'}),on,el('span',{textContent:'따로 시드'}),own),
    el('h3',{textContent:'모양과 양'}),...m.knobs.map(k=>knob([k,KNOBS[k]])),
    el('h3',{textContent:'때와 자리'}),when,...Object.entries(COMMON).map(knob));
}

// ---- looking for modules and materials, and seeing one alone
const sharing=m=>{const L=sharedBy(m).filter(s=>s.far);return L.length?'다른 효과와 함께 쓰는 부품: '+L.map(s=>s.name+' ('+[...new Set(s.others.map(o=>ORIGINS[o.from]))].filter(n=>n!==ORIGINS[m.from]).join(', ')+')').join(', '):'이 움직임은 이 모듈에만 있습니다.';};
const words=m=>[m.name,m.note,ORIGINS[m.from],ROLES[m.role]?.[1],PHASES[ROLES[m.role]?.[0]],GROUPS[m.group],m.id,...(m.materials??[]).map(v=>MATERIALS.get(v).name)].join(' ').toLowerCase();
function renderFound(){
  for(const b of $('kind').children)press(b,b.dataset.v===S.kind);
  const q=$('search').value.trim().toLowerCase().split(/\s+/).filter(Boolean),from=$('origin').value,fits=m=>q.every(w=>words(m).includes(w)),out=[];
  const item=(m,picked,notes,go)=>{const b=el('button',{onclick:go},el('span',{textContent:m.name}),...notes);b.setAttribute('role','option');b.setAttribute('aria-selected',String(picked));b.dataset.id=m.id;return b;};
  if(S.kind==='module')for(const [p,name] of Object.entries(PHASES)){
    const L=[...MODULES.values()].filter(m=>phaseOf(m)===p&&(!from||m.from===from)&&fits(m));if(!L.length)continue;
    out.push(el('h3',{textContent:name}),...L.map(m=>item(m,m.id===S.module,[sharedBy(m).some(s=>s.far)?el('small',{className:'shared',textContent:'공용 부품'}):null,el('small',{textContent:ORIGINS[m.from]})],()=>{S.module=m.id;renderFound();look();address();})));
  }else for(const [g,name] of Object.entries(GROUPS)){
    const L=[...MATERIALS.values()].filter(m=>m.group===g&&fits(m)&&(!from||m.users.some(u=>MODULES.get(u).from===from)));if(!L.length)continue;
    out.push(el('h3',{textContent:name}),...L.map(m=>{const effects=new Set(m.users.map(u=>MODULES.get(u).from)).size;return item(m,m.id===S.material,[effects>1?el('small',{className:'shared',textContent:effects+'개 효과 공용'}):null,el('small',{textContent:'모듈 '+m.users.length+'개'})],()=>{S.material=m.id;renderFound();look();address();});}));
  }
  $('found').replaceChildren(...(out.length?out:[el('p',{textContent:'찾은 것이 없습니다. 다른 말로 찾아보세요.'})]));
}
const third=new Side((what,s)=>{if(what==='error')trouble(s.error);else if(what==='ready')soloClock.aim();else soloClock.arrived();});
let window_={x:0,y:0,w:BOARD.W,h:BOARD.H},span=[0,BOARD.frames-1];
const canvas=$('solo'),ctx=canvas.getContext('2d');
const soloClock=new Clock({sides:()=>[third],range:()=>span,show:n=>{const p=third.get(n);ctx.clearRect(0,0,canvas.width,canvas.height);if(p)ctx.putImageData(p.image??=new ImageData(new Uint8ClampedArray(p.rgba.buffer),p.w,p.h),p.x-window_.x,p.y-window_.y);canvas.dataset.frame=n;},changed:()=>{const b=$('solo-play');if(b)b.textContent=soloClock.playing?'멈춤':'재생';}});
const aloneOf=m=>({...copy(RECIPES[m.from]),name:m.name,seed:S.seed,slots:[{...RECIPES[m.from].slots.find(s=>s.module===m.id)}]});
/** Shows the chosen module on the stage it comes from, or the chosen material on its board, and nothing else. */
function look(){
  const m=S.kind==='module'?MODULES.get(S.module):MATERIALS.get(S.material),box=$('about');
  if(!m){third.close();soloClock.pause();ctx.clearRect(0,0,canvas.width,canvas.height);box.replaceChildren(el('p',{textContent:'하나를 고르면 여기에서 따로 재생합니다.'}));return;}
  const on=soloClock.playing;
  if(S.kind==='module'){const w=lookAt(m);window_=w;span=[w.from,w.to];third.open({kind:'assembly',document:aloneOf(m)},{light:true,background:null});}
  else{window_={x:0,y:0,w:BOARD.W,h:BOARD.H};span=[0,BOARD.frames-1];third.open({kind:'material',material:m.id,...S.paint},{light:true,background:null});}
  canvas.width=window_.w;canvas.height=window_.h;const k=Math.min((canvas.parentElement.clientWidth-8)/window_.w,242/window_.h);canvas.style.width=Math.round(window_.w*Math.min(k,2))+'px';canvas.style.height='auto';canvas.classList.toggle('soft',k<1);
  soloClock.n=S.kind==='module'?Math.min(span[1],span[0]+6):20;
  const play=el('button',{id:'solo-play',textContent:on?'멈춤':'재생',onclick:()=>soloClock.playing?soloClock.pause():soloClock.play()}),shot=el('button',{textContent:'투명 PNG',onclick:()=>exportFile('frame',S.kind==='module'?{kind:'assembly',document:aloneOf(m)}:{kind:'material',material:m.id,...S.paint},m.id.replace('.','-'),soloClock.n)});
  if(S.kind==='module'){
    const places=placesFor(m,S.stage),picked=S.picked&&slotOf(S.picked),full=now().slots.length>=MOST;
    box.replaceChildren(el('b',{textContent:m.name}),el('p',{textContent:m.note}),el('p',{textContent:sharing(m)}),
      el('div',{className:'row'},play,el('button',{id:'put',textContent:'조립에 넣기',className:'main',disabled:!places.length||full,title:!places.length?'이 무대에는 놓을 수 없습니다.':full?'열여섯 개가 다 찼습니다.':'',onclick:()=>{const r=addModule(now(),m.id);S.picked=r.id;change(r.document);look();}}),
        el('button',{id:'swapin',textContent:picked?'고른 자리에 바꿔 넣기':'바꿔 넣을 자리를 고르세요',disabled:!picked||!places.length||picked.module===m.id,onclick:()=>change(swapModule(now(),S.picked,m.id))}),shot),
      ...(places.length?[]:[el('p',{textContent:m.needs==='jump'?'뛰어내리는 동작이 있는 내리찍기 무대에서만 쓸 수 있습니다.':'날아가는 길이 없는 무대에는 놓을 수 없습니다.'})]));
  }else{
    const users=now().slots.filter(s=>materialOf(s)===m.id),fits=now().slots.filter(s=>MODULES.get(s.module).materials.includes(m.id)&&materialOf(s)!==m.id),off=users.length&&users.every(s=>s.off);
    const tint=options(el('select',{id:'sample-tint'}),[[null,Object.entries(TINTS).map(([k,v])=>[k,v.name])]],S.paint.tint);tint.onchange=()=>{S.paint.tint=tint.value;look();};
    const all=(L,fn)=>{const ids=new Set(L.map(s=>s.id)),d=copy(now());for(const s of d.slots)if(ids.has(s.id))fn(s);if(change(tidy(d)))look();};
    box.replaceChildren(el('b',{textContent:m.name}),el('p',{textContent:m.note}),
      knobRow('크기',{...KNOBS.size,min:.5,max:1.6},S.paint.size,v=>{S.paint.size=v;clearTimeout(gate);gate=setTimeout(()=>{third.open({kind:'material',material:m.id,...S.paint},{light:true,background:null});soloClock.wait();soloClock.aim();},80);}),
      el('div',{className:'row'},play,el('label',{},'불색 ',tint),shot),
      el('div',{className:'row'},el('button',{id:'material-off',textContent:users.length?'이 재료로 그린 모듈 '+users.length+'개 '+(off?'켜기':'끄기'):'이 조립에 쓰이지 않음',disabled:!users.length,onclick:()=>all(users,s=>{if(off)delete s.off;else s.off=true;})}),
        el('button',{id:'material-on',textContent:'입힐 수 있는 모듈 '+fits.length+'개에 입히기',disabled:!fits.length,onclick:()=>all(fits,s=>{s.material=m.id;})})),
      el('p',{textContent:'쓸 수 있는 모듈: '+m.users.map(u=>MODULES.get(u).name+' ('+ORIGINS[MODULES.get(u).from]+')').join(', ')}));
  }
  soloClock.wait();soloClock.aim();if(!on&&!clock.playing)soloClock.play();
}

// ---- saving, opening and exporting
const give=(blob,name)=>{const a=el('a',{href:URL.createObjectURL(blob),download:name});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);};
const fileName=t=>t.trim().replace(/[\\/:*?"<>|\s]+/g,'-').slice(0,60)||'assembly',said=t=>{$('said').textContent=t;};
// the one name of the file of this assembly: it is given out under it, and the sheet refers to it
const assemblyFile=()=>fileName(now().name)+'.assembly.json';
function renderSaves(pick){
  let L=[];try{L=saves.list();}catch(e){said(e.message);}
  $('saved').replaceChildren(...(L.length?L.sort((a,b)=>b.at.localeCompare(a.at)).map(i=>new Option(i.name+' ('+(RECIPES[i.stage]?.name??'?')+')',i.id)):[new Option('저장한 조립이 없습니다','')]));
  if(pick)$('saved').value=pick;for(const id of ['saved','reopen','remove'])$(id).disabled=!L.length;
}
const guard=fn=>async(...a)=>{try{await fn(...a);}catch(e){said(e.message||String(e));}};
$('name').onchange=()=>{const name=$('name').value.trim();if(!name){$('name').value=now().name;return;}if(name!==now().name)change({...now(),name});};
$('save').onclick=guard(()=>{const d={...now(),name:$('name').value.trim()||now().name,seed:S.seed};let r=saves.put(d);if(r.taken){if(!confirm('같은 이름의 조립이 있습니다. 지금 것으로 바꿀까요?'))return;r=saves.put(d,{replace:true});}renderSaves(r.id);said('「'+d.name+'」을 저장했습니다.');});
$('reopen').onclick=guard(()=>{const d=saves.get($('saved').value);openAssembly(d);said('「'+d.name+'」을 열었습니다.'+(S.locked&&d.seed!==S.seed?' 시드는 고정한 값을 유지합니다.':''));});
$('remove').onclick=guard(()=>{const o=$('saved').selectedOptions[0];if(!confirm('저장한 조립 「'+o.textContent+'」을 지울까요?'))return;saves.remove(o.value);renderSaves();said('지웠습니다.');});
$('download').onclick=guard(()=>{give(new Blob([serializeAssembly({...now(),seed:S.seed})],{type:'application/json'}),assemblyFile());said('조립 파일을 내려받았습니다.');});
$('upload').onclick=()=>$('file').click();
$('file').onchange=guard(async()=>{const f=$('file').files[0];$('file').value='';if(!f)return;if(f.size>65536)throw Error('조립 파일은 64 KiB까지입니다.');const d=parseAssembly(await f.text());openAssembly(d);said('「'+d.name+'」 파일을 열었습니다.');});

let maker=null;
function renderTargets(){const w=$('what'),v=w.value;options(w,[[null,[['','조립 전체'],...now().slots.map(s=>[s.id,MODULES.get(s.module).name+'만'])]]],v);if(!w.value)w.value='';renderSheet();}
/** What the sheet of the chosen target will hold, before it is made. */
function renderSheet(){
  const l=lengthOf(now(),{only:$('what').value||null}),bad=[overText(l),earlyText(l)].filter(Boolean).join(' ');
  $('holds').textContent=bad||'시트에는 '+l.frames+'장이 모두 담깁니다.';$('holds').classList.toggle('bad',!!bad);$('sheet').disabled=!!maker||l.frames>l.most;return l;
}
function exportFile(what,job,name,n,{agreed=false}={}){
  if(maker)return;const made=$('made'),busy=on=>{$('shot').disabled=$('sheet').disabled=on;if(!on)renderSheet();};
  maker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});busy(true);made.textContent='그리는 중';
  const end=t=>{maker.terminate();maker=null;busy(false);made.textContent=t;},pass=$('pass').value;
  maker.onerror=e=>{e.preventDefault?.();end('내보내지 못했습니다. 페이지를 새로 고친 뒤 다시 해 보세요.');};
  maker.onmessage=({data:m})=>{
    if(m.type==='progress')made.textContent='시트를 그리는 중 '+m.done+' / '+m.total;
    else if(m.type==='error')end(m.error);
    else if(m.type==='file'){const base=name+(what==='frame'?'-F'+String(n).padStart(3,'0'):'')+(pass==='composite'?'':'.'+pass);give(m.blob,base+'.png');if(m.json)give(new Blob([m.json],{type:'application/json'}),base+'.json');end(m.note);}
  };
  maker.postMessage({type:'export',what,job,n,pass,id:name.toLowerCase().replace(/[^a-z0-9-]+/g,'-').replace(/^-+|-+$/g,'')||S.stage+'-assembly',seed:S.seed,file:job.document&&!job.only?assemblyFile():null,agreed});
}
const target=()=>{const only=$('what').value||null;return [{kind:'assembly',document:tidy({...now(),seed:S.seed}),only},only?S.stage+'-'+only:S.stage+'-'+fileName(now().name)];};
$('shot').onclick=()=>{const [job,name]=target();exportFile('frame',job,name,clock.n);};
$('what').onchange=renderSheet;
$('sheet').onclick=()=>{
  const [job,name]=target(),l=renderSheet();if(l.frames>l.most)return;
  // What begins before F0 is left out only if that is wanted.
  if(l.early.length&&!confirm(earlyText(l)+'\n\n이 부분을 뺀 채로 시트를 만들까요?')){$('made').textContent='시트를 만들지 않았습니다. 조립은 그대로입니다.';return;}
  exportFile('sheet',job,name,0,{agreed:l.early.length>0});
};

// ---- the bars
// The small picture rests while the comparison runs, so that a third worker does not take time from it.
const start=()=>{soloClock.pause();clock.play();};
$('play').onclick=()=>clock.playing?clock.pause():start();
const stepBy=k=>{clock.pause();const last=total()-1;clock.seek((clock.n+k+last+1)%(last+1));};
$('minus').onclick=()=>stepBy(-1);$('plus').onclick=()=>stepBy(1);
$('seek').oninput=()=>{const n=Number($('seek').value),[a,b]=CONFIRMED[S.stage].span;if(S.hits&&(n<a||n>b))S.hits=false;clock.seek(n);};
$('speed').onclick=e=>{const v=Number(e.target.dataset?.v);if(!v)return;clock.rate=v;clock.wait();controls();};
$('hits').onclick=()=>{S.hits=!S.hits;const [a,b]=clock.range();if(clock.n<a||clock.n>b)clock.n=a;clock.seek(clock.n);address();};
$('sides').onclick=e=>{const v=e.target.dataset?.v;if(!v||v===S.sides)return;S.sides=v;bar();layout();reopen(true);address();};
$('diff').onclick=()=>{S.diff=!S.diff;if(S.diff&&S.sides!=='both'){S.sides='both';reopen(true);}bar();layout();shown='';clock.arrived();if(!clock.playing)clock.seek(clock.n);address();};
$('light').onclick=()=>{S.light=!S.light;bar();reopen(true);};
$('figure').onchange=()=>{S.figure=$('figure').value;reopen(true);address();};
$('background').onchange=()=>{S.background=$('background').value;layout();reopen(true);};
$('zoom').onchange=layout;
$('seed').onchange=()=>{const n=parseSeed($('seed').value);if(n===null){trouble('시드는 0부터 4294967295까지의 정수입니다.');$('seed').value=S.seed;return;}setSeed(n);};
$('dice').onclick=()=>setSeed(randomSeed(S.seed));
$('lock').onclick=()=>{S.locked=!S.locked;bar();keep();};
$('undo').onclick=undo;
$('usual').onclick=()=>{S.solo=S.picked=null;change(copy(RECIPES[S.stage]));};
$('empty').onclick=()=>{S.solo=S.picked=null;change({schema:ASSEMBLY_SCHEMA,name:'새 조립',stage:S.stage,seed:1,slots:[]});};
$('kind').onclick=e=>{const v=e.target.dataset?.v;if(!v||v===S.kind)return;S.kind=v;renderFound();look();address();};
$('search').oninput=renderFound;$('origin').onchange=renderFound;
addEventListener('keydown',e=>{if(e.target.closest?.('input,select,button,textarea')||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key===' '){e.preventDefault();$('play').click();}else if(e.key==='ArrowLeft')stepBy(-1);else if(e.key==='ArrowRight')stepBy(1);});
document.addEventListener('visibilitychange',()=>{if(document.hidden)clock.wait();});

function bar(){
  for(const b of $('sides').children)press(b,b.dataset.v===S.sides);press($('diff'),S.diff);press($('light'),S.light);press($('lock'),S.locked);
  $('seed').value=S.seed;$('seed').disabled=$('dice').disabled=S.locked;$('figure').value=S.figure;
}
function renderAll(){shown='';renderStages();renderKeys();renderExamples();renderSlots();renderInspector();renderFound();renderTargets();renderLength();$('name').value=now().name;$('undo').disabled=!S.past.some(p=>p.stage===S.stage);bar();layout();look();bounds();}

// ---- begin: a link that names an assembly shows just that and leaves the kept work alone; else the work goes on where it was
const asked=EXAMPLES[S.stage].find(e=>e.id===example);
if((asked||example==='usual')&&!link.has('draft')){
  if(asked)S.work[S.stage]={...applySteps(RECIPES[S.stage],asked.steps),name:asked.name};auto.preserveOriginal();said('링크로 연 조립입니다. 바꾸면 따로 남습니다.');
}else{try{auto.restore(unpack);}catch(e){auto.preserveOriginal();said(e.message);}if(!asked)example=null;}
S.paint.seed=S.seed;
if(link.has('slot')&&slotOf(link.get('slot')))S.picked=link.get('slot');
const first=Number(link.get('frame')??NaN);clock.n=Number.isInteger(first)&&first>=0&&first<total()?first:CONFIRMED[S.stage].pose;
if(S.hits&&(clock.n<CONFIRMED[S.stage].span[0]||clock.n>CONFIRMED[S.stage].span[1]))clock.n=CONFIRMED[S.stage].span[0];
if(!S.module&&S.kind==='module')S.module=RECIPES[S.stage].slots.find(s=>phaseOf(MODULES.get(s.module))==='blow').module;
if(!S.material)S.material='fire.grain';
renderSaves();renderAll();reopen(true);
if(link.get('play')==='1')start();
