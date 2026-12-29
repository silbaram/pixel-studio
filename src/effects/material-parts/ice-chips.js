// The small things of five effects of ice: the splinters of ice spikes, of a shattered block and
// of a fallen icicle, the pieces a frozen body bursts into, and the snow a blizzard whirls up.
// Most of them are white and pale in the original and lie there as noise, on a bright background
// next to nothing. Here each has a lit side and one in the shade. When they come off, how many
// there are, where they fly and how long they live is the original's, and so is all light.
//
// Exported with the complete effect as text, so the drawings only use their arguments.

// A splinter is a few cells: a row the light falls on, ending in a white tip, and one or two
// below or to the right of it in the shade. `look` says how long one of size 1 is (`long`, `more`),
// whether it shows its edge on the way as it rolls (`thin`), from which size on it has a side
// between the two (`big`), and whether it gets thinner to the tip (`taper`).
export function createIceChips(shard,look){
  const {abs,ceil,cos,floor,max,min,round,sin,PI}=Math;
  // The steps of tip, lit side, middle and shade: over a full roll, and for one that lies still
  // and does not flash any more.
  const rolling=[[7,6,4,2],[7,6,5,3],[5,4,3,1],[6,5,4,2]],lying=[[6,5,4,2],[5,4,3,2]];
  return (p,bits,C)=>{
    for(const b of bits.list){
      // The larger chunks have their sides already, and a drop is a drop.
      if(b.kind!==shard){
        bits.draw.call({list:[b]},p);
        continue;
      }
      // Over its last .4 s it gets shorter, where the original drops cells at random.
      const left=min(1,b.life/.4);
      if(left<.08)continue;
      const n=max(1,ceil(max(2,round(b.s*look.long+look.more))*left)),{rest}=b;
      const roll=((floor((b.a*.45+b.s*7)/(PI/2))%4)+4)%4,lean=rest&&n<4&&abs(sin(b.a))>.7;
      const turn=round(b.a/(PI/8))*PI/8,dx=rest?(cos(b.a)<0?-1:1):cos(turn),dy=lean?-1:rest?0:sin(turn);
      // In its first two frames it is only light, like the flash it comes from.
      const fresh=b.max-b.life<.06,thin=!rest&&(fresh||roll%2&&look.thin);
      // Half of those that lie are flat: one row, dark at the end that is turned away.
      const low=rest&&cos(b.a*3)<0,rows=left<.45||n<2||thin||low&&!lean?1:b.s>=look.big?3:2,flat=abs(dx)>=abs(dy);
      const [tip,lit,middle,shade]=(rest?lying[low?1:0]:rolling[roll]).map(i=>C[i]);
      const cells=[],slope=flat?dy/abs(dx):dx/abs(dy),way=(flat?dx:dy)<0?-1:1;
      for(let j=rows-1;j>=0;j--)for(let i=0;i<n;i++){
        // What lies beside others leaves a gap and is dark at one end only, or the floor would be one long line.
        if(j&&((look.taper||rest)&&i>=n-j||lean&&i))continue;
        const along=ceil((i-(n-1)/2)*way-.5),across=ceil((i-(n-1)/2)*slope-.5)+j;
        const c=j?rest&&!lean&&i>=(n-1)/2?lit:j===rows-1?shade:middle:i===n-1?tip:(thin&&!fresh||low&&!lean)&&!i?shade:lit;
        cells.push(flat?[along,across,c]:[across,along,c]);
      }
      // Nothing of it reaches into the floor.
      const X=floor(b.x),Y=floor(b.y),up=max(0,Y+max(...cells.map(q=>q[1]))+1);
      for(const [u,v,c] of cells)p.px(X+u+.5,Y+v-up+.5,left<.25?C[5]:c);
    }
    return true;
  };
}
// A blade breaks into thin wedges, a block into chips with corners, an icicle into short stubs.
export const iceLooks={
  'ice/ice-spikes':{long:1.25,more:.6,thin:true,big:9,taper:true},
  'ice/ice-shatter':{long:.8,more:.6,thin:false,big:2.3,taper:false},
  'ice/icicle-fall':{long:1,more:.5,thin:false,big:9,taper:false}
};

