import {confirmUI} from '../i18n/labels.js';
import {readParticleFile,parseParticleFile} from '../particles/particles-import.js';
import {readEditableSource,isZipFile} from '../export/editable-source.js';
import {stageFormat,stageSource} from '../../src/core/stage-sources.js';
import {parseGuidedDocument} from '../../src/core/guided-authoring.js';
import {STAGE_SOURCE_SCHEMA} from '../../src/core/document-schemas.js';
import {studioSource} from '../../src/core/studio-source.js';
import {SCHEMA} from '../../src/core/runtime.js';
import {isAssemblyVfx,listVfx,removeVfx,vfxKind} from './vfx-library.js';
import {josa} from '../josa.js';

const $=id=>document.querySelector('#'+id);

function singleSource(text){
 const stage=parseGuidedDocument(text);
 const source=stage.cues.length===1&&stageSource(stage,stage.cues[0].effect);
 if(!source||stage.sources?.length!==1||!['frames','studio'].includes(stageFormat(source.document).kind))
  throw Error('전체 조립은 상단 열기에서 복원하세요. 효과 하나를 추가하려면 선택 효과 게임용 ZIP을 고르세요.');
 return source.document;
}

async function readVfxFile(file){
 if(isZipFile(file)){
  // A particle game package also contains its compiled runtime project.
  try{return await readParticleFile(file);}
  catch(error){if(error.code!=='VFX_ZIP_NO_MATCH')throw error;}
  // Cue sheets carry the editable data alongside an executable runtime project.
  try{return singleSource(await readEditableSource(file,'.guided.json'));}
  catch(error){if(error.code!=='VFX_ZIP_NO_MATCH')throw error;}
 }
 const text=await readEditableSource(file,'.vfx.json'),project=JSON.parse(text);
 if(project.schema===STAGE_SOURCE_SCHEMA)return singleSource(text);
 return project.schema===SCHEMA?studioSource(project):parseParticleFile(text);
}

// These choices live outside the document until the user accepts a preview.
export function createVfxPicker({select,clear,redraw}){
 const root=$('library-picks'),file=$('vfx-file'),status=$('vfx-import-status');
 const forget=$('forget-vfx');
 const items=new Map();
 let revision=0;
 function load(){
  revision++;
  items.clear();
  status.textContent='';
  try{
   const {items:stored,unreadable}=listVfx(localStorage);
   for(const item of stored)items.set('stored:'+item.document.name,item);
   if(unreadable)status.textContent=unreadable+'개 보관본을 읽지 못했습니다.';
  }catch{status.textContent='이 브라우저에서 보관함을 열 수 없습니다.';}
 }
 $('picker-import').onclick=()=>file.click();
 file.onchange=async()=>{
  const input=file.files?.[0];
  file.value='';
  if(!input)return;
  clear();
  items.delete('imported:');
  redraw();
  const request=++revision;
  status.textContent='파일을 읽고 있습니다…';
  try{
   const document=await readVfxFile(input);
   if(request!==revision)return;
   items.set('imported:',{document});
   status.textContent='가져온 원본을 확인하고 적용하세요.';
   select('imported:');
  }catch(error){
   if(request===revision)status.textContent='파티클, 내장 효과 또는 프레임 원본의 JSON·ZIP을 확인하세요. '+error.message;
  }
 };
 function draw(matches,selectedId){
  const selected=items.get(selectedId);
  forget.hidden=!selected?.text;
  forget.onclick=()=>{
   if(!selected?.text||!confirmUI('「'+selected.document.name+'」'+josa(selected.document.name,'을')+' 보관함에서 삭제할까요? 이미 배치한 효과는 유지됩니다.'))return;
   try{removeVfx(localStorage,selected);clear();load();redraw();}
   catch(error){status.textContent=error.message;}
  };
  root.replaceChildren();
  const heading=document.createElement('h3');
  heading.textContent='내 VFX · 이 브라우저';
  root.append(heading);
  let count=0;
  for(const [id,{document:source,text}] of items){
   if(text&&!matches(describe(id)))continue;
   const button=document.createElement('button');
   const kind=vfxKind(source);
   const label=document.createElement('span');label.className='user-label';label.textContent=source.name||'이름 없는 효과';
   button.append(text?'':'가져온 파일 · ',label,' · '+kind);
   button.dataset.vfx=id;
   button.setAttribute('aria-pressed',String(id===selectedId));
   button.onclick=()=>select(id);
   root.append(button);
   count++;
  }
  if(!items.size){
   const help=document.createElement('span');
   help.textContent='새 VFX를 보관하면 이곳에서 다시 쓸 수 있어요.';
   root.append(help);
  }
  root.hidden=!!items.size&&!count;
  return count;
 }
 function describe(id){
  const item=items.get(id);
  if(!item)return null;
  if(isAssemblyVfx(item.document))return {id,label:item.document.name,category:'studio',sourceKind:'assembly',
   description:'한 줄로 합치면 보이는 효과와 미리보기 경로가 고정됩니다. 펼쳐 추가하면 각각 편집할 수 있어요.'};
  const {category,kind,description}=stageFormat(item.document);
  return {id,label:item.document.name||'이름 없는 효과',category,sourceKind:kind,particle:kind==='particle',
   description:description+' · 같은 원본이 이 작업에 있으면 공유합니다.'};
 }
 return {
  load,draw,describe,
  get:id=>items.get(id)?.document,
  visible:(id,matches)=>items.has(id)&&(!items.get(id).text||matches(describe(id))),
  cancel(){
   revision++;
   forget.hidden=true;
   if(['파일을 읽고 있습니다…','Reading file…'].includes(status.textContent))status.textContent='';
  }
 };
}
