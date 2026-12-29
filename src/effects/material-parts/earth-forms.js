// The first look at the earth: what flies off the ground when it is hit, and the ground that breaks.
// The stones of two effects were balls of one size, the clods of the dirt explosion the same, the
// slabs of the quake equal bricks in a row, and the cracks under a slam and a landing dark on dark
// with a gap where the blow falls. When a piece comes off, where it flies, how it rolls and how
// long it lives is the original's, and so is all light.
//
// Exported with the complete effect as text, so the drawings only use their arguments.

// Broken stones. Each has a few corners and a ridge where its faces meet, so it shows a lit face, one
// in between and one in the shade. It lands on one of its edges and lies there, larger ones a little
// nearer, and in the end it sinks into the ground instead of falling apart into dots.
// `tones` are its colours: the rim, the shade, the side, the lit side and the edge in the light.
export function createSplitStones(){
  const {atan2,ceil,cos,floor,hypot,max,min,round,sin,PI}=Math,part=x=>x-floor(x),dice=(x,y)=>part(sin(x*127.1+y*311.7)*43758.5453);
  // A block, a wedge, a flat piece, a splinter, a stump: the corners, and the ridge.
  const shapes=[[[-1,.2],[-.6,-.7],[.3,-.85],[1,-.2],[.75,.65],[-.55,.7]],[[-1.15,.5],[-.35,-.75],[.5,-.6],[1.05,.5]],[[-1.2,-.1],[-.5,-.5],[.95,-.45],[1.2,.2],[.4,.5],[-.95,.45]],[[-1.3,.25],[.1,-.55],[1.2,-.1],[.35,.5]],[[-.85,.6],[-.8,-.5],[-.1,-.95],[.8,-.45],[.7,.65]]];
  const ridges=[[.1,-.15],[.2,-.1],[.25,-.1],[.15,-.05],[.05,-.2]];
  return (p,list,tones)=>{
    const [rim,shade,side,lit,edge]=tones,stones=list.map(b=>{const n=dice(b.max,1);return {b,n,deep:floor(dice(b.max,2)*2+min(1.4,b.s*.3))};});
    // What lies nearer is in front.
    for(const {b,n,deep} of stones.sort((a,b)=>a.deep-b.deep)){
      const left=min(1,b.life/.45),r=(.95+.62*b.s+.026*b.s**3)*(b.rest?1:.4+.6*left),k=floor(n*shapes.length);
      if(left<.03)continue;
      let turn=round(b.a/(PI/8))*PI/8;
      const flat=shapes[k].map(([x,y])=>[x*r,y*r]),n0=flat.length;
      if(b.rest){
        // The longest of its edges that nearly lies below is the one it comes to lie on.
        let best=-9;
        const from=turn;
        flat.forEach(([x,y],i)=>{
          const [u,v]=flat[(i+1)%n0],down=PI-atan2(v-y,u-x)-from,off=atan2(sin(down),cos(down)),fit=cos(off)+hypot(u-x,v-y)/r*.35;
          if(fit>best){best=fit;turn=from+off;}
        });
      }
      const c=cos(turn),s=sin(turn),V=flat.map(([x,y])=>[x*c-y*s,x*s+y*c]),[gx,gy]=ridges[k],mx=(gx*c-gy*s)*r,my=(gx*s+gy*c)*r;
      const faces=V.map(([x,y],i)=>{const [u,v]=V[(i+1)%n0],l=hypot(u-x,v-y)||1;return {x,y,u,v,light:((u-x)*.86-(v-y)*.5)/l};});
      const X=floor(b.x),Y=floor(b.y),w=ceil(r*1.35)+1,cells=[];
      let low=-99,high=99;
      for(let j=-w;j<=w;j++)for(let i=-w;i<=w;i++){
        const x=i+.5,y=j+.5;
        if(V.some(([a,d],q)=>{const [e,f]=V[(q+1)%n0];return (e-a)*(y-d)-(f-d)*(x-a)<-.12*r;}))continue;
        const face=faces.find(f=>(f.x-mx)*(y-my)-(f.y-my)*(x-mx)>=0&&(f.u-mx)*(y-my)-(f.v-my)*(x-mx)<0)??faces[0];
        cells.push([i,j,face.light]);
        low=max(low,j);high=min(high,j);
      }
      if(!cells.length)cells.push([0,0,1]),low=high=0;
      // Nothing of it goes deeper into the ground than where it will lie.
      const up=max(0,Y+low-deep),gone=b.rest?floor((1-left)*(low-high+1)):0,own=new Set(cells.map(([i,j])=>i+','+j));
      const put=(i,j,color)=>{const y=Y+j-up+gone;if(!b.rest||y<=deep)p.px(X+i+.5,y+.5,color);};
      for(const [i,j,light] of cells){
        if(!own.has(i+','+(j+1)))put(i,j+1,rim);
        if(!own.has(i+1+','+j)&&r>2.2)put(i+1,j,rim);
      }
      for(const [i,j,light] of cells){
        const top=!own.has(i+','+(j-1)),far=!own.has(i-1+','+j),under=!own.has(i+','+(j+1));
        put(i,j,top&&light>.1||far&&light>.55?edge:light>.45?lit:light>-.35?side:r<2.4&&!under?side:shade);
      }
    }
    return true;
  };
}

