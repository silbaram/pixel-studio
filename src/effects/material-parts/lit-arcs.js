// The second drawing of the five bolts in held-arcs.js. All of these are confirmed, and the
// first ones stay for comparison. The bolt that struck first stays, on the
// same beat. What is new is that its light stays with it: every spot the original lays along
// the bolt it draws now is laid on the bolt that is there, as many of them, in the same
// order, as wide, as bright and in the same colour. So nothing has to run beside it any more
// to account for a light that lies elsewhere.
//
// Exported with the complete effects as text, so the function only uses its arguments.
export function createLitArcs(stroke,rng){
  const N=1024,HALF=512,grid=new Uint8Array(N*N),cells=[],silent=()=>{},{min,max,abs,floor,ceil,hypot,sin,cos}=Math;
  // How hot an arc has to be, the radii of its rim, body, core and heart, and the colour of
  // each of these in the palette, counted from 1. The last row is the strike itself.
  const heats=[
    [0,[1.6,.8,0,0],[3,5,0,0]],
    [.3,[1.8,1.1,.62,0],[3,4,6,0]],
    [.6,[2,1.35,.8,0],[3,4,6,0]],
    [.8,[2.1,1.5,1,.66],[3,5,7,8]],
    [2,[2.35,1.8,1.35,.95],[4,5,7,8]]
  ];
  // The same of a fork: while the bolt cools, when it lights up again, and at the strike.
  const thin=[[[1.1,.62,0,0],[3,4,0,0]],[[1.35,.75,0,0],[3,5,0,0]],[[1.75,1.1,.6,0],[4,5,8,0]]];
  const heat=h=>heats.findLast(([from])=>h>=from)??heats[0];
  const grain=i=>{const x=sin(i*12.9898)*43758.5453;return x-floor(x)-.5;};
  // How far a point is from the line between two others, and from a line of points.
  const off=(x,y,[ax,ay],[bx,by])=>{
    const dx=bx-ax,dy=by-ay,v=max(0,min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
    return hypot(x-ax-v*dx,y-ay-v*dy);
  };
  const apart=([x,y],line)=>{
    let near=1e9;
    for(let i=1;i<line.length;i++)near=min(near,off(x,y,line[i-1],line[i]));
    return near;
  };
  const draw=(a,b,radii,steps)=>{
    const [R]=radii;
    for(let y=floor(min(a[1],b[1])-R);y<=ceil(max(a[1],b[1])+R);y++)for(let x=floor(min(a[0],b[0])-R);x<=ceil(max(a[0],b[0])+R);x++){
      if(x<-HALF||y<-HALF||x>=HALF||y>=HALF)continue;
      const d=off(x+.5,y+.5,a,b);
      let j=3;
      while(j>=0&&!(radii[j]&&d<=radii[j]))j--;
      if(j<0)continue;
      const i=(y+HALF)*N+x+HALF;
      if(!grid[i])cells.push(i);
      if(steps[j]>grid[i])grid[i]=steps[j];
    }
  };
  // The place a share of the way along a line of points.
  const along=(pts,v)=>{
    const u=v*(pts.length-1),i=min(pts.length-2,floor(u)),r=u-i;
    return [pts[i][0]+(pts[i+1][0]-pts[i][0])*r,pts[i][1]+(pts[i+1][1]-pts[i][1])*r];
  };
  // A line that turns back on itself is eased where it does. Its ends and its bends stay.
  const eased=pts=>{
    const out=pts.map(q=>[...q]);
    for(let turn=0;turn<2;turn++)for(let i=1;i<out.length-1;i++){
      const [[ax,ay],[x,y],[bx,by]]=[out[i-1],out[i],out[i+1]],p=x-ax,q=y-ay,r=bx-x,s=by-y;
      const straight=(p*r+q*s)/(hypot(p,q)*hypot(r,s)||1);
      if(straight<.3){
        const k=min(1,.15+(.3-straight)*.9);
        out[i]=[x+((ax+bx)/2-x)*k,y+((ay+by)/2-y)*k];
      }
    }
    return out;
  };
  // An arc that never lets go is struck anew every five to eight frames, and one that has
  // only a moment left goes on to its end.
  const since=(n,seed,end)=>{
    for(let i=0,from=0;;i++){
      const to=from+5+floor(rng(seed,71,i).next()*4);
      if(n<to||end-to<4)return from;
      from=to;
    }
  };
  // `now` to `o` are what the original hands to its own stroke. `at(m)` is the bolt it
  // struck on frame `m` of the discharge, and `n` the frame now. `free` tells an arm that
  // ends in the air, `burst` many of them out of one point, `end` an arc that goes on.
  return (p,now,k,C,s,o,at,n,{free,burst,seed,end}={})=>{
    // Before it has arrived the bolt is the original's, and its light too.
    if(n<0)return stroke(p,now,k,C,s,o);
    if(k<=.02)return;
    const from=end?since(n,seed,end):0,age=n-from,held=at(from).paths,mine=now.paths[0].pts;
    // The others flicker by themselves. This one hardly does, so it gets a beat: two frames
    // of white, two of blue.
    const hot=k*(end?[1.35,.98,.78,.7][age%4]-.03*age:1),lit=o.hero||hot>=.8;
    const last=held[0].pts.length-1,smooth=eased(held[0].pts);
    // The trunk leans a little towards the bolt of this frame.
    const trunk=smooth.map(([x,y],i)=>{
      const [u,v]=along(mine,i/last);
      return [x+(u-x)*.15,y+(v-y)*.15];
    });
    const moved=[trunk],forks=[];
    // A fork ends where it is farthest from the trunk, so it never turns back and closes a
    // ring, and one that only runs beside the trunk is left out.
    const keep=(path,w,j)=>{
      let end=0,out=0;
      path.forEach((q,i)=>{const far=i&&apart(q,trunk);if(far>out){out=far;end=i;}});
      if(out<max(2.5,end*.9))return;
      const kept=path.slice(0,end+1);
      if(j)moved[j]=kept;
      forks.push([kept,w]);
    };
    // A fork stays with the point it left. It reaches out when the bolt lights up and draws
    // back while it cools.
    const turned=(pts,[x,y],by)=>{
      const [[a,b]]=pts,c=cos(by),q=sin(by);
      return pts.map(([u,v])=>[x+(u-a)*c-(v-b)*q,y+(u-a)*q+(v-b)*c]);
    };
    if(k>=.5)held.forEach(({pts,w},j)=>{
      if(!j||burst&&age&&w<.5)return;
      for(let m=0;m<j;m++){
        const i=held[m].pts.findIndex(([x,y])=>x===pts[0][0]&&y===pts[0][1]);
        if(i<0)continue;
        if(moved[m]?.[i]){
          const path=eased(turned(pts,moved[m][i],o.hero?0:.3*grain(j*3.7+age)));
          keep(path.slice(0,1+ceil((path.length-1)*(o.hero?1:lit?.95-.04*age:.6))),w,j);
        }
        return;
      }
    });
    // When it lights up again short ones leap from the bends where the original has its own.
    if(lit&&age)for(const {pts,w} of now.paths)if(w<1&&w>.5){
      const i=mine.findIndex(([x,y])=>x===pts[0][0]&&y===pts[0][1]);
      if(i>0)keep(turned(pts,along(trunk,i/(mine.length-1)),0).slice(0,4),w);
    }
    // The light of the original, spot by spot: those of its trunk at the same share of this
    // one, those of its forks along the forks that are left, and on the trunk if there are
    // more than these can carry.
    const many=now.paths.reduce((n,{pts,w})=>n+(w<1&&k>=.5?ceil((pts.length-1)/3):0),0);
    const lines=forks.map(([path])=>path),long=lines.reduce((n,path)=>n+path.length-1,0),own=min(many,ceil(long*.75)),places=[];
    let fork=0;
    for(const {pts,w} of now.paths){
      if(w<1&&k<.5)continue;
      for(let i=0;i<pts.length-1;i+=3){
        if(w>=1){places.push(along(trunk,i/(pts.length-1)));continue;}
        const r=fork++;
        if(r>=own){places.push(along(trunk,(r-own+.5)/(many-own)));continue;}
        let u=(r+.5)/own*long;
        const path=lines.find(q=>u<=q.length-1||(u-=q.length-1,false))??lines.at(-1);
        places.push(along(path,min(1,u/(path.length-1))));
      }
    }
    let spot=0;
    stroke({glow:(x,y,...look)=>p.glow(...places[spot++],...look),px:silent,dot:silent},now,k,C,s,o);
    // While it cools, what is left of its white runs along it. It cools from its far end,
    // and not evenly.
    const flow=(age*.31+.2)%1;
    for(let i=0;i<last;i++){
      const v=i/last,own=hot-(free?.05*age*v:0)+.08*grain(i+1);
      const [,radii,steps]=heat(o.hero?2:!lit&&k>=.3&&abs(v-flow)<.09?max(own,.82):own),g=s*(free?1-.4*v:1);
      draw(trunk[i],trunk[i+1],radii.map((r,j)=>r&&max(j?.5:.75,r*g)),steps);
    }
    for(const [path,w] of forks){
      const [radii,steps]=thin[o.hero?2:lit?1:0],end=path.length-1;
      for(let i=0;i<end;i++)draw(path[i],path[i+1],radii.map((r,j)=>r&&max(j?.5:.75,r*s*(.55+.7*w)*(1-.35*i/end))),steps);
    }
    for(const i of cells){
      p.px(i%N-HALF,floor(i/N)-HALF,C[grid[i]-1]);
      grid[i]=0;
    }
    cells.length=0;
  };
}
