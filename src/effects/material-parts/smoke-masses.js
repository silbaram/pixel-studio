// Two versions that redraw the smoke of an original effect: the smoke bomb and
// the ground explosion. The original simulation runs untouched. Only the discs
// it draws become masses of different sizes that roll, join and tear.
// Each function is also exported with its complete effect as text, so it only
// uses its arguments.

// Paint a list of masses, back to front, as one body of smoke. Each has its
// centre, two radii, a tilt, a direction to roll in, tones from light to dark
// and a share of its surface that has already come off (`release`).
export function createSmokeMasses(){
  const {min,max,sin,cos,sqrt,floor,ceil,imul}=Math,N=128,reach=1.3;
  const lattice=Float32Array.from({length:N*N},(_,i)=>{
    let v=imul(i+137,668265263)^imul(i+71,374761393);
    v=imul(v^(v>>>13),1274126177);
    return ((v^(v>>>16))>>>0)/2147483648-1;
  });
  const noise=(x,y)=>{
    const i=floor(x),j=floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);
    const l=i&127,r=(i+1)&127,t=(j&127)*N,d=((j+1)&127)*N;
    return (lattice[l+t]*(1-u)+lattice[r+t]*u)*(1-v)+(lattice[l+d]*(1-u)+lattice[r+d]*u)*v;
  };
  let red=new Float32Array(0),green,blue,cover;
  return (p,masses,{veil,bias})=>{
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    const boxes=masses.map(({x,y,rx,ry,tilt=0})=>{
      const w=(tilt?max(rx,ry):rx)*reach,h=(tilt?max(rx,ry):ry)*reach;
      const box=[floor(x-w),floor(y-h),ceil(x+w),ceil(y+h)];
      x0=min(x0,box[0]);y0=min(y0,box[1]);x1=max(x1,box[2]);y1=max(y1,box[3]);
      return box;
    });
    if(!masses.length)return;
    const W=x1-x0+1,H=y1-y0+1;
    if(cover===undefined||cover.length<W*H)[red,green,blue,cover]=Array.from({length:4},()=>new Float32Array(W*H));
    else cover.fill(0,0,W*H);
    // Nearest first: a cell that is already covered needs no more shading.
    for(let n=masses.length-1;n>=0;n--){
      const {x,y,rx,ry,tilt=0,spin,turn,key,a,release,tones,shade=0,swirl,rough=1}=masses[n];
      const wide=tilt?max(rx,ry):rx,tall=tilt?max(rx,ry):ry,tc=cos(tilt),ts=sin(tilt),last=tones.length-1;
      // A small mass has no room for the finer curls.
      const detail=min(1,min(rx,ry)/15);
      for(let cy=boxes[n][1];cy<=boxes[n][3];cy++)for(let cx=boxes[n][0];cx<=boxes[n][2];cx++){
        const i=(cy-y0)*W+cx-x0,before=cover[i];
        if(before>.985)continue;
        const gx=cx+.5-x,gy=cy+.5-y,u=(gx*tc+gy*ts)/rx,v=(gy*tc-gx*ts)/ry,d=u*u+v*v;
        if(d>reach*reach)continue;
        // Twist the surface more towards the middle, so the folds roll up.
        const f=max(0,1-d*.75),roll=spin*f*f*swirl,curl=turn*.5+roll,c=cos(curl),s=sin(curl),su=u*c+v*s,sv=v*c-u*s;
        const wave=noise(1.7*su+key,1.7*sv+key*.37),billow=noise(3.1*su+key*.7+wave*.6,3.1*sv+key);
        const fine=noise(6*su+key*1.3+wave,7*sv+billow*.5);
        // The outline of a whole mass turns with it but does not roll up, which
        // would leave horns and hairs. It follows the roll once it comes off.
        const way=turn*.5+roll*min(1,release*1.8),wc=cos(way),ws=sin(way),ou=u*wc+v*ws,ov=v*wc-u*ws;
        const bump=noise(2.2*ou+key*1.9,2.2*ov-key)+detail*.42*noise(3.4*ou-2.7*ov-key,3.4*ov+2.7*ou+key*.6);
        const relief=1-d+rough*.42*(bump>0?bump/(1+.7*bump):bump);
        if(relief<=0)continue;
        const fold=Math.abs(v+.2-.32*sin(3.4*u+turn)-.4*wave);
        // Come off from the outside first, then along the folds.
        const outside=relief-release*(1.17-.45*wave+detail*(.27*billow+.18*fine));
        const inside=release?1.35*(1-release*.8)-.6-.26*wave-.2*billow-.1*fine+.26*fold:1;
        const skin=min(outside,inside);
        if(skin<=0)continue;
        // The light stays above and to the left, whichever way a mass rolls.
        const z=sqrt(relief),light=-.42*gx/wide-.78*gy/tall+.34*z+.4*wave+
          detail*(.2*billow-.3*max(0,1-fold*4)*z+.06*fine);
        const tone=tones[max(0,min(last,floor((bias-light*.56)*(last+1)+shade)))];
        const edge=min(1,skin/.16),own=a*(.6+.4*edge*edge*(3-2*edge));
        // Do not let many thin masses add up to a solid one.
        const add=own*(1-before)*(before?1-veil*(1-own):1);
        if(!before)red[i]=green[i]=blue[i]=0;
        red[i]+=(tone&255)*add;green[i]+=(tone>>>8&255)*add;blue[i]+=(tone>>>16&255)*add;
        cover[i]+=add;
      }
    }
    p.each(x0,y0,x1+1,y1+1,(lx,ly,sx,sy)=>{
      const cx=floor(lx)-x0,cy=floor(ly)-y0;
      if(cx<0||cy<0||cx>=W||cy>=H)return;
      const i=cy*W+cx,q=cover[i];
      if(q>.01)p.blendPx(sx,sy,(0xff000000|Math.round(red[i]/q)|Math.round(green[i]/q)<<8|Math.round(blue[i]/q)<<16)>>>0,min(1,q));
    });
  };
}

