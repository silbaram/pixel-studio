// Embedded as one self-contained function in each exported smoke layer.
export function smoke(p,{o,q,v,rand,c:ink,accent:sun}){
  q=q*100/o.lifetime;
  if(q<=0||q>=1||!o.opacity)return;
  const ease=x=>x<0?0:x>1?1:x*x*(3-2*x);
  const birth=ease(q/.13),release=ease((q-.52)/.48);
  const palette=[
    fx.mix(fx.scale(ink,.23),fx.hex('#312c49'),.55),
    fx.mix(fx.scale(ink,.47),fx.hex('#514474'),.54),
    fx.mix(fx.scale(ink,.74),fx.hex('#765986'),.42),
    ink,
    fx.mix(ink,fx.mix(sun,fx.hex('#ffb685'),.44),.48),
    fx.mix(ink,fx.mix(sun,fx.hex('#ffd795'),.40),.92)
  ];

  const puffs=[];
  const opacity=o.opacity*ease(q/.07)*(1-.72*release)*(1-ease((q-.82)/.18));
  // Keep the local grid at its native size even on a larger stage.
  const W=128,H=96,width=W*2;
  const tones=v===0?new Uint8Array(width*H*2):null;
  let left=W,top=H,right=-W,bottom=-H;
  for(let i=0;i<o.count;i++){
    // Preserve the placement seed and motion of the three original styles.
    const angle=i*2.4+q*4;
    const spread=v===2?Math.cos(angle)*(8+q*26):(rand(i,1)-.5)*(v===1?105:60)*Math.sqrt(q);
    const gust=o.turbulence*Math.sin(q*Math.PI)*Math.sin(angle+q*6);
    const x=spread*(o.spread/100)+o.drift*q+gust;
    const y=-o.rise*q*(.5+rand(i,2)*.5)+(v===2?Math.sin(angle)*10:(rand(i,3)-.5)*24*q);
    const size=(o.startSize+(20-o.startSize)*q)*(.7+rand(i,4)*.55);

    if(o.glow)p.glow(x,y,size,palette[4],opacity*o.glow*.28);
    if(v===1){
      // Wind-swept banks with a broken frost line along the upper edge.
      const w=size*1.24,h=size*.48,alpha=opacity*(.28+.34*rand(i,5));
      p.each(x-w,y-h*1.45,x+w,y+h*1.45,(px,py,sx,sy)=>{
        const u=(px-x)/w;
        if(Math.abs(u)>=1)return;
        const roll=Math.sin(6*u-q*7+i);
        const d=(py-y)/h-.23*roll;
        const reach=(1-u*u)*(.8+.15*Math.cos(u*11+q*6+i));
        if(Math.abs(d)>reach)return;
        const tone=d<-.68*reach&&roll<.1?5:d<-.24*reach?4:d<.36*reach?3:1;
        p.blendPx(sx,sy,palette[tone],alpha);
      });
      continue;
    }
    if(v===2){
      // Two tapered curls follow each orbit and separate as it unwinds.
      const radius=size*(.65+.35*birth),sweep=2.6-1.6*release;
      p.arc(x,y,radius,u=>radius*(.08+.34*Math.sin(u*Math.PI)),angle,angle+sweep,
        (u,d)=>palette[d>.72?1:d<.26?4:3],opacity);
      p.arc(x,y,radius+1,1,angle+.12,angle+sweep*.68,palette[5],opacity);
      p.arc(x,y,radius*.69,1,angle+1.75,angle+3.4,palette[4],opacity*.85);
      continue;
    }
    const side=spread<0?-1:1;
    const age=ease((q-.39-.25*rand(i,5))/.36);
    const r=size*(.22+.78*birth)*(1-age*.52);
    const shape=rand(i,7);
    puffs.push({x,y,r,side,age,shape,depth:rand(i,6),i});
  }
  if(v!==0)return;

  // Each puff curls a cluster of lobes into a single silhouette.
  function puff({x,y,r,side,age,shape,depth,i}){
    const turn=3.1*q+shape*2*Math.PI;
    // Reserve the complete lobe envelope at high lift and wind settings.
    const span=r*1.5;
    const liftY=r*(.27+.41*Math.sin(turn)+.68*Math.exp(-35*(depth-.5)**2));
    const headY=Math.max(-H+span+2,y-liftY);
    x=Math.max(-W+span+2,Math.min(W-span-2,x));
    const lobes=[[0,0,.94],[-.63,.18,.5],[.57,.18,.59]];
    for(let j=0;j<4;j++){
      const a=-Math.PI*.98+j+.25*Math.sin(turn+j);
      const len=.73+.17*rand(i,j+20);
      lobes.push([Math.cos(a)*len,Math.sin(a)*len,.39+.20*rand(i,j+24)]);
    }
    const minX=Math.max(-W,Math.floor(x-span)),maxX=Math.min(W,Math.ceil(x+span));
    const minY=Math.max(-H,Math.floor(headY-span)),maxY=Math.min(H,Math.ceil(headY+span));
    left=Math.min(left,minX);top=Math.min(top,minY);
    right=Math.max(right,maxX);bottom=Math.max(bottom,maxY);
    for(let row=minY;row<maxY;row++){
      const v=(row+.5-headY)/r;
      for(let col=minX;col<maxX;col++){
        const u=(col+.5-x)/r+.09*side*v;
        const d=Math.sqrt(u*u+v*v);
        if(d>1.5)continue;
        const twist=side*Math.max(0,1-d)**1.72*(1.28+shape*4+q*(side<0?4.3:6.25));
        const a=Math.cos(twist),b=Math.sin(twist);
        const X=u*a-v*b,Y=u*b+v*a;
        // Use the front surface for lighting, the union for the rim.
        let edge=-5,rim=-5,frontZ=-5,shine=-1;
        for(const [xx,yy,s] of lobes){
          const dx=X-xx,dy=Y-yy;
          const inside=s-Math.sqrt(dx*dx+dy*dy);
          edge=Math.max(edge,inside);
          if(inside>=0){
            const z=Math.sqrt(Math.max(0,s*s-dx*dx-dy*dy));
            const front=z+s*.05;
            const light=(.2*z-.32*dx-.9*dy)/s;
            if(front>frontZ){shine=light;frontZ=front;}
          }
          rim=Math.max(rim,s-Math.sqrt((dx+.18)**2+(dy+.38)**2));
        }
        if(edge<0)continue;
        const angle=Math.atan2(u,-v);
        const billow=Math.sin(angle*3+turn+d*4);
        // Erode from both sides so the last wisps break into open curls.
        if(age>0&&edge<age*(.55+.25*Math.cos(2*angle+turn)+.2*billow))continue;
        if(age>0&&d<age*(.85+.22*Math.sin(2*angle+turn))-.055)continue;
        const value=.71*shine-.37*Y-.27*X+.055*billow-.14;
        let tone=value<-.55?1:value<-.18?2:value<.18?3:value<.7?4:5;
        if(rim<-.23)tone=Math.min(tone,1);
        if(edge<.11&&rim<.1)tone=0;
        if(edge<.09&&Y<-.4&&tone>3)tone=5;
        if(tone===4&&frontZ<.39&&shine>.5)tone=5;
        if(depth<.37)tone=Math.max(0,tone-1);
        if(age===0&&edge<.08&&rim>.09&&v<-.16&&depth>.56)tone=5;
        tones[(row+H)*width+col+W]=tone+1;
      }
    }
  }
  // Draw back to front and blend once so overlaps stay on the palette.
  puffs.sort((a,b)=>a.depth-b.depth);
  // Small eddies peeling off the upper and lateral edges
  const lift=ease((q-.06)/.54);
  for(const {x,y,r,side,shape,depth,i} of puffs){
    const distance=r*(1.19+lift*.84);
    const tx=x+distance*Math.cos(shape*5.6+.44*side*lift)*1.54;
    const ty=y-r*.76-distance*(.44+Math.sin(shape*5.6)*.54)-q*5;
    const radius=r*(.09+.155*depth)*(1-ease((q-.4-shape*.19)/.26));
    if(radius>.45)puff({x:tx,y:ty,r:radius,side,age:lift*.22,shape,depth:.43,i});
  }
  for(const item of puffs)puff(item);
  p.each(left,top,right,bottom,(x,y,sx,sy)=>{
    if(x<left||x>=right||y<top||y>=bottom)return;
    const tone=tones[(Math.floor(y)+H)*width+Math.floor(x)+W];
    if(tone)p.blendPx(sx,sy,palette[tone-1],opacity);
  });
}
