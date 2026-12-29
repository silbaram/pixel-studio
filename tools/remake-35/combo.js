// A second drawing of ui/combo-counter, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: x5 COMBO rushes in from the left, stops dead on the third picture, the count swells on the
// fifteenth, a bar below runs out until the thirty-third, then all of it draws back and is off to the right; the place, the
// size, magenta and white; 44 frames, nothing outside. `count` goes from 1 to 10 and the whole stays in the middle.
// New: heavy leaning letters cut by hand on one line, the count twice as tall as the word. They lean into the stop and swing
// back, and while they fly their rows trail streaks instead of ghosts. The bar is a slot with a bright head and notches.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=416,H=200,LAST=44,LINE=124,HIT=3,BEAT=15,FILL=9,OUT=33,{sin,cos,floor,ceil,round,min,max,abs,exp,sqrt,PI}=Math,TAU=PI*2;
const PINK=ramp('#1a0516 #2c0825 #3d0a33 #570f4a #701560 #901b78 #b0228f #d32fb0 #f53cd1 #fa61dc #ff86e6 #ffacee #ffd2f6 #ffe9fb #ffffff'),pink=v=>PINK[clamp(round(v),0,14)];

// the letters on a field 28 high: their width, then their outline and its holes
const CUT={
  x:[19,'0 10 7 10 9.5 14.5 12 10 19 10 13.5 19 19 28 12 28 9.5 23.5 7 28 0 28 5.5 19'],
  0:[20,'5 0 15 0 20 5 20 23 15 28 5 28 0 23 0 5/8 6 7 7 7 21 8 22 12 22 13 21 13 7 12 6'],
  1:[14,'5 0 11 0 11 22 14 22 14 28 0 28 0 22 4 22 4 9 0 9 0 5'],
  2:[20,'0 5 5 0 15 0 20 5 20 12 10 22 20 22 20 28 0 28 0 21 13 9 13 7 12 6 8 6 7 7 7 9 0 9'],
  3:[20,'0 5 5 0 15 0 20 5 20 11 17.5 14 20 17 20 23 15 28 5 28 0 23 0 19 7 19 7 21 8 22 12 22 13 21 13 18 12 17 7 17 7 11 12 11 13 10 13 7 12 6 8 6 7 7 7 9 0 9'],
  4:[21,'9 0 18 0 18 16.5 21 16.5 21 22 18 22 18 28 11 28 11 22 0 22 0 16.5/11.5 6 5.4 16.5 11.5 16.5'],
  5:[20,'0 0 19 0 19 6 7 6 7 10 15 10 20 15 20 23 15 28 5 28 0 23 0 19 7 19 7 21 8 22 12 22 13 21 13 17 12 16 0 16'],
  6:[20,'5 0 15 0 20 5 20 9 13 9 13 7 12 6 8 6 7 7 7 11 15 11 20 16 20 23 15 28 5 28 0 23 0 5/7 17 7 21 8 22 12 22 13 21 13 18 12 17'],
  7:[20,'0 0 20 0 20 7 12 28 4 28 12 7 0 7'],
  8:[20,'5 0 15 0 20 5 20 11 18 14 20 17 20 23 15 28 5 28 0 23 0 17 2 14 0 11 0 5/8 6 7 7 7 10 8 11 12 11 13 10 13 7 12 6/8 17 7 18 7 21 8 22 12 22 13 21 13 18 12 17'],
  9:[20,'15 28 5 28 0 23 0 19 7 19 7 21 8 22 12 22 13 21 13 17 5 17 0 12 0 5 5 0 15 0 20 5 20 23/13 11 13 7 12 6 8 6 7 7 7 10 8 11'],
  C:[20,'5 0 15 0 20 5 20 10 13 10 13 7 12 6 8 6 7 7 7 21 8 22 12 22 13 21 13 18 20 18 20 23 15 28 5 28 0 23 0 5'],
  O:[20,'5 0 15 0 20 5 20 23 15 28 5 28 0 23 0 5/8 6 7 7 7 21 8 22 12 22 13 21 13 7 12 6'],
  M:[26,'0 0 7 0 13 10 19 0 26 0 26 28 19 28 19 13 15 20 11 20 7 13 7 28 0 28'],
  B:[20,'0 0 15 0 19 4 19 11 17 14 20 17 20 24 16 28 0 28/7 6 7 11 11 11 12 10 12 7 11 6/7 17 7 22 12 22 13 21 13 18 12 17'],
};
const word=(text,gap)=>{let at=0;const all=[...text].map(c=>{const [w,way]=CUT[c],x=at;at+=w+gap;return {x,w,edges:way.split('/').flatMap(one=>{const p=one.split(' ').map(Number);return p.flatMap((_,i)=>i%2?[]:[[p[i],p[i+1],p[(i+2)%p.length],p[(i+3)%p.length]]]);})};});all.wide=at-gap;return all;};
const LABEL=word('COMBO',3),COUNTS=Array.from({length:10},(_,i)=>word('x'+(i+1),3));

