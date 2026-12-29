// The approved ground smoke for the editor and its exports. The reference
// values are in pixel-style.js. This function is embedded once per compiled
// project, closed over those values, so a saved layer needs no editor module.
// At the default settings every pixel equals the study drawing it came from
// (tools/material-research/study-paint.js, checked by ground-smoke.test.mjs).
export function createGroundSmoke({ink,swatch,clock,expansion,rolls,keep,limits}){
  const {min,max,sin,cos,abs,sqrt,floor,round,exp}=Math;
  const clamp=x=>max(0,min(1,x));
  const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
  const within=(value,[low,high])=>max(low,min(high,value));
  function hash(seed,i){
    let v=Math.imul(seed+19,374761393)+Math.imul(i+137,668265263);
    v=Math.imul(v^(v>>>13),1274126177);
    return ((v^(v>>>16))>>>0)/4294967296;
  }
  // One fixed grain for every seed. It moves with each roll, not the screen.
  const lattice=Float32Array.from({length:65536},(_,i)=>hash(29,i)*2-1);
  function noise(x,y){
    const i=floor(x),j=floor(y),a=x-i,b=y-j;
    const u=a*a*(3-2*a),v=b*b*(3-2*b);
    const left=i&255,right=(i+1)&255,top=(j&255)<<8,bottom=((j+1)&255)<<8;
    return (lattice[left+top]*(1-u)+lattice[right+top]*u)*(1-v)
      +(lattice[left+bottom]*(1-u)+lattice[right+bottom]*u)*v;
  }
  // Local canvas with the foot in the middle. Rolls overlap here first, then
  // each finished pixel reaches the stage once.
  const size=256,half=128;
  const pixels=new Uint32Array(size*size);
  let left,top,right,bottom;
  function put(x,y,c,a,most=256){
    const alpha=round(255*clamp(a));
    if(alpha===0||x<0||y<0||x>=size||y>=size)return;
    const i=y*size+x,prev=pixels[i],old=prev>>>24;
    if(old>=most)return;
    if(x<left)left=x;
    if(x>right)right=x;
    if(y<top)top=y;
    if(y>bottom)bottom=y;
    if(!old||alpha===255){pixels[i]=c|alpha<<24;return;}
    const under=old*(1-alpha/255),sum=under+alpha;
    const mix=s=>round((((c>>>s)&255)*alpha+((prev>>>s)&255)*under)/sum);
    pixels[i]=mix(0)|(mix(8)<<8)|(mix(16)<<16)|(round(sum)<<24);
  }
  // The chosen colour replaces the swatch tone. Darker tones scale with it and
  // lighter ones move towards the accent. The order never reverses, and the
  // default pair returns the eight reference inks unchanged.
  function palette(c,accent){
    return ink.map((tone,i)=>{
      let out=0;
      for(const s of [0,8,16]){
        const from=ink[swatch]>>>s&255,to=tone>>>s&255,own=c>>>s&255;
        const light=max(own,accent>>>s&255);
        out|=round(i<=swatch?own*to/from:own+(light-own)*(to-from)/(255-from))<<s;
      }
      return out;
    });
  }

  // Tapering curls peel off the shoulders. Follow an expanding spiral and
  // draw its lit outer edge in the same direction as the parent roll.
  function wisp(x0,y0,r,spin,t,turn,phase,tones,alpha){
    const open=ease(.18,.88,t),k=ease(.11,.63,t);
    if(!k)return;
    const x=x0+spin*r*(.64+open*.32),y=y0-r*(.55+open*(.55+.18*sin(phase)));
    const reach=r*(.28+.34*k+.11*cos(phase)),count=Math.ceil(10*reach);
    for(let i=0;i<count;i++){
      const u=i/count,a=1.93-(5.5+1.2*cos(phase))*u*k+.58*sin(turn);
      const dist=reach*(1-.81*u);
      const X=x+spin*dist*cos(a)+reach*.29*noise(turn,phase+u*5),Y=y+dist*sin(a)+r*.54*(1-u)**5;
      const w=k*reach*(.54-.46*u)*(.79+.32*cos(phase+u*13)+.31*noise(phase,u*13+turn));
      const c=tones[2+round(1.7*u+.82*cos(a+2))];
      for(let b=floor(Y-w);b<Y+w;b++)for(let j=floor(X-w);j<X+w;j++){
        if((j+.5-X)**2+(b+.5-Y)**2<=w*w)put(j,b,c,.49*alpha,alpha*120);
      }
    }
  }
  function roll(id,time,seed,tones,o){
    const [reach,up,girth,delay,spin,depth,breakAt]=rolls[id];
    const rand=j=>hash(seed,100*id+j);
    const t=(time-delay)/(clock.end-delay);
    if(t<=0)return;
    const phase=rand(1)*6.28;
    const spread=1-exp(-expansion.reach*t),grow=1-exp(-expansion.radius*t);
    const release=ease(breakAt,1,t);
    const turn=phase+spin*t*3.5;
    const drift=17*t*t+sin(turn)*t*6+spin*ease(.35,.94,t)*5;
    // Controls below add nothing at their defaults. Wind and sway act on the
    // height already gained, so the foot stays where the skill placed it.
    const lift=o.rise*(up*(.44*spread+.56*t)+ease(.32,1,t)*(9+rand(4)*25));
    const aloft=min(1,lift/48);
    const x0=half+o.spread*(reach+6*rand(2)-3)*spread+drift
      +aloft*(o.drift*t+o.turbulence*sin(phase+7*t));
    const start=expansion.start*(1+(o.startSize-1)*(1-grow));
    const radius=girth*(.91+.16*rand(3))*(start+.91*grow)*(1+.2*release);
    const y0=half-lift-radius*.39;
    const alpha=ease(0,.08,t)*(1-ease(breakAt-.05,1,t))*.98;
    if(id%3!==1)wisp(x0,y0,radius,spin,t,turn,phase,tones,alpha);
    const radiusX=radius*(1.18-.2*grow),radiusY=radius*(.84+.18*grow);
    // Fold a second bank underneath the rolling crest. Work in parcel
    // coordinates so the smaller features turn and rise with the surface.
    const l=round(x0-radiusX*1.56),r=round(x0+radiusX*1.56);
    const head=round(y0-radiusY*1.56),base=round(y0+radiusY*1.56);
    const yaw=turn*.52,key=rand(6)*100;
    for(let y=head;y<=base;y++)for(let x=l;x<=r;x++){
      const u=(x+.5-x0)/radiusX,v=(y+.5-y0)/radiusY;
      const d=u*u+v*v;
      if(d>2.35)continue;
      const curl=yaw+spin*max(0,1-d*.75)**2*(1.2+2*t);
      const ct=cos(curl),st=sin(curl);
      const s=u*ct+v*st,h=v*ct-u*st;
      const wave=noise(1.65*s+key,1.65*h+id);
      const billow=noise(3*s+id+wave*.6,3*h+key);
      const fine=noise(6*s+phase+wave,7*h+id+billow*.54);
      const bend=.29*wave+.14*billow;
      const relief=1-d+bend*1.75+.085*fine;
      if(relief<=0)continue;
      // A pocket opens along a moving crease, then tears outward into
      // wisps. Its edge is advected with the roll instead of screen noise.
      const lip=v+.24-.32*sin(3.7*u+turn)-.4*wave;
      const pocket=.54+.24*wave+.19*billow+.12*fine-.26*abs(lip);
      const shred=release*(1.28-.55*wave+.27*billow+.2*fine);
      const skin=min(relief-shred*.76,1.3*(1-release*.84)-pocket);
      if(skin<=0)continue;
      const z=sqrt(max(0,relief));
      const face=-.41*u-.81*v+.32*z;
      const fold=.41*wave+.23*billow-.32*max(0,1-abs(lip)*4)*z;
      const light=face+fold+.108*fine+.18*depth+min(.16,(up-26)*.014);
      const tone=min(7,max(0,floor(2.87+light*2.82)));
      put(x,y,tones[tone],alpha*(.55+.45*ease(0,.145,skin)));
    }
  }

  return function paint(p,{o,q,seed,c,accent}){
    // 1.35 seconds is 40.5 study frames. Remove the division error so that an
    // unchanged layer samples the same whole frames as the study.
    const time=round(q*clock.duration*clock.fps*100/o.lifetime*1e6)/1e6;
    if(time<=0||time>=clock.end||!o.opacity)return;
    // The editor offers these ranges. Older or hand-edited documents can still
    // hold any value the material accepts, so keep the drawing inside as well.
    const count=round(within(o.count,limits.count)),tones=palette(c,accent);
    const settings={rise:within(o.rise,limits.rise)/40,spread:within(o.spread,limits.spread)/100,
      drift:within(o.drift,limits.drift),turbulence:within(o.turbulence,limits.turbulence),
      startSize:within(o.startSize,limits.startSize)/5};
    pixels.fill(0);
    left=top=size;right=bottom=-1;
    // Back to front. Fewer rolls drop the small ones first, not the last drawn.
    for(let id=0;id<rolls.length;id++)if(keep.indexOf(id)<count)roll(id,time,seed,tones,settings);
    if(right<0)return;
    p.each(left-half,top-half,right+1-half,bottom+1-half,(x,y,sx,sy)=>{
      const u=floor(x)+half,v=floor(y)+half;
      if(u<0||v<0||u>=size||v>=size)return;
      const pixel=pixels[v*size+u];
      // The half step keeps the packed alpha from rounding down by one.
      if(pixel)p.blendPx(sx,sy,pixel,((pixel>>>24)+(o.opacity===1?.5:0))/255*o.opacity);
    });
  };
}
