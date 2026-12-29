// Floating six-sided ice. All geometry is in the 2x frame, including the frost in the stone.
// The prism turns through 60 degrees per cycle. Its cuts and inclusions have the same symmetry.
import {clamp,dice,glow,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=192,H=200,X=96,Y=184,T=90,{PI,sin,cos,abs,min,max,floor,hypot,sqrt}=Math,TAU=2*PI;
const ice=ramp('#101b43 #132960 #1c4287 #2259ac #306ecb #328cde #4aadeb #62c8f4 #8bdfff #a6ecff #cbf7ff #dcfbff #ffffff');
const cold=[77,181,255],pale=[157,231,255];
const tone=k=>ice[clamp(Math.round(k),0,12)];
const ct=cos(.28),st=sin(.28);

// Each tier is cut with six planes. The narrower bevels are half a facet out of phase.
function cuts(angle){
  const faces=[];
  function tier(offset,slope,reach,polish){
    for(let k=0;k<6;k++){
      const a=angle+PI*(k+offset)/3,scale=1/hypot(1,slope);
      const nx=cos(a)*scale,ny=(slope*ct-sin(a)*st)*scale,nz=(slope*st+sin(a)*ct)*scale;
      const light=clamp(-.55*nx-.72*ny-.42*nz);
      const mirror=clamp(-.28*nx-.425*ny-.86*nz);
      faces.push({nx,ny,nz,d:reach*scale,light,polish,glint:mirror**52});
    }
  }
  tier(.5,0,14.65,.3);
  tier(0,0,16.05,.8);
  tier(.5,-.54,18.9,.3);
  tier(0,-.68,22.5,.95);
  tier(.5,.71,19.75,.6);
  tier(0,.92,24.5,.9);
  tier(0,-.32,17,.9);
  tier(.5,.32,17,.65);
  return faces;
}

// Front and rear intersections, followed by one refraction at the front surface.
// The ray's exit face supplies colour. Shallow internal reflections supply dark blue wedges.
function jewel(f,cy,theta,phase,seed){
  const faces=cuts(theta),start=Math.round(cy)-37,stop=start+69;
  const mask=new Uint8Array(W*H);
  for(let y=start;y<=stop;y++)for(let x=X-19;x<X+19;x++){
    const u=x+.5-X,v=y+.5-cy;
    let front=-100,back=100,face,other;
    for(const q of faces){
      const t=q.d-q.nx*u-q.ny*v;
      if(q.nz<0){const z=t/q.nz;if(z>front){front=z;face=q;}}
      else if(q.nz>0)back=min(back,t/q.nz);
      else if(t<0){front=101;break;}
    }
    if(back<=front)continue;
    const i=x+W*y;
    mask[i]=1;
    const {nx,ny,nz,light,polish,glint}=face;
    const eta=1/1.31,k=-eta*nz-sqrt(1-eta*eta*(1-nz*nz));
    const dx=k*nx,dy=k*ny,dz=eta+k*nz;
    let dist=100,edge=99,cosine=0;
    for(const q of faces){
      if(q===face)continue;
      const gap=q.d-q.nx*u-q.ny*v-q.nz*front;
      if(q.nz<0)edge=min(edge,gap/(.25+abs(nx-q.nx)+abs(ny-q.ny)));
      const a=q.nx*dx+q.ny*dy+q.nz*dz;
      if(a>0&&gap<dist*a){dist=gap/a;other=q;cosine=a;}
    }
    const bx=u+dist*dx,by=v+dist*dy,bz=front+dist*dz;
    const axis=by*ct+bz*st,across=bx*other.nz-bz*other.nx;
    const split=axis+.72*across+1.6*sin(across*.49+seed);
    const path=clamp(dist/33),transmission=smooth(.59,.76,cosine);
    let c=.2+light*5.1+polish+transmission*(1.1+other.light*2.65)
      +1.65*(1-path)+abs(nz)*.45+glint*4;
    // Fractures and a few pockets of air belong to the interior, not the screen.
    const vein=abs(split-6),fissure=abs(axis-.58*across+10);
    c+=split>6?.88:-.5;
    if(vein<.46)c+=1.8;
    if(fissure<.45&&across<2)c+=1.7;
    const bands=cos((axis+.72*across)*.48+phase*2);
    if(bands>.8)c+=1.1;
    const flash=clamp(1-abs(v-13*sin(phase*2)-nx*14-u*.56)/4);
    c+=flash*(1+3*light);
    if(edge<.46)c+=light>.24?2.1:.85;
    const alpha=.88+.11*(1-path);
    over(f.color,i,tone(c),alpha);
    if(edge<.24&&light>.65)f.color[i]=ice[11];
  }
  for(let y=start-1;y<=stop+1;y++)for(let x=X-20;x<X+20;x++){
    const i=y*W+x;
    if(!mask[i]){
      if(mask[i-1]||mask[i+1]||mask[i+W]||mask[i-W])f.color[i]=ice[1];
    }else if(!mask[i-1]||!mask[i-W])f.color[i]=ice[10];
    else if(!mask[i+1]||!mask[i+W])f.color[i]=ice[5];
  }
  // Track the projecting ridge, so the glint does not jump between unrelated facets.
  const tip=cy-34.9*ct;
  const pulse=(phase/PI)%1;
  if(pulse<.16)star(f,X,tip,sin(PI*pulse/.16)**2,9);
  for(let j=0;j<2;j++){
    const t=(phase/TAU+j*.49)%1;
    if(t>=.34)continue;
    const u=t/.34,a=theta+(j?5:4)*PI/3;
    const r=16*min(1,u*1.55);
    star(f,X+cos(a)*r,tip+ct*u*39-st*sin(a)*r,sin(PI*u)**2,6);
  }
}

function star(f,x,y,a,size){
  const d=size*a;
  for(let j=1;j<d;j++){
    const k=1-j/d;
    for(const side of [-1,1]){
      dot(f,x,y+side*j,ice[11],k);
      if(j<d*.74)dot(f,x+side*j,y,ice[10],k);
    }
  }
  dot(f,x,y,ice[12],min(1,a*2));
  glow(f,x,y,size*2.4,pale,.48*a);
}

export function render(n,seed=21){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  const t=((n%T)+T)%T/T,phase=t*TAU,theta=phase/6,bob=5*sin(phase),cy=Y-68+bob;
  const roll=dice(seed,820);
  const radius=25-bob*.75;
  // The light pool contracts as the lower point approaches it. Strands of focused light
  // travel across the ground at a different rate from the rising frost.
  for(let y=-8;y<=8;y++)for(let x=-39;x<=39;x++){
    const u=x/radius,v=y/5,r=hypot(u,v);
    if(r<1)dot(f,X+x,Y+y,ice[0],(.46+.06*bob)*(1-r*r));
    if(r>1.48)continue;
    const s=sin(u*5+phase*2+v*.6)+cos(7*v-phase+u*2)+.52*sin(u*9-v*5+phase);
    const a=max(0,1-r/1.48)*(.2+.8*clamp(1-abs(s)*2.5));
    if(a>.12)dot(f,X+x,Y+y,tone(4+4*a),a*.47);
  }
  glow(f,X,Y-1,47,cold,.32+.06*sin(phase*2),.21);
  glow(f,X,cy,65,[51,131,251],.21);
  glow(f,X,cy+16,37,cold,.26+.07*sin(phase*3));
  const front=[];
  // Motes rise and dwindle once per lifetime. Far-side flecks disappear behind the prism.
  for(let j=0;j<24;j++){
    const age=(roll()+t*(j%5===0?2:1))%1,angle=roll()*TAU+age*roll.in(2.9,5.8);
    const radius=roll.in(21,45)*(1-.12*sin(PI*age));
    const x=X+radius*cos(angle),y=cy+roll.in(-9,32)-age*roll.in(30,48)+sin(angle)*radius*.29;
    const a=smooth(0,.18,age)*(1-smooth(.63,1,age));
    const paint=()=>{
      if(a<=.005)return;
      const c=Math.round(8+2*sin(angle));
      if(j%5===0)star(f,x,y,a,3.5);
      else{
        dot(f,x,y,ice[c],a);dot(f,x+.4,y+1,ice[c-2],.65*a);
        if(j%3===0)dot(f,x+1,y,ice[c-1],a*.83);
        glow(f,x,y,6,cold,.23*a);
      }
    };
    if(sin(angle)>0)front.push(paint);else paint();
  }
  jewel(f,cy,theta,phase,seed);
  for(const paint of front)paint();
  return f;
}
