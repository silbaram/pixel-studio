// A second drawing of ui/crit-number, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: 128! slammed down huge and white-hot over a jagged star, a hard shake that dies away, the CRIT
// tag stamped on above it on the third picture, the cooling to fire, the hold with a shine running over it, the star folding
// away, then the tag, then the number that swells once and bursts; the place, the size, the times; 45 frames, nothing outside.
// New: heavy leaning figures of poured gold, cut by hand, with a bright and a dark half like polished metal, a thick side
// and a dark line around them that no light may touch, so that the mark behind the figures reads as well as they do. The
// star is cut in uneven blades, white, then gold, then orange, and goes dark in the middle to make room for the number.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=304,H=240,LAST=45,CX=152,CY=120,LINE=160,STAMP=3,{sin,cos,floor,ceil,round,min,max,abs,hypot,exp,atan2,sqrt,PI}=Math,TAU=PI*2;
const GOLD=ramp('#2a0710 #441012 #5e0f16 #80141a #a3191c #c22d1c #e0401c #f05e1f #ff7b22 #ff9a2e #ffb93b #ffd062 #ffe68a #fff3c4 #ffffff'),gold=v=>GOLD[clamp(round(v),0,14)];

// the letters on a field 28 high: their width, then their outline and its holes
const CUT={
  1:[14,'5 0 11 0 11 22 14 22 14 28 0 28 0 22 4 22 4 9 0 9 0 5'],
  2:[20,'0 5 5 0 15 0 20 5 20 12 10 22 20 22 20 28 0 28 0 21 13 9 13 7 12 6 8 6 7 7 7 9 0 9'],
  8:[20,'5 0 15 0 20 5 20 11 18 14 20 17 20 23 15 28 5 28 0 23 0 17 2 14 0 11 0 5/8 6 7 7 7 10 8 11 12 11 13 10 13 7 12 6/8 17 7 18 7 21 8 22 12 22 13 21 13 18 12 17'],
  '!':[8,'0 0 8 0 7 18 1 18/.5 21 7.5 21 7.5 28 .5 28'],
  C:[20,'5 0 15 0 20 5 20 10 13 10 13 7 12 6 8 6 7 7 7 21 8 22 12 22 13 21 13 18 20 18 20 23 15 28 5 28 0 23 0 5'],
  R:[20,'0 0 15 0 20 5 20 12 16.5 16 20.5 28 13 28 10 18 7 18 7 28 0 28/7 6 7 12 12 12 13 11 13 7 12 6'],
  I:[7,'0 0 7 0 7 28 0 28'],
  T:[20,'0 0 20 0 20 6.5 13.5 6.5 13.5 28 6.5 28 6.5 6.5 0 6.5'],
};
const word=(text,gap)=>{let at=0;const all=[...text].map(c=>{const [w,way]=CUT[c],x=at;at+=w+gap;return {x,w,edges:way.split('/').flatMap(one=>{const p=one.split(' ').map(Number);return p.flatMap((_,i)=>i%2?[]:[[p[i],p[i+1],p[(i+2)%p.length],p[(i+3)%p.length]]]);})};});all.wide=at-gap;return all;};
const NUMBER=word('128!',3),LABEL=word('CRIT',4);

