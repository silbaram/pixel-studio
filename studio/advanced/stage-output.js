import {studioURL} from '../i18n/labels.js';
import {studioSource} from '../../src/core/studio-source.js';
import {bakeFrames,FRAME_SCHEMA} from '../../src/core/frame-source.js';
import {createRenderClient} from '../../src/core/worker-client.js';
import {saveVfx} from '../easy/vfx-library.js';
import {prepareStageTransfer} from '../easy/stage-transfer.js';
import {stagesFor,validateScene} from '../../src/core/stage-scenes.js';

const key='pixel-vfx-studio.easy.v1';
const $=id=>document.querySelector('#'+id);
export function bindStageOutput({snapshot,changed,confirm,storeOriginal}){
  const save=$('save-to-library'),send=$('advanced-place'),stage=$('advanced-stage');
  const status=$('library-status'),cancel=$('bake-cancel');
  let job=null;
  function labels(){
    const previous=stage.value;
    let current;
    try{
      current=JSON.parse(localStorage.getItem(key));
      if(current?.scene)validateScene(current.scene);
    }catch{current=null;}
    stage.replaceChildren();
    for(const s of stagesFor(current))stage.add(new Option(s.label,s.id));
    stage.value=previous||'impact';
  }
  labels();
  window.addEventListener('focus',labels);
  function stop(){
    if(!job)return;
    job.stopped=true;
    job.worker?.dispose();
  }
  window.addEventListener('pagehide',stop);
  cancel.onclick=stop;

  async function output(place){
    if(job)return;
    job={};
    const route=stage.value;
    save.disabled=send.disabled=stage.disabled=true;
    try{
      const original=snapshot();
      let doc;
      try{doc=studioSource(original.project);}
      catch{
        job.worker=createRenderClient({timeoutMs:5000});
        cancel.hidden=false;
        doc=await bakeFrames(original.project,job.worker.render,(frame,count,fps)=>{
          if(job.stopped||changed(original))throw Error('변환 중 작업이 바뀌었습니다. 다시 시도하세요.');
          status.textContent='색상과 발광 저장 중 · '+frame+' / '+count+' · '+fps+' fps';
        });
        cancel.hidden=true;
        if(doc.fps!==original.project.fps && !await confirm('프레임 수를 줄여 저장할까요?',
          '작업 크기에 맞춰 '+original.project.fps+' fps에서 '+doc.fps+' fps로 조정합니다. 재생 시간과 원본 코드는 유지됩니다.','계속')){
          status.textContent='변환을 취소했습니다.';return;
        }
      }
      if(!doc.name.trim())throw Error('작업 이름을 입력하세요.');
      if(place){
        // Preflight the exact stage capacity before navigating away from the code.
        const {parseGuidedDocument,compileGuidedDocument,serializeGuidedDocument}=await import('../../src/core/guided-authoring.js');
        const {placeSource,createEasyDocument}=await import('../easy/easy-model.js');
        const previous=localStorage.getItem(key);
        const stageDoc=previous?parseGuidedDocument(previous):createEasyDocument();
        const added=placeSource(stageDoc,doc,route,'cue-'+crypto.randomUUID()).document;
        serializeGuidedDocument(added);compileGuidedDocument(added);
      }
      if(job.stopped||changed(original))throw Error('작업이 변경되었습니다. 다시 시도하세요.');
      if(place){
        await storeOriginal(original.project);
        if(job.stopped||changed(original))throw Error('작업이 변경되었습니다. 다시 시도하세요.');
        window.location.href=studioURL(prepareStageTransfer(sessionStorage,doc,route));
      }else{
        const saved=saveVfx(localStorage,doc,doc.name);
        const info=doc.schema===FRAME_SCHEMA?' · '+doc.frames.length+'프레임 · '+doc.fps+' fps':'';
        status.textContent='「'+saved.name+'」 보관 완료'+info+' · 조립에서 ＋ 효과 추가 → 내 VFX를 선택하세요.';
      }
    }catch(error){
      status.textContent=job.stopped?'프레임 변환을 취소했습니다.':error.message;
    }finally{
      job.worker?.dispose();job=null;
      cancel.hidden=true;
      save.disabled=send.disabled=stage.disabled=false;
    }
  }
  save.addEventListener('click',()=>output(false));
  send.addEventListener('click',()=>output(true));
}
