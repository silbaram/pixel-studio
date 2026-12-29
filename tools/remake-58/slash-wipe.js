// A second drawing of transitions/slash-wipe, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a white-hot slanting edge cuts across and leaves the dark behind it, sparks spray back; a second cut
// flashes through the dark, the two parts slip along it and fly apart; the lines, the beats, the ice blues and the warm sparks;
// fifty-one frames, once.
// New: the edge has speed in it. It bends forward while it is fast and straightens as it slows, and it drags hairs of cold light
// that shorten with it; a few stay as scratches, and it is these that show the dark has been cut when the parts slip. The parts
// are thick and heavy: they hang for a moment, the lower one drops and tips, the upper one is thrown up; the cut side is seen
// as they turn, and splinters of the dark come away and fall.
// Hidden from frame 14 to frame 32. Outside the fifty-one frames there is nothing at all.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LAST=51,{sin,cos,floor,ceil,round,min,max,abs,sqrt,exp,atan2,PI}=Math,TAU=PI*2;
const ICE=ramp('#151a3d #212f6b #2c58aa #3a8bd8 #62c8f4 #b8c9e8 #e8f1ff #ffffff'),SPARK=ramp('#f2561d #ff8a2a #ffe26b #fff3a6'),COVER=ramp('#0b0a10');
const LAMP=[14,(ICE[4]>>>8&255)*.38,(ICE[4]>>>16&255)*.38];
const SLANT=.55,CS=1/sqrt(1+SLANT*SLANT),START=1.8,SWEEP=18.6,E0=-H/2*SLANT-8,E1=W+H/2*SLANT+48;
const CUT=25.2,RIP=2.1,SLIP=28.8,PART=32.4;
const edge=t=>E0+(E1-E0)*(1-(1-clamp((t-START)/SWEEP))**3),speed=t=>t<START||t>START+SWEEP?0:(E1-E0)*3/SWEEP*(1-(t-START)/SWEEP)**2;
const front=(t,y)=>{const v=(y-H/2)/(H/2);return edge(t)+(H/2-y)*SLANT-speed(t)*.42*v*v;};

const plan=keep(seed=>{
  const q=dice(seed,401),a=q.in(.42,.56),ux=cos(a),uy=sin(a),cx=W/2+q.in(-48,48),cy=H/2+q.in(-20,20);
  // where the cut comes into the screen and where it leaves
  const run=s=>{const k=min(s*ux>0?(W-cx)/ux:cx/ux,s*uy>0?(H-cy)/uy:cy/uy);return [cx+s*ux*k,cy+s*uy*k,k];},A=run(-1),B=run(1);
  const sparks=[];
  for(let i=0;i<22;i++){
    const at=START+.5+SWEEP*.62*(i+q())/22,y=q.in(10,H-10),x=front(at,y)-2,way=PI+q.in(-.1,.6),n=6+floor(q()*9),sp=speed(at);if(x<-10||x>W)continue;
    for(let j=0;j<n;j++){const b=way+q.in(-.75,.75),v=q.in(.25,1)*(9+.16*sp);sparks.push({x,y:y+q.in(-4,4),vx:cos(b)*v,vy:sin(b)*v,at:at+q()*.5,life:q.in(5,14),warm:q()<.8,fall:q.in(.15,.4),big:q()<.3});}
  }
  for(let i=0;i<26;i++){const b=a+q.in(-.5,.5),v=q.in(10,27);sparks.push({x:B[0]-ux*4,y:B[1]-uy*4,vx:cos(b)*v,vy:sin(b)*v,at:CUT+RIP,life:q.in(4,10),warm:true,fall:.2,big:q()<.4});}
  for(let i=0;i<34;i++){const k=q.in(.08,1),s=q()<.5?-1:1,v=q.in(2,8);sparks.push({x:mix(A[0],B[0],k),y:mix(A[1],B[1],k),vx:s*uy*v+ux*3,vy:-s*ux*v+uy*3,at:CUT+k*RIP,life:q.in(6,14),warm:false,fall:.12,big:q()<.3});}
  for(let i=0;i<96;i++){const k=q(),s=q()<.5?-1:1,b=atan2(-s*ux,s*uy)+q.in(-.7,.7),v=q.in(5,21);sparks.push({x:mix(A[0],B[0],k),y:mix(A[1],B[1],k),vx:cos(b)*v,vy:sin(b)*v,at:PART+q()*.8,life:q.in(5,14),warm:q()<.75,fall:q.in(.15,.4),big:q()<.3});}
  const chips=Array.from({length:30},()=>{const k=q.in(.03,.97),s=q()<.5?-1:1,v=q.in(1.5,7),r=q.in(4,13);return {x:mix(A[0],B[0],k),y:mix(A[1],B[1],k),vx:s*uy*v+q.in(-1,2),vy:-s*ux*v-q.in(0,3),at:PART+q.in(-.6,1.2),turn:q.in(-.3,.3),flip:q.in(.15,.5),ph:q()*TAU,shape:[0,1,2,3].map(i=>[(i+q.in(-.3,.3))/4*TAU,r*q.in(.5,1.2)])};});
  const marks=Array.from({length:9},(_,i)=>({v:(i+q.in(.1,.9))/9*(H+320)-240,from:q.in(-60,260),long:q.in(140,430)}));
  return {ux,uy,cx,cy,A,B,long:A[2]+B[2],sparks,chips,marks,u:q()*256,spin:[q.in(.7,1),q.in(1.1,1.5)]};
});