// sets a word on its line: 1 is face, 2 the side below it, 3 the dark line around both. The lean goes in whole cells;
// `heads` holds the first cell of every letter in every row, where a streak may hang on
const set=(text,X,Y,sx,sy,lean,deep,rim)=>{
  const x0=floor(X)-rim-1,y0=floor(Y-28*sy)-rim-1,w=ceil(X+text.wide*sx+28*sy*lean)+rim+2-x0,h=ceil(Y)+deep+rim+2-y0,kind=new Uint8Array(w*h),heads=[];
  for(const g of text)for(let j=0;j<h;j++){
    const v=28-(Y-(j+y0+.5))/sy;if(v<=0||v>=28)continue;
    const cut=[],push=X+round((Y-(j+y0+.5))*lean);for(const [a,b,c,d] of g.edges)if(b<=v!==d<=v)cut.push(push+(g.x+a+(c-a)*(v-b)/(d-b))*sx);
    cut.sort((a,b)=>a-b);if(cut.length)heads.push([ceil(cut[0]-.5),j+y0]);
    for(let q=0;q<cut.length;q+=2)for(let i=ceil(cut[q]-.5);i<cut[q+1]-.5;i++)kind[j*w+i-x0]=1;
  }
  for(let o=w*h-1;o>=0;o--)if(kind[o]===1)for(let k=1;k<=deep;k++)if(o+k*w<w*h&&!kind[o+k*w])kind[o+k*w]=2;
  for(let j=rim;j<h-rim;j++)for(let i=rim;i<w-rim;i++){
    const o=j*w+i,k=kind[o];if(k!==1&&k!==2||[o-1,o+1,o-w,o+w].every(p=>kind[p]===1||kind[p]===2))continue;
    for(let b=-rim;b<=rim;b++)for(let a=-rim;a<=rim;a++)if(a*a+b*b<=rim*rim+1&&!kind[o+b*w+a])kind[o+b*w+a]=3;
  }
  return {x0,y0,w,h,kind,heads,top:Y-28*sy,tall:28*sy};
};

const plan=keep(seed=>{
  const q=dice(seed,9),line=(t0,i,m)=>({y:round(44+112*(i+q.in(.1,.9))/m),x:q.in(-40,330),v:q.in(34,58),long:q.in(26,84),t0:t0+q.in(-.5,2.2),life:q.in(3.4,7),fat:q()<.3});
  return {u:q()*256,
    rush:[...Array.from({length:15},(_,i)=>line(-1,i,15)),...Array.from({length:14},(_,i)=>line(OUT+1.6,i,14))],
    burst:Array.from({length:13},(_,i)=>({a:(i+q.in(-.32,.32))/13*TAU,long:q.in(44,62)*[1.25,.86,1.05,.8][i%4],fat:q.in(3,5.4)})),
    skid:Array.from({length:10},()=>({x:q(),y:q.in(5,13),far:q.in(26,70),long:q.in(9,24),t0:HIT+q.in(-.2,.8),life:q.in(3.5,6.5)})),
    beat:Array.from({length:12},(_,i)=>({a:(i+q.in(-.3,.3))/12*TAU,from:q.in(44,52),far:q.in(14,30),long:q.in(8,19),life:q.in(3.2,5.6),fat:q()<.4}))};
});

