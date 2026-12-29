// The smoke that three looping fires hold at a time, worked out beside the original as
// in fire-runs.js: the breath, the flamethrower and the tornado compute each puff on the
// spot and keep none. Every number is the original's and comes from its generator in the
// same order. Each puff also says where it was some seconds ago, and the cough that it is
// the last thing its effect draws. The tests hold these runs against the original.
import {fit,hex,mix,smooth,TAU} from '../../../upstream/src/core/index.js';
import {resolveOptions} from '../../../upstream/src/core/fx.js';
import {drift,hotFirst,looped,noiseFor} from '../../../upstream/src/fx/fire/_lib.js';
import {meta as breath} from '../../../upstream/src/fx/fire/fire-breath.js';
import {meta as jet} from '../../../upstream/src/fx/fire/flamethrower.js';
import {meta as tornado} from '../../../upstream/src/fx/fire/fire-tornado.js';

const VIOLET=hex('#5b5566'),SOOT=hex('#2a2430');
function breathSmoke(settings){
  // A layer's own `speed` is its playback speed, not the 320 px/s of the stream.
  const {palette,seed:S}=resolveOptions(breath,settings),{spread:A,speed:V}=breath.options,H=hotFirst(fit(palette,9)),D=breath.duration,NL=noiseFor(D),SMOKE=mix(VIOLET,H[6],.3);
  const roar=t=>.85+.15*NL(t,3,S+1),sway=t=>NL(t,1.3,S+2)*.05;
  return t=>{
    const smoke=[];
    looped(t,D,260,S+100,r=>{
      const e=r.range(-1,1),fl=r.range(.42,.8)*(1-.3*Math.abs(e)),sm=r.chance(.2+.4*Math.abs(e));
      return {e,sp:r.range(.75,1.1),fl,sm,sl:r.range(.5,.85),s:r.range(3,5.2),f:r.next(),ox:r.range(4,10),life:fl+(sm?.85:0)};
    },(q,age)=>{
      if(age<q.fl||!q.sm||age-q.fl>q.sl)return;
      const tb=t-age,a=q.e*A+sway(tb)-.04,v=V*q.sp*roar(tb),sa=age-q.fl;
      const [x,y,vx,vy]=drift(q.ox,q.e*1.5,Math.cos(a)*v,Math.sin(a)*v,q.fl,0,-100,2,2.4),at=s=>drift(x,y,vx*.5,vy*.6-8,s,0,-26,1.8,1.2);
      const [sx,sy]=at(sa);
      smoke.push(steadyPuff(sx,sy,sa,q.sl,q.s*1.1,SMOKE,1,q.f*100,s=>at(sa-s)));
    });
    return smoke;
  };
}
function jetSmoke(settings){
  const {palette,seed:S}=resolveOptions(jet,settings),{reach:L,speed:V}=jet.options,H=hotFirst(fit(palette,9)),D=jet.duration,NL=noiseFor(D),SMOKE=mix(SOOT,H[7],.3),COUGH=.55;
  const flow=te=>{
    const u=((te%D)+D)%D;
    return 1-smooth(COUGH,COUGH+.04,u)*(1-smooth(COUGH+.1,COUGH+.16,u))+.25*Math.exp(-(((u-COUGH-.2)/.05)**2));
  };
  return t=>{
    const smoke=[],end=5+NL(t,1.2,S+9,L*.02)*2.2;
    looped(t,D,80,S+100,r=>({a0:r.range(-.3,.5),R:r.range(9,15),w:r.range(5,7.5),up:r.range(4,12),dx:r.range(-6,2),fl:r.range(.38,.62),sl:r.range(.6,1),s:r.range(2.4,4.4),f:r.next(),life:1.6}),(q,age)=>{
      const sa=age-q.fl;
      if(flow(t-age-L/V)<.4||sa<0||sa>=q.sl)return;
      const at=s=>curl(q,L+q.dx,end,age-s);
      smoke.push(steadyPuff(...at(0),sa,q.sl,q.s*1.2,SMOKE,1,q.f*100,at));
    });
    const a=((t%D)+D)%D-COUGH;
    if(a>0&&a<.7)smoke.push({...steadyPuff(8+a*20,-a*18,a,.7,3,SMOKE,0,.5,s=>[8+(a-s)*20,-(a-s)*18]),last:true});
    return smoke;
  };
}
function tornadoSmoke(settings){
  const {palette,seed:S,height:HT}=resolveOptions(tornado,settings),H=hotFirst(fit(palette,9)),D=tornado.duration,SMOKE=mix(VIOLET,H[6],.25);
  const cx=(v,t)=>3.2*Math.sin(v*4.2-(t/D)*TAU*2)*v+2*Math.sin((t/D)*TAU)*v,rad=v=>3.5+15*Math.pow(v,1.35);
  return t=>{
    const smoke=[];
    looped(t,D,20,S+300,r=>({a:r.range(0,TAU),life:r.range(1.2,2),s:r.range(2.5,4),vy:-r.range(12,22)}),(q,age)=>{
      const at=s=>whirl(q,cx(1,t-age),rad(1),HT,age-s);
      smoke.push(steadyPuff(...at(0),age,q.life,q.s,SMOKE,0,q.a*15.9,at));
    });
    return smoke;
  };
}
// These three are also exported with a complete effect as text, so they only use their
// arguments.
export function steadyPuff(x,y,age,life,size,col,big,mark,back){return {x,y,age,life,size,col,big,mark,back};}
// Round the curl at the end of the jet: forward, up and back over the top. Past its fire
// it drifts back a little and up.
export function curl(q,x,y,age){
  const a=Math.min(age,q.fl)*q.w+q.a0,late=Math.max(0,age-q.fl);
  return [x+q.R*Math.sin(a)-late*6,y-q.R*(1-Math.cos(a))-q.up*age-late*16];
}
// Off the top of the column, still going round. The original lets go anywhere on the
// rim. Here most of it comes from three places of it, so one puff follows the other.
export function whirl(q,middle,rim,top,age){
  const third=Math.PI*2/3,from=q.a+(Math.round(q.a/third)*third-q.a)*.8,R=rim*(.8+age*.5),a=from+age*3;
  return [middle+Math.cos(a)*R,-top-2+q.vy*age+Math.sin(a)*R*.25];
}
export const steadyRuns={'fire/fire-breath':breathSmoke,'fire/flamethrower':jetSmoke,'fire/fire-tornado':tornadoSmoke};
