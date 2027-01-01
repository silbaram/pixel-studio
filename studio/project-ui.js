import {confirmUI,uiText} from './i18n/labels.js';
import {downloadBlob} from './export/download.js';
import {projectLimit,projectEntries,parseProject,projectText,restoreProject,checkProjectSnapshot} from './project.js';
import {followFavorites} from './materials/storage.js';
import {josa} from './josa.js';

const $=id=>document.getElementById('project-'+id);
if($('name').value===$('name').defaultValue)$('name').value=uiText($('name').defaultValue);
const status=message=>{$('status').textContent=message;};
const save=(name,entries)=>{
  const text=projectText(name,entries);
  downloadBlob(new Blob([text],{type:'application/json'}),name.trim().replace(/[^\p{L}\p{N} ._-]/gu,'_')+'.studio.json');
  return text;
};
// As in the editor: an older page may be open beside this one, also right after a project was restored here.
const follow=event=>{try{followFavorites(localStorage,event);}catch{}};
follow();
window.addEventListener('storage',follow);
let pending=null,revision=0;
function clear(){
  revision++;pending=null;
  $('preview').hidden=true;
  $('file').value='';
}
$('save').onclick=()=>{
  try{
    const text=save($('name').value,projectEntries(localStorage));
    try{status('백업 다운로드 시작 · '+parseProject(text).summary);}
    catch{status('손상된 항목을 포함해 원본을 내려받았습니다. 손상된 항목을 수정해야 복원할 수 있습니다.');}
  }catch(error){status(error.message);}
};
$('open').onclick=()=>$('file').click();
$('cancel').onclick=()=>{clear();status('복원을 취소했습니다.');};
$('file').onchange=async()=>{
  const file=$('file').files[0];
  if(!file)return;
  clear();
  const request=revision;
  try{
    if(file.size>projectLimit)throw Error('32 MiB 이하의 프로젝트를 선택하세요.');
    const text=await file.text();
    if(request!==revision)return;
    const {name,summary}=parseProject(text);
    const before=projectEntries(localStorage);
    pending={name,text,before};
    status('');
    $('incoming').textContent='불러올 프로젝트 「'+name+'」 · '+summary;
    $('guidance').textContent=before.length
      ?'복원하면 현재 작업과 보관함, 재료 설정이 교체됩니다. 다른 편집 탭을 닫고 교체 전 백업을 먼저 저장하세요.'
      :'현재 저장된 작업이 없습니다. 다른 편집 탭을 닫고 진행하세요.';
    $('preview').hidden=false;
    $('backup').hidden=!before.length;
    $('restore').hidden=!!before.length;
    $('restore').textContent=before.length?'백업 저장을 확인했고 교체합니다':'이 프로젝트 복원';
  }catch(error){if(request===revision)status('열 수 없습니다. '+error.message);}
};
// The browser can cancel a download after click(). Keep both actions separate.
$('backup').onclick=()=>{
  if(!pending?.before.length)return;
  try{
    const before=checkProjectSnapshot(localStorage,pending.before);
    save('교체 전 백업-'+Date.now(),before);
    $('guidance').textContent='백업 파일이 다운로드 폴더에 저장됐는지 확인하세요. 저장되지 않았다면 다시 다운로드하거나 취소하세요. 아직 현재 작업은 그대로입니다.';
    $('restore').hidden=false;
  }catch(error){clear();status(error.message);}
};
$('restore').onclick=()=>{
  if(!pending||$('restore').hidden)return;
  const {name,text,before}=pending;
  if(!confirmUI('「'+name+'」'+josa(name,'으로')+' 현재 VFX와 스킬 작업, 보관함, 재료 설정을 교체할까요? 다른 편집 탭은 먼저 닫아 주세요.'))return;
  try{
    restoreProject(localStorage,text,before);
    $('name').value=name;
    window.dispatchEvent(new Event('project-restored'));
    status('「'+name+'」 복원 완료 · 이어서 작업하기 또는 보관함에서 확인하세요.');
  }catch(error){status(error.message);}
  finally{clear();}
};
