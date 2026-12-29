// The small currents of five electric effects, that of the thunderclap confirmed and the
// others in drawings under review: what runs over the
// hand while a charge builds up and is left there after the burst, what is left round the
// caster of a thunderclap, the arcs of an electric pulse and of a plasma explosion, and the
// ones that leap between two places of an electrified body. The original strikes most of them
// anew on every frame. Here one that has been struck stays where it is for the few frames of
// its discharge: a contact, a few bends with a white heart, then blue, then a thread. It is
// only there on the frames the original has it. Its light is the original's, spot by spot, as
// many, in the same order, as wide, as bright and in the same colour, laid on the arc that is
// there.
//
// Exported with the complete effects as text, so the functions only use their arguments.
export function createShortArcs(){
  const N=512,HALF=256,grid=new Uint8Array(N*N),cells=[],{min,max,floor,ceil,hypot,sin}=Math;
  // How hot an arc has to be, the radii of its rim, body, core and heart, and the colour of
  // each of these in the palette, counted from 1. The last row is the strike itself.
  const heats=[
    [0,[.9,.62,0,0],[4,5,0,0]],
    [.3,[1.1,.8,0,0],[4,5,0,0]],
    [.45,[1.3,1.05,.66,0],[4,6,7,0]],
    [.7,[1.5,1.25,.9,.62],[4,6,7,8]],
    [2,[1.8,1.5,1.15,.85],[4,6,7,8]]
  ];
  const heat=h=>heats.findLast(([from])=>h>=from)??heats[0];
  const grain=i=>{const x=sin(i*12.9898)*43758.5453;return x-floor(x)-.5;};
  const cell=(x,y,step)=>{
    if(x<-HALF||y<-HALF||x>=HALF||y>=HALF)return;
    const i=(y+HALF)*N+x+HALF;
    if(!grid[i])cells.push(i);
    if(step>grid[i])grid[i]=step;
  };
  const draw=([ax,ay],[bx,by],radii,steps)=>{
    const [R]=radii,dx=bx-ax,dy=by-ay,long=dx*dx+dy*dy||1;
    for(let y=floor(min(ay,by)-R);y<=ceil(max(ay,by)+R);y++)for(let x=floor(min(ax,bx)-R);x<=ceil(max(ax,bx)+R);x++){
      const v=max(0,min(1,((x+.5-ax)*dx+(y+.5-ay)*dy)/long)),d=hypot(x+.5-ax-v*dx,y+.5-ay-v*dy);
      let j=3;
      while(j>=0&&!(radii[j]&&d<=radii[j]))j--;
      if(j>=0)cell(x,y,steps[j]);
    }
  };
  // The place a share of the way along a line of points.
  const along=(pts,v)=>{
    const u=max(0,min(1,v))*(pts.length-1),i=min(pts.length-2,floor(u)),r=u-i;
    return [pts[i][0]+(pts[i+1][0]-pts[i][0])*r,pts[i][1]+(pts[i+1][1]-pts[i][1])*r];
  };
  return {
    along,grain,
    // The large bends of a line, about so many cells from one to the next. The original halves
    // a line again and again, so every second or fourth point is a bend it made before the
    // small ones, and what lies between two of them is straight. The ends stay.
    bent(pts,far){
      const last=pts.length-1,long=pts.slice(1).reduce((n,[x,y],i)=>n+hypot(x-pts[i][0],y-pts[i][1]),0);
      let step=1;
      while(last/step>2&&last%(2*step)===0&&long*step/last<far*.75)step*=2;
      return pts.filter((_,i)=>i%step===0);
    },
    // The first frame of the discharge that frame `n` belongs to. Each lasts from `short` to
    // `long` frames, as its dice say.
    since(n,dice,short,long){
      for(let i=0,from=0;;i++){
        const to=from+short+floor(dice(i)*(long-short+1));
        if(n<to)return from;
        from=to;
      }
    },
    // A line from its contact to its end. It is thinner and colder towards the end. `edge` is
    // how much wider its rim is, in the colour `rim` where it has one of its own.
    line(pts,hot,size,{cool=.3,thin=.45,reach=1,edge=0,rim=0}={}){
      const last=pts.length-1;
      for(let i=0;i<last;i++){
        const v=(i+.5)/last;
        if(i/last>=reach)break;
        const [,radii,steps]=heat(hot>=2?hot-(v>.8?1.2:0):hot-cool*v+.1*grain(i+1)),g=size*(1-thin*v);
        draw(pts[i],(i+1)/last>reach?along(pts,reach):pts[i+1],radii.map((r,j)=>r&&(j||r*g>=.6)&&max(j?.6:.85,r*g)+(j?0:edge)),rim?[rim,...steps.slice(1)]:steps);
      }
    },
    // Where it holds on.
    dot([x,y],hot,size){
      const [,[rim,body,core],steps]=heat(hot);
      draw([x,y],[x,y],[rim*size+.55,body*size+.35,core&&core*size+.2,0],[steps[0],steps[1],steps[3]||steps[2],0]);
    },
    flush(p,ramp){
      for(const i of cells){
        p.px(i%N-HALF,floor(i/N)-HALF,ramp[grid[i]-1]);
        grid[i]=0;
      }
      cells.length=0;
    }
  };
}

