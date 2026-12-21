// Only the detached wake changes on cancel. Only the post-flash flame
// changes for the rapid-fire candidate. Old samples stay immutable.
import {createFrame,painterFor} from '../../upstream/src/core/fx.js';
import {firePass,width,height,cx,ground,fireInk,ease,noise,hash} from './study-paint.js';
import {combine,heatOf} from './fire-end.js';
import {secondEndingStudy,quickLife,cancelLife} from './fire-end-second.js';

const {round,hypot,min,max,abs,sin}=Math;
const cy=ground.fire,blank=()=>createFrame(width,height);
const ink=k=>fireInk[min(8,max(0,round(k)))];
const warmStart=7;

// Resolve each parcel in the moving tangent frame. At a corner it travels
// back along the polyline instead of crossing the inside of the bend.
function pathCoordinates(path){
  const segments=[];
  let length=0;
  for(let i=1;i<path.length;i++){
    const a=path[i-1],dx=path[i].x-a.x,dy=path[i].y-a.y,d=hypot(dx,dy);
    if(!d)continue;
    segments.push({x:a.x,y:a.y,u:dx/d,v:dy/d,start:length,d});
    length+=d;
  }
  function locate(x,y){
    let best=Infinity,coord;
    for(const s of segments){
      const a=x-s.x,b=y-s.y,along=a*s.u+b*s.v,across=b*s.u-a*s.v;
      const t=max(0,min(s.d,along)),dist=(t-along)**2+across*across;
      if(dist>=best)continue;
      best=dist;
      coord={along:s.start+t,across};
    }
    return coord;
  }
  function sample(d,offset){
    const s=segments.find(s=>d<=s.start+s.d)??segments.at(-1);
    const t=d-s.start;
    return {x:round(s.x+s.u*t-s.v*offset),y:round(s.y+s.v*t+s.u*offset)};
  }
  return {locate,sample};
}

function retrieve(wake,path,seed){
  const {locate,sample}=pathCoordinates(path);
  const cells=[];
  wake.color.forEach((c,i)=>{
    if(!c)return;
    const x=i%width-cx,y=Math.floor(i/width)-cy;
    cells.push({...locate(x,y),tone:heatOf(c),fold:noise(seed+x*.16,y*.23)});
  });
  const sign=hash(seed,3342)<.5?-1:1;
  return age=>{
    const frame=blank();
    if(age>=cancelLife)return frame;
    const length=[.75,.39,.12][age],breadth=[.69,.39,.14][age];
    for(const q of cells){
      const t=q.along/75;
      const bend=sign*sin(t*4.2+.72*age)*min(1,t*6);
      const d=q.along*length*(1+.13*q.fold);
      const offset=breadth*(q.across+4.3*bend+1.4*q.fold);
      const {x,y}=sample(d,offset);
      const i=(cy+y)*width+cx+x;
      // Keep a dim, moving edge outside the contracting core.
      const k=min(3-age,q.tone-.45-age*.75+q.fold-.9*t);
      if(k<-.75)continue;
      const c=ink(k);
      if(!frame.color[i]||heatOf(frame.color[i])<round(k))frame.color[i]=c;
    }
    return frame;
  };
}

