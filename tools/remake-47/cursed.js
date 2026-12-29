// A second drawing of status/cursed, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a dark stain that creeps up someone (who is not drawn) from the feet, rising and sinking once in
// seventy-two frames, with a burning edge; a pool of it round the feet with a glowing rim; violet smoke that winds upwards,
// before the body and behind it; a skull over the head that comes torn and goes torn; burning eyes; the violets, the sizes.
// New: one thing leads to the next. The stain eats its way up in ragged bites; what it eats comes off its edge as smoke and
// flakes, and coils round the body as it climbs. When the stain stands highest the smoke is drawn together over the head and
// thickens into a skull, which hangs there while the stain sinks, and then comes apart into smoke again.
// `halves` gives what is behind the body and what is in front of it apart; `render` puts the one over the other.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=128,H=168,LOOP=72,CX=64,FEET=152,TALL=76,TOP=76,SY=50,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,PI}=Math,TAU=PI*2;
const DUSK=ramp('#0c0612 #1f0f2e #3a1a55 #5e2a85 #8a3fc0 #b86ef0 #e0b0ff #ffffff'),dusk=v=>DUSK[clamp(round(v),0,7)];
// the light it gives, taken from its own ink; little green in it, so it does not bleach a pale ground
const LAMP=[(DUSK[4]&255)*.4,(DUSK[4]>>>8&255)*.26,(DUSK[4]>>>16&255)*.4];
const wrap=(v,m)=>((v%m)+m)%m;
// the outline of the one who is cursed: first and last cell of every second row, from the head down
const BODY='lnkojpjpjqjqjphrgsgtgtgsfrfrfreqeqeqfrfrfsgshththtisititjtititisisisishuhviu',L=j=>2*(BODY.charCodeAt(j*2)-97)-24,E=j=>2*(BODY.charCodeAt(j*2+1)-97)-23;
const within=(x,y)=>{const j=y>>1;return y>=0&&j<38&&x>=L(j)&&x<=E(j);};
// how high the stain stands, in cells above the ground, and how much of the skull is there
const tide=t=>TALL*(.31+.13*sin(t/LOOP*TAU));
const FORM=14,WHOLE=24,LOOSE=54,GONE=65,there=t=>t<LOOSE?smooth(FORM,WHOLE,t):1-smooth(LOOSE,GONE,t);
const pull=t=>smooth(5,17,t)*(1-smooth(LOOSE-2,GONE-1,t));

const plan=keep(seed=>{
  const q=dice(seed,109);
  return {
    u:q()*256,
    // three strands of smoke, a puff every second frame; each has its own speed and strays from its strand in its own way
    puffs:[0,1,2].flatMap(j=>Array.from({length:36},(_,i)=>{const at=i*2+j*.6;return {at,turn:at/LOOP*TAU*2+j*TAU/3+q.in(-.1,.1),life:q.in(50,64),up:q.in(1.22,1.42),r:q.in(4.8,7.6),x:q.in(-1.6,1.6),wide:q.in(.93,1.08)};})),
    flakes:Array.from({length:22},(_,i)=>({at:(i+q())/22*LOOP,x:q.in(-15,15),up:q.in(.7,1.7),life:q.in(13,26),sway:q.in(1,3),ph:q()*TAU,big:i%3===0})),
  };
});

// the skull, as heights over the picture: three rounded bones, one over the other; `open` lets the jaw down
const bone=(x,y,open)=>{
  const dome=1-(x/11.3)**2-((y+3)/9.6)**2,cheek=1-(x/9.6)**2-((y-3.6)/5.2)**2,snout=1-(x/6.3)**2-((y-7)/4)**2,jaw=1-(x/6.6)**2-((y-10-open)/3.3)**2;
  return max(dome>0?9*sqrt(dome):0,cheek>0?7.6*sqrt(cheek):0,snout>0?7*sqrt(snout):0,jaw>0&&y>9+open*.8?6*sqrt(jaw):0);
};

