// A second drawing of ui/damage-number, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a red -27 that is punched out of the blow, large and white-hot for a moment, thrown up along the
// same curve, down again on the twelfth picture, one small hop more (a little higher here), a rest, and a last rise as it
// goes; the place, the size and the times; 32 frames, nothing outside of them.
// New: heavy figures cut by hand with strokes seven cells wide, all standing on one line; a lit upper edge, a face that is
// scored like struck enamel, a side below it that gives them weight and a dark line around it all that parts them from any
// ground. The blow is a flat burst of wedges behind the figures, the landing presses them down and drives dust out sideways.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=152,H=136,LAST=32,HX=60,HY=96,LINE=88,{sin,cos,floor,ceil,round,min,max,abs,exp,sqrt,PI}=Math;
const RED=ramp('#1a0508 #330810 #4a0b12 #6b1019 #8c1420 #b01f27 #d42a2e #ea423c #ff5a4a #ff7a68 #ff9a86 #ffb9a9 #ffd8cc #ffece6 #ffffff'),red=v=>RED[clamp(round(v),0,14)];

// the figures on a field 28 high: their width, then their outline
const CUT={
  '-':[13,'0 11 13 11 13 17 0 17'],
  2:[20,'0 5 5 0 15 0 20 5 20 12 10 22 20 22 20 28 0 28 0 21 13 9 13 7 12 6 8 6 7 7 7 9 0 9'],
  7:[20,'0 0 20 0 20 7 12 28 4 28 12 7 0 7'],
};
const TEXT=(at=>[...'-27'].map(c=>{const [w,way]=CUT[c],p=way.split(' ').map(Number),x=at;at+=w+3;return {x,w,edges:p.flatMap((_,i)=>i%2?[]:[[p[i],p[i+1],p[(i+2)%p.length],p[(i+3)%p.length]]])};}))(0),WIDE=59;

// sets the figures on their line: 1 is face, 2 the side below it, 3 the dark line around both
const set=(X,Y,sx,sy,deep,rim)=>{
  const x0=floor(X)-rim-1,y0=floor(Y-28*sy)-rim-1,w=ceil(X+WIDE*sx)+rim+2-x0,h=ceil(Y)+deep+rim+2-y0,kind=new Uint8Array(w*h);
  for(const g of TEXT)for(let j=0;j<h;j++){
    const v=28-(Y-(j+y0+.5))/sy;if(v<=0||v>=28)continue;
    const cut=[];for(const [a,b,c,d] of g.edges)if(b<=v!==d<=v)cut.push(X+(g.x+a+(c-a)*(v-b)/(d-b))*sx);
    cut.sort((a,b)=>a-b);
    for(let q=0;q<cut.length;q+=2)for(let i=ceil(cut[q]-.5);i<cut[q+1]-.5;i++)kind[j*w+i-x0]=1;
  }
  for(let o=w*h-1;o>=0;o--)if(kind[o]===1)for(let k=1;k<=deep;k++)if(!kind[o+k*w])kind[o+k*w]=2;
  for(let j=rim;j<h-rim;j++)for(let i=rim;i<w-rim;i++){const o=j*w+i,k=kind[o];if((k===1||k===2)&&!(kind[o-1]&&kind[o+1]&&kind[o-w]&&kind[o+w]&&kind[o-1]<3&&kind[o+1]<3&&kind[o-w]<3&&kind[o+w]<3))for(let b=-rim;b<=rim;b++)for(let a=-rim;a<=rim;a++)if(a*a+b*b<=rim*rim+1&&!kind[o+b*w+a])kind[o+b*w+a]=3;}
  return {x0,y0,w,h,kind,top:Y-28*sy,tall:28*sy};
};

