// The second look at the ice: the air behind the ice lance, in two layers, the edges of the large
// pieces of the shattered block and the vapour around the frozen body. The frost a lance leaves was
// one smooth bar of light that did not move, and both vapours pale discs that a bright background
// swallowed. The pieces of the block were white wire. When things come, where they are and how long they live is the
// original's, and so is all light.
//
// Exported with the complete effect as text, so the drawings only use their arguments.

// The wake: strands of frost that run back from the shaft, solid behind it and torn into streaks
// further on. They start at the same place as the original and reach as far. `ph` is where in the
// loop it is, and every wave goes by a whole number of times in one, so the end meets the start.
export function createLanceWake(){
  const {abs,floor,max,min,sin,PI}=Math,part=x=>x-floor(x),smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
  // Height over the axis, thickness, length as a share of the whole, waves over the length and in
  // one loop, where they start, and the step of its colour.
  const strands=[[-4,1.05,.4,3.1,4,.15,4],[-2.1,1.35,.7,2.4,3,.55,5],[0,1.6,1,1.6,2,.05,5],[2,1.35,.62,2.4,3,.8,3],[3.7,1.1,.36,3.1,4,.4,2]];
  return (p,C,L,ph)=>{
    p.each(-L-100,-12,-L+4,12,(x,y,sx,sy)=>{
      const u=(-L+4-x)/104,mid=1.6*u*sin((u*1.6-ph*2)*2*PI),v=y-mid,front=smooth(-.01,.05,u);
      let step=0,near=0;
      for(const [at,thick,far,waves,runs,from,colour] of strands){
        const w=u/far;
        if(w>=1)continue;
        // A knot runs back along it, full in front and pointed behind.
        const q=part(u*waves-ph*runs+from),knot=smooth(0,.06,q)*(1-q)**.7,torn=smooth(.2,.75,w);
        const half=thick*(1-w)**.4*(1-torn+torn*knot*1.3)*front,off=abs(v-at*(1-.45*w));
        if(off>=half)continue;
        const inner=1-off/half,tone=colour-(w>.7?1:0)+(q<.14&&w<.75&&inner>.4?1:0);
        if(inner>near){near=inner;step=max(2,min(6,tone));}
      }
      // Right behind the shaft they are one body.
      if(!step&&u<.2&&abs(v)<3.8*(1-u/.2)**.5*front)step=v<0?4:2;
      if(step)p.blendPx(sx,sy,C[step],1-.35*smooth(.4,1,u));
    });
    return true;
  };
}

// The vapour: what peels off the shaft hangs on a thread towards the lance and rolls up at its far
// end, first closed, then open. `k` is how much of its life is over, `rad` the size of the original
// and `own` a number of its own.
export function createLanceMist(){
  const {abs,atan2,floor,hypot,max,min,PI}=Math,part=x=>x-floor(x),smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
  return (p,C,x,y,k,rad,own)=>{
    const side=y<0?-1:1,share=n=>part(own*(n+1)*61.803),come=min(1,.45+k*5),gone=smooth(.4,1,k);
    const head=max(1.1,rad*(.74+.16*share(0))),long=head*(2.1+1.3*share(1))*(1-.5*gone),X=floor(x),Y=floor(y),tall=floor(head)+1;
    for(let j=-tall;j<=tall;j++)for(let i=-floor(head*1.22)-1;i<=floor(long)+1;i++){
      // `v` counts away from the axis of the lance. The roll goes from the thread over the outer
      // side and the far end back in below, and gets thinner on its way.
      const u=i/head/1.22,v=j*side/head/.84,r=hypot(u,v),way=part((PI*2-atan2(v,u))/(2*PI)+.08);
      const line=1-.34*way,wide=(.62-.34*gone)*(1-.55*way)*(1-smooth(.62,.86,way+.3*gone)),roll=abs(r-line+wide*.5)/max(.01,wide);
      const s=i/long,thread=s>=0&&s<1?abs(j*side-head*(.62-.5*s*s))/(head*.34*(1-s)+.3):9;
      const lit=-j*.85-i*.3,c=lit>head*.4?6:lit>-head*.1?5:lit>-head*.55?4:3;
      if(min(roll*2,thread,k<.3&&head<3.2?r:9)<1)p.blend(X+i+.5,Y+j+.5,C[c],come*(.8-.5*gone));
      // Between the turns it is thin air, and that is gone first.
      else if(r<line)p.blend(X+i+.5,Y+j+.5,C[max(3,c-1)],come*.42*(1-smooth(.35,.85,k)));
    }
    return true;
  };
}

