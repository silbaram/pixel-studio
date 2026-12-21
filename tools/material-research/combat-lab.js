// Pixel study only. Render approved layers into one arena; the host supplies
// the training floor, units and HUD. Playback, masks and exports share read().
import {createFrame,painterFor} from '../../upstream/src/core/fx.js';
import {shotVersion} from '../../docs/design-system/projectile-model.js';
import {sample} from '../../docs/design-system/catalog-model.js';
import {projectileStudy} from './projectiles.js';
import {previewRoute,fps} from './combinations/forms.js';
import {put} from './study-paint.js';
import {recordVolley} from './fire-volley.js';
import {thirdEndingStudy} from './fire-end-third.js';
import {smokeStudy,paintContactWake,paintWake} from './smoke-study.js';
import {fireZones,floorReference} from './fire-zones.js';
import {contrastStudy,spikeReference} from './contrast-study.js';
import {iceImpact} from './ice-impact.js';
import {stop as cutoff,last} from './fire-jet.js';
import {width,height,bends,aimHistory,fixedPose,collisionTape} from './combat-input.js';

const {round,min,max}=Math;
const blank=()=>createFrame(width,height);
const trio=['lightning','ice','fire'];
const titles={all:'전체 합성',lightning:'번개',ice:'얼음',fire:'파이어볼',first:'첫 파이어볼',next:'후속탄',
  shock:'번개·얼음',smoke:'연기만',fog:'연막만',floor:'불바닥',behind:'불바닥을 유닛 뒤로',wall:'장벽 단독',spikes:'얼음 가시',
  block:'블록 파쇄',burst:'지면 폭발',camp:'모닥불',torch:'횃불',strike:'파이어볼만',ambient:'환경 불만',
  arc:'공중 폭발',wake:'잔상만',front:'구체와 반응',clean:'효과 끔'};
export const scenes={
  flight:['동시 발사','교차하는 세 경로에서 구체와 꼬리, 같은 표적에 닿는 순간을 봅니다.',trio],
  volley:['연사와 폭발','뒤 유닛과 체력바, 다음 탄이 남은 폭발을 통과하는 구간을 봅니다. 첫 명중은 36번입니다.',['first','next','shock','smoke','fog']],
  zones:['지면 경계','같은 카메라로 불바닥과 얼음 가시를 투영합니다. 125·126번은 파쇄 예고입니다.',['behind','floor','spikes','burst','block','wall']],
  hearth:['환경과 전투','횃불이 멈출 때의 명중과 소화 뒤 연기를 봅니다. 모닥불만 시점을 바꿉니다.',['ambient','camp','torch','strike','arc','smoke']],
  jet:['자유 조준','조준을 바꿔도 먼저 나간 불과 연기는 기존 경로를 따라갑니다. 264번에 연료를 끊습니다.',['smoke']],
  signal:['이동 표적','이동 표적의 첫 접촉과 지연된 신호를 분리합니다. 신호를 받기 전까지 계속 비행합니다.',['front','wake','smoke']]
};
export const layers=view=>Object.fromEntries(['all',...scenes[view][2],'clean'].map(k=>[k,titles[k]]));

function stamp(out,tile,dx,dy){
  dx=round(dx);dy=round(dy);
  const p=painterFor(out);
  for(let y=max(0,-dy);y<min(tile.h,height-dy);y++){
    const from=y*tile.w,base=(y+dy)*width+dx;
    for(let x=max(0,-dx);x<min(tile.w,width-dx);x++){
      const c=tile.color[from+x],l=tile.light[from+x];
      if(c)put(out,base+x,c,(c>>>24)/255);
      if(l)p.add(x+dx,y+dy,l);
    }
  }
}

function disk(f,x,y,r=13){
  let a=0,count=0,white=0;
  for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
    if(i*i+j*j>r*r)continue;
    const k=(y+j)*width+x+i,l=f.light[k];
    count++;a+=f.color[k]>>>24;
    if((l&255)>=128&&(l>>>8&255)>=128&&(l>>>16&255)>=128)white++;
  }
  return {ink:a/(255*count),glare:white/count};
}
export const bar={x:-14,y:-32,w:28,h:4};
function hp(f,{x,y}){
  let alpha=0;
  for(let i=0;i<bar.w;i++)for(let j=0;j<bar.h;j++)
    alpha+=f.color[(y+bar.y+j)*width+x+bar.x+i]>>>24;
  return alpha/(255*bar.w*bar.h);
}