// the way of the number through the air, one step to a frame, as the original steps it
const TRACK=(()=>{
  const out=[],n={x:0,y:-8,vx:34,vy:-175,sq:0,hops:0},dt=1/30;
  for(let t=0;t<LAST;t++){
    out.push({...n});
    if(n.hops<2){n.vy+=900*dt;n.vx-=n.vx*2*dt;n.x+=n.vx*dt;n.y+=n.vy*dt;if(n.y>=-8&&n.vy>0){n.y=-8;n.sq=1;n.hops++;n.vy=n.hops<2?-n.vy*.36:0;}}
    n.sq=max(0,n.sq-dt/.09);
  }
  return out;
})();
const LANDS=TRACK.flatMap((n,i)=>i&&n.hops>TRACK[i-1].hops?[i]:[]);

const plan=keep(seed=>{
  const q=dice(seed,4);
  return {u:q()*256,
    wedges:Array.from({length:12},(_,i)=>({a:(i+q.in(-.3,.3))/12*2*PI,long:q.in(13,22)*[1.75,.8,1.15,.7,1.3,.9][i%6],fat:q.in(2.4,4.2)})).map(s=>({...s,long:min(s.long,30/max(.35,abs(cos(s.a))))})),
    needles:Array.from({length:11},()=>({a:q.in(-2.95,-.2),far:q.in(22,46),hold:q.in(.3,.5),life:q.in(4,8.5),long:q.in(6,13)})),
    dust:LANDS.flatMap((t0,k)=>[-1,1].flatMap(side=>Array.from({length:k?2:4},(_,i)=>({t0,side,x:q.in(20,30),y:q.in(-1,5)-i*1.6,far:q.in(9,21)*(k?.5:1),long:q.in(5,12)*(k?.6:1),life:q.in(4,7)*(k?.7:1)}))))};
});