// The smoke bomb. `cloud` gets the lobes the original is about to draw, `wisps`
// its particles. The 52 lobes keep where they are, when they come and when they
// thin out. The ones in front of the canister stay as large as they were and
// keep the floor hidden. The others spread from half to about 1.3 times.
export function createBombSmoke(drawMasses,smooth,TAU,VAPOUR){
  const part=x=>x-Math.floor(x);
  return {
    cloud(p,lobes,tones){
      drawMasses(p,lobes.map(({b,x,y,r,a,k,dark})=>{
        const h=b.wob/TAU,h2=part(h*7.13+.31),h3=part(h*13.7+.77);
        const size=b.d<0?Math.max(.48+.8*h,1.02):.48+.8*h,own=r*size;
        // A smaller one moves to the rim of the space it had and sits there.
        const gap=Math.max(0,r-own),angle=-Math.PI*(.02+.96*h2),side=Math.sign(b.vx)||1;
        return {
          x:x+Math.cos(angle)*gap*1.05,
          y:size>=1?y-(own-r)*.92:y+Math.sin(angle)*gap*(h3<.7?1:-.8),
          rx:own*(b.kind===0?1.08:.98),ry:own*(b.kind===0?.92:1),
          spin:h3<.72?side:-side,turn:b.wob+side*b.age*(.5+.6*h2),key:h*97+b.f*31,swirl:1.6,
          // The original fades every lobe as a whole. These also come apart.
          a:a*Math.pow(1-k,-.35),release:k*.7,
          tones,shade:dark*.9+(b.d<-.35?.8:0)+(k>.6?.4:0)
        };
      }),{veil:.55,bias:.57});
    },
    // Returns the particles that are still drawn as they were: the thread of
    // the fuse and what the spent canister lets out, all smaller than 3.
    wisps(p,list,C){
      const shed=q=>q.k===VAPOUR&&q.size>=3&&!(q.delay>0);
      drawMasses(p,list.filter(shed).map(q=>{
        const k=q.life/q.max,o=1-k,e=part(q.seed*1.37),e2=part(q.seed*5.11),e3=part(q.seed*11.9);
        const r=q.size*(.6+o*.9)*(.6+1.4*e*e),side=e3<.5?-1:1;
        return {
          x:q.x+side*o*7*e2,y:q.y-o*9*(e-.35),rx:r*(1.1+.5*e2),ry:r*(.98-.2*e2),
          tilt:(e3*2-1)*1.4,spin:side,turn:e3*TAU+side*o*2.6,key:q.seed*3.3,swirl:2.8,rough:1.1,
          a:.78*Math.pow(k,1.05)*Math.min(1,o*8+.2),release:.12+.62*o*(1.25-.5*e),
          tones:[C[5],C[4],C[4],C[3],C[3]]
        };
      }),{veil:.55,bias:.57});
      return list.filter(q=>!shed(q));
    }
  };
}

