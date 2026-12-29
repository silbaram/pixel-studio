// The stages of the kit: how large the picture is, how long it lasts, where the floor is, and the events that modules hang on. An event
// is a frame and a place. A module knows the frame and the place it was drawn for and is moved to those of the stage; on the stage it
// comes from it is not moved at all. `path` is what flies from the caster to the target, with a clock that is 0 when it leaves.
import {clamp} from '../../remake-1/relief-forge.js';
const {sin,PI}=Math;

export const STAGES={
  fireball:{
    id:'fireball',name:'파이어볼 던지기 무대',effect:'fireball-throw',W:712,H:488,frames:205,floor:396,
    events:{launch:{frame:29,x:128,name:'손을 떠나는 장'},hit:{frame:43,x:508,name:'표적에 부딪히는 장'}},
    // `mid` is the middle of a ball, `nose` the front end, `behind` where what is left behind begins, `lane` the height of the way
    path:{long:13.8,clock:t=>({a:t+.1-28.5,h:t+.1-42.3}),mid:b=>184+b*22.67,nose:b=>184+b*22.67+14.5,behind:(b,own)=>own==='fireball'?184+b*22.67:184+b*22.67-8,y:b=>352-2-3*sin(PI*b/13.8),lane:()=>352}
  },
  rocket:{
    id:'rocket',name:'발사와 폭발 무대',effect:'rocket-launcher',W:960,H:488,frames:197,floor:396,
    events:{launch:{frame:18,x:356,name:'발사하는 장'},hit:{frame:35,x:756,name:'표적에 닿는 장'}},
    path:(()=>{const nose=a=>356+117+(736-356-117)*clamp(a/17,0,1)**1.55,sag=a=>396-42+7*sin(PI*clamp(a/9))*(1-a/22);
      return {long:17,clock:t=>({a:t-18,h:t-35}),mid:b=>nose(b)-14.5,nose,behind:(b,own)=>own==='rocket'?nose(b)-66:nose(b)-58,y:sag,lane:sag};})()
  },
  ground:{
    id:'ground',name:'지면 내리찍기 무대',effect:'ground-pound',W:608,H:408,frames:115,floor:336,jump:true,
    events:{hit:{frame:19,x:304,name:'착지하는 장'},contact:{frame:23,x:464,name:'표적에 닿는 장'}},
    path:null,clock:t=>({a:-1,h:t+.2-18.6})
  }
};
export const EVENTS={launch:'발사',hit:'타격',contact:'표적 타격',path:'비행 길'};
