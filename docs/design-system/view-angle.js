import {bindViewAngle} from '../../studio/particles/view-angle.js';

// Shared by the spike and ground-impact comparisons. Updating the picture
// is continuous. Only commit to browser history once a drag is complete.
export function bindStudyAngle(root,preview,commit){
  root.innerHTML=`
      <div class="row">
        <label for="ringAngle"><span id="angleLabel">내려다보는 각도</span> <output id="ringValue" for="ringAngle"></output></label>
        <input id="ringAngle" type="range" min="0" max="90" step="1" aria-describedby="reading">
      </div>
      <div class="row" role="group" aria-label="오른쪽 시점 선택"></div>
  `;
  const slider=root.querySelector('input'),value=root.querySelector('output');
  const sync=bindViewAngle(slider,value,root.querySelector('[role="group"]'),(degrees,dragging)=>{
    sync(degrees);
    preview();
    if(!dragging)commit();
  });
  slider.onchange=commit;
  return {slider,sync:()=>sync(slider.valueAsNumber)};
}

export function studyAngle(value,fallback){
  return /^\d{1,2}$/.test(value)&&Number(value)<=90?Number(value):fallback;
}
