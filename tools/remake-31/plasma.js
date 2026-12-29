// projectiles/plasma-shot drawn anew at twice its size: a ball of green plasma that loops every 24 frames.
// Kept from the original: the canvas and where the ball is, its size, the greens, the three hot knots that churn
// in its heart at their own paces, three discharges at a time on its skin.
// New: a round body with veins that stream back over it, a heart that feeds each discharge by a thread, and
// discharges that crawl along the outline from the front to the back. The tail is torn cloth, not drops: a hot
// jet along the axis runs back at 16 cells a frame, the fibres of the skin lag behind it at 11, tear and cool.
// All haze is in the light and keeps to the outline.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,line,ramp} from '../remake-2/quiet-ink.js';

const W=288,H=120,CX=215,CY=60,R=14,LOOP=24,LONG=158,TAU=Math.PI*2;
const GREEN=ramp('#061a1c #0b3b34 #0f6a4a #18a05a #3fd46a #8cf57e #d6ffc4 #ffffff');
const wrap=v=>((v%LOOP)+LOOP)%LOOP;

const seeded=keep(seed=>{
  const q=dice(seed,33),r=q.in;
  return {
    u:q()*256,v:q()*256,w:q()*256,turn:q()*TAU,
    arcs:Array.from({length:10},(_,i)=>({at:i*LOOP/10+r(-.4,.4),side:i%2?1:-1,from:r(-.3,.5),to:r(2.3,2.9),span:r(.75,1.35),high:r(1.5,4.5),life:r(6,8)})),
    leaps:Array.from({length:7},(_,i)=>({at:i*LOOP/7+r(-.5,.5),from:r(24,72),y:r(-.55,.55),long:r(13,24),life:r(2.2,3.6)}))
  };
});

