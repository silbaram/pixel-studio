// Second drawings of five that were looked at once and not confirmed. The dust at the foot of the
// tornado hid the funnel and lay there in lumps, the cloud on top of it let the bright background
// through between its arms, the clods of the dirt explosion were gone too soon where they had landed,
// the white hearts of the bolts ran together, and the wave of the magic circle was too white at first
// and stood up like steps at the ends of its crests. What was good about the first ones stays: which
// way they are drawn out, wind in, crumble, point and lean. Where things are, when they come, which
// way they go and all light is the original's, and none of it uses the dice.
//
// Exported with the complete effect as text, so the drawings only use their arguments.

// Dust that is dragged round by the wind, close to the floor. Each puff is drawn out along the way it
// has come. High up and in front of the funnel, `gap` cells to each side of it, the sheet is thin and
// lets through what is behind it; only where it is thick is it closed. Its colours follow the grain of
// the drag, not the shape of a lump. `look` holds the numbers of the original.
export function createSkimmedDust(cycle,rng,look){
  const {abs,ceil,floor,cos,sin,max,min,PI}=Math,part=x=>x-floor(x),dice=(x,y)=>part(sin(x*127.1+y*311.7)*43758.5453);
  const noise=(x,y)=>{const i=floor(x),j=floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v),top=dice(i,j)+(dice(i+1,j)-dice(i,j))*a,low=dice(i,j+1)+(dice(i+1,j+1)-dice(i,j+1))*a;return (top+(low-top)*b)*2-1;};
  const {count,life,turn,near,wide,lift,rise,flat,size,grow}=look,W=112,H=64,L=-56,T=-46;
  return (p,D,cx,t,seed,back)=>{
    const F=new Float32Array(W*H),N=new Float32Array(W*H),x0=floor(cx);
    cycle(t,look.loop,count,seed,g=>g.range(life[0],life[1]),(age,whole,R,i)=>{
      const from=R.range(0,2*PI),speed=R.range(turn[0],turn[1]),a=R.range(near[0],near[1]),up=R.range(rise[0],rise[1]),s0=R.range(size[0],size[1]);
      // The last of a puff is torn, not thin.
      const old=age/whole,strong=min(1,old*6)*min(1,(1-old)*4),n=12;
      for(let j=0;j<n;j++){
        const then=age-j*look.trail;
        if(then<0)break;
        const k=then/whole,th=from+speed*then,sn=sin(th);
        if(sn>0===back)continue;
        const r=wide+k*a,q=1-j/n,s=s0*(.6+grow*k)*(.35+.65*q),x=cx+r*cos(th)-x0,y=-lift-k*up+r*flat*sn,rx=s*1.35,ry=s*look.high;
        for(let Y=max(T,floor(y-ry));Y<=min(T+H-1,ceil(y+ry));Y++)for(let X=max(L,floor(x-rx));X<=min(L+W-1,ceil(x+rx));X++){
          const u=(X+.5-x)/rx,v=(Y+.5-y)/ry,d=1-u*u-v*v;
          if(d<=0)continue;
          const torn=noise((X-x)*look.long+i*7.3+j*.4,(Y-y)*.95+i*3.1),here=d*(.4+.6*q)*strong-look.tear*(look.fresh+old)*max(0,torn+.3),at=(Y-T)*W+X-L;
          if(here>F[at]){F[at]=here;N[at]=torn;}
        }
      }
    });
    // How much is left of it: less the higher it is, and least right in front of the funnel.
    const left=(X,Y)=>{
      if(X<L||Y<T||X>=L+W||Y>=T+H)return 0;
      const v=F[(Y-T)*W+X-L],high=max(0,-Y-look.low),mid=back?0:max(0,1-abs(X+.5-cx+x0)/look.gap)*min(1,max(0,-Y-1)/4);
      return v-high*look.thin-mid*look.open;
    };
    for(let Y=T;Y<T+H;Y++)for(let X=L;X<L+W;X++){
      const v=left(X,Y);
      if(v<look.thick)continue;
      const grain=N[(Y-T)*W+X-L],over=left(X,Y-1)<look.thick,under=left(X,Y+1)<look.thick;
      // Lines that are lighter and darker the way it is dragged. Only its lowest row is dark.
      const step=under&&!over?1:over?3:grain<-.35?3:grain<.05?2:1;
      const color=D[look.steps[back?1:0][step]];
      if(v<look.solid)p.blend(X+x0,Y,color,over||under?look.veil*.8:look.veil);
      else p.px(X+x0,Y,color);
    }
    return true;
  };
}
// The numbers of the dust. `steps` are its colours in front and behind.
export const skimmedLook={loop:2,count:40,life:[.7,1.3],turn:[5,9],near:[14,28],wide:4,lift:1.5,rise:[4,16],flat:.3,size:[3,6],grow:.8,long:.085,high:.62,fresh:.16,tear:1.15,trail:.024,low:5,thin:.022,gap:11,open:.44,thick:.1,solid:.42,veil:.62,steps:[[1,2,2,3],[1,1,2,2]]};