// One crackle of the original in the new drawing. `now` is the one it draws on this frame,
// `held` the one it struck when the discharge began, `n` how many frames ago that was, `k` and
// `glow` what the original hands on. With `flip` it holds on to its far end.
export function createSparks(ink,crackle){
  const {min,max,ceil}=Math,silent=()=>{},beat=[2,1,.74,.56],drawn=[1,1,.92,.8];
  return (p,C,now,held,n,k,glow,{size=1,flip=false,both=false}={})=>{
    if(k<=.02)return;
    const step=min(3,n),hot=step||k<.3?k*(step?beat[step]:1.2)*1.05:2,reach=drawn[step];
    const [trunk,...rest]=held.paths.map(({pts,w})=>({w,pts:w>=1&&flip?[...pts].reverse():pts})),line=ink.bent(trunk.pts,4.6);
    // A fork leaves the bend it left, and is the first to cool.
    const forks=step>1?[]:rest.filter(({w,pts})=>w>.4&&pts.length>2).map(({pts})=>{
      const i=trunk.pts.findIndex(([x,y])=>x===pts[0][0]&&y===pts[0][1]);
      if(i<0)return;
      const [x,y]=ink.along(line,i/(trunk.pts.length-1)),[[a,b]]=pts;
      return ink.bent(pts.map(([u,v])=>[u-a+x,v-b+y]),3);
    }).filter(Boolean);
    // The light of the original: the spots of its trunk at the same share of this one, those
    // of its forks on the forks that are left, and on the trunk where there are none.
    const spots=[],many=now.paths.reduce((sum,{pts,w})=>sum+(w<1?ceil((pts.length-1)/3):0),0);
    let r=0;
    for(const {pts,w} of now.paths)for(let i=0;i<pts.length-1;i+=3){
      const u=i/(pts.length-1);
      if(w>=1){spots.push(ink.along(line,(flip?1-u:u)*reach));continue;}
      spots.push(forks.length?ink.along(forks[r%forks.length],.3+.5*((r/forks.length|0)%2)):ink.along(line,(r+.5)/many*reach));
      r++;
    }
    let spot=0;
    crackle({glow:(x,y,...look)=>p.glow(...spots[spot++],...look),px:silent,dot:silent},now,k,C,glow);
    for(const path of forks)ink.line(path,(step?.5:.9)*k,.62*size,{cool:.3,thin:.3});
    ink.line(line,hot,size,{reach});
    ink.dot(line[0],hot,.6*size);
    if(both&&step<2)ink.dot(line.at(-1),step?hot-.2:.9,.45*size);
    ink.flush(p,C);
  };
}

