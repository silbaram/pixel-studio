// What every drawing of the redrawn basic materials works with: a bench of twice the density of the Studio, the steps of colour, a clock,
// and the few strokes that several of them share. The brushes for smoke, broken pieces and light are those of the confirmed effects.
import {BRUSHES} from '../assembly/generated/kit.js';
import {lampOf,tonesOf} from './ink.js';

const {bench,clamp,dice,grain,mix,smooth}=BRUSHES,{abs,ceil,cos,floor,hypot,max,min,round,sin,sqrt,PI}=Math;
export const TAU=PI*2;
/**
 * `time` in seconds, `length` of the clip, `o` the settings of the layer. A clip that nobody asked to end is one round of something that
 * goes on: whatever turns or flows is then fitted into it, so that the last picture leads back to the first.
 */
export function tableOf({width,height,time,length,seed,o,loop=false,gone=0,tones=tonesOf(o.color,o.accentColor)}){
  const W=width*2,H=height*2,b=bench(W,H),f=b.front,n=floor(time*30+1e-6),T=n/30,q=T/length,back=loop?smooth(.62,1,q):0;
  const ink=e=>tones[clamp(round(e),0,tones.length-1)],put=(x,y,e,k=1)=>b.put(f,x,y,ink(e),k);
  const x={b,f,W,H,X:W/2,Y:H/2,n,T,q,length,o,seed,loop,gone,tones,lamp:lampOf(tones[4]),ink,put,
    /** How far something has turned that goes round `rate` times a second and looks the same after 1/`same` of a turn: from 0, in turns. */
    turns(rate,same=1){
      const all=rate*length*same;
      return !loop||abs(all)<.4?rate*T:max(1,round(abs(all)))*Math.sign(all)/same*q;
    },
    /** A cloudy grain from 0 to 1 that is carried along: `a` and `c` are how many of its units pass in a second. */
    gust(u,v,a,c=0){
      const p=grain(u-a*T,v-c*T);if(!back)return p;
      const r=grain(u-a*(T-length),v-c*(T-length));return .5+(mix(p,r,back)-.5)*(1+1.3*back*(1-back));
    },
    /** Its own dice for one thing of many. */
    roll:(i,salt=0)=>dice(seed+i*7919,salt),
    blob(X,Y,r,e,k=1){
      if(r<.75){put(X,Y,e,k);return;}
      for(let j=floor(Y-r);j<=Y+r;j++)for(let i=floor(X-r);i<=X+r;i++)if((i+.5-X)**2+(j+.5-Y)**2<=r*r)put(i,j,e,k);
    },
    /** A way of points from its oldest place to its newest: `fat(u)` is half its width, `heat(u,side)` its step of colour. */
    thread(P,fat,heat,k=1){
      const N=P.length-1;
      for(let i=1;i<=N;i++){
        const [a,c]=P[i-1],[d,e]=P[i],l=hypot(d-a,e-c)||1,nx=-(e-c)/l,ny=(d-a)/l,m=ceil(l/.6);
        for(let s=0;s<m;s++){const u=(i-1+s/m)/N,r=fat(u);if(r<=0)continue;const X=mix(a,d,s/m),Y=mix(c,e,s/m);
          if(r<.62){put(X,Y,heat(u,0),k);continue;}
          for(let g=-r;g<=r;g+=.55)put(X+nx*g,Y+ny*g,heat(u,g/r),k);}
      }
    },
    /** A glint of four thin points. */
    glint(X,Y,l,hot=8,cool=6,k=1){b.put(f,X,Y,ink(hot),k);if(l<1)return;
      for(const [u,v,m] of [[1,0,1],[-1,0,1],[0,1,.8],[0,-1,.8]])for(let d=1;d<=l*m;d++)put(X+u*d,Y+v*d,d<l*m*.5?hot:cool,k);
      if(l>6)for(const [u,v] of [[1,1],[-1,1],[1,-1],[-1,-1]])put(X+u,Y+v,cool,k);},
    /** A needle of light that swells near its root and thins to a point; beyond `solid` it breaks into dots. */
    needle(X,Y,a,from,to,w,{hot=8,cool=4,solid=.86,k=1}={}){
      const c=cos(a),s=sin(a),L=to-from;if(L<2)return;
      for(let i=0;i<=L;i+=.5){const u=i/L,h=w*(u<.16?.45+.55*u/.16:((1-u)/.84)**1.25);if(u>solid&&floor(i/2.2)%2)continue;
        for(let d=-max(0,h);d<=h;d+=.5)put(X+c*(from+i)-s*d,Y+s*(from+i)+c*d,abs(d)<h*.42||h<.6?mix(hot,cool+1.4,u):mix(cool+1.6,cool-1,min(1,u*1.2)),k);
        if(h<=0)put(X+c*(from+i),Y+s*(from+i),mix(hot,cool,u),k);}
    },
    halo(X,Y,r,power,wide=1,lamp=x.lamp){b.shine('rings',lamp,X,Y,r,min(1,power),wide);}
  };
  return x;
}
/**
 * How a layer ends that fades: not all at once and thinner, but cooler and eaten away in patches from its rim, with its light going first.
 */
export function wearAway({f,W,H,tones,b,X,Y},gone){
  if(gone<=0)return;
  const {color,light}=f,spot=tones.slice(0,4),over=1-gone;
  for(let y=1,i=W;y<H-1;y++)for(let x=0;x<W;x++,i++){
    if(light[i]){const c=light[i],k=over*over;light[i]=(round((c>>>16&255)*k)<<16|round((c>>>8&255)*k)<<8|round((c&255)*k))>>>0;}
    if(!color[i])continue;
    const g=grain(x*1.7+31,y*1.7+7)*.72+grain(x*.42,y*.42+90)*.28,left=g-gone*1.06+.03;
    if(left<=0){color[i]=0;continue;}
    if(left<.1)color[i]=(color[i]&0xff000000|spot[min(3,floor(left*40))]&0xffffff)>>>0;
  }
}
export {clamp,grain,mix,smooth};
