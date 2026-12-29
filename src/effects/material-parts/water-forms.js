// The first look at the water: the wave that breaks and its foam, the column of the geyser, the jet
// that springs back after a splash and the stream of the water jet. The wave was a smooth hill with
// the lip as an arc over nothing, its foam a heap of equal balls, and the other three white rods cut
// off straight at the end. When things come, where they are and how long they live is the
// original's, and so is all light.
//
// Exported with the complete effect as text, so the drawings only use their arguments.

// The foam of the breaking wave. The puffs of the original stay where they are and as large, but
// what they cover together is one torn sheet: drawn out along its way while it flies, flat where it
// lies on the water, and open from the inside as it gets old. It is lit from the upper left.
export function createTornFoam(noise2){
  const {ceil,floor,hypot,max,min}=Math,part=x=>x-floor(x),smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
  return (p,C,puffs)=>{
    const live=[];
    let l=1e4,t=1e4,r=-1e4,b=-1e4;
    for(const f of puffs){
      if(f.delay>0)continue;
      const g=1-f.life/f.max,size=(f.r0+(f.r1-f.r0)*(1-(1-g)**3))*(1-smooth(.7,1,g));
      if(size<=.6)continue;
      const speed=hypot(f.vx,f.vy),low=smooth(-3.5,-1,f.y),fast=min(1,speed/110)*(1-low),turn=speed>1?1:0;
      const ux=low>.5||!turn?1:f.vx/speed,uy=low>.5||!turn?0:f.vy/speed;
      const long=size*(1.25+.95*fast+.85*low),wide=size*(1.2-.35*fast-.35*low),far=ceil(max(long,wide));
      live.push({size,x:f.x,y:f.y-low*.4,ux,uy,long,wide,far,g,own:part(f.r0*37.1+f.r1*9.17+f.max*53.3)*60});
      l=min(l,floor(f.x)-far);r=max(r,floor(f.x)+far+1);t=min(t,floor(f.y)-far);b=max(b,min(0,floor(f.y)+far+1));
    }
    if(!live.length)return true;
    l--;t--;
    const w=r-l+2,h=b-t+2,F=new Float32Array(w*h);
    for(const f of live)for(let Y=max(t,floor(f.y)-f.far);Y<=min(b,floor(f.y)+f.far);Y++)for(let X=floor(f.x)-f.far;X<=floor(f.x)+f.far;X++){
      const dx=X+.5-f.x,dy=Y+.5-f.y,a=(dx*f.ux+dy*f.uy)/f.long,c=(dy*f.ux-dx*f.uy)/f.wide,d=1-a*a-c*c;
      if(d<=0||Y>=0&&dy>.6)continue;
      const n=noise2(dx*.62+f.own,dy*.62-f.g*2,7);
      F[(Y-t)*w+X-l]+=d*(1-(.35+.65*f.g)*smooth(-.15,.45,n));
    }
    const at=(X,Y)=>X<l||Y<t||X>=l+w||Y>=t+h?0:F[(Y-t)*w+X-l],thick=.17;
    // The very last of a puff is a cell or two, for as long as it is in the original.
    for(const f of live)if(f.size<1.4){const i=(floor(f.y)-t)*w+floor(f.x)-l;F[i]=max(F[i],thick);}
    for(let Y=t;Y<=b;Y++)for(let X=l;X<=r;X++){
      const v=at(X,Y);
      if(v<thick)continue;
      const up=at(X,Y-1)<thick||at(X-1,Y)<thick&&at(X-1,Y-1)<thick,down=at(X,Y+1)<thick||at(X+1,Y)<thick&&at(X+1,Y+1)<thick;
      const slope=at(X+1,Y+1)+at(X,Y+1)-at(X-1,Y-1)-at(X,Y-1);
      p.px(X,Y,C[down?up?5:v<.5?3:4:up?slope>.3&&Y<-3?7:6:slope>.8?7:slope>.05?6:slope>-.5?5:4]);
    }
    return true;
  };
}

