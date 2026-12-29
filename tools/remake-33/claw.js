// A second drawing of melee/claw-swipe, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: three marks that rake down and back one after another, a little more than a frame apart, each
// lower and further out than the last; white-hot, then orange, then red, closing up from both ends; hot flecks thrown on
// along the rake, a glint where each claw comes out; 27 frames, nothing outside of them.
// New: no mark is a copy of another. Each is a slit as thin as a blade that ends in two hairs, with splinters that part
// from its inner edge and lie nearly along it. A mark that has just been made is white while the one before it is already
// cream and the first one gold, so the order can be read in any frame. When the marks have closed, a hair of dull red
// is left of each, and that too is drawn in from its ends. There are no drops and nothing that looks like a wound.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=256,H=192,OX=72,OY=168,LAST=27,{sin,cos,floor,ceil,round,min,max,abs,exp,atan2,sqrt,PI}=Math;
const HEAT=ramp('#2a0808 #450b0d #5c0f12 #821618 #a51d1d #c42e1e #e2401f #f2651f #ff8a2a #ffae44 #ffd166 #ffe496 #fff3c4 #fffae6 #ffffff'),heat=v=>HEAT[clamp(round(v),0,14)];

// the marks: pieces of circles; `span` in radians, `wide` in cells, `t0` the frame in which the claw goes in
const MARKS=[[0,-3,88,.98,6,1.84,-.35],[17,1,80,1.13,6.8,1.8,.85],[33,7,92,.88,5.4,1.87,2.05]].map(([x,y,R,span,wide,way,t0],i)=>{
  const a=way-PI/2,px=OX+62+x,py=OY-46+y,cx=px-cos(a)*R,cy=py-sin(a)*R,a0=a-span*.5;
  const at=(r,u)=>[cx+cos(a0+u)*r,cy+sin(a0+u)*r],[ex,ey]=at(R-wide/2,span),[bx,by]=at(R-wide/2,span-.04),pts=[0,.25,.5,.75,1].flatMap(k=>[at(R+4,span*k),at(R-wide-9,span*k)]);
  return {i,R,span,wide,t0,at,cx,cy,a0,ex,ey,way:atan2(ey-by,ex-bx),x0:floor(min(...pts.map(p=>p[0])))-2,x1:ceil(max(...pts.map(p=>p[0])))+2,y0:floor(min(...pts.map(p=>p[1])))-2,y1:ceil(max(...pts.map(p=>p[1])))+2};
});

const plan=keep(seed=>{
  const q=dice(seed,7);
  return {u:q()*256,
    splits:MARKS.map(()=>[[.06,.36],[.3,.66],[.55,.93]].map(([a,b])=>({a:a+q.in(-.04,.06),b:b+q.in(-.06,.05),h:q.in(2.6,5.6)}))),
    hairs:MARKS.flatMap(m=>[[-1,q.in(7,11)],[1,q.in(4,7)]].map(([s,d])=>({m,off:s*d,from:q.in(.02,.3),to:q.in(.6,.95),t0:m.t0+q.in(.3,.9),life:q.in(3,5)}))),
    sparks:MARKS.flatMap(m=>Array.from({length:7},(_,i)=>({x:m.ex,y:m.ey,a:m.way+(i<6?q.in(.05,1.35):q.in(-1.5,-.6)),far:q.in(20,66),hold:q.in(.28,.46),t0:m.t0+1+q.in(0,.8),life:q.in(4,9),long:q.in(6,16),fat:q()<.45}))),
    chips:MARKS.flatMap(m=>Array.from({length:4},()=>{const u=m.span*q.in(.15,.85),s=q()<.62?-1:1,[x,y]=m.at(m.R-m.wide/2,u);return {x,y,a:m.a0+u+PI/2+s*-q.in(.35,1.1),far:q.in(12,36),hold:q.in(.18,.34),t0:m.t0+1.4+q.in(0,2.2),life:q.in(5,11),long:q.in(3,9),beat:q.in(.5,1),at:q()*6.28};}))};
});

