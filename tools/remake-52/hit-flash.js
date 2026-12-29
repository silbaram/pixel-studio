// A second drawing of impacts/hit-flash, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: white, white, red, red, a white edge, then red that cools away (frames 0 to 10); a small hot burst
// at the chest on the side the blow came from; seven comic wedges that jab in round the head and shoulders; fifteen frames.
// New: they are never painted over. What lies on them is a film that lets their own light and shade through, and the blow
// goes through it as a wave: a bright front leaves the wound and crosses the body, red follows it, and at the end the red
// draws back to where they were struck. Behind them a red shadow is thrown off by the blow and swings back into place.
// The wedges rush in, stop dead, and spring back thinner. Chips fly off the wound and fall.
// The one who is hit is not drawn. `halves` gives what is behind the body and what is in front of it apart; `render` puts the
// one over the other. Outside the fifteen frames there is nothing at all.
import {clamp,dice,hex,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=160,H=128,LAST=15,CX=80,TALL=76,TOP=32,HX=104,HY=46,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math;
const RED=ramp('#14040a #3a0a14 #6a101c #a01824 #d42a30 #ff5a50 #ff9a8a'),red=v=>RED[clamp(round(v),0,6)],PALE=hex('#ffffff');
// the light it gives, taken from its own ink; little green and blue in it, so it does not bleach a pale ground
const LAMP=[(RED[5]&255)*.42,(RED[5]>>>8&255)*.2,(RED[5]>>>16&255)*.2];
// the stock figure, every second row: how far in it begins, then how light it is, from the outline up in six steps
const BODY='l000 k05540 j0555410 j0544110 j04441320 j04312220 j0011120 h00005441300 g0554314333020 g05443133342020 g04432213222020 g0543212222200 f0554202222100 f0543202211100 f0543011111100 e0113202221110 e0511201111110 e0131105441110 f0133044321110 f0333144321120 f03332133201220 g0322143202220 h0211132022200 h0143132022200 h0421432032200 i01143203220 i044432033220 i044432033220 j04432012220 i041111031110 i044332033220 i04432203220 i04432033220 i04332033220 i04322032220 h01431000210000 h051155550333330 i0000000000000'.split(' ').map(r=>({at:2*(r.charCodeAt(0)-97)-24,tone:[...r.slice(1)].map(Number)}));
const lit=(x,y)=>{const r=BODY[y>>1];return y<0||!r?-1:r.tone[(x-r.at)>>1]??-1;},on=(x,y)=>lit(x,y)>=0;
const RIM=(()=>{const a=[];for(let y=-4;y<TALL+4;y++)for(let x=-28;x<28;x++)if(!on(x,y)){let d=9;for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++)if(on(x+i,y+j))d=min(d,hypot(i,j));if(d<3.2)a.push([x,y,d]);}return a;})();
// frame by frame: how white the film is, how red, how strong the edge is and how hot
const WHITE=[.86,.6,.1,0,0],FLUSH=[0,.3,.74,.68,.12,.62,.5,.38,.26,.15,.07],EDGE=[1,1,1,.9,1,.9,.62,.34,.12],HEAT=[6,5,5,4.6,7,4.4,4,4,3.6];

const plan=keep(seed=>{
  const q=dice(seed,301);
  return {
    wedges:Array.from({length:7},(_,i)=>({a:-PI-.3+(i+q.in(.25,.75))/7*(PI+.6),d:q.in(29,35),long:q.in(13,19),at:q.in(-.4,1),fat:q.in(2.4,3.4)})),
    chips:Array.from({length:15},(_,i)=>{const a=i<11?q.in(-1.25,.5):PI+q.in(-.5,.5),v=q.in(2.6,8.4);return {vx:cos(a)*v,vy:sin(a)*v-1,at:q.in(0,.8),life:q.in(5,11),fat:q()<.4?2:1,hot:q()<.4};}),
    rays:Array.from({length:9},(_,i)=>({a:i/9*PI*2+q.in(-.16,.16),long:(i&1?9:19)*q.in(.85,1.15)})),
  };
});