// The breaking wave. Its back is the original's hill. Its face is hollowed out while it steepens,
// with a long foot in front that is drawn up, and under the lip lies the shaded inside of the
// barrel. When the lip has landed the barrel falls in and boils over the front.
export function createHollowWave(noise2){
  const {abs,atan2,ceil,exp,floor,hypot,log,max,min,round,sqrt}=Math,smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
  return (p,C,{t,S,fade,xc,A,W,k,lip,CRASH,EDGE})=>{
    if(A<.6)return true;
    const after=t-CRASH,hollow=smooth(.42,.95,t)*(1-smooth(.06,.3,after)),foot=11+W*1.5;
    // How far the face stands in front of the crest at a share of its height.
    const front=v=>{
      const hill=W*sqrt(-log(min(1,max(.6/A,v)))),low=max(0,1-v/.52),high=max(0,(v-.5)/.5);
      return hill+(-6+(foot+6)*low**2.4+13*high**2.4-hill)*hollow;
    };
    const tall=ceil(A),rows=[],[tx,ty]=lip(1,t),[mx]=lip(.5,t),over=tx-xc-front(-ty/A);
    // Where the barrel ends in each row: at the lip, and below its tip it goes back to the face.
    if(k>.1&&after<.3){
      for(let s=0;s<=1;s+=.01){const [x,y]=lip(s,t),Y=floor(y);if(Y<0)rows[-Y]=max(rows[-Y]??-1e4,x);}
      for(let Y=floor(ty);Y<0;Y++){const m=min(1,max(0,(Y+.5-ty)/max(1,-ty)));rows[-Y]=max(rows[-Y]??-1e4,xc+front(-(Y+.5)/A)+over*(1-m)**(2.6-1.8*k));}
    }
    const bx=(xc-4+mx)/2+2,by=-A*.5;
    for(let X=-EDGE;X<EDGE;X++){
      const x=X+.5,edge=1-smooth(EDGE-24,EDGE,abs(x)),a=fade*edge*1.4,dx=x-xc;
      if(edge<=0)continue;
      const h=A*exp(-((dx/30)**2)),near=exp(-((dx/9)**2));
      for(let Y=-tall;Y<0;Y++){
        const y=Y+.5,v=-y/A,reach=front(v)-dx;
        let step=0;
        if(reach>0&&(dx>0||h>=.6&&y>=-h-.5)){
          const top=dx<=0?y+h:(1-v)*A,u=min(1,max(0,dx<=0?top/h:1-v)),face=smooth(-14,-1,dx);
          if(top<1&&dx<4)step=near>.45&&A>14&&noise2(x*.6+t*9,3,S)>-.35?7:dx<=0?6:5;
          else if(top<2.4&&near>.35&&A>14)step=noise2(x*.5,y*.5+t*6,S+1)>-.1?7:6;
          else if(reach<1.2)step=v>.5?4:5;
          else{
            // Bands that follow the back, and streaks that are drawn up along the face.
            const bands=noise2(x*.085-t*1.6,u*6.5,S+3),pulled=noise2(min(20,reach)*.62,v*2.6-t*4.2,S+2);
            const back=4.1-u*3.5+bands*1.15,wet=4.5-(1-v)*2-min(1.8,reach*.13)+(pulled>.5?2:pulled>.12?1:pulled<-.45?-1:0);
            step=max(1,min(6,round(back+(wet-back)*face)));
          }
          if(after>0&&dx>-16){
            const boil=noise2(x*.42-t*3,y*.5-t*7,S+12),wild=smooth(-16,6,dx)*smooth(-.03,.12,after)*(1-smooth(.25,.8,after));
            if(boil>1-1.35*wild)step=boil>1.75-1.35*wild?7:boil>1.35-1.35*wild?6:5;
          }
        }else if(reach<=0&&rows[-Y]>x){
          // The inside: the wall further back, dark, with the water in it going up and over.
          const n=noise2(atan2(y-by,x-bx)*1.05+t*4,hypot(x-bx,(y-by)*.9)*.62,S+11),rest=rows[-Y]-x;
          step=rest<1.4&&y>ty?3:reach>-1.5?0:n>.62?3:n>.28?2:1;
          if(after>0){
            // It falls in from where the lip has landed.
            const eaten=after*11-hypot(x-tx,y*.8)*.034+noise2(x*.34,y*.4-t*5,S+13)*.8;
            if(eaten>1.5)continue;
            if(eaten>.1)step=n>.3?4:eaten>1.15?7:eaten>.7?6:eaten>.35?5:4;
          }
          p.dot(X,Y,C[step],a);
          continue;
        }
        if(step)p.dot(X,Y,C[step],a);
      }
    }
    return true;
  };
}

