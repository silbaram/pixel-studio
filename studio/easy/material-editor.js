import {createDialogPreview,displayFrame} from './dialog-preview.js';
import {renderProject} from '../../src/core/runtime.js';
import {catalog,createCatalogCueProject,createDefaultCue,createGuidedCue,compileGuidedDocument} from '../../src/core/guided-authoring.js';
import {createEasyCue,createEasyDocument,stagesFor,cueFocusTime,materialPreviewTime} from './easy-model.js';
import {composeMaterials,materialRows,materialSets} from './material-model.js';
import {restyle} from '../../src/effects/material-options.js';

const $=id=>document.querySelector('#'+id);
function node(tag,cls,text){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text!==undefined)el.textContent=text;
  return el;
}
function button(text,fn){
  const b=node('button','',text);
  b.type='button';b.onclick=fn;
  return b;
}

// Thumbnails are sampled from the same bundled material as the exported asset.
const thumbnails=new Map();
export function materialThumb(spec,options,duration=spec.duration,seed=42){
  const key=JSON.stringify([spec.id,options,duration,seed]);
  let item=thumbnails.get(key);
  if(!item){
    const cue=createGuidedCue(spec.id);
    Object.assign(cue.options,options);
    cue.duration=duration;
    const time=materialPreviewTime(cue);
    const result=renderProject(createCatalogCueProject(cue,seed),time);
    const source=node('canvas');
    displayFrame(source,result);
    item={source,bounds:result.stats.bounds};
    if(thumbnails.size>=72)thumbnails.delete(thumbnails.keys().next().value);
    thumbnails.set(key,item);
  }
  const canvas=node('canvas','material-thumb');
  canvas.width=96;canvas.height=72;
  canvas.setAttribute('aria-hidden','true');
  const b=item.bounds;
  if(b){
    const scale=Math.min(84/b.width,60/b.height);
    const ctx=canvas.getContext('2d');
    // Preserve subpixel coverage of a thin ellipse in small UI samples.
    ctx.imageSmoothingEnabled=spec.material==='ring'&&scale<1;
    if(spec.material==='ring')canvas.classList.add('ring-thumb');
    ctx.drawImage(item.source,b.x,b.y,b.width,b.height,48-b.width*scale/2,36-b.height*scale/2,b.width*scale,b.height*scale);
  }
  return canvas;
}

