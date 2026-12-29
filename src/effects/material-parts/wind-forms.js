// The first look at the wind: the dust at the foot of the tornado and the cloud on top of it, the
// air that sweeps round the feet in the leaf storm, and the bands of the blizzard. The dust was a
// heap of clear discs, the cloud a pile of equal rings, the air at the feet hardly to be seen, and
// the bands fell apart into dots where they go wide. Where things are, when they come and which way
// they turn is the original's, and so is all light.
//
// Exported with the complete effect as text, so the drawings only use their arguments.

// Dust that is dragged round by the wind. The puffs of the original keep their places, their size
// and their time, but each is drawn out along the way it has come, and all of them together are one
// torn sheet with its light from the upper left. `look` holds the numbers of the original.
export function createSweptDust(cycle,rng,look){
  const {ceil,floor,cos,sin,max,min,PI}=Math,part=x=>x-floor(x),dice=(x,y)=>part(sin(x*127.1+y*311.7)*43758.5453);
  const noise=(x,y)=>{const i=floor(x),j=floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v),top=dice(i,j)+(dice(i+1,j)-dice(i,j))*a,low=dice(i,j+1)+(dice(i+1,j+1)-dice(i,j+1))*a;return (top+(low-top)*b)*2-1;};
  const {count,life,turn,near,wide,lift,rise,flat,size,grow,steps,thick}=look,W=112,H=64,L=-56,T=-46;
  return (p,D,cx,t,seed,back)=>{
    const F=new Float32Array(W*H),N=new Float32Array(W*H),x0=floor(cx);
    cycle(t,look.loop,count,seed,g=>g.range(life[0],life[1]),(age,whole,R,i)=>{
      const from=R.range(0,2*PI),speed=R.range(turn[0],turn[1]),a=R.range(near[0],near[1]),up=R.range(rise[0],rise[1]),s0=R.range(size[0],size[1]);
      // The last of a puff is torn, not thin.
      const old=age/whole,strong=min(1,old*6)*min(1,(1-old)*4),n=10;
      for(let j=0;j<n;j++){
        const then=age-j*look.trail;
        if(then<0)break;
        const k=then/whole,th=from+speed*then,sn=sin(th);
        if(sn>0===back)continue;
        const r=wide[0]+wide[1]*a+k*(wide[2]*a+wide[3]),q=1-j/n,s=s0*look.full*(.6+grow*k)*(.4+.6*q),x=cx+r*cos(th)-x0,y=-lift-k*up+r*flat*sn,rx=s*1.2,ry=s*look.high;
        for(let Y=max(T,floor(y-ry));Y<=min(T+H-1,ceil(y+ry));Y++)for(let X=max(L,floor(x-rx));X<=min(L+W-1,ceil(x+rx));X++){
          const u=(X+.5-x)/rx,v=(Y+.5-y)/ry,d=1-u*u-v*v;
          if(d<=0)continue;
          // Torn along the way it goes, and more so the older it is.
          const torn=noise((X-x)*look.long+i*7.3+j*.4,(Y-y)*.7+i*3.1),here=d*(.4+.6*q)*strong-look.tear*(look.fresh+old)*max(0,torn+.3),at=(Y-T)*W+X-L;
          if(here>F[at]){F[at]=here;N[at]=torn;}
        }
      }
    });
    // Under the puffs the air itself, in arcs that lie flat on the floor: long ones and short ones in turns.
    for(let j=0;j<(look.arcs??0);j++){
      const R=rng(seed+9,j),r=R.range(12,24),from=R.range(0,2*PI)+6*PI*t/look.loop,long=R.range(.5,1)*(j%2?1.1:2.1);
      for(let s=0;s<long;s+=.4/r){
        const th=from-s,sn=sin(th),k=s/long;
        if(sn>0===back||k>.6&&dice(floor(s*r/3),j)<(k-.6)*1.8)continue;
        const X=floor(cx+r*(1+k*.12)*cos(th))-x0,Y=floor(.5+r*.2*sn),n=j%2||k>.5||k<.06?1:2;
        for(let i=0;i<n;i++)F[(Y-i-T)*W+X-L]=max(F[(Y-i-T)*W+X-L],.75-i*.15-k*.2);
      }
    }
    const at=(X,Y)=>X<L||Y<T||X>=L+W||Y>=T+H?0:F[(Y-T)*W+X-L];
    for(let Y=T;Y<T+H;Y++)for(let X=L;X<L+W;X++){
      const v=at(X,Y);
      if(v<thick)continue;
      const open=at(X,Y-1)<thick,under=at(X,Y+1)<thick,slope=at(X+1,Y+1)+at(X,Y+2)-at(X-1,Y-1)-at(X,Y-2);
      // Its grain goes with the puff: lines that are lighter and darker the way it is dragged.
      const grain=N[(Y-T)*W+X-L],step=open&&under?1:open?slope>.55?3:2:under?slope<-.3?0:1:slope>.3-grain*look.grain?2:slope>-.3-grain*look.grain?1:0;
      p.px(X+x0,Y,D[steps[back?1:0][step]]);
    }
    return true;
  };
}