const thick=[0,1].map(()=>new Float32Array(W*H)),young=[0,1].map(()=>new Float32Array(W*H));
export function halves(n,seed=9){
  const t=wrap(floor(n),LOOP),P=plan(seed),turn=t/LOOP*TAU,whole=there(t),drawn=pull(t);
  const make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make(),glow=new Float32Array(W*H);
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&k>.03)over(f.color,y*W+x,c,min(1,k));};
  const shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const k=1-sqrt(q)/r,o=j*W+i;glow[o]=max(glow[o],k*k*power);}}
  };

  // ---- the pool it comes from: ragged, turning slowly, its rim alight
  {
    const rx=27+3.5*sin(turn),ry=7.4;
    for(let y=FEET-9;y<FEET+12;y++)for(let x=CX-44;x<CX+46;x++){
      const dx=(x+.5-CX-3)/rx,dy=(y+.5-FEET-1)/ry,g=grain(x*3.1+P.u,y*7+t*256/LOOP),d=hypot(dx,dy)+.34*(g-.5);if(d>1.06)continue;
      const w=grain(x*2.2-t*256/LOOP+40*dy,y*9+P.u);put(back,x,y,d>.98?DUSK[dy>0?4:3]:d>.88?DUSK[dy>0?5:4]:d>.78?DUSK[2]:w>.72?DUSK[2]:w>.45?DUSK[1]:DUSK[0],d>.98?.75:.95);
    }
    shine(CX+3,FEET+1,38,.42,1.25);
  }

  // ---- the smoke: how thick it is at every cell, before the body and behind it. A puff keeps the way it was let go in and
  // climbs, so the coil is carried upwards; near the head it is drawn in while a skull is being made, and else spreads
  for(const z of [0,1]){thick[z].fill(0);young[z].fill(0);}
  for(const p of P.puffs){
    const a=wrap(t-p.at,LOOP);if(a>=p.life)continue;const k=a/p.life,a0=p.turn+a*.022,y0=FEET-tide(p.at)+4,y=y0-p.up*a-.006*a*a;
    const near=smooth(TOP+26,SY+6,y),free=mix(17,26.5,smooth(0,.4,k))*p.wide+9*near,wide=mix(free,7,near*drawn),x=CX+1+sin(a0)*wide+p.x,side=cos(a0);
    const r=p.r*(.5+.85*smooth(0,.6,k)),dense=smooth(0,.08,k)*(1-smooth(.62,1,k)*(1-.5*near*drawn));
    for(const z of [0,1]){
      const share=z?smooth(-.3,.3,side):1-smooth(-.3,.3,side);if(share<.02)continue;const R=z?r*.76:r,T=thick[z],Y=young[z];
      for(let j=max(3,floor(y-R*1.25));j<=min(H-4,y+R*1.25);j++)for(let i=max(3,floor(x-R));i<=min(W-4,x+R);i++){
        const q=1-((i+.5-x)/R)**2-((j+.5-y)/R/1.25)**2;if(q<=0)continue;const o=j*W+i,v=q*q*dense*share*.8;T[o]+=v;Y[o]+=v*(1-k);
      }
    }
  }
  for(const z of [0,1]){
    const T=thick[z],Y=young[z],f=z?front:back;
    for(let y=3;y<H-3;y++)for(let x=3;x<W-3;x++){
      const o=y*W+x,d=T[o];if(d<.05)continue;
      const g=grain(x*2.6+P.u+9*sin(y*.09+turn),y*2.84+t*256/LOOP),e=grain(x*9.5+16*sin(y*.12-turn+x*.05),y*5.6+t*512/LOOP+P.u),fresh=Y[o]/d,v=min(1.3,d)*(.3+.5*g+(1.25-.6*fresh)*e)-.18-.12*(1-fresh);if(v<=0)continue;
      const lit=(T[o+W+1]+T[o+1]+T[o+W]-T[o-W-1]-T[o-1]-T[o-W])*1.1+1.3*(e-.5),face=z&&y<TOP+18&&within(x-CX,y-TOP)?.24:z&&within(x-CX,y-TOP)?.72:1;
      put(f,x,y,dusk(1.9+2*fresh**1.4+clamp(lit,-1.2,1.7)),(v<.1?.36:v<.25?.6:.82)*face*smooth(2,14,min(x,W-1-x,y)));
    }
  }

  // ---- the stain on the body: it bites its way up, with islands ahead of its edge; the edge burns, below it nearly all is dark
  const level=tide(t),bite=x=>16*(grain(x*2.7+P.u,t*256/LOOP)-.5),eaten=(x,y)=>TALL-y-level-bite(x)-9*(grain(x*5+90,y*4.4+P.u)-.5);
  for(let y=0;y<TALL;y++)for(let x=L(y>>1);x<=E(y>>1);x++){
    const e=eaten(x,y);if(e>5)continue;const X=CX+x,Y=TOP+y;
    if(e>0){put(front,X,Y,e<1?DUSK[5]:DUSK[4],e<1?.85:.5*(1-(e-1)/4));continue;}
    if(e>-4.6){put(front,X,Y,e>-1.5?DUSK[6]:e>-3?DUSK[5]:DUSK[4],.95);continue;}
    const w=grain(x*7+P.u,y*3.6+t*256/LOOP),rim=!within(x-2,y),deep=smooth(4,26,-e);
    put(front,X,Y,rim?DUSK[4]:w>.94-.2*(1-deep)?DUSK[4]:w>.72-.25*(1-deep)?DUSK[3]:w>.34?DUSK[2]:DUSK[1],rim?.62:.73);
  }
  for(let x=-14;x<17;x+=5){const y=TALL-level-bite(x);shine(CX+x,TOP+y,13,.5);}
  // flakes of what is eaten
  for(const p of P.flakes){
    const a=wrap(t-p.at,LOOP);if(a>=p.life)continue;const k=a/p.life,x=CX+p.x+p.sway*sin(a*.2+p.ph)*k*2+p.x*.35*k,y=FEET-tide(p.at)-14*(grain(p.x*2.7+P.u,p.at*256/LOOP)-.5)-p.up*a,f=floor(y)<TOP+18&&within(floor(x)-CX,floor(y)-TOP)?back:front;
    put(f,x,y,dusk(6.4-3.4*k));if(p.big&&k<.65){put(f,x+1,y,dusk(5-3*k));put(f,x,y+1,dusk(4.4-3*k));if(k<.35)put(f,x+1,y+1,dusk(3.4-2*k));}
  }

  // ---- the eyes burn
  for(const x of [26,30]){for(let j=0;j<4;j++)for(let i=0;i<2;i++)put(front,CX-24+x+i,TOP+6+j,j<1?DUSK[6]:j<2?DUSK[7]:j<3?DUSK[5]:DUSK[4]);shine(CX-23+x,TOP+8,10,.6);}

  // ---- the skull: smoke that has grown thick. Coming and going its rows are torn aside and it is full of holes
  if(whole>.02){
    const y0=SY+2.2*sin(turn*2+.8)-(t>LOOSE?(1-whole)*7:0),loose=1-whole,open=1.1+1.3*smooth(-.2,1,sin(turn*3+.6))*whole,oy=round(y0);
    const slip=y=>{const g=grain((y>>1)*37+floor(t/2)*53,P.u+t*3)-.5,w=grain(y*7+P.u,t*7)-.5;return loose>.02?round((g*15*(abs(g)>.17?1:0)+w*6)*loose):0;};
    const shape=(x,y)=>bone(x+.5,y+.5,open);
    for(let y=-15;y<17;y++){
      const s=slip(y),gone=slip(y+40);
      for(let x=-15;x<15;x++){
        const h=shape(x,y),out=!h&&(shape(x+1,y)||shape(x-1,y)||shape(x,y+1)||shape(x,y-1));if(!h&&!out)continue;
        const g=grain(x*7+P.u,y*7-t*3.5),X=CX+x+s,Y=oy+y;
        // copies of it, thrown aside, while it is not whole
        if(loose>.05&&g>.35){put(front,X-3+gone,Y,DUSK[3],.6*min(1,loose*2)*whole**.75);if((y&1)===0)put(front,X+3-gone,Y,DUSK[5],.5*min(1,loose*2)*whole**.75);}
        if(g>whole*1.25+.02)continue;
        if(out){put(front,X,Y,DUSK[0],.95);continue;}
        const nx=shape(x-1,y)-shape(x+1,y),ny=shape(x,y-1)-shape(x,y+1),lit=(1.3-.5*nx-.62*ny)/hypot(nx,ny,2.2);
        const ex=abs(x+.5)-4.7,ey=y-.4+ex*.22,socket=(ex/3.9)**2+(ey/3.3)**2,nose=y>=4&&y<7&&abs(x+.5)<(y-2.6)*.62,teeth=y>=8&&y<9+open*.8+2.4&&abs(x+.5)<5.6;
        let c=dusk(4.3+2.4*lit-(y>5?.4:0)-2.6*loose);
        if(socket<1)c=socket>.72&&ey<0?DUSK[1]:ey>1.4&&socket>.6?DUSK[3]:DUSK[0];
        else if(socket<1.5&&ey<0)c=dusk(4.9+1.4*lit);
        else if(nose)c=DUSK[1];
        else if(y>=9&&y<9+open*.8)c=DUSK[0];
        else if(teeth&&wrap(x,3)===0)c=DUSK[2];
        put(front,X,Y,g>whole*1.25-.07&&loose>.05?DUSK[5]:c);
      }
    }
    // something looks out of it
    const beat=.5+.5*sin(turn*4);
    for(const x of [-5,4])if(whole>.35){const X=CX+x+slip(0),Y=oy+1;put(front,X,Y,DUSK[7]);put(front,X+(x<0?1:-1),Y,DUSK[5]);put(front,X,Y+1,DUSK[4]);put(front,X,Y-1,DUSK[4],beat);shine(X+.5,Y+.5,9,.8*whole);}
    shine(CX,oy,30,(.45+.35*4*whole*loose)*min(1,whole*2));
  }

  shine(CX,FEET-level,42,.3);shine(CX,TOP+36,56,.16);
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i,v=glow[o]&&min(1,glow[o])*smooth(0,10,min(i,W-1-i,j,H-1-j));if(v>.012)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;
  }
  return {back,front};
}
export function render(n,seed=9){
  const {back,front}=halves(n,seed);
  for(let o=0;o<W*H;o++){const v=front.color[o];if(v)over(back.color,o,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:back.color,light:front.light};
}
