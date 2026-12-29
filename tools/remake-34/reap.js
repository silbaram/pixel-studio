// A second drawing of melee/scythe-reap, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the glint before the reap, the slow broad half-turn from the right through the front to the
// left with its easing in and out, the held breath at the end of it, and the tearing off that begins at the tail and runs
// up to the point; a deep purple body, a cold jade edge; the place, the size and the slant; 63 frames, nothing outside.
// New: the body is heavy cloth of shadow whose tatters hang back while it swings and drift past when it stops, a gleam runs
// along the still blade, and what is torn off is two things that move unlike each other: hair-thin threads of cold that keep
// gliding the way the blade went, and purple mist that stops at once, curls in on itself and rises.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=368,H=232,LAST=63,{sin,cos,floor,ceil,round,min,max,abs,hypot,exp,atan2,sqrt,PI}=Math,TAU=PI*2;
const NIGHT=ramp('#07040c #100819 #170b27 #1f0f33 #2a1443 #361a52 #432463 #503174 #5f3f88 #75539e #8e6bb5'),night=v=>NIGHT[clamp(round(v),0,10)];
const JADE=ramp('#0a1f24 #123238 #1c4a4c #2b6963 #428c7e #5fb39f #7fd6c0 #a6ebd8 #c8f8e8 #e4fff6 #ffffff'),jade=v=>JADE[clamp(round(v),0,10)];

// the swing: a circle seen at a slant. `at` gives a point on it, `on` the radius and the way made at a cell
const X=184,Y=130,R=104,SY=.6,K=.1,ROT=.08,A0=-.5,SPAN=3.5,WIDE=62,C=cos(ROT),N=sin(ROT);
const at=(r,u)=>{const a=A0+u,p=cos(a)*r,q=sin(a)*r*SY-K*(R-r);return [X+p*C-q*N,Y+p*N+q*C];};
const on=(i,j)=>{
  const dx=i-X,dy=j-Y,p=dx*C+dy*N,m=dy*C-dx*N+K*R,A=SY*SY-K*K,B=m*K,r=(-B+sqrt(B*B+A*(p*p*SY*SY+m*m)))/A;
  return [r,((atan2((m-K*r)/SY,p)-A0+1)%TAU+TAU)%TAU-1];
};
const fine=u=>{const a=A0+u;return (SY+K*sin(a))/hypot(sin(a),cos(a)*SY);};
const way=u=>{const [x,y]=at(R,u-.02),[x2,y2]=at(R,u+.02);return atan2(y2-y,x2-x);};

// when it swings, when it holds its breath, when it is torn
const WIND=2.4,STOP=12.6,TEAR=16.8,GONE=33.3;
const turned=t=>{const k=clamp((t-WIND+.35)/(STOP-WIND),0,1);return SPAN*(.5-.5*cos(PI*k))+(t>STOP?.075*sin((t-STOP)*.95)*exp(-(t-STOP)*.32):0);};
const front=t=>t<TEAR?-1:-.25+(SPAN+.6)*((t-TEAR)/(GONE-TEAR))**1.12,when=u=>TEAR+(GONE-TEAR)*(max(0,u+.25)/(SPAN+.6))**(1/1.12);
const broad=v=>v<=0||v>=1?0:v**.95*(1-v)**.6*1.97;