export function createMaterialEditor({accept}){
  const dialog=$('material-editor'),apply=$('material-apply');
  const status=$('material-status'),name=$('material-name');
  const switchView=$('material-switch');
  const preview=createDialogPreview('material',error=>{status.textContent=error.message;apply.disabled=true;});
  let session=null;
  function close(){
    session=null;preview.close();dialog.close();
  }
  function refresh(focus){
    const {doc,mode,rows}=session;
    const selected=rows.filter(r=>r.enabled);
    const count=selected.length;
    const replace=mode.type==='replace',fresh=mode.type==='new';
    $('material-count').textContent=replace?'교체할 재료 한 가지':count+'개 선택 · 총 '+rows.length+'종';
    $('material-toggle').hidden=replace;
    $('material-toggle').textContent=count?'전체 해제':'전체 선택';
    $('material-destination').hidden=replace||!!mode.stage;
    $('material-name-row').hidden=!fresh;
    $('material-scene').textContent=fresh?'새 조립':'현재 조립에 반영한 모습';
    $('material-info').textContent=replace?'선택한 한 줄의 재료를 바꿉니다. 시간과 캔버스 배치는 유지됩니다.':
      fresh?'현재 조립을 백업한 뒤 새 작업으로 엽니다. 재료마다 한 줄씩 따로 편집할 수 있습니다.':
      '선택한 재료를 각각 독립된 줄로 넣습니다. 기존 효과는 그대로 남습니다.';
    apply.textContent=replace?'한 줄 교체':fresh?'새 조립으로 만들기':count+'개 추가';
    status.textContent='';
    session.result=null;
    const jumps=$('material-jumps');jumps.replaceChildren();
    try{
      const next=composeMaterials(doc,mode,rows);
      const compiled=compileGuidedDocument(next.document);
      const {scenario}=compiled;
      session.result=next;
      const added=next.document.cues.filter(c=>replace?c.id===mode.cueId:fresh||!doc.cues.some(old=>old.id===c.id));
      for(const stage of stagesFor(next.document)){
        const times=added.filter(c=>c.phase===stage.id&&c.enabled)
          .map(c=>cueFocusTime(c,scenario)).filter(t=>t!==null);
        if(times.length)jumps.append(button(stage.label,()=>{
          session.focusPhase=stage.id;
          preview.jump(Math.min(...times));
        }));
      }
      const target=added.find(c=>c.effect===focus)??added.find(c=>c.id===next.cueId);
      let time;
      if(focus||!added.some(c=>c.enabled&&c.phase===session.focusPhase)){
        time=cueFocusTime(target,scenario)??0;
        session.focusPhase=target.phase;
      }
      preview.load(next.document,compiled,time);
      apply.disabled=false;
      if(replace&&!target.enabled)status.textContent='꺼진 효과입니다. 교체한 뒤 켜면 보입니다.';
      else if(target.attachment==='follow'&&cueFocusTime(target,scenario)===null)status.textContent='시작할 때 대상이 이미 사라집니다. 적용 후 지연을 줄여 주세요.';
    }catch(error){
      apply.disabled=true;status.textContent=error.message;preview.reset();
    }
  }

  function drawRows(){
    const {rows,mode,doc}=session;
    const current=mode.type==='replace'?doc.cues.find(c=>c.id===mode.cueId):null;
    const seed=mode.type==='new'?createEasyDocument().seed:current?.group?.seed??doc.seed;
    const list=$('material-list');list.replaceChildren();
    rows.forEach((row,i)=>{
      const spec=catalog.materials[i];
      const entry=node('div','material-row');
      entry.dataset.material=spec.material;
      const check=node('input');
      check.type=mode.type==='replace'?'radio':'checkbox';
      check.name='material-selection';check.checked=row.enabled;
      check.setAttribute('aria-label',spec.label+' 선택');
      const label=node('label','material-pick');
      const thumb=node('span','material-sample');
      const drawThumb=()=>{
        const duration=current?.duration??createEasyCue(row.id,'sample',row.stage,doc).duration;
        const options=current?.effect===row.id?current.options:createDefaultCue(row.id).options;
        thumb.replaceChildren(materialThumb(spec,{...restyle(spec,options,row.style),color:row.color},duration,seed));
      };
      drawThumb();label.append(check,thumb,node('strong','',spec.label));
      const select=node('select','material-shape');
      select.setAttribute('aria-label',spec.label+' 모양');
      for(const value of spec.options[0].values)select.add(new Option(value,value));
      select.value=row.style;
      const color=node('input','material-color');
      color.type='color';color.value=row.color;
      color.setAttribute('aria-label',spec.label+' 색상');
      entry.append(label,select,color);
      function activate(on){
        if(mode.type==='replace'){
          for(const r of rows)r.enabled=false;
          for(const input of list.querySelectorAll('.material-pick input'))input.checked=false;
        }
        row.enabled=check.checked=on;
        refresh(on?row.id:null);
      }
      check.onchange=()=>activate(check.checked);
      select.onchange=()=>{row.style=select.value;drawThumb();activate(true);};
      color.oninput=()=>{row.color=color.value;drawThumb();activate(true);};
      if(mode.type!=='replace'){
        const stage=node('select','material-stage');
        stage.setAttribute('aria-label',spec.label+' 구간');
        for(const s of stagesFor(session.doc))stage.add(new Option(s.label,s.id));
        stage.value=row.stage;
        stage.onchange=()=>{row.stage=stage.value;drawThumb();activate(true);};
        entry.append(stage);
      }
      list.append(entry);
    });
  }

  function previewPane(show){
    dialog.classList.toggle('show-preview',show);
    dialog.querySelector('.material-layout').scrollTop=0;
    switchView.textContent=show?'재료 선택':'미리보기';
    switchView.setAttribute('aria-expanded',String(show));
  }
  switchView.onclick=()=>previewPane(!dialog.classList.contains('show-preview'));
  $('material-toggle').onclick=()=>{
    const on=!session.rows.some(r=>r.enabled);
    for(const r of session.rows)r.enabled=on;
    drawRows();refresh(on?'part-body':null);
  };
  $('material-mode').onchange=()=>{
    session.mode.type=$('material-mode').value;
    drawRows();
    refresh('part-body');
  };
  $('material-close').onclick=close;$('material-cancel').onclick=close;
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  apply.onclick=()=>{
    if(!session?.result)return;
    const {doc,mode,result}=session;
    if(mode.type==='new'){
      if(!name.value.trim()){status.textContent='작업 이름을 입력하세요.';name.focus();return;}
      result.document.name=name.value.trim();
    }
    try{
      if(accept(doc,mode,result))close();
    }catch(error){status.textContent=error.message;}
  };

  function open(doc,input={}){
    const mode={id:'mix-'+crypto.randomUUID(),name:materialSets[0].name,type:'new',...input};
    const rows=materialRows(doc,{...mode,keepStyle:true});
    session={doc,mode,rows};
    name.value=mode.name;
    const replace=mode.type==='replace';
    dialog.classList.toggle('replace-one',replace);
    $('material-title').textContent=replace?'재료로 교체':'재료 조합';
    $('material-description').textContent=replace?'바꿀 재료의 모양과 색을 골라 보세요.':'재료를 골라 겹쳐 보세요. 적용하면 타임라인에서 따로 움직일 수 있어요.';
    $('material-mode').value=mode.type;
    const sets=$('material-sets');
    sets.replaceChildren();
    materialSets.forEach((set,index)=>{
      const b=button(set.name,()=>{
        const preset=materialRows(doc,mode,index);
        for(const [i,row] of rows.entries()){
          if(row.id!=='part-ring')row.style=preset[i].style;
          row.color=preset[i].color;
        }
        if(name.value===mode.name)name.value=set.name;
        mode.name=set.name;
        drawRows();refresh(rows.find(r=>r.enabled)?.id);
      });
      const swatch=node('span','material-swatch');
      swatch.style.background='linear-gradient(120deg,'+set.colors[2]+','+set.colors[3]+')';
      b.append(swatch);b.title='선택과 구간을 유지하고 모양과 색을 바꿉니다. 지면 고리는 색만 바뀝니다.';
      sets.append(b);
    });
    drawRows();
    preview.start();
    refresh(rows.find(r=>r.enabled)?.id);
    dialog.showModal();
    previewPane(false);
  }

  return {open,render:preview.render,close,get active(){return !!session;}};
}
