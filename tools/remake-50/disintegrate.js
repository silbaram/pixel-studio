// A second drawing of spawn/disintegrate, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: light rushes into someone (who is not drawn) and crackles round them, they shudder, flash, and
// peel away from the head down, each scrap white-hot before it cools through ice and blue to violet on the wind; a ring over
// the floor, stars, ash that falls and glows out; the blues and the violet, the places, the sizes; a hundred and two frames.
// New: they come apart along cracks. The light first shows a net of them on the body; it is along these that scraps are
// torn off, large and small, each lifted at one edge before it goes. All fly in one wind that gusts and curls, but by
// their own weight: slivers are taken at once and carried far in sheets, plates lag, tumble and sink, lumps drop, bounce, and
// burn out on the floor.
// The one who goes is there up to frame 9; from frame 10 on what is left of the body is light in the shape of them.
// `halves` gives what is behind the body and what is in front of it apart; `render` puts the one over the other. Outside the
// hundred and two frames there is nothing at all.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=352,H=200,LAST=102,GONE=10,FLASH=12.6,PEEL=14.7,SPAN=36,CX=96,FEET=172,TALL=76,TOP=96,MY=132,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,acos,PI}=Math,TAU=PI*2;
const COLD=ramp('#120a26 #2a1658 #3d2f9c #3f68d4 #3fa8ec #86e0ff #d6f8ff #ffffff'),cold=v=>COLD[clamp(round(v),0,7)];
const VIOLET=ramp('#7a3ae4 #b682ff #ecd2ff'),violet=v=>v<2.4?COLD[clamp(round(v),0,2)]:VIOLET[clamp(round(v*.6-1.7),0,2)];
// the light it gives, taken from its own ink; little red in it, so it does not bleach a pale ground
const LAMP=[(COLD[4]&255)*.24,(COLD[4]>>>8&255)*.32,(COLD[4]>>>16&255)*.36];
const wrap=(v,m)=>((v%m)+m)%m;
const BODY='l000 k05540 j0555410 j0544110 j04441320 j04312220 j0011120 h00005441300 g0554314333020 g05443133342020 g04432213222020 g0543212222200 f0554202222100 f0543202211100 f0543011111100 e0113202221110 e0511201111110 e0131105441110 f0133044321110 f0333144321120 f03332133201220 g0322143202220 h0211132022200 h0143132022200 h0421432032200 i01143203220 i044432033220 i044432033220 j04432012220 i041111031110 i044332033220 i04432203220 i04432033220 i04332033220 i04322032220 h01431000210000 h051155550333330 i0000000000000'.split(' ').map(r=>({at:2*(r.charCodeAt(0)-97)-24,tone:[...r.slice(1)].map(Number)}));
const lit=(x,y)=>{const r=BODY[y>>1];return y<0||!r?-1:r.tone[(x-r.at)>>1]??-1;},on=(x,y)=>lit(x,y)>=0;
const RIM=(()=>{const a=[];for(let y=0;y<TALL;y++){const r=BODY[y>>1];a.push([r.at-1,y,-1],[r.at+r.tone.length*2,y,1]);}for(let x=-1;x<3;x++)a.push([x,-1,0]);return a;})();