const plan=keep(seed=>{
  const q=dice(seed,5);
  return {u:q()*256,v:q()*256,
    tatters:Array.from({length:13},(_,i)=>({u:SPAN*(i+q.in(.1,.9))/13,w:q.in(.24,.5),h:i%3===1?q.in(.4,.58):q.in(.12,.36)})),
    cold:Array.from({length:28},(_,i)=>{const u=SPAN*clamp((i+q())/28,.01,.985);return {u,r:q.in(-3,3),out:q()<.3?q.in(-15,-4):q.in(3,19),far:q.in(52,128),hold:q.in(.04,.075),t0:when(u)-q.in(.3,2),life:q.in(20,33),long:q.in(26,66),bow:q.in(.8,2.8),beat:q.in(.05,.1),at:q()*6.28,fat:q()<.36,hot:q.in(0,1)};}).map(s=>({...s,life:min(s.life,58-s.t0)})),
    mist:Array.from({length:19},(_,i)=>{const u=SPAN*(.05+.88*(i+q.in(.1,.9))/19),d=q.in(.16,.62),b=WIDE*broad(u/SPAN),[x,y]=at(R-3-b*d,u);return {x,y,a:way(u)+PI+q.in(-.25,.45),hand:q()<.78?1:-1,curl:q.in(-.01,.022),more:q.in(.0012,.0034),long:q.in(34,74),wide:q.in(2,5.2)*(.55+.45*min(1,b/30)),push:q.in(5,13),rise:q.in(.3,.72),t0:when(u)-q.in(1,3),life:q.in(23,35),tone:q.in(6.2,8.8),g:q()*256};}).map(s=>({...s,life:min(s.life,57-s.t0)})),
    fray:Array.from({length:5},()=>({u:q.in(.1,.5),d:q.in(7,24),long:q.in(.16,.4),t0:q.in(-.4,1),v:q.in(5.5,8)}))};
});