export function render(n,seed=2){
  const t=floor(n),out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},ink=out.color;
  if(!(t>=0&&t<LAST))return out;
  const P=plan(seed),{ux,uy,A,B}=P,black=COVER[0];
  const put=(x,y,c,k=1)=>{x=floor(x);y=floor(y);if(x>=0&&y>=0&&x<W&&y<H&&k>.03)over(ink,y*W+x,c,min(1,k));};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(0,floor(y-r));j<=min(H-1,ceil(y+r));j++)for(let i=max(0,floor(x-r*wide));i<=min(W-1,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const trail=(x,y,X,Y,k,shade)=>{const L=max(1,ceil(max(abs(X-x),abs(Y-y))));for(let i=0;i<=L;i++)put(mix(x,X,i/L),mix(y,Y,i/L),shade(i/L),k*(1-i/L*.6));};
  // a turning star of light: four long rays that taper, four short ones
  const glint=(x,y,L,a,A,B,k=1)=>{
    if(L<1.5)return;
    for(let r=0;r<8;r++){const q=r&1,l=q?L*.4:L,c=cos(a+r*TAU/8),s=sin(a+r*TAU/8);for(let d=0;d<=l;d+=.7){const u=d/l,w=(q?.9:1.9)*(1-u)*min(1,L/12);for(let e=-w;e<=w;e+=.7)put(x+c*d-s*e,y+s*d+c*e,u<.45?A:B,k*(1-u*.4));}}
    shine(x,y,6+L*1.5,.8*k);
  };
  // fills a shape row by row; `pick` gives the colour of a cell, or 0
  const poly=(P,pick)=>{
    let a=1e9,b=-1e9;for(const p of P){a=min(a,p[1]);b=max(b,p[1]);}
    for(let y=max(0,ceil(a-.5));y<=min(H-1,floor(b-.5));y++){
      const X=[];for(let i=0,j=P.length-1;i<P.length;j=i++){const p=P[i],q=P[j];if(p[1]>y+.5!==q[1]>y+.5)X.push(p[0]+(y+.5-p[1])*(q[0]-p[0])/(q[1]-p[1]));}
      X.sort((p,q)=>p-q);for(let k=0;k+1<X.length;k+=2)for(let x=max(0,ceil(X[k]-.5));x<=min(W-1,ceil(X[k+1]-.5)-1);x++){const c=pick(x,y);if(c)ink[y*W+x]=c;}
    }
  };
  // the scratches the first edge has left: they lie across the dark, along the way it went
  const scratch=(x,y)=>{const v=(y-x*SLANT)*CS,w=(x+y*SLANT)*CS;for(const m of P.marks){const e=v-m.v;if(e>=0&&e<1.5&&w>m.from&&w<m.from+m.long)return (w-m.from)/m.long;}return 0;};

  if(t<SLIP){
    const sp=speed(t),smear=clamp(sp*.2,3,24),hair=sp*2.3;
    for(let y=0;y<H;y++){
      const X=front(t,y+.5);
      for(let x=0;x<W;x++){
        const d=(X-x-.5)*CS,o=y*W+x;
        if(d<0){if(d>-42)glow[o]=(d>-7?.95:.62)*(1+d/42)**2;continue;}
        if(d<2){ink[o]=ICE[7];glow[o]=.7;continue;}
        if(d<smear){const u=(d-2)/(smear-2),f=u+(grain(d*.5,(y-x*SLANT)*.7+P.u)-.5)*.35;ink[o]=ICE[f<.18?6:f<.4?5:f<.62?4:f<.82?3:2];glow[o]=.5*(1-u);continue;}
        // hairs of light, longer the faster it goes
        const h=hair>6?grain((y-x*SLANT)*2.3+P.u,d*.02+3)**2.2*hair:0,v=h>smear?1-(d-smear)/(h-smear):0;
        if(v>0){ink[o]=ICE[clamp(floor(v*3.6),0,3)];continue;}
        const m=t>4?scratch(x,y):0;ink[o]=m?ICE[t<START+SWEEP+2&&m>.4?1:0]:black;
      }
    }
  }else{
    // two parts, each the whole plane on its own side of the cut
    const slip=1-(1-clamp((t-SLIP)/3.2))**3,g=max(0,t-PART),heat=1-clamp((t-CUT-1.5)/17),deep=clamp(2+g*1.1,2,12);
    const parts=[1,-1].map((s,i)=>{const far=1.6*g+(s>0?1.5:1.75)*g*g,along=s>0?10*slip+.35*g*g:-5*slip,r=s*P.spin[i]*(g/30)**2,c=cos(r),q=sin(r);return {s,x:P.cx+ux*along+s*uy*far,y:P.cy+uy*along-s*ux*far+(s<0?.25*g*g:0),nx:s*(uy*c+ux*q),ny:s*(uy*q-ux*c),bx:ux*along+s*uy*far,by:uy*along-s*ux*far};});
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const o=y*W+x,a=(x+.5-parts[0].x)*parts[0].nx+(y+.5-parts[0].y)*parts[0].ny,b=(x+.5-parts[1].x)*parts[1].nx+(y+.5-parts[1].y)*parts[1].ny,p=a>=0?parts[0]:b>=0?parts[1]:t<PART?parts[a>b?0:1]:0;
      if(!p){glow[o]=.75*heat*max(0,1-min(-a,-b)/50)**1.6;continue;}
      const d=max(0,p===parts[0]?a:b);
      if(d<deep){
        // the side of the cut: hot at the lip, colder below, a dark line where it ends
        const u=d/deep,v=(u<.24?7.2:u<.45?5.4:u<.8?3.6-(p.s>0?0:.9):1)*(.42+.58*heat);ink[o]=ICE[clamp(round(v),0,7)];glow[o]=.6*heat*(1-u);continue;
      }
      if(d<deep+34&&heat>0)glow[o]=.3*heat*(1-(d-deep)/34)**2;
      ink[o]=scratch(x-p.bx,y-p.by)?ICE[0]:black;
    }
    for(const p of P.chips){
      const w=t-p.at;if(w<0||t>48)continue;
      const x=p.x+p.vx*w,y=p.y+p.vy*w+1.5*w*w;if(y>H+20)continue;
      const f=cos(w*p.flip+p.ph),pts=p.shape.map(([a,r])=>{const X=cos(a)*r,Y=sin(a)*r*(abs(f)*.85+.15),c=cos(p.turn*w),q=sin(p.turn*w);return [x+X*c-Y*q,y+X*q+Y*c];});
      poly(pts.map(([a,b])=>[a-1.6,b-1.6]),()=>ICE[abs(f)<.35?7:4]);poly(pts,()=>abs(f)<.25?ICE[5]:f>0?black:ICE[1]);
    }
  }

  // the second cut: a sliver of light that rips along, thickest behind its head, and thins out from its tail
  const u=t-CUT;
  if(u>-2&&u<0)glint(A[0]+6,A[1]+6,26*(1+u/2),u,ICE[7],ICE[4]);
  if(u>=0&&t<PART+1){
    const head=P.long*(1-2**(-10*min(1,(u+.35)/RIP))),tail=P.long*smooth(RIP+1.5,RIP+5.1,u),age=clamp(u/7.2);
    for(let s=tail;s<head;s+=.7){const v=(s-tail)/(head-tail+.1),w=9*(1-age*.55)*sin(PI*v**2.2)**.6+.8;for(let e=-w;e<=w;e+=.7){const k=abs(e)/w;put(A[0]+ux*s+uy*e,A[1]+uy*s-ux*e,ICE[clamp(round(7.3-k*4.6-age*2.6+v*.6),1,7)]);}}
    for(let s=0;s<tail;s+=5){put(A[0]+ux*s,A[1]+uy*s,ICE[5],.9);put(A[0]+ux*(s+1),A[1]+uy*(s+1),ICE[4],.8);}
    for(let s=20;s<head;s+=44)shine(A[0]+ux*s,A[1]+uy*s,52,.62*(1-age));
    shine(A[0]+ux*head,A[1]+uy*head,92,.8*(1-age));if(u>RIP*.5&&u<8)glint(B[0]-ux*6,B[1]-uy*6,40*(1-(u-1)/7),.4+u*.05,ICE[7],ICE[4]);
  }
  for(const p of P.sparks){
    const w=t-p.at;if(w<0||w>=p.life)continue;
    const at=v=>{const s=(1-exp(-v*.12))/.12;return [p.x+p.vx*s,p.y+p.vy*s+p.fall*v*v];},[x,y]=at(w),[X,Y]=at(max(0,w-.9)),k=w/p.life,shade=p.warm?v=>SPARK[clamp(round(3.3-k*2.6-v*1.6),0,3)]:v=>ICE[clamp(round(7-k*3-v*2),2,7)];
    trail(x,y,X,Y,1-k**3,shade);if(p.big)trail(x+1,y,X+1,Y,1-k**3,shade);
  }
  for(let o=0;o<glow.length;o++){const v=min(1,glow[o]);if(v>.01)out.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return out;
}