const plan=keep(seed=>{
  const q=dice(seed,211),u=q()*256;
  // the body is cut into scraps: some places hold more of it together than others
  const spots=Array.from({length:255},(_,i)=>{const y=(i+q())/255*TALL,r=BODY[min(37,floor(y/2))],a=q()*PI,big=q()<.2?q.in(2.4,4.6):q.in(0,1.4);return {x:q.in(r.at,r.at+r.tone.length*2),y,c:cos(a),s:sin(a),big,cells:[]};}),own=new Int16Array(64*(TALL+2)).fill(-1);
  for(let y=0;y<TALL;y++)for(let x=-24;x<24;x++){if(!on(x,y))continue;let best=0,near=1e9;for(let i=0;i<spots.length;i++){const p=spots[i],u=x-p.x,v=y-p.y;if(abs(v)>14||abs(u)>14)continue;const d=hypot((u*p.c+v*p.s)/1.7,v*p.c-u*p.s)-p.big;if(d<near){near=d;best=i;}}own[(y+1)*64+x+32]=best;}
  for(let y=0;y<TALL;y++)for(let x=-24;x<24;x++){const i=own[(y+1)*64+x+32];if(i>=0)spots[i].cells.push([x,y]);}
  const index=new Int16Array(spots.length).fill(-1),scraps=[];
  const fly=(cells,late)=>{
    const m=cells.length,x=cells.reduce((a,c)=>a+c[0],0)/m+.5,y=cells.reduce((a,c)=>a+c[1],0)/m+.5;
    // from the crown down, but ragged: the front reaches it at `key`
    const key=clamp(y/TALL+.13*(q()-.5)+.07*(grain(x*5+u,20)-.5)-(abs(x)>9?.03:0)),at=PEEL+SPAN*acos(1-2*clamp((key+.05)/1.1))/PI+late,heavy=smooth(7,22,m);
    const life=min(100.5-at,m>13?q.in(32,50):q.in(26,64)),buoy=q.in(.1,2),own=q.in(-34,34),gale=q.in(.62,1.3),hue=q()<.26?1:0,spin=q.in(-.32,.32)*(1-.5*heavy);
    // its way in the wind, step by step: how soon it takes the speed of the air goes by its weight
    const hold=clamp(.2/(m/3)**.62,.022,.24)*q.in(.75,1.25),n=ceil(life)+2,path=new Float32Array(n*2);
    let X=CX+x,Y=TOP+y,vx=x*q.in(.02,.1)+q.in(-.3,.6),vy=-q.in(.5,1.9)*(1-.35*heavy),rest=0,hops=0;const floorY=FEET+q.in(-2,6)-1;
    for(let k=0;k<n;k++){
      path[k*2]=X;path[k*2+1]=Y;const t=at+k;
      for(let e=0;e<2&&!rest;e++){
        const T=t+e/2,gust=gale*(3.7+2.6*(grain(T*2.1+u,11)-.4))*(1-.62*smooth(50,86,T)),curl=(grain(X*1.15+u+own,Y*1.15-T*3)-.5)*8.4,wave=(grain(X*.9+90,Y*1.3-T*2.2+own)-.5)*4.6;
        vx+=((gust+wave)*smooth(0,5,k+1)-vx)*hold*.5;vy+=(curl-buoy+max(0,46-Y)*.09-vy)*hold*.5+(.05+.21*heavy)*.5*(m>6?1:.15);X+=vx*.5;Y+=vy*.5;
        if(Y>floorY&&vy>0){Y=floorY;if(vy>1.1&&hops<2){vy*=-.34;vx*=.6;hops++;}else if(m>6){rest=1;}else vy=-.2;}
      }
    }
    return {x,y,m,at,life,hue,spin,heavy,path,rest,ph:q()*TAU,late:q.in(0,2.5),cells:new Map(cells.map(c=>[(c[1]+1)*64+c[0]+32,lit(c[0],c[1])])),r:max(...cells.map(c=>hypot(c[0]+.5-x,c[1]+.5-y)))};
  };
  spots.forEach((p,i)=>{if(p.cells.length){index[i]=scraps.length;scraps.push(fly(p.cells,0));}});
  for(let o=0;o<own.length;o++)if(own[o]>=0)own[o]=index[own[o]];
  return {
    u,own,scraps,
    rush:Array.from({length:24},(_,i)=>{const a=PI*.07-(i*5%24+q())/24*PI*1.14;return {a,d:q.in(48,90),t1:1.2+(i+q())/24*12,dur:q.in(4.5,6.5),ty:q.in(-14,14),far:i%3===0,fat:q()<.4};}),
    burst:Array.from({length:18},(_,i)=>{const a=i/18*TAU+q.in(-.15,.15);return {c:cos(a),s:sin(a)*.7,v:q.in(3.4,10),up:q.in(.4,1.6),life:q.in(10,22),star:i%2===0};}),
    // motes that leave no scrap behind: what the front rubs off as it goes down
    dust:Array.from({length:210},()=>{const y=floor(q()*TALL),r=BODY[y>>1],x=floor(q.in(r.at,r.at+r.tone.length*2));return fly(q()<.4?[[x,y],[x+1,y]]:[[x,y]],q.in(0,5));}),
    last:Array.from({length:7},()=>({x:q.in(-20,80),y:q.in(-96,-16),at:q.in(52,82),life:q.in(11,17),v:q.in(.3,1.1)})),
  };
});