export function render(n,seed=13){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);
  if(t<0||t>=LAST)return f;
  const P=plan(seed),glow=new Float32Array(W*H),lit=[W,H,0,0];
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  const shine=(x,y,reach,power)=>{
    const x0=max(1,floor(x-reach)),x1=min(W-2,ceil(x+reach)),y0=max(1,floor(y-reach)),y1=min(H-2,ceil(y+reach));
    lit[0]=min(lit[0],x0);lit[1]=min(lit[1],y0);lit[2]=max(lit[2],x1);lit[3]=max(lit[3],y1);
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const d=(i+.5-x)**2+(j+.5-y)**2;if(d<reach*reach){const k=1-sqrt(d)/reach,v=k*k*power,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const G=[.55,1,.72][t]??0,E=[.55,1,.86,.6,.36,.18][t-12]??0;
  // the edge is drawn last and gets a dark line where nothing lies beside it
  const rim=[],mark=new Uint8Array(W*H),cold=(x,y,v)=>{x=floor(x);y=floor(y);if(x<2||y<2||x>W-3||y>H-3)return;const o=y*W+x;f.color[o]=jade(v);if(!mark[o]){mark[o]=1;rim.push(o);}};
  const needle=(x,y,a,L,fat,v,fall)=>{const c=cos(a),e=sin(a),steep=abs(e)>abs(c);for(let i=0;i<=L;i+=.7){const k=i/L,h=round(fat*(1-k)**1.5);for(let z=-h;z<=h;z++)cold(x+c*i+(steep?z:0),y+e*i+(steep?0:z),v-fall*k-(z?1.4:0));}};

  const head=turned(t),cut=front(t),speed=(turned(t)-turned(t-1))/.5,late=(turned(t-1.6)-turned(t-3.2))/.8,sway=.5*late-(t>STOP-1?.26*exp(-(((t-STOP-2.6)/2.6)**2)):0);

  // purple mist: it has stopped where it was torn off, winds up and rises, and wears through
  for(const s of P.mist){
    const age=t-s.t0;if(age<0||age>=s.life)continue;
    const k=age/s.life,go=s.push*(1-exp(-.5*age)),L=s.long*smooth(-7,10,age)*(1-.3*k),wind=.2+1.1*smooth(-2,24,age);
    let x=s.x-cos(s.a)*go,y=s.y-sin(s.a)*go-s.rise*age-.006*age*age,a=s.a;
    for(let i=0;i<=L;i+=.75){
      const m=i/L,w=s.wide*(m<.2?smooth(-.2,.2,m):((1-m)/.8)**.8)*(1-.6*k)+.4,c=cos(a),e=sin(a);
      for(let z=-w;z<=w;z+=.7){
        const v=z/w;if(i<L*.42*grain(v*15+s.g,s.g+.5)-1||i>L*(1.25-.6*grain(v*13+s.g,s.g+40)))continue;const g=grain(i*.42+s.g,v*11+s.g*3+age*.2);if(g<1.25*smooth(.3,1.12,k)*(.75+.5*m+.2*abs(v)))continue;
        const up=-c*v; // the side that looks up catches the last light
        put(x-e*z,y+c*z,night(s.tone*(1-.5*k)+up+3.2*(g-.5)-2.4*m+(up>.6?1.4:0)),1);
      }
      x+=c*.75;y+=e*.75;a-=s.hand*(s.curl+s.more*i)*wind*.75;
    }
  }

  // the body
  if(head>.02&&cut<SPAN+.4){
    const u0=max(0,cut-.5),box=[1e9,1e9,-1e9,-1e9];
    for(let i=0;i<=30;i++)for(const r of [R+2,R-WIDE-2]){const [x,y]=at(r,mix(u0,head,i/30));box[0]=min(box[0],x);box[1]=min(box[1],y);box[2]=max(box[2],x);box[3]=max(box[3],y);}
    const x0=max(2,floor(box[0])-3),y0=max(2,floor(box[1])-3),x1=min(W-3,ceil(box[2])+3),y1=min(H-3,ceil(box[3])+3),short=min(1,head/1.9)**.8,ripped=cut>-1;
    const gleam=t>STOP-.5&&t<TEAR+3?mix(-.3,SPAN+.3,(t-STOP+.5)/(TEAR-STOP+2)):-9;
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
      const [r,u]=on(i+.5,j+.5);if(r>R+1.5||r<R-WIDE-1||u<0||u>head)continue;
      const thin=fine(u),depth=(R-r)*thin,v=u/head,b=5.2*(v<.72?smooth(-.12,.72,v)**1.3:((1-v)/.28)**.6)*min(1,head/1.2);
      if(depth>-.6&&depth<max(.9,b)){
        if(ripped&&u<cut+.5*(grain(u*70+P.v,depth*5)-.35))continue;
        const near=abs(u-gleam);cold(i,j,depth>b*.62?6-(v<.4?(1-v/.4)*2.6:0):10-(v<.55?(1-v/.55)*4.4:0)-(t>STOP?min(1.6,(t-STOP)*.3):0)+(near<.3?3*(1-near/.3):0));continue;
      }
      const w=max(1/thin,WIDE*short*broad(v)),d=(R-r)/w;if(d>1.05||d<0)continue;
      // tatters: cut on a slant that follows the swing late
      const lean=u+(sway*1.2+.16)*d,strand=grain(lean*8+P.v,d*88+P.u);
      let far=.4;for(const e of P.tatters){const k=(lean-e.u)/e.w;if(k>0&&k<1)far=max(far,.4+e.h*smooth(0,.16,k)*(1-k)**.8);}
      far+=.2*(grain(lean*95+P.u,P.v+t*.2)-.5);if(d>far)continue;
      if(ripped&&u<cut+1.05*(grain((u+d*.42)*22+P.u,d*34+P.v)-.42)+.16*d)continue;
      const loose=max(0,d-.3)*smooth(.62,.2,strand)*smooth(1,5,head*3);if(loose>.36)continue;
      cell(i,j,10.6-8*d**.6+(strand-.5)*6-(depth<b+1.6?2.4:0)+((far-d)*w*thin<1.5?1.6:0));
    }
    // the hook of the blade runs on past the body
    if(cut<SPAN-.1){
      const L=mix(12,24,smooth(0,2,head))+16*E,fat=2.4+1.2*E;
      for(let i=-9;i<=L;i+=.6){const k=max(0,i)/L,h=fat*(1-k)**1.1;for(let z=0;z<=h;z+=.6){const [x,y]=at(R-.8-z/max(.4,fine(head))-3*k*k,head+i/R);cold(x,y,10-3.4*k-z*.5-(t>STOP?min(1.6,(t-STOP)*.3):0));}}
    }
  }
  function cell(i,j,v){f.color[j*W+i]=night(v);}

  // shreds the air pulls off behind the moving blade
  if(t>WIND&&t<STOP+2)for(const s of P.fray){
    const u=head-s.u-.18*s.t0,k=smooth(STOP+2,STOP-1,t)*min(1,speed*2.4);if(u-s.long<0||k<.1)continue;
    const r=R-WIDE*min(1,head/1.9)*broad(u/head)*.8-s.d*.3;for(let i=0;i<=s.long*k*R;i++){const [x,y]=at(r+i*.05,u-i/R);put(x,y,night(s.v-i*.09));}
  }

  // threads of cold: hair-thin, slow to stop
  for(const s of P.cold){
    const age=t-s.t0;if(age<=.2||age>=s.life)continue;
    const k=age/s.life,far=g=>s.far*(1-exp(-s.hold*g)),d=far(age),L=min(d+2,s.long*smooth(-1,6,age)*(1-smooth(.45,1,k))),fade=smooth(0,.25,k);
    if(L<1.5)continue;
    let px=-1,py=-1;
    const to=g=>at(R+s.r+s.out*(max(0,g)/90)**1.3*(1+.02*age)+s.bow*sin(s.at+g*s.beat-age*.06)*min(1,max(0,g)/16),s.u+g/R/1.05);
    for(let i=0;i<=L;i+=.5){
      const m=i/L,p=to(d-i),x=floor(p[0]),y=floor(p[1]);
      if(x===px&&y===py)continue;px=x;py=y;
      const v=mix(9.6-2.2*s.hot,4.6,k)-5.2*abs(m-.12)**1.2-.6*fade;if(m>.8&&(x+y&1))continue;
      put(x,y,jade(v),1);if(s.fat&&k<.6&&m>.1&&m<.55)put(x,y+1,jade(v-3.2));
    }
  }

  // the glint before the reap, and the one on the point when it stops
  if(G){const u=.14-.1*t,[x,y]=at(R,max(-.1,u)),a=way(0);needle(x,y,a,25*G,1.7*G,10,5);needle(x,y,a+PI,17*G,1.7*G,10,5);needle(x,y,a+PI/2+.12,8*G,1,9.4,5);needle(x,y,a-PI/2+.12,11*G,1,9.4,5);}
  if(E){const [x,y]=at(R-2,head+.06),a=way(head);needle(x,y,a+PI+.05,15*E,2*E,10,5);needle(x,y,a+PI/2,9*E,1.4*E,10,5);needle(x,y,a-PI/2,14*E,1.4*E,10,5);}
  for(const o of rim)for(const p of [o-1,o+1,o-W,o+W])if(!f.color[p]&&p%W>1&&p%W<W-2&&p>=2*W&&p<(H-2)*W){mark[p]=1;f.color[p]=NIGHT[1];}

  // the light: a cold breath along the edge
  if(G){const [x,y]=at(R,0);shine(x,y,42,.95*G);}
  if(head>.02&&cut<SPAN){
    const strong=t<STOP?1:1-.45*smooth(STOP,TEAR,t);
    for(let u=head;u>=max(0,cut);u-=.13){const [x,y]=at(R-1,u);shine(x,y,27,strong*(.2+.6*u/head));}
    const [x,y]=at(R-2,head+.05);shine(x,y,t<STOP-1?40:40+22*E,strong*.95);
  }
  if(t>TEAR)for(const s of P.cold){const age=t-s.t0;if(age<=0||age>=s.life*.8)continue;shine(...at(R+s.out*.4,s.u+(s.far*(1-exp(-s.hold*age))-6)/R),17,.5*(1-age/s.life/.8));}
  for(let j=lit[1];j<=lit[3];j++)for(let i=lit[0];i<=lit[2];i++){
    const o=j*W+i,v=glow[o]&&min(1,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)f.light[o]=round(4*v)|round(26*v)<<8|round(20*v)<<16;
  }
  return f;
}