// The pieces of a frozen body. All of them come off at once, and the original draws every edge of
// every one white or pale, so for some frames it is a white net over what lies behind it. Here the
// edges in the shade are dark and most of those between light and shade are left out. The faces,
// the light and the flash before it bursts are drawn by the original. `whole` is its painter.
export function createIcePieces(draw){
  const silent=()=>{},{abs,cos,hypot,min}=Math;
  return (p,panes,C,whole)=>{
    for(const q of panes.list){
      // Its faces first, as the original does it, one piece after the other.
      p.line=silent;
      draw.call(Object.assign(Object.create(panes),{list:[q]}),whole,C);
      delete p.line;
      const pts=panes.corners(q),n=pts.length,a=min(1,q.life/.35),thin=abs(cos(q.f))<.25,joined=q.max-q.life<.04;
      let cx=0,cy=0;
      for(const [x,y] of pts){cx+=x/n;cy+=y/n;}
      const edges=pts.map(([x0,y0],i)=>{
        const [x1,y1]=pts[(i+1)%n];
        let nx=y1-y0,ny=x0-x1;
        if(nx*((x0+x1)/2-cx)+ny*((y0+y1)/2-cy)<0){nx=-nx;ny=-ny;}
        const l=hypot(nx,ny)||1;
        return {at:[x0,y0,x1,y1],l,lit:(-nx*.55-ny*.84)/l};
      });
      // The dark ones first, so a corner is light. On the first frame there is nothing but the cuts.
      for(const {at,l,lit} of edges.sort((a,b)=>a.lit-b.lit)){
        const dark=lit<=-.2;
        if(!dark&&(joined||lit<=.35&&l<4))continue;
        p.line(...at,dark?C[lit>-.75?2:1]:lit>.35||thin?C[7]:C[5],a);
      }
    }
    return true;
  };
}

// The snow at the foot of the blizzard and over its mouth. In the original it is pale discs that
// fade. Here a clump is white above and blue below, turns with the wind and sheds four grains
// before it is gone. `k` is how much of its life is over, `turn` where it is on its way round,
// and `own` a number of its own that stays.
export function createSnowClumps(){
  const {atan2,cos,floor,hypot,max,min,sin}=Math;
  return (p,C,what,x,y,k,turn,front,own)=>{
    const foot=what==='foot',at=c=>C[front?c:max(2,c-1)],share=n=>{const v=own*(n+1)*61.803;return v-floor(v);};
    const grown=min(1,.45+k*2.6)*min(1,max(0,(.92-k)/.45)),size=(foot?3.1:2.5)*(.85+.3*share(0))*grown,wide=foot?1.15:1.5;
    // Grains come off behind it, each at its own time: up from the floor, down from the mouth.
    for(let i=0;i<4;i++){
      const from=.18+.13*i+.08*share(i+1),age=k-from;
      if(age<0||age>.42)continue;
      const lag=turn-age*(foot?2.6:1.6),far=(foot?5:7)*age*(1+share(i+5));
      const u=x-(cos(turn)-cos(lag))*(foot?12:16)+cos(turn)*far,v=y+(foot?-1:1)*age*5*(share(i+9)-.2)+(i%2?1.2:-1);
      p.px(u,v,at(age>.3?5:7));
      if(i%2&&age<.26)p.px(u,v+1,at(foot?3:4));
    }
    if(size<.8){
      if(grown>.1)p.px(x,y,at(6));
      return true;
    }
    const X=floor(x),Y=floor(y),reach=floor(size*wide*1.2)+1,tall=floor(size*1.2)+1;
    for(let j=-tall;j<=tall;j++)for(let i=-reach;i<=reach;i++){
      const u=i/(size*wide),v=j/size,a=atan2(v,u);
      if(hypot(u,v)>.94+.14*sin(3*a+own*40+turn*.5)+.08*sin(5*a-own*90))continue;
      const s=v*.84+u*.42;
      p.px(X+i+.5,Y+j+.5,at(s<-.35?7:s<.1?6:s<.45?5:s<.72?(foot?3:4):foot?2:3));
    }
    return true;
  };
}

