// The second study is always the reference. These are preview policies only.
import {arena,blank,disk,hp} from './combat-lab.js';
import {pairDefaults,trialFor,pathFor,foot,roots} from './combat-pair.js';
import {approachTrack,inputFor,radius} from './combat-approach.js';
import {put} from './study-paint.js';
import {painterFor} from '../../upstream/src/core/fx.js';
import {fps} from './combinations/forms.js';

export const options3={...pairDefaults,view:'signal',delay:4,scenario:'normal',material:'ice'};
const changes={
  flight:{},hearth:{},
  signal:{brake:'감속만 · 기존 연기',source:'연기 방출점만',drift:'2차 대기만 ↔ 방출점 수정'},
  zones:{slice:'높이별 깊이만',flash:'피격광만'},
  volley:{old:'2차 ↔ 기존 감쇠',last:'기존 감쇠 ↔ 비행 중만'},
  jet:{limit:'연결 길이·두께만'}
};
export const choices3=view=>({full:({flight:'3차 · 동일',hearth:'3차 · 동일',signal:'3차 · 감속과 방출점',
  volley:'3차 · 비행 중만',zones:'3차 · 깊이와 피격광',jet:'3차 · 연결 제한과 불결'})[view],...changes[view]});
const clamp=x=>Math.min(1,Math.max(0,x));

// Estimate local projected depth from the authored root and the height of
// this row. Only pixels under the actor mask are read by the host. No
// retouching the ground tiles, background, or other sprites.
function depthPass(o,stats,id,f,dx,dy,actors){
  stats.local??=actors.map(()=>blank());
  if(id==='floor')return;
  const top=Math.sin(o.angle*Math.PI/180);
  const lift={wall:23,spikes:28,burst:22,block:26}[id];
  for(const [j,p] of actors.entries()){
    const front=stats.local[j],brush=painterFor(front);
    const shoe=foot(p,j),root=roots[id],ice=id!=='wall';
    for(let y=Math.max(p.y-25,dy);y<=Math.min(shoe,dy+f.h-1);y++){
      const projected=root+(y-root)*top+lift*(1-top);
      const edge=clamp((projected-shoe+10)/11);
      // A person in front of the root can still be lit by its bright
      // facets. A foreground shard covers feet more than the upper body.
      const depth=o.step==='flash'?Number(root>=shoe):edge*(.22+.78*clamp((y-p.y+8)/18));
      for(let x=Math.max(p.x-15,dx);x<=Math.min(p.x+15,dx+f.w-1);x++){
        const i=(y-dy)*f.w+x-dx,c=f.color[i],l=f.light[i];
        if(!c&&!l)continue;
        const flash=ice&&o.step!=='slice'?clamp((Math.min(c&255,c>>>8&255,c>>>16&255)-145)/96):0;
        const coverage=depth+(1-depth)*.36*flash;
        if(c)put(front,y*front.w+x,c,(c>>>24)/255*coverage);
        if(l)brush.add(x,y,l,ice&&o.step!=='slice'?depth+(1-depth)*.31:depth);
      }
    }
  }
}

export function emitter(track,n,material){
  // Emit from the trailing half of the moving body. Emitted puffs still
  // inherit displacement, without clipping or moving already detached smoke.
  const q=track.center?.(n)??track.poses[n];
  return {x:q.x-(track.center||material==='fire'?0:radius)-8,y:q.y};
}
function configure(o,a,b){
  if(o.view==='signal'){
    a.input=b.input=inputFor(o);
    if(o.step==='drift'){
      a.track=(input,t)=>a.path=pathFor(input,t,false,true);
      b.track=(input,t)=>b.path=pathFor(input,t,false,true);
    }else if(o.step!=='source')b.track=(input,t)=>b.path=approachTrack(input,t);
    if(o.step!=='brake')b.emit=(track,n)=>emitter(track,n,o.material);
  }
  if(o.view==='zones'){
    // Both panes use the exact same rasterized sources, including the
    // two-frame cue. Accumulate two independent foreground masks in one pass.
    const original=a.plane;
    a.plane=function(stats,...args){
      original.call(a,stats,...args);
      depthPass(o,stats,...args);
    };
  }
  if(o.view==='jet')b.limit=o.step==='limit'?'thin':'grain';
  if(o.view==='volley'){
    a.shared=b.shared={};
    b.incomingOnly=o.step!=='old';
  }
}
function pane(study,r,n,track,material){
  const {units,stats}=r;
  const above=stats.over?.map((f,j)=>({...disk(f,units[j].x,units[j].y),hp:hp(f,units[j])}))??stats.units;
  const position=track?.poses[n];
  const body=position?position.x-(track.center||material!=='fire'?radius:0):undefined;
  return {...r,above,hud:true,pose:study.pose?.(n),inspect:true,
    pole:position?body+radius:undefined,body};
}
export function third(input={}){
  const o={...options3,...input};
  if(!Object.hasOwn(choices3(o.view),o.step))throw Error('Unsupported third comparison');
  if(o.view==='signal'){
    if(o.scenario!=='normal')o.result=o.scenario==='dodge'?'miss':'auto';
    if(o.scenario==='late')o.delay=8;
  }
  const a=trialFor(o,o.view==='volley'&&o.step==='last'?'reduce':'full');
  const b=trialFor(o,o.view==='volley'?'reduce':'full');
  configure(o,a,b);
  const left=arena({...o,trial:a}),{length,stop,tape}=left;
  const shared=['flight','hearth','zones'].includes(o.view)||o.view==='jet'&&o.aim==='fixed';
  const right=shared?left:arena({...o,trial:b});
  const arrivals=o.view==='volley'?Array.from({length:o.rate?4:1},(_,i)=>stop+(o.rate?i*fps/o.rate:0)):[];
  const extra={signal:[a.path?.wait?.n,b.path?.cleared?.n,stop-5,stop-4,stop-3,stop-2,stop+2,stop+4,stop+17],
    zones:[124,126,128],volley:arrivals.flatMap(n=>[n-1,n,n+1,n+6,n+9]),jet:[60,68,75,80,130],flight:[],hearth:[]};
  const marks=[...new Set([...left.marks,...extra[o.view],length-1])].filter(n=>Number.isInteger(n)&&n>=0&&n<length).sort((x,y)=>x-y);
  function read(n,layer='all'){
    const x=left.read(n,layer);
    let y;
    if(o.view==='zones'){
      const {color,light}=x.frame;
      y={...x,frame:{...x.frame,color:color.slice(),light:light.slice()},stats:{...x.stats,over:x.stats.local}};
    }else if(o.view==='volley'){
      // With no older impact or no eligible follow-up, reuse the exact
      // composite. This does not skip a frame or retime any of the art.
      const last=arrivals.at(-1);
      const differs=o.rate&&o.life===24&&n>=stop+6&&
        (o.step==='old'||(o.step==='last'?n>=last:n<last));
      y=differs?right.read(n,layer):x;
    }else y=shared?x:right.read(n,layer);
    return [pane(left,x,n,a.path,o.material),pane(right,y,n,b.path,o.material)];
  }
  return {o,marks,read,length,stop,tape,arrivals,path:b.path,previous:a.path};
}