// The column of the geyser: strands of water that go up side by side, one body at the vent and
// apart from each other near the top, each ending in a point of its own. Swellings run up through
// them, and when the pressure goes they tear and fall back in pieces.
export function createSurgingColumn(noise2){
  const {abs,floor,max,min,sin,sqrt}=Math,smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
  // Where in the width, how wide, how much shorter than the column, and its own number.
  const strands=[[-.78,.32,.13,1],[.8,.3,.16,2],[-.42,.38,.06,3],[.45,.36,.08,4],[0,.48,0,5]];
  return (p,C,{t,S,H,thin,HMAX,rise,fall})=>{
    if(H<1)return true;
    const G=820,V=sqrt(2*G*HMAX),tau=h=>(V-sqrt(max(0,V*V-2*G*min(h,HMAX*.96))))/G,young=1-smooth(.12,.45,rise);
    p.shade(-22,-H-3,22,0,(x,y,out)=>{
      const h=-y,v=h/H,sway=noise2(t*1.6+h*.025,2,S+5)*2.5*v,run=tau(h),swell=1+.2*max(0,sin((run*5.5-t*4.2)*6.2832))*(1-v*.5);
      const wide=(3.5+7*v**1.8)*max(.4,thin)*swell*(1+.6*young)+.6,apart=smooth(.42,1,v);
      let best=0,lit=0,own=0;
      for(const [at,share,short,n] of strands){
        const top=H*(1-short*(1+1.1*young)+.04*noise2(t*7,n*3.7,S+7))+2,to=(top-h)/(H*(.12+.14*young)+3);
        if(to<=0)continue;
        const cx=sway+at*wide*(.72+.3*apart)+noise2(h*.09-t*7,n*5.1,S+6)*(.4+1.6*v),half=max(0,wide*share*(1.25-.42*apart)*sqrt(min(1,to)));
        const q=(x-cx)/max(.5,half),inner=1-abs(q);
        if(inner<=0||fall>0&&h>5&&noise2(h*.085+fall*7,n*2.3,S+9)<fall*1.4-1.15)continue;
        if(inner>best||n===5&&inner>.2){best=inner;lit=q;own=n;}
      }
      if(!best)return;
      const streak=noise2(floor(x)*1.618+.3,(run-t)*14,S),body=noise2(floor((x+40)/2)*2.3,(run-t)*5,S+1);
      let step=lit<-.62?5:lit<.08?6:lit<.55?5:4;
      if(lit>-.55&&lit<.1&&own>2&&body>-.25)step=7;
      if(streak>.42)step++;else if(streak<-.42||body<-.42)step--;
      if(best<.24)step=lit<0?5:3;
      out.c=C[max(3,min(7,step))];
    });
    p.glowLine(0,0,0,-H,16+8*thin,C[5],.12*thin);
    return true;
  };
}

// The jet that springs back out of a splash: a wide foot, a narrow neck and a bead at the tip.
// While it falls back the neck draws in at several places until it parts there.
export function createNeckedJet(){
  const {abs,cos,exp,floor,max,min,sin}=Math,smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
  return (p,C,u,h)=>{
    if(u<0||h<.8)return true;
    const drawn=smooth(.1,.27,u),bulb=u<.12?1:.35;
    p.shade(-8,-h-3,8,1,(x,y,out)=>{
      const up=-y,from=h+1-up,mid=sin(up*.19+u*11)*.75*min(1,up/12);
      const foot=5*exp(-max(0,up)/1.7),neck=(1.05+.75*min(1,from/16))*(1-drawn*.85*max(0,cos((from/6.2+.32)*6.2832))),tip=2.2*bulb*exp(-(((from-2.2)/1.9)**2));
      const w=foot+max(neck*min(1,from/1.4),tip),q=(x-mid)/w;
      if(abs(q)>1||w<.62||y>.5&&abs(q)>.7)return;
      const head=tip>neck;
      if(up<2.2&&abs(x)>1.8)out.c=C[q<-.5?6:q<.35||up>1?5:4];
      else out.c=C[q<-.5?head||up%9<4?7:6:q<.12?head?7:6:q<.55?5:from<h*.7?3:4];
    });
    p.glowLine(0,-1,0,-h,7,C[5],.3);
    return true;
  };
}

