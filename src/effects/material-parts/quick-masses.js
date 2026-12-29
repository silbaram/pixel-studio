// The painter of createDustMasses for the smoke of the big explosion and of the big cloud
// explosion. They have hundreds of masses and share the time of a frame with fifteen and
// twelve other layers. Every cell gets the same numbers in the same order, so the picture is
// the same to the last bit. Only the work is less: a cell that comes off for certain leaves
// before its finer folds are looked up, the tones are taken apart once for each mass, and
// the cells go straight into the frame.
//
// createDustMasses stays as it is, because it is exported as text with every complete
// effect that uses it, and these two have none. `drawMasses` is that painter. It takes over
// where this one cannot write into the frame by itself.
export function createQuickMasses(drawMasses,Painter){
  const {min,max,abs,sin,cos,sqrt,floor,ceil,round,imul}=Math,N=128,reach=1.3;
  const lattice=Float32Array.from({length:N*N},(_,i)=>{
    let v=imul(i+137,668265263)^imul(i+71,374761393);
    v=imul(v^(v>>>13),1274126177);
    return ((v^(v>>>16))>>>0)/2147483648-1;
  });
  const noise=(out,X,Y,n)=>{
    for(let k=0;k<n;k++){
      const x=X[k],y=Y[k],i=floor(x),j=floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);
      const l=i&127,r=(i+1)&127,t=(j&127)*N,d=((j+1)&127)*N;
      out[k]=(lattice[l+t]*(1-u)+lattice[r+t]*u)*(1-v)+(lattice[l+d]*(1-u)+lattice[r+d]*u)*v;
    }
  };
  const steps=1024,step=Math.PI*2/steps,wheel=Float64Array.from({length:steps*2},(_,i)=>(i&1?sin:cos)((i>>1)*step));
  const directions=(C,S,X,n)=>{
    for(let k=0;k<n;k++){
      const q=floor(X[k]/step+.5),r=X[k]-q*step,rr=r*r,at=(q&1023)*2,c=wheel[at],s=wheel[at+1];
      const dc=1-rr*(.5-rr/24),ds=r*(1-rr*(1/6-rr/120));
      C[k]=c*dc-s*ds;S[k]=s*dc+c*ds;
    }
  };
  const sines=(S,X,n)=>{
    for(let k=0;k<n;k++){
      const q=floor(X[k]/step+.5),r=X[k]-q*step,rr=r*r,at=(q&1023)*2;
      S[k]=wheel[at+1]*(1-rr*(.5-rr/24))+wheel[at]*(r*(1-rr*(1/6-rr/120)));
    }
  };
  const TR=new Float64Array(16),TG=new Float64Array(16),TB=new Float64Array(16);
  let red=new Float32Array(0),green,blue,cover,cell=new Int32Array(0),row;
  // blendPx() of the painter for the cells that hold something.
  const write=({C,w,h,ox,oy,tx,ty,fade},x0,y0,W,H)=>{
    const left=x0+tx-ox,up=y0+ty-oy;
    for(let cy=max(0,-up),down=min(H,h-up),right=min(W,w-left);cy<down;cy++)for(let cx=max(0,-left),i=cy*W+cx,at=(cy+up)*w+cx+left;cx<right;cx++,i++,at++){
      const q=cover[i];
      if(!(q>.01))continue;
      const own=min(1,q)*fade;
      if(own<=.004)continue;
      const d=C[at],r=round(red[i]/q),g=round(green[i]/q),b=round(blue[i]/q),all=own+(d>>>24)/255*(1-own),k=own/all;
      C[at]=((all*255)&255)<<24|((b*k+(d>>>16&255)*(1-k))&255)<<16|((g*k+(d>>>8&255)*(1-k))&255)<<8|(r*k+(d&255)*(1-k))&255;
    }
  };
  const straight=p=>p instanceof Painter&&p.each===Painter.prototype.each&&p.blendPx===Painter.prototype.blendPx&&
    p.sn===0&&p.cs===1&&p.fx===1&&Number.isInteger(p.tx)&&Number.isInteger(p.ty);
  return (p,masses,how)=>{
    if(!straight(p)||masses.some(m=>m.tones.length>TR.length))return drawMasses(p,masses,how);
    const {veil,bias}=how;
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
    // The comments on the picture itself stand with createDustMasses.
    for(let m=masses.length-1;m>=0;m--){
      const {x,y,rx,ry,tilt=0,spin,turn,key,a,release,tones,shade=0,swirl,rough=1}=masses[m];
      const wide=tilt?max(rx,ry):rx,tall=tilt?max(rx,ry):ry,tc=cos(tilt),ts=sin(tilt),last=tones.length-1;
      const detail=min(1,min(rx,ry)/15),peel=min(1,release*1.8);
      // Noise lies between -1 and 1. With all of it for the mass, less relief than `least`
      // comes off from the outside, and `open` is the most that is left inside.
      const least=max(0,release*(.72-.45*detail)-1e-9),open=1.35*(1-release*.8)-.6+.3+.26*.32+1e-9;
      for(let k=0;k<=last;k++){TR[k]=tones[k]&255;TG[k]=tones[k]>>>8&255;TB[k]=tones[k]>>>16&255;}
      const top=1+detail*.42,limit=min(reach*reach,1+rough*.42*top/(1+.7*top)+1e-9);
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
          if(relief>least)kept++;
        }
        if(!kept)continue;
        for(let k=0;k<kept;k++)X[k]=turn*.5+ROLL[k];
        directions(C,S,X,kept);
        for(let k=0;k<kept;k++){
          const su=U[k]*C[k]+V[k]*S[k],sv=V[k]*C[k]-U[k]*S[k];
          C[k]=su;S[k]=sv;X[k]=1.7*su+key;Y[k]=1.7*sv+key*.37;
        }
        noise(WAVE,X,Y,kept);
        if(release>0){
          let left=0;
          for(let k=0;k<kept;k++){
            const wave=WAVE[k],relief=RELIEF[k];
            cell[left]=cell[k];GX[left]=GX[k];U[left]=U[k];V[left]=V[k];RELIEF[left]=relief;C[left]=C[k];S[left]=S[k];WAVE[left]=wave;
            if(relief-release*(1.17-.45*wave-detail*.45)>-1e-9&&open-.26*wave+.26*abs(V[k]+.2-.4*wave)>0)left++;
          }
          kept=left;
        }
        for(let k=0;k<kept;k++){X[k]=3.1*C[k]+key*.7+WAVE[k]*.6;Y[k]=3.1*S[k]+key;}
        noise(BILLOW,X,Y,kept);
        for(let k=0;k<kept;k++){X[k]=6*C[k]+key*1.3+WAVE[k];Y[k]=7*S[k]+BILLOW[k]*.5;}
        noise(FINE,X,Y,kept);
        for(let k=0;k<kept;k++)X[k]=3.4*U[k]+turn;
        sines(S,X,kept);
        for(let k=0;k<kept;k++){
          const relief=RELIEF[k],wave=WAVE[k],billow=BILLOW[k],fine=FINE[k],fold=abs(V[k]+.2-.32*S[k]-.4*wave);
          const outside=relief-release*(1.17-.45*wave+detail*(.27*billow+.18*fine));
          const inside=release?1.35*(1-release*.8)-.6-.26*wave-.2*billow-.1*fine+.26*fold:1;
          const skin=min(outside,inside);
          if(skin<=0)continue;
          const z=sqrt(relief),light=-.42*GX[k]/wide-.78*gy/tall+.34*z+.4*wave+
            detail*(.2*billow-.3*max(0,1-fold*4)*z+.06*fine);
          const tone=max(0,min(last,floor((bias-light*.56)*(last+1)+shade)));
          const edge=min(1,skin/.16),own=a*(.6+.4*edge*edge*(3-2*edge)),i=cell[k],before=cover[i];
          const add=own*(1-before)*(before?1-veil*(1-own):1);
          if(!before)red[i]=green[i]=blue[i]=0;
          red[i]+=TR[tone]*add;green[i]+=TG[tone]*add;blue[i]+=TB[tone]*add;
          cover[i]+=add;
        }
      }
    }
    write(p,x0,y0,W,H);
  };
}
