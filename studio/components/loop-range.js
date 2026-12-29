// The selection is editor state. All times are seconds on the project clock.
export function bindLoopRange(container, wholeLoop, seek) {
  const [toggle,from,to]=container.querySelectorAll('input');
  let duration=1, fps=30, start=0, end=1, previousId;
  // A time is told to the millisecond, as in the time line. What is kept stays exact: the end of an effect of 64 frames is not 2.133 seconds.
  const told=value=>Number(value.toFixed(3));
  function display() {
    from.value=told(start);
    to.value=told(end);
    from.max=to.max=told(duration);
    wholeLoop.disabled=toggle.checked;
  }
  function changed(event) {
    const typed=event.target.valueAsNumber,value=[start,end,duration].find(kept=>told(kept)===typed)??typed;
    const minimum=Math.min(1/fps,duration);
    if (!Number.isFinite(value) || value<0 || value>duration ||
        (event.target===from ? end-value : value-start)<minimum-1e-9) {
      event.target.setCustomValidity('구간은 효과 안에서 한 프레임 이상이어야 합니다.');
      event.target.reportValidity();
      event.target.setCustomValidity('');
      display();
      return;
    }
    if(event.target===from) start=value;
    else end=value;
    if(toggle.checked) seek(start);
  }
  from.onchange=to.onchange=changed;
  toggle.onchange=()=>{display(); if(toggle.checked) seek(start);};
  return {
    sync(project) {
      const reset=project.id!==previousId;
      if(reset) toggle.checked=false;
      if(reset || end===duration) end=project.duration;
      duration=project.duration;
      fps=project.fps;
      previousId=project.id;
      end=Math.min(duration,end);
      if(reset || start+Math.min(duration,1/fps)>end+1e-9) {start=0;end=duration;}
      display();
    },
    get start(){return toggle.checked ? start : 0;},
    advance(time,delta) {
      if(!toggle.checked) return time+delta;
      const current=time>=start && time<end ? time-start : 0;
      return start+(current+delta)%(end-start);
    }
  };
}