// The cloud on top of the tornado: two long arms that wind in to the eye, a few shorter ones round
// them, rags at the rim, and a collar below that hands it on to the funnel. Between the arms lies a
// lower sheet of dark cloud that turns with them, so the lid is closed on a bright background too.
// Only the heads of the arms have a white edge.
export function createClosedCloud(rng,mix){
  const {ceil,floor,cos,sin,max,min,PI,round,atan2,sqrt}=Math,TAU=2*PI,part=x=>x-floor(x),dice=(x,y)=>part(sin(x*127.1+y*311.7)*43758.5453);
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
        const wind=part((atan2(v,u)-TAU*t)/TAU*2+sqrt(d)*1.6);
        set(X,Y+1,-999,wind<.2&&d>.12?9:8);
      }
    }
    // The sheet between the arms. It is torn at the rim and lies in turns that wind in as they do.
    const wide=r*1.06,flat=.28;
    for(let Y=floor(-wide*flat)-1;Y<=wide*flat+3;Y++)for(let X=floor(-wide);X<=wide;X++){
      const u=(X+.5+mid-cx)/wide,v=(Y+.5-low)/(wide*flat),d=sqrt(u*u+v*v);
      if(d>1||d<.5||v>0===back)continue;
      const a=atan2(v,u)-TAU*t/2,turn=part(a/TAU*2+d*1.7),rag=noise(cos(a)*2.6+seed*.31,sin(a)*2.6);
      if(d>.9+.12*rag||turn>.9)continue;
      set(X,Y+round((1-d)*2),-400,turn<.16?4:turn<.62?3:2);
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
          let step=i===0?lit&&k<.3?6:5:v<.34?lit?5:4:v<.66?lit?4:3:i===n-1&&n>2?1:2;
          if(step>1&&i&&streak>.42&&step<5)step++;else if(step>2&&streak<-.46)step--;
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

// Clods of soil. They are crumbly lumps with a lit top, lose crumbs on the way they have come, and
// where one lands it falls apart into a low heap. The heap is wider than the lump was, stands on a dark
// foot and lies in a ring of crumbs, so it is still there on a bright floor. In the end it sinks.
export function createHeapedClods(gravity){
  const {ceil,cos,floor,max,min,round,sin,PI,atan2,hypot}=Math,part=x=>x-floor(x),dice=(x,y)=>part(sin(x*127.1+y*311.7)*43758.5453);
  return (p,list,E)=>{
    // Crumbs first, so no lump is hidden by those of another.
    for(const b of list){
      const age=b.max-b.life,left=min(1,b.life/.45);
      if(b.rest){
        // What has rolled off the heap: a few pieces of two cells and single ones, each on its shadow.
        const n=round(2+b.s*1.5);
        for(let i=0;i<n;i++){
          const way=i%2?-1:1,far=(1.6+b.s)*(1.35+dice(b.max,i+30)*1.3);
          if(dice(b.max,i+40)>left*1.1)continue;
          const x=floor(b.x+way*far),y=dice(b.max,i+50)<.6?0:1,two=b.s>1.2&&i%3===0;
          p.px(x+.5,y+.5,E[dice(b.max,i+60)<.45?4:3]);
          if(two){p.px(x+1.5,y+.5,E[2]);p.px(x+.5,y-.5,E[4]);}
          p.px(x+(two?2.5:1.5),y+.5,E[0]);
        }
        continue;
      }
      // In flight they trail behind on its own way, and thin out.
      const speed=hypot(b.vx,b.vy),n=speed>70?floor(1+b.s*1.5):0;
      for(let i=0;i<n;i++){
        const back=(b.s*1.3+1.5+i*(1.2+i*.55)+dice(b.max,i+3)*1.6)/speed;
        if(back>age*.8)break;
        if(dice(b.max,i+9)<.18)continue;
        const x=b.x-b.vx*back*(1-back*.8)+(dice(b.max,i+5)-.5)*(2+b.s),y=b.y-b.vy*back+gravity*back*back*.6+(dice(b.max,i+7)-.5)*(2+b.s);
        if(y>1)continue;
        p.px(floor(x)+.5,floor(y)+.5,E[i<n*.4?4:3]);
        if(i<2&&b.s>2)p.px(floor(x)+1.5,floor(y)+.5,E[2]);
      }
    }
    for(const b of list){
      const left=min(1,b.life/.45),r=.75+.62*b.s+.036*b.s**3;
      if(left<.03)continue;
      const X=floor(b.x),Y=floor(b.y),own=new Map(),w=ceil(r*2.2)+2;
      if(b.rest){
        const wide=r*(1.75+.3*(1-left))+.6,tall=(r*1.2+1.3)*left,lean=(dice(b.max,2)-.5)*.9;
        for(let i=-w;i<=w;i++){
          const u=(i+.5)/wide,h=round(tall*(1-u*u)**.8*(1+lean*u)+(dice(b.max,i+70)-.5)*.9);
          if(u*u<1)for(let j=0;j<max(u*u<left+.1?1:0,h);j++)own.set(i+','+(-j),0);
        }
      }else{
        const turn=round(b.a/(PI/6))*PI/6;
        for(let j=-w;j<=w;j++)for(let i=-w;i<=w;i++){
          const x=i+.5,y=j+.5,u=(x*cos(turn)+y*sin(turn))/(1.05+.35*dice(b.max,4)),v=(y*cos(turn)-x*sin(turn))/(.98-.25*dice(b.max,4)),q=((atan2(v,u)/(2*PI)*7)%7+7)%7,f=q-floor(q),n=floor(q),far=r*(.55+.8*(dice(b.max,n+80)*(1-f)+dice(b.max,(n+1)%7+80)*f));
          if(hypot(u,v)<=far)own.set(i+','+j,0);
        }
        if(!own.size)own.set('0,0',0);
      }
      const at=(i,j)=>own.has(i+','+j),low=max(...[...own.keys()].map(k=>+k.split(',')[1])),up=b.rest?0:max(0,Y+low),base=b.rest?0:Y-up;
      // A dark rim keeps it apart from dust of the same colour, and below a heap is its foot.
      for(const k of own.keys()){
        const [i,j]=k.split(',').map(Number);
        for(const [a,d] of [[i,j+1],[i-1,j],[i+1,j]])if(!at(a,d))p.px(X+a+.5,base+d+.5,E[0]);
      }
      for(const k of own.keys()){
        const [i,j]=k.split(',').map(Number),top=!at(i,j-1),second=!at(i,j-2),under=!at(i,j+1),right=!at(i+1,j),left=!at(i-1,j),grain=dice(b.max+i*.37,j+90);
        // Lit on top and to the left, dark below and to the right, and rough in between.
        const step=top?right&&own.size>5?4:5:under||right?left&&own.size<6?3:2:left||second?4:grain<.3?2:3;
        p.px(X+i+.5,base+j+.5,E[step]);
      }
    }
    return true;
  };
}

// The head of a bolt: a point in front, two wisps that wind back round its ribbon, turning as the four
// rays of the original did, and a dark edge. White is one narrow line behind the point; from there it
// goes over two darker steps to the edge, so bolts that fly close together stay apart.
export function createNarrowBolt(){
  const {abs,cos,floor,hypot,max,sin,PI}=Math,part=x=>x-floor(x);
  return (p,C,white,b,t)=>{
    const l=hypot(b.vx,b.vy)||1,ux=b.vx/l,uy=b.vy/l,X=floor(b.x),Y=floor(b.y),cells=new Map(),edge=new Map(),spin=t*24+b.tw;
    const half=v=>v>1?3.5*max(0,1-(v-1)/6.4)**.8:3.5*max(0,1-(1-v)/7.6)**.7;
    const put=(m,i,j,color)=>m.set(i+','+j,[i,j,color]);
    for(let j=-10;j<=10;j++)for(let i=-10;i<=10;i++){
      const v=i*ux+j*uy,d=abs(j*ux-i*uy),h=half(v);
      if(v>7.4||v<-6.6||d>h)continue;
      put(cells,i,j,d<.6&&v>-1.2?v<5.6?white:C[6]:d<1.7&&v>-3.4?C[5]:d<h-.9||v<0?C[4]:C[3]);
    }
    for(const [i,j] of cells.values())for(const [a,d] of [[1,0],[-1,0],[0,1],[0,-1]])if(!cells.has((i+a)+','+(j+d)))put(edge,i+a,j+d,C[1]);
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

// The wave that runs out over the floor when the circle goes off. Its crests are low and all lean to
// one side, so it runs round as it spreads. A crest rises to its head and slopes down again on the
// other side, and runs out to a single row where the wave tears. White is only the row in front, where
// the wave is strong and new.
export function createLowSurge(){
  const {ceil,cos,floor,max,min,round,sin,PI}=Math,TAU=PI*2,part=x=>x-floor(x);
  return (p,C,white,r,sy,w,q,far,late)=>{
    const salt=late?4.3:1.1,n=ceil(r*TAU*1.5),torn=max(0,q-.28)*.86,cells=new Map();
    for(let j=0;j<n;j++){
      const g=j/n*TAU,s=sin(g);
      if(s<0!==far)continue;
      const f=.5+.25*sin(3*g+salt)+.17*sin(7*g+salt*2.7)+.08*sin(13*g+salt*5);
      if(f<torn)continue;
      const X=floor(cos(g)*r),Y=floor(s*r*sy),u=part(8*g/TAU+salt+.22*sin(3*g+salt)-q*.9),rise=u<.74?(u/.74)**1.9:((1-u)/.26)**1.2;
      const tall=max(1,round((w*(.1+.62*f)+w*1.05*rise)*(1-q)**.7*(far?.7:1)*min(1,(f-torn)*5)));
      for(let k=-1;k<tall;k++){
        const e=k/tall;
        cells.set(X+','+(Y-k),k<0?C[3]:k<1?q<.24&&f>.52+q*1.1?white:C[6]:e<.45?C[5]:e<.8?C[4]:C[3]);
      }
    }
    for(const [k,color] of cells){const [X,Y]=k.split(',').map(Number);p.px(X+.5,Y+.5,color);}
    return true;
  };
}