export function render(n,seed=2){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);
  if(t<0||t>=LAST)return f;
  const P=plan(seed),B=TRACK[t],out=smooth(24.4,30.8,t),glow=new Float32Array(W*H),lit=[W,H,0,0];
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  const shine=(x,y,far,power)=>{
    const x0=max(1,floor(x-far)),x1=min(W-2,ceil(x+far)),y0=max(1,floor(y-far)),y1=min(H-2,ceil(y+far));
    lit[0]=min(lit[0],x0);lit[1]=min(lit[1],y0);lit[2]=max(lit[2],x1);lit[3]=max(lit[3],y1);
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const d=(i+.5-x)**2+(j+.5-y)**2;if(d<far*far){const k=1-sqrt(d)/far,v=k*k*power,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const wedge=(x,y,a,from,to,fat,ink)=>{const c=cos(a),e=sin(a)*.8;for(let i=from;i<=to;i+=.6){const k=(i-from)/(to-from),h=fat*(from>2?min(1,k*4):1)*(1-k);for(let z=-h;z<=h;z+=.6)put(x+c*i-e*z,y+e*i+c*z,ink(k,h?abs(z)/h:0));}};

  // the blow, behind the figures
  if(t<4){
    const [from,to,fat,least]=[[0,1.05,1,0],[.3,1.4,.62,11],[.72,1.62,.3,16],[1.15,1.7,.16,22]][t];
    if(t<2)for(const s of P.wedges)if(s.long>least)wedge(HX,HY,s.a,s.long*from,s.long*to+1.6,s.fat*fat+1.2,()=>red(3.4-t*.4));
    for(const s of P.wedges)if(s.long>least)wedge(HX,HY,s.a,s.long*from,s.long*to,s.fat*fat,(k,z)=>red(14-1.7*t-(k*5+z*2.4)*(t?1:.8)));
  }
  for(const s of P.needles){
    const age=t-.4;if(age<0||age>=s.life)continue;
    const k=age/s.life,d=8+s.far*(1-exp(-s.hold*age)),c=cos(s.a),e=sin(s.a)*.85,L=s.long*(1-k)**.7;
    for(let i=0;i<=L;i++)put(HX+c*(d-i),HY+e*(d-i),red(12.6-6.5*k-4*i/L));
  }
  // dust driven out along the line when the figures come down on it
  for(const s of P.dust){
    const age=t-s.t0;if(age<0||age>=s.life)continue;
    const k=(age+.5)/(s.life+.5),x=HX+TRACK[s.t0].x*2+s.side*(s.x+s.far*(1-exp(-.55*(age+.6)))),L=s.long*(1-k)**.8;
    for(let i=0;i<=L;i++)put(x+s.side*(4-i),LINE+s.y-age*.3,red(8.6-4.4*k-3.4*i/L));
  }

  // the figures: large at first, drawn long in flight, pressed flat where they land, with a small swing back
  let sx=1+.7*exp(-t*.733)*cos(t),sy=sx;
  const since=t-LANDS[0],again=t-LANDS[1];
  if(since>=0){const [a,b]=[[1.22,.72],[.93,1.1],[.98,1.04]][since]??(again>=0?[[1.09,.89],[.98,1.03]][again]??[1,1]:[1,1]);sx=a;sy=b;}
  else if(t>1&&abs(B.vy)>90){sx*=.93;sy*=1.1;}
  if(out<1){
    const rest=sx===1&&sy===1,X0=HX+B.x*2-WIDE*sx/2,X=rest?round(X0):X0,Y=round(LINE+(B.y+8)*(since>0?5:2)-13*out*out),deep=t?3:5,rim=t?2:3,S=set(X,Y,sx,sy,deep,rim),{x0,y0,w,h,kind}=S,a=1-out,hot=[1,.72,.36,.12][t]??0;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){const o=j*w+i,k=kind[o];if(k&&!(kind[o+w]&&kind[o+2*w]))for(let d=1;d<=2;d++)put(i+x0,j+y0+d,RED[0],.3*a);}
    const gleam=t>5&&t<12?X-14+(WIDE+40)*(t-5.5)/6:-99;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const o=j*w+i,k=kind[o];if(!k)continue;
      const x=i+x0,y=j+y0;if(x<2||y<2||x>W-3||y>H-3)continue;
      let v=0;
      if(k===2)v=kind[o-w]===1?3.2:2.2;
      else if(k===1){
        const up=kind[o-w]!==1?0:kind[o-2*w]!==1?1:2,low=kind[o+w]!==1?0:kind[o+2*w]!==1?1:2,left=kind[o-1]!==1,right=kind[o+1]!==1,m=(y+.5-S.top)/S.tall;
        const score=grain((i+j)*.55+P.u,(i-j*.8)*4+P.u);
        v=8.7-3.2*m+(score>.84?-1.5:score<.1?1.2:0);
        if(low===0)v=4;else if(low===1)v-=1;
        if(right)v-=1.1;if(left)v+=1.5;
        if(up===0)v=12.4;else if(up===1)v=10;
        const g=abs(x-(y-S.top)*-.5-gleam-8);if(g<2)v=min(12.6,v+(g<1?3.4:1.8));
        if(hot)v=mix(v,up===0?14:low===0?8.5:13.6,hot);
      }
      put(x,y,red(v),a);
    }
    // the light stays off the figures, so that they are never washed out
    const cx=X+WIDE*sx/2,cy=Y-14*sy;
    shine(cx,cy,46,(.36+.5*hot)*a);
    if(t<6)shine(HX,HY,58,exp(-t/1.7));
    if(since>=0&&since<4)shine(cx,LINE,40,.5*exp(-since/1.4));
    for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(kind[j*w+i]){const x=i+x0,y=j+y0;if(x>=0&&y>=0&&x<W&&y<H)glow[y*W+x]*=1-a;}
  }
  for(let j=lit[1];j<=lit[3];j++)for(let i=lit[0];i<=lit[2];i++){
    const o=j*W+i,v=glow[o]&&min(1,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)f.light[o]=round(84*v)|round(13*v)<<8|round(5*v)<<16;
  }
  return f;
}
