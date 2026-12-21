// A second, opt-in research host. No product inputs or catalogue defaults.
import {arena,defaults,stamp,blank,disk,hp} from './combat-lab.js';
import {width} from './combat-input.js';
import {fps} from './combinations/forms.js';

export const experiments={
  flight:{align:'앞끝 통일',lanes:'경로 분리 + 앞끝 통일'},
  volley:{front:'탄 순서만',add:'2차 · 이전 빛 전체 더하기',feet:'지면 연막 접지만',align:'앞끝만',reduce:'2차 + 연사 잔여 감쇠'},
  zones:{floor:'바닥만 뒤로',depth:'발밑 정렬만'},
  hearth:{align:'앞끝만'},
  jet:{bridge:'분사 연결만'},
  signal:{align:'앞끝만',hold:'접촉 대기만'}
};
export const choices=view=>({full:'2차 전체',hud:'체력바만 위로',...experiments[view]});
export const jetKeys={
  reverse:[[0,117,131,0],[60,117,131,180],[120,117,131,0],[180,117,131,-90]],
  slide:[[0,117,131,-25],[60,177,131,-25],[120,117,131,-25],[180,117,71,30]],
  diagonal:[[0,126,190,-42],[60,126,190,-135],[120,130,72,36],[180,190,72,135]],
  edge:[[0,391,122,0],[60,453,77,-55],[120,26,140,160],[180,90,190,-30]]
};
export const roots={floor:-Infinity,wall:110,spikes:144,block:146,burst:147};
export const foot=(p,i)=>p.y+(i?13:17); // sprite shoes end 4 px before the registration cross

// First contact as seen locally. Only the two observed poses are used.
// It cannot dispatch a hit. A straight leading pole is known from launch.
export function observe(previous,current,a,b){
  let first=Infinity;
  for(let i=0;i<a.length;i++){
    const x=previous.x-a[i].x,y=previous.y-a[i].y;
    const u=current.x-b[i].x-x,v=current.y-b[i].y-y;
    const c=x*x+y*y-169,d=u*u+v*v,h=x*u+y*v;
    if(c<=0){first=0;continue}
    if(!d||h*h<d*c)continue;
    const t=(-h-Math.sqrt(h*h-d*c))/d;
    if(t>=0&&t<=1)first=Math.min(first,t);
  }
  if(Number.isFinite(first))return {x:Math.round(previous.x+first*(current.x-previous.x)),y:current.y};
}

// Do not read eventFrame, reason or contact to construct pre-delivery poses.
// If the local sweep overlaps, stop extrapolating until the reply arrives.
export function observedPath(speed,targets,until,hold=true,range=Infinity){
  const poses=[{x:80,y:135}];
  let wait;
  for(let n=1;n<=until;n++){
    const p={x:80+speed*n/fps,y:135};
    if(hold&&!wait){
      const prev={x:80+speed*(n-1)/fps,y:135};
      const point=observe(prev,p,targets((n-1)/fps),targets(n/fps));
      // The range limit is known at launch. Ignore incidental targets beyond it.
      if(point&&point.x<=80+range)wait={n,point};
    }
    poses.push(wait?.point??{...p,x:Math.round(p.x)});
  }
  return {poses,wait};
}

export function pathFor(o,tape,align=true,hold=true){
  const {poses,wait}=observedPath(o.speed,tape.targets,tape.stop,hold,o.distance+13);
  // Correct only the delivered sample. Released pieces inherit the incoming
  // velocity even when two adjacent display poses were held at the same x.
  if(hold&&tape.contact)poses[tape.stop]=tape.contact;
  const center=n=>({x:poses[n].x-(align||o.material!=='fire'?16:0),y:poses[n].y});
  const at=n=>o.material==='fire'?center(n):poses[n];
  return {...tape,at,poses,wait,center:align?center:undefined,
    releaseVelocity:wait?{x:o.speed/fps,y:0}:null};
}

// Behind light passes through the same uncovered fraction as behind color.
// This changes the composite in the lab, never the borrowed source planes.
function occlude(frame,incoming){
  for(let i=0;i<frame.light.length;i++){
    const l=frame.light[i],a=incoming.color[i]>>>24;
    if(!a||!l)continue;
    const k=1-a/255;
    frame.light[i]=Math.round((l&255)*k)|(Math.round((l>>>8&255)*k)<<8)|(Math.round((l>>>16&255)*k)<<16);
  }
}