export function halves(n,seed=5){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),glow=new Float32Array(W*H);
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<14?smooth(1,14,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const k=1-sqrt(q)/r,o=j*W+i;glow[o]=max(glow[o],k*k*power);}}
  };
  const star=(f,x,y,s,k=1)=>{for(let i=ceil(s);i>0;i--)for(const [a,b] of [[i,0],[-i,0],[0,i],[0,-i]])put(f,x+a,y+b,cold(7.2-i*.8),k*(1-i/(s+1.6)));put(f,x,y,COLD[7],k);};
  const trail=(f,x,y,X,Y,hot,k,ink=cold)=>{const m=max(1,ceil(hypot(x-X,y-Y)));for(let i=0;i<=m;i++){const v=i/m;put(f,mix(x,X,v),mix(y,Y,v),ink(hot-3.6*v),k*(1-.75*v));}};

  // ---- light rushes in
  for(const s of P.rush){
    const at=t=>s.d*(1-clamp((t-s.t1+s.dur)/s.dur)**2.2)+5,u=(t-s.t1+s.dur)/s.dur;if(u<0||u>=1)continue;
    const d=at(t),D=min(s.d,max(d+3,at(t-1.4))),c=cos(s.a),e=sin(s.a),y=MY+s.ty;if(y+e*d>FEET+3)continue;
    trail(s.far?back:front,CX+c*d,y+e*d,CX+c*D,min(FEET+3,y+e*D),7.3,smooth(0,.25,u));if(s.fat)put(s.far?back:front,CX+c*d,y+e*d+1,COLD[4]);shine(CX+c*d,y+e*d,9,.4);
  }

  // ---- the body as light. Up to frame 9 it lies over the one who is there, thicker all the time; then it is all there is
  const charge=clamp(t/9),flash=t>=FLASH?exp(-(t-FLASH)*.34):0,shake=t>=GONE&&t<FLASH?(t&1?-1:1):0,reach=clamp((t-PEEL)/SPAN),front0=1.1*(.5-.5*cos(PI*reach))-.05;
  if(t<PEEL+SPAN+4)for(let y=0;y<TALL;y++){const r=BODY[y>>1];for(let x=r.at;x<r.at+r.tone.length*2;x++){
    const o=(y+1)*64+x+32,i=P.own[o],s=P.scraps[i];if(t>=s.at)continue;
    const v=lit(x,y),rim=!on(x-1,y)||!on(x+1,y)||!on(x,y-1),split=(P.own[o+1]!==i&&on(x+1,y))||(P.own[o+64]!==i&&on(x,y+1)),wait=s.at-t,near=t>PEEL-3?exp(-max(0,wait-1)*.24):0;
    const open=P.own[o-64]<0||P.scraps[P.own[o-64]].at<=t||P.own[o-1]<0||P.scraps[P.own[o-1]].at<=t||P.own[o+1]<0||P.scraps[P.own[o+1]].at<=t;
    let c=[.4,1.4,2.3,3.1,3.9,4.7][v]+.5*charge+1.6*flash+1.1*near,k=t<GONE?.93*smooth(0,9,t+(rim?4:0)-(1-abs(x)/16)*1.5)**.8:1;
    // the cracks run down the body while it fills, and glow before a scrap goes
    if(split){const run=smooth(-2,2,t-1.5-y/TALL*6);if(run>0){const wake=s.m>8?1:.45;c+=run*wake*(.55+.35*sin(t*.9+s.ph))+2.4*near;c=min(c,6.4);k=max(k,.8*run*wake);}}
    if(t>=PEEL&&open&&wait<9)c=max(c,wait<2.6?7:6.1-wait*.12);else if(rim)c=max(c,4.6+1.2*charge*(1-reach)+flash);
    // the scrap that is next lifts at its edge
    const pull=t>=PEEL&&wait<3?(3-wait):0;put(front,CX+x+shake+round(pull*.7),TOP+y-round(pull*.6),cold(c),k);
  }}
  if(t<PEEL){
    for(const [x,y,s] of RIM){const h=wrap(sin(x*12.9+y*78.2+t*37.7)*437.5,1);if(h<.15+.75*charge)put(back,CX+x+shake+(h<.3?s:0),TOP+y,cold(h<.2?6.5:4+charge),.35+.6*charge);}
    // the crackle: short jagged threads that stand off the outline
    const q=dice(seed*71+(t>>1),223),many=t<GONE?1+round(t*.45):6;
    for(let c=0;c<many;c++){let i=floor(q()*(RIM.length-12)),px,py;i-=i%2;const m=floor(q.in(4,9)),out=q.in(2,7);for(let e=0;e<=m;e++){const [x,y,s]=RIM[min(RIM.length-1,i+e*4)],d=1+out*sin(PI*e/m)*q.in(.1,1.2),X=CX+x+shake+s*d,Y=TOP+y+q.in(-1,1);if(e&&abs(Y-py)<14&&abs(X-px)<14){const l=max(1,ceil(hypot(X-px,Y-py)));for(let k=0;k<=l;k++){const a=mix(px,X,k/l),b=mix(py,Y,k/l);put(front,a+s,b,COLD[3],.6);put(front,a,b,COLD[e>m*.3&&e<m*.7?7:5],.95);}}px=X;py=Y;}}
    shine(CX,MY-4,40+20*charge,.75*charge);
  }
  if(t>=FLASH){
    const b=t-FLASH;shine(CX,MY,110,1.05*exp(-b*.2),1.1);shine(CX,MY,54,.9*exp(-b*.32));
    if(b<7)star(front,CX+2,MY-8,17*(1-b/8),1-b/9);
    // the ring over the floor
    const k=b/16;if(k<1){const R=12+62*(1-(1-k)**2.6),bow=x=>sqrt(max(0,1-(x/R)**2))*R*.18;for(const way of [-1,1])for(let i=-ceil(R);i<=R;i++){
      const g=way*acos(clamp(i/R,-1,1)),torn=grain(g*110+P.u,70);if(torn<smooth(.2,1,k))continue;const y=FEET+.5+way*bow(i+.5),steep=min(9,abs(bow(i)-bow(i+1))),f=way<0?back:front,h=way<0?steep+(3+5*grain(g*60,b*2))*(1-k)**2:steep;
      for(let j=0;j<=h;j++)put(f,CX+i,way<0?y+steep-j:y-j,cold(6.8-2.8*k-(j>steep?1.6*(j-steep)/(h-steep+1):0)),1-.55*k);put(f,CX+i,y+1+(way<0?steep:0),COLD[2],.8*(1-k));
    }}
    for(const s of P.burst){if(b>s.life)continue;const e=(1-exp(-.15*b))/.15,E=(1-exp(-.15*max(0,b-1.2)))/.15,k=b/s.life,x=CX+s.c*(8+s.v*e),y=MY-4+s.s*(10+s.v*e)-s.up*b,a=1-smooth(.55,1,k);if(y>FEET+4)continue;if(s.star&&b>3)star(front,x,y,1+2.4*sin(PI*k),a);else trail(front,x,y,CX+s.c*(8+s.v*E),MY-4+s.s*(10+s.v*E)-s.up*(b-1.2),7-2.5*k,a);}
  }
  // the floor catches the cold light
  shine(CX,FEET,58,.42*smooth(3,13,t)*(1-smooth(46,70,t)),1.5);
  if(t>=PEEL&&reach<1){const y=TOP+clamp(front0)*TALL;shine(CX,y,46,.62*(1-smooth(.85,1,reach)),1.2);}

  // ---- the scraps on the wind: white-hot, then ice, blue, and dark; the turn of a plate shows in its light
  for(const s of [...P.dust,...P.scraps]){
    const b=t-s.at;if(b<0||b>=s.life)continue;
    const i=floor(b),f=b-i,x=mix(s.path[i*2],s.path[i*2+2],f),y=mix(s.path[i*2+1],s.path[i*2+3],f),X=s.path[max(0,i-1)*2],Y=s.path[max(0,i-1)*2+1],k=b/s.life,v=hypot(x-X,y-Y),lies=s.rest&&v<.05;
    const ink=s.hue?violet:cold,hot=6.9-1.4*smooth(0,3,b)-2.3*smooth(.2,1,k),fade=1-smooth(.78,1,k),small=1-.55*smooth(.2,1,k),turn=s.spin*(lies?0:b),c=cos(turn),d=sin(turn),flip=lies?.55:s.m>4?mix(1,abs(cos(b*.31+s.ph)),smooth(0,6,b)*.75):1,gleam=s.m>4&&cos(b*.62+2*s.ph)>.75?1.3:0;
    if(!lies&&v>1.6&&s.heavy<.8){const m=min(6,v*(.8+.6*(1-s.heavy)));for(let e=1;e<=m;e++)put(front,x-(x-X)/v*e,y-(y-Y)/v*e,ink(hot-.9-1.6*e/m),fade*(1-e/(m+1))*.75);}
    const R=ceil(s.r*small)+1;if(s.m<3||s.r*small<1){put(front,x,y,ink(hot),fade);if(s.m>1&&k<.6)put(front,x,y+1,ink(hot-1.6),fade);}
    else for(let j=-R;j<=R;j++)for(let e=-R;e<=R;e++){
      const PX=floor(x)+e,PY=floor(y)+j,u=(PX+.5-x)/small,w=(PY+.5-y)/small/max(.3,flip),at=(floor(s.y+w*c-u*d)+1)*64+floor(s.x+u*c+w*d)+32,g=s.cells.get(at);if(g===undefined)continue;
      const edge=!s.cells.has(at-1)||!s.cells.has(at-64),under=!s.cells.has(at+64);put(front,PX,PY,ink(hot+(edge?.8:under?-1.7:-.9)+(g-2.5)*.3+gleam),fade);
    }
    if(s.m>4&&k<.7&&(s.m>9||i%2===0))shine(x,y,7+s.r*2,(lies?.42:.34)*(1-k));
  }
  for(const s of P.last){const b=t-s.at;if(b<0||b>s.life)continue;const k=sin(PI*b/s.life);star(front,CX+60+s.x+s.v*b,FEET+s.y-b*.25,3.2*k,k);}

  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i,v=glow[o]&&min(1,glow[o])*smooth(0,16,min(i,W-1-i,j,H-1-j));if(v>.012)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;
  }
  return {back,front};
}
export function render(n,seed=5){
  const {back,front}=halves(n,seed);
  for(let o=0;o<W*H;o++){const v=front.color[o];if(v)over(back.color,o,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:back.color,light:front.light};
}
