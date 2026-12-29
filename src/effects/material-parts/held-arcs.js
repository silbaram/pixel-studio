// The bolts of five lightning effects, in a drawing under review. The original strikes a new
// bolt on every frame or every second one, so its bends jump about while both of its ends
// stay where they are. Here the bolt that struck first stays for as long as the discharge
// lasts: it cools from white to blue, lights up again on the original's own beat and
// trembles a little. The light is the original's, spot by spot. It lies along the bolt the
// original would have drawn, so where that one runs off to the side a thin current runs
// with it.
//
// Exported with the complete effects as text, so the function only uses its arguments.
export function createHeldArcs(stroke,rng){
  const N=1024,HALF=512,grid=new Uint8Array(N*N),cells=[],silent=()=>{},{min,max,floor,ceil,hypot,sin}=Math;
  // How hot an arc has to be, the radii of its halo, rim, body and core, and the colour of
  // each of these in the palette, counted from 1. The last row is the strike itself.
  const heats=[
    [0,[1.1,.6,0,0],[2,3,0,0]],
    [.14,[1.35,.75,0,0],[3,4,0,0]],
    [.28,[1.6,1.1,.6,0],[3,4,5,0]],
    [.62,[2.1,1.45,.95,.55],[3,4,5,6]],
    [.8,[2.1,1.5,1,.62],[3,5,6,8]],
    [2,[2.35,1.8,1.35,.95],[4,5,7,8]]
  ];
  const heat=h=>heats.findLast(([from])=>h>=from)??heats[0];
  const grain=i=>{const x=sin(i*12.9898)*43758.5453;return x-floor(x)-.5;};
  // How far a point is from the line between two others.
  const off=(x,y,[ax,ay],[bx,by])=>{
    const dx=bx-ax,dy=by-ay,v=max(0,min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
    return hypot(x-ax-v*dx,y-ay-v*dy);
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
    // Before it has arrived the bolt is the original's.
    if(n<0)return stroke(p,now,k,C,s,o);
    stroke({glow:(...spot)=>p.glow(...spot),px:silent,dot:silent},now,k,C,s,o);
    if(k<=.02)return;
    const from=end?since(n,seed,end):0,age=n-from,held=at(from),mine=now.paths[0].pts,moved=[],drawn=[];
    // The others flicker by themselves. This one hardly does, so it gets a beat that cools.
    const hot=k*(end?(age%2?.98-.04*age:1.35-.06*age):1);
    held.paths.forEach(({pts,w},j)=>{
      const trunk=w>=1,last=pts.length-1;
      // The trunk leans a little towards the bolt of this frame. A fork stays with the point
      // it left.
      let shift=[0,0];
      if(!trunk)for(let m=0;m<j;m++){
        const i=held.paths[m].pts.findIndex(([x,y])=>x===pts[0][0]&&y===pts[0][1]);
        if(i>=0){shift=[moved[m][i][0]-pts[0][0],moved[m][i][1]-pts[0][1]];break;}
      }
      const path=pts.map(([x,y],i)=>{
        if(!trunk)return [x+shift[0],y+shift[1]];
        const [u,v]=along(mine,i/last);
        return [x+(u-x)*.12,y+(v-y)*.12];
      });
      moved.push(path);
      // Forks go out where the original's do. In a burst the smallest only see the strike.
      if(!trunk&&(k<.5||burst&&age&&w<.5))return;
      const share=trunk?1:max(.25,1-(burst?.16:.09)*age),thin=trunk?1:.35+.5*w;
      for(let i=0;i<max(1,ceil(last*share));i++){
        const v=i/last,struck=o.hero&&trunk;
        // It cools from its far end, and not evenly. Only the strike is white in its forks.
        const own=trunk?hot:o.hero?.86*hot:min(.74,.86*hot);
        const h=struck?2:own-(free?.05*age*v:0)+.1*grain(i+j*17.3+1);
        const [,radii,steps]=heat(h),g=s*thin*(trunk?free?1-.45*v:1:1-.5*v);
        draw(path[i],path[i+1],[max(.55,radii[0]*g),radii[1]*g,radii[2]*g,radii[3]&&max(.5,radii[3]*min(1,g*1.25))],steps);
        drawn.push([path[i],path[i+1]]);
      }
    });
    // Where the light runs off to the side a thin current runs with it.
    if(k>=.5||end){
      const {pts}=now.paths[0];
      const aside=pts.map(([x,y])=>drawn.every(([a,b])=>off(x,y,a,b)>(burst?3.5:2.5)));
      for(let i=0;i<pts.length-1;i++)if(aside[i]||aside[i+1])draw(pts[i],pts[i+1],[.55,0,0,0],[hot>.8&&!burst?4:3,0,0,0]);
    }
    for(const i of cells){
      p.px(i%N-HALF,floor(i/N)-HALF,C[grid[i]-1]);
      grid[i]=0;
    }
    cells.length=0;
  };
}

// The line of each effect that strikes its bolt, and what the drawing above needs to know
// beside it. The coil draws other arcs too, and those stay as they are.
export const boltCalls={
  'lightning/zap-hit':['stroke(p, u < 1 ? { paths: [b.paths[0]] } : b, k, C, t < SNAP + 0.034 ? 0.95 : 0.7, { upTo: u, hero: t >= SNAP && t < SNAP + 0.034 });',
    '() => zigzag(rng(o.seed, 2, Math.ceil(SNAP * 30)), -66, Y0, 0, 0, 0.22, 0.35), f - Math.ceil(SNAP * 30)'],
  'lightning/tesla-coil':['stroke(p, zigzag(r, x0, y0, s.x, 0, 0.22, 0.55), k, C, age === 0 ? 0.95 : 0.8, { hero: age === 0 });',
    '() => zigzag(rng(o.seed, 41, s.f0, s.f0), x0, y0, s.x, 0, 0.22, 0.55), age'],
  'lightning/charge-up':['stroke(p, zigzag(rng(o.seed, 3, i, ba >> 1), CX, CY, b.x1, b.y1, 0.25, 0.75), BK[ba], C, ba === 0 ? 0.95 : 0.75, { hero: ba === 0 });',
    '() => zigzag(rng(o.seed, 3, i, 0), CX, CY, b.x1, b.y1, 0.25, 0.75), ba, { free: b.y1 < 0, burst: true }'],
  'lightning/thunderclap':['stroke(p, zigzag(r, 0, CY, b.x1, b.y1, 0.25, b.down ? 0.5 : 0.8), BK[ba], C, ba === 0 ? 1 : 0.8, { hero: ba === 0 });',
    '() => zigzag(rng(o.seed, 3, i, 0), 0, CY, b.x1, b.y1, 0.25, b.down ? 0.5 : 0.8), ba, { free: !b.down, burst: true }'],
  // The rods stand apart further up, so an earlier arc is widened to where they are now, and
  // rises in the middle as far as one does at this height.
  'lightning/spark-arc':['stroke(p, bowed(r, xl, yl, xr, yr, bow, 0.18 + 0.12 * u, 0.12 + 0.25 * u), k, C, t < 1 / FPS ? 0.95 : 0.8, { hero: t < 1 / FPS, light: 0.7 });',
    '(n) => { const v = clamp(n / FPS / SNAP), q = rng(o.seed, 1, n), [x, y] = rodAt(1, height(n / FPS)); if (v > 0.88) q.next(); q.next(); '+
    'q.next(); const b = bowed(q, -x, y, x, y, -(1.5 + 13 * u * u) * x / xr, 0.18 + 0.12 * v, 0.12 + 0.25 * v); '+
    'return { paths: b.paths.map(({ pts, w }) => ({ w, pts: pts.map(([a, c]) => [a * xr / x, yr + (c - y) * xr / x]) })) }; }, f, { seed: o.seed, end: Math.ceil(SNAP * FPS) }']
};
const inside=line=>line.slice('stroke(p, '.length,-');'.length);
// The same line with the new drawing in it.
export const heldCall=source=>{
  const [line,more]=boltCalls[source];
  return [line,'heldArc(p, '+inside(line)+', '+more+');'];
};