// The splinters of the spikes a second time. In the air they are what they were above. On the floor
// the dark cells of many lay side by side in one row and looked like a dotted blue line, and at
// the end of the line some stuck out of the picture. Here they lie as teeth, wedges and slivers of
// different height, pale where they touch the frost, with the shade standing up in them. `edge`
// is the left, the top and the right end of the picture of the effect: a splinter of which the
// original still shows some lies inside, and one that has left it is not drawn.
export function createHeapedChips(shard,{long,more,edge:[left,top,right]}){
  const {abs,ceil,cos,floor,max,min,round,sin,PI}=Math;
  // Tip, lit side and shade over a full roll, as above.
  const rolling=[[7,6,2],[7,6,3],[5,4,1],[6,5,2]];
  // From the smallest on: cells to the right, down and their step.
  const lying=[
    [[[0,-1,7],[0,0,5]],[[0,-1,7],[1,-1,3],[0,0,5],[1,0,2]],[[0,0,5],[1,0,7]],[[1,-2,7],[0,-1,6],[1,-1,3],[1,0,2]]],
    [[[1,-2,7],[2,-2,3],[0,-1,6],[1,-1,5],[2,-1,2],[0,0,5],[1,0,5],[2,0,2]],[[0,-1,6],[1,-1,7],[0,0,5],[1,0,5],[2,0,6]],[[2,-2,7],[3,-2,3],[1,-1,5],[2,-1,3],[0,0,5],[1,0,2]]],
    [[[3,-3,7],[2,-2,6],[3,-2,3],[1,-1,6],[2,-1,3],[3,-1,2],[0,0,5],[1,0,3],[2,0,2]],[[0,-2,7],[1,-2,6],[2,-2,3],[0,-1,6],[1,-1,4],[2,-1,2],[0,0,5],[1,0,5],[2,0,2]],
      [[1,-1,6],[2,-1,7],[3,-1,3],[0,0,6],[1,0,5],[2,0,5],[3,0,2]]]
  ];
  return (p,bits,C)=>{
    for(const b of bits.list){
      if(b.kind!==shard){
        bits.draw.call({list:[b]},p);
        continue;
      }
      const life=min(1,b.life/.4),X=floor(b.x),Y=floor(b.y),ax=abs(cos(b.a))*b.s/2,ay=abs(sin(b.a))*b.s/2;
      if(life<.08||floor(b.x-ax)>right||floor(b.x+ax)<left||floor(b.y+ay)<top)continue;
      let cells;
      if(b.rest){
        // It gets smaller step by step, down to a single cell.
        const size=(b.s<1.7?0:b.s<2.5?1:2)-(life<.65?1:0),shapes=lying[max(0,size)],way=cos(b.a)<0?-1:1;
        cells=life<.3?[[0,0,5]]:shapes[floor(abs(b.a*7.3+b.s*11))%shapes.length].map(([u,v,c])=>[u*way,v,life<.65&&c<4?4:c]);
      }else{
        const n=max(1,ceil(max(2,round(b.s*long+more))*life)),roll=((floor((b.a*.45+b.s*7)/(PI/2))%4)+4)%4;
        const turn=round(b.a/(PI/8))*PI/8,dx=cos(turn),dy=sin(turn),flat=abs(dx)>=abs(dy),fresh=b.max-b.life<.06;
        const [tip,lit,shade]=rolling[roll],rows=life<.45||n<2||fresh||roll%2?1:2,slope=flat?dy/abs(dx):dx/abs(dy),way=(flat?dx:dy)<0?-1:1;
        cells=[];
        for(let j=rows-1;j>=0;j--)for(let i=0;i<n-j;i++){
          const along=ceil((i-(n-1)/2)*way-.5),across=ceil((i-(n-1)/2)*slope-.5)+j;
          const c=life<.25?5:j?shade:i===n-1?tip:roll%2&&!fresh&&!i?shade:lit;
          cells.push(flat?[along,across,c]:[across,along,c]);
        }
      }
      const us=cells.map(q=>q[0]),vs=cells.map(q=>q[1]),y=Y-max(0,Y+max(...vs)+1);
      const x=X+min(0,right-X-max(...us))+max(0,left-X-min(...us)),down=max(0,top-y-min(...vs));
      for(const [u,v,c] of cells)p.px(x+u+.5,y+v+down+.5,C[c]);
    }
    return true;
  };
}
export const heapLook={long:1.25,more:.6,edge:[-24,-96,239]};

