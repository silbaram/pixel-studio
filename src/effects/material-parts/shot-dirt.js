// Two drawings under review: the gun smoke and the ball of the cannon shot, and
// the dust of the dirt explosion. As in smoke-masses.js the original simulation
// runs untouched and only the discs it draws become masses of different sizes
// that roll, join and tear. No seed is treated on its own.
// Each function is also exported with its complete effect as text, so it only
// uses its arguments.

// `list` holds the puffs of the original with their age. Those of the shot are
// warm, the thread behind the ball is not and stays as it was drawn. `heat` is
// what the flash still gives, `SM` and `WR` the smoke by day and by fire light.
export function createGunSmoke(drawMasses,{smooth,mix}){
  const part=x=>x-Math.floor(x);
  return (p,list,{SM,WR,heat,t})=>{
    const puffs=list.filter(q=>q.warm&&!(q.delay>0));
    const radius=q=>q.r0+(q.r1-q.r0)*(1-Math.exp(-q.grow*q.age));
    const weight=puffs.map(q=>radius(q)**2*(1-q.age/q.life));
    let cx=0,cy=0,all=0,span=0;
    puffs.forEach((q,i)=>{cx+=q.x*weight[i];cy+=q.y*weight[i];all+=weight[i];});
    cx/=all||1;cy/=all||1;
    puffs.forEach((q,i)=>{span+=((q.x-cx)**2+(q.y-cy)**2)*weight[i];});
    span=8+Math.sqrt(span/(all||1));
    drawMasses(p,puffs.map((q,index)=>{
      const k=q.age/q.life,e=part(q.seed*1.37),e2=part(q.seed*5.11),e3=part(q.seed*11.9),side=q.curl<-.2?-1:1;
      // Neighbours hang together. One that flew off alone is drawn back to the
      // cloud and thins out early, instead of floating beside it as a ball.
      let mx=0,my=0,sum=0;
      puffs.forEach((n,i)=>{
        const w=weight[i]*Math.exp(-((n.x-q.x)**2+(n.y-q.y)**2)/700);
        mx+=n.x*w;my+=n.y*w;sum+=w;
      });
      const alone=smooth(.3,.8,weight[index]/(sum||1)),since=smooth(.04,.4,q.age);
      const x=q.x+(mx/sum-q.x)*.4*since+(cx-q.x)*.4*alone*since,y=q.y+(my/sum-q.y)*.4*since+(cy-q.y)*.4*alone*since;
      // A few large masses carry the cloud and small ones sit on them.
      const r=radius(q)*(.44+.82*e**1.5)*(1-.25*alone);
      const w=Math.min(.85,q.warm*Math.exp(-q.age*5)*heat);
      const tone=(a,b,m)=>mix(mix(SM[a],SM[b],m),mix(WR[a],WR[b],m),w);
      // The cloud as a whole is lit from above and from the left as well.
      const under=Math.max(-1,Math.min(1,((y-cy)*.85+(x-cx)*.4)/span));
      return {
        x,y,rx:r*(1.1+.25*e2),ry:r*(1-.1*e2),tilt:(e3-.62)*.8,
        spin:side,turn:e3*Math.PI*2+side*q.age*(.9+.8*e2),key:q.seed*3.3,swirl:1.5-.9*smooth(.3,.8,k),rough:1+.9*k,
        // It thins from the start, as the original does, and tears later.
        a:.86*Math.min(1,q.age*30)*(1-k)**.62*(1-smooth(.66,1,k))*(1-.35*alone*since),release:.46*smooth(.22+.25*e2-.15*alone,.95,k)+.1*alone,
        tones:[tone(4,5,.4),tone(4,3,.05),tone(3,2,.2),tone(2,1,.2),tone(1,0,.2)],shade:.75*k+.3*(1-e)+.75*under
      };
    }),{veil:.6,bias:.6});
  };
}

