// Independent A-5 drawings. Coordinates are relative to the spawn point.
// All random numbers describe a persistent parcel, never a particular frame.
import {createFrame} from '../../upstream/src/core/fx.js';
import {hex} from '../../upstream/src/core/index.js';

export const width=264,height=256,cx=132;
export const ground={smoke:156,fire:128};
export const axes=['shape','motion','timing','shade','material','detail'];
const {min,max,sin,cos,abs,sqrt,floor,round,exp}=Math;
const clamp=x=>max(0,min(1,x));
function ease(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
function hash(seed,i){
  let v=Math.imul(seed+19,374761393)+Math.imul(i+137,668265263);
  v=Math.imul(v^(v>>>13),1274126177);
  return ((v^(v>>>16))>>>0)/4294967296;
}
const lattice=Float32Array.from({length:65536},(_,i)=>hash(29,i)*2-1);
function noise(x,y){
  const i=floor(x),j=floor(y),a=x-i,b=y-j;
  const u=a*a*(3-2*a),v=b*b*(3-2*b);
  const left=i&255,right=(i+1)&255,top=(j&255)<<8,bottom=((j+1)&255)<<8;
  return (lattice[left+top]*(1-u)+lattice[right+top]*u)*(1-v)
    +(lattice[left+bottom]*(1-u)+lattice[right+bottom]*u)*v;
}
const smokeInk=['#201e32','#302c45','#413c56','#554f6a','#6e6681','#8b8198','#aaa1b3','#cec5cc'].map(c=>hex(c));
const ashInk=['#231b2c','#392432','#53333a','#704044','#925447','#c87349','#ffae60','#ffe39c'].map(c=>hex(c));
export const fireInk=['#691831','#9f1f20','#dd3516','#ff6015','#ff8c19','#ffc440','#ffeb80','#fffacc','#ffffff'].map(c=>hex(c));
const [yellow,cream,white]=fireInk.slice(6).map(c=>c&0xffffff);
// Apply after cooling, before compositing sparks. Leave the alpha plane alone.
export function limitWhite(frame){
  const pixels=frame.color;
  for(let i=0;i<pixels.length;i++){
    const c=pixels[i],rgb=c&0xffffff;
    if((c>>>24)&&(rgb===cream||rgb===white))pixels[i]=(c&0xff000000)|yellow;
  }
}
function put(frame,i,c,a){
  const alpha=round(255*clamp(a));
  if(alpha===0)return;
  const prev=frame.color[i],old=prev>>>24;
  if(!old||alpha===255){frame.color[i]=c&0xffffff|alpha<<24;return}
  const left=old*(1-alpha/255),sum=left+alpha;
  const mix=s=>round((((c>>>s)&255)*alpha+((prev>>>s)&255)*left)/sum);
  frame.color[i]=mix(0)|(mix(8)<<8)|(mix(16)<<16)|(round(sum)<<24);
}

// x travel, lift, size, start, curl handedness, depth, break-up.
// Near shoulders open out under the tall column. Smaller rolls pass in
// front of its foot. The trajectories share a source but not a velocity.
const rolls=[
  [-33,16,8,2,-1,-1,.41],[31,21,10,3,1,-1,.51],
  [ 11,46,11,2,1,-1,.55],[-12,40,13,1,-1,-.7,.52],
  [  1,54,16,0,1,0,.62],[-21,20,13,1,-1,-.18,.51],
  [ 21,15,12,1,1,0,.44],[5,24,17,1,-1,.28,.62],
  [-10,17,12,3,1,.48,.6],[12,14,10,4,1,.73,.58],
  [ -1,11,10,5,-1,.91,.5],[-27,10,6,5,-1,.48,.42]
];
function plume(frame,seed,time,off,fire){
  const ink=fire?ashInk:smokeInk;
  // 'timing' is the original combined trial. The smoke-only comparisons
  // change one parameter at a time and keep the shared endpoint at 40.
  const stagger=off!=='timing'&&off!=='onset';
  const fastStart=off!=='timing'&&off!=='expansion';
  const motion=off!=='motion';
  // The legacy detail comparison removes both. Keep the fine texture
  // on the rolls and the thin curls leaving them independently testable.
  const grain=off!=='detail'&&off!=='grain';
  const wisps=off!=='detail'&&off!=='wisps'&&off!=='material';
  const sculpt=off!=='shape',vapour=off!=='material'&&off!=='dissolve';
  const scale=fire ? .84 : 1;
  if(time<=0||time>=40)return;
  for(const [id,[reach,up,size,delay,spin,depth,breakAt]] of rolls.entries()){
    const rand=j=>hash(seed,100*id+j);
    const start=stagger?delay:0;
    const t=(time-start)/(40-start);
    if(t<=0)continue;
    const phase=rand(1)*6.28;
    const spread=fastStart?1-exp(-6.2*t):t;
    const grow=fastStart?1-exp(-8*t):t;
    const release=ease(breakAt,1,t);
    const turn=phase+(motion?spin*t*3.5:0);
    const drift=motion?17*t*t+sin(turn)*t*6+spin*ease(.35,.94,t)*5:0;
    const x0=cx+scale*((reach+6*rand(2)-3)*spread+drift);
    const lift=motion?up*(.44*spread+.56*t)+ease(.32,1,t)*(9+rand(4)*25):up*spread;
    const radius=scale*size*(.91+.16*rand(3))*(.13+.91*grow)*(1+.2*release);
    const y0=ground[fire?'fire':'smoke']-scale*lift-radius*.39;
    const alpha=ease(0,.08,t)*(1-ease(breakAt-.05,1,t))*(fire ? .9 : .98);
    if(wisps&&id%3!==1)wisp(frame,x0,y0,radius,spin,t,turn,phase,ink,alpha,off);
    const radiusX=radius*(1.18-.2*grow),radiusY=radius*(.84+.18*grow);
    // Fold a second bank underneath the rolling crest. Work in parcel
    // coordinates so the smaller features turn and rise with the surface.
    const l=round(x0-radiusX*1.56),r=round(x0+radiusX*1.56);
    const top=round(y0-radiusY*1.56),bottom=round(y0+radiusY*1.56);
    const yaw=turn*.52;
    const key=rand(6)*100;
    for(let y=top;y<=bottom;y++)for(let x=l;x<=r;x++){
      const u=(x+.5-x0)/radiusX,v=(y+.5-y0)/radiusY;
      const d=u*u+v*v;
      if(d>2.35)continue;
      const aTurn=yaw+spin*max(0,1-d*.75)**2*(motion?1.2+2*t:1.2);
      const ct=cos(aTurn),st=sin(aTurn);
      const s=u*ct+v*st,h=v*ct-u*st;
      const wave=noise(1.65*s+key,1.65*h+id);
      const billow=noise(3*s+id+wave*.6,3*h+key);
      const fine=grain?noise(6*s+phase+wave,7*h+id+billow*.54):0;
      const bend=sculpt ? .29*wave+.14*billow : 0;
      // Keep the original surface relief for shading. Only coverage changes
      // in the contour trial. The older shape trial still flattens both.
      const relief=1-d+bend*1.75+.085*fine;
      const edge=off==='contour'?1-d+.085*fine:relief;
      if(edge<=0)continue;
      // A pocket opens along a moving crease, then tears outward into
      // wisps. Its edge is advected with the roll instead of screen noise.
      const lip=v+.24-.32*sin(3.7*u+turn)-.4*wave;
      const pocket=.54+.24*wave+.19*billow+.12*fine-.26*abs(lip);
      const shred=vapour?release*(1.28-.55*wave+.27*billow+.2*fine):0;
      const skin=min(edge-shred*.76,1.3*(1-release*(vapour ? .84 : 0))-pocket);
      if(skin<=0)continue;
      const a=alpha*(.55+.45*ease(0,.145,skin));
      const z=sqrt(max(0,relief));
      const face=-.41*u-.81*v+.32*z;
      const fold=sculpt ? .41*wave+.23*billow-.32*max(0,1-abs(lip)*4)*z : 0;
      const light=face+fold+.108*fine+.18*depth+min(.16,(up-26)*.014);
      let tone=floor(2.87+light*2.82);
      if(fire)tone+=1-floor(2*t);
      if(off==='shade')tone=3;
      put(frame,y*width+x,ink[min(7,max(0,tone))],a);
    }
  }
}

// Tapering curls peel off the shoulders. Follow an expanding spiral and
// draw its lit outer edge in the same direction as the parent roll.
function wisp(frame,x0,y0,r,spin,t,turn,phase,ink,alpha,off){
  const open=ease(.18,.88,t);
  const k=ease(.11,.63,t);
  if(!k)return;
  const x=x0+spin*r*(.64+open*.32),y=y0-r*(.55+open*(.55+.18*sin(phase)));
  const size=r*(.28+.34*k+.11*cos(phase));
  const count=Math.ceil(10*size);
  for(let i=0;i<count;i++){
    const u=i/count,a=1.93-(5.5+1.2*cos(phase))*u*k+.58*sin(turn);
    const dist=size*(1-.81*u);
    const X=x+spin*dist*cos(a)+size*.29*noise(turn,phase+u*5),Y=y+dist*sin(a)+r*.54*(1-u)**5;
    const w=k*size*(.54-.46*u)*(.79+.32*cos(phase+u*13)+.31*noise(phase,u*13+turn));
    const c=ink[off==='shade'?3:2+round(1.7*u+.82*cos(a+2))];
    for(let b=floor(Y-w);b<Y+w;b++)for(let j=floor(X-w);j<X+w;j++){
      if((j+.5-X)**2+(b+.5-Y)**2>w*w)continue;
      const index=b*width+j;
      if((frame.color[index]>>>24)<alpha*120)put(frame,index,c,.49*alpha);
    }
  }
}

// Ignition transfers heat to the base of the smoke. Shorter jets fold
// backwards first. The white centre peaks before the silhouette expands.
function burst(frame,n,seed,off,layer='all',contact=null){
  const timing=off!=='timing',detail=off!=='detail',flow=off!=='motion';
  const burn=off!=='material'&&off!=='flame-material';
  const pivot=ground.fire;
  if(n>7&&(layer==='all'||layer==='smoke'))plume(frame,seed,40*(n-7)/26,off,true);
  if(layer==='smoke')return;
  const showFire=layer!=='embers';
  const power=n<2 ? .15+.28*n : exp(-(n-2)/(timing?2.45:6.2));
  const flash=contact?.flash??(n<17?power:0);
  if(showFire&&flash){
    for(let y=-52;y<=52;y++)for(let x=-52;x<=52;x++){
      const k=flash*max(0,1-(x*x+y*y)/2704)**3;
      frame.light[(pivot+y)*width+cx+x]=round(k*245)|round(k*113)<<8|round(k*36)<<16;
    }
  }
  const t=n/21;
  if(showFire&&t<1){
    // The isolated timing comparison rejoins the original expansion at frame 8.
    const growth=off==='flame-timing'&&n<8 ? (1-exp(-8*.35))*n/8 : timing?1-exp(-(contact?.expansion??n)*.35):t;
    const size=(.13+.87*growth)*(1-.18*ease(.38,1,t));
    const drift=flow&&off!=='flame-motion'?t:0;
    const jets=Array.from({length:11},(_,i)=>{
      const angle=i*6.283/11+.32*hash(seed,i)+(flow ? .24*t*sin(i*3) : 0);
      return {x:sin(angle),y:-cos(angle),length:(.88+.56*hash(seed,i+20))*(i===0?1.22:1),
        spread:.28+.22*hash(seed,i+40)};
    });
    for(let y=-58;y<=49;y++)for(let x=-54;x<=54;x++){
      const X=x/(size*27),Y=(y+(flow?13*t*t:0))/(size*23);
      const radius=sqrt(X*X+Y*Y);
      if(radius>2.14)continue;
      const pocket=noise(2.4*X+seed,2.4*Y+3*drift);
      const flame=noise(5.2*X+seed+pocket,4*Y+6*drift);
      let depth=.84-radius+.12*pocket;
      // Clip only protruding tips. Keep the jets' shading inside the body.
      if(off==='flame-shape'&&depth+.096*pocket+.076*flame<0)continue;
      if(off!=='shape')for(const jet of jets){
        const run=(X*jet.x+Y*jet.y)/jet.length;
        if(run<=0||run>1)continue;
        const across=abs(X*jet.y-Y*jet.x+.17*pocket*run);
        depth=max(depth,min(jet.spread*(1-run**3)-across,1-run));
      }
      depth+=.096*pocket+(detail ? .076*flame : 0);
      if(depth<0)continue;
      const split=burn?ease(.3,1,t):0;
      const heat=noise(3.8*X+seed+pocket,3.8*Y+4*drift);
      const gap=.69+depth*.39+.44*pocket+.5*flame+.24*heat-split*1.64;
      if(gap<0)continue;
      // Freeze just the surface colour sample at expansion (frame 8).
      // The animated depth, edge and gap above still use the original clock.
      let tone=pocket,fine=flame,warmth=heat;
      if(off==='flame-flow'){
        const phase=8/21;
        tone=noise(2.4*X+seed,2.4*Y+3*phase);
        fine=noise(5.2*X+seed+tone,4*Y+6*phase);
        warmth=noise(3.8*X+seed+tone,3.8*Y+4*phase);
      }
      const value=1.2+min(.5,depth)*11+2*tone+(detail?1.38*fine:0)+flash*4-t*3.35
        +max(0,1-radius*1.62)*2.5+1.3*warmth;
      const i=(pivot+y)*width+cx+x;
      put(frame,i,fireInk[off==='shade'?4:min(8,max(0,floor(value)))],1-ease(.76,1,t));
    }
  }
  if(off==='burst-white')limitWhite(frame);
  // Embers follow ballistic arcs, never new random positions on each draw.
  if(detail&&(layer==='all'||layer==='embers'))for(let i=0;i<23;i++){
    const f=n-2-floor(hash(seed,i+80)*5),life=8+floor(14*hash(seed,i+150));
    if(f<0||f>=life)continue;
    const angle=i*2.4,v=2.5+3.4*hash(seed,i+204),age=f/life;
    const tail=round(1+(i%3===0?5:2)*(1-age)**2);
    for(let j=tail-1;j>=0;j--){
      const step=max(0,f-j*.18);
      const travel=flow?1-exp(-step*.14):step/life;
      const x=round(cx+13*travel*v*cos(angle));
      const y=round(pivot+10*travel*v*sin(angle)+(flow ? .065*step*step-step : 0));
      const c=fireInk[off==='shade'?4:max(0,round(7-6*age)-j)];
      put(frame,y*width+x,c,(1-age*age)*(1-j/tail));
    }
  }
}

// Use the same three passes for inspecting the original 34 frames and
// sampling actual flame positions for the aerial version.
export const fireLayers=['all','fire','smoke','embers'];
export {put,noise,ease,hash,smokeInk};
// Projectile contact starts with a finite radius. Only expansion and flash
// use the supplied clocks. Jet motion, sparks and the original passes keep n.
export function contactPass(n,seed,expansion,flash){
  const frame=createFrame(width,height,-cx,-ground.fire);
  burst(frame,n,seed,'','all',{expansion,flash});
  return frame;
}
const flameCuts=['flame-shape','flame-motion','flame-timing','flame-material','flame-flow'];
export function firePass(n,seed,layer,cut=''){
  if(!Number.isInteger(n)||n<0||n>=34||!Number.isInteger(seed)||!fireLayers.includes(layer))
    throw RangeError('Invalid fire layer');
  const earlyWhite=cut==='burst-white'&&n<8&&(layer==='all'||layer==='fire');
  if(cut!==''&&!earlyWhite&&(layer!=='fire'||!flameCuts.includes(cut)))throw RangeError('Invalid flame cut');
  const frame=createFrame(width,height,-cx,-ground.fire);
  burst(frame,n,seed,cut,layer);
  return frame;
}

const smokeCuts=['dissolve','contour','onset','expansion','grain','wisps'];
export const validCut=(key,off)=>axes.includes(off)||(key==='smoke'&&smokeCuts.includes(off));
export function paintStudy(key,n,seed,off=''){
  const end=key==='smoke'?41:key==='fire'?34:0;
  if(!Number.isInteger(n)||n<0||n>=end||!Number.isInteger(seed)||off!==''&&!validCut(key,off))
    throw RangeError('Invalid study sample');
  const frame=createFrame(width,height,-cx,-ground[key]);
  if(key==='smoke')plume(frame,seed,n,off,false);
  else burst(frame,n,seed,off);
  return frame;
}
