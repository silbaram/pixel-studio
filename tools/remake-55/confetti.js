// A second drawing of ui/confetti, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: two striped poppers in the lower corners, the left one first and the right one a moment after; a
// flash, sparks and a little grey smoke; bright paper and streamers thrown up towards the middle, a slow rain of it, a heap on
// the floor, and then nothing; the seven colours, the places, the sizes; a hundred and two frames, once.
// New: it is paper. A sheet slips through the air along its edge and is held up flat, so every bit finds its own way of coming
// down: some rock from side to side, some tumble, big ones sail, small ones drop. The two sides differ, and a sheet flashes
// when it faces the light. The streamers are ribbons that leave the popper rolled up, are pulled straight by their heads,
// curl again behind, twist, and lie down in loops. The poppers are squeezed, jump, and stand open.
// `halves` gives the paper that is farther off behind and the rest in front, so that someone can stand in the rain; `render`
// puts the one over the other. Outside the hundred and two frames there is nothing at all.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=400,H=280,LAST=102,FLOOR=252,{sin,cos,floor,ceil,round,min,max,abs,sign,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const PAPER=ramp('#ff4a5a #ff9a2a #ffe03c #5ad84a #3cc8ff #7a6cff #f53cd1');
const CONE=ramp('#141019 #8a7c98 #c8c0d8 #ffffff'),GILT=ramp('#a8641c #ffb52e #ffe03c #fff6b8'),SMOKE=ramp('#3f3a44 #5d5660 #857d8a');
const LAMP=[(GILT[2]&255)*.46,(GILT[2]>>>8&255)*.42,(GILT[2]>>>16&255)*.1];
const tone=(c,k,up=0)=>(0xff000000|[0,8,16].reduce((s,b)=>s|round(mix((c>>>b&255)*k,255,up))<<b,0))>>>0;
// every colour as the far side of a sheet, the far side in shade, the near side in shade, the near side, and where it shines
const SHEET=PAPER.map(c=>[tone(c,.4),tone(c,.6),tone(c,.8),c,tone(c,1,.55)]);
const POPPERS=[{x:52,a:-PI/2+.62,at:3,s:1},{x:348,a:-PI/2-.62,at:7.8,s:-1}],TIP=250,LONG=22;
const SUB=4,LINKS=24,PITCH=3;

