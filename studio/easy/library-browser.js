import {pickMaterial,pickWhole} from '../materials/revisions.js';
import {conversionFor} from '../../src/effects/ground-ring-presets.js';
import {roles,categories} from '../../src/effects/material-parts/catalog.js';
import {newBundle} from '../../src/effects/material-parts/bundle.js';
import {defaultEdition} from '../../src/effects/material-parts/defaults.js';
import {setQuality} from '../../src/effects/material-parts/quality.js';
import {setEdition} from '../../src/effects/material-parts/editions.js';
import {setOption} from '../../src/effects/material-options.js';
import {kitMotion,kitOptions,seamless} from '../../src/effects/kit-materials.js';
import {createCatalogCueProject,createDefaultCue,guidedEffect} from '../../src/core/guided-authoring.js';
import {categoryOptions,paginate} from '../materials/browse.js';
import {cardOf,cardRole,searchCards,shapeOf} from '../materials/material-cards.js';
import {followFavorites,loadShelf,setFavorite} from '../materials/storage.js';
import {listPresets,presetCue,presetPrefix,presetSpec} from '../materials/preset-library.js';
import {adjustMaterial,holdQuality,qualityDescription,qualityLabel} from '../materials/quality.js';
import {editionControl} from '../materials/editions.js';
import {iceSpikes} from '../../src/core/stage-view.js';
import {FINISHED_FILTERS,finishedEffect,matches,ownMaterial,searchFinished} from '../materials/library-items.js';
import {createBundlePreview,partThumb} from './library-picker.js';
import {createCuePreview} from './cue-preview.js';
import {materialPreviewTime,ownDuration} from './easy-model.js';
import {materialThumb} from './material-editor.js';
import {previewTimes} from './preview-times.js';
import {createShapeChooser,searchAsTyped} from './shape-chooser.js';

const $=id=>document.getElementById(id),sample=id=>$('sample-'+id);
const PAGE=30,VIEWS=['effects','materials'];
function el(tag,text='',cls=''){
  const node=document.createElement(tag);
  node.textContent=text;
  if(cls)node.className=cls;
  if(tag==='button')node.type='button';
  return node;
}
export const cardImage=id=>{
  const img=el('img');
  img.src=new URL('../thumbnails/'+id+'.png',import.meta.url).href;
  img.alt='';img.loading='lazy';img.width=160;img.height=100;
  return img;
};
const count=n=>n.toLocaleString('ko-KR');
/** What an exchange leaves as it is and somebody would miss, said before it happens. */
function kept(doc,cue){
  if(cue.untilEnd)return ' 「대상이 끝날 때까지 반복」은 그대로입니다.';
  const own=ownDuration(doc,cue);
  return own===null?'':' 직접 정한 보이는 시간 '+Number(own.toFixed(2))+'초는 그대로입니다.';
}