// The ball on the same path. Its outline is dark for a bright ground, a rim of
// light inside it answers a dark one, and the hot air behind it shows the way
// it flies for as long as the shot itself is hot.
export function createGunBall(smooth,mix){
  return (p,{x,y,vx,vy},t,IR,F)=>{
    const speed=Math.hypot(vx,vy),ux=vx/speed,uy=vy/speed,hot=1-smooth(.12,.5,t),length=Math.min(22,speed*t*.6)*(.3+.7*hot);
    // Solid cells only: it gets thinner, darker and broken as it cools.
    if(hot>0)for(let i=Math.floor(length);i>2;i--){
      const u=i/length;
      if(u>.5&&i%3===0||u>.8&&i%2)continue;
      p.circle(x-ux*i,y-uy*i,1.6*(1-u)*hot+.5,u<.35*hot?F[5]:u<.75*hot?F[4]:F[3]);
    }
    p.circle(x,y,3.4,IR[0]);
    p.circle(x,y,2.7,mix(IR[3],F[4],.35*hot));
    p.circle(x+.7,y+.8,2.2,IR[1]);
    p.circle(x+.2,y+.2,1.2,IR[2]);
  };
}

// The painter of createSmokeMasses for the dust, which has five times as many
// masses and would take longer than a frame lasts. Every cell gets the same
// numbers in the same order and comes out the same. Only the work is arranged
// differently: a row of a mass at a time, one step for the whole row, and cells
// that the outline leaves empty drop out before the folds are computed.
export function createDustMasses(){
  const {min,max,sin,cos,sqrt,floor,ceil,round,imul}=Math,N=128,reach=1.3;
  const lattice=Float64Array.from({length:N*N},(_,i)=>{
    let v=imul(i+137,668265263)^imul(i+71,374761393);
    v=imul(v^(v>>>13),1274126177);
    return Math.fround(((v^(v>>>16))>>>0)/2147483648-1);
  });
  const noise=(out,X,Y,n)=>{
    for(let k=0;k<n;k++){
      const x=X[k],y=Y[k],i=floor(x),j=floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);
      const l=i&127,r=(i+1)&127,t=(j&127)*N,d=((j+1)&127)*N;
      out[k]=(lattice[l+t]*(1-u)+lattice[r+t]*u)*(1-v)+(lattice[l+d]*(1-u)+lattice[r+d]*u)*v;
    }
  };
  // Cosine and sine from 1024 directions and the rest of the angle, which is at
  // most .0031. The next term of either series is below what a double can hold.
  const steps=1024,step=Math.PI*2/steps,wheel=Float64Array.from({length:steps*2},(_,i)=>(i&1?sin:cos)((i>>1)*step));
  const directions=(C,S,X,n)=>{
    for(let k=0;k<n;k++){
      const q=floor(X[k]/step+.5),r=X[k]-q*step,rr=r*r,at=(q&1023)*2,c=wheel[at],s=wheel[at+1];
      const dc=1-rr*(.5-rr/24),ds=r*(1-rr*(1/6-rr/120));
      C[k]=c*dc-s*ds;S[k]=s*dc+c*ds;
    }
  };
  let red=new Float32Array(0),green,blue,cover,cell=new Int32Array(0),row;
  return (p,masses,{veil,bias})=>{
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for(const {x,y,rx,ry,tilt=0} of masses){
      const w=(tilt?max(rx,ry):rx)*reach,h=(tilt?max(rx,ry):ry)*reach;
      x0=min(x0,floor(x-w));y0=min(y0,floor(y-h));x1=max(x1,ceil(x+w));y1=max(y1,ceil(y+h));
    }
    if(!masses.length)return;
    const W=x1-x0+1,H=y1-y0+1;
    if(red.length<W*H)[red,green,blue,cover]=Array.from({length:4},()=>new Float32Array(W*H));
    else cover.fill(0,0,W*H);
    if(cell.length<W){cell=new Int32Array(W);row=Array.from({length:13},()=>new Float64Array(W));}
    const [GX,U,V,D,ROLL,RELIEF,X,Y,C,S,WAVE,BILLOW,FINE]=row;
    // Nearest first: a cell that is already covered needs no more shading.
    for(let m=masses.length-1;m>=0;m--){
      const {x,y,rx,ry,tilt=0,spin,turn,key,a,release,tones,shade=0,swirl,rough=1}=masses[m];
      const wide=tilt?max(rx,ry):rx,tall=tilt?max(rx,ry):ry,tc=cos(tilt),ts=sin(tilt),last=tones.length-1;
      const detail=min(1,min(rx,ry)/15),peel=min(1,release*1.8);
      // No bump of the outline reaches further out than this.
      const top=1+detail*.42,limit=min(reach*reach,1+rough*.42*top/(1+.7*top)+1e-9);
      // The part of a row inside that ellipse, one cell to spare at both ends.
      const xx=(tc/rx)**2+(ts/ry)**2,xy=tc*ts*(1/rx**2-1/ry**2),yy=(ts/rx)**2+(tc/ry)**2;
      for(let cy=floor(y-tall*reach),end=ceil(y+tall*reach);cy<=end;cy++){
        const gy=cy+.5-y,mid=-xy*gy/xx,half=mid*mid-(yy*gy*gy-limit-1e-6)/xx;
        if(half<0)continue;
        const from=max(x0,floor(x+mid-sqrt(half)-.5)),to=min(x1,ceil(x+mid+sqrt(half)-.5)),start=(cy-y0)*W-x0;
        let n=0;
        for(let cx=from;cx<=to;cx++){
          if(cover[start+cx]>.985)continue;
          const gx=cx+.5-x,u=(gx*tc+gy*ts)/rx,v=(gy*tc-gx*ts)/ry,d=u*u+v*v;
          if(d>limit)continue;
          cell[n]=start+cx;GX[n]=gx;U[n]=u;V[n]=v;D[n++]=d;
        }
        if(!n)continue;
        // The outline turns with the mass and follows the roll once it comes off.
        for(let k=0;k<n;k++){
          const f=max(0,1-D[k]*.75);
          ROLL[k]=spin*f*f*swirl;X[k]=turn*.5+ROLL[k]*peel;
        }
        directions(C,S,X,n);
        for(let k=0;k<n;k++){
          const ou=U[k]*C[k]+V[k]*S[k],ov=V[k]*C[k]-U[k]*S[k];
          C[k]=ou;S[k]=ov;X[k]=2.2*ou+key*1.9;Y[k]=2.2*ov-key;
        }
        noise(WAVE,X,Y,n);
        for(let k=0;k<n;k++){X[k]=3.4*C[k]-2.7*S[k]-key;Y[k]=3.4*S[k]+2.7*C[k]+key*.6;}
        noise(FINE,X,Y,n);
        let kept=0;
        for(let k=0;k<n;k++){
          const bump=WAVE[k]+detail*.42*FINE[k],relief=1-D[k]+rough*.42*(bump>0?bump/(1+.7*bump):bump);
          cell[kept]=cell[k];GX[kept]=GX[k];U[kept]=U[k];V[kept]=V[k];ROLL[kept]=ROLL[k];RELIEF[kept]=relief;
          if(relief>0)kept++;
        }
        if(!kept)continue;
        // Twist the surface more towards the middle, so the folds roll up.
        for(let k=0;k<kept;k++)X[k]=turn*.5+ROLL[k];
        directions(C,S,X,kept);
        for(let k=0;k<kept;k++){
          const su=U[k]*C[k]+V[k]*S[k],sv=V[k]*C[k]-U[k]*S[k];
          C[k]=su;S[k]=sv;X[k]=1.7*su+key;Y[k]=1.7*sv+key*.37;
        }
        noise(WAVE,X,Y,kept);
        for(let k=0;k<kept;k++){X[k]=3.1*C[k]+key*.7+WAVE[k]*.6;Y[k]=3.1*S[k]+key;}
        noise(BILLOW,X,Y,kept);
        for(let k=0;k<kept;k++){X[k]=6*C[k]+key*1.3+WAVE[k];Y[k]=7*S[k]+BILLOW[k]*.5;}
        noise(FINE,X,Y,kept);
        for(let k=0;k<kept;k++)X[k]=3.4*U[k]+turn;
        directions(C,S,X,kept);
        for(let k=0;k<kept;k++){
          const relief=RELIEF[k],wave=WAVE[k],billow=BILLOW[k],fine=FINE[k],fold=Math.abs(V[k]+.2-.32*S[k]-.4*wave);
          // Come off from the outside first, then along the folds.
          const outside=relief-release*(1.17-.45*wave+detail*(.27*billow+.18*fine));
          const inside=release?1.35*(1-release*.8)-.6-.26*wave-.2*billow-.1*fine+.26*fold:1;
          const skin=min(outside,inside);
          if(skin<=0)continue;
          // The light stays above and to the left, whichever way a mass rolls.
          const z=sqrt(relief),light=-.42*GX[k]/wide-.78*gy/tall+.34*z+.4*wave+
            detail*(.2*billow-.3*max(0,1-fold*4)*z+.06*fine);
          const tone=tones[max(0,min(last,floor((bias-light*.56)*(last+1)+shade)))];
          const edge=min(1,skin/.16),own=a*(.6+.4*edge*edge*(3-2*edge)),i=cell[k],before=cover[i];
          // Do not let many thin masses add up to a solid one.
          const add=own*(1-before)*(before?1-veil*(1-own):1);
          if(!before)red[i]=green[i]=blue[i]=0;
          red[i]+=(tone&255)*add;green[i]+=(tone>>>8&255)*add;blue[i]+=(tone>>>16&255)*add;
          cover[i]+=add;
        }
      }
    }
    p.each(x0,y0,x1+1,y1+1,(lx,ly,sx,sy)=>{
      const cx=floor(lx)-x0,cy=floor(ly)-y0;
      if(cx<0||cy<0||cx>=W||cy>=H)return;
      const i=cy*W+cx,q=cover[i];
      if(q>.01)p.blendPx(sx,sy,(0xff000000|round(red[i]/q)|round(green[i]/q)<<8|round(blue[i]/q)<<16)>>>0,min(1,q));
    });
  };
}