// What whips into the core while a charge builds up, what runs over its skin, and what is
// left at the hand after the burst.
export function createChargeSparks(ink,sparks,zigzag,rng){
  const {cos,sin,max,ceil,floor,PI}=Math,part=(...key)=>i=>rng(...key,i).next();
  return (p,kind,C,seed,f,...more)=>{
    if(kind==='whip'){
      // Each one is there for three frames at most, and holds on to the core.
      const [arcs,x,y]=more;
      for(const a of arcs){
        const m=ceil(a.t*30-1e-4),struck=at=>zigzag(rng(a.seed,at),a.x,a.y,x,y,.35,.4);
        sparks(p,C,struck(f),struck(m),max(0,f-m),.85,.4,{flip:true});
      }
      return true;
    }
    // The place on the skin or at the hand is that of the frame it was struck on. How long it
    // is and how far the skin reaches is that of now.
    const [first,x,y,r,near,far,long,jag,k]=more,m=first+ink.since(f-first,part(seed,kind==='skin'?73:74),3,4);
    const struck=at=>{
      const q=kind==='skin'?rng(seed,5,at):rng(seed,8,at),a=q.range(0,2*PI),l=q.range(near,far)*long;
      return zigzag(q,x+cos(a)*r,y+sin(a)*r,x+cos(a)*(r+l),y+sin(a)*(r+l),jag,.3);
    };
    sparks(p,C,struck(f),struck(m),f-m,k,.3);
    return true;
  };
}

// The small arcs round the caster as the charge of a thunderclap bleeds away. The original
// leaves a frame out now and then. One that comes back after it is still the same arc.
export function createThunderSparks(ink,sparks,zigzag,rng){
  const {cos,sin,PI}=Math;
  return (p,C,seed,f,first,k)=>{
    const lit=at=>rng(seed,9,at).next()<.8;
    let m=first+ink.since(f-first,i=>rng(seed,75,i).next(),3,5);
    while(!lit(m))m++;
    const struck=at=>{
      const r=rng(seed,9,at);
      r.next();
      const x=r.range(-14,14),y=r.range(-34,-4),b=r.range(0,2*PI),l=r.range(6,13);
      return zigzag(r,x,y,x+cos(b)*l,y+sin(b)*l,.4,.3);
    };
    // Where it comes back it lights up once more.
    let from=f;
    while(from>m&&lit(from-1))from--;
    sparks(p,C,struck(f),struck(m),from>m?f-from+1:f-m,k,.35);
    return true;
  };
}

// The arcs of an electric pulse: those of the charge, the star of the discharge, and those on
// the skin of its bubble, the last ones among them.
export function createPulseArcs(ink,strokeArc,bolt,Rng){
  const silent=()=>{},{cos,sin,atan2,hypot,floor,min,PI}=Math;
  // The light is laid at the same share of the line that is there.
  const light=(p,now,line,look,k,w)=>{
    let i=0;
    strokeArc({glow:(x,y,...rest)=>p.glow(...ink.along(line,(3*++i-1)/(now.length-1)),...rest),circle:silent,px:silent},now,look,k,w);
  };
  return (p,kind,C,...more)=>{
    if(kind==='charge'){
      // A new one every three or four frames, short, at the skin of the mote.
      const [seed,f,r,k]=more,m=ink.since(f,i=>new Rng(seed*97+7e3+i).next(),3,4),n=1+floor(k*3);
      const struck=at=>{
        const q=new Rng(seed*97+at);
        return Array.from({length:n},()=>{
          const a=q.range(0,2*PI),l=r+2+q.range(2,6)*k;
          return bolt(q,cos(a)*r,-7+sin(a)*r,cos(a)*l,-7+sin(a)*l,{jag:.4,depth:2});
        });
      },held=struck(m);
      struck(f).forEach((now,i)=>{
        const line=ink.bent(held[i],2.6),hot=[2,.9,.6,.4][min(3,f-m)];
        light(p,now,line,[C[2],C[5],C[4]],.7,.5);
        ink.line(line,hot,.7,{edge:.2});
      });
    }else if(kind==='star'){
      // The rays that were struck first draw back to the middle, and cool from their tips.
      const [star,first,k]=more,[ox,oy]=[0,-7];
      star.forEach((now,i)=>{
        const [x,y]=now.at(-1),[u,v]=first[i].at(-1),g=hypot(x-ox,y-oy)/(hypot(u-ox,v-oy)||1);
        let turn=atan2(y-oy,x-ox)-atan2(v-oy,u-ox);
        turn=.2*(turn-2*PI*floor((turn+PI)/(2*PI)));
        const c=g*cos(turn),s=g*sin(turn),line=ink.bent(first[i].map(([a,b])=>[ox+(a-ox)*c-(b-oy)*s,min(-.5,oy+(a-ox)*s+(b-oy)*c)]),6);
        light(p,now,line,[C[3],C[6],C[5]],k,1.3);
        ink.line(line,star===first?2:.35+k,1.1+.5*k,{cool:.45,thin:.55,edge:.5});
      });
    }else{
      // These keep their path in the original too.
      const [arcs,t]=more;
      for(const {t:from,pts,life} of arcs){
        const k=1-(t-from)/(life+.03),line=ink.bent(pts,4.5),hot=t-from<.02?2:1.1*k;
        light(p,pts,line,[C[2],C[5],C[4]],k,.8);
        ink.line(line,hot,.8,{cool:.35,thin:.45,edge:.35,rim:3});
        ink.dot(line[0],hot,.45);
      }
    }
    ink.flush(p,C);
    return true;
  };
}

