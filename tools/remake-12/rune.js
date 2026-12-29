// A quarter-turn in four seconds. Three different seals repeat in each quadrant.
// Everything on the floor uses the same 3:10 projection. The letters stand upright.
import {dice,glow,keep,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=272,H=200,X=136,Y=160;
const {sin,cos,abs,hypot,floor,round,max,PI}=Math,TAU=PI*2;
const C=ramp('#140a26 #2b1252 #481c88 #6b2cc0 #9a48ec #c684ff #ecc8ff #ffffff');
const halo=[137,54,242], pearl=[218,165,255];
const motes=keep(seed=>{
  const rnd=dice(seed,317);
  return Array.from({length:84},(_,i)=>({
    a:rnd()*TAU,start:rnd(),span:rnd.in(.265,.48),lift:rnd.in(48,101),
    r:[89,77,47,89,78][i%5],curl:rnd.in(.55,1.65),star:i%7===0,large:i%4===0
  }));
});
// Distance and azimuth at every occupied cell of the projected annulus.
const ground=[];
for(let y=-32;y<=32;y++)for(let x=-106;x<=106;x++){
  const r=hypot(x,y/.3);
  if(r<=103)ground.push({i:(Y+y)*W+X+x,r,a:Math.atan2(y/.3,x)});
}
const glyphs=[
  [[-4,0,0,-6],[0,-6,4,0],[4,0,0,5],[0,5,-4,0],[0,-3,0,8]],
  [[-4,-6,-4,-1],[-4,-1,0,2],[0,2,4,-1],[4,-1,4,-6],[0,-7,0,7],[-2,5,2,5]],
  [[-4,-2,0,-7],[0,-7,4,-2],[0,-6,0,6],[-4,1,4,1],[-3,7,0,4],[0,4,3,7]]
];
function ray(f,x,y,u,v,col,p=1){
  const m=max(1,Math.ceil(max(abs(u-x),abs(v-y))));
  for(let i=0;i<=m;i++)dot(f,round(x+(u-x)*i/m),round(y+(v-y)*i/m),col,p);
}
function glint(f,x,y,w,k){
  x=round(x);y=round(y);
  glow(f,x,y,w*2.8,pearl,.55*k);
  for(let d=-w;d<=w;d++){
    const a=(1-abs(d)/(w+1))*k;
    dot(f,x,y+d,C[7],a);
    dot(f,x+round(d*.72),y,C[7],a);
    if(abs(d)<w*.35)dot(f,x+1,y+d,C[6],a*.65);
  }
}
function point(a,r){return [X+cos(a)*r,Y+sin(a)*r*.3];}
function floorSeal(f,t){
  const spin=t/4,chase=t*2;
  glow(f,X,Y,122,halo,.37+.055*sin(t*4),.306);
  // Paired lights skim the bevel. A broken inner edge reveals the moving square.
  for(const {i,r,a} of ground){
    const side=sin(a),hot=abs(cos(a-chase))**30;
    const cut=cos(16*(a-spin)),front=side>0?1:0;
    if(r>95){
      if(r<99&&cut<-.89)over(f.color,i,C[5+front],.85);
      continue;
    }
    if(r>89){
      const rim=abs(r-92)<1.45;
      over(f.color,i,rim?C[hot>.53?7:5+front]:C[2],rim?1:.72);
    }else if(r>83){
      if(cut<.82)over(f.color,i,C[r>86?4:2],r>88?.88:.54);
    }else if(r>59)over(f.color,i,C[hot>.32?3:1],.43);
    else if(abs(r-55)<1.3&&cos(12*(a-spin))<.72)over(f.color,i,C[4+front],.8);
    else if(abs(r-46)<1.59||abs(r-14)<1.54)over(f.color,i,C[4+front],.98);
    else if(r<46)over(f.color,i,C[2],.30);
  }
  for(let i=0;i<4;i++){
    const a=-spin+PI/4+i*PI/2;
    const [x,y]=point(a,46),[u,v]=point(a+PI/2,46);
    ray(f,x,y+1,u,v+1,C[1],.72);
    ray(f,x,y,u,v,C[5]);
    glint(f,x,y,2,.85);
  }
  for(let i=0;i<16;i++){
    const a=spin+(i+.5)*PI/8, [x,y]=point(a,99);
    const heat=abs(cos(a-chase))**34;
    const [u,v]=point(a,i%2?95:91),[m,n]=point(a,i%2?102:106);
    ray(f,u,v,m,n,C[heat>.33?7:5]);
    if(i%2===0){
      ray(f,x-2,y,x,y-2,C[6]);ray(f,x,y-2,x+2,y,C[6]);
      ray(f,x+2,y,x,y+2,C[4]);ray(f,x,y+2,x-2,y,C[4]);
    }
  }
  glint(f,X,Y,4,.92);
}

// Each seal hovers over its socket. An outline keeps the front strokes clear of the inlay.
function letter(f,q,t){
  const {a,id}=q,depth=sin(a),hot=abs(cos(a-2*t))**35;
  const [cx,cy]=point(a,77);
  const x=round(cx),y=round(cy-12+depth*3.5-1.25*sin(t*4+4*a)-hot*3);
  const face=depth>0,body=C[hot>.25?7:face?6:5];
  glow(f,cx,cy-3,13+8*hot,halo,.29+hot*.26);
  glow(f,x,y,11,pearl,.08+.24*hot);
  ray(f,cx-3,cy,cx+3,cy,C[hot>.35?7:4],.78);
  if(hot>.05){
    for(let h=1;h<41;h++)for(let dx=-3;dx<=3;dx++){
      const alpha=(1-h/41)**2*(1-abs(dx)/4)*.47*hot;
      dot(f,cx+dx,cy-h,C[6],alpha);
    }
  }
  const strokes=glyphs[id],k=1+depth*.09;
  for(const [dx,dy,c,o] of [[0,2,C[0],.94],[0,-1,C[1],.84],[-1,0,C[1],.98],[1,0,C[1],.97],[0,1,C[3],1],[0,0,body,1]]){
    for(const [x0,y0,x1,y1] of strokes)
      ray(f,x+dx+x0*k,y+dy+y0*k,x+dx+x1*k,y+dy+y1*k,c,o);
  }
  dot(f,x,y-7,C[7],face?.97:.69);
}
function sparks(f,p,seed,front){
  for(const m of motes(seed)){
    const u=((p-m.start+1)%1)/m.span;
    if(u>=1)continue;
    const a=m.a+m.curl*u;
    if((sin(a)>0)!==front)continue;
    const r=m.r*(1-.35*u);
    const x=X+cos(a)*r,y=Y+.3*sin(a)*r-2-m.lift*u*(2-u);
    const k=smooth(0,.15,u)*(1-smooth(.60,1,u));
    if(k<=.01)continue;
    if(m.star){glint(f,x,y,round(2+2*sin(u*PI)),k);continue;}
    const shade=front?6:5;
    glow(f,x,y,5,halo,.53*k);
    for(let j=1;j<=4;j++)dot(f,x+j*.24*sin(a),y+j,C[4],k*(5-j)*.12);
    dot(f,x,y,C[shade],k);
    if(m.large){dot(f,x,y-1,C[shade+1],k);dot(f,x+1,y,C[shade],k*.73);}
  }
}
export function render(n,seed=8){
  const p=((n%120)+120)%120/120,t=TAU*p;
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  // Tapering reflected shafts travel with the two points of light.
  for(let j=0;j<12;j++){
    const a=j*PI/6+t/4,x=X+cos(a)*72,y=Y+sin(a)*22;
    const k=.17+.145*cos(2*a-4*t);
    for(let h=6;h<110;h+=9)glow(f,x,y-h,14,halo,k*(1-h/110)**2,2);
  }
  floorSeal(f,t);
  sparks(f,p,seed,false);
  const runes=Array.from({length:12},(_,i)=>({a:t/4+(i+.5)*PI/6,id:i%3}));
  runes.sort((a,b)=>sin(a.a)-sin(b.a));
  for(const q of runes)letter(f,q,t);
  for(const a of [t*2,t*2+PI]){
    const [x,y]=point(a,92);
    glint(f,x,y,6+round(1.3*sin(t*12)),1);
    glow(f,x,y,22,halo,.78,.46);
    for(let i=1;i<=12;i++){
      const [u,v]=point(a-i*.027,92);
      dot(f,u,v,C[7],1-i/14);
    }
  }
  sparks(f,p,seed,true);
  // The floor lies near the foot of the frame. Feather the light spill beyond
  // the last inlay so a transparent export has no hard luminous bottom edge.
  for(let y=190;y<H;y++){
    const fade=1-smooth(190,198,y);
    for(let i=y*W;i<(y+1)*W;i++){
      const c=f.light[i];
      if(c)f.light[i]=round((c&255)*fade)|(round((c>>>8&255)*fade)<<8)|(round((c>>>16&255)*fade)<<16);
    }
  }
  return f;
}
