// Project history only. Unapplied textarea edits keep the browser's native undo.
export function createProjectHistory(initial,{limit=80,coalesceMs=350}={}){
  let states=[structuredClone(initial)],index=0,lastGroup=null,lastAt=0;
  return {
    record(value,group=null,now=performance.now()){
      const next=structuredClone(value);if(JSON.stringify(next)===JSON.stringify(states[index]))return false;
      const canMerge=group!==null&&lastGroup===group&&index===states.length-1&&index>0&&now-lastAt<coalesceMs;
      states=states.slice(0,index+1);if(canMerge)states[index]=next;else{states.push(next);index++;if(states.length>limit){states.shift();index--;}}
      lastGroup=group;lastAt=now;return true;
    },
    undo(){if(index===0)return null;lastGroup=null;return structuredClone(states[--index]);},
    redo(){if(index>=states.length-1)return null;lastGroup=null;return structuredClone(states[++index]);},
    reset(value){states=[structuredClone(value)];index=0;lastGroup=null;lastAt=0;},
    get canUndo(){return index>0;},get canRedo(){return index<states.length-1;},get length(){return states.length;}
  };
}