// The vapour around the frozen body. In the original it is pale discs that hang in the air. Cold air
// is heavy: what sets out near the floor creeps along it, low and thicker in front, and what comes
// out higher up sinks to its side and joins that. It all lies behind the one in the middle. `haze` is
// the light the original gives around each, which stays. Returns what is drawn as it was.
export function createFootChill(drawMasses,birth,{VAPOUR,mix,smooth}){
  const {abs,max,min,sign}=Math,part=x=>x-Math.floor(x);
  return (p,list,haze,C)=>{
    const low=[],falling=[];
    for(const q of list){
      if(q.k!==VAPOUR||q.delay>0)continue;
      const from=birth(q),age=q.max-q.life,o=age/q.max,k=1-o,e=part(q.seed*1.37),e2=part(q.seed*5.11),e3=part(q.seed*11.9),own=q.size*(.6+o*.9);
      p.glow(q.x,q.y,own*1.8,haze,.16*k);
      // From here on the disc of the original is too thin for a single cell, and it ends with that.
      if(k**1.3*.45<.004)continue;
      const side=sign(from.vx)||1,come=min(1,.45+age*10)*min(1,k*9),out=smooth(.25,1,o);
      const tones=[q.col,C[5],mix(C[5],C[4],.55),C[4],mix(C[4],C[3],.6)],body={spin:side,turn:e3*6+side*age*(1+e2),key:part(q.seed*3.3)*40,swirl:1.5-.5*o,rough:1+.5*o,tones};
      if(from.y<-7){
        // It gives way at once, sinks and spreads to its side, and lies on the floor by half its life.
        const fall=smooth(0,.55,o),rx=own*(.95+1.1*fall),ry=own*(.9-.12*fall),x=q.x+side*own*1.7*fall,y=min(-ry*.7,q.y*(1-.96*fall));
        falling.push({...body,x:x-side*rx*.55,y:min(-ry*.5,y-ry*.75*(1-.6*fall)),rx:rx*.7,ry:ry*.8,tilt:side*.5*(1-fall),key:body.key+9,a:.5*come*k**.6,release:.1+.75*out,shade:-.05});
        falling.push({...body,x,y,rx,ry,tilt:side*.35*(1-fall),a:.74*come*k**.55,release:.05+.55*out,shade:.2});
        continue;
      }
      // A flat sheet behind and a small roll in front of it, both on the floor.
      const far=min(26,abs(q.x-from.x)),tall=max(1.4,own*(.78+.28*e)),rx=own*(1.35+.45*e2);
      low.push({...body,x:q.x-side*far*.45,y:-tall*.42,rx:rx+far*.5,ry:tall*.62,tilt:0,key:body.key+17,rough:1.3,a:.55*come*k**.7,release:.12+.6*out,shade:.5});
      low.push({...body,x:q.x,y:-tall*.8,rx,ry:tall,tilt:side*.1,a:.8*come*k**.6,release:.05+.5*out,shade:.1});
    }
    drawMasses(p,[...falling,...low],{veil:.6,bias:.55});
    return list.filter(q=>q.k!==VAPOUR);
  };
}

