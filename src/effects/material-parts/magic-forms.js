// The first look at magic that gathers, turns and is let go. The rings that closed on the charged
// hand were even outlines, the orbits of the orb dotted ellipses, the bolts balls without a front,
// and the waves of the mana burst and of the magic circle circles of one width. Each drawing here
// has a head and a tail instead, so a still says which way it goes. When a thing starts, the way it
// takes, how long it lasts and all light are the original's, and none of it uses the dice.
//
// Exported with the complete effect as text, so the drawings only use their arguments.

// Strands that wind into the hand. The tail of each is where its head has been, so it follows the
// fall of the ring: slow and wide apart at first, tight round the ball when it lands.
export function createGatheredStrands(){
  const {ceil,cos,floor,max,min,sin,PI}=Math,TAU=PI*2,part=x=>x-floor(x),dice=(x,y)=>part(sin(x*127.1+y*311.7)*43758.5453);
  return (p,C,white,x,y,rr,sy,rot,q,k)=>{
    const c=cos(rot),s=sin(rot),at=(g,r)=>{const u=cos(g)*r,v=sin(g)*r*sy;return [x+u*c-v*s,y+u*s+v*c];};
    // The light is the ring's.
    const n=ceil(rr*TAU*1.4),a=min(1,q*3);
    for(let j=0;j<n;j+=10){const [u,v]=at(j/n*TAU,rr);if(v<=-.5)p.glow(u,v,5,C[5],.12*a);}
    const count=sy===1?3:4,far=v=>rr+22*(q*q-max(0,v)**2),turn=v=>v>0?.35*v+2.9*v**1.7:.35*v;
    for(let i=0;i<count;i++){
      const start=(i+dice(k+1,i+3)*.55)/count*TAU+k*.8,long=(.44+.2*dice(k+1,i+7))*(1-.25*q)*(sy===1?1:1.3),wide=(i?2.1:2.9)+.5*dice(k+1,i+11)+(sy===1?0:.8),cells=new Map(),steps=90;
      for(let j=steps;j>=0;j--){
        const u=j/steps,v=q-long*u,g=start+turn(v)-(q<.5?u*(.5-q)*1.5:0),r=far(v);
        // Thick a little behind the tip, and thin to where it came from.
        const w=max(1,wide*min(1,.35+u*7)*(1-u)**.6*(.66+.45*q));
        // The far end comes apart into single cells.
        if(u>.78&&part(j*.23+i*.4)<(u-.78)*3.2)continue;
        for(let d=0;d<w;d+=.7){
          const [X,Y]=at(g,r+d);
          if(Y>-.5)continue;
          const hot=d>=1.3?u<.5?C[4]:C[3]:u<.1+.12*q?q>.45?white:C[6]:u<.3?d<.7?C[6]:C[5]:u<.66?C[5]:C[4];
          cells.set(floor(X)+','+floor(Y),[X,Y,hot]);
        }
      }
      for(const [X,Y,color] of cells.values())p.px(X,Y,color);
    }
    return true;
  };
}

// The two orbits. Each bead draws a long tail along its ring that thins out and cools, thicker where
// it comes round the front, and dark along its lower edge there so it stands off the orb. Behind
// the orb it is one dim row.
export function createOrbitTrails(){
  const {ceil,cos,floor,max,sign,sin,PI}=Math,TAU=PI*2,part=x=>x-floor(x);
  return (p,C,white,{ph,cx,cy},R,near)=>{
    const rot=R.rot+.12*sin(ph*TAU+R.c),c=cos(rot),s=sin(rot),way=sign(R.turn),cells=new Map(),edge=new Map();
    const at=g=>{const u=cos(g)*R.r,v=sin(g)*R.r*R.sy;return [cx+u*c-v*s,cy+u*s+v*c];};
    const key=(x,y)=>floor(x)+','+floor(y);
    for(let b=0;b<R.beads;b++){
      const head=ph*TAU*R.turn+b*TAU/R.beads,long=TAU/R.beads*(b%2?.58:.8),steps=ceil(long*R.r*1.8);
      for(let j=steps;j>=0;j--){
        const u=j/steps,g=head-way*u*long,z=sin(g);
        if(z>0!==near||u>.7&&part(j*.17+b*.3)<(u-.7)*2.6)continue;
        const [x,y]=at(g),w=near?(1.1+2*(1-u)**1.4)*(.62+.38*z):1;
        const color=near?u<.05?white:u<.24?C[6]:u<.62?C[5]:C[4]:u<.08?C[6]:u<.4?C[5]:u<.75?C[4]:C[3];
        cells.set(key(x,y),[x,y,color]);
        if(w>1.6)cells.set(key(x,y+1),[x,y+1,u<.12?C[6]:u<.45?C[5]:C[4]]);
        if(w>2.3)cells.set(key(x,y-1),[x,y-1,u<.16?white:C[6]]);
        if(near&&u<.8)edge.set(key(x,y+(w>1.6?2:1)),[x,y+(w>1.6?2:1),C[2]]);
      }
      const [x,y]=at(head);
      if(sin(head)>0===near)p.glow(x,y,near?7:5,C[6],near?.5:.25);
    }
    for(const [k,[x,y,color]] of edge)if(!cells.has(k))p.px(x,y,color);
    for(const [x,y,color] of cells.values())p.px(x,y,color);
    return true;
  };
}