const fixed=(x=361,y=135)=>[{x,y},{x:x-41,y:y-14},{x:x+41,y:y-14}];
const rounded=p=>({x:round(p.x),y:round(p.y)});
function drawShot(add,m,s,n,end,layer,offset=0){
  const id=m+'.'+end;
  if(n>=s.length)return;
  const f=s.read(n,end,layer,shotVersion(id));
  add(f,0,offset);
}

// The approved single-hit foreground and wake are shared through +17.
// From +18 the third smoke study supplies the whole composite exactly once.
function fireShot(seed,track){
  const fire=thirdEndingStudy(seed,'normal','flow',{track});
  const plume=smokeStudy('burst',seed);
  const {stop}=fire;
  function draw(add,n,end='hit',layer='all',rapid=false){
    const age=n-stop;
    if(n<0||age>=(rapid?24:60))return;
    const body=fire.states.hit[n],hit=end==='hit'&&age>=0;
    const center=hit&&track?.contact?track.contact:body;
    const at=(f,p)=>add(f,p.x-132,p.y-128);
    if(layer==='smoke'){
      if(hit&&!rapid)at(plume.read(age,'guide','smoke')[0],center);
      return;
    }
    if(hit&&age>=18&&!rapid){
      if(layer!=='trail')at(plume.read(age,'guide')[0],center);
      return;
    }
    const tile=pass=>rapid?fire.readRapid(n,pass):end==='cancel'?fire.readThird(n,end,pass):fire.readSecond(n,end,pass);
    // A late hit leaves the released wake on the observed path and places
    // its first flash at the actual point supplied by the contact packet.
    if(hit&&center!==body&&layer==='all'){
      at(tile('wake'),body);at(tile('effect'),center);
    }else at(tile(layer==='trail'?'wake':layer==='front'?'effect':'all'),layer==='trail'?body:center);
  }
  return {stop,draw};
}

function flight({seed,route,trial}){
  const path=previewRoute(route),{stop}=path;
  const shots=trio.map((m,i)=>{
    // Same horizontal speed, cross at mid-flight, regroup at impact.
    const track={stop,contact:trial?.align?path.at(stop):undefined,at(n){
      const p=path.at(n),t=n/stop;
      const lane=trial?.lanes?36*Math.sin(t*Math.PI):0;
      return {x:p.x-(trial?.align&&m==='fire'?16:0),y:p.y+round((i-1)*(44*Math.cos(t*Math.PI)*(1-t)+lane))};
    }};
    return m==='fire'?fireShot(seed,track):projectileStudy(m,seed,route,stop,track);
  });
  return {length:stop+61,marks:[0,round(stop/2),stop-1,stop,stop+1,stop+9,stop+34],stop,
    draw(n,show,add){
      for(const [i,m] of trio.entries())if(show(m)){
        if(m==='fire')shots[i].draw(add,n);
        else drawShot(add,m,shots[i],n,'hit','all');
      }
    }};
}

