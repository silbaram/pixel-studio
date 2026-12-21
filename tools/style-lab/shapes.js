// Geometry only. The shared drawing vocabulary has no palette or style IDs.
// 'fine' controls secondary forms, never the clock, pivot or element.
export function flameBody(g,phase,fine,rand,{protrude=true,stretch,orbits=true}={}){
  const {edge,shade,base,mid,lit,hot,spark}=g.roles;
  const {cos,sin,hypot,atan2}=Math;
  const turn=phase*2+rand(0)*6.28;
  const radius=16+.7*sin(turn);
  g.fill(stretch?-48:-22,-21,20,21,(x,y)=>{
    if(stretch&&x<0)x=stretch(x,y,radius);
    const angle=atan2(y,x),r=hypot(x,y)/radius;
    const roll=sin(3*angle-2*phase+4*r);
    const tongue=fine ? .07*roll+.05*sin(6*angle-turn) : 0;
    const outer=r-(protrude?tongue*Math.max(0,-x/radius):0);
    if(outer>1.02)return 0;
    if(outer>.94)return y< -6?lit:edge;
    const heat=hypot(x-1.5,y+1.5)/radius;
    const curl=fine ? .08*sin(3*angle+5*heat-turn) : 0;
    if(heat<.29+curl*.44)return spark;
    if(heat<.46+curl)return hot;
    if(heat<.63+curl)return lit;
    if(!fine){
      if(x+y< -12&&r<.87)return hot;
      return outer<.79?mid:base;
    }
    if(roll>.61&&r<.89)return mid;
    if(x+y< -13&&r>.76)return hot;
    if(y>6&&r>.8&&roll<-.3)return mid;
    return heat<.83+curl?base:shade;
  });
  if(!fine)return;
  // Orbiting crescents move around a stable, pixel-sized reflection.
  for(let j=0;orbits&&j<3;j++){
    const t=turn+j*2.0944;
    const r=radius+2+j*.65;
    for(let k=0;k<=24;k++){
      const a=t+k*.046;
      g.dot(r*cos(a),r*sin(a),k<12?base:lit);
      if(k>13)g.dot((r+1)*cos(a),(r+1)*sin(a),mid);
    }
    g.dot(r*cos(t+1.1),r*sin(t+1.1),spark);
  }
  g.star(-7,-9,2);
  for(let i=0;i<6;i++){
    const u=(phase/Math.PI+rand(i+1))%1;
    g.dot(-10-16*u,(i%2?1:-1)*(11+rand(i+15)*8+3*u),lit,Math.sin(Math.PI*u));
  }
}

export function crystalBody(g,phase,fine,rand){
  const {edge,shade,base,mid,lit,hot,spark}=g.roles;
  const {sin,cos}=Math;
  const sway=sin(phase+rand(0)*6.28);
  const side=18+1.7*cos(phase*2);
  const top=[-3,-19],bottom=[-3,19],nose=[23,0],heel=[-side,0];
  const ridge=[1+5*sway,-2],low=[-5,9],left=[-11,-7],right=[11,7];
  // The facets turn under the light. The nose and upper light source stay put.
  g.poly([heel,top,nose,bottom],edge);
  g.poly([heel,top,ridge],mid);
  g.poly([top,ridge,nose],lit);
  g.poly([heel,ridge,bottom],fine?shade:base);
  g.poly([bottom,ridge,nose],base);
  if(fine){
    g.poly([heel,top,left],hot);
    g.poly([top,left,ridge],sway>.35?lit:base);
    g.poly([ridge,[7,-8],nose],sway<-.5?hot:mid);
    g.poly([heel,low,left],base);
    g.poly([low,ridge,right],mid);
    g.poly([low,right,bottom],base);
    g.poly([low,right,[-3,13]],shade);
    g.poly([[-3,13],right,[1,13]],mid);
    g.poly([left,[-6,-14],top],spark);
    g.poly([top,[-5,-9],ridge],lit);
    g.poly([[-6,-7],ridge,[-7,-2]],shade);
    g.poly([right,[6,11],bottom],edge);
    g.line(...left,...low,lit);
    g.line(...right,...bottom,mid);
    g.line(...low,...ridge,hot);
    g.line(...top,...left,spark);
    g.line(...right,...nose,lit);
    for(let i=0;i<3;i++){
      const t=phase+i*2.0944,x=26*cos(t),y=23*sin(t);
      g.poly([[x-3,y],[x,y-1],[x+2,y],[x,y+1]],base);
      g.dot(x,y,hot);
    }
    g.star(-11,-9,2+sin(phase*2));
  }else{
    g.poly([heel,low,ridge],lit);
    g.line(...ridge,...bottom,mid);
  }
  g.line(...top,...nose,hot);
  g.line(...heel,...top,lit);
  g.line(...top,...ridge,spark);
  g.line(...ridge,...nose,hot);
  g.poly([[-9,-2],[ridge[0],-5],[11,-1],[ridge[0],3]],hot);
  g.line(-4,-2,8,-2,spark);
}