// sets a word on its line: 1 is face, 2 the side below it, 3 the dark line around both. The lean goes in whole cells
const set=(text,X,Y,sx,sy,lean,deep,rim)=>{
  const x0=floor(X)-rim-1,y0=floor(Y-28*sy)-rim-1,w=ceil(X+text.wide*sx+28*sy*lean)+rim+2-x0,h=ceil(Y)+deep+rim+2-y0,kind=new Uint8Array(w*h);
  for(const g of text)for(let j=0;j<h;j++){
    const v=28-(Y-(j+y0+.5))/sy;if(v<=0||v>=28)continue;
    const cut=[],push=X+round((Y-(j+y0+.5))*lean);for(const [a,b,c,d] of g.edges)if(b<=v!==d<=v)cut.push(push+(g.x+a+(c-a)*(v-b)/(d-b))*sx);
    cut.sort((a,b)=>a-b);
    for(let q=0;q<cut.length;q+=2)for(let i=ceil(cut[q]-.5);i<cut[q+1]-.5;i++)kind[j*w+i-x0]=1;
  }
  for(let o=w*h-1;o>=0;o--)if(kind[o]===1)for(let k=1;k<=deep;k++)if(o+k*w<w*h&&!kind[o+k*w])kind[o+k*w]=2;
  if(rim)for(let j=rim;j<h-rim;j++)for(let i=rim;i<w-rim;i++){
    const o=j*w+i,k=kind[o];if(k!==1&&k!==2||[o-1,o+1,o-w,o+w].every(p=>kind[p]===1||kind[p]===2))continue;
    for(let b=-rim;b<=rim;b++)for(let a=-rim;a<=rim;a++)if(a*a+b*b<=rim*rim+1&&!kind[o+b*w+a])kind[o+b*w+a]=3;
  }
  return {x0,y0,w,h,kind,top:Y-28*sy,tall:28*sy};
};

const plan=keep(seed=>{
  const q=dice(seed,7),blades=Array.from({length:15},(_,i)=>({a:(i+q.in(-.26,.26))/15*TAU,far:q.in(.8,1.06)*[1.1,.82,1,.74,.94][i%5],dip:q.in(.5,.66)}));
  return {u:q()*256,blades,
    rush:Array.from({length:18},(_,i)=>({a:(i+q.in(-.4,.4))/18*TAU,from:q.in(66,80),far:q.in(24,50),long:q.in(22,46)*(i%3?1:1.4),fat:q.in(.6,2),t0:q.in(-.4,.4),life:q.in(3,5.6)})),
    chips:Array.from({length:15},()=>({a:q()*TAU,far:q.in(28,58),hold:q.in(.16,.28),life:q.in(7,13),size:q.in(3,6.5),at:q()*6.28,beat:q.in(.5,1.1)*(q()<.5?1:-1)})),
    knock:Array.from({length:9},(_,i)=>({side:i%2?1:-1,y:q.in(-13,13),far:q.in(12,30),long:q.in(6,15),life:q.in(4,7)})),
    ember:Array.from({length:12},(_,i)=>({a:q()*TAU,r:q.in(50,74),t0:4+i*1.75+q.in(0,1),life:q.in(9,15),rise:q.in(1,2.2),sway:q.in(1,3),at:q()*6.28,long:q.in(2,5)})).map(s=>({...s,life:min(s.life,40-s.t0)})),
    split:Array.from({length:46},()=>({x:q(),y:q(),far:q.in(20,62),hold:q.in(.2,.34),life:q.in(4.5,10),size:q.in(2,5.4),at:q()*6.28,beat:q.in(.5,1.2)*(q()<.5?1:-1)})),
    last:Array.from({length:14},(_,i)=>({a:(i+q.in(-.35,.35))/14*TAU,far:q.in(46,96),hold:q.in(.26,.4),life:q.in(5,10),long:q.in(9,24)}))};
});
// the shake: whole cells, back and forth, dying away
const shake=(t,size,life,u)=>t<0||t>=life?[0,0]:[round(sin(t*2.6+u)*size*(1-t/life)),round(cos(t*3.1+u*2)*size*.7*(1-t/life))];