function volley({seed,rate,life,fog,trial}){
  // Shared during a single frame of the third comparison only. The
  // different mixes read identical source pixels before compositing.
  function share(name,build){
    if(!trial?.shared)return build();
    return trial.shared[name]??=build();
  }
  const path=previewRoute('normal');
  const shot=share('shot',()=>fireShot(seed,trial?.align?{stop:path.stop,contact:path.at(path.stop),
    at:n=>({x:path.at(n).x-16,y:path.at(n).y})}:undefined)),{stop}=shot,rapid=life===24;
  const {starts,frames}=share('tape',()=>recordVolley(seed,previewRoute('normal'),rate));
  const air=fog==='off'?null:share('air',()=>sample('smoke.'+fog,seed));
  const others=share('others',()=>trio.slice(0,2).map(m=>projectileStudy(m,seed)));
  return {stop,length:stop+starts.at(-1)+max(life,air?.length??0,34)+2,
    marks:[0,stop,stop+1,stop+9,stop+19,stop+30,stop+34,stop+starts.at(-1)+life],
    draw(n,show,add,units,stats,only,frame){
      const age=n-stop;
      const {bodies,impacts,hits,fired}=frames[min(n,frames.length-1)];
      stats.hits=hits;stats.fired=fired;
      const role=p=>p.entityId===1?'first':'next';
      const effect=only==='smoke'?'smoke':'all';
      // Older residue is in front of the following shot. Measure its
      // disk before drawing any in-flight projectile.
      for(const p of impacts)if(show(role(p))||only==='smoke'){
        const fade=trial?.reduce&&rapid&&rate&&p.age>5&&(!trial.incomingOnly||bodies.length);
        const place=fade?trial.reduce(add,p.age):add;
        shot.draw(place,stop+p.age,'hit',effect,rapid);
      }
      if(show('shock'))for(const [i,m] of trio.slice(0,2).entries()){
        if(n>=stop)drawShot(add,m,others[i],n,'hit','all');
      }
      if(show('fog')&&air&&age>=0&&age<air.length)
        add(air.read(age),348-132,135+(trial?.feet&&fog==='ground'?17:0)-(fog==='air'?109:156));
      const flying=bodies.filter(p=>show(role(p)));
      if(flying.length){
        const p=flying[0];
        stats.follow=disk(frame,p.x-(trial?.align?16:0),p.y,16).ink;
      }
      if(!flying.length&&!(n<stop&&show('shock')))return;
      const incoming=blank();
      const under=(f,x=0,y=0)=>stamp(incoming,f,x,y);
      for(const s of flying)shot.draw(under,s.age,'hit','all',rapid);
      if(n<stop&&show('shock'))for(const [i,m] of trio.slice(0,2).entries())
        drawShot(under,m,others[i],n,'hit','all',round((i?32:-32)*(1-n/stop)));
      if(trial?.probe&&flying.length&&hits){
        const {x,y,age}=flying[0],center=x-(trial.align?16:0);
        const head=blank();
        shot.draw((f,u,v)=>stamp(head,f,u,v),age,'hit','front',rapid);
        trial.probe(stats,frame,head,center,y);
      }
      if(trial?.front){
        trial.occlude?.(frame,incoming);
        stamp(frame,incoming,0,0);
        return;
      }
      stamp(incoming,frame,0,0);
      frame.color.set(incoming.color);
      frame.light.set(incoming.light);
    }};
}

function zones({seed,angle,wall,trial}){
  const zone=fireZones(seed),ice=spikeReference(seed),burst=iceImpact('burstView',seed),block=contrastStudy('block',seed);
  return {length:235,stop:180,marks:[0,44,90,102,120,125,127,140,160,180,204],units:()=>trial?.ranks??fixed(234,141),
    draw(n,show,add,units,stats,only){
      if(show('floor'))add(zone.read(n,angle,floorReference),188-124,144-132,'floor');
      if(show('wall')&&(wall||only==='wall'))add(zone.read(n,angle,'wall3'),260-124,110-132,'wall');
      if(show('spikes')&&n>=84&&n<174)add(ice.read(n-84,angle),192-48,144-120,'spikes');
      if(show('block')&&n>=102&&n<186)add(block.read(n-102,angle)[1],363-84,146-108,'block');
      if(show('burst')&&n>=110&&n<164)add(burst.read(n-110,{angle})[1],290-88,147-128,'burst');
    }};
}

function hearth({seed,angle,trial}){
  const camp=smokeStudy('camp',seed),torch=smokeStudy('torch',seed),arc=sample('lightning.burst',seed);
  const shot=fireShot(seed,{stop:27,contact:trial?.align?{x:270,y:135}:undefined,
    at:n=>({x:80+round(190*n/27)-(trial?.align?16:0),y:135})});
  return {length:176,stop:120,marks:[0,30,56,83,84,85,100,118,120,138,152],
    units:()=>fixed(283,135),draw(n,show,add,units,stats,only){
      const layer=only==='smoke'?'smoke':'all';
      if(show('camp')||['ambient','smoke'].includes(only))add(camp.read(n,'guide',layer,angle)[0],148,43);
      if(show('torch')||['ambient','smoke'].includes(only))add(torch.read(n,'guide',layer)[0],95,14);
      if(show('strike'))shot.draw(add,n-57);
      if(show('arc')&&n>=108&&n<108+arc.length)add(arc.read(n-108),248-88,120-72);
    }};
}