// The cloud on top of the tornado: two long arms that wind in to the eye, a few shorter ones round
// them, rags at the rim, and a collar below that hands it on to the funnel. An arm is thick behind
// its head and runs out in a tail, and has heads of cloud of its own that ride along with it.
export function createCoiledCloud(rng,mix){
  const {abs,ceil,floor,cos,sin,max,min,PI,round}=Math,TAU=2*PI,part=x=>x-floor(x),dice=(x,y)=>part(sin(x*127.1+y*311.7)*43758.5453);
  const noise=(x,y)=>{const i=floor(x),j=floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v),top=dice(i,j)+(dice(i+1,j)-dice(i,j))*a,low=dice(i,j+1)+(dice(i+1,j+1)-dice(i,j+1))*a;return (top+(low-top)*b)*2-1;};
  // How many, turns in a loop, how long, how far from the middle at the head and at the tail, how
  // thick, how high, and how much darker.
  const kinds=[[2,1,[4.2,5],.5,1.04,[10,12.5],[0,2],0],[2,1,[2.4,3.2],.8,1.12,[6,8],[-4,0],0],[3,2,[.9,1.5],1.02,1.2,[2,3],[-2,5],0],[3,2,[2.4,3.2],.5,.8,[4,6],[7,10],1]];
  return (p,C,g,t,seed,back,flash)=>{
    const {FH,ax,rad}=g,cx=ax(1),r=rad(1),y0=-FH-3,reach=ceil(r*1.25)+2,w=reach*2+1,top=-30,h=52,Z=new Float32Array(w*h).fill(-1e4),S=new Int8Array(w*h).fill(-1),L=-reach,mid=floor(cx),off=floor(y0),low=y0-off;
    const set=(X,Y,z,step)=>{if(X<L||X>reach||Y<top||Y>=top+h)return;const i=(Y-top)*w+X-L;if(z>=Z[i]){Z[i]=z;S[i]=step;}};
    if(back){
      // The eye, dark, with the air winding down into it.
      const rx=r*.84,ry=rx*.26;
      for(let Y=floor(-ry);Y<=ry+1;Y++)for(let X=floor(-rx);X<=rx;X++){
        const u=(X+.5)/rx,v=(Y+.5)/ry,d=u*u+v*v;
        if(d>1)continue;
        const wind=part((Math.atan2(v,u)-TAU*t)/TAU*2+Math.sqrt(d)*1.6);
        set(X,Y+1,-999,wind<.2&&d>.12?9:8);
      }
    }
    let own=0;
    for(const [count,turns,long,head,tail,thick,high,dark] of kinds)for(let j=0;j<count;j++){
      const R=rng(seed,60+own++),span=R.range(long[0],long[1]),T0=R.range(thick[0],thick[1]),lift=R.range(high[0],high[1]),from=(j+R.range(-.22,.22))/count*TAU+own*1.7+TAU*turns*t/2,me=own*13.7;
      for(let s=0;s<=span;s+=.45/r){
        const th=from-s,sn=sin(th);
        if(sn>0===back)continue;
        const k=s/span,rr=r*(head+(tail-head)*k**.8)*(1+.05*noise(s*1.3,me)),lump=noise(s*2.6+me,me*.7),wave=noise(s*.9,me+5)*1.4;
        let thickness=T0*min(1,k*7+.25)*(1-k)**.75*(1+.42*lump);
        if(k>.55&&noise(s*4.3,me+9)>1.25-k)thickness*=.35;
        const n=round(thickness);
        if(n<1)continue;
        const x=rr*cos(th)+cx-mid,y=low+lift+wave-(1-rr/(r*1.15))*4+rr*.28*sn,head_=y-n*(.6+.25*lump),lit=cos(th)<.25,X=floor(x);
        for(let i=0;i<n;i++){
          const v=i/n,streak=noise(s*6+me,i*.55+me);
          let step=i===0?lit?6:5:v<.34?lit?5:4:v<.66?lit?4:3:i===n-1&&n>2?1:2;
          if(step>1&&i&&streak>.42)step++;else if(step>2&&streak<-.46)step--;
          set(X,floor(head_)+i,rr*sn-dark*30,max(1,step-(back?1:0)-dark));
        }
      }
    }
    // The flash comes from inside: what is turned up catches most of it, and the undersides stay dark.
    const bright=step=>mix(C[step],C[7],flash*(step>4?.6:step>3?.45:step>2?.25:.1));
    for(let Y=0;Y<h;Y++)for(let X=0;X<w;X++){
      const step=S[Y*w+X];
      // The eye lets a little of what is behind it through, as in the original, and lights up most.
      if(step>7)p.blend(X+L+mid,Y+top+off,mix(C[step-7],C[7],flash*.45),.7);
      else if(step>=0)p.px(X+L+mid,Y+top+off,bright(step));
    }
    return true;
  };
}

