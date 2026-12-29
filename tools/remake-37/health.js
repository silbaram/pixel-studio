// A second drawing of ui/health-bar-hit, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a dark frame with a red heart and ten red cells, the blow at the sixth frame, the new value at
// once and the lost part pale beside it, the lost part draining from the nineteenth frame to the thirty-second, then the
// bar folds; the place, the size, the times, and the arguments `from` and `to`, where `to` never passes `from`; 60 frames.
// New: the cells are set stones, each with its own edge and shine. The blow lands on the lost part and the bar bends there
// and springs back in one piece. What is lost turns to cracked amber glass, so it cannot be taken for health; it throws
// slivers of the same glass, never red drops, and the empty cells stay warm for a moment behind the draining edge.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';

const W=320,H=128,LAST=60,CY=60,HIT=6,DRAIN=18.6,SPAN=12.9,TX=64,TW=208,MID=150,WIDE=130,TALL=18,HX=42.5,HY=59,{sin,cos,floor,ceil,round,min,max,abs,hypot,exp,sqrt,PI}=Math,TAU=PI*2;
const RED=ramp('#1a0508 #320910 #4a0b12 #6b1019 #8c1420 #b01f27 #d42a2e #ea423c #ff5a4a #ff7a68 #ff9a86 #ffb9a9 #ffd8cc #ffece6 #ffffff'),red=v=>RED[clamp(round(v),0,14)];
const AMBER=ramp('#3a1a08 #6b3410 #a85c1e #d98a35 #f3b45c #ffd58a #ffe6b4 #fff2d6 #fffaf0'),amber=v=>AMBER[clamp(round(v),0,8)];
const STEEL=ramp('#0d0a14 #141019 #1e1929 #2a2338 #3a3150 #4a4060 #665a84 #857aa6 #aea4c8 #d8d0e8'),steel=v=>STEEL[clamp(round(v),0,9)];

// the heart, 38 cells wide and 32 high before it is scaled: how deep a point lies inside it
const depth=(u,v)=>{u=abs(u);return max(9.8-hypot(u-9.2,v+6.2),min(-.687*u-.727*(v-16),u<9.2?v+9.5-u*.36:(v+6.2-(u-9.2)*1.058)*.687));};
const swell=(u,v)=>{const k=1-clamp(depth(u,v),0,11)/11;return 10*sqrt(1-k*k);};
const flesh=(u,v)=>{
  if(((u+10.3)*.8-(v+10)*.6)**2/19+((u+10.3)*.6+(v+10)*.8)**2/5<1||hypot(u+15,v+4.6)<1.5)return 13.4;
  const a=swell(u-.7,v)-swell(u+.7,v),b=swell(u,v-.7)-swell(u,v+.7),l=(-.5*a/1.4-.62*b/1.4+.6)/hypot(a/1.4,b/1.4,1);
  return 2.8+8*max(0,l)+(l<.2&&u+v>8?1.3:0);
};

const X=v=>TX+round(TW*v),EDGE=Array.from({length:11},(_,i)=>TX+round(TW*i/10/2)*2);
const plan=keep(seed=>{
  const q=dice(seed,41);
  return {
    chips:Array.from({length:10},()=>({vx:q.in(-2.6,2.6),up:q.in(3.4,6.6),g:q.in(.36,.5),life:q.in(7,11.5),size:q.in(4,8),turn:q()*TAU,spin:q.in(-.55,.55)})),
    rays:Array.from({length:7},(_,i)=>({a:-PI/2+(i-3+q.in(-.3,.3))*.4,at:(i+.5)/7,far:i%2?q.in(15,23):q.in(8,13),long:i%2?q.in(15,21):q.in(7,11),life:i%2?q.in(5,6.5):q.in(3.5,5)})),
    trail:Array.from({length:9},(_,i)=>({t0:19.4+i*1.35+q.in(-.3,.3),y:q.in(-6,6),vx:q.in(1.6,3.6),vy:q.in(-1.5,.5),life:q.in(3.5,6),long:q.in(4,9)}))};
});