export function render(n,seed=6,count=5){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);
  if(t<0||t>=LAST)return f;
  const P=plan(seed),NUM=COUNTS[clamp(round(Number(count))||1,1,10)-1],BIG=NUM.wide*2,ALL=BIG+10+LABEL.wide,X0=round(W/2-ALL/2-5),glow=new Float32Array(W*H),lit=[W,H,0,0],calm=new Uint8Array(W*H);
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>5&&y>1&&x<W-6&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  const shine=(x,y,far,power,wide=1)=>{
    const x0=max(1,floor(x-far*wide)),x1=min(W-2,ceil(x+far*wide)),y0=max(1,floor(y-far)),y1=min(H-2,ceil(y+far));
    lit[0]=min(lit[0],x0);lit[1]=min(lit[1],y0);lit[2]=max(lit[2],x1);lit[3]=max(lit[3],y1);
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const d=((i+.5-x)/wide)**2+(j+.5-y)**2;if(d<far*far){const k=1-sqrt(d)/far,v=k*k*power,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const needle=(x,y,a,from,to,fat,v,fall,flat)=>{const c=cos(a),e=sin(a)*flat,steep=abs(e)>abs(c);for(let i=from;i<=to;i+=.7){const k=(i-from)/(to-from||1),h=round(fat*min(1,k*4)*(1-k)**.8);for(let z=-h;z<=h;z++)put(x+c*i+(steep?z:0),y+e*i+(steep?0:z),pink(v-fall*(1-k)-(z?1.4:0)));}};

  // where the words are, how far they lean, how much of them has gone into streaks
  const run=X0-14-ALL*.08,room=min(76,W-22-(X0+ALL)-12),go=t-OUT;
  const slide=t<HIT?-run*(1-t/HIT)**2:go>=0?[-6,-9,8,.46*room,room][go]??room:[6,3,-2,-1][t-HIT]??0;
  const lean=t<HIT?.34:go>=0?[.13,.04,.3,.42,.46][go]??.46:[.5,.36,.17,.21][t-HIT]??.25,stretch=t<HIT?1.08:go>2?1.08:1;
  const gone=t<HIT?[.5,.2,0][t]:go>=3?[.34,.72][go-3]??1:0,haste=t<HIT?[70,54,26][t]:go>=2?[20,46,70][go-2]??0:0;
  const swell=[.96,1.24,1.14,1.05,.98][t-BEAT+1]??1,shove=[0,5,4,2,0][t-BEAT+1]??0;

  // lines of speed: they run on after the stop and thin out
  for(const s of P.rush){
    const age=t-s.t0;if(age<0||age>=s.life)continue;
    const k=age/s.life,x1=min(W-8-(s.y*7%23),s.x+s.v*age),x0=max(8+s.y*5%19,s.x+s.v*age-s.long*(1-k*.6));
    for(let x=x0;x<=x1;x++){const m=(x1-x)/(s.long*(1-k*.6));put(x,s.y,pink(13-6*m-3.4*k));if(s.fat&&m>.06&&m<.5)put(x,s.y+1,pink(9-5*m-3*k));}
  }
  // the stop: wedges of light behind the count, sparks that skid on along the line
  const MX=X0+BIG/2+4,MY=LINE-26;
  if(t>=HIT&&t<HIT+3){const [from,to,fat,v]=[[0,1,1,14],[.55,1.2,.5,11.5],[.95,1.3,.2,8.6]][t-HIT];if(t===HIT)for(const s of P.burst)needle(MX,MY,s.a,0,s.long+3,s.fat+2.4,6,0,.72);for(const s of P.burst)needle(MX,MY,s.a,s.long*from,s.long*to,s.fat*fat,v,t===HIT?-4:4,.72);}
  for(const s of P.skid){
    const age=t-s.t0;if(age<0||age>=s.life)continue;
    const k=age/s.life,x=X0+s.x*ALL*.8+s.far*(1-exp(-.5*age))+14,L=s.long*(1-k)**.7;for(let i=0;i<=L;i++)put(x-i,LINE+s.y,pink(12.6-6*k-5*i/L));
  }
  for(const s of P.beat){
    const age=t-BEAT;if(age<0||age>=s.life)continue;
    const k=(age+.4)/(s.life+.4),d=s.from*(BIG/80)**.5+s.far*(1-exp(-.6*(age+.5))),L=s.long*(1-k)**.6;needle(MX+cos(s.a)*8,MY-3,s.a,d,d+L,s.fat?1-k:.3,13.4-5*k,3.4,.8);
  }

  // a word from its cells; rows that have gone into streaks are left out
  const strike=(S,face,white)=>{
    const {x0,y0,w,h,kind}=S;
    if(haste)for(const [x,y] of S.heads){const g=grain(y*5.3+P.u,x*.02+t*7);if(g<.42)continue;const L=min(haste*(g-.3)*1.3,x-8-24*grain(y*3.7,P.u));for(let i=1;i<L;i++)put(x-i,y,pink(9.4-6*i/L-(gone>.5?1:0)));}
    for(let j=0;j<h;j++){
      const y=j+y0;if(gone&&grain(floor(y/2)*13.7+P.u,t*11+.5)<gone)continue;
      for(let i=0;i<w;i++){
        const o=j*w+i,k=kind[o],x=i+x0;if(!k||x<6||y<2||x>W-7||y>H-3)continue;
        let v=0;calm[y*W+x]=1;
        if(k===2)v=kind[o-w]===1?4.4:3;
        else if(k===1){
          const up=kind[o-w]!==1?0:kind[o-2*w]!==1?1:2,low=kind[o+w]!==1?0:kind[o+2*w]!==1?1:2;
          v=face((y+.5-S.top)/S.tall,x,y);
          if(low===0)v-=3;else if(low===1)v-=1.2;
          if(kind[o+1]!==1)v-=1.4;else if(kind[o-1]!==1)v+=1.2;
          if(up===0)v=14;else if(up===1)v=max(v,12.4);
          const g=abs(x+(y-LINE+56)*.6-gleam);if(g<6)v=max(v,g<2.6?14:12.4);
          if(white)v=mix(v,up===0?14:low===0?10:13.7,white);
        }
        f.color[y*W+x]=pink(v);
      }
    }
  };
  const gleam=t>18&&t<27?X0-12+(ALL+70)*smooth(18.4,26.6,t):-999,flash=t===HIT?1:t===HIT+1?.45:0;
  if(gone<1){
    const right=X0+slide+BIG,x=right-BIG*swell*stretch;
    strike(set(LABEL,round(right+10+shove),LINE,stretch,1,lean,3,2),m=>12.6-4.6*m,max(flash,t===BEAT?.4:0));
    // scored across below the middle, like the wake of its own speed
    strike(set(NUM,swell===1&&stretch===1?round(x):x,LINE,2*swell*stretch,2*swell,lean,5,3),(m,i,j)=>12.8-5*m+(grain(i*.35+P.u,j*3.1)-.5)*1.5-(m>.5&&(LINE-j+60)%6===0?1.8:0),max(flash,[1,.4][t-BEAT]??0));
  }

  // the bar: a dark slot; what is left of the time is bright, and flickers when it is nearly over
  if(t>=6&&t<=OUT){
    const open=smooth(5,FILL,t),left=clamp(1-(t-FILL)/(OUT-FILL),0,1),wide=round((ALL-4)*open),X=X0+slide,y0=LINE+14,end=round((ALL-4)*left*open),low=left<.28&&t%4<2;
    for(let j=-2;j<=7;j++)for(let i=-2;i<=wide+1;i++){
      const x=X+i+round((6-j)*.25),y=y0+j,edge=i<0||j<0||j>5||i>=wide;if((i<-1||i>wide)&&(j<-1||j>6)||x<6||x>W-7)continue;
      const on=!edge&&i<end,head=end-i;
      calm[y*W+floor(x)]=1;f.color[y*W+floor(x)]=pink(edge?0:on?(head<=3?14:(j<1?12.4:j<4?9.6:7.4)+(low?2.4:0)-(i%16===15?3:0)):j<1?2:3.4);
    }
    if(end>2)shine(X+end,y0+3,15,.55);
  }

  // the light: magenta behind the words, never on them
  if(t<OUT+4){
    const a=(1-gone)*(t<HIT?.6:1);
    shine(X0+ALL/2+slide,LINE-22,64,.34*a,1.9);
    const hit=t>=HIT?exp(-(t-HIT)/2):0,beat=t>=BEAT?exp(-(t-BEAT)/2):0;if(max(hit,beat)>.05)shine(MX,MY,72,max(hit,.8*beat),1.4);
  }
  for(let j=lit[1];j<=lit[3];j++)for(let i=lit[0];i<=lit[2];i++){
    const o=j*W+i,v=glow[o]&&!calm[o]&&min(1,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)f.light[o]=round(60*v)|round(6*v)<<8|round(50*v)<<16;
  }
  return f;
}
