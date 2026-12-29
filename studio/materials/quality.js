import {pickWhole,readRevisions,saveRevision} from './revisions.js';
import {composite} from '../../upstream/src/core/fx.js';
import {createBundlePlayer,peakOf} from '../../src/effects/material-parts/bundle.js';
import {heldQuality,qualityVersion,qualityDescription,setQuality} from '../../src/effects/material-parts/quality.js';
import {setEdition} from '../../src/effects/material-parts/editions.js';
import {setMargin} from '../../src/effects/material-parts/margin.js';
import {contours} from '../../src/effects/material-parts/contour-quality.js';

export {qualityDescription};
export const adjustmentFrame=part=>contours.get(part.id)?.frame??part.poster;
export const qualityLabel=q=>q?'보정 '+q.strength+'%':'보정 강도';
// A version that takes the place of the correction leaves the button of its strength nothing to do.
// It is switched off and says why. The saved strength stays in the layer. Returns the note, or
// nothing where the button works.
export function holdQuality(button,id,{edition,quality}){
  const held=heldQuality({id,edition});
  button.disabled=held;
  button.removeAttribute('aria-describedby');
  button.removeAttribute('title');
  if(!held)return null;
  const note=document.createElement('small');
  note.className='quality-held';
  note.id='held-'+(button.id||id.replace(/\W/g,'-'));
  note.textContent='이 그림 버전은 윤곽까지 새로 그려서 보정 강도를 쓰지 않습니다.'+(quality?' 저장된 '+quality.strength+'%는 지우지 않고 그대로 둡니다.':'');
  button.setAttribute('aria-describedby',note.id);
  button.title=note.textContent;
  return note;
}

export function adjustMaterial(bundle,part,apply){
  const layer=bundle.layers.find(l=>l.id===part.id);
  const reference=bundle.layers.length===1;
  const base=structuredClone(bundle);
  base.layers.find(l=>l.id===part.id).hidden=false;
  // A single selection has no neighbours yet. Use the complete native
  // effect, matching the source clock even for a trimmed solitary part.
  const whole=reference?{...pickWhole(part.source),options:base.options}:base;
  if(reference){
    // The layer keeps the version it has. Only its neighbours start with theirs.
    const row=whole.layers.find(l=>l.id===part.id);
    setEdition(row,layer.edition);
    setMargin(row,layer.margin);
  }
  const offset=reference&&base.timing==='active'?part.first:0;
  const solo=reference?{...base,layers:[{...base.layers[0],delay:0}]}:base;
  // Many small gaps occur during motion, away from the brightest poster.
  // Only the adjustment preview starts here. Keep the library and timeline unchanged.
  const sample=adjustmentFrame(part);
  const initial=peakOf(solo,solo.layers.find(l=>l.id===part.id))+sample-part.poster;
  openQuality({part,quality:layer.quality,apply,groupLabel:reference?'전체 효과':'현재 묶음',
    frames:createBundlePlayer(solo).frames,initial,
    build(group,quality){
      const copy=structuredClone(group?whole:solo);
      for(const row of copy.layers){
        if(row.id===part.id)setQuality(row,quality);
        else if(!group)row.hidden=true;
      }
      const player=createBundlePlayer(copy);
      const {w,h,left,top}=player.view;
      const rgba=new Uint8ClampedArray(player.frame.w*player.frame.h*4);
      return (index,bright)=>{
        const f=player.render(index+(group?offset:0));
        composite(f,rgba,bright?0xe3dcd8:0x221710);
        return {image:new ImageData(rgba,f.w,f.h),w,h,left,top};
      };
    }
  });
}

