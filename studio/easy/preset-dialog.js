import {confirmUI} from '../i18n/labels.js';
import {createCatalogCueProject,createDefaultCue} from '../../src/core/guided-authoring.js';
import {renderProject} from '../../src/core/runtime.js';
import {ringPreset} from '../../src/effects/ground-ring-presets.js';
import {snapshotMaterial} from '../../src/effects/material-presets.js';
import {visibleOptions} from '../../src/effects/material-options.js';
import {editionLabel} from '../materials/editions.js';
import {listPresets,presetCue,presetSpec,readPresetVersion,savePreset,savePresetVersion,
  restorePresetVersion,renamePreset,deletePreset} from '../materials/preset-library.js';
import {materialPreviewTime} from './easy-model.js';
import {displayFrame} from './dialog-preview.js';
import {josa} from '../josa.js';

const field=id=>document.querySelector('#preset-'+id);

export function createPresetDialog({accept,notify,onChange}){
  const dialog=field('dialog'),items=field('item'),versions=field('version');
  const name=field('name'),note=field('note'),mode=field('mode');
  const submit=field('submit'),status=field('status'),seek=field('seek');
  const rename=field('rename'),renameForm=field('rename-form'),newName=field('new-name');
  let session=null,lastName='',project=null,playing=false,position=0,last=0;
  const selected=()=>session.items[items.selectedIndex];
  const version=()=>Number(versions.value);
  const saving=()=>session.mode.type==='save';

  function play(on){
    playing=on;
    last=0;
    field('play').textContent=on?'일시 정지':'재생';
  }
  function draw(){
    const seconds=position*project.duration;
    displayFrame(field('preview'),renderProject(project,seconds));
    seek.value=position;
    field('clock').textContent=seconds.toFixed(2)+' / '+project.duration.toFixed(2)+'초';
  }
  function render(now){
    if(!project||!playing||!session)return;
    if(!last)last=now;
    if(now-last<1000/project.fps)return;
    position=(position+(now-last)/1000/project.duration)%1;
    last=now;draw();
  }
  function preview(cue){
    play(false);
    project=createCatalogCueProject(cue,42);
    position=materialPreviewTime(cue)/cue.duration;
    const o=cue.options,spec=presetSpec(cue.effect);
    const details=visibleOptions(spec,cue).filter(s=>!['style','color','opacity'].includes(s.key))
      .map(s=>s.label.replace(/ \((.+)\)$/,'')+' '+(s.labels?.[o[s.key]]??o[s.key]??s.default)+(s.label.match(/\((.+)\)$/)?.[1]??''));
    field('settings').textContent=[ringPreset(o.profile)?.name??spec.label,...(o.style?[o.style]:[]),...(o.edition&&!ringPreset(o.profile)?[editionLabel(spec.id,o.edition,o.style)]:[]),...(o.color?[o.color]:[]),...details,
      ...(o.opacity!==1?['불투명도 '+o.opacity]:[])].join(' · ');
    draw();
  }
  field('play').onclick=()=>play(!playing);
  seek.oninput=()=>{play(false);position=Math.min(.999,seek.valueAsNumber);draw();};

  function showVersion(){
    const item=selected(),n=version(),entry=item.entries[n-1];
    const when=new Date(entry.savedAt).toLocaleString('ko-KR');
    field('info').textContent=when+(entry.note?' · '+entry.note:'');
    field('restore').hidden=n===item.entries.length;
    field('restore').textContent='v'+n+josa(n,'을')+' v'+(item.entries.length+1)+josa(item.entries.length+1,'으로')+' 복원';
    preview(presetCue(item,n));
  }
  function editingName(edit){
    renameForm.hidden=!edit;
    rename.setAttribute('aria-expanded',String(edit));
    items.disabled=versions.disabled=field('delete').disabled=field('restore').disabled=submit.disabled=edit;
    if(edit){
      newName.value=selected().name;
      newName.focus();
      newName.select();
    }
  }
  function refresh(){
    const item=selected(),save=saving(),fresh=save&&mode.value==='new';
    const empty=!item&&!save;
    editingName(false);
    rename.hidden=save||empty;
    field('empty').hidden=!empty;
    field('body').hidden=empty;
    field('delete').hidden=save||empty;
    field('save-mode').hidden=!save||!item;
    field('name-field').hidden=!fresh;
    field('item-field').hidden=fresh;
    field('note-field').hidden=!save;
    field('history').hidden=save;
    if(empty){
      const spec=presetSpec(session.cue?.effect);
      field('empty-title').textContent=spec?'보관한 '+spec.label+' 재료가 없습니다.':'아직 보관한 재료가 없습니다.';
      play(false);project=null;
      submit.hidden=session.mode.type!=='add';
      submit.textContent='기본 지면 고리 추가';
      return;
    }
    submit.hidden=false;
    if(save){
      preview(session.cue);
      submit.textContent=fresh?'내 재료에 저장':'v'+(item.entries.length+1)+josa(item.entries.length+1,'으로')+' 저장';
      field('hint').textContent=fresh?'모양과 보이는 시간을 저장합니다. 시작 지연과 위치는 작업에 남습니다.':
        '선택한 재료에 현재 설정을 추가합니다. 이전 버전은 그대로 남습니다.';
      return;
    }
    versions.replaceChildren();
    for(let n=item.entries.length;n>0;n--){
      const row=item.entries[n-1];
      versions.add(new Option('v'+n+(n===item.entries.length?' · 최신':'')+(row.note?' · '+row.note:''),String(n)));
    }
    showVersion();
    const {type}=session.mode;
    submit.textContent=type==='apply'?'선택한 재료에 적용':type==='replace'?'선택한 효과 교체':
      session.doc.scene?.type==='layers'?'레이어로 추가':'스킬에 추가';
    field('hint').textContent=type==='replace'?'기존 재생 시간과 위치를 유지하고 선택한 버전의 설정을 복사합니다.':
      '선택한 버전의 설정과 재생 길이를 복사합니다. 보관한 원본은 바뀌지 않습니다.';
  }

  function load(preferred){
    const data=listPresets(localStorage);
    session.items=session.cue?data.items.filter(item=>item.effect===session.cue.effect):data.items;
    field('warning').hidden=!data.unreadable;
    field('warning').textContent='읽을 수 없는 재료 '+data.unreadable+'개는 목록에서 제외했습니다.';
    items.replaceChildren();
    for(const item of session.items)items.add(new Option(presetSpec(item.effect).label+' · '+item.name+' · v'+item.entries.length,item.name));
    if(session.items.some(item=>item.name===preferred))items.value=preferred;
    refresh();
  }
  function close(){
    play(false);project=null;session=null;dialog.close();
  }
  function open(doc,action,cue,preferred){
    session={doc,mode:action,cue:cue?snapshotMaterial(cue,doc.seed):null};
    name.value=note.value=status.textContent='';
    mode.value='new';
    field('title').textContent=saving()?'내 프리셋 저장':cue?'내 프리셋 관리':'내 재료';
    field('description').textContent=saving()?'현재 설정을 다른 VFX와 스킬에서 다시 사용할 수 있습니다.':
      (cue?'선택한 재료와 같은 종류만 표시합니다. ':'')+'복원하면 보관함에 새 버전이 생깁니다.';
    try{
      load(preferred??lastName);
      if(preferred&&selected()?.name!==preferred)throw Error('선택한 재료가 변경되었습니다. 목록을 다시 확인하세요.');
      dialog.showModal();
      (saving()?name:items).focus();
    }catch(error){
      close();notify('내 재료를 열지 못했습니다. '+error.message);
    }
  }
  function run(action){
    status.textContent='';
    try{action();}
    catch(error){status.textContent=error.message;}
  }
  mode.onchange=items.onchange=()=>run(refresh);
  versions.onchange=()=>run(showVersion);
  field('close').onclick=close;
  dialog.oncancel=e=>{
    e.preventDefault();
    if(!renameForm.hidden)field('rename-cancel').click();
    else close();
  };
  rename.onclick=field('rename-cancel').onclick=()=>run(()=>{
    editingName(renameForm.hidden);
    if(renameForm.hidden)rename.focus();
  });
  renameForm.onsubmit=event=>{
    event.preventDefault();
    run(()=>{
      const n=version(),updated=renamePreset(localStorage,selected(),newName.value);
      lastName=updated.name;
      onChange(updated);
      load(updated.name);
      versions.value=String(n);
      showVersion();
      rename.focus();
      status.textContent='「'+updated.name+'」 이름으로 모든 버전을 보관했습니다.';
    });
  };
  field('restore').onclick=()=>run(()=>{
    const n=version();
    const updated=restorePresetVersion(localStorage,selected(),n);
    onChange(updated);
    load(updated.name);
    status.textContent='v'+n+josa(n,'을')+' v'+updated.entries.length+josa(updated.entries.length,'으로')+' 복원했습니다. 편집 중인 작업은 그대로입니다.';
  });
  field('delete').onclick=()=>run(()=>{
    const item=selected();
    if(!confirmUI('「'+item.name+'」의 모든 버전 '+item.entries.length+'개를 삭제할까요? 이미 사용한 VFX와 스킬은 그대로 남습니다.'))return;
    deletePreset(localStorage,item);
    onChange(null);
    load();
    status.textContent='「'+item.name+'」'+josa(item.name,'을')+' 삭제했습니다.';
  });
  submit.onclick=()=>run(()=>{
    if(saving()){
      const saved=mode.value==='new'?savePreset(localStorage,name.value,session.cue,note.value):
        savePresetVersion(localStorage,selected(),session.cue,note.value);
      lastName=saved.name;
      onChange(saved);
      close();
      notify('내 재료 「'+saved.name+'」 v'+saved.entries.length+' 저장 완료');
      return;
    }
    const item=selected();
    const cue=item?readPresetVersion(localStorage,item,version()):createDefaultCue('part-ring');
    const label=item?'「'+item.name+'」 v'+version():'기본 지면 고리';
    accept(session.doc,session.mode,cue,label);
    lastName=item?.name??'';
    // Applying from the version dialog can select a different preset than
    // the last thumbnail. Default the next version save to that preset.
    if(item)onChange(item);
    close();
  });
  return {open,close,render,get active(){return !!session;}};
}