// Start from the native A-5 branches. Burn through the hot centre and
// the approach side first. Retain the broken, lifted tips as red embers.
// Rank neighbouring folds instead of deleting all cool pixels on one tick.
function rapidFlame(seed,path,coherent=false){
  const base=firePass(warmStart,seed,'fire');
  const back=path[min(3,path.length-1)],len=hypot(back.x,back.y);
  const ux=back.x/len,uy=back.y/len,offset=hash(seed,3470)*100;
  const cells=[];
  base.color.forEach((c,i)=>{
    if(!c)return;
    const x=i%width-cx,y=Math.floor(i/width)-cy,r=hypot(x,y);
    const along=x*ux+y*uy,across=y*ux-x*uy;
    const curl=noise(offset+x*.105,y*.125);
    const fold=noise(x*.22+curl,offset+y*.23);
    const grain=noise(offset+x*.42,y*.41);
    const tone=heatOf(c);
    const centre=1-ease(7,21,r+2*fold);
    const approach=ease(-5,13,along)*(1-ease(7,20,abs(across+2*curl)));
    // Connected folds no longer lose pixels to rounding collisions. Keep
    // the extra coverage in the tips, away from the incoming projectile.
    const score=2.5*curl+1.8*fold+.54*grain+.17*tone-.052*r
      -(coherent?9:8)*centre-(coherent?4:3.7)*approach-.058*y;
    cells.push({x,y,tone,curl,fold,score});
  });
  cells.sort((a,b)=>a.score-b.score);
  for(let i=0;i<cells.length;i++){
    const t=(i+.5)/cells.length;
    cells[i].life=6.5+12.5*(1-(1-t)**(1/2.42));
  }
  return age=>{
    const f=blank(),dt=age-6;
    if(age<19){
      const p=painterFor(f).place(cx,cy);
      for(const q of cells){
        if(q.life<=age)continue;
        const t=dt/(q.life-6);
        // Two integer shears. Move a whole row, then lift a whole destination
        // column. No two texels can collide and no vacant cell is painted in.
        const drift=round((dt-1)*(coherent?.145*noise(offset,q.y*.075):.15*q.fold+.10*q.curl));
        const curl=coherent?.21*noise(offset+(q.x+drift)*.087,.5):.28*q.curl;
        const lift=round((dt-1)*(.42+curl));
        const k=min(7.4-.58*dt,q.tone+.36-.29*dt-1.8*t*t);
        p.px(q.x+drift,q.y-lift,ink(k));
      }
      if(age<=11){
        const source=firePass(age,seed,'fire'),k=1-ease(7,12,age);
        for(let i=0;i<f.light.length;i++){
          const c=source.light[i];
          if(c)f.light[i]=round((c&255)*k)|(round((c>>>8&255)*k)<<8)|(round((c>>>16&255)*k)<<16);
        }
      }
    }
    // Keep the original flying sparks on their own clock, without adding
    // the smoke-bound central flecks back on top of the next projectile.
    const sparks=firePass(age,seed,'embers');
    if(age>18){
      const opacity=1-ease(18,quickLife,age);
      sparks.color.forEach((c,i)=>{
        if(c)sparks.color[i]=(c&0xffffff)|(round((c>>>24)*opacity)<<24);
      });
    }
    return combine(f,sparks);
  };
}

export function thirdEndingStudy(seed=53,path='normal',orb='flow',input){
  const second=secondEndingStudy(seed,path,orb,input);
  const {stop,states,length}=second;
  const track=states.cancel[stop].sample.path;
  let retreat,rapid,coherentFlame;
  function readThird(n,reason='hit',layer='all'){
    if(!Number.isInteger(n)||n<0||n>=length||!['hit','expire','cancel'].includes(reason)||
      !['all','wake','effect'].includes(layer))throw RangeError('Invalid third ending sample');
    const age=n-stop;
    if(reason==='expire'||age<0)return second.readSecond(n,reason,layer);
    if(reason==='cancel'){
      if(layer==='effect')return second.readSecond(n,reason,'effect');
      if(age>=cancelLife)return blank();
      retreat??=retrieve(second.readSecond(stop,'cancel','wake'),track,seed);
      const tail=retreat(age);
      return layer==='wake'?tail:combine(tail,second.readSecond(n,'cancel','effect'));
    }
    if(age<warmStart||layer==='wake')return second.readSecond(n,'hit',layer,true);
    if(age>=quickLife)return blank();
    rapid??=rapidFlame(seed,track);
    const tail=layer==='all'?second.readSecond(n,'hit','wake'):null;
    return combine(tail,rapid(age));
  }
  // Keep readThird available as the uncorrected study, including its wake.
  function readRapid(n,layer='all'){
    if(!Number.isInteger(n)||n<0||n>=length||!['all','wake','effect'].includes(layer))
      throw RangeError('Invalid rapid impact sample');
    const age=n-stop;
    if(age<warmStart)return readThird(n,'hit',layer);
    if(age>=quickLife)return blank();
    const tail=layer==='effect'?null:second.read(n,'hit','wake','columns');
    if(layer==='wake')return tail;
    coherentFlame??=rapidFlame(seed,track,true);
    return combine(tail,coherentFlame(age));
  }
  return {...second,readThird,readRapid};
}