export function render(n,seed=3){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);
  if(t<0||t>=LAST)return f;
  const P=plan(seed),glow=new Float32Array(W*H),lit=[W,H,0,0],calm=new Uint8Array(W*H);
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  const shine=(x,y,far,power,wide=1)=>{
    const x0=max(1,floor(x-far*wide)),x1=min(W-2,ceil(x+far*wide)),y0=max(1,floor(y-far)),y1=min(H-2,ceil(y+far));
    lit[0]=min(lit[0],x0);lit[1]=min(lit[1],y0);lit[2]=max(lit[2],x1);lit[3]=max(lit[3],y1);
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const d=((i+.5-x)/wide)**2+(j+.5-y)**2;if(d<far*far){const k=1-sqrt(d)/far,v=k*k*power,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const needle=(x,y,a,from,to,fat,v,fall,flat=1)=>{const c=cos(a),e=sin(a)*flat,steep=abs(e)>abs(c);for(let i=from;i<=to;i+=.7){const k=(i-from)/(to-from||1),h=round(fat*min(1,k*4)*(1-k)**.8);for(let z=-h;z<=h;z++)put(x+c*i+(steep?z:0),y+e*i+(steep?0:z),gold(v-fall*(1-k)-(z?1.4:0)));}};
  // a flat splinter that turns as it goes
  const splinter=(x,y,a,size,face,v)=>{const c=cos(a),e=sin(a),w=max(.45,size*.42*abs(face));for(let i=-size;i<=size;i+=.7)for(let z=-w;z<=w;z+=.7)if(abs(i)/size+abs(z)/w*.55<=1)put(x+c*i-e*z,y+e*i+c*z,gold(v+(z*face<0?1.6:-1)));};

  const [dx,dy]=t?shake(t,8,10,P.u):[0,0],fold=t<24?1:[1.06,1.04,.72,.3][t-24]??0;

  // the star
  if(fold){
    const big=(t<1?1.14:1+.09*exp(-(t-1)*.5))*fold*(1+.025*sin(t*.55)),R=78*big,heat=t<1?1:exp(-(t-.6)/2.4),X=CX+dx*.6,Y=CY+6+dy*.6,turn=-PI/2+.008*t,B=P.blades,m=B.length;
    const tip=B.flatMap((b,i)=>{const e=B[(i+1)%m],gap=(e.a-b.a+TAU)%TAU,boil=t<6?1:1+.07*(grain(i*37+P.u,floor(t/3)*29)-.5);return [[b.a,b.far*R*boil],[b.a+gap*.5,b.dip*R]];});
    const x0=max(2,floor(X-R*1.62)),x1=min(W-3,ceil(X+R*1.62)),y0=max(2,floor(Y-R*1.25)),y1=min(H-3,ceil(Y+R*1.25)),first=B[0].a;
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
      const px=(i+.5-X)/1.32,py=j+.5-Y,d=hypot(px,py);if(d>R*1.25)continue;
      let a=(atan2(py,px)-turn-first)%TAU;if(a<0)a+=TAU;a+=first;
      let q=0;while(q<2*m-1&&tip[q+1][0]<=a)q++;
      const [a0,r0]=tip[q],[a1,r1]=tip[(q+1)%(2*m)],end=q===2*m-1?a1+TAU:a1,s0=sin(a-a0)*r0,s1=sin(end-a)*r1,L=r0*r1*sin(end-a0)/(s0+s1),gap=(L-d)*(.55+.45*abs(py)/(d+1));
      if(gap<0)continue;
      let v;
      if(gap<1.6)v=2;
      else{
        // each blade has a lit and a shaded half; streaks run out to the points
        const half=q%2?1:-1,streak=grain(a*46+P.u,d*.1),z=d/R;
        v=5.6+3.6*smooth(.35,.95,z)+half*.8+(streak-.5)*3.2-2.6*smooth(.55,.15,z);
        if(gap<3.4)v+=2.6;
        v=mix(v,11+1.6*(1-z)+(streak-.5)*1.6,heat);
      }
      put(i,j,gold(v));
    }
  }

  // wedges of light flung outward by the slam
  for(const s of P.rush){
    const age=t+.5-s.t0;if(age<=0||age>=s.life)continue;
    const k=age/s.life,d=s.from+s.far*(1-exp(-.5*age)),end=min(d+s.long*(1-k)**.7,142/max(.05,abs(cos(s.a)))-d*.42,104/max(.05,abs(sin(s.a))));
    if(end>d+3)needle(CX+cos(s.a)*d*.42,CY+4,s.a,d,end,s.fat*(1-k*.6),13-5.6*k,5,.86);
  }
  for(const s of P.chips){
    const age=t+.4;if(age>=s.life)continue;
    const k=age/s.life,d=42+s.far*(1-exp(-s.hold*age));splinter(CX+cos(s.a)*d*1.32,CY+6+sin(s.a)*d*.86,s.a+s.at+age*s.beat*.3,s.size*(1-k)**.6,cos(s.at+age*s.beat),12.6-6.4*k);
  }
  // embers: thin flecks that climb off the star
  for(const s of P.ember){
    const age=t-s.t0;if(age<0||age>=s.life)continue;
    const k=age/s.life;for(let i=0;i<s.long*(1-k)+1;i++)put(CX+cos(s.a)*s.r*1.3+sin(s.at+(age-i*.4)*.4)*s.sway,CY+sin(s.a)*s.r*.7-s.rise*age+i,gold(10.8-6*k-i));
  }

  // a word, from its cells: what faces up is bright, polished metal breaks from light to dark in the middle
  const strike=(S,face,a=1,white=0,shade=1.6)=>{
    const {x0,y0,w,h,kind}=S;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const o=j*w+i,k=kind[o],x=i+x0,y=j+y0;if(!k||x<2||y<2||x>W-3||y>H-3)continue;
      calm[y*W+x]=1;
      let v=0;
      if(k===2)v=kind[o-w]===1?4.6:3.2;
      else if(k===1){
        const up=kind[o-w]!==1?0:kind[o-2*w]!==1?1:2,low=kind[o+w]!==1?0:kind[o+2*w]!==1?1:2;
        v=face((y+.5-S.top)/S.tall,x,y);
        if(low===0)v-=3.4;else if(low===1)v-=1.4;
        if(kind[o+1]!==1)v-=shade;else if(kind[o-1]!==1)v+=1.2;
        if(up===0)v=14;else if(up===1)v=max(v,12.4);
        if(white)v=mix(v,up===0?14:low===0?10:13.6,white);
      }
      put(x,y,gold(v),a);
    }
  };

  // the number: down from huge, a stiff spring, then still on its line; it swells once and is gone
  if(t<33){
    let s=2*(1+.78*exp(-t*.87)*cos(t*1.27)),sx=s,sy=s;
    if(t>6){sx=sy=2;}
    const go=t-29;if(go>=0){[sx,sy]=[[2.12,1.86],[2.26,1.74],[2.16,1.84],[2.44,2.44]][go];}
    const rest=sx===2&&sy===2,X0=CX+dx-(NUMBER.wide*sx+28*sy*.25)/2,X=rest?round(X0):X0,Y=LINE+dy+(rest?0:round((sy-2)*(go<0?10:6))),hot=t<1?1:t===1?.62:t===2?.3:go===3?1:0;
    const S=set(NUMBER,X,Y,sx,sy,.25,t<2?7:5,3),gleam=t>10&&t<20?X-30+(NUMBER.wide*2+100)*smooth(10.5,19.5,t):-999;
    strike(S,(m,x,y)=>{
      const speck=grain(x*.9+P.u,y*2.2);
      let v=m<.56?12.6-3.4*m:7.4+4.4*(m-.56)/.44;            // the bright half above, the dark one below it, light again at the foot
      v+=speck>.86?-1.1:speck<.1?.9:0;
      const g=abs(x+(y-S.top)*.7-gleam-20);return g<7?max(v,g<3?14:12.6):v;
    },1,hot);
  }

  // the tag: comes down on the number from above, sits, and flies off first
  if(t>=STAMP-1&&t<30){
    const k=t-STAMP,off=t-28,z=k<0?1.5:[1.12,.95,1.03][k]??1,[lx,ly]=shake(k,4,5,P.u+2),wide=LABEL.wide*.75+22,X=CX-20+dx+lx-wide*z/2,foot=96+dy+ly-(k<0?16:0)-(off>=0?[2,7][off]:0),tall=31*z*(k===0?.86:1),x0=floor(X)-3,x1=ceil(X+wide*z+tall*.25)+3,hot=k<=0?1:k===1?.5:off>=0?[.4,1][off]:0;
    for(let j=floor(foot-tall)-3;j<=foot+5;j++)for(let i=x0;i<=x1;i++){
      const y=j+.5-(foot-tall),x=i+.5-X-round((foot-j)*.25),w=wide*z,far=max(-x,x-w,-y,y-tall),corner=max(0,5-min(x,w-x)-min(y,tall-y));if(far>2.4||corner>3.4)continue;
      if(i<2||j<2||i>W-3||j>H-3)continue;calm[j*W+i]=1;
      let v=0;
      if(far<=0&&corner<=0){v=y<1.6?10.6:y<3?8.2:y>tall-2.4?2.6:6.4-2.6*y/tall+(grain(x*.2+P.u,y*3)-.5)*1.4;if(hot)v=mix(v,12,hot);}
      put(i,j,gold(v));
    }
    const s=.75*z,S=set(LABEL,X+11*z,foot-5*z*(k===0?.86:1),s,s*(k===0?.86:1),.25,2,1);
    // the letters of the tag stay dark on white while it glows, white on red once it has cooled
    for(let j=0;j<S.h;j++)for(let i=0;i<S.w;i++){const o=j*S.w+i,q=S.kind[o],x=i+S.x0,y=j+S.y0;if(!q)continue;const m=(y+.5-S.top)/S.tall;put(x,y,gold(hot>.45?q===1?3:9:q===1?S.kind[o-S.w]!==1?14:m<.55?13.4:12:q===2?3:1));}
  }
  // what the stamp knocks loose, sideways out from under it
  for(const s of P.knock){
    const age=t-STAMP;if(age<0||age>=s.life)continue;
    const k=(age+.6)/(s.life+.6),x=CX-20+s.side*(44+s.far*(1-exp(-.6*(age+.5)))),L=s.long*(1-k)**.7;for(let i=0;i<=L;i++)put(x+s.side*(4-i),82+s.y-(4-i)*s.side*.25,gold(13-6*k-4*i/L));
  }

  // the end: the number breaks into splinters and long needles
  if(t>=33){
    const age=t-33,X=CX-NUMBER.wide-3,Y=LINE-56;
    if(age<2)for(let i=0;i<8;i++)needle(CX,CY+12,i/8*TAU+.3+.2*sin(i*5),age*24,[70,96][age]*[1,.45,.8,.4][i%4],3.4-age*1.6,13.6-age,2,.55);
    for(const s of P.last){const g=age+.6;if(g>=s.life)continue;const k=g/s.life,d=14+s.far*(1-exp(-s.hold*g)),L=s.long*(1-k)**.7;needle(CX,CY+10,s.a,max(8,d-L),d,.7-k*.4,12.6-5*k,4.6,.72);}
    for(const s of P.split){
      const g=age+.5;if(g>=s.life)continue;
      const k=g/s.life,x=X+s.x*NUMBER.wide*2,y=Y+s.y*56,a=atan2((y-CY-10)*1.3,x-CX),d=s.far*(1-exp(-s.hold*g));splinter(x+cos(a)*d,y+sin(a)*d*.8,s.at+g*s.beat*.4,s.size*(1-k)**.6,cos(s.at+g*s.beat),12.8-6*k);
    }
  }

  // the light: warm around the star, never on the figures or the tag
  if(t<33)shine(CX,CY+6,88,t<1?1:.36*(fold||.5)+.6*exp(-t/2.2),1.35);
  else shine(CX,CY+8,72,.9*exp(-(t-33)/2.2),1.3);
  if(t>=STAMP&&t<STAMP+5)shine(CX-20,82,52,.6*exp(-(t-STAMP)/1.6),1.3);
  for(let j=lit[1];j<=lit[3];j++)for(let i=lit[0];i<=lit[2];i++){
    const o=j*W+i,v=glow[o]&&!calm[o]&&min(1,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)f.light[o]=round(56*v)|round(18*v)<<8|round(v)<<16;
  }
  return f;
}
