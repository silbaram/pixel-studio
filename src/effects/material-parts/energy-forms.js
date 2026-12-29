// The first look at fields of energy: one that is pressed together, one that takes a blow, one that
// turns and one that rises. The dark ball of the implosion was a flat grey disc, the guard a net of
// one tone, the flying disc a white cog that a bright ground swallowed, and what rises off the pad
// were even hoops. Each drawing here shows the surface as bent: folds run along it, one side is lit,
// and it comes apart where it is weak. When a thing starts, how large it is, how long it lasts and
// all light are the original's, and none of it uses the dice.
//
// Exported with the complete effect as text, so the drawings only use their arguments.

// The ball that falls in on itself. Folds wind from its edge toward the middle, wide apart at first.
// As it is pressed they turn further, lie closer and light up.
export function createFoldedVoid(){
  const {atan2,ceil,floor,hypot,max,min,sin,PI}=Math,TAU=PI*2,part=x=>x-floor(x);
  return (p,C,white,r,k)=>{
    const W=ceil(r),press=k*k,count=9;
    for(let j=-W;j<W;j++)for(let i=-W;i<W;i++){
      const x=i+.5,y=j+.5,d=hypot(x,y)/r;
      if(d>1)continue;
      const g=atan2(y,x),deep=1-d;
      // A fold starts at the edge and bends round the more the nearer it is to the middle.
      const at=count*(g/TAU)+(1.1+1.5*press)*deep**1.35*1.6+press*2.2+.12*sin(3*g+1),f=part(at),n=((floor(at)%count)+count)%count;
      const long=.5+.3*part(n*.618+.2)+.12*press,wide=(.2+.16*part(n*.37+.5)+.12*k)*max(0,1-deep/long)**.75;
      const lit=.62-.38*(x*.5+y*.86)/(hypot(x,y)||1);
      if(d>.12&&f<wide){
        const e=f/wide;
        p.px(x,y,e<.3?lit+press*.35>.8?C[4]:C[3]:e<.68?C[2]:C[1]);
        continue;
      }
      // Between the folds the field is dark, and darkest just behind one.
      p.blend(x,y,f>.82?C[0]:C[1],min(.92,(d>.94?.62:.5)+.36*k));
    }
    return true;
  };
}

// The guard. One cell of its near or far side: `s` holds where it is on the dome. The plates are lit
// like a ball, the blow presses a narrow bright front over them with a dark hollow behind it, and a
// plate that goes shrinks to its middle.
export function createBentShell(){
  const {max,min}=Math;
  return (p,C,white,x,y,s)=>{
    const {back,q,u,v,z,fa,fb,d,t,gone,fade}=s,edge=min(fa,1-fa,fb,1-fb);
    if(back){
      // It shows through more once the plates in front of it go.
      if(edge<.11)p.blend(x,y,C[3],(.3+.5*min(1,max(0,t*5-2.3)))*fade);
      return true;
    }
    // Before it goes a plate draws in from its seams.
    const left=min(1,max(0,(gone-t)/.12)),out=q>.955;
    if(!out&&edge<(1-left)*.27)return true;
    let front=0,hollow=0;
    for(const [from,power] of [[0,1],[.13,.62]]){
      const k=t-from;
      if(k<0||k>.5)continue;
      const e=(.1+k*3.4-d)/(.06+.035*power),live=power*(1-k/.5);
      if(e>=0&&e<2)front=max(front,live*(e<1?1:.6));
      else if(e>=2&&e<5)hollow=max(hollow,live*(1-(e-2)/3.6));
    }
    const struck=t<.05&&d<.44;
    // How the light falls on the bend: from above and in front, so the lower back is in shade.
    const lit=.5*v+.42*u+.2*z-.5*hollow;
    if(out)p.dot(x,y,front>.5||struck?white:v>.4?C[6]:C[5],fade);
    else if(struck)p.dot(x,y,d<.26?white:d<.36?C[6]:C[5],fade);
    else if(front>.14)p.dot(x,y,front>.58?white:front>.32?C[6]:C[5],fade);
    else if(edge<(left<1?(1-left)*.27+.1:.085))p.dot(x,y,left<1?lit>.45?C[6]:C[2]:hollow>.3?C[1]:lit>.6?C[6]:lit>.4?C[5]:C[4],fade);
    else p.blend(x,y,hollow>.3?C[2]:q>.84||lit>.6?C[4]:lit>.36?C[3]:C[2],fade*(q>.84?.85:.68));
    return true;
  };
}