// The head of a bolt: a point in front, a hot heart behind it and two wisps that wind back round
// its ribbon, turning as the four rays of the original did. A dark edge keeps it to be seen in its own light.
export function createPointedBolt(){
  const {abs,cos,floor,hypot,max,sin,PI}=Math,part=x=>x-floor(x);
  return (p,C,white,b,t)=>{
    const l=hypot(b.vx,b.vy)||1,ux=b.vx/l,uy=b.vy/l,X=floor(b.x),Y=floor(b.y),cells=new Map(),edge=new Map(),spin=t*24+b.tw;
    const half=v=>v>1?3.5*max(0,1-(v-1)/6.4)**.8:3.5*max(0,1-(1-v)/7.6)**.7;
    const put=(m,i,j,color)=>m.set(i+','+j,[i,j,color]);
    for(let j=-10;j<=10;j++)for(let i=-10;i<=10;i++){
      const v=i*ux+j*uy,d=abs(j*ux-i*uy),h=half(v);
      if(v>7.4||v<-6.6||d>h)continue;
      const e=d/(h||1);
      put(cells,i,j,v>-2.6&&d<h*.42+.2?white:e<.72&&v>-4?C[6]:v>0?C[5]:C[4]);
    }
    for(const [i,j] of cells.values())for(const [a,d] of [[1,0],[-1,0],[0,1],[0,-1]])if(!cells.has((i+a)+','+(j+d)))put(edge,i+a,j+d,C[2]);
    // The two wisps, half a turn apart. They pass behind the head and come round in front of it.
    for(const side of [0,PI])for(let u=0;u<=1;u+=.05){
      const a=spin+side-u*2.8,z=cos(a),v=-1-u*8.5,d=sin(a)*(2.9+1.2*sin(u*PI)),i=floor(v*ux-d*uy+.5),j=floor(v*uy+d*ux+.5);
      if(z<-.1&&abs(d)<half(v)+.8||u>.75&&part(u*50*.3)<.35)continue;
      put(cells,i,j,z>.1?u<.4?C[6]:C[5]:u<.5?C[4]:C[3]);
    }
    for(const m of [edge,cells])for(const [i,j,color] of m.values())p.px(X+i+.5,Y+j+.5,color);
    p.glow(b.x,b.y,24,C[5],.6);
    p.glow(b.x,b.y,7,white,.4);
    return true;
  };
}

// A wave that is let go. It is strong in some directions and weak in others, has its brightest row in
// front and trails back toward the middle, and tears into fewer and shorter pieces as it cools
// instead of fading out all round. `heat` runs from 0 to 1 over its life. With `inward` it closes
// and trails outward. Nothing of it is drawn below `floor`.
export function createTornPulse(){
  const {abs,atan2,ceil,floor,hypot,max,min,sin}=Math;
  return (p,C,white,x,y,r,w,heat,salt,inward,ground)=>{
    const small=r<16,[m,n,o]=small?[2,3,5]:[3,5,11],force=g=>.5+.27*sin(m*g+salt*1.7)+.18*sin(n*g+salt*2.9+1)+.1*sin(o*g+salt*4.1);
    const W=ceil(r+w*2.6+3),X=floor(x),Y=floor(y),way=inward?-1:1,torn=max(0,heat*1.02-.24)*(small?.62:.8);
    for(let j=-W;j<=W;j++)for(let i=-W;i<=W;i++){
      const u=i+.5+X-x,v=j+.5+Y-y,d=hypot(u,v);
      if(abs(d-r)>w*2.6+2||Y+j>=ground)continue;
      const g=atan2(v,u),f=force(g);
      if(f<torn)continue;
      const body=max(small?1:1.25,w*(.35+1.35*f)*min(1,(f-torn)*5+.35)),back=(r+(f-.5)*w*.5-d)*way;
      // Tongues reach back from the strong places.
      const tongue=f>.55&&!small?max(0,sin(29*g+salt*3+sin(5*g)*2))*w*1.5*(1-heat*.5)*(f-.4):0;
      if(back<0||back>=body+tongue+1)continue;
      const e=back/body,step=(back<1?heat<.2?0:heat<.72?1:2:e<.5?heat<.12?0:heat<.55?1:2:e<1?heat<.4?2:3:4);
      p.px(X+i+.5,Y+j+.5,[white,C[6],C[5],C[4],C[3]][min(4,step)]);
    }
    return true;
  };
}