export function render(n,seed=3){
  n=wrap(Math.floor(n));
  const S=seeded(seed),color=new Uint32Array(W*H),light=new Uint32Array(W*H),f={w:W,h:H,color,light};
  const axis=d=>CY+Math.sin(TAU*n*2/LOOP-d*.045+S.turn)*3*smooth(20,130,d);

  // ---- what the wind tears off: fibres of the skin, and through them the jet from the heart
  const torn=new Float32Array(W*H);
  for(let x=CX-LONG;x<CX+4;x++)for(let y=CY-24;y<CY+24;y++){
    const d=Math.max(0,CX-x-.5),v=y+.5-axis(d),b=Math.abs(v),far=clamp(d/LONG),h=R*.98*Math.pow(1-far,.72)+.01;
    if(b>h*1.6+3)continue;
    // Both grains are carried along; the fibres are long and thin and spread a little as they fall behind.
    const run=d-32*n/3,w=v/(1+far*.5),fibre=grain(run+S.u+b*1.6,w*8.5+S.v)-.5,tear=grain(run+S.w,w*2.6+S.u)-.5,loose=smooth(2,46,d);
    const cloth=1-b/h+fibre*1.75*loose+tear*1.05*loose-Math.pow(far,.85)*.7;
    const quick=grain((d-16*n)*4/3+S.w,v*7+S.u)-.5,jet=1-b/(5.6*Math.pow(clamp(1-d/118),.8)+.01)+quick*1.5-d/170;
    let t=0;
    if(cloth>0)t=Math.max(1,(cloth<.16?1.6:2.5+cloth*1.5)+fibre*2.6-Math.max(0,d-26)/62);
    if(jet>0&&d<118)t=Math.max(t,3.9+jet*2.4+quick-d/54);
    if(t){torn[y*W+x]=t;color[y*W+x]=GREEN[clamp(Math.round(t),1,6)];}
  }

  // ---- the ball. Currents stream back over it, the knots of its heart shine through
  const knots=[2,-3,5].map((k,i)=>{const a=TAU*k*n/LOOP+i*TAU/3+S.turn,d=4.4+Math.sin(TAU*3*n/LOOP+i*2);return [CX+1+Math.cos(a)*d,CY+Math.sin(a)*d*.85];});
  const edge=a=>R+.7*Math.sin(3*a+TAU*2*n/LOOP)+.5*Math.sin(5*a-TAU*3*n/LOOP+S.turn);
  for(let y=CY-R-2;y<CY+R+2;y++)for(let x=CX-R-2;x<CX+R+2;x++){
    const X=x+.5-CX,Y=y+.5-CY,l=Math.hypot(X,Y),e=edge(Math.atan2(Y,X));
    if(l>=e)continue;
    const px=Math.asin(clamp(X/e,-1,1))*R,py=Math.asin(clamp(Y/e,-1,1))*R,flow=-px-32*n/3;
    const bend=(grain(flow+S.v,py*1.5+S.u)-.5)*26,one=grain(flow+S.u,py*1.9+bend+S.w),two=grain(flow+S.w,py*1.7-bend+S.v+90);
    const vein=Math.max(clamp(1-Math.abs(one*2-1)*5.5),clamp(1-Math.abs(two*2-1)*6.5));
    let heat=3.1*Math.exp(-((X-1)**2+Y*Y)/30);
    for(const [a,b] of knots)heat+=3*Math.exp(-((x+.5-a)**2+(y+.5-b)**2)/7);
    let t=2.3+vein*2.6+(one-.5)*1.4+heat*(1+.25*vein);
    // In front a thin lit skin; behind there is none, there the ball runs over into what is torn from it.
    const back=smooth(1,-R*.75,X),tail=torn[y*W+x];
    if(e-l<1.3&&back<.6)t=Math.max(t,4.9-Math.abs(Y)/R*.9);
    if(tail)t=Math.max(t,mix(t,tail,back));
    else if(back>.6&&e-l<2)continue;
    color[y*W+x]=GREEN[clamp(Math.round(t),2,7)];
  }

  // ---- discharges: a jagged line, new in every frame, on a course that keeps
  const under={w:W,h:H,color:new Uint32Array(W*H)};
  const bolt=(points,hot)=>{
    for(const [to,k,c] of [[under,1,2],[f,0,hot]])for(let i=1;i<points.length;i++)line(to,points[i-1][0],points[i-1][1]+k,points[i][0],points[i][1]+k,()=>[GREEN[c],1]);
  };
  S.arcs.forEach((s,i)=>{
    const age=wrap(n-s.at);
    if(age>s.life)return;
    const q=dice(seed*97+i*13+n,34),k=age/s.life,a0=s.side*(mix(s.from,s.to,k)-s.span/2),high=s.high*Math.sin(Math.PI*clamp(.15+k*.85)),steps=7,points=[];
    for(let j=0;j<=steps;j++){
      const a=a0+s.side*s.span*j/steps,r=edge(a)+.6+high*Math.sin(Math.PI*j/steps)+(j%steps?q.in(-1.5,1.5):0);
      points.push([CX+Math.cos(a)*r,CY+Math.sin(a)*r]);
    }
    if(k<.75){ // the thread from the heart to its foot
      const [x,y]=points[0],u=[CX+1,CY],m=[mix(u[0],x,.55)+q.in(-2.4,2.4),mix(u[1],y,.55)+q.in(-2.4,2.4)];
      line(f,m[0],m[1],x,y,()=>[GREEN[6],1]);line(f,u[0],u[1],m[0],m[1],()=>[GREEN[7],1]);
    }
    bolt(points,k<.7?6:5);
    const tip=points[3+(i%2)],a=Math.atan2(tip[1]-CY,tip[0]-CX)+s.side*q.in(.2,.8),l=q.in(3,7)*(1-k*.5);
    line(f,tip[0],tip[1],tip[0]+Math.cos(a)*l,tip[1]+Math.sin(a)*l,u=>[GREEN[u<.5?5:4],1]);
    for(const j of [2,4])dot(f,points[j][0],points[j][1],GREEN[k<.8?7:6]);
  });
  S.leaps.forEach((s,i)=>{ // and from shred to shred
    const age=wrap(n-s.at);
    if(age>s.life)return;
    const q=dice(seed*89+i*17+n,35),d=s.from+age*11,points=[];
    for(let j=0;j<=5;j++){const e=d+s.long*j/5;points.push([CX-e,axis(e)+s.y*12*(1-e/LONG)*(1-j*.22)+(j?q.in(-2.6,2.6):0)]);}
    bolt(points,age<1.5?6:5);
  });

  for(let i=0;i<color.length;i++)if(!color[i]&&under.color[i])color[i]=under.color[i]; // a dark edge under them, on open ground only

  // ---- its light
  const pulse=.9+.1*Math.sin(TAU*4*n/LOOP);
  for(let y=CY-40;y<CY+40;y++)for(let x=CX-112;x<CX+R+27;x++){
    const X=x+.5-CX,Y=y+.5-CY,d=clamp(-X,0,86),u=d/86,off=Math.max(0,Math.hypot(X+d,Y)-mix(R,7,Math.min(1,u*1.6))),far=mix(25,9,u);
    if(off>=far)continue;
    const k=(1-off/far)**2*mix(1,.3,Math.sqrt(u))*pulse;
    light[y*W+x]=Math.round(2*k)|Math.round(74*k)<<8|Math.round(12*k)<<16;
  }
  return f;
}