// Clods of soil. They are crumbly lumps with a lit top, lose crumbs on the way they have come, and
// where one lands it falls apart into a low heap with crumbs beside it. In the end the heap sinks.
export function createThrownClods(gravity){
  const {ceil,cos,floor,max,min,round,sin,PI,atan2,hypot}=Math,part=x=>x-floor(x),dice=(x,y)=>part(sin(x*127.1+y*311.7)*43758.5453);
  return (p,list,E)=>{
    // Crumbs first, so no lump is hidden by those of another.
    for(const b of list){
      const age=b.max-b.life,left=min(1,b.life/.45);
      if(b.rest){
        // What has rolled off the heap.
        const n=round(b.s*.9);
        for(let i=0;i<n;i++){
          const way=dice(b.max,i+20)<.5?-1:1,far=(1.6+b.s)*(1.3+dice(b.max,i+30)*.8);
          if(dice(b.max,i+40)>left*1.1)continue;
          const x=floor(b.x+way*far),y=dice(b.max,i+50)<.6?0:1;
          p.px(x+.5,y+.5,E[dice(b.max,i+60)<.45?4:3]);
          if(i%3===0&&b.s>1.6)p.px(x+1.5,y+.5,E[2]);
        }
        continue;
      }
      // In flight they trail behind on its own way, and thin out.
      const speed=hypot(b.vx,b.vy),n=speed>70?floor(1+b.s*1.5):0;
      for(let i=0;i<n;i++){
        const back=(b.s*1.3+1.5+i*(1.2+i*.55)+dice(b.max,i+3)*1.6)/speed;
        if(back>age*.8)break;
        if(dice(b.max,i+9)<.18)continue;
        const x=b.x-b.vx*back*(1-back*.8)+(dice(b.max,i+5)-.5)*(2+b.s),y=b.y-b.vy*back+gravity*back*back*.6+(dice(b.max,i+7)-.5)*(2+b.s);
        if(y>1)continue;
        p.px(floor(x)+.5,floor(y)+.5,E[i<n*.4?4:3]);
        if(i<2&&b.s>2)p.px(floor(x)+1.5,floor(y)+.5,E[2]);
      }
    }
    for(const b of list){
      const left=min(1,b.life/.45),r=.75+.62*b.s+.036*b.s**3;
      if(left<.03)continue;
      const X=floor(b.x),Y=floor(b.y),own=new Map(),w=ceil(r*1.7)+1;
      if(b.rest){
        const wide=r*(1.4+.3*(1-left)),tall=(r*.95+.8)*left,lean=(dice(b.max,2)-.5)*.9;
        for(let i=-w;i<=w;i++){
          const u=(i+.5)/wide,h=round(tall*(1-u*u)**.8*(1+lean*u)+(dice(b.max,i+70)-.5)*.9);
          if(u*u<1)for(let j=0;j<max(u*u<left+.1?1:0,h);j++)own.set(i+','+(-j),0);
        }
      }else{
        const turn=round(b.a/(PI/6))*PI/6;
        for(let j=-w;j<=w;j++)for(let i=-w;i<=w;i++){
          const x=i+.5,y=j+.5,u=(x*cos(turn)+y*sin(turn))/(1.05+.35*dice(b.max,4)),v=(y*cos(turn)-x*sin(turn))/(.98-.25*dice(b.max,4)),q=((atan2(v,u)/(2*PI)*7)%7+7)%7,f=q-floor(q),n=floor(q),far=r*(.55+.8*(dice(b.max,n+80)*(1-f)+dice(b.max,(n+1)%7+80)*f));
          if(hypot(u,v)<=far)own.set(i+','+j,0);
        }
        if(!own.size)own.set('0,0',0);
      }
      const at=(i,j)=>own.has(i+','+j),low=max(...[...own.keys()].map(k=>+k.split(',')[1])),up=b.rest?0:max(0,Y+low),base=b.rest?0:Y-up;
      // A dark rim below and beside it keeps it apart from dust of the same colour.
      for(const k of own.keys()){
        const [i,j]=k.split(',').map(Number);
        for(const [a,d] of b.rest?[[i-1,j],[i+1,j]]:[[i,j+1],[i-1,j],[i+1,j]])if(!at(a,d))p.px(X+a+.5,base+d+.5,E[0]);
      }
      for(const k of own.keys()){
        const [i,j]=k.split(',').map(Number),top=!at(i,j-1),second=!at(i,j-2),under=!at(i,j+1),right=!at(i+1,j),left=!at(i-1,j),grain=dice(b.max+i*.37,j+90);
        // Lit on top and to the left, dark below and to the right, and rough in between.
        const step=top?right&&own.size>5?4:5:under||right?left&&own.size<6?3:2:left||second?4:grain<.3?2:3;
        p.px(X+i+.5,base+j+.5,E[step]);
      }
    }
    return true;
  };
}