export function flameTrail(g,phase,fine,rand,reverseFlow=false){
  const {edge,shade,base,mid,lit,hot,spark}=g.roles;
  const {sin,abs,PI,max,min}=Math;
  const seed=rand(0)*2*PI;
  // Anchor the hot centre. Move the ridges of the flame down its length
  // at four pixels per frame, with the same phase on either side of the loop.
  const span=84;
  function ink(x,y,time){
    const d=max(0,-x),u=d/span;
    const flow=time+seed-d*(2*PI/144);
    const side=y<0?-1:1;
    const h=abs(y);
    const cap=15*Math.sqrt(max(0,1-(max(0,12+x)/17)**2));
    if(h>=cap)return 0;
    const wave=sin(flow*3+side*.42)+.72*sin(flow*5+side*.68);
    const rim=sin(flow*2+side*.32);
    const core=9.9-11.6*u-h*1.13+(.78+1.1*u)*sin(4*flow+.1*y);
    const split=4.7-9.9*u-abs(h-7.1)*1.5+wave*1.5;
    const heat=max(core,split);
    const cut=fine?sin(h*1.08+side*.55+flow*2)*1.4+.88*sin(y*1.6+flow*6):0;
    const value=heat+cut+rim*.62;
    if(h<=1&&x<=2&&d<29)return fine&&d<16?spark:hot;
    if(value<=0)return 0;
    if(value<.9||cap-h<.85)return edge;
    if(value<1.9)return shade;
    if(value<3.1)return base;
    if(value<4.8)return mid;
    if(value<6.3)return lit;
    return value<8.1?hot:spark;
  }
  g.fill(-span,-19,4,19,(x,y)=>{
    const normal=ink(x,y,phase);
    if(!reverseFlow||!normal||normal===edge)return normal;
    // Keep the true silhouette (including gaps and one-pixel tips) at this time.
    if(!ink(x-1,y,phase)||!ink(x+1,y,phase)||!ink(x,y-1,phase)||!ink(x,y+1,phase))return normal;
    return Math.max(shade,ink(x,y,-phase));
  });
  // Embers stream away on individual, nearly straight trajectories.
  for(let i=0;i<(fine?16:4);i++){
    const age=(rand(i,1)+phase/PI)%1;
    const side=i%2?1:-1;
    const y=side*(4+rand(i,2)*8+age*1.5);
    const x=-8-75*age;
    const length=1.3+rand(i,3)*11*(1-age);
    const alpha=min(1,age*7,(1-age)*3);
    g.line(x,y,x+length,y,base,alpha);
    g.line(x+length*.62,y,x+length,y,age>.5?mid:lit,alpha);
    if(fine&&length>5)g.dot(x+length-1,y-side,hot,alpha);
  }
}

export function crystalTrail(g,phase,fine,rand){
  const {edge,shade,base,mid,lit,hot,spark}=g.roles;
  const {sin,min,max,round}=Math;
  const pulse=phase*2+rand(0)*Math.PI*2;
  const reach=round(78+5*sin(pulse));
  // The root stays at the attachment. A pulse of light travels down the
  // bevels of a single continuous wake, tapering towards the oldest pixels.
  for(let d=reach-1;d>=0;d--){
    const x=-d,age=d/reach;
    const fade=min(1,(1-age)*1.9);
    const flow=sin(pulse*2-d*.16);
    const cap=min(1,(d+2)/13);
    const taper=1-max(0,(d-11)/(reach-11));
    const width=cap*taper*taper*(10+flow);
    const above=round(width),below=round(width*.79);
    const core=round(width*.26);
    g.line(x,-above,x,below,base,fade);
    g.line(x,-above,x,0,mid,fade);
    g.line(x,-core,x,core,lit,fade);
    if(fine){
      if(below>=2)g.dot(x,below,edge,fade);
      if(below>=4)g.dot(x,below-1,shade,fade);
      if(above>=3)g.dot(x,-above,lit,fade);
      if(above>=5&&d>13)g.dot(x,-above+1,hot,fade);
      if(core>=1)g.dot(x,-core,hot,fade);
      if(flow>.32&&above>=3)g.dot(x,-core-1,hot,fade);
    }
    if(age>.63)g.dot(x,0,base,fade);
    else if(fine&&flow>.5)g.dot(x,0,hot,fade);
  }
  // The angular reflections are part of the root, not free flying shards.
  const ridge=[-12,-9+sin(pulse)],cut=[-18,0];
  g.poly([ridge,cut,[-1,0]],mid);
  g.poly([[-12,7],cut,[-1,0]],base);
  g.line(...ridge,...cut,hot);
  if(fine){
    g.poly([[-12,7],[-9,2],[-1,0]],mid);
    g.poly([[-29,2],[-13,3],[-12,6]],mid);
    g.line(...ridge,-1,0,hot);
    g.line(-18,0,-12,6,lit);
    g.poly([[-31,0],[-11,-2],[0,0],[-10,2]],lit);
    g.line(-17,-1,-7,-1,hot);
    // Fine horizontal streaks start inside the wake and dissolve in place.
    const streak=(y,start,end,tone)=>{
      for(let d=start;d<end;d++)g.dot(-d,y,tone,(end-d)/(end-start));
    };
    streak(-6,22,59+8*sin(pulse),mid);
    streak(4,26,54+8*sin(pulse+1),base);
    streak(-2,43,69+5*sin(pulse+3),lit);
    g.star(-15,-5,1.5+sin(pulse)*.7);
  }
  g.line(-30+5*sin(pulse),0,0,0,spark);
}