// The edges of the pieces of the block. The original draws the ones that face the light and all of
// a piece that stands on its edge white. Here an edge takes its colour from the face it belongs to,
// a step or two lighter towards the light and dark away from it, white is left to one corner, and a
// piece on its edge is a thin slab with a side in the shade. `draw` is the painter of the pieces,
// which goes on drawing their faces, and `whole` the picture it draws on.
export function createBlockPieces(draw){
  const silent=()=>{},{abs,cos,hypot,max,min,round}=Math;
  return (p,panes,C,whole)=>{
    for(const q of panes.list){
      // Its face first, as the original does it, one piece after the other.
      p.line=silent;
      draw.call(Object.assign(Object.create(panes),{list:[q]}),whole,C);
      delete p.line;
      const pts=panes.corners(q),n=pts.length,a=min(1,q.life/.35),face=abs(cos(q.f)),own=max(1,min(6,round(1+q.tone*5*(.6+.4*face))));
      let cx=0,cy=0,far=[pts[0],pts[1],0];
      for(const [x,y] of pts){cx+=x/n;cy+=y/n;}
      for(const s of pts)for(const e of pts){const d=hypot(e[0]-s[0],e[1]-s[1]);if(d>far[2])far=[s,e,d];}
      const [[ax,ay],[bx,by],long]=far,ux=(bx-ax)/(long||1),uy=(by-ay)/(long||1);
      const across=pts.map(([x,y])=>(x-ax)*uy-(y-ay)*ux),wide=max(...across)-min(...across);
      if(face<.25||wide<2.4){
        // Seen on its edge: a lit row, a white tip at its upper end and the side in the shade, which
        // runs out before the tip, so it is a splinter and not a stick.
        const flat=abs(ux)>abs(uy),up=flat&&max(ay,by)>-1.5?-1:0,[[tx,ty],[lx,ly]]=ay<by?[[ax,ay],[bx,by]]:[[bx,by],[ax,ay]],to=s=>[lx+(tx-lx)*s,ly+(ty-ly)*s+up];
        const [mx,my]=to(.62),[sx,sy]=to(max(0,1-1.4/(long||1)));
        p.line(lx+(flat?0:1),ly+up+(flat?1:0),mx+(flat?0:1),my+(flat?1:0),C[max(1,own-2)],a);
        p.line(lx,ly+up,mx,my,C[min(5,own)],a);
        p.line(mx,my,tx,ty+up,C[min(6,own+1)],a);
        if(long>4)p.line(sx,sy,tx,ty+up,C[7],a);
        continue;
      }
      const joined=q.max-q.life<.04,edges=pts.map(([x0,y0],i)=>{
        const [x1,y1]=pts[(i+1)%n];
        let nx=y1-y0,ny=x0-x1;
        if(nx*((x0+x1)/2-cx)+ny*((y0+y1)/2-cy)<0){nx=-nx;ny=-ny;}
        const l=hypot(nx,ny)||1;
        return {at:[x0,y0,x1,y1],l,lit:(-nx*.55-ny*.84)/l};
      }).sort((s,e)=>s.lit-e.lit);
      for(const {at,l,lit} of edges){
        const dark=lit<=-.2;
        if(!dark&&(joined||lit<=.35&&l<5))continue;
        p.line(...at,C[dark?max(1,own-(lit<-.7?3:2)):min(7,own+(lit>.35?2:1))],a);
      }
      // One glint, where the brightest edge starts.
      const {at:[x0,y0,x1,y1],l,lit}=edges[n-1];
      if(!joined&&lit>.35&&l>3){
        const [gx,gy,hx,hy]=y0<y1?[x0,y0,x1,y1]:[x1,y1,x0,y0],s=min(1,2/l);
        p.line(gx,gy,gx+(hx-gx)*s,gy+(hy-gy)*s,C[7],a);
      }
    }
    return true;
  };
}

// Where the two effects draw these things: the layer, the name under which it is offered and the
// lines, as in ice-chips.js. The lights of the wake come cell by cell on the lines around its
// colour and stay. The number of a wisp is taken from its own dice after all others.
const before=(line,offer)=>[line,line.match(/^ */)[0]+offer+line.trimStart()];
export const airCalls={
  'ice/ice-lance#wake':['wake','strands',[
    before('  p.each(-L - 100, -12, -L + 4, 12, (x, y, sx, sy) => {','const strands = OFFER(C, L, ph);\n  '),
    before('    p.blendPx(sx, sy, v < 0.25 && u < 0.4 ? C[6] : v < 0.6 ? C[5] : C[4], a * 0.7);','if (!strands) ')
  ]],
  'ice/ice-lance#mist':['mist','wisps',[before('    p.disc(x, y, rad, k < 0.3 ? C[6] : C[5], (d) => a * (1 - d * d));','if (!OFFER(C, x, y, k, rad, r.next())) ')]],
  'ice/ice-shatter#line':['line','pieces',[before('      panes.draw(p, C);','if (!OFFER(panes, C, p)) ')]]
};