// The stream of the water jet: a tight rod that frays into three strands past the middle, each
// running out in a point, with drops of water that have left them going on in front. Everything
// goes by a whole number of times in one loop, so its end meets its start.
export function createFrayedStream(tileNoise){
  const {abs,exp,floor,max,min,sin,PI}=Math,part=x=>x-floor(x),smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
  // Where it goes, its share of the thickness, how far it reaches, by how much that changes, how
  // often in one loop, and where it starts.
  const strands=[[-.62,.42,.9,.07,3,.1],[.66,.4,.86,.08,4,.55],[.04,.56,1.01,.07,3,.7]];
  return (p,C,ph,L,S)=>{
    const sag=x=>x<=L?(x/L)**2*9:9+(x-L)*.16+((x-L)/60)**2*10,ends=strands.map(([,,reach,by,runs,from])=>L*(reach+by*sin((ph*runs+from)*2*PI)));
    for(let X=0;X<=L*1.12;X++){
      const x=X+.5,u=x/L,yc=sag(x),half=2.6+5*min(1,u)**1.1,open=smooth(.4,.95,u),near=part(x/65-ph*8),surge=1+.24*exp(-(((near-.5)/.13)**2))*(1-.4*u);
      const lines=strands.map(([at,share,,,,from],i)=>{
        const left=(ends[i]-x)/(L*.3);
        if(left<=0)return;
        const wave=tileNoise(x*.12-ph*20,i*4.3,20,0,S+4)*1.7*open,wide=half*surge*(share+(1-share)*(1-open)*.62)*min(1,left)**.7;
        return [yc+at*half*(.45+.55*open)*(.4+.6*open)+wave,max(.55,wide)];
      });
      for(let Y=floor(yc-half*1.7);Y<=yc+half*1.7+1;Y++){
        const y=Y+.5;
        let best=0,lit=0;
        for(const line of lines)if(line){const q=(y-line[0])/line[1],inner=1-abs(q);if(inner>best){best=inner;lit=q;}}
        if(!best)continue;
        // Before it frays the three are one, and it is lit as one.
        const q=lit*open+(y-yc)/(half*surge)*(1-open),streak=tileNoise(x*.06-ph*40,floor(y-yc+20)*1.7,40,0,S);
        let step=q<-.62?4:q<-.36?6:q<-.06?7:q<.2?6:q<.5?5:4;
        if(streak>.45)step=min(7,step+1);else if(streak<-.3)step=max(4,step-1);
        if(q>.74||best<.16&&q>0)step=3;
        p.px(X,Y,C[step]);
      }
    }
    // What has left the strands: a round front and a tail that runs out, smaller on its way.
    for(let i=0;i<7;i++){
      const go=part(ph*4+i/7),x=L*.84+go*56,y=sag(x)+(part(i*.618+.2)-.5)*13*(.4+.6*go),size=(1.5+1.5*part(i*.381))*smooth(0,.12,go)*(1-smooth(.62,1,go));
      if(size<.5)continue;
      const long=size*3.4;
      for(let j=-3;j<=3;j++)for(let n=-Math.ceil(long);n<=3;n++){
        const a=n>0?n/size:n/long,w=size*(n>0?1:1+a*.92),q=w>0?j/w:2;
        if(a*a*(n>0?1:0)+q*q>=1||n<=-long)continue;
        p.px(floor(x)+n,floor(y+n*.1)+j,C[n<-long*.55?4:q>.45?3:q>-.1?5:n>0?7:6]);
      }
    }
    return true;
  };
}

// Where the four effects draw these things: the layer, the name under which it is offered and the
// lines, as in ice-chips.js. The light that lies along the stream stays with the original's cells.
const before=(line,offer)=>[line,line.match(/^ */)[0]+offer+line.trimStart()];
export const waterCalls={
  'water/wave-crash#body':['body','wave',[before('      body(p, fade);','if (!OFFER(C, { t, S, fade, xc: crestX(t), A: crestH(t), W: faceW(t), k: lipK(t), lip, CRASH, EDGE })) ')]],
  'water/wave-crash#billow':['billow','foam',[before('      for (const f of puffs) {','if (!OFFER(C, puffs)) ')]],
  'water/geyser#column':['column','surge',[before('      column(p, H, thin);','if (!OFFER(C, { t, S, H, thin, HMAX, rise: t - ERUPT, fall: clamp((t - FALL) / (GONE - FALL)) })) ')]],
  'water/splash#jet':['jet','spring',[before('      jet(p);','if (!OFFER(C, t - HIT - JET, jetH(t - HIT - JET))) ')]],
  'water/water-jet#pixels':['pixels','stream',[
    before('  for (let X = 0; X <= L + 3; X++) {','const stream = OFFER(C, ph, L, S);\n  '),
    before('      p.px(X, Y, [WHITE, C[6], C[5], C[4]][lvl]);','if (!stream) ')
  ]]
};