function revisionControls(id,ui,stop){
  let history;
  const slider=ui('strength'),list=ui('versions'),save=ui('save-version');
  const status=ui('version-status');
  try{history=readRevisions(localStorage,id);}
  catch{
    ui('history').hidden=true;
    status.textContent='버전을 읽을 수 없습니다. 현재 선택의 강도만 조절할 수 있습니다.';
    return;
  }
  function sync(){
    const strength=Number(slider.value);
    save.disabled=strength===history.entries.at(-1).strength;
    if(history.entries[list.value]?.strength!==strength)list.value='';
  }
  function refresh(){
    const rows=history.entries;
    ui('summary').textContent='재료 버전 · 최신 v'+rows.length+' ('+rows.at(-1).strength+'%)';
    list.replaceChildren(new Option('조절 중',''));
    list.options[0].disabled=true;
    for(let i=rows.length-1;i>=0;i--){
      const {strength,note,savedAt}=rows[i];
      const date=savedAt?new Date(savedAt).toLocaleDateString('ko-KR'):'';
      list.add(new Option(['v'+(i+1),strength+'%',note,date].filter(Boolean).join(' · '),i));
    }
    const index=rows.findLastIndex(row=>row.strength===Number(slider.value));
    list.value=index<0?'':String(index);
    sync();
  }
  slider.addEventListener('input',()=>{sync();status.textContent='';});
  list.onchange=()=>{
    const row=history.entries[list.value];
    if(!row)return;
    stop();
    slider.value=row.strength;
    slider.dispatchEvent(new Event('input'));
    if(!save.disabled)status.textContent='이 설정을 복원하려면 새 버전으로 저장하세요.';
  };
  save.onclick=()=>{
    try{
      history=saveRevision(localStorage,history,Number(slider.value),ui('note').value);
      ui('note').value='';
      refresh();
      status.textContent='v'+history.entries.length+' 저장 완료. 현재 선택에도 반영하려면 적용을 누르세요.';
    }catch(error){status.textContent=error.message;}
  };
  refresh();
}

