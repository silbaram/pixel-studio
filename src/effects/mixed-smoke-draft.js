// The second drawing of `mixed-sizes`, confirmed as `mixed-sizes-2`. Saved work
// embeds it as text too, so it keeps its name. It starts from
// mixed-smoke.js, which saved work embeds as text and therefore stays as it is.
// Colours, controls, paths and clock are the same. Three things differ: which
// puffs are large, how long those hold together, and how they come apart.
// Embedded as one self-contained function in each exported smoke layer.
export function mixedSmokeDraft(p,{o,q,rand,c:ink,accent:sun}){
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

  // One puff of every ten leads. The two that sit furthest out beside it, or
  // furthest above or below it if it is the outermost itself, support it at
  // about three quarters of its size. The others keep who is larger than whom.
  // Places are taken among each ten, whatever the count, so the eleventh puff
  // does not resize the first ten. Fewer than ten stay closer to the original,
  // because two or three of them have no large and small to tell apart.
  const sizes=[1.4,1.18,1.04,.92,.78,.66,.57,.5,.46,.44];
  // The first four hold together longer, each for a time of its own.
  const stays=[.13,.21,.17,.1],tens=[];
  function sizeOf(i){
    const start=i-i%10,ten=tens[start]??=(()=>{
      const by=f=>Array.from({length:10},(_,n)=>start+n).sort((a,b)=>f(b)-f(a));
      const order=by(j=>rand(j,4)),lead=order[0],height=j=>o.rise*rand(j,2)*.5-rand(j,3)*24;
      const beside=by(j=>rand(j,1)),away=by(j=>Math.abs(height(j)-height(lead)));
      const help=[beside[0],beside[9]].map((j,n,ends)=>j===lead?away.find(k=>k!==lead&&!ends.includes(k)):j);
      help.sort((a,b)=>rand(b,4)-rand(a,4));
      return [lead,...help,...order.filter(j=>j!==lead&&!help.includes(j))];
    })();
    const place=ten.indexOf(i),plain=.7+rand(i,4)*.55,share=Math.min(1,o.count/10);
    // The lead is drawn further back, so its helpers show in front of it.
    return {scale:plain+(sizes[place]-plain)*share,stay:share*(stays[place]??0),back:place?0:share*.3};
  }
  const lift=ease((q-.06)/.54),puffs=[];
  for(let i=0;i<o.count;i++){
    const {scale,stay,back}=sizeOf(i);
    const angle=i*2.4+q*4,spread=(rand(i,1)-.5)*60*Math.sqrt(q);
    const gust=o.turbulence*Math.sin(q*Math.PI)*Math.sin(angle+q*6);
    const x=spread*(o.spread/100)+o.drift*q+gust;
    const base=-o.rise*q*(.5+rand(i,2)*.5)+(rand(i,3)-.5)*24*q;
    const size=(o.startSize+(20-o.startSize)*q)*scale;
    if(o.glow)p.glow(x,base,size,palette[4],opacity*o.glow*.28);

    const side=spread<0?-1:1,shape=rand(i,7);
    const age=ease((q-.39-Math.max(stay,.25*rand(i,5)))/.36);
    const r=size*(.22+.78*birth)*(1-age*.52);
    // At the very back a mass this large turns into one flat dark area.
    const depth=scale>1.3?Math.max(.37,rand(i,6)):rand(i,6);
    const y=base-r*(.27+.41*Math.sin(3.1*q+shape*2*Math.PI)+.68*Math.exp(-35*(depth-.5)**2));
    // The curl weakens with the size, so the same spiral does not repeat.
    puffs.push({x,y,r,side,age,shape,depth,order:depth-back,i,curl:.6*scale});

    // Small rolls sit on the upper outline where the original lets specks go.
    // They stay on their mass and are gone before it breaks up.
    const rolls=scale>1?5:scale>.7?2:1;
    for(let k=0;k<rolls;k++){
      const at=-Math.PI*(.04+.92*((shape+(k+.5*rand(i,k+30))/rolls)%1))+.25*side*lift;
      const reach=r*(.88+.16*lift),radius=r*(.2+.2*rand(i,k+33))*(1-ease(age*1.6));
      if(radius>.45)puffs.push({x:x+Math.cos(at)*reach,y:y+Math.sin(at)*reach,r:radius,
        side:k%2?side:-side,age,shape:rand(i,k+36),depth:.4,order:.4-back,i:i+24*(k+1),curl:.55});
    }
  }

  // Keep the local grid at its native size even on a larger stage.
  const W=128,H=96,width=W*2,tones=new Uint8Array(width*H*2);
  let left=W,top=H,right=-W,bottom=-H;
  // Each puff curls a cluster of lobes into a single silhouette.
  function puff({x,y,r,side,age,shape,depth,i,curl}){
    const turn=3.1*q+shape*2*Math.PI;
    // The middle opens towards one side along the curl, which leaves a hook
    // and not a ring.
    const cx=Math.cos(shape*2*Math.PI),cy=Math.sin(shape*2*Math.PI);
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
        const along=X*cx+Y*cy-.5*age,across=Y*cx-X*cy;
        if(age>0&&Math.hypot(along>0?along*.4:along,across)<age*(.8+.22*Math.sin(2*angle+turn))-.055)continue;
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
  puffs.sort((a,b)=>a.order-b.order);
  for(const item of puffs)puff(item);
  // Specks that came off are left out, so none of them floats on its own.
  for(let row=top;row<bottom;row++)for(let col=left;col<right;col++){
    const from=(row+H)*width+col+W;
    if(!tones[from]||tones[from]>8)continue;
    const cells=[from];
    tones[from]|=16;
    for(const at of cells)for(const step of [1,-1,width,-width,width+1,width-1,1-width,-1-width]){
      const next=at+step;
      if(tones[next]&&tones[next]<8){tones[next]|=16;cells.push(next);}
    }
    if(cells.length<=6)for(const at of cells)tones[at]=0;
  }
  p.each(left,top,right,bottom,(x,y,sx,sy)=>{
    if(x<left||x>=right||y<top||y>=bottom)return;
    const tone=tones[(Math.floor(y)+H)*width+Math.floor(x)+W]&15;
    if(tone)p.blendPx(sx,sy,palette[tone-1],opacity);
  });
}