// The arcs of a plasma explosion, out of its heart and over its shell. The original strikes
// all of them anew eighteen times a second. That beat stays: on it the arcs that are there
// light up again, two or three times, before new ones take their place.
export function createPlasmaArcs(ink,bolt,forks,rng){
  const silent=()=>{},{cos,sin,round,min,PI}=Math;
  return (p,C,V,seed,t,charge,shell,arc)=>{
    const left=charge(t);
    // The original has none left by then.
    if(.8*left<=.05)return true;
    const beat=Math.floor(t*18),s=ink.since(beat,i=>rng(seed,76,i).next(),2,3),then=charge(s/18),reach=v=>.45+.55*v;
    // What the original strikes: the arcs with their forks, and those over a shell of radius 1.
    const struck=(at,v)=>{
      const r=rng(seed,at,17),out=Array.from({length:2+round(4*v)},()=>{
        const a=r.range(0,2*PI),l=r.range(26,58)*reach(v),path=bolt(r,0,0,cos(a)*l,sin(a)*l,{jag:.28,depth:4});
        return [path,r.chance(.5)?forks(r,path,{count:1,len:14,jag:.35})[0]:null];
      });
      const over=Array.from({length:3},()=>{
        const a=r.range(0,2*PI),b=a+r.range(.3,.6);
        return bolt(r,cos(a),sin(a),cos(b),sin(b),{jag:.4,depth:3});
      });
      return {out,over};
    };
    const now=struck(beat,left),held=beat===s?struck(s,then):struck(s,then),g=reach(left)/reach(then),R=shell(t);
    const grown=(pts,by)=>pts.map(([x,y])=>[x*by,y*by]);
    // The light of every stretch of the original on the same stretch of the arc that is there.
    const light=(path,line,k,from=0)=>{
      const last=path.length-1;
      let i=0;
      arc({glowLine:(ax,ay,bx,by,...look)=>{
        const at=v=>ink.along(line,(from+(1-from)*v/last)*whole);
        p.glowLine(...at(i),...at(++i),...look);
      },line:silent},path,C,V,k);
    };
    // White on the beat, blue between two of them, and less of it every time.
    const fresh=t*18-beat<.55,again=beat-s,hot=left*(fresh?again?1.05:2.2:.72)*(1-.1*again),size=.3+.42*left,whole=min(1,.15+1.8*left);
    const ramp=[V[0],V[1],V[2],C[3],C[4],C[5],V[4],C[6]];
    const out=held.out.map(([path])=>ink.bent(grown(path,g),5.5));
    now.out.forEach(([path,fork],i)=>{
      const [struckPath,struckFork]=held.out[i],line=out[i];
      light(path,line,.8*left);
      ink.line(line,hot,size,{cool:.35,thin:.35,reach:whole});
      if(!struckFork){if(fork)light(fork,line,.5*left,.5);return;}
      const [x,y]=ink.along(line,struckPath.findIndex(q=>q[0]===struckFork[0][0]&&q[1]===struckFork[0][1])/(struckPath.length-1)),[[a,b]]=struckFork;
      const twig=ink.bent(struckFork.map(([u,v])=>[(u-a)*g+x,(v-b)*g+y]),4);
      if(fork)light(fork,twig,.5*left);
      if(whole===1&&(fresh||!again))ink.line(twig,.6*hot,.85*size,{cool:.3,thin:.3});
    });
    now.over.forEach((path,i)=>{
      // They go with the shell. What light they still had is then on the others.
      const gone=whole<.8,line=gone?out[i%now.out.length]:ink.bent(grown(held.over[i],R),4);
      light(grown(path,R),line,.6*left);
      if(gone)return;
      ink.line(line,.85*hot,.95*size,{cool:.3,thin:.3,reach:whole});
      if(whole===1)ink.dot(line[0],.85*hot,.3);
    });
    ink.flush(p,ramp);
    return true;
  };
}