// the whole flight, worked out once for every seed: four small steps to a frame
const plan=keep(seed=>{
  const q=dice(seed,359),bits=[],bands=[],puffs=[],sparks=[];
  for(const [side,p] of POPPERS.entries()){
    const c=cos(p.a),s=sin(p.a),mx=p.x+c*LONG,my=TIP+s*LONG;
    for(let i=0;i<48;i++){
      const a=p.a+(q()+q()-1)*.44,v=q.in(19,35)*(i%6?1:.62),far=q(),born=p.at+q()*1.1,w=q.in(4.2,6.6),h=q.in(5.6,9.4),held=q.in(.2,.34),path=new Float32Array(LAST*5).fill(NaN);
      let x=mx+q.in(-3,3),y=my+q.in(-2,2),vx=cos(a)*v,vy=sin(a)*v,th=q()*TAU,om=q.in(-.5,.5),be=q()*TAU,vb=q.in(-.5,.5),down=-1;const low=FLOOR-4+(far<.4?far*8:3+far*5);
      for(let k=0;k<LAST*SUB;k++){
        const t=k/SUB;if(t<born)continue;
        if(down<0){
          // along the sheet the air lets it slip, across it the air holds it
          const e=cos(th),f=sin(th),al=vx*e+vy*f,ac=-vx*f+vy*e,dt=1/SUB;
          vx+=(-.09*al*e+held*ac*f+sin(y*.045+x*.02+t*.09)*.03)*dt;vy+=(-.09*al*f-held*ac*e+.37)*dt;
          om+=(-.036*al*ac-.12*om+(q()-.5)*.24)*dt;om=clamp(om,-1.1,1.1);vb+=(-.05*(vb-sign(vb||1)*.26)+(q()-.5)*.1)*dt;
          th+=om*dt;be+=vb*dt;x+=vx*dt;y+=vy*dt;
          if(x<8||x>W-8)vx*=-.4;x=clamp(x,8,W-8);
          if(y>=low&&vy>0){y=low;down=t;vx*=.55;}
        }else{vx*=.86;x+=vx/SUB;}
        if(k%SUB===0)path.set([x,y,th,be,down<0?-1:t-down],t*5);
      }
      bits.push({path,far,low,w:w*(.86+.24*far),h:h*(.86+.24*far),ink:floor(q()*7),gone:q.in(86,100),lie:q.in(-.5,.5),flip:q()<.5});
    }
    for(let i=0;i<4;i++){
      // a ribbon: links of one length, more easily drawn along itself than across, that would like to be a coil
      const a=p.a+q.in(-.27,.27),v=q.in(19,27),wind=(q()<.5?-1:1)*q.in(.16,.34),low=FLOOR-1+i*1.6,X=new Float32Array(LINKS).fill(mx),Y=new Float32Array(LINKS).fill(my),U=new Float32Array(LINKS),V=new Float32Array(LINKS),path=new Float32Array(LAST*LINKS*2).fill(NaN);
      for(let j=0;j<LINKS;j++){const k=1-.62*j/LINKS,b=a+sin(j*.9+i)*.09;X[j]+=cos(b)*(LINKS-j)*.2;Y[j]+=sin(b)*(LINKS-j)*.2;U[j]=cos(b)*v*k;V[j]=sin(b)*v*k;}
      for(let k=0;k<LAST*SUB;k++){
        const t=k/SUB;if(t<p.at+.3)continue;const dt=1/SUB,ox=X.slice(),oy=Y.slice();
        for(let j=0;j<LINKS;j++){
          const A=max(0,j-1),B=min(LINKS-1,j+1),dx=X[A]-X[B],dy=Y[A]-Y[B],L=hypot(dx,dy)||1,e=dx/L,f=dy/L,al=U[j]*e+V[j]*f,ac=-U[j]*f+V[j]*e;
          U[j]+=(-.07*al*e+.2*ac*f+sin(Y[j]*.05+t*.12+i)*.05)*dt;V[j]+=(-.07*al*f-.2*ac*e+mix(.3,.62,smooth(p.at+22,p.at+50,t)))*dt;X[j]+=U[j]*dt;Y[j]+=V[j]*dt;
        }
        for(let j=2;j<LINKS;j++){const dx=X[j-1]-X[j-2],dy=Y[j-1]-Y[j-2],c2=cos(wind),s2=sin(wind),m=.035*min(1,(t-p.at)/12)*(1-smooth(p.at+26,p.at+48,t));X[j]=mix(X[j],X[j-1]+dx*c2-dy*s2,m);Y[j]=mix(Y[j],Y[j-1]+dx*s2+dy*c2,m);}
        for(let r=0;r<7;r++)for(let j=1;j<LINKS;j++){const dx=X[j]-X[j-1],dy=Y[j]-Y[j-1],L=hypot(dx,dy);if(L<=PITCH&&t<p.at+5||!L)continue;const g=(L-PITCH)/L*.5;X[j]-=dx*g;Y[j]-=dy*g;X[j-1]+=dx*g;Y[j-1]+=dy*g;}
        for(let j=0;j<LINKS;j++){let g=1;if(Y[j]>low){Y[j]=low;g=.7;}X[j]=clamp(X[j],6,W-6);U[j]=(X[j]-ox[j])/dt*(g<1?.5:1);V[j]=(Y[j]-oy[j])/dt*g;}
        if(k%SUB===0)for(let j=0;j<LINKS;j++){path[(t*LINKS+j)*2]=X[j];path[(t*LINKS+j)*2+1]=Y[j];}
      }
      bands.push({path,far:i%2,ink:[6,4,2,5,0,3][(i+side*3)%6],tw:q()*TAU,turn:q.in(.24,.4),spin:q.in(-.12,.12),gone:q.in(88,99)});
    }
    for(let i=0;i<7;i++)puffs.push({x:mx,y:my,at:p.at+q.in(.2,2.4),a:p.a+q.in(-.4,.4),v:q.in(2,7),r:q.in(4.5,8.5),life:q.in(17,30),u:q()*256});
    for(let i=0;i<14;i++){const a=p.a+q.in(-.62,.62),v=q.in(8,17);sparks.push({x:mx,y:my,at:p.at+q()*.8,vx:cos(a)*v,vy:sin(a)*v,life:q.in(6,13)});}
  }
  bits.sort((a,b)=>a.low-b.low);
  return {bits,bands,puffs,sparks};
});