// The flying disc. Hooked blades with one white edge in front and a dark back, and three arms that
// wind out of the hub into them with dark gaps between, so a still shows which way it turns.
export function createWoundDisc(){
  const {atan2,floor,hypot,sin,PI}=Math,TAU=PI*2,part=x=>x-floor(x);
  return (p,C,white,R,teeth,rot)=>{
    const seg=TAU/teeth;
    p.shade(-R-6,-R-6,R+6,R+6,(x,y)=>{
      const r=hypot(x,y),g=atan2(y,x);
      if(r<1.9)return white;
      if(r<3.2)return C[1];
      if(r<=R-.2){
        const arm=sin(3*(g-rot)-r*.62);
        return arm>.72?C[5]:arm>.3?C[4]:arm>-.12?C[3]:arm>-.5?C[2]:C[1];
      }
      const ph=part((g-rot)/seg-(r-R)*.05),h=.6+4*ph**1.5;
      if(r-R<h)return ph>.88?white:ph>.7?C[5]:ph>.45?C[4]:C[3];
      // The dark back of the blade in front and the edge that holds the shape on a bright ground.
      if(r-R<h+1.05||ph<.16&&r-R<4.4)return C[1];
    });
    return true;
  };
}

// What rises off the pad: not a hoop but a veil of light that hangs from it, wound round the column.
// Its upper edge is bright and sways, below it slanted strands thin out, and it tears as it climbs.
// The far side is thin and dim.
export function createRisenVeil(){
  const {ceil,cos,floor,max,min,round,sin,PI}=Math,TAU=PI*2,part=x=>x-floor(x);
  return (p,C,white,i,k,y,rx,ry,glint,near,ground)=>{
    const n=ceil(rx*7),cells=new Map(),torn=max(0,k-.6)*1.25;
    for(let j=0;j<n;j++){
      const g=j/n*TAU,s=sin(g);
      if(s>=0!==near)continue;
      const w=g-glint,f=.5+.27*cos(w)+.15*sin(3*w+i*1.7)+.08*sin(7*w+i*2.9);
      if(f<torn)continue;
      const x=cos(g)*rx,X=floor(x),Y=floor(y+s*ry-1.5*sin(2*g+i*1.3)*min(1,k*6)),long=round((3+11*f)*(near?1:.5)*(1-k)**.6*min(1,k*8+.2)),hot=cos(w)>.95&&k<.8;
      for(let m=0;m<=long;m++){
        const v=Y+m,e=m/(long+1);
        if(v>ground+s*ry)break;
        // The strands lean the way the veil turns, and every other one ends early.
        const strand=part(x*.25+m*.17);
        if(m>1+f*2.4&&(strand>.5||e>.7&&strand>.25))continue;
        const color=!near?m?C[2]:k<.5?C[4]:C[3]:m===0?hot||k<.1?white:k<.65?C[6]:C[5]:e<.22?C[5]:e<.66?C[4]:C[3];
        const key=X+','+v,old=cells.get(key);
        if(!old||m<old[1])cells.set(key,[color,m,X,v]);
      }
    }
    for(const [color,,X,v] of cells.values())p.px(X+.5,v+.5,color);
    return true;
  };
}

// Where the four effects draw these things: the layer, the name under which it is offered and the
// lines, as in ice-chips.js. The light beside them stays where it is.
export const energyCalls={
  'explosions/implosion#solid':['solid','fold',[
    ['          p.disc(0, 0, vr, VOID, 0.35 + 0.35 * k);','          if (!OFFER(C, WHITE, vr, k)) p.disc(0, 0, vr, VOID, 0.35 + 0.35 * k);']]],
  'impacts/shield-block#dome':['dome','shell',[
    ['        if (back) {','        if (OFFER(C, WHITE, x, y, { back, q, u, v, z, fa, fb, d, t, gone, fade })) { if (!back && ((x * 7 + y * 3) & 15) === 0) p.light(x, y, C[4], 0.15 + 0.5 * hit); continue; } if (back) {']]],
  'projectiles/energy-disc#paint':['paint','disc',[
    ['  p.shade(-R - 5, -R - 5, R + 5, R + 5, (x, y) => {','  if (!OFFER(C, WHITE, R, N, rot)) p.shade(-R - 5, -R - 5, R + 5, R + 5, (x, y) => {']]],
  'scifi/teleporter-pad#pixels':['pixels','veil',[
    ['    for (let j = 0, n = Math.ceil(rx * 7); j < n; j++) {','    for (let j = 0, n = OFFER(C, WHITE, i, k, y, rx, ry, glint, near, PY) ? 0 : Math.ceil(rx * 7); j < n; j++) {']]]
};