// The arcs that leap between two places of the edge of an electrified body, and those of its
// feet to the floor. Their ends change on every second frame, so an arc lasts two: struck,
// and cooling where it was.
export function createBodySparks(sparks,zigzag,rng){
  return (p,kind,C,seed,f,same,i,a,b,k)=>{
    const m=f&1&&same?f-1:f,feet=kind==='feet';
    const struck=at=>feet?zigzag(rng(seed,9,at),...a,...b,.45,.3):zigzag(rng(seed,8,at,i),...a,...b,.42,.35);
    sparks(p,C,struck(f),struck(m),f-m,k,feet?.35:.4,{both:true});
    return true;
  };
}

// The lines of each effect that draw these currents: how one begins, and how it does with the
// new drawing in it. `OFFER(` stands for the call. Where a version is chosen the drawing takes
// it and the original is left out. In the text of a complete effect it is called at once.
const before=(line,offer)=>[line,line.match(/^ */)[0]+offer+line.trimStart()];
export const restCalls={
  'lightning/charge-up':['crackle','sparks',[
    before('        for (const a of arcs) crackle(p,','if (!arcs.length || !OFFER("whip", C, o.seed, f, arcs, x, y)) '),
    before('          crackle(p, zigzag(q, x + ','if (!OFFER("skin", C, o.seed, f, Math.floor(0.35 * REL * 30 + 1e-4) + 1, x, y, r, 3, 6, 0.5 + k, 0.4, 0.7)) '),
    before('          crackle(p, zigzag(qq, CX, CY, ','if (!OFFER("hand", C, o.seed, f, Math.floor((REL + 0.15) * 30 + 1e-4) + 1, CX, CY, 0, 5, 10, 1, 0.45, 0.8 * (1 - (a - 0.15) / 0.35) + 0.15)) ')
  ]],
  'lightning/thunderclap':['crackle','sparks',[
    before('          crackle(p, zigzag(r, x0, y0, ','if (!OFFER(C, o.seed, f, Math.floor((CLAP + 0.2) * 30 + 1e-4) + 1, 0.85 * k + 0.1)) ')
  ]],
  'lightning/electrified':['crackle','sparks',[
    before('    crackle(p, zigzag(rng(o.seed, 8, f, i), ','if (!OFFER("body", C, o.seed, f, !!jolt(f - 1) === !!j, i, a, b, k)) '),
    ['    crackle(p, zigzag(rng(o.seed, 9, f), x0, -1.5, x0 + s * r.range(5, 12), ',
      '    const x1 = x0 + s * r.range(5, 12);\n    if (!OFFER("feet", C, o.seed, f, !!jolt(f - 1) === !!j, 0, [x0, -1.5], [x1, -0.5], 0.7)) crackle(p, zigzag(rng(o.seed, 9, f), x0, -1.5, x1, ']
  ]],
  'scifi/emp-blast':['stroke-arc','arcs',[
    ['  const arcs = [], dead = [];','  const arcs = [], dead = [], stars = [];'],
    before('    for (let i = 0; i < 1 + Math.floor(k * 3); i++) {','if (!OFFER("charge", C, o.seed, f, r, k)) '),
    ['        star = [];','        stars.push(star = []);'],
    before('      for (const b of star) strokeArc(p,','if (!star.length || !OFFER("star", C, star, stars[0], 1 - (t - POP) / 0.3)) '),
    before('      for (const c of arcs) strokeArc(p,','if (!arcs.length || !OFFER("skin", C, arcs, t)) ')
  ]],
  'explosions/plasma-explosion':['arc','arcs',[
    ['      if (left > 0) {','      if (left > 0 && !OFFER(C, V, o.seed, t, (v) => 1 - smooth(0.15, 0.85, v), shell, arc)) {']
  ]]
};
// One line of an effect with the new drawing in it, or nothing where it has none.
export function restLine(source,line,call,calls=restCalls){
  const found=calls[source][2].find(([from])=>line.startsWith(from));
  return found&&found[1].replaceAll('OFFER(',()=>call)+line.slice(found[0].length);
}
