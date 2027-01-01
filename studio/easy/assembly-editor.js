import {confirmUI, aliases} from '../i18n/labels.js';
// The window in which one of the finished effects is taken apart and put together again. It works on a copy: nothing of the scene changes
// until the assembly is applied, and then it is one step of the editor's own undo. Drawing is done by a worker of this window.
import {BOARD,COMMON,EVENTS,EXAMPLES,GROUPS,KNOBS,MATERIALS,MODULES,MOST,ORIGINS,PHASES,RECIPES,ROLES,STAGES,TINTS,addModule,applySteps,earlyText,lengthOf,longText,lookAt,
  parseAssembly,phaseOf,placesFor,serializeAssembly,sharedBy,spanOf,swapModule,tidy,validateAssembly} from '../../src/effects/assembly/generated/kit.js';
import {LABELS,RECOMMENDED,isUsual,usualOf} from '../../src/effects/assembly/model.js';
import {parseSeed} from '../../src/core/seed.js';
import {downloadBlob} from '../export/download.js';
import {AssemblyPlayer} from './assembly-player.js';
import {josa} from '../josa.js';

const markup=`
<header class="kit-head">
  <div><h2 id="kit-title"></h2><p id="kit-state" role="status"></p></div>
  <label>조립 이름<input id="kit-name" maxlength="80" autocomplete="off"></label>
  <div class="kit-row"><button type="button" id="kit-undo">되돌리기</button><button type="button" id="kit-usual">기본 조합으로 복원</button><button type="button" id="kit-empty">빈 조립에서 시작</button><button type="button" id="kit-close">닫기</button></div>
</header>
<div id="kit-examples" role="group" aria-label="추천 조합과 교체 예시"></div>
<div class="kit-body">
  <section id="kit-assembly" aria-label="조립">
    <div class="kit-line"><h3>조립</h3><span id="kit-many"></span></div>
    <div id="kit-slots"></div>
  </section>
  <section id="kit-view" aria-label="미리보기와 조정">
    <div class="kit-line"><strong id="kit-shown"></strong><button type="button" id="kit-all">전체 보기</button><button type="button" id="kit-compare" aria-pressed="false">기본 그림과 비교</button><button type="button" id="kit-big" aria-pressed="false">크게 보기</button></div>
    <div id="kit-screen"><canvas id="kit-canvas" width="1" height="1" aria-label="조립 미리보기"></canvas></div>
    <div class="kit-line"><button type="button" id="kit-play">재생</button><input type="range" id="kit-seek" min="0" max="1" step="1" value="0" aria-label="조립 미리보기 프레임"><output id="kit-clock"></output></div>
    <p id="kit-length" role="status"></p>
    <div id="kit-inspector"></div>
  </section>
  <section id="kit-library" aria-label="모듈과 재료 찾기">
    <div class="kit-line"><h3>찾아보기</h3><div role="group" aria-label="찾을 것" id="kit-kind"><button type="button" data-kind="module">모듈 41</button><button type="button" data-kind="material">재료 17</button></div></div>
    <div class="kit-line"><input type="search" id="kit-search" placeholder="이름, 역할, 재료로 찾기" aria-label="모듈과 재료 찾기"><select id="kit-origin" aria-label="나온 효과"><option value="">모든 효과</option></select></div>
    <div id="kit-found"></div>
    <div id="kit-about"></div>
  </section>
</div>
<footer class="kit-foot">
  <p id="kit-said" role="status"></p>
  <button type="button" id="kit-png">이 장면 PNG</button><button type="button" id="kit-save">조립 파일 저장</button><button type="button" id="kit-open">조립 파일 열기</button><input type="file" id="kit-file" accept=".json,application/json" hidden>
  <button type="button" id="kit-cancel">취소</button><button type="button" id="kit-apply" class="primary"></button>
</footer>`;