// The dirt explosion. Returns the particles that are still drawn as they were.
export function createDirtDust(drawMasses,{SMOKE,BIG,mix,scale,smooth,WHITE}){
  const part=x=>x-Math.floor(x);
  return (p,list)=>{
    const puffs=list.filter(q=>q.k===SMOKE&&!(q.delay>0)),foot=[],banks=[],column=[];
    const tonesOf=c=>[mix(c,WHITE,.17),mix(c,WHITE,.05),scale(c,.92),scale(c,.74),scale(c,.55)];
    // What rises, to hold the arms of the throw to it.
    let mx=0,my=0,sum=0;
    for(const q of puffs)if(q.size>=9){
      const w=q.size**2*Math.min(1,q.life/q.max*2.4)*Math.exp(-((q.x/40)**2));
      mx+=q.x*w;my+=q.y*w;sum+=w;
    }
    mx=sum?mx/sum:0;my=sum?my/sum:-20;
    for(const q of puffs){
      const k=q.life/q.max,o=1-k,age=q.max-q.life,big=q.flag&BIG,out=Math.sign(q.x)||1;
      const e=part(q.seed*1.37),e2=part(q.seed*5.11),e3=part(q.seed*11.9),side=e3<.5?-1:1;
      const own=q.size*(.65+Math.min(1,o*2.5)*.45+o*(big?.5:.4)),key=q.seed*3.3;
      const tones=tonesOf(mix(q.col,WHITE,.12*o)),come=Math.min(1,o*12),thin=k**.62*(1-smooth(.62,1,o));
      // The dust that runs out over the floor. It keeps a tail towards the
      // crater, so it is one skirt that thins outwards and not two strips.
      if(big&&q.size<9&&q.y>-(11+20*age)){
        const far=smooth(34,92,Math.abs(q.x)),size=.38+1.15*e**1.7,lift=smooth(.05,.7,o);
        const rx=own*size*(1.1+.4*e2),ry=own*size*(.85+.5*e3+.25*lift*e),gone=smooth(.15+.2*e,.9,o);
        banks.push({x:q.x*(.42+.5*e2),y:-ry*(.84+.8*e3*lift),rx,ry,tilt:out*.3*(e-.4),spin:-out,turn:e3*6+out*age*1.4,
          key,swirl:1.3-.7*gone,rough:1.5,a:.8*come*thin*(1-.55*far*lift),release:.42*gone+.1*far,tones,shade:.75-.6*e2+.4*o+.35*far});
        const low=own*(.55+.35*e3);
        banks.push({x:q.x*(.2+.26*e3),y:-low*.86,rx:low*(1.4+.6*e),ry:low*(.85+.4*e2),tilt:0,spin:-out,turn:e*6+out*age,
          key:key+17,swirl:1.1,rough:1.5,a:.6*come*thin*smooth(.05,.3,age),release:.1+.36*gone,tones,shade:1.1-.5*e});
        continue;
      }
      const wide=smooth(16,46,Math.abs(q.x-mx)),size=.5+.9*e**1.5,r=own*size,since=smooth(.25,1.1,age);
      // The arms sink back and fall behind while the middle still climbs. Each
      // one hangs at another height, so the top is ragged and not a cap.
      const x=q.x+(mx-q.x)*wide*.16*since,y=q.y*(1-(.1+.2*e2*wide+.12*e3)*since);
      column.push({x,y,rx:r*(1.05+.1*wide),ry:r*(1.15-.05*wide),
        tilt:out*wide*(.55-.8*smooth(0,.9,age)),spin:wide>.5?out:side,turn:e3*Math.PI*2+side*age*(.8+e2),
        key,swirl:1.5-.9*smooth(.3,.8,o),rough:1.05+.9*o,a:.86*come*thin*(1-.3*wide*since),release:.46*smooth(.22+.25*e2-.08*wide,.95,o),
        tones,shade:(big?.1:.75)+.6*o+.3*Math.max(-1,Math.min(1,(x-mx)/40))});
      // Loose earth still pours out of the crater after the first push. It fills
      // the dust from the ground up to what was thrown, wide at every height, so
      // the whole stands on the ground until it thins as a whole. It ends at the
      // floor line, so the near edge of the crater below it can still be seen.
      if(q.size>=9||!big)for(const [n,u] of [[0,.04+.2*e3],[1,.26+.26*e2],[2,.5+.3*e]]){
        const end=1.4+.45*e-.12*n,a=(.78-.1*n)*(1-.35*smooth(.7,1.5,age))*come*smooth(.08+.06*n,.4+.1*n,age)*(1-smooth(end-.85,end+.3,age));
        if(a<.02)continue;
        const v=part(e*7+n*.37),rr=(8+8*v)*(1+.35*smooth(.4,1.6,age)),spread=part(e2*5+n*.61)-.5;
        foot.push({x:mx*u*.8+(q.x-mx)*(.12+.5*u)+spread*(42-16*u)*(.6+.5*since),y:Math.min(y*u,-rr*.84),rx:rr*(1.35-.2*u),ry:rr*(.95+.25*u),
          tilt:(v-.5)*.9*u,spin:side,turn:e*6-age*2,key:key+31+n*13,swirl:1.2,rough:1.45,a,
          release:.06+.36*smooth(end-1,end+.3,age),tones,shade:.7-.25*u+.5*spread});
      }
    }
    drawMasses(p,[...foot,...banks,...column],{veil:.6,bias:.6});
    return list.filter(q=>q.k!==SMOKE);
  };
}