export function reduce(add,age){
  // A separate mixing experiment on rapid impact tails. The input tile is
  // borrowed, so neither plane may be edited in place.
  const t=Math.min(1,(age-5)/4),k=1-.4*t*t*(3-2*t);
  return (f,x,y)=>{
    const color=f.color.slice(),light=f.light.slice();
    for(let i=0;i<color.length;i++){
      const c=color[i],l=light[i];
      if(c)color[i]=(c&0xffffff)|(Math.round((c>>>24)*k)<<24);
      if(l)light[i]=(l&0xff000000)|Math.round((l&255)*k)|(Math.round((l>>>8&255)*k)<<8)|(Math.round((l>>>16&255)*k)<<16);
    }
    add({...f,color,light},x,y);
  };
}

function probe(stats,over,head,x,y){
  // Raw source alpha at the actual head, before additive glare.
  let weight=0,lost=0;
  const indices=[];
  for(let j=-16;j<=16;j++)for(let i=-16;i<=16;i++){
    if(i*i+j*j>256)continue;
    const index=(y+j)*width+x+i,c=head.color[index],a=c>>>24;
    if(!a)continue;
    weight+=a;lost+=a*(over.color[index]>>>24)/255;
    indices.push([index,c,head.light[index],i*i+j*j]);
  }
  stats.head={x,y,indices,blocked:this.front||!weight?0:lost/weight};
}

// Keep drawing order outside the unit silhouettes. Save the subset of
// effects that should still cover each actor after sorting by foot height.
function plane(stats,id,f,x,y,units){
  stats.over??=units.map(()=>blank());
  for(const [i,p] of units.entries()){
    if(id==='floor'||(this.depth&&roots[id]<foot(p,i)))continue;
    stamp(stats.over[i],f,x,y);
  }
}
export function trialFor(o,step){
  const all=step==='full'||step==='reduce'||step==='add';
  const is=k=>all||step===k;
  const trial={hud:is('hud'),front:is('front'),align:is('align')||step==='lanes',
    feet:is('feet'),lanes:step==='lanes',depth:is('depth'),bridge:is('bridge'),probe};
  if(all&&step!=='add')trial.occlude=occlude;
  if(step==='reduce')trial.reduce=reduce;
  if(o.view==='zones'){
    if(o.rank==='cross')trial.ranks=[{x:234,y:141},{x:193,y:88},{x:275,y:151}];
    if(trial.depth||step==='floor')trial.plane=plane;
  }
  if(o.view==='signal'&&(trial.align||is('hold'))){
    trial.track=(input,tape)=>trial.path=pathFor(input,tape,trial.align,is('hold'));
  }
  return trial;
}

export const pairDefaults={...defaults,life:24,step:'full',rank:'normal',mode:'color',backdrop:'dark'};
export function pair(options={}){
  const o={...pairDefaults,...options};
  if(!Object.hasOwn(choices(o.view),o.step))throw Error('Unsupported comparison');
  const trials=['old',o.step].map(s=>trialFor(o,s));
  const studies=trials.map(trial=>arena({...o,trial}));
  const [a,b]=studies,stop=a.stop;
  const marks={flight:[stop/2,stop-1,stop,stop+1,stop+5,stop+9],
    volley:[35,36,37,45,46,55,56,65,66,68,69,70,71,72],
    zones:[89,102,120,124,125,126,127,128,180,193],
    hearth:[56,83,84,85,108,118,120,138],
    jet:[59,60,68,70,72,75,80,121,185,239,264,278,296],
    signal:[Math.floor(a.tape?.eventFrame),Math.ceil(a.tape?.eventFrame),stop-1,stop,stop+1,stop+5,stop+9,stop+17]};
  const arrivals=o.view==='volley'?(o.rate?Array.from({length:4},(_,i)=>stop+fps*i/o.rate):[stop]):[];
  const focus=[...new Set([0,...marks[o.view],...arrivals.flatMap(n=>[n-1,n]),a.length-1])].filter(n=>n>=0&&n<a.length).sort((x,y)=>x-y);
  function read(n,layer='all'){
    // HUD-only and environmental comparisons reuse the same immutable art.
    const first=a.read(n,layer);
    const same=o.step==='hud'||o.view==='jet'&&o.aim==='fixed'||o.view==='hearth'&&['camp','torch','ambient','smoke'].includes(layer);
    const second=same?first:b.read(n,layer);
    return [first,second].map((r,i)=>{
      const {frame,stats,units}=r;
      const above=stats.over?.map((f,j)=>({...disk(f,units[j].x,units[j].y),hp:hp(f,units[j])}))??stats.units;
      return {frame,stats,above,units,hud:trials[i].hud,pose:studies[i].pose?.(n)};
    });
  }
  return {read,o,stop,arrivals,marks:focus,length:a.length,tape:a.tape,path:trials[1].path};
}