// The bands of the blizzard, on the ways of the original. They are drawn without gaps however wide
// they go; every third is a strong one with a shaded underside, the others are thin, and they run
// out in a tail that breaks up instead of a line of dots.
export function createLongGusts(cycle){
  const {floor,cos,sin,max,min,PI}=Math,part=x=>x-floor(x),dice=(x,y)=>part(sin(x*127.1+y*311.7)*43758.5453);
  return (p,C,t,H,seed,front,radius,axis)=>{
    const ph=t/2;
    cycle(t,2,58,seed,g=>g.range(.5,.9),(age,life,r,i)=>{
      const h0=r.range(2,H),w=r.range(8,12)*(1.45-h0/H),th=r.range(0,2*PI)+age*w,k=age/life,L=r.range(.7,1.5),strong=i%3===0;
      const shown=min(1,age/.08)*(k>.7?(1-k)/.3:1),long=L*(strong?1.15:.95);
      for(let s=0;s<=long*shown;){
        const a=th-s,sn=sin(a),h=min(H+4,h0+age*16-s/.07*.25),R=radius(min(h,H),H)*(1+min(.3,max(0,h-H*.84)*.03)),u=s/long;
        s+=.45/R;
        if(sn>=0!==front)continue;
        const x=floor(axis(min(h,H),H,ph)+cos(a)*R),y=floor(-h+sn*R*.24);
        // The tail breaks up into pieces that stay with the band.
        if(u>.6&&dice(floor(s*R/3),i)<(u-.6)*1.9)continue;
        if(front){
          p.px(x,y,u<.18?C[7]:u<.5?C[6]:C[5]);
          if(strong&&u>.03&&u<.72)p.px(x,y+1,u<.4?C[3]:C[2]);
        }else p.px(x,y,u<.3?C[5]:u<.6?C[4]:C[3]);
      }
    });
    return true;
  };
}

// The numbers of the two dusts. `wide` is how far a puff stands from the middle: at first, at first
// times its own number, and what it gains of each. `steps` are its colours in front and behind:
// under, middle, light, and the edge on top.
export const draggedLooks={
  'nature/tornado#solid':{loop:2,count:40,life:[.7,1.3],turn:[5,9],near:[14,28],wide:[4,0,1,0],lift:1.5,rise:[4,16],flat:.3,size:[3,6],grow:.8,full:1,long:.1,high:.85,fresh:.16,tear:1.1,grain:.6,trail:.022,steps:[[1,2,3,3],[1,1,2,2]],thick:.12},
  'nature/leaf-storm#swirl':{loop:2.4,count:14,life:[.6,1.1],turn:[6,9],near:[10,22],wide:[0,1,0,8],lift:1,rise:[2,8],flat:.25,size:[2,3.5],grow:1,full:.85,long:.15,high:.5,fresh:.3,tear:.7,grain:.5,trail:.018,arcs:6,steps:[[2,3,3,4],[2,2,3,3]],thick:.24}
};

// Where the three effects draw these things: the layer, the name under which it is offered and the
// lines, as in ice-chips.js.
const before=(line,offer)=>[line,line.match(/^ */)[0]+offer+line.trimStart()];
export const windCalls={
  'nature/tornado#solid':['solid','dust',[
    ['  const cx0 = g.ax(0);','  const cx0 = g.ax(0), dust = OFFER(D, g.ax(0), t, seed, back);'],
    before('    p.disc(x, y + s * 0.2, s, D[back ? 1 : 2], a);','if (!dust) '),
    before('    p.disc(x - s * 0.2, y - s * 0.3, s * 0.55, D[back ? 2 : 3], a * 0.8);','if (!dust) ')
  ]],
  'nature/tornado#crown':['crown','cloud',[
    before('  crown(p, C, g, t, o.seed * 7 + 2, true, f);','if (!OFFER(C, g, t, o.seed * 7 + 2, true, f)) '),
    before('  crown(p, C, g, t, o.seed * 7 + 2, false, f);','if (!OFFER(C, g, t, o.seed * 7 + 2, false, f)) ')
  ]],
  'nature/leaf-storm#swirl':['swirl','eddy',[
    before('  swirl(p, C, L, t, o.seed * 3 + 1, true);','if (!OFFER(C, 0, t, o.seed * 3 + 1, true)) '),
    before('  swirl(p, C, L, t, o.seed * 3 + 1, false);','if (!OFFER(C, 0, t, o.seed * 3 + 1, false)) ')
  ]],
  'ice/blizzard-vortex#streaks':['streaks','gusts',[
    before('  streaks(p, C, t, o, false);','if (!OFFER(C, t, H, o.seed + 9, false, radius, axis)) '),
    before('  streaks(p, C, t, o, true);','if (!OFFER(C, t, H, o.seed + 9, true, radius, axis)) ')
  ]]
};