const el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids.filter(k=>k!==null&&k!==undefined));return n;};
const press=(b,on)=>b.setAttribute('aria-pressed',String(!!on));
// The window keeps the seed beside the assembly, for it is that of the layer.
const copy=v=>structuredClone(v),flat=({schema,name,stage,slots})=>tidy({schema,name,stage,seed:0,slots}),text=d=>JSON.stringify(flat(d));
const options=(select,groups,value)=>{select.replaceChildren(...groups.flatMap(([name,items])=>{const o=items.map(([v,t])=>new Option(t,v));return name?[el('optgroup',{label:name},...o)]:o;}));select.value=value;return select;};
const materialOf=s=>s.material??MODULES.get(s.module).materials[0];
const sharing=m=>{const L=sharedBy(m).filter(s=>s.far);return L.length?'다른 효과와 함께 쓰는 부품 · '+L.map(s=>s.name).join(', '):'';};
const words=m=>[aliases(m.name,m.note),m.name,m.note,ORIGINS[m.from],ROLES[m.role]?.[1],PHASES[ROLES[m.role]?.[0]],GROUPS[m.group],m.id,...(m.materials??[]).map(v=>MATERIALS.get(v).name)].join(' ').toLowerCase();
// Lists and settings are drawn anew after a change. Whoever uses the keyboard stays where they were.
const keyOf=a=>a.id?'#'+a.id:a.dataset.item?'[data-item="'+a.dataset.item+'"]':a.closest('[data-slot]')?'[data-slot="'+a.closest('[data-slot]').dataset.slot+'"] '+(a.classList[0]?'.'+a.classList[0]:'input'):null;
function fill(box,...kids){
  const a=document.activeElement,key=a!==box&&box.contains(a)&&keyOf(a),top=box.scrollTop;
  box.replaceChildren(...kids);box.scrollTop=top;if(key)box.querySelector(key)?.focus({preventScroll:true});
}
const fileName=t=>t.trim().replace(/[\\/:*?"<>|\s]+/g,'-').slice(0,60)||'assembly';

export function createAssemblyEditor(){
  let dialog=null,S=null,gate=0,$;
  const doc=()=>({...S.doc,seed:S.seed}),slotOf=id=>S.doc.slots.find(s=>s.id===id);
  const said=t=>{$('said').textContent=t;};
  const changed=()=>!!S&&(text(S.doc)!==S.first||S.seed!==S.firstSeed);

  function build(){
    dialog=el('dialog',{id:'assembly-editor',innerHTML:markup});dialog.setAttribute('aria-labelledby','kit-title');document.body.append(dialog);
    $=id=>dialog.querySelector('#kit-'+id);
    for(const [k,name] of Object.entries(ORIGINS))$('origin').add(new Option(name,k));
    $('undo').onclick=undo;$('close').onclick=$('cancel').onclick=leave;
    $('usual').onclick=()=>{if(!isUsual(S.doc))put(usualOf(S.stage),{said:'확정된 기본 조합으로 복원했습니다. 되돌리기로 돌아올 수 있습니다.'});};
    $('empty').onclick=()=>{if(S.doc.slots.length)put({...S.doc,name:'새 조립',slots:[]},{said:'빈 조립입니다. 오른쪽에서 모듈을 골라 넣으세요.'});};
    $('name').onchange=()=>{const name=$('name').value.trim();if(!name)$('name').value=S.doc.name;else if(name!==S.doc.name)put({...S.doc,name});};
    $('all').onclick=()=>look({kind:'all'});$('compare').onclick=()=>look({kind:S.view.kind==='usual'?'all':'usual'});
    $('big').onclick=()=>{press($('big'),$('screen').classList.toggle('big'));fit();};
    $('play').onclick=()=>player.playing?player.pause():player.play();$('seek').oninput=()=>player.seek(Number($('seek').value));
    for(const b of $('kind').children)b.onclick=()=>{S.tab=b.dataset.kind;$('search').value='';found();about();};
    $('search').oninput=$('origin').onchange=()=>found();
    $('png').onclick=png;$('apply').onclick=apply;$('open').onclick=()=>$('file').click();$('file').onchange=openFile;
    $('save').onclick=()=>{downloadBlob(new Blob([serializeAssembly(doc())],{type:'application/json'}),fileName(S.doc.name)+'.assembly.json');said('조립 파일을 저장했습니다. 이 창에서 다시 열 수 있습니다.');};
    dialog.addEventListener('cancel',e=>{e.preventDefault();leave();});
    // On the document, for the focus may be on nothing. The editor behind it leaves the key alone as long as this window is open.
    document.addEventListener('keydown',e=>{if(dialog.open&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!e.target.matches('input:not([type=range]):not([type=checkbox])')){e.preventDefault();undo();}});
    addEventListener('resize',()=>{if(dialog.open)fit();});
  }

  // ---- what is shown
  const player=new AssemblyPlayer({
    show(n){
      const c=$('canvas'),ctx=c.getContext('2d'),p=player.get(n);ctx.clearRect(0,0,c.width,c.height);
      if(p)ctx.putImageData(p.image??=new ImageData(p.rgba,p.w,p.h),p.x-S.window.x,p.y-S.window.y);
      c.dataset.frame=n;c.dataset.run=player.run;
    },
    changed(what){
      if(!S)return;
      if(what==='ready'){const [from,to]=player.span();$('seek').min=from;$('seek').max=to;}
      const [,to]=player.span();$('seek').value=player.n;$('clock').value='F'+player.n+' / '+to;
      $('play').textContent=player.playing?player.waiting?'준비 중':'멈춤':'재생';
    },
    failed:message=>said(message)
  });
  const alone=m=>({...usualOf(m.from),name:m.name,seed:S.seed,slots:[{...RECIPES[m.from].slots.find(s=>s.module===m.id)}]});
  function jobOf(v){
    if(v.kind==='usual')return {kind:'assembly',document:{...usualOf(S.stage),seed:S.seed}};
    if(v.kind==='slot')return {kind:'assembly',document:doc(),only:v.id};
    if(v.kind==='module')return {kind:'assembly',document:alone(MODULES.get(v.id))};
    if(v.kind==='material')return {kind:'material',material:v.id,seed:S.seed,...S.paint};
    return {kind:'assembly',document:doc()};
  }
  /** Shows the whole assembly, one of its modules, the confirmed drawing, or what was picked in the library. */
  function look(view,{at=player.n,quiet=false}={}){
    if(view.kind==='slot'&&!slotOf(view.id))view={kind:'all'};
    const from=S.view;S.view=view;let range=null,name='전체 조립';
    const {W,H}=STAGES[S.stage];S.window={x:0,y:0,w:W/2,h:H/2};
    if(view.kind==='slot')name='「'+MODULES.get(slotOf(view.id).module).name+'」만';
    if(view.kind==='usual')name='확정된 기본 그림';
    if(view.kind==='module'){const m=MODULES.get(view.id),w=lookAt(m);S.window={x:Math.floor(w.x/2),y:Math.floor(w.y/2),w:w.w/2,h:w.h/2};range=[w.from,w.to];name=m.name+' · '+ORIGINS[m.from]+' 무대에서 따로 보기';if(from.id!==view.id)at=range[0]+6;}
    if(view.kind==='material'){S.window={x:0,y:0,w:BOARD.W/2,h:BOARD.H/2};name=MATERIALS.get(view.id).name+' · 재료 견본';if(from.id!==view.id)at=20;}
    if(['module','material'].includes(from.kind)&&!range&&view.kind!=='material')at=S.at??0;else if(!['module','material'].includes(from.kind))S.at=player.n;
    $('shown').textContent=name;$('all').hidden=view.kind==='all';press($('compare'),view.kind==='usual');
    const c=$('canvas');if(c.width!==S.window.w||c.height!==S.window.h){c.width=S.window.w;c.height=S.window.h;}
    fit();player.open(jobOf(view),S.background,{range,at});
    if(!quiet){slots();found();}
  }
  function fit(){
    const box=$('screen'),c=$('canvas'),k=Math.min((box.clientWidth-8)/c.width,(box.clientHeight-8)/c.height),scale=k>=1?Math.floor(k*2)/2:k;
    c.style.width=Math.max(1,Math.round(c.width*scale))+'px';c.style.height=Math.max(1,Math.round(c.height*scale))+'px';
  }

  // ---- changes. Each one is checked, can be taken back and shows at once
  function put(next,{key=null,quiet=false,example=null,view=null,said:note=''}={}){
    try{validateAssembly({...next,seed:S.seed});}catch(error){said(error.message);inspector();return false;}
    const last=S.past.at(-1);
    if(!(key&&last?.key===key&&Date.now()-last.at<1500))S.past.push({doc:S.doc,seed:S.seed,example:S.example,key,at:Date.now()});else last.at=Date.now();
    if(S.past.length>80)S.past.shift();
    S.doc=flat(next);S.example=example;settle(quiet,view);said(note);return true;
  }
  function settle(quiet=false,wanted=null){
    if(S.picked&&!slotOf(S.picked))S.picked=null;
    clearTimeout(gate);
    // What is looked at alone stays; a comparison ends, for it is the change that should be seen.
    const view=wanted??(S.view.kind==='usual'?{kind:'all'}:S.view);
    if(quiet)gate=setTimeout(()=>{if(dialog.open)look(S.view,{quiet:true});},90);else look(view);
    if(quiet){slots();refresh();}else{inspector();about();}
    state();
  }
  const edit=(id,fn,how)=>{const d=copy(S.doc);fn(d.slots.find(s=>s.id===id));return put(d,how);};
  function undo(){const p=S.past.pop();if(!p){said('더 되돌릴 변경이 없습니다.');return;}S.doc=p.doc;S.seed=p.seed;S.example=p.example;settle();said('바로 전 변경을 되돌렸습니다.');}

  function state(){
    const l=lengthOf(S.doc),usual=isUsual(S.doc),on=S.doc.slots.filter(s=>!s.off).length,early=earlyText(l);
    $('state').dataset.userPrefix=usual?'':S.doc.name;
    $('state').textContent=(usual?'확정된 기본 조합':S.doc.name)+' · 레이어 시드 '+S.seed+(changed()?' · 적용 전':'');
    $('name').value=S.doc.name;$('undo').disabled=!S.past.length;$('usual').disabled=usual;$('empty').disabled=!S.doc.slots.length;
    // Only an assembly has something to say here: the confirmed drawing keeps the sheets it always had.
    const sheet=S.sheet?.(doc());
    $('length').replaceChildren(...(early?[el('b',{textContent:early+' '})]:[]),longText(l),...(sheet?[el(sheet.bold?'b':'span',{textContent:' '+sheet.text})]:[]));
    $('apply').textContent=S.mode==='add'?'레이어로 추가':'장면에 적용';$('apply').disabled=!on;$('apply').title=on?'':'켜진 모듈이 없으면 아무것도 보이지 않습니다.';
    for(const b of $('examples').children)press(b,b.dataset.example===S.example);
  }

  // ---- the assembly
  function slots(){
    const {slots:list}=S.doc,off=list.filter(s=>s.off).length;$('many').textContent=list.length+' / '+MOST+'개'+(off?' · '+off+'개 끔':'');
    const row=s=>{
      const m=MODULES.get(s.module),on=el('input',{type:'checkbox',checked:!s.off,onchange:()=>edit(s.id,s=>{if(s.off)delete s.off;else s.off=true;})});on.setAttribute('aria-label',m.name+' 켜기');
      const notes=[s.material?MATERIALS.get(s.material).name:null,s.tint?TINTS[s.tint].name:null,s.knobs?'조정 '+Object.keys(s.knobs).length:null,s.seed!==undefined?'따로 시드':null,!s.off&&spanOf(s,S.stage).from<0?'앞이 잘림':null].filter(Boolean).join(' · ');
      const pick=el('button',{type:'button',className:'kit-pick',title:m.name+' · '+ORIGINS[m.from]+' · '+MATERIALS.get(materialOf(s)).name,onclick:()=>choose(s.id)},el('span',{textContent:m.name}),el('small',{textContent:notes||(m.from===S.stage?MATERIALS.get(materialOf(s)).name:ORIGINS[m.from]+'에서'),className:notes?'set':''}));press(pick,S.picked===s.id);
      const solo=el('button',{type:'button',className:'kit-solo',textContent:'단독',onclick:()=>look(S.view.kind==='slot'&&S.view.id===s.id?{kind:'all'}:{kind:'slot',id:s.id})});solo.setAttribute('aria-label',m.name+'만 보기');press(solo,S.view.kind==='slot'&&S.view.id===s.id);
      const r=el('div',{className:'kit-slot'+(s.off?' off':'')},on,pick,solo);r.dataset.slot=s.id;return r;
    };
    fill($('slots'),...(list.length?Object.entries(PHASES).flatMap(([p,name])=>{const L=list.filter(s=>phaseOf(MODULES.get(s.module))===p);return L.length?[el('h4',{textContent:name}),...L.map(row)]:[];}):[el('p',{textContent:'비어 있습니다. 「찾아보기」에서 모듈을 골라 넣으세요.'})]));
  }
  function choose(id){S.picked=S.picked===id?null:id;slots();inspector();about();}

  function knob(name,{min,max,step,value:usual,unit='',hint},value,set){
    const show=v=>unit?(v>0?'+':'')+v+unit:'×'+v.toFixed(2),out=el('output',{textContent:show(value)}),input=el('input',{type:'range',min,max,step,value}),row=el('label',{className:'kit-knob'+(value===usual?'':' set'),title:hint+' · 두 번 누르면 처음 값'},el('span',{textContent:name}),input,out);
    input.setAttribute('aria-label',name);input.oninput=()=>{const v=Number(input.value);out.textContent=show(v);row.classList.toggle('set',v!==usual);set(v);};input.ondblclick=()=>{input.value=usual;input.oninput();};return row;
  }
  const pair=(name,control)=>{control.setAttribute('aria-label',name);return el('label',{className:'kit-pair'},el('span',{textContent:name}),control);};
  let refresh=()=>{};
  function inspector(){
    const box=$('inspector'),s=S.picked&&slotOf(S.picked);refresh=()=>{};
    if(!s){fill(box,el('p',{className:'kit-dim',textContent:'왼쪽에서 모듈을 고르면 다른 모듈로 바꾸거나 재료, 색, 크기와 시작 시점을 조정할 수 있습니다.'}));return;}
    const id=s.id,m=MODULES.get(s.module),places=placesFor(m,S.stage),fits=[...MODULES.values()].filter(o=>placesFor(o,S.stage).length),named=o=>[o.id,o.name+' ('+ORIGINS[o.from]+')'],alike=fits.filter(o=>o.role===m.role);
    const swap=options(el('select',{id:'kit-swap'}),[['같은 역할 · '+ROLES[m.role][1],alike.map(named)],...Object.entries(PHASES).map(([p,name])=>[name,fits.filter(o=>phaseOf(o)===p&&!alike.includes(o)).map(named)]).filter(([,L])=>L.length)],m.id);
    swap.onchange=()=>put(swapModule({...S.doc,seed:S.seed},id,swap.value));
    const paint=options(el('select',{id:'kit-paint',disabled:m.materials.length<2}),[[null,m.materials.map((v,i)=>[v,MATERIALS.get(v).name+(i?'':' (기본)')])]],materialOf(s));paint.onchange=()=>edit(id,s=>{s.material=paint.value;});
    const tint=options(el('select',{id:'kit-tint'}),[[null,Object.entries(TINTS).map(([k,v])=>[k,v.name])]],s.tint??'fire');tint.onchange=()=>edit(id,s=>{s.tint=tint.value;});
    const at=n=>n==='path'?EVENTS.path:EVENTS[n]+' F'+STAGES[S.stage].events[n].frame,on=options(el('select',{id:'kit-event',disabled:places.length<2}),[[null,places.map(p=>[p,at(p)])]],s.on);on.onchange=()=>edit(id,s=>{s.on=on.value;});
    const own=el('input',{id:'kit-seed',value:s.seed??'',placeholder:'레이어와 같은 시드',inputMode:'numeric',autocomplete:'off'});
    own.onchange=()=>{const raw=own.value.trim(),n=raw===''?null:parseSeed(raw);if(raw&&n===null){said('시드는 0부터 4294967295까지의 정수입니다.');own.value=s.seed??'';return;}edit(id,s=>{if(n===null)delete s.seed;else s.seed=n;});};
    const slide=([k,d])=>knob(d.name,d,s.knobs?.[k]??d.value,v=>edit(id,s=>{s.knobs={...s.knobs,[k]:v};},{key:id+k,quiet:true}));
    const clear=el('button',{type:'button',id:'kit-clear',textContent:'조정 지우기',onclick:()=>edit(id,s=>{for(const k of ['knobs','material','tint','seed'])delete s[k];})}),when=el('p',{className:'kit-dim',id:'kit-when'});
    refresh=()=>{
      const s=slotOf(id);if(!s)return;const {from,to}=spanOf(s,S.stage);clear.disabled=!s.knobs&&!s.material&&!s.tint&&s.seed===undefined;
      when.textContent=from<0?'F0보다 '+-from+'장 먼저 시작해 앞이 잘립니다. F'+to+' 안에 끝납니다.':'F'+from+'부터 F'+to+' 사이에 나옵니다.';when.classList.toggle('bad',from<0);
    };refresh();
    fill(box,
      el('div',{className:'kit-line'},el('h3',{textContent:m.name}),clear,el('button',{type:'button',id:'kit-drop',textContent:'빼기',onclick:()=>{const d=copy(S.doc);d.slots=d.slots.filter(s=>s.id!==id);put(d,{said:'「'+m.name+'」'+josa(m.name,'을')+' 뺐습니다.'});}})),
      el('p',{className:'kit-dim',textContent:m.note}),
      el('div',{className:'kit-pairs'},pair('바꿔 넣기',swap),pair('재료',paint),pair('불색',tint),pair('붙는 장면',on),pair('따로 시드',own)),
      el('div',{className:'kit-knobs'},...m.knobs.map(k=>slide([k,KNOBS[k]])),...Object.entries(COMMON).map(slide)),when);
  }

  // ---- looking for modules and materials
  function found(){
    for(const b of $('kind').children)press(b,b.dataset.kind===S.tab);
    const q=$('search').value.trim().toLowerCase().split(/\s+/).filter(Boolean),from=$('origin').value,fits=m=>q.every(w=>words(m).includes(w)),out=[];
    const item=(m,note)=>{const b=el('button',{type:'button',onclick:()=>{S.item[S.tab]=m.id;look({kind:S.tab,id:m.id});about();if(!player.playing)player.play();}},el('span',{textContent:m.name}),el('small',{textContent:note}));b.dataset.item=m.id;press(b,S.item[S.tab]===m.id);return b;};
    if(S.tab==='module')for(const [p,name] of Object.entries(PHASES)){const L=[...MODULES.values()].filter(m=>phaseOf(m)===p&&(!from||m.from===from)&&fits(m));if(L.length)out.push(el('h4',{textContent:name}),...L.map(m=>item(m,ORIGINS[m.from])));}
    else for(const [g,name] of Object.entries(GROUPS)){const L=[...MATERIALS.values()].filter(m=>m.group===g&&fits(m)&&(!from||m.users.some(u=>MODULES.get(u).from===from)));if(L.length)out.push(el('h4',{textContent:name}),...L.map(m=>item(m,'모듈 '+m.users.length+'개')));}
    fill($('found'),...(out.length?out:[el('p',{className:'kit-dim',textContent:'찾은 것이 없습니다. 다른 말로 찾아보세요.'})]));
  }
  function about(){
    const box=$('about'),m=S.tab==='module'?MODULES.get(S.item.module):MATERIALS.get(S.item.material);
    if(!m){fill(box,el('p',{className:'kit-dim',textContent:S.tab==='module'?'모듈을 누르면 그 모듈만 재생합니다.':'재료를 누르면 견본을 재생합니다.'}));return;}
    if(S.tab==='module'){
      const places=placesFor(m,S.stage),picked=S.picked&&slotOf(S.picked),full=S.doc.slots.length>=MOST,share=sharing(m);
      fill(box,el('strong',{textContent:m.name}),el('p',{className:'kit-dim',textContent:m.note+(share?' '+share+'.':'')}),
        el('div',{className:'kit-line'},
          el('button',{type:'button',id:'kit-put',className:'primary',textContent:'조립에 넣기',disabled:!places.length||full,onclick:()=>{const r=addModule(doc(),m.id);S.picked=r.id;put(r.document,{view:{kind:'all'},said:'「'+m.name+'」'+josa(m.name,'을')+' 넣었습니다.'});}}),
          el('button',{type:'button',id:'kit-swapin',textContent:'고른 자리에 바꿔 넣기',disabled:!picked||!places.length||picked.module===m.id,onclick:()=>{put(swapModule(doc(),S.picked,m.id),{view:{kind:'all'},said:'「'+m.name+'」'+josa(m.name,'으로')+' 바꿨습니다.'});}})),
        !places.length?el('p',{className:'kit-dim bad',textContent:m.needs==='jump'?'뛰어내리는 동작이 있는 지면 내리찍기에서만 쓸 수 있습니다.':'이 효과에는 날아가는 길이 없어 넣을 수 없습니다.'}):full?el('p',{className:'kit-dim bad',textContent:'모듈 '+MOST+'개가 다 찼습니다. 하나를 빼거나 자리를 골라 바꿔 넣으세요.'}):'');
      return;
    }
    const users=S.doc.slots.filter(s=>materialOf(s)===m.id),fits=S.doc.slots.filter(s=>MODULES.get(s.module).materials.includes(m.id)&&materialOf(s)!==m.id),off=users.length&&users.every(s=>s.off);
    const all=(L,fn,note)=>{const ids=new Set(L.map(s=>s.id)),d=copy(S.doc);for(const s of d.slots)if(ids.has(s.id))fn(s);put(d,{view:{kind:'all'},said:note});};
    const again=()=>{clearTimeout(gate);gate=setTimeout(()=>{if(dialog.open&&S.view.kind==='material')look(S.view,{quiet:true});},90);};
    const tint=options(el('select',{id:'kit-sample-tint'}),[[null,Object.entries(TINTS).map(([k,v])=>[k,v.name])]],S.paint.tint);tint.onchange=()=>{S.paint.tint=tint.value;again();};
    fill(box,el('strong',{textContent:m.name}),el('p',{className:'kit-dim',textContent:m.note}),
      el('div',{className:'kit-pairs'},pair('견본 불색',tint)),knob('견본 크기',{...KNOBS.size,min:.5,max:1.6},S.paint.size,v=>{S.paint.size=v;again();}),
      el('div',{className:'kit-line'},
        el('button',{type:'button',id:'kit-wear',className:'primary',textContent:'입힐 수 있는 모듈 '+fits.length+'개에 입히기',disabled:!fits.length,onclick:()=>all(fits,s=>{s.material=m.id;},'「'+m.name+'」'+josa(m.name,'을')+' '+fits.length+'개 모듈에 입혔습니다.')}),
        el('button',{type:'button',id:'kit-hide',textContent:users.length?'이 재료의 모듈 '+users.length+'개 '+(off?'켜기':'끄기'):'이 조립에 쓰이지 않음',disabled:!users.length,onclick:()=>all(users,s=>{if(off)delete s.off;else s.off=true;},'')})),
      el('p',{className:'kit-dim',textContent:'쓸 수 있는 모듈 · '+m.users.map(u=>MODULES.get(u).name).join(', ')}));
  }

  // ---- files and leaving
  async function png(){
    const v=S.view,n=player.n,name=v.kind==='all'?S.doc.name:v.kind==='usual'?'기본':v.kind==='slot'?MODULES.get(slotOf(v.id).module).name:(MODULES.get(v.id)??MATERIALS.get(v.id)).name;
    $('png').disabled=true;
    try{const r=await player.png(jobOf(v),n);downloadBlob(r.blob,fileName(name)+'-F'+String(n).padStart(3,'0')+'.png');said(r.w+'×'+r.h+'px 투명 PNG를 저장했습니다. F'+n+', '+$('shown').textContent+'.');}
    catch(error){if(dialog.open)said('PNG를 저장하지 못했습니다. '+error.message);}
    finally{$('png').disabled=false;}
  }
  async function openFile(){
    const f=$('file').files[0];$('file').value='';if(!f)return;const open=S;
    try{
      if(f.size>65536)throw Error('조립 파일은 64 KiB까지입니다.');
      const d=parseAssembly(await f.text());if(S!==open||!dialog.open)return;
      if(d.stage!==S.stage)throw Error('「'+LABELS[d.stage]+'」의 조립입니다. 그 효과의 편집 창에서 열어 주세요.');
      const {seed}=d,take=seed!==S.seed&&confirmUI('이 파일은 시드 '+seed+josa(seed,'으로')+' 만들었습니다. 레이어 시드도 '+S.seed+'에서 '+seed+josa(seed,'으로')+' 바꿀까요?\n취소하면 조립만 열고 시드는 그대로 둡니다.');
      if(put(d,{view:{kind:'all'},said:'「'+d.name+'」 파일을 열었습니다.'+(seed!==S.seed&&!take?' 시드는 '+S.seed+josa(S.seed,'을')+' 유지합니다.':'')})&&take){S.seed=seed;settle();}
    }catch(error){said('파일을 열지 않았습니다. '+error.message);}
  }
  function close(){if(!dialog?.open)return;clearTimeout(gate);player.close();dialog.close();S=null;}
  function leave(){if(changed()&&!confirmUI('적용하지 않은 조립 변경이 있습니다. 버리고 닫을까요?'))return;close();}
  function apply(){
    // A changed assembly does not go by the name of the confirmed one.
    const d=doc();if(!isUsual(d)&&d.name===RECIPES[S.stage].name)d.name=LABELS[S.stage]+' 수정본';
    try{if(S.apply(d,S.seed)!==false)close();}
    catch(error){said('적용하지 않았습니다. '+error.message);}
  }
  function examples(){
    const list=[{...RECOMMENDED[S.stage],best:true},...EXAMPLES[S.stage]];
    $('examples').replaceChildren(...list.map(e=>{
      const b=el('button',{type:'button',onclick:()=>{
        if(S.example===e.id)return;
        if(!isUsual(S.doc)&&!S.example&&!confirmUI('지금 조립을 「'+e.name+'」'+josa(e.name,'으로')+' 바꿀까요? 되돌리기로 돌아올 수 있습니다.'))return;
        put({...applySteps(RECIPES[S.stage],e.steps),name:e.name},{example:e.id,view:{kind:'all'},said:'「'+e.name+'」'+josa(e.name,'을')+' 열었습니다. 기본 조합은 그대로이며 언제든 복원할 수 있습니다.'});
      }},el('strong',{textContent:(e.best?'추천 · ':'')+e.name}),el('small',{textContent:e.text}));
      b.dataset.example=e.id;return b;
    }));
  }

  return {
    get active(){return !!dialog?.open;},
    get dirty(){return !!dialog?.open&&changed();},
    /**
     * `document` is the assembly to begin with, nothing for the usual one. `apply(document,seed)` puts it into the scene; it may refuse.
     * `sheet(document)` says what an export of it would be, as {text, bold}, or nothing.
     */
    open({stage,document=null,seed=1,mode='edit',name=LABELS[stage],background='#101722',sheet=null,apply:take}){
      if(!dialog)build();
      const d=document??usualOf(stage);
      S={stage,seed,firstSeed:seed,doc:flat(d),past:[],example:null,picked:null,view:{kind:'all'},tab:'module',item:{module:null,material:null},paint:{size:1,tint:'fire'},background,mode,sheet,apply:take,window:{x:0,y:0,w:1,h:1},at:0};
      S.first=text(S.doc);
      $('title').textContent=name+' · 재료와 모듈';$('screen').style.background=background;$('search').value='';$('origin').value='';said('');
      dialog.showModal();examples();inspector();about();state();
      const hit=STAGES[stage].events.hit.frame;look({kind:'all'},{at:hit+3});dialog.scrollTop=0;$('slots').scrollTop=0;
    },
    close,
    get numbers(){return {...player.count,run:player.run,playing:player.playing&&!player.waiting,frame:player.n,frames:player.frames,took:player.took??[]};},
    get document(){return S?copy(doc()):null;}
  };
}