// The slabs of a floor that breaks: long ones and short ones, thick and thin, each tilted in its own
// way, with the lit surface of the floor on top and the broken side below it. One end stays in the
// ground and the other stands up, and they sink back into it as the rift closes. `stones` draws the
// pieces that fly.
export function createHeavedSlabs(stones){
  const {abs,ceil,cos,floor,sin}=Math,part=x=>x-floor(x),dice=(x,y)=>part(sin(x*127.1+y*311.7)*43758.5453);
  return (p,slabs,sink,shake,S,pieces)=>{
    if(sink<.985)for(const b of slabs){
      if(b.rest&&b.a===0&&b.y===0)continue;
      const n=floor(b.x),long=b.s*(.55+dice(n,1)**1.2*1.05),thick=3.3+dice(n,2)*1.9+long*.12,tilt=b.a*(.35+1.35*dice(n,3)),c=cos(tilt),s=sin(tilt),joint=2.4+dice(n,4)*1.6,cut=dice(n,5)*.9;
      const X=floor(b.x+shake),deep=floor(dice(n,6)*2),w=ceil(long+thick)+1,Y=floor(b.y+.6-abs(s)*long*.8-dice(n,7)*1.2+sink*(thick+abs(s)*long*1.6)),cells=new Map();
      for(let j=-w;j<=w;j++)for(let i=-w;i<=w;i++){
        const x=i+.5,y=j+.5,u=x*c+y*s,v=-x*s+y*c;
        // The ends are broken off at a slant, and one corner is missing.
        if(v<-thick/2||v>thick/2+(u*b.side>long*.35?-1:0)||u<-long+cut*(v/thick+.5)*1.4||u>long-cut*(.5-v/thick)*1.4)continue;
        cells.set(i+','+j,[u,v+thick/2]);
      }
      const put=(i,j,color)=>{if(Y+j<=1+deep||!b.rest)p.px(X+i+.5,Y+j+.5,color);};
      for(const k of cells.keys()){const [i,j]=k.split(',').map(Number);if(!cells.has(i+','+(j+1)))put(i,j+1,S[0]);for(const [a,d] of [[i+1,j],[i-1,j],[i,j-1]])if(!cells.has(a+','+d))put(a,d,S[0]);}
      for(const [k,[u,v]] of cells){
        const [i,j]=k.split(',').map(Number),top=!cells.has(i+','+(j-1)),end=s*(u+long)<0&&!cells.has(i-1+','+j);
        // The surface in the light, then hard down to the side, which has joints across it and is dark at the foot.
        put(i,j,top||end?S[7]:v<1.8?S[6]:v>thick-1?S[3]:part((u+v*.4)/joint+dice(n,8))<1/joint?S[3]:S[5]);
      }
    }
    return stones(p,pieces,[S[0],S[3],S[4],S[6],S[7]]);
  };
}