export function halves(n,seed=11){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed);
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const trail=(f,x,y,X,Y,k,ink)=>{const L=max(1,ceil(max(abs(X-x),abs(Y-y))));for(let i=0;i<=L;i++)put(f,mix(x,X,i/L),mix(y,Y,i/L),ink(i/L),k*(1-i/L*.6));};

  // smoke that the poppers cough up: it hangs, rises, and is torn
  for(const p of P.puffs){
    const g=t-p.at;if(g<0||g>=p.life)continue;
    const u=g/p.life,s=(1-exp(-g*.3))/.3,x=p.x+cos(p.a)*p.v*s,y=p.y+sin(p.a)*p.v*s-g*.55,r=p.r*(.55+.75*sqrt(u));
    for(let j=-ceil(r);j<=r;j++)for(let i=-ceil(r);i<=r;i++){const d=(i*i+j*j)/r/r,f=grain(p.u+i*3.2,p.u*2+j*3.2+g*1.5);if(d<1&&f>d*.42+u*.66-.06)put(back,x+i,y+j,SMOKE[clamp(round(1.1-(i+j)/r*.8+(f-.5)*1.6),0,2)],.8-.35*u);}
  }

  // a ribbon: its breadth turns as it goes along, and it shows one side and the other
  const ribbon=(b,f)=>{
    const L=t*LINKS*2,p=b.path;if(!(p[L]===p[L]))return;
    const some=1-smooth(b.gone-5,b.gone+1,t);if(some<=0)return;
    for(let j=0;j<LINKS-1;j++){
      const x=p[L+j*2],y=p[L+j*2+1],X=p[L+j*2+2],Y=p[L+j*2+3],m=max(1,ceil(max(abs(X-x),abs(Y-y))*1.4));
      for(let i=0;i<m;i++){
        const v=j+i/m;if(v/LINKS>some)continue;
        const w=cos(b.tw+v*b.turn+t*b.spin*(y>FLOOR-4?0:1)),h=abs(w)*1.9+.5,px=mix(x,X,i/m),py=mix(y,Y,i/m),s=SHEET[b.ink],k=w<0?(w<-.6?1:0):w>.8?4:w>.3?3:2;
        for(let d=-h;d<=h;d++)put(f,px+d*.3,py+d,s[k]);
      }
    }
  };
  // a sheet, seen as it is turned: two edges in the picture, and the side that faces out
  const sheet=(b,f)=>{
    const o=t*5,p=b.path;if(!(p[o]===p[o]))return;
    const [x,y,th,be,rest]=p.subarray(o,o+5),z=clamp((b.gone-t)/3);if(z<=0)return;
    const lie=rest<0?0:min(1,(rest+1)/3),w=b.w*z/2,h=b.h*z/2;
    let ax=cos(th)*w,ay=sin(th)*w,bx=-sin(th)*h*cos(be)*.9+h*.2*sin(be),by=cos(th)*h*cos(be);
    if(lie){const g=b.lie;ax=mix(ax,w*1.05,lie);ay=mix(ay,g*1.1,lie);bx=mix(bx,h*.45*(b.flip?1:-1),lie);by=mix(by,h*.3,lie);}
    const det=ax*by-ay*bx,face=det/(w*h),dd=abs(det)<w*1.1?sign(det||1)*w*1.1:det,RX=ceil(abs(ax)+abs(bx)+1),RY=ceil(abs(ay)+abs(by)+1),s=SHEET[b.ink],near=lie?b.flip:face>0,lit=abs(face);
    // too thin to be seen from the edge: a line of one cell is left
    if(abs(det)<w*1.1){for(let i=-w;i<=w;i+=.7)put(f,x+ax*i/w,y+ay*i/w,s[near?2:0]);return;}
    for(let j=-RY;j<=RY;j++)for(let i=-RX;i<=RX;i++){const u=(i*by-j*bx)/dd,v=(ax*j-ay*i)/dd;if(abs(u)<=1&&abs(v)<=1)put(f,x+i,y+j,s[near?(lit>.86&&!lie?(u+v<.3?4:3):lit>.4?3:2):(lit>.6?1:0)]);}
    if(near&&lit>.9&&!lie&&z===1){put(f,x-1,y-1,CONE[3]);shine(x,y,9,.16);}
  };
  for(const b of P.bands)if(!b.far)ribbon(b,back);
  for(const b of P.bits)if(b.far<.4)sheet(b,back);

  // the poppers: squeezed just before, thrown open, quivering until they are still
  for(const p of POPPERS){
    const g=t-p.at,left=1-smooth(77,87,t);if(left<=0)continue;
    const c=cos(p.a),s=sin(p.a),q=g<0?-.2*smooth(-3,0,g):.34*exp(-g*.3)*cos(g*1.35),L=LONG*(1+q*.7),open=g<0?0:min(1,(g+1)/2),wide=7.6*(1-q*.55)+open*1.2,lean=g<0?0:p.s*-.16*exp(-g*.26)*cos(g*1.1),C=cos(p.a+lean),S=sin(p.a+lean),x0=p.x,y0=TIP;
    for(let j=-34;j<=6;j++)for(let i=-26;i<=26;i++){
      const u=i*C+j*S,v=-i*S+j*C,k=u/L,m=wide*k+.6,rim=((u-L)/2.6)**2+(v/(wide+.8))**2;if(!(k>=0&&k<=1&&abs(v)<=m+1||rim<=1.15))continue;
      const e=v*p.s/m,band=floor(k*4.2+e*e*.35)&1;
      const ink=rim<=1.15?(rim>.72?GILT[v*p.s<0?3:1]:open?CONE[0]:CONE[3]):abs(v)>m?CONE[0]:band?GILT[e<-.35?3:e<.35?2:e<.7?1:0]:CONE[e<-.1?3:e<.55?2:1];
      if(left<1&&grain(i*7+90,j*7+40)>left)continue;put(front,x0+i,y0+j,ink);
    }
    // the string that was pulled
    const pull=g<-1?0:min(1,(g+1)/1.5);for(let i=0;i<6+pull*4;i++)if(left===1)put(front,x0-p.s*(i*.8+1),min(FLOOR+1,y0+1+i*.3+(pull<1?0:sin(i*.9)*.7)),CONE[i>4+pull*4?3:2]);
    if(g>=0&&g<4){
      const f=[1,.8,.45,.2][floor(g)],R=46*f+8,mx=p.x+c*LONG,my=TIP+s*LONG;
      for(let j=-60;j<=60;j++)for(let i=-60;i<=60;i++){const u=i*c+j*s,v=-i*s+j*c;if(u<-3||u>R)continue;const k=u/R,m=(3+13*f*sin(PI*min(1,k*.75+.12)))*(1-k**3)*(.72+.56*grain(v*5+seed,k*46-g*30));if(abs(v)<m)put(front,mx+i,my+j,abs(v)<m*.5&&k<.7?CONE[3]:GILT[abs(v)<m*.78?3:2]);}
      shine(mx+c*10,my+s*10,96*(.6+.4*f),f);
    }else if(g>=4&&g<11)shine(p.x+c*LONG,TIP+s*LONG,60,.2*(1-(g-4)/7));
  }
  for(const p of P.sparks){const g=t-p.at;if(g<0||g>=p.life)continue;const at=k=>{const s=(1-exp(-k*.16))/.16;return [p.x+p.vx*s,p.y+p.vy*s+.16*k*k];},[x,y]=at(g),[X,Y]=at(max(0,g-.8));if(y<FLOOR)trail(front,x,y,X,Y,1-(g/p.life)**3,u=>GILT[u<.3?3:u<.7?2:1]);}
  for(const b of P.bands)if(b.far)ribbon(b,front);
  for(const b of P.bits)if(b.far>=.4)sheet(b,front);
  for(let o=0;o<glow.length;o++){let v=glow[o];if(v<=.01)continue;const x=o%W,y=o/W|0;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=11){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
