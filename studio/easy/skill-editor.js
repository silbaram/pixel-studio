import {stagesFor,sceneType} from '../../src/core/stage-scenes.js';
import {stageOf} from './easy-model.js';

const $=id=>document.getElementById(id);
const names={launch:'발사',travel:'이동',impact:'명중',residual:'종료'};
const endings={hit:'명중',expired:'만료',cancelled:'취소',broken:'파괴',completed:'완료'};
export function stageLabel(doc,stage){
  return doc.scene?stage.label:names[stage.id]??stage.label;
}
export function stageHint(doc,stage,cue){
  if(!doc.scene){
    if(stage.id==='travel'&&cue?.trigger==='move')return '이동 경로에 잔상을 남김';
    if(stage.id==='residual')return cue?endings[cue.reason]+' 시점에 한 번':'명중 · 만료 · 취소 등 종료 조건별 발동';
  }
  return stage.hint;
}
export function displayStage(cue,doc){
  if(!doc.scene&&cue.phase==='travel'&&cue.trigger==='move')return 'travel';
  if(!doc.scene&&cue.trigger==='end')return 'residual';
  return stageOf(cue,doc);
}

export function destination(doc,stage){
  const layers=doc.scene?.type==='layers';
  const box=$('picker-destination'),select=$('picker-timing');
  box.hidden=false;
  const name=document.createElement('span');name.className='user-label';name.textContent=doc.name||'이름 없는 작업';
  $('picker-target').replaceChildren(name,' · '+sceneType(doc).label);
  $('picker-skill').parentElement.hidden=layers;
  select.parentElement.hidden=layers;
  select.replaceChildren();
  for(const route of stagesFor(doc)){
    const label=stageLabel(doc,route);
    select.add(new Option(label+' · '+route.hint,route.id));
  }
  select.value=stage;
}

export function setupSkillEditor(openShelf){
  const output=$('skill-output'),advanced=$('skill-advanced');
  document.body.classList.add('is-skill');
  output.hidden=advanced.hidden=false;
  $('skill-saved').onclick=()=>openShelf('impact');
  const practice=$('practice-stage');
  output.append(practice);
  practice.textContent='전투 테스트 →';
  practice.classList.add('primary');
  $('practice-tip').hidden=true;
  $('save-document').textContent='작업 파일 저장';
  $('open-document').title='스킬 작업 JSON 또는 ZIP 열기';
  $('skill-timing').onclick=()=>{
    const control=document.querySelector('#inspector [aria-label="시작을 늦추기 (초)"], #inspector [aria-label="Start delay (s)"]');
    if(!control)return;
    const panel=control.closest('details');
    if(panel)panel.open=true;
    control.focus();
    control.scrollIntoView({block:'center'});
  };
  const left=document.querySelector('.composition');
  left.querySelector('h2').textContent='발동 시점';
  left.querySelector('.footnote').hidden=true;
  const tools=document.createElement('div');
  tools.className='skill-tools';
  advanced.before(tools);
  tools.append($('create-vfx'),$('open-materials'),$('open-library'));
  $('open-materials').textContent='재료 조합';
  $('open-library').textContent='여러 개 선택 · 내 묶음';
  document.querySelector('.stage-heading h2').textContent='스킬 미리보기';
  document.querySelector('.inspector h2').textContent='효과 속성';
  const handoff=document.querySelector('.handoff');
  handoff.querySelector('h2').textContent='게임용 내보내기';
  handoff.querySelector('h2').after($('export-package'),$('export-package').nextElementSibling);
  $('export-package').classList.add('primary');
  $('export-composite').classList.remove('primary');
  $('export-package').nextElementSibling.textContent='게임에서 발동 시점을 정하는 레시피와 편집 원본입니다. PNG 시트는 포함하지 않습니다.';
  return {
    sync(doc,selected){
      const flight=!doc.scene;
      $('editing-tip').textContent=flight?'미리보기에서는 1.2초에 명중합니다. 게임에서는 실제 명중 순간에 효과가 시작됩니다.':
        sceneType(doc).hint;
      $('composition-tip').textContent='시점을 골라 보관한 VFX나 기본 효과를 추가하세요.';
      $('timeline-name').textContent=flight?'예시 타임라인':'스킬 타임라인';
      $('composite-info').textContent=flight?'발사부터 1.2초 후 명중까지의 예시 경로와 여운을 투명 PNG 시트로 고정합니다.':'미리보기의 위치와 재생 시간을 투명 PNG 시트로 고정합니다.';
      if(doc.variantCount)$('composite-info').textContent='고정 시트에는 1번 원본만 담습니다. 모든 변형은 웹 · Godot 테스트 ZIP을 사용하세요.';
      $('skill-timing').disabled=!selected;
      practice.disabled=!doc.cues.length;
    }
  };
}