// The ground explosion. Returns the particles that are still drawn as they
// were: everything but smoke, and the tiny smoke of a falling brand. `S` is the
// size option of the complete effect.
export function createBlastSmoke(drawMasses,{SMOKE,BIG,ramp,ember,mix,scale,smooth,WHITE}){
  const part=x=>x-Math.floor(x),at=v=>ramp[Math.min(ramp.length-1,Math.floor(Math.max(0,v)*ramp.length))];
  return (p,list,S)=>{
    const puffs=list.filter(q=>q.k===SMOKE&&q.size>=1.5&&!(q.delay>0));
    const weight=puffs.map(q=>q.size*Math.min(1,(1-q.life/q.max)*6)*Math.min(1,q.life/q.max*2.5));
    // The side with more smoke grows and climbs, the other stays low, so the two
    // banks beside the column are not alike.
    const beside=puffs.map(q=>smooth(12*S,34*S,Math.abs(q.x)));
    let right=0,all=0;
    puffs.forEach((q,i)=>{const w=weight[i]*beside[i];all+=w;right+=q.x<0?-w:w;});
    const share=all?right/all:0,lead=share/Math.sqrt(share*share+.03);
    drawMasses(p,puffs.map((q,index)=>{
      const k=q.life/q.max,o=1-k,e=part(q.seed*1.37),e2=part(q.seed*5.11),e3=part(q.seed*11.9);
      // Dust has a colour of its own. Without one it is what the fire left.
      const burnt=q.col?0:1,late=smooth(.15,.9,o),out=Math.sign(q.x)||1,side=e3<.5?-1:1;
      const wide=beside[index],ahead=wide*out*lead;
      // Neighbours drift together, so a few torn banks are left at the end
      // instead of a scatter of puffs.
      let mx=0,my=0,sum=0;
      puffs.forEach((n,i)=>{
        const w=weight[i]*Math.exp(-((n.x-q.x)**2+((n.y-q.y)*.8)**2)/(800*S*S));
        mx+=n.x*w;my+=n.y*w;sum+=w;
      });
      const pull=sum?.9*smooth(.1,.55,o)*(burnt?1:.35):0;
      const size=(.5+e**1.4)*(1+.9*burnt*late)*(1+.3*ahead);
      const r=q.size*(.65+Math.min(1,o*2.5)*.45+o*(q.flag&BIG?.5:.4))*size;
      let c=q.col?mix(q.col,at(o),o):at(o*1.05);
      if(burnt)c=mix(c,ember,.6*(1-smooth(.02,.3,o)));
      const spin=wide>.5?-out:side;
      return {
        // The column rolls outwards as it climbs. What is beside it rises by
        // different amounts and is drawn back towards it.
        x:q.x+(sum?(mx/sum-q.x)*pull:0)+(1-wide)*side*(3+13*e2)*S*smooth(.08,.6,o)*(1-.7*burnt)-wide*q.x*(.06+.34*e2)*(1-.6*ahead)*late,
        y:q.y+(sum?(my/sum-q.y)*pull:0)-wide*(2+17*e*e)*(1+.55*ahead)*S*smooth(.05,.7,o)-burnt*late*8*S*e3,
        rx:r*(1.02+.3*wide+.1*burnt*late),ry:r*(1.02-.12*wide),
        tilt:burnt*late*side*(.2+1.1*e2)-(1-burnt)*wide*out*.35*e3,
        spin,turn:e3*Math.PI*2+spin*o*(burnt?1.6:2.6),key:q.seed*3.3,swirl:burnt?1.5:1.7,rough:1+1.3*burnt*late,
        a:.78*Math.min(1,o*12)*Math.min(1,k*(1.9+1.2*e)),
        release:(burnt?.82:.85)*smooth(burnt?.25:.42,1,o),
        tones:[mix(c,WHITE,.17),mix(c,WHITE,.07),c,scale(c,.8),scale(c,.62)]
      };
    }),{veil:.6,bias:.6});
    return list.filter(q=>q.k!==SMOKE||q.size<1.5);
  };
}