// The cracks in the floor. Two of them, one to each side, start right where it was hit and are
// wide there, all run out to a single row, and the near edge of the floor is in the light, so they are still to be
// seen when they have cooled. In the end they close from their tips. The heat of each cell is the original's.
export function createOpenCracks(look){
  const {abs,ceil,floor,hypot,max,min}=Math,part=x=>x-floor(x);
  return (p,cracks,grown,heat,hot,dark,edge,left)=>{
    const deep=new Map(),near=new Map(),W=4096;
    if(left<.02)return true;
    cracks.forEach((c,own)=>{
      const [fx,fy]=c.pts[0],whole=c.len*(.25+.75*left),reach=min(grown(c),whole);
      if(reach<=0)return;
      // From the middle to where the original begins.
      const main=own<2,paths=[main?[[0,1,-hypot(fx,fy)],...c.pts]:c.pts,...c.kids];
      paths.forEach((path,branch)=>{
        for(let i=1;i<path.length;i++){
          const [x0,y0,d0]=path[i-1],[x1,y1,d1]=path[i],n=max(1,ceil(max(abs(x1-x0),abs(y1-y0))*2));
          for(let j=0;j<=n;j++){
            const d=d0+(d1-d0)*j/n;
            if(d>=reach)return;
            const along=max(0,d)/c.len,wide=main&&!branch?max(1,floor((1+look.wide*(1-along)**1.6)*(.3+.7*left))):1,X=floor(x0+(x1-x0)*j/n),Y=floor(y0+(y1-y0)*j/n),h=heat(max(0,d));
            for(let k=0;k<wide;k++){
              // Hot in the middle, cooler toward its edges.
              const warm=h*(wide>2&&(k===0||k===wide-1)?.72:1),key=(Y+k)*W+X+W/2,had=deep.get(key);
              if(had===undefined||warm>had)deep.set(key,warm);
            }
            // The far end of a crack is no more than a line, and its edge comes and goes.
            if(along<.6||part(along*7)<.6)near.set((Y+wide)*W+X+W/2,along<.55&&!branch?0:1);
          }
        }
      });
    });
    const at=key=>{const X=((key%W)+W)%W;return [X-W/2+.5,(key-X)/W+.5];};
    for(const [key,far] of near)if(!deep.has(key))p.px(...at(key),edge[far]);
    for(const [key,h] of deep)p.px(...at(key),h>.75?hot[0]:h>.5?hot[1]:h>.3?hot[2]:h>.12?hot[3]:dark);
    return true;
  };
}

// Where the five effects draw these things: the layer, the name under which it is offered and the
// lines, as in ice-chips.js. The cracks keep the light of the original, so only its lines are left out.
const before=(line,offer)=>[line,line.match(/^ */)[0]+offer+line.trimStart()];
const cracks='      drawCracks(p, cracks, (c) => c.len * ease.outCubic(clamp((t - c.t0) / 0.1)), (d) => H * clamp(1.2 - d / 40), HOT, SOOT, st.light, fade);';
const landed='      drawCracks(p, cracks, (c) => c.len * ease.outCubic(clamp((t - c.t0) / 0.08)), () => 0, [WHITE, WHITE, WHITE, WHITE], SOOT, st.light, fade);';
export const crackLooks={'impacts/ground-slam#line':{wide:1.9},'impacts/heavy-landing#line':{wide:1.3}};
export const earthCalls={
  'impacts/ground-slam#rock':['rock','stones',[before('      for (const b of bits.list) rock(p, b, st);','if (!OFFER(bits.list, [SOOT, st.shade, st.body, st.light, st.lip])) ')]],
  'impacts/ground-slam#line':['line','cracks',[[cracks,cracks.replace('drawCracks(p,','drawCracks(OFFER(cracks, (c) => c.len * ease.outCubic(clamp((t - c.t0) / 0.1)), (d) => H * clamp(1.2 - d / 40), HOT, SOOT, [st.lip, st.light], fade) ? Object.assign(Object.create(p), { line() {} }) : p,')]]],
  'impacts/heavy-landing#line':['line','cracks',[[landed,landed.replace('drawCracks(p,','drawCracks(OFFER(cracks, (c) => c.len * ease.outCubic(clamp((t - c.t0) / 0.08)), () => 0, [WHITE, WHITE, WHITE, WHITE], SOOT, [st.lip, st.light], fade) ? Object.assign(Object.create(p), { line() {} }) : p,')]]],
  'explosions/dirt-explosion#rock':['rock','clods',[before('      for (const b of clods.list) rock(p, b, clod, F);','if (!OFFER(clods.list, E)) ')]],
  'nature/earth-spike#draw-rock':['draw-rock','rubble',[before('      for (const b of bits.list) drawRock(p, b.x, b.y, b.s, b.a, b.pts, S, Math.min(1, b.life / 0.4));','if (!OFFER(bits.list, [S[0], S[3], S[4], S[6], S[7]])) ')]],
  'nature/quake#draw-rock':['draw-rock','slabs',[
    ['      const jx = shake(), sink = smooth(CLOSE, CLOSE + 0.6, t);','      const jx = shake(), sink = smooth(CLOSE, CLOSE + 0.6, t), heaved = OFFER(slabs, sink, jx, S, bits.list);'],
    before('      for (const s of slabs) if (!(s.rest && s.a === 0 && s.y === 0) && sink < 1) drawRock(p, s.x + jx, s.y - 1.5 + sink * 4, s.s, s.a, s.pts, S, 1 - sink);','if (!heaved) '),
    before('      for (const b of bits.list) drawRock(p, b.x, b.y, b.s, b.a, b.pts, S, Math.min(1, b.life / 0.4));','if (!heaved) ')
  ]]
};
