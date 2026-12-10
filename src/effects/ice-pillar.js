export const icePillarControls = [
  {key:'pillarHeight',label:'기둥 높이',unit:'px',min:54,max:94,step:1,default:82},
  {key:'burstTime',label:'폭발 시점',unit:'초',min:.90,max:1.5,step:.01,default:.94},
  {key:'shardSpread',label:'파편 확산',unit:'×',min:.5,max:1.25,step:.05,default:1}
];

export const icePillarSource = `// Coordinates are pixels from the ground contact. Timing values are seconds.
const {hex, rand, clamp, TAU} = fx;
const ice = ['#183357','#235682','#387ea9','#439ebf','#68c6d8',
             '#98e4ee','#cdf7f8','#f3fffc','#96aeef'].map(hex);
const burst = .94;
// Preserve the rise and warning, then fit the debris tail into the two-second clip.
function effectTime(t, trigger) {
  if (trigger === burst || t <= .65) return t;
  const warning = trigger - .23;
  if (t < warning) return .65 + (t - .65) * (.71 - .65) / (warning - .65);
  if (t < trigger) return burst - (trigger - t);
  return burst + (t - trigger) * (2 - burst) / (2 - trigger);
}
const ramp = (t,a,b) => clamp((t-a)/(b-a));
const out = x => 1-(1-x)**3;

function aboveFloor(points, floor) {
  const cut=[];
  for(let i=0;i<points.length;i++){
    const a=points[(i+points.length-1)%points.length], b=points[i];
    if((a[1]<=floor)!==(b[1]<=floor)){
      const k=(floor-a[1])/(b[1]-a[1]);
      cut.push([a[0]+(b[0]-a[0])*k,floor]);
    }
    if(b[1]<=floor)cut.push(b);
  }
  return cut;
}

// The intact crystal and the flying pieces share the same mesh.
const facets=[];
function spire(baseX,baseY,height,width,lean,delay,shade){
  const rows=[
    [[-1,-.74],[-.38,-.64],[.43,-.68],[1,-.77]],
    [[-.98,-.43],[-.34,-.5],[.38,-.38],[.97,-.49]],
    [[-.93,-.22],[-.32,-.16],[.42,-.26],[.9,-.18]],
    [[-.78,-.02],[-.26,.018],[.34,.014],[.76,-.04]]
  ];
  const point=([x,y])=>[baseX+x*width-lean*y,baseY+y*height];
  const apex=point([.09,-1]);
  const tones=[5,4,2],caps=[7,5,3];
  function face(points,tone){
    const cx=points.reduce((n,a)=>n+a[0],0)/points.length;
    const cy=points.reduce((n,a)=>n+a[1],0)/points.length;
    facets.push({points,cx,cy,delay,height,baseY,tone:Math.max(1,tone-shade)});
  }
  for(let col=0;col<3;col++){
    face([apex,point(rows[0][col]),point(rows[0][col+1])],caps[col]);
    for(let row=0;row<3;row++){
      const a=point(rows[row][col]),b=point(rows[row][col+1]);
      const c=point(rows[row+1][col+1]),d=point(rows[row+1][col]);
      if(row===1 && col!==2){
        face([a,b,d],tones[col]);face([b,c,d],tones[col]-1);
      }else face([a,b,c,d],tones[col]-(row===2?1:0));
    }
  }
}
spire(-11,-1,38,6,-15,.245,1);
spire(11,-1,49,8,17,.285,1);
spire(0,0,82,16,1,.155,0);
spire(-12,2,22,4,-11,.35,0);

function star(p,x,y,size,alpha){
  if(size<.7||alpha<=0)return;
  p.line(x-size,y,x+size,y,ice[5],alpha);
  p.line(x,y-size*1.5,x,y+size*1.5,ice[6],alpha);
  p.dot(x,y,ice[7],alpha);
}
function ellipseLine(p,r,flat,y,col,alpha){
  const points=[];
  for(let i=0;i<=44;i++){
    const a=TAU*i/44;
    points.push([Math.cos(a)*r,y+Math.sin(a)*r*flat]);
  }
  p.polyline(points,col,alpha);
}

const layers=[
  {id:'frozen-ground',name:'갈라지는 지면',draw(p,t,{seed}){
    const a=ramp(t,0,.16)*(1-ramp(t,1.35,1.89));
    if(!a)return;
    p.ellipse(0,2,31,6,ice[1],.47*a);
    p.glow(0,0,30,ice[3],.2*a);
    const advance=out(ramp(t,.02,.32));
    for(let i=0;i<9;i++){
      const angle=(i+rand(seed,i,1)*.5)*TAU/9,s=23+rand(seed,i,2)*18;
      let prev=[0,1];
      for(let j=1;j<=4;j++){
        const r=s*advance*j/4,turn=angle+(rand(seed,i,j,31)-.5)*.45;
        const q=[Math.cos(turn)*r,1+Math.sin(turn)*r*.27];
        p.line(...prev,...q,ice[j<3?5:3],a*(1-j*.12));
        if(j===3)p.line(...q,q[0]+Math.cos(turn+.6)*5,q[1]+Math.sin(turn+.6)*2,ice[4],.6*a);
        prev=q;
      }
    }
    for(const start of [.17,burst]){
      const u=ramp(t,start,start+.48);
      if(u>0&&u<1)ellipseLine(p,8+out(u)*(start===burst?52:31),.23,2,ice[5],(1-u)*.84);
    }
  }},
  {id:'cold-aura',name:'빙결광과 충격광',draw(p,t,{params}){
    const k=ramp(t,.2,.48)*(1-ramp(t,.91,1.18));
    p.glow(0,-34*params.pillarHeight/82,43,ice[3],.18*k);
    const flash=1-ramp(t,burst,burst+.17);
    if(t>=burst)p.glow(0,-36*params.pillarHeight/82,46,ice[5],flash*.62);
  }},
  {id:'prism-fragments',name:'솟아나는 수정과 파편',draw(p,t,{seed,params}){
    const heightScale=params.pillarHeight/82;
    for(let i=0;i<facets.length;i++){
      const f=facets[i];
      if(t<f.delay)continue;
      const u=ramp(t,f.delay,f.delay+.34),age=Math.max(0,t-burst);
      const remaining=(1-out(u))*(f.height*heightScale+3);
      const shake=t>.82&&t<burst?Math.sin(t*145)*ramp(t,.82,burst)*1.6:0;
      const side=f.cx+(rand(seed,i,15)-.5)*17<0?-1:1;
      const vx=params.shardSpread*side*(26+rand(seed,i,12)*75),vy=-17-rand(seed,i,13)*38;
      const flight=(1-Math.exp(-1.15*age))/1.15;
      const x=f.cx+vx*flight+shake;
      const y=Math.min(f.baseY+1+rand(seed,i,17)*6,f.baseY+(f.cy-f.baseY)*heightScale+vy*age+104*age*age);
      const spin=age*(rand(seed,i,14)-.5)*8;
      const ca=Math.cos(spin),sa=Math.sin(spin);
      const fade=1-ramp(age,.43+rand(seed,i,16)*.18,.87+rand(seed,i,18)*.15);
      if(!fade)continue;
      const scale=age>0?.56+.44*fade:1;
      const pts=f.points.map(([px,py])=>{
        const dx=(px-f.cx)*scale,dy=(py-f.cy)*heightScale*scale;
        return [x+dx*ca-dy*sa,y+dy*ca+dx*sa+remaining];
      });
      const poly=age?pts:aboveFloor(pts,f.baseY+2);
      if(poly.length<3)continue;
      const flare=t>.88&&t<burst || (age>0&&age<.055&&i%4===0);
      const col=ice[flare?Math.min(7,f.tone+2):f.tone];
      p.poly(poly,col,fade);
      if(poly.length===4 && i%3!==1){
        const [a,b,c,d]=poly;
        const mix=(v,w,k)=>[v[0]+(w[0]-v[0])*k,v[1]+(w[1]-v[1])*k];
        const lo=.22+rand(seed,i,53)*.34;
        p.poly([mix(a,d,lo),mix(b,c,lo*.4),mix(a,d,lo+.23)],
          ice[Math.min(7,f.tone+1)],fade*.89);
      }
      // Thin bevels keep the shadow face distinct and catch light as each plate turns.
      const bevel=ice[Math.min(7,f.tone+(i%3?1:2))];
      p.line(...poly[0],...poly[1],bevel,fade*(i%3?.65:.95));
      if(age>0 && i%4===1)p.dot(poly[0][0],poly[0][1],ice[7],fade);
    }
    if(t>=.71&&t<burst){
      const k=ramp(t,.71,.90);
      const crack=[[1,-64],[-5,-51],[2,-45],[-3,-33],[5,-25],[2,-14]];
      const atHeight=points=>points.map(([x,y])=>[x,y*heightScale]);
      const n=Math.min(crack.length,1+Math.floor(k*crack.length));
      if(n>=2)p.polyline(atHeight(crack.slice(0,n)),ice[7],k);
      if(k>.7)p.polyline(atHeight([[2,-45],[8,-48],[12,-45]]),ice[6],k);
    }
  }},
  {id:'frost-spray',name:'서리 가루와 섬광',draw(p,t,{seed,params}){
    for(const [start,count] of [[.18,30],[burst,63]]){
      const age=t-start;
      if(age<0||age>1)continue;
      for(let i=0;i<count;i++){
        const life=.28+rand(seed,i,42)*.63, q=age/life;
        if(q>=1)continue;
        const side=i%2?1:-1, speed=18+rand(seed,i,44)*(start===burst?110:57);
        const y0=start===burst?-rand(seed,i,45)*63*params.pillarHeight/82:0;
        const vy=-(13+rand(seed,i,46)*(start===burst?62:34));
        const x=(rand(seed,i,47)-.5)*13+side*speed*(start===burst?params.shardSpread:1)*age/(1+.65*age);
        const y=Math.min(5+rand(seed,i,48)*4,y0+vy*age+72*age*age);
        if(i%5===0 && q<.65)p.line(x,y,x-side*(1-q)*3,y-vy*.019,ice[5],1-q);
        p.dot(x,y,ice[i%3+4],1-q);
        if(i%13===0)star(p,x,y,2.3*Math.sin(Math.PI*q),1-q);
      }
    }
    star(p,2,-78*params.pillarHeight/82,5*Math.sin(Math.PI*ramp(t,.43,.66)),1);
    star(p,-9,-46*params.pillarHeight/82,3*Math.sin(Math.PI*ramp(t,.53,.79)),1);
    const f=1-ramp(t,burst,burst+.12);
    if(t>=burst && f>0){
      p.glow(0,-36*params.pillarHeight/82,21,ice[5],f*.7);
      star(p,0,-36*params.pillarHeight/82,14*f,.9*f);
    }
    const wave=ramp(t,burst,burst+.35);
    if(wave>0 && wave<1){
      for(let i=0;i<14;i++){
        const a=(i+.25*rand(seed,i,61))*TAU/14;
        const dx=Math.cos(a),dy=Math.sin(a)*.81;
        const reach=16+out(wave)*(22+24*rand(seed,i,62));
        const tail=reach-(4+rand(seed,i,63)*15)*(1-wave);
        p.line(dx*tail,-34*params.pillarHeight/82+dy*tail,dx*reach,-34*params.pillarHeight/82+dy*reach,ice[i%3?5:7],1-wave);
        if(i%4===0)p.glow(dx*reach,-34*params.pillarHeight/82+dy*reach,4,ice[4],.25*(1-wave));
      }
    }
  }}
];
return {layers:layers.map(layer=>({
  ...layer,
  draw(p,t,ctx){layer.draw(p,effectTime(t,ctx.params.burstTime),ctx);}
}))};`;