export function render(n,seed=3,from=.8,to=.45){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);
  const open=[.16,.8,1.1,1.05][t]??(t<50?1:[1.06,1.1,.86,.42,.1][t-50]??0);
  if(t<0||t>=LAST)return f;
  from=clamp(+from||0,0,1);to=clamp(min(+to||0,from),0,1);
  const P=plan(seed),glow=new Float32Array(W*H),lit=[W,H,0,0],hue=new Uint8Array(W*H),calm=new Uint8Array(W*H),hit=t-HIT,lost=X(from)-X(to),HITX=(X(from)+X(to))/2;
  const put=(x,y,c)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2)f.color[y*W+x]=c;};
  const shine=(x,y,far,power,kind=0,wide=1)=>{
    const x0=max(1,floor(x-far*wide)),x1=min(W-2,ceil(x+far*wide)),y0=max(1,floor(y-far)),y1=min(H-2,ceil(y+far));
    lit[0]=min(lit[0],x0);lit[1]=min(lit[1],y0);lit[2]=max(lit[2],x1);lit[3]=max(lit[3],y1);
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const d=((i+.5-x)/wide)**2+(j+.5-y)**2;if(d<far*far){const k=1-sqrt(d)/far,v=k*k*power,o=j*W+i;if(v>glow[o]){glow[o]=v;hue[o]=kind;}}}
  };
  // a needle: thick a third of the way along, pointed at both ends
  const needle=(x,y,a,L,w,c)=>{const p=cos(a),q=sin(a);for(let i=0;i<=L;i+=.6){const k=i/L,r=w*(k>.65?(1-k)/.35:.25+.75*k/.65);for(let z=-r;z<=r+.01;z+=.6)put(x+p*i-q*z,y+q*i+p*z,c(k,z));}};
  // a sliver of glass with a light and a dark face
  const sliver=(x,y,a,L,w,v)=>{const p=cos(a),q=sin(a);for(let i=-L;i<=L;i+=.6)for(let z=-w;z<=w;z+=.6)if(abs(i)/L+abs(z)/w<=1)put(x+p*i-q*z,y+q*i+p*z,amber(z*p-i*q*.3<0?v:v-2.6));};

  // where the lost part ends: it waits, then runs back; and how long ago that edge passed a place
  const run=clamp((t-DRAIN)/SPAN,0,1),ghost=mix(X(from),X(to),run<.5?2*run*run:1-2*(1-run)**2),since=x=>{const p=clamp((X(from)-x)/lost,0,1);return t-DRAIN-SPAN*(p<.5?sqrt(p/2):1-sqrt((1-p)/2));};
  // the blow: the bar bends where it is struck, springs past and is still again in six frames
  const bend=[7,4,-3,-2,1,1][hit]??0,sink=[2,2,-1,-1][hit]??0,sag=x=>round(sink+bend*exp(-(((x-HITX)/62)**2))),flash=[1,.7,.35][hit]??0;

  if(open){
    const half=t===54||t===0?.62:1,rows=ceil(20*open);
    for(let x=MID-WIDE;x<MID+WIDE;x++){
      if(abs(x+.5-MID)>WIDE*half)continue;
      const dy=sag(x),fill=x<X(hit<0?from:to),gone=!fill&&hit>=0&&lost&&x<ghost;
      let cell=0;while(cell<9&&x>=EDGE[cell+1])cell++;
      const a=x-EDGE[cell],b=EDGE[cell+1]-1-x,track=x>=TX&&x<TX+TW,bar=cell?a<2:false,tip=hit>=0&&fill&&X(to)-x<=2,warm=hit>=0&&lost&&!fill&&!gone&&x<X(from)?clamp(1-since(x)/4.5,0,1):0;
      for(let r=-rows;r<rows;r++){
        const y=floor((r+.5)/open),dx=abs(x+.5-MID),v=abs(y+.5),e=min(WIDE-dx,TALL-v,(WIDE-dx+TALL-v-7)*.71);if(e<0)continue;
        let c;
        if(e<2)c=flash>.5?RED[4]:STEEL[0];
        else if(e<4){const l=(y<-13?8:y>12?4.4:x<MID?6.6:4.8);c=flash?red(l+2+flash*2):steel(l);}
        else if(track&&y>=-8&&y<8){
          const k=y+8;
          if(bar)c=STEEL[k<2?0:fill||gone?0:3];
          else if(fill){
            c=red(tip?13.2:(k<1?11:k<2?10:k<8?8.4-.12*k:k<13?6.4:k<15?5:4)+(a<3+(cell?0:-2)?1.1:b<1?-1.4:0)+(k>1&&k<13&&abs(a-6+k*.5)<1.1?1.4:0)+flash*1.6);
            if((k===0||k===15)&&(a<(cell?3:1)||b<1)&&!tip)c=RED[3];
          }else if(gone){
            const way=[0,1,2,3,1,-1,-3,-4,-2,0,2,3,1,-1,-2,-3,-3],j0=9+cell%3*2+way[k],j1=9+cell%3*2+way[k+1],near=x-X(to)<2,jag=a>=min(j0,j1)&&a<=max(j0,j1);
            c=near?STEEL[0]:amber((k<1?7.6:k<9?6.2:k<13?5.2:k<15?4:3)+(b<1?-1.2:0)+flash*1.8);
            if(!near&&jag)c=amber(2.2+flash*2.6);
          }else{c=STEEL[k<3?0:k<15?1:3];if(warm)c=k<3?AMBER[0]:amber(1.7*warm-.3);}
        }else if(x>=TX-3&&x<TX+TW+3&&y>=-11&&y<11)c=STEEL[y>=9||x>=TX+TW+1?5:0];
        else c=steel(3.3-1.5*(y+18)/36+(y<-13?.6:0));
        const o=(CY+dy+r)*W+x;f.color[o]=c;calm[o]=1;
      }
    }

    // the edge that runs back, a little taller than the cells
    if(run>0&&run<1&&lost)for(let y=-10;y<10;y++)for(let i=-2;i<2;i++)if(abs(y+.5)<9||i>-2&&i<1)put(ghost+i,CY+y,AMBER[i<-1?6:8]);

    // the heart: struck, it is pressed flat, jumps, and beats once more while the bar drains
    const [sx,sy,up]=hit>=0?[[1.13,.88,-1],[.93,1.11,5],[.97,1.05,4],[1.03,.97,1]][hit]??([[1.07,1.07,0],[1.1,1.1,0],[1.04,1.04,0]][t-34]??[1,1,0]):t===2?[1.08,1.08,0]:[1,1,0],kx=.69*sx,ky=.69*sy*min(1,open),y0=CY+(HY-CY)*open+sag(HX)-up;
    if(open>.3)for(let j=-20;j<20;j++)for(let i=-20;i<20;i++){
      const u=(i+.5)/kx,v=(j+.5)/ky,e=depth(u,v);if(e<-2.6)continue;
      const x=round(HX)+i,y=round(y0)+j;put(x,y,e<.6?RED[0]:red(flesh(u,v)+flash*4));if(x>0&&y>0&&y<H)calm[y*W+x]=1;
    }
  }

  // the blow throws short needles off the lost part, then slivers of its glass, which are gone before they reach anything
  if(lost&&hit>=0){
    for(const s of P.rays){
      const k=(hit+.4)/s.life;if(k>=1)continue;
      const x=mix(X(to),X(from),s.at),d=9+s.far*(1-(1-k)**2.4);needle(x+cos(s.a)*d*.7,CY-4+sin(s.a)*d,s.a,s.long*(1-k)**.7,1.9*(1-k*.6),q=>amber(8-3.6*k-2*(1-q)));
    }
    const many=clamp(ceil(lost/9),2,10);
    for(let i=0;i<many;i++){
      const s=P.chips[i],a=hit-.4;if(a<0||a>=s.life)continue;
      const k=a/s.life,L=s.size*(1-k*.7);sliver(mix(X(to),X(from),(i+.5)/many)+s.vx*a*(1-.2*k),CY-8-s.up*a+s.g*a*a/1.5,s.turn+s.spin*a,L,max(.8,L*.36*abs(cos(s.turn+a*.5))),7.4-2*k);
    }
    for(const s of P.trail){
      const a=t-s.t0;if(a<0||a>=s.life||s.t0>DRAIN+SPAN-1||lost<16)continue;
      const k=a/s.life,q=clamp((s.t0-DRAIN)/SPAN,0,1),x=mix(X(from),X(to),q<.5?2*q*q:1-2*(1-q)**2);needle(x+3+s.vx*a,CY+s.y+s.vy*a,Math.atan2(s.vy,s.vx),s.long*(1-k*.7),1.1*(1-k*.5),g=>amber(7.6-3.6*k-1.6*(1-g)));
    }
  }

  // the light: red round the heart, amber for an instant at the blow and along the edge that runs back
  if(open>.6)shine(HX,HY,26,.34+flash*.4);
  if(lost&&hit>=0&&hit<8)shine(HITX,CY,50,.95*exp(-hit/2.2),1,1.3);
  if(run>0&&run<1&&lost)shine(ghost,CY,28,.6,1);
  const TINT=[[84,13,5],[56,18,1]];
  for(let j=lit[1];j<=lit[3];j++)for(let i=lit[0];i<=lit[2];i++){
    const o=j*W+i;if(!glow[o]||calm[o])continue;
    const v=min(1,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j)),c=TINT[hue[o]];if(v>.012)f.light[o]=round(c[0]*v)|round(c[1]*v)<<8|round(c[2]*v)<<16;
  }
  return f;
}