export function render(n,seed=8){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);
  if(t<0||t>=LAST)return f;
  const P=plan(seed),glow=new Float32Array(W*H),box=[W,H,0,0],edge=[];
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  const shine=(x,y,reach,power)=>{
    const x0=max(1,floor(x-reach)),x1=min(W-2,ceil(x+reach)),y0=max(1,floor(y-reach)),y1=min(H-2,ceil(y+reach));
    box[0]=min(box[0],x0);box[1]=min(box[1],y0);box[2]=max(box[2],x1);box[3]=max(box[3],y1);
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const d=(i+.5-x)**2+(j+.5-y)**2;if(d<reach*reach){const k=1-sqrt(d)/reach,v=k*k*power,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };

  // air that is dragged along beside each claw: hairs, there for a moment
  for(const h of P.hairs){
    const age=t-h.t0,k=age/h.life;if(age<0||k>=1)continue;
    const {m}=h,hi=m.span*mix(h.from,h.to,min(1,.5+age*.4)),lo=m.span*mix(h.from,h.to,k**1.3*.9),s=.8/m.R;
    for(let u=lo;u<=hi;u+=s){const [x,y]=m.at(m.R-m.wide/2+h.off,u);put(x,y,heat(mix(10.6,4.6,k)-3.5*(hi-u)/(hi-lo)));}
  }

  for(const m of MARKS){
    const age=t-m.t0;if(age<0)continue;
    // how far the claw has come; then both ends run together, the mark first and the hair that is left of it later
    const head=m.span*(1-(1-min(1,age/1.5))**3),close=smooth(4.8,13.4,age),thread=smooth(9.5,22,age),mid=m.span*(.52+.05*(m.i-1));
    const lo=mid*close,hi=min(head,m.span-(m.span-mid)*close),lo2=mid*thread,hi2=min(head,m.span-(m.span-mid)*thread);
    if(age>=22)continue;
    const hot=age<1?14.6:14.6-5*(1-exp((1-age)/1.9))-.47*(age-1),mean=m.R-m.wide/2,way=u=>mean+(grain(u*30+P.u,m.i*50)-.5)*1.4;
    if(hi>lo)for(let j=max(2,m.y0);j<=min(H-3,m.y1);j++)for(let i=max(2,m.x0);i<=min(W-3,m.x1);i++){
      const dx=i+.5-m.cx,dy=j+.5-m.cy,r=sqrt(dx*dx+dy*dy);if(r>m.R+2||r<m.R-m.wide-8)continue;
      const u=atan2(dy,dx)-m.a0;if(u<lo||u>hi)continue;
      const v=(u-lo)/(hi-lo),body=m.wide*.5*(1-.4*close)*sin(PI*v**.9)**1.25*min(1,(hi-lo)*2.4),d=way(u)-r; // d counts inward
      if(abs(d)<=max(.55,body)){
        const q=abs(d)/max(.7,body);
        put(i,j,heat(hot-(d>0?4.6:3.2)*q**2.2-1.8*(1-min(1,body/1.6))-(age>4?(grain(u*46+P.u,r*3+m.i*40)-.5)*2.4:0)));if(hot>9)edge.push(j*W+i);continue;
      }
      // splinters: they leave the inner edge at a slant and run out in a hair
      if(age>.9&&d>0)for(const b of P.splits[m.i]){const e=(u/m.span-b.a)/(b.b-b.a);if(e<=0||e>=1)continue;
        const c=body+b.h*e**.7*(1-close),h=max(.5,1.15*(1-e)*(1-close));if(abs(d-c+h)<=h){put(i,j,heat(hot-2.4-3.4*e));break;}}
    }
    // the hair: under the mark while it lasts, and all there is afterwards
    const dim=mix(7.2,2.6,smooth(5,20,age)),s=.7/m.R;
    if(age>4&&close>0)for(let u=lo2;u<=hi2;u+=s){
      if(u>lo&&u<hi)continue;
      const [x,y]=m.at(way(u),u);if(grain(u*60+P.u,m.i*70+9)<.55*thread)continue;put(x,y,heat(dim-(u<lo?(lo-u):(u-hi))*2));
    }
    // where the claw comes out the slit runs on into a needle, hot for a moment and longer than the claw has come
    const g=[.7,1,.72,.42,.2][floor(age+.4)]??0;
    if(g){
      const [hx,hy]=m.at(mean,head),a=m.a0+head+PI/2+.03,c=cos(a),e=sin(a),l=min(27*g,(OY-3-hy)/max(.2,e)),steep=abs(e)>abs(c);
      for(let i=-11*g;i<=l;i+=.7){const k=(i+11*g)/(l+11*g),h=round(1.5*g*sin(PI*k**.62)**1.6);for(let z=-h;z<=h;z++){const x=hx+c*i+(steep?z:0),y=hy+e*i+(steep?0:z);put(x,y,heat(14.4-4.5*k**2-(z?1.8:0)));edge.push(floor(y)*W+floor(x));}}
    }
  }

  // flecks: needles thrown on along the rake, spent in the air above the floor
  for(const s of P.sparks){
    const age=t+.5-s.t0;if(age<=0||age>=s.life)continue;
    const k=age/s.life,c=cos(s.a),e=sin(s.a),far=e>0?min(s.far,(OY-5-s.y)/e):s.far,d=far*(1-exp(-s.hold*age)),d0=far*(1-exp(-s.hold*max(0,age-.9))),L=max(1.5,min(d,s.long*(1-k)**.8+(d-d0)*.4)),steep=abs(e)>abs(c);
    for(let i=0;i<=L;i++){const m=i/L,x=s.x+c*(d-i),y=s.y+e*(d-i)-k*2;put(x,y,heat(13.4-6.4*k-5*m));if(s.fat&&k<.5&&m>.1&&m<.6)put(x+(steep?1:0),y+(steep?0:1),heat(9.6-5*k-3*m));}
  }
  // slivers that leave the edges, each on a straight way of its own, and turn out of sight
  for(const s of P.chips){
    const age=t-s.t0;if(age<0||age>=s.life)continue;
    const k=age/s.life,d=5+s.far*(1-exp(-s.hold*age)),c=cos(s.a),e=sin(s.a),face=abs(cos(s.at+age*s.beat)),L=s.long*(1-k)**.7*(.4+.6*face);
    if(face>.24)for(let i=0;i<=L;i++)put(s.x+c*(d-i),min(OY-3,s.y+e*(d-i)-.1*age),heat(mix(12.4,5.4,k)*(.62+.38*face)-i/L*3.6));
  }

  // on empty cells beside the hot edges a dark line, so that they stand on a pale ground as well
  const line=((t<8?200:140)<<24|HEAT[3]&0xffffff)>>>0;
  for(const o of edge)for(const p of [o-1,o+1,o-W,o+W])if(!(f.color[p]>>>24)&&p%W>1&&p%W<W-2&&p>2*W&&p<(H-2)*W)f.color[p]=line;

  // the light: a red glow in spots along each mark, brighter at the claw
  for(const m of MARKS){
    const age=t-m.t0;if(age<0||age>=12)continue;
    const p=(age<1?.75:exp(-(age-1)/3.6))*.8,head=m.span*(1-(1-min(1,age/1.5))**3),c=smooth(4.8,13.4,age)*.5;
    for(let k=c;k<=1-c+.001;k+=.17){const u=m.span*k;if(u>head+.05)break;const [x,y]=m.at(m.R-m.wide/2,u);shine(x,y,24,p*.8);}
    if(age<5){const [x,y]=m.at(m.R-m.wide/2,head);shine(x,y,38,p);}
  }
  for(let j=box[1];j<=box[3];j++)for(let i=box[0];i<=box[2];i++){
    const o=j*W+i,v=glow[o]&&min(1,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)f.light[o]=round(84*v)|round(13*v)<<8|round(5*v)<<16;
  }
  return f;
}
