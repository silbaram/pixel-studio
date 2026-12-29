// The billow in pixel-smoke.js with its masses told apart by size. Colours,
// controls, paths, clock and dissolve are the ones in that function, which
// saved work embeds as text and therefore has to stay as it is.
// Embedded as one self-contained function in each exported smoke layer.
export function mixedSmoke(p,{o,q,rand,c:ink,accent:sun}){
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
  const opacity=o.opacity*ease(q/.07)*(1-.72*release)*(1-ease((q-.82)/.18));

  // The original sizes run from .7 to 1.25 with no gap between them. Keep who
  // is larger than whom, so a seed keeps its layout, and spread the sizes:
  // about 1.6 and 1.25 for the first two of ten, below .55 for the last five.
  // Places are taken among each ten, whatever the count, so the eleventh puff
  // does not resize the first ten. Fewer than ten stay closer to the original,
  // because two or three of them have no large and small to tell apart.
  function sizeOf(i){
    const own=rand(i,4),start=i-i%10;
    let larger=0;
    for(let j=start;j<start+10;j++)larger+=rand(j,4)>own;
    const plain=.7+own*.55,apart=.42+1.35*(1-(larger+.5)/10)**3;
    return plain+(apart-plain)*Math.min(1,o.count/10);
  }
  const lift=ease((q-.06)/.54),puffs=[];
  for(let i=0;i<o.count;i++){
    const scale=sizeOf(i);
    const angle=i*2.4+q*4,spread=(rand(i,1)-.5)*60*Math.sqrt(q);
    const gust=o.turbulence*Math.sin(q*Math.PI)*Math.sin(angle+q*6);
    const x=spread*(o.spread/100)+o.drift*q+gust;
    const base=-o.rise*q*(.5+rand(i,2)*.5)+(rand(i,3)-.5)*24*q;
    const size=(o.startSize+(20-o.startSize)*q)*scale;
    if(o.glow)p.glow(x,base,size,palette[4],opacity*o.glow*.28);

    const side=spread<0?-1:1,shape=rand(i,7);
    const age=ease((q-.39-.25*rand(i,5))/.36);
    const r=size*(.22+.78*birth)*(1-age*.52);
    // At the very back a mass this large turns into one flat dark area.
    const depth=scale>1.3?Math.max(.37,rand(i,6)):rand(i,6);
    const y=base-r*(.27+.41*Math.sin(3.1*q+shape*2*Math.PI)+.68*Math.exp(-35*(depth-.5)**2));
    // The curl weakens with the size, so the same spiral does not repeat.
    puffs.push({x,y,r,side,age,shape,depth,i,curl:.6*scale});

    // Small rolls sit on the upper outline where the original lets specks go.
    // They stay on their mass and are gone before it breaks up.
    const rolls=scale>1?5:scale>.7?2:1;
    for(let k=0;k<rolls;k++){
      const at=-Math.PI*(.04+.92*((shape+(k+.5*rand(i,k+30))/rolls)%1))+.25*side*lift;
      const reach=r*(.88+.16*lift),radius=r*(.2+.2*rand(i,k+33))*(1-ease(age*1.6));
      if(radius>.45)puffs.push({x:x+Math.cos(at)*reach,y:y+Math.sin(at)*reach,r:radius,
        side:k%2?side:-side,age,shape:rand(i,k+36),depth:.4,i:i+24*(k+1),curl:.55});
    }
  }

  // Keep the local grid at its native size even on a larger stage.
  const W=128,H=96,width=W*2,tones=new Uint8Array(width*H*2);
  let left=W,top=H,right=-W,bottom=-H;
  // Each puff curls a cluster of lobes into a single silhouette.
  function puff({x,y,r,side,age,shape,depth,i,curl}){
    const turn=3.1*q+shape*2*Math.PI;
    // Reserve the complete lobe envelope at high lift and wind settings.
    const span=r*1.5;
    y=Math.max(-H+span+2,y);
    x=Math.max(-W+span+2,Math.min(W-span-2,x));
    const lobes=[[0,0,.94],[-.63,.18,.5],[.57,.18,.59]];
    for(let j=0;j<4;j++){
      const a=-Math.PI*.98+j+.25*Math.sin(turn+j);
      const len=.73+.17*rand(i,j+20);
      lobes.push([Math.cos(a)*len,Math.sin(a)*len,.39+.20*rand(i,j+24)]);
    }
    const minX=Math.max(-W,Math.floor(x-span)),maxX=Math.min(W,Math.ceil(x+span));
    const minY=Math.max(-H,Math.floor(y-span)),maxY=Math.min(H,Math.ceil(y+span));
    left=Math.min(left,minX);top=Math.min(top,minY);
    right=Math.max(right,maxX);bottom=Math.max(bottom,maxY);
    for(let row=minY;row<maxY;row++){
      const v=(row+.5-y)/r;
      for(let col=minX;col<maxX;col++){
        const u=(col+.5-x)/r+.09*side*v;
        const d=Math.sqrt(u*u+v*v);
        if(d>1.5)continue;
        const twist=curl*side*Math.max(0,1-d)**1.72*(1.28+shape*4+q*(side<0?4.3:6.25));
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
  for(const item of puffs)puff(item);
  p.each(left,top,right,bottom,(x,y,sx,sy)=>{
    if(x<left||x>=right||y<top||y>=bottom)return;
    const tone=tones[(Math.floor(y)+H)*width+Math.floor(x)+W];
    if(tone)p.blendPx(sx,sy,palette[tone-1],opacity);
  });
}