function jet({seed,aim,keys,trial}){
  const track=aim==='fixed'?undefined:aimHistory(keys);
  if(track&&trial?.bridge){
    track.bridge=true;
    if(trial.limit)track.limit=trial.limit;
  }
  const plume=smokeStudy('jet',seed,{aim:track});
  return {length:last+1,stop:cutoff,marks:[0,32,64,93,135,192,222,239,251,264,278,296,320],
    units:()=>fixed(270,124),pose:track?.pose??fixedPose,
    draw(n,show,add,units,stats,only){
      const f=plume.read(n,'guide',only==='smoke'?'smoke':'all')[0];
      add(f,track?0:71,track?0:5);
    }};
}

function signal(o){
  const {seed,material:m,smoke}=o;
  const tape=o.trial?.input??collisionTape(o),{reason,stop}=tape;
  const track=o.trial?.track?.(o,tape)??tape;
  const shot=m==='fire'?fireShot(seed,track):projectileStudy(m,seed,'normal',stop,track);
  const samples=Array.from({length:stop+61},(_,n)=>({
    n,events:n===stop&&reason==='hit'?[{type:'contact',confirmed:true}]:[],
    parts:n<stop?{orb:{point:o.trial?.emit?.(track,n)??track.center?.(n)??tape.at(n)}}:{}
  }));
  return {length:stop+61,stop,tape,marks:[0,Math.floor(tape.eventFrame),stop-1,stop,stop+1,stop+5,stop+9,stop+18,stop+34],
    units:n=>tape.targets(n/fps).map(rounded),
    draw(n,show,add,units,stats,only){
      if(smoke!=='off'&&only!=='front'&&only!=='wake'){
        const trail=blank(),input=samples.slice(0,n+1);
        if(smoke==='planned')paintWake(trail,seed,input,'second',stop);
        else paintContactWake(trail,seed,input);
        add(trail);
      }
      if(only==='smoke')return;
      const layer=only==='front'?'front':only==='wake'?'trail':'all';
      if(m==='fire')shot.draw(add,n,reason,layer);
      else drawShot(add,m,shot,n,reason,layer);
    }};
}

export {stamp,blank,disk,hp};
export const defaults={view:'flight',seed:5,route:'normal',rate:3,life:60,fog:'off',angle:45,
  wall:false,aim:'free',keys:bends,distance:212,speed:240,result:'auto',delay:2,
  cadence:'jitter',moving:true,count:3,material:'lightning',smoke:'reactive'};
const builders={flight,volley,zones,hearth,jet,signal};
export function arena(settings={}){
  const o={...defaults,...settings};
  const scene=builders[o.view](o);
  function read(n,only='all'){
    if(!Number.isInteger(n)||n<0||n>=scene.length||!Object.hasOwn(layers(o.view),only))
      throw RangeError('Invalid combat sample');
    const frame=blank(),stats={},units=scene.units?.(n)??fixed();
    // Split the same floor frame out of the foreground for the depth test.
    // Its pixels are then placed before both characters and bars by the host.
    const behind=only==='behind';
    const show=id=>behind?id!=='floor':only==='all'||only===id;
    const ground=behind?read(n,'floor').frame:null;
    if(only!=='clean')scene.draw(n,show,(tile,x=0,y=0,id)=>{
      stamp(frame,tile,x,y);
      if(id&&o.trial?.plane)o.trial.plane(stats,id,tile,x,y,units);
    },units,stats,only,frame);
    stats.units=units.map(p=>({...disk(frame,p.x,p.y),hp:hp(frame,p)}));
    return {frame,units,stats,ground};
  }
  const marks=[...new Set([...scene.marks,scene.length-1])].filter(n=>n>=0&&n<scene.length).sort((a,b)=>a-b);
  return {read,marks,pose:scene.pose,stop:scene.stop,length:scene.length,tape:scene.tape};
}