// The wave that runs out over the floor when the circle goes off. Its crests are low and all lean to
// one side, so it runs round as it spreads. It tears where it is weak and falls back into the floor.
export function createFloorSurge(){
  const {ceil,cos,floor,max,min,round,sin,PI}=Math,TAU=PI*2,part=x=>x-floor(x);
  return (p,C,white,r,sy,w,q,far,late)=>{
    const salt=late?4.3:1.1,n=ceil(r*TAU*1.5),torn=max(0,q-.28)*.86,cells=new Map();
    for(let j=0;j<n;j++){
      const g=j/n*TAU,s=sin(g);
      if(s<0!==far)continue;
      const f=.5+.25*sin(3*g+salt)+.17*sin(7*g+salt*2.7)+.08*sin(13*g+salt*5);
      if(f<torn)continue;
      const X=floor(cos(g)*r),Y=floor(s*r*sy),lick=part(8*g/TAU+salt+.22*sin(3*g+salt)-q*.9)**2.6,tall=max(1,round((w*(.1+.62*f)+w*1.15*lick)*(1-q)**.7*(far?.7:1)*min(1,(f-torn)*6+.4)));
      for(let k=-1;k<tall;k++){
        const e=k/tall;
        cells.set(X+','+(Y-k),k<0?C[3]:e<.34?q<.2?white:C[6]:e<.7?q<.2?C[6]:C[5]:C[4]);
      }
    }
    for(const [k,color] of cells){const [X,Y]=k.split(',').map(Number);p.px(X+.5,Y+.5,color);}
    return true;
  };
}

// Where the five effects draw these things: the layer, the name under which it is offered and the
// lines, as in ice-chips.js. Where a line draws light as well the new drawing does the same calls.
const before=(line,offer)=>[line,line.match(/^ */)[0]+offer+line.trimStart()];
const orbit=near=>['  for (const R of RINGS) ring(p, C, s, R, '+near+');','  for (const R of RINGS) if (!OFFER(C, WHITE, s, R, '+near+')) ring(p, C, s, R, '+near+');'];
export const magicCalls={
  'arcane/spell-charge#ring-at':['ring-at','strands',[before('      ringAt(p, C, x, y, rr, shape[0], shape[1], q);','if (!OFFER(C, WHITE, x, y, rr, shape[0], shape[1], q, k)) ')]],
  'arcane/arcane-orb#ring':['ring','orbits',[orbit(false),orbit(true)]],
  'arcane/arcane-missiles#head':['head','bolt',[['      for (const b of bolts) if (b.on && b.hit < 0) head(p, b);','      for (const b of bolts) if (b.on && b.hit < 0 && !OFFER(C, WHITE, b, t)) head(p, b);']]],
  'arcane/mana-burst#ring':['ring','pulse',[
    ['        if (q > 0 && q < 1) p.ring(0, CY, r + 2 + 16 * (1 - ease.outCubic(q)), 1, q > 0.6 ? WHITE : C[6], 1 - q * 0.5);','        if (q > 0 && q < 1 && !OFFER(C, WHITE, 0, CY, r + 2 + 16 * (1 - ease.outCubic(q)), 1.6, 0.3 - q * 0.3, 2, true, 0)) p.ring(0, CY, r + 2 + 16 * (1 - ease.outCubic(q)), 1, q > 0.6 ? WHITE : C[6], 1 - q * 0.5);'],
    before('          p.ring(0, CY, 4 + 62 * e, Math.max(1, 5 * (1 - q)), q < 0.2 ? WHITE : C[6], (v, ang) => (CY + Math.sin(ang) * (4 + 62 * e) > 0 ? 0 : 1.2 - q));','if (!OFFER(C, WHITE, 0, CY, 4 + 62 * e, Math.max(1, 5 * (1 - q)), q, 1, false, 1)) '),
    before('          p.ring(0, CY, 2 + 38 * ease.outCubic(Math.min(1, q * 1.4)), Math.max(1, 2 * (1 - q)), C[5], (v, ang) => (CY + Math.sin(ang) * 40 > 0 ? 0 : 1 - q));','if (!OFFER(C, WHITE, 0, CY, 2 + 38 * ease.outCubic(Math.min(1, q * 1.4)), Math.max(1, 2 * (1 - q)), 0.35 + 0.65 * q, 3, false, 1)) '),
    before('        p.ring(q.x, q.y, 2 + 11 * ease.outCubic(k), Math.max(1, 2 * (1 - k)), k < 0.3 ? WHITE : C[6], 1.15 - k);','if (!OFFER(C, WHITE, q.x, q.y, 2 + 11 * ease.outCubic(k), Math.max(1, 2 * (1 - k)), k, q.t * 9, false, 1e3)) ')
  ]],
  'arcane/magic-circle-cast#pixels':['pixels','surge',[before('      band(p, 0, 0, r0 + (r1 - r0) * ease.outCubic(k), SY, Math.max(1, th * (1 - k)), 1.15 - k, [C[3], C[5], C[6], WHITE], (g) => Math.sin(g) < 0 === far, k < 0.2);','if (!OFFER(C, WHITE, r0 + (r1 - r0) * ease.outCubic(k), SY, th, k, far, d > 0)) ')]]
};