export function halves(n,seed=17){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed);
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };

  // the shadow the blow throws off them: it is behind the body, swings out away from the blow and back
  const swing=t<9?round(-9*exp(-t/2.6)*cos((t-.4)*.85)):0,flush=FLUSH[t]??0;
  if(swing&&t>0)for(let y=0;y<TALL;y++){const r=BODY[y>>1],lean=round(swing*(1.15-y/TALL*.75));for(let i=0;i<r.tone.length*2;i++)if((i+y&1)||t<3)put(back,CX+r.at+i+lean,TOP+y,red(t<3?4:3),.78*exp(-t/4));}

  // the film: white first, then red that keeps their shade; the wave crosses it from the wound
  const front_=10+t*33;
  for(let y=0;y<TALL;y++){const r=BODY[y>>1];for(let i=0;i<r.tone.length*2;i++){
    const x=r.at+i,tone=r.tone[i>>1],X=CX+x,Y=TOP+y,far=hypot((X-HX)*1.1,Y-HY),w=(WHITE[t]??0)*(tone<1?.5:tone<2?.68:1)*(t?1-.35*smooth(20,80,far):1);
    const last=t>4?1-smooth(mix(96,20,(t-5)/6),mix(150,46,(t-5)/6),far)*.9:.72+.28*exp(-far/40),k=flush*last;
    if(k>.03)put(front,X,Y,red(tone<1?2.2:2.6+tone*.72+(t<4?.5:0)),k);
    if(w>.03)put(front,X,Y,PALE,w);
    const g=(far-front_)/(5+t*1.5);if(t>0&&t<4&&abs(g)<1&&tone>0)put(front,X,Y,t<3?PALE:RED[6],(1-g*g)*(t<2?.85:.6));
  }}
  const edge=EDGE[t]??0;
  if(edge)for(const [x,y,d] of RIM){
    const far=hypot(CX+x-HX,TOP+y-HY),k=edge*(t>4?1-.6*smooth(30,90,far):1),fat=t===4?2.3:t<2?2.9:2.3;
    if(d<=fat)put(front,CX+x,TOP+y,d<1.5?(HEAT[t]>6?PALE:red(HEAT[t])):red(t<2?4:3),d<1.5?k:k*.8);
  }

  // the wedges: in with a rush, stopped dead a hand's breadth off, sprung back and worn thin
  for(const p of P.wedges){
    const g=t-p.at;if(g<0||g>=5.4)continue;
    const u=g/5.4,in_=g<1.6?mix(17,-3,(g/1.6)**.6):-3+7*(1-exp(-(g-1.6)/1.3)),L=p.long*(g<1.6?1.15:1-(u-.3)/.72),fat=p.fat*(1-.62*u),c=cos(p.a),s=sin(p.a)*1.12,x0=CX+c*(p.d+in_),y0=TOP+24+s*(p.d+in_),l=hypot(c,s);
    if(L<2)continue;
    for(let j=-22;j<=22;j++)for(let i=-22;i<=22;i++){
      const X=round(x0+c*L/2)+i,Y=round(y0+s*L/2)+j,dx=X-x0,dy=Y-y0,a=(dx*c+dy*s)/l,b=(dy*c-dx*s)/l,h=fat*clamp(a/L*1.12+.03)*(a>L-2?.85:1);
      if(a<-1.6||a>L+1.6||abs(b)>h+1.5)continue;
      const in2=a>=0&&a<=L&&abs(b)<=h;put(front,X,Y,!in2?RED[2]:u>.62?RED[5]:b>h*.35?RED[6]:PALE,in2?1:.9);
    }
  }

  // the blow itself: rays pressed flat against them, open in the middle a frame later; chips that fly and fall
  if(t<3){
    const hot=t===0,big=[1,1.42,1.6][t];
    for(const p of P.rays){const c=cos(p.a),s=sin(p.a)*.92,L=p.long*big*(c<-.2?.72:1),from=t*.34*L;for(let i=from;i<L;i+=.5){const u=(i-from)/(L-from),f=u<.4&&t<2?1:0;for(let d=-f;d<=f;d++)put(front,HX+c*i-s*d,HY+s*i+c*d,hot&&u<.5?PALE:u<.72?RED[6]:RED[4],t===2?.7:1);}}
    if(hot)for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){const d=hypot(i*1.35,j);if(d<4.6)put(front,HX+i,HY+j,d<3.4?PALE:RED[6]);}
    shine(HX,HY,[60,46,30][t],[.95,.6,.3][t]);
  }
  for(const p of P.chips){
    const g=t-p.at;if(g<=0||g>=p.life)continue;
    const at=v=>{const s=(1-exp(-v*.13))/.13;return [HX+p.vx*s,min(TOP+TALL-2,HY+p.vy*s+.24*v*v)];},[x,y]=at(g),[X,Y]=at(max(0,g-.7)),u=g/p.life,L=max(1,round(hypot(x-X,y-Y)));
    for(let i=0;i<=L;i++)for(let d=0;d<(u<.5?p.fat:1);d++)put(front,mix(x,X,i/L)+d,mix(y,Y,i/L),u<.25||p.hot&&u<.5?PALE:red(5.8-u*2.4-i/L),min(1,(1-u)*2.6));
  }
  shine(CX,TOP+26,56,.5*exp(-t/3.4),.85);
  for(let o=0;o<glow.length;o++){let v=glow[o];if(v<=.01)continue;const x=o%W,y=o/W|0;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=17){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
