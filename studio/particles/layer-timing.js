import {particleOptionSpecs, particleTiming} from '../../src/effects/particle-lab.js';

export function bindLayerTiming(root, scaleEnd, selection, inputs, onSelectTime, onEdit) {
  let span = 1;
  const seconds = value => Number(value.toFixed(3))+'초';
  const percent = value => 100*value/span+'%';
  for (const [key,input] of Object.entries(inputs)) {
    const {min,max} = particleOptionSpecs.find(spec => spec.key===key);
    input.min=min;
    input.max=max;
    input.required=true;
    input.onchange=()=>{
      if (!input.value.trim() || !input.checkValidity()) {
        input.reportValidity();
        input.value=input.dataset.saved;
        return;
      }
      onEdit(key,Number(input.value));
    };
  }
  function draw(emitters, selected, duration, label) {
    root.replaceChildren();
    span=Math.max(duration,...emitters.map(e=>particleTiming(e.options).end));
    scaleEnd.textContent=seconds(span);
    for (const emitter of emitters) {
      const {start,releaseEnd,end}=particleTiming(emitter.options);
      const row=document.createElement('button'), track=document.createElement('span');
      const name=document.createElement('span');
      name.textContent=label(emitter);
      if(emitter.name){name.className='user-label';row.dataset.userPrefix=emitter.name;}
      track.className='timing-track';
      track.style.setProperty('--start',percent(start));
      track.style.setProperty('--release',percent(releaseEnd-start));
      track.style.setProperty('--tail',percent(end-releaseEnd));
      track.style.setProperty('--release-end',percent(releaseEnd));
      row.type='button';
      row.className='timing-row';
      row.dataset.enabled=String(emitter.enabled);
      row.dataset.emitterId=emitter.id;
      row.setAttribute('aria-pressed',String(emitter.id===selected.id));
      row.title=label(emitter)+' · '+seconds(start)+' 시작 · '+seconds(releaseEnd)+' 방출 종료 · 최대 '+seconds(end)+(emitter.enabled?'':' · 꺼짐');
      row.setAttribute('aria-label',row.title);
      row.append(name,track);
      row.onclick=event=>{
        const rect=track.getBoundingClientRect();
        const at=event.detail && event.target===track && rect.width
          ? (event.clientX-rect.left)/rect.width*span : undefined;
        onSelectTime(emitter.id,at);
        if (!event.detail) root.querySelector('[data-emitter-id="'+emitter.id+'"]').focus();
      };
      root.append(row);
    }
    selection.dataset.userPrefix=selected.name??'';
    selection.textContent=label(selected)+' · '+seconds(duration)+' 출력';
    for (const [key,input] of Object.entries(inputs)) {
      input.value=String(selected.options[key]);
      input.dataset.saved=input.value;
      input.disabled=key==='duration' && selected.options.mode!=='stream';
    }
  }
  return {draw, setTime:time=>root.style.setProperty('--playhead',percent(time))};
}
