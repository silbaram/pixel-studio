// The arcs of a plasma explosion in a second drawing, the confirmed one. The first one is in
// short-arcs.js and stays for comparison. What strikes when, how long it stays, how it flares up again on the beat and
// how it draws back into the heart are as they were there. In that one two arcs that went the
// same way crossed, or an arc on the shell lay across both, and as they stay for some frames
// so did the ring they closed. Here the places of a discharge are laid out before any of it
// is drawn: arcs that would run into each other turn aside, a twig leaves on the side with
// room for it, and an arc on the shell touches one of the others at most.
//
// Exported with the complete effect as text, so the first function only uses its arguments.
export function createPartedArcs(ink,bolt,forks,rng){
  const silent=()=>{},{abs,atan2,ceil,cos,floor,hypot,max,min,round,sin,PI}=Math;
  // The least angle between two arcs from the heart, the cells each of them keeps on its sides,
  // and how far twigs and the arcs on the shell stay away from what they do not touch: so far
  // that no gap of a cell or two is left, which would look closed.
  const gap=.5,clear=3.2,apart=5,free=7;
  const turned=a=>a-2*PI*round(a/(2*PI)),polar=([x,y])=>[hypot(x,y),atan2(y,x)],place=(r,a)=>[cos(a)*r,sin(a)*r];
  const grown=(pts,by)=>pts.map(([x,y])=>[x*by,y*by]);
  // A line as points about a cell and a half apart.
  const close=pts=>pts.slice(1).flatMap(([x,y],i)=>{
    const [a,b]=pts[i],n=max(1,round(hypot(x-a,y-b)/1.5));
    return Array.from({length:n},(_,j)=>[a+(x-a)*(j+1)/n,b+(y-b)*(j+1)/n]);
  });
  const nearest=([x,y],pts)=>pts.reduce((least,[u,v])=>min(least,hypot(x-u,y-v)),99);
  // From which angle to which a line of [radius, angle] runs between two radii.
  const span=(line,low,high)=>{
    const seen=line.filter(([r])=>r>low&&r<high).map(([,a])=>a);
    if(!seen.length)return [];
    const off=seen.map(a=>turned(a-seen[0]));
    return [[seen[0]+min(...off),seen[0]+max(...off)]];
  };
  // The places of one discharge. `out` are its arcs from the heart with their twigs, `over`
  // those on a shell of radius 1. `times` has the radius of the shell and the size of the
  // others at every half beat it stays.
  function laid({out,over},times){
    const rays=out.map(([path,fork])=>{
      const [,at]=polar(path.at(-1));
      return {path,fork,at,to:at};
    }),around=[...rays].sort((a,b)=>a.at-b.at),n=around.length;
    const between=k=>around[(k+1)%n].to-around[k].to+(k===n-1?2*PI:0);
    for(let turn=0;turn<40;turn++)for(let k=0;k<n;k++){
      const short=max(0,gap-between(k))/2;
      around[k].to-=short;around[(k+1)%n].to+=short;
    }
    // Each has half of the way to its neighbours. Where a bend would leave that it turns back,
    // so it stays as long as it was.
    around.forEach((ray,k)=>{
      const sides=[between((k+n-1)%n)/2,between(k)/2];
      ray.line=ink.bent(ray.path,5.5).map((point,i)=>{
        if(!i)return point;
        const [r,a]=polar(point),[low,high]=sides.map(v=>max(.02,v-clear/max(r,1))),wide=low+high,off=turned(a-ray.at)+low,q=off-2*wide*floor(off/(2*wide));
        return place(r,ray.to-low+(q>wide?2*wide-q:q));
      });
    });
    // A twig is only turned over or shortened where it would come near another line, and left
    // out where there is no room for it at all.
    for(const ray of rays)if(ray.fork){
      const [[a,b]]=ray.fork,[ex,ey]=ray.fork.at(-1),long=hypot(ex-a,ey-b),way=atan2(ey-b,ex-a),side=turned(way-ray.at)<0?-1:1;
      ray.base=ray.path.findIndex(([u,v])=>u===a&&v===b)/(ray.path.length-1);
      const [x,y]=ink.along(ray.line,ray.base),own=close(ray.line),others=rays.flatMap(q=>q===ray?[]:[...close(q.line),...q.twig?close(q.twig):[]]);
      let most=-1;
      for(const size of [1,.75,.55,.4])for(const turn of [side,-side])for(const lean of [.95,.7,.5,1.25]){
        if(most>free)break;
        const twig=ink.bent(ray.fork,4).map(([u,v],i)=>{
          const [r,d]=polar([u-a,v-b]),[p,q]=place(r*size,ray.to+turn*lean+turn*side*turned(d-way)*.6);
          return i?[x+p,y+q]:[x,y];
        });
        const room=min(...close(twig).filter(([u,v])=>hypot(u-x,v-y)>long*size*.5).map(q=>min(nearest(q,others),nearest(q,own)*1.35)));
        if(room>most+.01){most=room;ray.twig=twig;}
      }
      if(most<clear)ray.twig=null;
    }
    // An arc on the shell is moved round it, as little as it takes, until it touches one of the
    // others at most and none of its own kind.
    const lines=rays.flatMap(({line,twig})=>twig?[line,twig]:[line]).map(line=>close(line).map(polar)),taken=[];
    const shells=over.map(path=>{
      const pts=ink.bent(path,.12).map(polar),radii=pts.map(([r])=>r),low=min(...radii),high=max(...radii),[[from,to]]=span(pts,0,9);
      const met=times.map(([R,g])=>[R,apart/max(R,1),lines.flatMap(line=>span(line,(R*low-apart)/g,(R*high+apart)/g))]);
      let least=Infinity,best=0;
      for(let k=0;k<=70&&least;k++){
        const by=(k%2?1:-1)*ceil(k/2)*.09,hits=pad=>([u,v])=>abs(turned((u+v-from-to)/2-by))<(v-u+to-from)/2+pad;
        const cost=met.reduce((sum,[R,pad,spans])=>sum+R*R*(max(0,spans.filter(hits(pad)).length-1)+2*taken.filter(hits(pad)).length),0);
        if(cost<least){least=cost;best=by;}
      }
      taken.push([from+best,to+best]);
      return pts.map(([r,a])=>place(r,a+best));
    });
    return {rays,shells};
  }
  return (p,C,V,seed,t,charge,shell,arc)=>{
    const left=charge(t);
    // The original has none left by then.
    if(.8*left<=.05)return true;
    const dice=i=>rng(seed,76,i).next(),beat=floor(t*18),s=ink.since(beat,dice,2,3),reach=v=>.45+.55*v,then=charge(s/18),size=t=>reach(charge(t))/reach(then);
    let end=beat+1;
    while(ink.since(end,dice,2,3)===s)end++;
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
    const now=struck(beat,left),R=shell(t),times=Array.from({length:2*(end-s)+1},(_,i)=>(s+i/2)/18).map(t=>[shell(t),size(t)]);
    const {rays,shells}=laid(struck(s,then),times),lines=rays.map(ray=>grown(ray.line,size(t)));
    // White on the beat, blue between two of them, and less of it every time.
    const fresh=t*18-beat<.55,again=beat-s,hot=left*(fresh?again?1.05:2.2:.72)*(1-.1*again),wide=.3+.42*left,whole=min(1,.15+1.8*left);
    // The light of every stretch of the original on the same stretch of the arc that is there.
    const light=(path,line,k,from=0)=>{
      const last=path.length-1;
      let i=0;
      arc({glowLine:(ax,ay,bx,by,...look)=>{
        const at=v=>ink.along(line,(from+(1-from)*v/last)*whole);
        p.glowLine(...at(i),...at(++i),...look);
      },line:silent},path,C,V,k);
    };
    now.out.forEach(([path,fork],i)=>{
      const {twig,base=.5}=rays[i],line=lines[i],shown=twig&&whole===1&&(fresh||!again)&&grown(twig,size(t));
      light(path,line,.8*left);
      ink.line(line,hot,wide,{cool:.35,thin:.35,reach:whole});
      // Where the twig is gone its light is on the arc it left.
      if(fork)light(fork,shown||line,.5*left,shown?0:base);
      if(shown)ink.line(shown,.6*hot,.85*wide,{cool:.3,thin:.3});
    });
    now.over.forEach((path,i)=>{
      // They go with the shell. What light they still had is then on the others.
      const gone=whole<.8,line=gone?lines[i%now.out.length]:grown(shells[i],R);
      light(grown(path,R),line,.6*left);
      if(gone)return;
      ink.line(line,.85*hot,.95*wide,{cool:.3,thin:.3,reach:whole});
      if(whole===1)ink.dot(line[0],.85*hot,.3);
    });
    ink.flush(p,[V[0],V[1],V[2],C[3],C[4],C[5],V[4],C[6]]);
    return true;
  };
}