// The two lists of the library: finished effects, which are used as they are, and materials, which are built with. Every material is in
// the one list, whatever it was drawn for, and what somebody saved is in it too: see material-cards.js. The VFX workspace
// shows them in its left panel. The skill workspace borrows the materials for the window that adds to a stage.
// Nothing here changes a document: `host.accept` and `host.place` do, after a button that says so.
export function createLibraryBrowser(host){
  const total=$('material-total'),dialog=sample('dialog');
  const query=$('material-query'),family=$('material-family'),role=$('material-role'),star=$('material-favorites'),saved=$('open-my-materials'),shapes=sample('shapes');
  const finishedQuery=$('finished-query'),finishedFamily=$('finished-family'),finishedFilter=$('finished-kind');
  const players={bundle:createBundlePreview(sample,'미리보기'),cue:createCuePreview(sample,'미리보기')};
  let player=players.bundle,view='materials',favorites=null,onlyFavorites=false,onlyMine=false,selection=null,shown={},drawn=new Set();
  // What a card in the list does when another of its shapes is looked at.
  const followers=new Map();
  // What a card gives to the nodes when it is dragged there: {title, thumb, effect, changes}, {.., bundle} or {.., preset}.
  const carriers=new WeakMap();

  // ---- cards
  function card(grid,about,{open,add}){
    const box=el('div','','library-card'),main=el('button','','library-open'),plus=add?el('button','＋','library-add'):null;
    main.setAttribute('aria-haspopup','dialog');main.onclick=open;
    box.append(main);
    if(plus){plus.disabled=!host.room();plus.onclick=()=>run(add,plus);box.append(plus);}
    fill(box,about);
    grid.append(box);
    return {box,main};
  }
  function fill(box,{id,title,sub,thumb,label=title+' · '+sub}){
    const [main,plus]=box.children;
    main.dataset.id=id;main.title=label;main.setAttribute('aria-label',label+' 미리보기');
    main.replaceChildren(thumb,el('strong',title,id.startsWith('mine:')?'user-label':''),el('small',sub));
    if(plus){plus.dataset.add=id;plus.title=title+' · 미리보기 없이 바로 추가';plus.setAttribute('aria-label',title+' 레이어로 추가');}
  }
  function run(action,button){
    try{action();button?.isConnected&&button.focus({preventScroll:true});}
    catch(error){host.notice(error.message);}
  }
  function drawRows(grid,rows,empty){
    let section;
    grid.replaceChildren();grid.scrollTop=0;
    for(const row of rows){
      if(row.section!==section){
        section=row.section;
        if(section){const head=el('h3');head.append(section,...(row.sectionNote?[el('small',row.sectionNote)]:[]));grid.append(head);}
      }
      row.draw(grid);
    }
    if(!rows.length)grid.append(...empty());
  }
  function noResult(reset,search,among){
    const back=el('button',search?'검색 지우고 전체 보기':'전체 보기');back.onclick=reset;
    return [el('p',(search?among+'에 「'+search+'」에 맞는 것이 없습니다.':'고른 조건에 맞는 것이 없습니다.')+' 다른 이름이나 분류로 찾아보세요.'),back];
  }

  // ---- finished effects
  function finishedRow(item){
    return {id:item.id,section:categories[item.family],draw(grid){
      const marks=[item.assembly&&'재료·모듈 편집',item.versions>1&&'버전 '+item.versions,item.whole&&'재료 '+item.parts+'장'].filter(Boolean);
      const {box,main}=card(grid,{id:item.id,title:item.title,sub:item.english,thumb:cardImage(item.id)},{
        open:()=>openFinished(item),
        add:item.whole&&item.parts>16?null:()=>host.place({effect:item.whole?null:item.id,bundle:item.whole?pickWhole(item.whole):null,title:item.title},host.mode(true))
      });
      main.dataset.effect=item.id;
      main.querySelector('small').dataset.uiEn=globalThis.studioLocale?.english(item.kindName)??item.english;
      if(marks.length)main.append(el('span',marks.join(' · '),'library-mark'));
      const plus=box.querySelector('.library-add');
      if(plus&&item.assembly)plus.dataset.finished=item.id;
    }};
  }
  function drawFinished(initialId){
    const rows=searchFinished({search:finishedQuery.value,family:finishedFamily.value,filter:finishedFilter.value}).map(finishedRow);
    say('effects',count(rows.length)+'종');
    paginate(rows,[$('finished-pages')],list=>drawRows($('finished-results'),list,()=>noResult(()=>{
      finishedQuery.value=finishedFamily.value=finishedFilter.value='';drawFinished();finishedQuery.focus();
    },finishedQuery.value.trim(),'완성 효과')),initialId,{size:PAGE,label:'완성 효과 페이지 선택'});
  }

  // ---- materials
  const kinds=family.options,kindName=id=>[...kinds].find(o=>o.value===id)?.text;
  /** The words of one shape: its own name, and where it comes from. */
  const sourceOf=shape=>shape.kind==='part'?(shape.named?shape.source:shape.title)+(conversionFor(shape.id)?' · 전환 가능':''):
    shape.kind==='kit'&&shape.item.motions>1?'움직임 '+shape.item.motions+'가지':'';
  const nameOf=shape=>shape.kind==='part'&&!shape.named?shape.source:shape.shown??shape.title;
  const spec=shape=>guidedEffect(host.read().doc,shape.id);
  function shapeThumb(shape){
    if(shape.part)return partThumb(shape.part);
    if(!spec(shape).material)return cardImage(shape.id);
    const cue=createDefaultCue(shape.id);
    for(const [key,value] of Object.entries(shape.changes))setOption(spec(shape),cue,key,value);
    return materialThumb(spec(shape),cue.options,cue.duration);
  }
  function cardText({card,found,shown}){
    const more=card.shapes.length,about=[nameOf(shown),sourceOf(shown)].filter(Boolean),single=card.single||more===1;
    return {id:shown.id,thumb:shapeThumb(shown),title:single?nameOf(shown):card.title,sub:(single&&about.length>1?about.slice(1):about).join(' · '),
      label:[single?'':card.title,...about,roles[shown.role]].filter(Boolean).join(' · '),
      badge:more>1?'모양 '+(found.length<more?found.length+'/':'')+more:''};
  }
  const ofPart=shape=>({...newBundle(),layers:[pickMaterial(shape.id)]});
  /** Adds the shape itself, with nothing chosen but which one it is. */
  function addShape(shape,mode){
    if(shape.part)return host.accept(ofPart(shape),mode);
    return host.place({effect:shape.id,changes:shape.changes,title:shape.item.title},mode);
  }
  const materialRow=(entry,section,sectionNote)=>({id:entry.shown.key,section,sectionNote,draw(grid){
    const {box,main}=card(grid,cardText(entry),{
      // Opened again from the same list it goes on with the shape that was looked at last, but an ID typed in full means that one.
      open:()=>openShape(entry.card,entry.exact?entry.shown:chooser.last(entry.card,listed())??entry.shown,entry.found),add:()=>addShape(entry.shown,host.mode(true))
    }),plus=box.querySelector('.library-add');
    const mark=()=>{
      const {shown}=entry,{badge}=cardText(entry);
      main.dataset.kind=shown.kind;main.dataset.shape=shown.key;main.dataset.card=entry.card.id;
      main.classList.toggle('favorite',isFavorite(shown));
      if(badge){main.append(el('span',badge,'variant-badge'));main.setAttribute('aria-label',main.getAttribute('aria-label')+' · 모양 '+entry.card.shapes.length+'가지');}
      if(shown.item?.role)plus.dataset.addMaterial=shown.item.role;else delete plus.dataset.addMaterial;
      if(shown.id==='part-ring')plus.id='add-ground-ring';else plus.removeAttribute('id');
    };
    // The card shows the shape that was looked at last, if the search allows it.
    carriers.set(box,()=>{
      const {shown}=entry,{title,thumb}=cardText(entry);
      return {title,thumb,...(shown.part?{bundle:ofPart(shown)}:{effect:shown.id,changes:shown.changes})};
    });
    followers.set(entry.card,shape=>{if(!entry.found.includes(shape))return;entry.shown=shape;fill(box,cardText(entry));mark();});
    mark();
  }});
  const mineRow=(item,section,sectionNote)=>({id:'mine:'+item.name,section,sectionNote,draw(grid){
    const version=item.entries.length,cue=presetCue(item,version);
    const {box,main}=card(grid,{id:'mine:'+item.name,title:item.name,sub:ownMaterial(item.effect).title+' · v'+version+' · '+Number(cue.duration.toFixed(2))+'초',thumb:materialThumb(presetSpec(item.effect),cue.options,cue.duration)},{
      open:()=>host.openPreset(item.name)
    });
    main.dataset.presetName=item.name;main.dataset.kind='mine';main.title=item.name+' · 버전 보기 및 추가';
    main.dataset.userPrefix=item.name;
    carriers.set(box,()=>({title:item.name,thumb:materialThumb(presetSpec(item.effect),cue.options,cue.duration),preset:cue}));
  }});
  function readMine(){
    const warning=$('saved-material-warning');
    warning.hidden=true;
    try{
      const {items,unreadable}=listPresets(localStorage);
      if(unreadable){warning.hidden=false;warning.textContent='읽을 수 없는 내 재료 '+unreadable+'개를 제외했습니다.';}
      return items.map(item=>{
        const {style}=item.entries.at(-1).options,shape=shapeOf(item.effect,style);
        return {...item,role:cardRole(item.effect),kinds:shape.kinds,terms:[item.name,item.effect,ownMaterial(item.effect).title,cardOf(item.effect).title,'내 재료',style??''].join(' ').normalize('NFC').toLowerCase()};
      });
    }catch{
      warning.hidden=false;warning.textContent='내 재료를 불러올 수 없습니다. 브라우저의 저장 권한을 확인해 주세요.';
      return [];
    }
  }
  function readFavorites(){
    if(favorites)return favorites;
    try{favorites=loadShelf(localStorage).favorites;}
    catch{favorites=new Set();host.notice('즐겨찾기를 읽지 못했어요. 재료 검색과 추가는 계속할 수 있습니다.');}
    return favorites;
  }
  const isFavorite=shape=>readFavorites().has(shape.id);
  const listed=()=>JSON.stringify([query.value,role.value,family.value,onlyFavorites,onlyMine]);
  function materialRows(initialId,bySpelling){
    const filter={search:query.value,bySpelling,role:role.value,category:family.value};
    const cards=onlyMine?[]:searchCards({...filter,favorites:onlyFavorites?readFavorites():null},initialId);
    const mine=onlyFavorites?[]:matches(readMine(),query.value,bySpelling).filter(m=>(!filter.role||m.role===filter.role)&&(!filter.category||m.kinds.includes(filter.category)));
    const exact=cards.filter(e=>e.exact),rest=cards.filter(e=>!e.exact);
    const rows=[...exact.map(e=>materialRow(e)),
      ...rest.filter(e=>!e.card.single).map(e=>materialRow(e,'재료','모양과 움직임을 골라 씁니다')),
      ...mine.map(m=>mineRow(m,'내 재료','이 브라우저에 보관한 재료')),
      ...rest.filter(e=>e.card.single).map(e=>materialRow(e,kindName(e.shown.kinds[0]),'한 효과에만 있는 그림'))];
    const n=cards.reduce((sum,e)=>sum+e.found.length,0);
    return {rows,text:onlyMine?count(mine.length)+'개':count(rows.length)+'종'+(n>cards.length?' · 모양 '+count(n)+'가지':'')};
  }
  function drawMaterials(initialId,typing){
    followers.clear();
    let {rows,text}=materialRows(initialId);
    const loose=!!typing&&!rows.length;
    if(loose)({rows,text}=materialRows(initialId,true));
    say('materials',text);
    star.setAttribute('aria-pressed',String(onlyFavorites));saved.setAttribute('aria-pressed',String(onlyMine));
    paginate(rows,[$('material-pages')],list=>drawRows($('material-results'),list,emptyMaterials),initialId,{size:PAGE});
    return loose;
  }
  function showAll(){query.value=family.value=role.value='';onlyFavorites=onlyMine=false;}
  function emptyMaterials(){
    const reset=()=>{showAll();drawMaterials();query.focus();},clear=()=>{query.value=family.value=role.value='';drawMaterials();query.focus();},search=query.value.trim();
    if(onlyMine&&!search&&!role.value&&!family.value){
      const box=el('div','','saved-empty'),browse=el('button','전체 재료 보기');
      browse.onclick=reset;
      box.append(el('strong','아직 저장한 재료가 없습니다.'),el('p','재료를 추가한 뒤 속성의 ‘내 프리셋’에서 ‘＋ 저장’을 누르세요.'),browse);
      return [box];
    }
    if(onlyFavorites&&!readFavorites().size){
      const back=el('button','전체 재료 보기');back.onclick=reset;
      return [el('p','재료를 미리 볼 때 ☆를 누르면 여기에 모아 볼 수 있어요.'),back];
    }
    return noResult(clear,search,onlyMine?'내 재료':onlyFavorites?'즐겨찾기':'재료');
  }

  // ---- which of the two lists
  function say(list,text){shown[list]=text;if(list===view)total.textContent=text;}
  function draw(list=view,initialId){
    drawn.add(list);
    if(list==='effects')drawFinished(initialId);else drawMaterials(initialId);
  }
  function show(next,{focus=false,keep=false}={}){
    if(!VIEWS.includes(next))return;
    view=next;
    for(const id of VIEWS){
      const tab=$('tab-'+id),on=id===view;
      tab.setAttribute('aria-selected',String(on));tab.tabIndex=on?0:-1;$(id+'-panel').hidden=!on;
    }
    if(!drawn.has(view))draw();
    total.textContent=shown[view]??'';
    if(focus)$('tab-'+view).focus();
    if(!keep)host.viewed?.(view);
  }
  for(const [index,id] of VIEWS.entries()){
    const tab=$('tab-'+id);
    tab.onclick=()=>show(id);
    tab.onkeydown=event=>{
      const at={ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:VIEWS.length-1}[event.key];
      if(at===undefined)return;
      event.preventDefault();event.stopPropagation();
      show(VIEWS[(at+VIEWS.length)%VIEWS.length],{focus:true});
    };
  }
  categoryOptions(family);categoryOptions(finishedFamily);
  for(const [id,label] of Object.entries(roles))role.add(new Option(label,id));
  for(const [id,label] of Object.entries(FINISHED_FILTERS))finishedFilter.add(new Option(label,id));
  finishedQuery.oninput=finishedFamily.onchange=finishedFilter.onchange=()=>drawFinished();
  searchAsTyped(query,typing=>drawMaterials(undefined,typing));
  role.onchange=family.onchange=()=>drawMaterials();
  star.onclick=()=>{onlyFavorites=!onlyFavorites;onlyMine=false;favorites=null;drawMaterials();};
  saved.onclick=()=>{onlyMine=!onlyMine;onlyFavorites=false;drawMaterials();};

  // ---- the window with one card of either list: alone, moving, with what can be chosen before it is added
  function openSelection(next){
    host.pause();
    selection={...next,mode:host.mode(false)};
    const {doc,selectedId}=host.read(),{mode}=selection,cue=mode.type==='replace'?doc.cues.find(c=>c.id===mode.cueId):doc.cues.find(c=>c.id===selectedId);
    selection.doc=doc;selection.replace=cue?{type:'replace',cueId:cue.id,stage:mode.stage}:null;
    const room=host.room(next.layers??1),replacing=mode.type==='replace';
    sample('title').textContent=next.title;
    sample('description').textContent=next.description;
    sample('note').textContent=next.note??'';
    sample('variants').replaceChildren(...(next.controls??[]).filter(Boolean));
    sample('error').textContent='';
    sample('star').hidden=!next.shape;sample('quality').hidden=true;
    if(next.shape)displayStar();
    showShapes(next);
    document.querySelector('#held-sample-quality')?.remove();
    const assemble=sample('assemble');
    assemble.hidden=!next.assembly||!host.assemble;assemble.disabled=!host.room();
    assemble.onclick=()=>{dialog.close();host.assemble(next.assembly);};
    const choose=sample('choose');
    choose.hidden=!next.whole;
    choose.onclick=()=>{const mode=selection.mode;dialog.close();host.chooseParts(next.whole,mode);};
    sample('add').hidden=replacing;sample('add').disabled=!room;
    // An exchange has no stage to add to, and no such button.
    if(!replacing)sample('add').textContent=host.addLabel?.(mode)??'＋ 레이어 추가';
    sample('replace').hidden=!cue||next.layers>1||(!replacing&&!host.replaceSelected);
    sample('replace').classList.toggle('primary',replacing);
    sample('help').textContent=!room&&next.layers>1?'한 작업에는 레이어를 16개까지 담을 수 있어 '+next.layers+'장을 모두 추가할 수 없습니다. 「재료 골라 담기」에서 필요한 재료만 고르세요.':
      (room||replacing?'':'레이어가 16개라 더 추가할 수 없어요. ')+(sample('replace').hidden?(doc.cues.length?'추가하면 지금 있는 것은 그대로 둡니다.':'첫 레이어를 추가하면 캔버스에서 바로 재생됩니다.'):'교체하면 「'+host.title(cue)+'」의 재료와 옵션만 바뀝니다.'+kept(doc,cue));
    return cue;
  }
  function start(next,load){
    // Another setting of the same thing is drawn by the worker that is already there.
    if(next!==players.cue||player!==next)players.cue.stop();
    players.bundle.stop();
    player=next;
    try{
      load();
      if(!dialog.open)dialog.showModal();
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)player.play();
    }catch(error){player.stop();host.notice('재료를 미리 볼 수 없어요. '+error.message);}
  }
  /** Something with settings of its own: a separate or basic material, or a finished effect. */
  function openCue({item,title,description,controls,note,layers,assembly,changes={},...at}){
    const spec=guidedEffect(host.read().doc,item.id),cue=createDefaultCue(item.id);
    for(const [key,value] of Object.entries(changes))setOption(spec,cue,key,value);
    const focus=()=>spec.kit||spec.material?materialPreviewTime(cue):Math.min(previewTimes[item.id]??.25,cue.duration*.7);
    const change=(key,value)=>{
      changes[key]=value;
      if(key==='edition')setEdition(cue.options,value);else setOption(spec,cue,key,value);
      sample('note').textContent=note?.(cue)??'';
      start(players.cue,()=>players.cue.preview(createCatalogCueProject(cue,host.read().doc.seed,host.read().doc),focus()));
    };
    openSelection({title,description,layers,assembly,...at,controls:controls(spec,cue,change),note:note?.(cue),
      place:mode=>host.place({effect:item.id,changes,title:at.shape?item.title:title},mode)});
    start(players.cue,()=>players.cue.preview(createCatalogCueProject(cue,host.read().doc.seed,host.read().doc),focus()));
  }
  function choice(label,option,value,onChange){
    const box=el('label',label,'variant-control'),select=el('select');
    select.dataset.choice=option.key;select.setAttribute('aria-label',label);
    for(const v of option.values)select.add(new Option(option.labels?.[v]??v,v));
    select.value=value;select.onchange=()=>onChange(select.value);
    box.append(select);
    return box;
  }
  // ---- the shapes of one material, to choose from beside the picture
  const chooser=createShapeChooser(shapes,{
    draw(s){
      const pick=el('button','','shape-pick');
      pick.append(shapeThumb(s),el('strong',s.part&&s.named?s.source:nameOf(s)),...(s.part?[el('small',s.shown??s.title)]:sourceOf(s)?[el('small',sourceOf(s))]:[]));
      if(globalThis.studioLocale)pick.dataset.uiAria='Shape: '+[nameOf(s),sourceOf(s)].filter(Boolean).map(globalThis.studioLocale.english).join(' · ');
      pick.setAttribute('aria-label',[nameOf(s),sourceOf(s)].filter(Boolean).join(' · ')+' 모양');
      return pick;
    },
    /** What the whole list has for a search that finds nothing on this card. */
    elsewhere:search=>({count:searchCards({search}).length,go(){dialog.close();showAll();query.value=search;drawMaterials();query.focus();}})
  });
  function showShapes({card,shape,found,choices}){
    const several=(card?.shapes.length??0)>1;
    dialog.classList.toggle('has-shapes',several);shapes.hidden=!several;
    dialog.classList.toggle('many-shapes',several&&chooser.show(card,{shape,found,list:listed(),open:dialog.open,
      onPick(s){followers.get(card)?.(s);openShape(card,s,found,choices);}}));
  }
  /** `choices` keeps the version and strength that were picked for a part while the other shapes are tried. */
  function openShape(card,shape,found,choices=new Map()){
    const at={card,shape,found,choices},first=!dialog.open;
    if(shape.part)openPart(shape.part,at);else openOwn(shape,at);
    if(first&&!shapes.hidden)chooser.opened();
  }
  function openOwn({item,style,changes},at){
    const option=(spec,key)=>spec.options.find(o=>o.key===key),kit=item.kind==='kit';
    openCue({item,...at,title:style??item.title,changes:{...changes},
      description:[roles[at.shape.role],kit?item.note:at.shape.note??at.card.note].join(' · '),
      controls(spec,cue,change){
        if(!spec.kit)return [];
        // a choice that the movement or the form has no use for is put away while that one is picked
        const boxes=['tint','form','path'].map(key=>option(spec,key)).filter(Boolean).map(o=>[o.key,choice(o.label,o,cue.options[o.key],v=>{change(o.key,v);fit();})]);
        const fit=()=>{const asked=kitOptions(spec,cue.options).map(o=>o.key);for(const [key,box] of boxes)box.hidden=!asked.includes(key);};
        fit();
        return [spec.kit.motions.length>1&&choice('움직임',option(spec,'motion'),cue.options.motion,v=>{change('motion',v);fit();}),...boxes.map(([,box])=>box)];
      },
      note(cue){
        if(!kit)return '크기, 색과 다른 값은 추가한 뒤 레이어 속성에서 바꿉니다.';
        const motion=kitMotion(cue);
        return motion.note+(seamless(motion.id)?'':' '+Number(cue.duration.toFixed(2))+'초 동안 한 번 재생됩니다.'+(motion.usedBy?' 완성 효과 「'+motion.usedBy+'」에서 쓰는 움직임입니다.':''));
      }});
  }
  function openFinished(item){
    if(item.whole){
      const bundle=pickWhole(item.whole);
      openSelection({title:item.title,description:item.english+' · '+item.familyName+' · '+item.kindName,layers:item.parts,whole:item.whole,
        note:'재료 '+item.parts+'장이 모여 한 효과가 됩니다. 원래 순서와 시간 그대로 레이어 '+item.parts+'개로 들어갑니다.',
        place:mode=>host.place({bundle,title:item.title},mode)});
      start(players.bundle,()=>players.bundle.preview(bundle));
      return;
    }
    const spatialIce=item.id===iceSpikes&&host.read().doc.viewElevation!==undefined;
    openCue({item,title:item.title,description:item.english+' · '+item.familyName+' · '+item.kindName,assembly:item.assembly,
      controls:(spec,cue,change)=>spatialIce?[]:[editionControl(item.id,item.title,defaultEdition(item.id),id=>change('edition',id))],
      note:()=>spatialIce?'공통 시점에 맞춘 입체 가시를 표시합니다.':item.assembly?'확정된 그림 그대로 넣거나, 재료와 모듈로 나눠 바꾼 뒤 넣을 수 있습니다.':''});
  }
  function openPart(part,at){
    const {choices}=at,layer=choices.get(part.id)??pickMaterial(part.id),bundle={...newBundle(),layers:[layer]};
    choices.set(part.id,layer);
    const edition=editionControl(part.id,part.title+' '+part.label,layer.edition,id=>{setEdition(layer,id);quality();start(players.bundle,()=>players.bundle.preview(bundle));});
    openSelection({title:at.shape.shown??part.label,part,...at,note:at.shape.note,description:part.title+' · '+part.roleName+(conversionFor(part.id)?' · 기본 설정으로 추가하면 속성에서 지면 고리로 전환할 수 있어요.':''),
      controls:[edition],place:mode=>host.accept(bundle,mode)});
    const adjust=sample('quality');
    function quality(){
      adjust.hidden=!qualityDescription(part.id);
      adjust.textContent=qualityLabel(layer.quality)+' · 조절';
      adjust.classList.toggle('enhanced',!!layer.quality);
      document.querySelector('#held-sample-quality')?.remove();
      const held=!adjust.hidden&&holdQuality(adjust,part.id,layer);
      if(held)adjust.after(held);
    }
    quality();
    adjust.onclick=()=>{
      player.pause();
      adjustMaterial(bundle,part,q=>{setQuality(layer,q);quality();players.bundle.preview(bundle);});
    };
    start(players.bundle,()=>players.bundle.preview(bundle));
  }
  function displayStar(){
    const on=isFavorite(selection.shape);
    sample('star').setAttribute('aria-pressed',String(on));
    sample('star').textContent=on?'★ 즐겨찾기':'☆ 즐겨찾기';
  }
  sample('star').onclick=()=>{
    try{
      const {shape}=selection;
      setFavorite(localStorage,shape.id,!isFavorite(shape));
      favorites=null;displayStar();
      inPlace(()=>drawMaterials(shape.key));
    }catch{sample('error').textContent='즐겨찾기를 저장할 수 없습니다. 브라우저 저장 공간을 확인하세요.';}
  };
  function apply(mode){
    try{
      if(host.read().doc!==selection.doc)throw Error('편집 중인 작업이 바뀌었습니다. 미리보기 창을 다시 열어 주세요.');
      if(selection.place(mode)===false)return;
      dialog.close();
      host.placed?.();
    }catch(error){sample('error').textContent=error.message;}
  }
  sample('add').onclick=()=>apply(selection.mode);
  sample('replace').onclick=()=>apply(selection.replace);
  sample('cancel').onclick=()=>dialog.close();
  dialog.onclose=()=>{
    if(dialog.open)return;
    const {card}=selection??{},focus=document.activeElement;
    players.bundle.stop();players.cue.stop();selection=null;
    // A star draws the list anew, and the card that the window was opened from is another button then.
    if(card&&(focus===document.body||dialog.contains(focus)))$('material-results').querySelector('[data-card="'+card.id+'"]')?.focus({preventScroll:true});
  };

  // ---- what changes from outside
  window.addEventListener('storage',event=>{
    const mine=!event.key||event.key.startsWith(presetPrefix);
    let stars=true;
    try{stars=followFavorites(localStorage,event);}catch{}
    if(stars)favorites=null;
    if(stars&&selection?.shape)displayStar();
    if((mine||stars)&&drawn.has('materials'))refresh();
  });
  $('preset-dialog').addEventListener('close',refresh);
  /** The same list again, with other marks on it, stays where it was scrolled to. */
  function inPlace(redraw){const grid=$('material-results'),top=grid.scrollTop;redraw();grid.scrollTop=top;}
  function refresh(){
    if(!drawn.has('materials'))return;
    const grid=$('material-results'),keyOf=node=>node?.dataset.shape??node?.dataset.id,current=grid.contains(document.activeElement)?keyOf(document.activeElement):null;
    inPlace(()=>drawMaterials(current??keyOf(grid.querySelector('[data-id]'))));
    if(current)([...grid.querySelectorAll('[data-id]')].find(b=>keyOf(b)===current)??query).focus({preventScroll:true});
  }
  let open=null;
  function sync(){
    const room=host.room();
    if(room===open)return;
    open=room;
    for(const button of document.querySelectorAll('.library-add'))button.disabled=!room;
  }
  return {
    show,sync,draw,carried:box=>carriers.get(box)(),
    /** The list of materials narrowed to one of them, as a link from the older pages asks for. */
    find(id){showAll();query.value=id;draw('materials',id);},
    openFinished:id=>openFinished(finishedEffect(id)),
    get view(){return view;},
    get active(){return dialog.open;},
    close(){dialog.close();}
  };
}
