// The third drawing of the eight bolts a charge throws out, under review beside the two
// before it, which are in held-arcs.js and lit-arcs.js. As in the second one a bolt stays
// where it struck first, cools, flares up again, and has its light on it. That one had lost
// some of the burst: it went blue at once, and only the few longest of its forks were left.
// Here every fork the original throws out on a frame leaves the bolt that is there, at the
// same share of the way and as long as it was, with its own light, and the bolt burns white
// from the hand outwards. No light is added, and no line is wider than in the original.
export function createBurstBolts(stroke){
  const N=1024,HALF=512,grid=new Uint8Array(N*N),whose=new Uint8Array(N*N),cells=[],silent=()=>{},{min,max,abs,floor,ceil,hypot,sin,cos,atan2,PI}=Math;
  const grain=i=>{const x=sin(i*12.9898)*43758.5453;return x-floor(x)-.5;};
  const angle=turn=>turn-2*PI*floor((turn+PI)/(2*PI));
  // A stroke with a rim, a body and a core. The brighter step stays where two of them meet,
  // and every cell remembers the line it belongs to.
  const draw=([ax,ay],[bx,by],radii,steps,line)=>{
    const [R]=radii,dx=bx-ax,dy=by-ay,long=dx*dx+dy*dy||1;
    for(let y=floor(min(ay,by)-R);y<=ceil(max(ay,by)+R);y++)for(let x=floor(min(ax,bx)-R);x<=ceil(max(ax,bx)+R);x++){
      if(x<-HALF||y<-HALF||x>=HALF||y>=HALF)continue;
      const v=max(0,min(1,((x+.5-ax)*dx+(y+.5-ay)*dy)/long)),d=hypot(x+.5-ax-v*dx,y+.5-ay-v*dy);
      let j=radii.length-1;
      while(j>=0&&d>radii[j])j--;
      if(j<0)continue;
      const i=(y+HALF)*N+x+HALF;
      if(!grid[i])cells.push(i);
      if(steps[j]>grid[i]){grid[i]=steps[j];whose[i]=line;}
    }
  };
  // Which lines have a cell within a distance of a point, a bit for each.
  const beside=(x,y,far)=>{
    let which=0;
    for(let v=floor(y-far);v<=floor(y+far);v++)for(let u=floor(x-far);u<=floor(x+far);u++){
      const i=(v+HALF)*N+u+HALF;
      if(u>=-HALF&&v>=-HALF&&u<HALF&&v<HALF&&grid[i]&&hypot(u+.5-x,v+.5-y)<=far)which|=1<<whose[i]%31;
    }
    return which;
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
  // Where a bolt swings far out of its own direction it is drawn in, or it would lie across
  // the next one for as long as it stays.
  const drawnIn=pts=>{
    const [[x0,y0]]=pts,[x1,y1]=pts.at(-1),way=atan2(y1-y0,x1-x0);
    return pts.map(([x,y])=>{
      const r=hypot(x-x0,y-y0),turn=angle(atan2(y-y0,x-x0)-way),most=.2;
      if(r<6||abs(turn)<=most)return [x,y];
      const to=way+(turn<0?-1:1)*(most+(abs(turn)-most)*.4);
      return [x0+r*cos(to),y0+r*sin(to)];
    });
  };
  // A fork from another place, turned by an angle, or on the other side of a direction.
  const moved=(pts,[x,y],by,way)=>{
    const [[a,b]]=pts,flip=way!==undefined,c=cos(flip?2*way:by),q=sin(flip?2*way:by),side=flip?-1:1;
    return pts.map(([u,v])=>[x+(u-a)*c-(v-b)*q*side,y+(u-a)*q+(v-b)*c*side]);
  };
  // `now` to `o` are what the original hands to its own stroke. `at(m)` is the bolt it
  // drew on frame m of this strike, and `n` the frame it is.
  return (p,now,k,C,s,o,at,n)=>{
    if(k<=.02)return;
    const [{pts:mine}]=now.paths,held=drawnIn(eased(at(0).paths[0].pts)),last=held.length-1;
    const trunk=held.map(([x,y],i)=>{
      const [u,v]=along(mine,i/last);
      return [x+(u-x)*.15,y+(v-y)*.15];
    });
    // It is white from the hand to as far as it is hot. While it cools the white gives way
    // from the far end, and a last bit of it runs out along the bolt.
    const strong=k>.6,hot=o.hero?2:1.35*k-.25,flow=.3+.12*n;
    for(let i=0;i<last;i++){
      const v=i/last,rest=hot-v+.08*grain(i+n*7),lit=rest>0||!strong&&abs(v-flow)<.08,g=s*(1.12-.3*v);
      const steps=o.hero?[4,7,8]:[3,lit&&v>.3?6:rest>-.35?5:4,lit?8:rest>-.12?7:6];
      draw(trunk[i],trunk[i+1],(strong?[2.1,1.3,.72]:[1.7,1,.6]).map((r,j)=>max(j?.5:.75,r*g)),steps,0);
    }
    const [hx,hy]=trunk[0],[ex,ey]=trunk[last],way=atan2(ey-hy,ex-hx),whole=k>=.5,paths=[trunk],drawn=[1];
    now.paths.forEach(({pts,w},j)=>{
      if(!j)return;
      // The line it leaves, and at which of its points.
      let m=0,i=-1;
      for(;m<j;m++){
        i=now.paths[m].pts.findIndex(([x,y])=>x===pts[0][0]&&y===pts[0][1]);
        if(i>=0)break;
      }
      const share=min(1,i/(now.paths[m].pts.length-1)),from=along(paths[m],share),far=max(.75,1.1*s*(.7+.5*w))+1.5;
      // It goes the way it went if that is clear, and else turned a little or on the other
      // side. Before it touches a line it has left it ends, so no bolt closes a ring by itself.
      let best,least=1e9;
      for(const by of [0,.3,-.3,.6,-.6,undefined,.9,-.9]){
        const path=moved(pts,from,by,by===undefined?way:undefined),kept=[path[0]];
        let left=~beside(...path[0],far),clear=true;
        for(let i=1;i<path.length&&clear;i++){
          const [x,y]=path[i],[u,v]=path[i-1],size=ceil(hypot(x-u,y-v));
          if(hypot(x-hx,y-hy)>10&&abs(angle(atan2(y-hy,x-hx)-way))>.5||y>1)break;
          let to=path[i];
          for(let q=1;q<=size&&clear;q++){
            const near=beside(u+(x-u)*q/size,v+(y-v)*q/size,far);
            clear=!(near&left);
            if(!clear)to=[u+(x-u)*(q-1)/size,v+(y-v)*(q-1)/size];
            left|=~near;
          }
          kept.push(to);
        }
        const cost=(path.length-kept.length+(clear?0:1))*2+abs(by??.8);
        if(cost<least){least=cost;best=kept;}
        if(!cost)break;
      }
      if(best.length<2)best.push(best[0]);
      paths[j]=best;
      // While the bolt is weak the original has none. Here a dim stump is left of it, and of
      // one that grew farther out on another nothing.
      const end=best.length-1,most=share>drawn[m]?0:whole?end:ceil(end*.4),steps=o.hero?[4,7]:whole?[3,5]:[3,4];
      drawn[j]=share>drawn[m]?-1:most/end;
      for(let i=0;i<most;i++)draw(best[i],best[i+1],[1.1,.55].map((r,q)=>max(q?.5:.75,r*s*(.7+.5*w)*(1-.3*i/end))),steps,j);
    });
    // The light of the original, spot by spot: as many, in the same order, as wide and as
    // strong, each at the same share of the line it belongs to.
    const places=[];
    now.paths.forEach(({pts,w},j)=>{
      if(w<1&&!whole)return;
      for(let i=0;i<pts.length-1;i+=3)places.push(along(paths[j],i/(pts.length-1)));
    });
    let spot=0;
    stroke({glow:(x,y,...look)=>p.glow(...places[spot++],...look),px:silent,dot:silent},now,k,C,s,o);
    for(const i of cells){
      p.px(i%N-HALF,floor(i/N)-HALF,C[grid[i]-1]);
      grid[i]=0;
    }
    cells.length=0;
  };
}