// The snow of the blizzard a second time. The clumps above were as hard and bright as a stone at
// the foot of the wind and over its mouth. Here each is a thin band of blown snow that follows
// the way round, pale above and blue below, with grains that come off its end and a small clump
// in front of some. It takes the same numbers and asks for none.
export function createSnowMist(){
  const {ceil,cos,floor,max,min,sin}=Math;
  // The shades of a band from its upper edge down: how far each reaches, its step and how thick it is.
  const shades=[[-.4,6,.52],[.05,5,.56],[.72,4,.7],[9,3,.7]];
  return (p,C,what,x,y,k,turn,front,own)=>{
    const foot=what==='foot',low=foot?-1:1/0,share=n=>{const v=own*(n+1)*61.803;return v-floor(v);},step=(c,near)=>C[near?c:max(2,c-1)];
    // How far out it goes round. The foot turns about the middle, so its x says so.
    const far=foot?max(9,min(29,x/(cos(turn)||1))):19+17*min(1,k*1.6),flat=foot?.2:.24,seen=min(1,.4+k*5)*min(1,(1-k)*2.2);
    if(seen<.1)return true;
    // A place on the way round, seen from where it is now, and whether it is on the near side.
    const round=(at,out=1)=>[x+(cos(at)*out-cos(turn))*far,y+(sin(at)*out-sin(turn))*far*flat,!foot||sin(at)>=0];
    const long=(foot?10+13*k:8+10*k)*(.8+.4*share(0)),wide=(foot?1.25+1.7*k:1.15+1.4*k)*(.85+.3*share(1)),cells=new Map(),n=ceil(long*1.4);
    for(let i=0;i<=n;i++){
      const u=i/n,[bx,by,near]=round(turn-u*long/far),thick=max(.3,wide*min(1,.45+u*3)*(1-u)**.55),wave=sin(u*7+own*40+turn)*.5+u*1.5;
      for(let v=-thick;v<=thick*.8+.01;v+=.5){
        const X=floor(bx),Y=min(floor(by+v+wave),low),[,c,a]=shades.find(([to])=>v/thick<to),key=X+','+Y,old=cells.get(key);
        // Where a band turns away it lies over itself, which makes it no thicker.
        if(!old||c<old[2])cells.set(key,[X,Y,c,max(a*(1-u*.4),old?old[3]:0),near]);
      }
    }
    for(const [X,Y,c,a,near] of cells.values())p.blend(X+.5,Y+.5,step(c,near),a*seen*(near?1:.85));
    if(share(2)<.6&&k<.8)for(const [i,j,c] of [[0,-1,7],[1,-1,6],[0,0,4],[1,0,3],[-1,0,3]])if(i>=0||k<.55)p.px(floor(x)+i+.5,min(floor(y)+j,low)+.5,step(c,front));
    for(let i=0;i<4;i++){
      const age=k-.08-.17*i-.1*share(i+3);
      if(age<0||age>.4)continue;
      const [u,v,near]=round(turn-long/far*(.6+age*1.4)-.2*i,1+age*.5);
      p.px(u,v-(foot?1:-1)*age*8*(share(i+6)-.3),step(age>.25||i%2?4:6,near));
    }
    return true;
  };
}

// Where the five draw these things: the layer, the name under which it is offered, and the lines,
// as in short-arcs.js. The last number for a clump is taken from its own dice after all others. A
// second drawing of one of them takes its place on the same lines.
const before=(line,offer)=>[line,line.match(/^ */)[0]+offer+line.trimStart()];
export const iceCalls={
  'ice/ice-spikes':['bits-draw','chips',[before('      bits.draw(p);','if (!OFFER(bits, C)) ')]],
  'ice/ice-shatter':['bits-draw','chips',[before('      bits.draw(p);','if (!OFFER(bits, C)) ')]],
  'ice/icicle-fall':['bits-draw','chips',[before('      bits.draw(p);','if (!OFFER(bits, C)) ')]],
  'ice/freeze':['line','panes',[before('      panes.draw(p, C);','if (!OFFER(panes, C, p)) ')]],
  'ice/blizzard-vortex':['solid','clumps',[
    before('    p.disc(x, y, rad, front ? C[6] : C[5], (d) => a * (1 - d * d));','if (!OFFER(C, "foot", x, y, k, th, front, r.next())) { '),
    ['    p.disc(x - rad * 0.25, y - rad * 0.3, rad * 0.5, WHITE, (d) => a * 0.5 * (1 - d * d) * (1 - k));','    p.disc(x - rad * 0.25, y - rad * 0.3, rad * 0.5, WHITE, (d) => a * 0.5 * (1 - d * d) * (1 - k)); }'],
    before('    p.disc(x, y, rad * 0.8, C[6], (d) => a * (1 - d * d));','if (!OFFER(C, "mouth", x, y, k, th, true, r.next())) ')
  ]]
};
