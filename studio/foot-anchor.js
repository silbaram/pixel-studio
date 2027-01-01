import {canAnchorToFeet} from '../src/core/layer-playback.js';

// All three editors commit through their own validation and history path.
export function addFootAnchor(panel,doc,cue,update){
  if(!canAnchorToFeet(cue,doc))return;
  const label=document.createElement('label'),toggle=document.createElement('input');
  label.className='foot-anchor';
  toggle.type='checkbox';
  toggle.checked=!!cue.anchorToFeet;
  toggle.onchange=()=>update(c=>{
    if(toggle.checked)c.anchorToFeet=true;
    else delete c.anchorToFeet;
  });
  const hint=document.createElement('small');
  hint.className='subtle';
  hint.textContent='명중 시 발밑에 수평으로 놓습니다. 바닥 높이가 없으면 기존 위치와 방향을 씁니다.';
  hint.id='foot-anchor-'+cue.id;
  toggle.setAttribute('aria-describedby',hint.id);
  label.append(toggle,'발밑 고정');
  panel.append(label,hint);
}