// Preview and navigation never write the layer or its history.
export function openQuality({part,quality,apply,groupLabel,frames,initial,build,dispose,light=false,focus=false}){
  const dialog=document.createElement('dialog');
  dialog.id='quality-dialog';
  dialog.setAttribute('aria-labelledby','quality-title');
  dialog.innerHTML=`
    <div class="quality-top"><h2 id="quality-title"></h2><button id="quality-close" aria-label="미리보기 닫기">닫기</button></div>
    <p id="quality-description"></p>
    <div class="quality-options">
      <select id="quality-view" aria-label="미리보기 범위"><option value="solo">재료 단독</option></select>
      <select id="quality-bg" aria-label="미리보기 배경"><option value="dark">어두운 배경</option><option value="light">밝은 배경</option></select>
      <select id="quality-zoom" aria-label="미리보기 배율"><option value="0">화면 맞춤</option><option value="0.5">50%</option><option value="1">실제 크기</option><option value="2">2배</option><option value="4">4배</option><option value="8">8배</option></select>
    </div>
    <div class="quality-preview"><canvas aria-label="재료 미리보기"></canvas></div>
    <div class="quality-line"><button id="quality-play">재생</button><input type="range" id="quality-time" min="0" step="1" aria-label="미리보기 프레임"><output id="quality-position"></output></div>
    <div class="quality-line"><label for="quality-strength">보정 강도</label><input type="range" id="quality-strength" min="1" max="100"><output id="quality-percent"></output></div>
    <details id="quality-history">
      <summary id="quality-summary"></summary>
      <p>저장한 강도는 이 브라우저에서 이 재료를 새로 추가할 때 사용합니다. 이전 버전을 선택하면 미리 볼 수 있습니다.</p>
      <select id="quality-versions" aria-label="재료 버전 선택"></select>
      <div class="quality-line">
        <input id="quality-note" type="text" aria-label="버전 메모" placeholder="변경 메모 (선택)" maxlength="60">
        <button id="quality-save-version">새 버전으로 저장</button>
      </div>
    </details>
    <p id="quality-version-status" role="status"></p>
    <p role="alert" id="quality-error" hidden></p>
    <div class="quality-end"><span id="quality-current"></span><button id="quality-apply">적용</button></div>`;
  document.body.append(dialog);
  const ui=id=>dialog.querySelector('#quality-'+id);
  const canvas=dialog.querySelector('canvas');
  ui('title').textContent=part.title+' · '+part.label;
  ui('description').textContent=qualityDescription(part.id);
  ui('view').add(new Option(groupLabel,'group'));
  if(focus){
    ui('zoom').add(new Option('선택 맞춤','focus'),0);
    ui('zoom').value='focus';
  }
  ui('time').max=frames-1;
  ui('time').value=initial;
  ui('strength').value=quality?.strength??100;
  ui('current').textContent=quality?'현재 강도 '+quality.strength+'%':'적용을 누르면 이 재료에 보정이 적용됩니다.';
  ui('bg').value=light?'light':'dark';
  const variant=()=>({version:qualityVersion,strength:Number(ui('strength').value)});
  let player,animation,busy=false,revision=0,closed=false,center=null;
  function stop(){
    cancelAnimationFrame(animation);animation=null;
    ui('play').textContent='재생';
  }
  function fit(){
    const box=canvas.parentElement;
    const zoom=Number(ui('zoom').value);
    const auto=Math.min(box.clientWidth/canvas.width,box.clientHeight/canvas.height);
    const scale=zoom||(auto>=1?Math.floor(auto):auto);
    canvas.style.width=canvas.width*scale+'px';
    canvas.style.height=canvas.height*scale+'px';
    box.scrollLeft=(center?.x??canvas.width/2)*scale-box.clientWidth/2;
    box.scrollTop=(center?.y??canvas.height/2)*scale-box.clientHeight/2;
  }
  function error(e){
    stop();ui('error').hidden=false;ui('error').textContent=e.message;
  }
  async function paint(){
    revision++;
    ui('percent').value=ui('strength').value+'%';
    if(busy||closed)return;
    const token=revision;
    busy=true;
    dialog.setAttribute('aria-busy','true');
    try{
      const group=ui('view').value==='group',bright=ui('bg').value==='light';
      const index=Number(ui('time').value);
      player??=build(group,variant());
      const view=await player(index,bright);
      if(token!==revision||closed)return;
      const {region}=view;
      center=region?{x:region.cx,y:region.cy}:null;
      const crop=region&&ui('zoom').value==='focus';
      if(crop){
        const {cx,cy,c,s,scaleX,scaleY}=region;
        const dx=part.size[0]*scaleX,dy=part.size[1]*scaleY;
        const w=Math.min(view.w,Math.ceil(Math.abs(c)*dx+Math.abs(s)*dy)+8);
        const h=Math.min(view.h,Math.ceil(Math.abs(s)*dx+Math.abs(c)*dy)+8);
        const left=Math.max(0,Math.min(view.w-w,Math.round(cx-w/2)));
        const top=Math.max(0,Math.min(view.h-h,Math.round(cy-h/2)));
        Object.assign(view,{left,top,w,h});
      }
      const {image,w,h,left=0,top=0}=view;
      const resize=canvas.width!==w||canvas.height!==h||!canvas.style.width;
      if(resize){canvas.width=w;canvas.height=h;}
      canvas.parentElement.style.background=bright?'#d8dce3':'#101722';
      canvas.getContext('2d').putImageData(image,-left,-top);
      if(resize)fit();
      ui('position').value=index+' F · '+(index/30).toFixed(2)+'초';
      ui('error').hidden=true;
    }catch(e){if(!closed&&token===revision)error(e);}
    finally{
      busy=false;
      if(!closed&&token!==revision)paint();
      else dialog.setAttribute('aria-busy','false');
    }
  }
  ui('play').onclick=()=>{
    if(animation){stop();return;}
    ui('play').textContent='정지';
    const at=performance.now(),start=Number(ui('time').value);
    function tick(now){
      const pos=(start+Math.floor(Math.max(0,now-at)*.03))%frames;
      if(!busy&&pos!==Number(ui('time').value)){ui('time').value=pos;paint();}
      if(!closed)animation=requestAnimationFrame(tick);
    }
    animation=requestAnimationFrame(tick);
  };
  ui('time').oninput=()=>{stop();paint();};
  ui('strength').oninput=ui('view').onchange=()=>{player=null;paint();};
  revisionControls(part.id,ui,stop);
  ui('bg').onchange=paint;
  ui('zoom').onchange=()=>{fit();paint();};
  ui('apply').onclick=()=>{
    const q=variant();
    try{
      if((q.strength!==quality?.strength||q.version!==quality?.version)&&apply(q)===false)return;
      dialog.close();
    }catch(e){error(e);}
  };
  ui('close').onclick=()=>dialog.close();
  dialog.onkeydown=event=>event.stopPropagation();
  dialog.onclose=()=>{
    closed=true;stop();dispose?.();window.removeEventListener('resize',fit);dialog.remove();
  };
  window.addEventListener('resize',fit);
  dialog.showModal();
  paint();
}