// What the original draws there, line for line. Only a bundle of layers asks for it. In one
// the rings are mended where a single cell is missing, but not where something covers it. A
// ring under an arc of the original was not mended there and has to stay so when that arc has
// moved, or the bundle would differ from the complete effect in cells where it did not before.
export function createPlainArcs(bolt,forks,rng){
  const {cos,sin,floor,round,PI}=Math;
  return (p,C,V,seed,t,charge,shell,arc)=>{
    const left=charge(t),r=rng(seed,floor(t*18),17),R=shell(t);
    for(let i=2+round(4*left);i>0;i--){
      const a=r.range(0,2*PI),l=r.range(26,58)*(.45+.55*left),path=bolt(r,0,0,cos(a)*l,sin(a)*l,{jag:.28,depth:4});
      arc(p,path,C,V,.8*left);
      if(r.chance(.5))for(const fork of forks(r,path,{count:1,len:14,jag:.35}))arc(p,fork,C,V,.5*left);
    }
    for(let i=0;i<3;i++){
      const a=r.range(0,2*PI),b=a+r.range(.3,.6);
      arc(p,bolt(r,cos(a)*R,sin(a)*R,cos(b)*R,sin(b)*R,{jag:.4,depth:3}),C,V,.6*left);
    }
  };
}
