// The bench of the kit: the two planes a picture is made of (behind and before the figures), the light, and every brush that the three
// confirmed drawings use. A module gets the bench and draws; it does not know what else lies on it. For one picture all modules that
// are on draw on one bench, one after the other, so that nothing is drawn twice and nothing is cut out of a finished picture. A single
// module or a single material gets a bench of its own.
// The brushes of style A are taken as they are from ../../remake-64/style-a.js, ../../remake-65/strike.js and ../../remake-67/edge.js.
// Those that only the fireball had inside its drawing (grain fire, grain smoke, tongue, ball, rock) are written out here once.
import {clamp,grain,mix,smooth} from '../../remake-1/relief-forge.js';
import {over,ramp} from '../../remake-2/quiet-ink.js';
import {FIRE,easel} from '../../remake-64/style-a.js';
import {strokes} from '../../remake-65/strike.js';
import {edges} from '../../remake-67/edge.js';

const {sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,asin,PI}=Math,TAU=PI*2;
export {FIRE,over,ramp};

// How light falls off. `soft` is that of the fireball, `rings` the plain steps of style A.
const FALL={soft:{power:1.7,steps:0},rings:{power:1.35,steps:40}};

// The light is gathered on large planes that nobody sees. They go from picture to picture: what is put back is clean, eight of one size
// are kept at most, and those of another size are let go.
let size=0,shelf=[];
const take=n=>{if(n!==size){size=n;shelf=[];}return shelf.pop()??new Float32Array(n);};
const putBack=a=>{if(a.length===size&&shelf.length<8)shelf.push(a);};

export function bench(W,H){
  const E=easel(W,H),S=strokes(E,W,H),G=edges(E,W,H),{back,front,put}=E;

  // ---- light. The strongest lamp counts at a cell; lamps never add up, also not those of two kinds.
  const lamps=new Map();
  const shine=(kind,ink,x,y,r,power,wide=1)=>{
    if(power<=0||r<=1)return;
    const name=kind+ink;let m=lamps.get(name);if(!m)lamps.set(name,m={ink,kind,cells:take(W*H),a:W,b:-1,c:H,d:-1});
    const {cells}=m,fall=FALL[kind].power,a=max(1,floor(x-r*wide)),b=min(W-2,ceil(x+r*wide)),c=max(1,floor(y-r)),d=min(H-2,ceil(y+r));
    if(!(a<=b&&c<=d))return;m.a=min(m.a,a);m.b=max(m.b,b);m.c=min(m.c,c);m.d=max(m.d,d);
    for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**fall,o=j*W+i;if(v>cells[o])cells[o]=v;}}
  };
  const develop=()=>{
    const {light}=front;
    // only where one of them shone; what was read is wiped at once
    for(const {ink:[r,g,b],kind,cells,a,b:right,c,d} of lamps.values()){
      const {steps}=FALL[kind];
      for(let y=c;y<=d;y++)for(let x=a,o=y*W+a;x<=right;x++,o++){
        let v=cells[o];if(!v)continue;cells[o]=0;if(!steps&&v<=.01)continue;
        v=(steps?ceil(min(1,v)*steps-.35)/steps:min(1,v))*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v<=.01)continue;
        const w=light[o],R=round(r*v),K=round(g*v),B=round(b*v);
        light[o]=w?max(w&255,R)|max(w>>>8&255,K)<<8|max(w>>>16&255,B)<<16:R|K<<8|B<<16;
      }
      putBack(cells);
    }
    lamps.clear();
  };

  // ---- colour of the fireball's fire. `lamp` is the light that will be added at a cell: a yellow under a strong light is taken one step
  // deeper, and the light brings it back. `heat` remembers how hot a cell is, so that the cool tail of a spark does not scratch the fire
  // it crosses. That is the one thing a module learns from the others: without fire under it a spark keeps its own colours.
  let lamp=()=>0,heat=null;
  const at=(x,y)=>x>=0&&x<W&&y>=0&&y<H?floor(y)*W+floor(x):0;
  const lit=(x,y,r,power,wide=1)=>{lamp=(i,j)=>{const q=hypot((i-x)/wide,j-y)/r;return q<1?power*(1-q)**1.7:0;};};
  const tone=(x,y,e,lo=0)=>{heat??=new Float32Array(W*H);heat[at(x,y)]=e;return FIRE[clamp(round(e>7.45?e:e-1.7*lamp(x,y)),lo,8)];};
  const chase=(x,y,e,lo=0)=>tone(x,y,max(e,(heat?heat[at(x,y)]:0)-1.1),lo);

  // ---- a line that thins out towards its end. `ink` gives its heat; with `follow` it is never much cooler than the fire under it
  const streak=(f,x,y,X,Y,ink,fat=1,{k=1,thin=.8,fade=0,follow=false,top=8}={})=>{
    const L=max(1,ceil(max(abs(X-x),abs(Y-y)))),up=abs(X-x)>abs(Y-y);
    for(let i=0;i<=L;i++){
      const u=i/L,e=ink(u),q=k*(1-u*fade),w=max(1,round(fat*(1-u*thin))),c=follow?0:FIRE[clamp(round(e),1,top)];
      for(let d=0;d<w;d++){const px=mix(x,X,u)+(up?0:d),py=mix(y,Y,u)+(up?d:0);put(f,px,py,follow?chase(px,py,e,1):c,q);}
    }
  };

  // ---- a box blur of a relief that stays inside the mass: `r` cells to each side
  const calm=(Z,w,r)=>{const h=Z.length/w,A=new Float32Array(Z.length),N=new Float32Array(Z.length),B=new Float32Array(Z.length);
    for(let j=0;j<h;j++){let s=0,n=0;for(let i=-r;i<w;i++){const a=i+r,b=i-r-1;if(a<w&&Z[j*w+a]){s+=Z[j*w+a];n++;}if(b>=0&&Z[j*w+b]){s-=Z[j*w+b];n--;}if(i>=0){A[j*w+i]=s;N[j*w+i]=n;}}}
    for(let i=0;i<w;i++){let s=0,n=0;for(let j=-r;j<h;j++){const a=j+r,b=j-r-1;if(a<h){s+=A[a*w+i];n+=N[a*w+i];}if(b>=0){s-=A[b*w+i];n-=N[b*w+i];}if(j>=0&&Z[j*w+i])B[j*w+i]=s/n;}}
    return B;};
  const frame=L=>{
    let a=W,b=0,c=H,d=0;for(const p of L)if(p[2]>=.8&&p[3]<1){a=min(a,p[0]-p[2]);b=max(b,p[0]+p[2]);c=min(c,p[1]-p[2]);d=max(d,p[1]+p[2]);}
    a=max(1,floor(a)-2);b=min(W-2,ceil(b)+2);c=max(1,floor(c)-2);d=min(H-2,ceil(d)+2);return b<=a||d<=c?null:[a,b,c,d];
  };
  // Grain fire: many lumps [x,y,radius,how far it is eaten away,two numbers for its grain,tag] laid into one relief and lit as one mass.
  // `ink(x,y,light,tag,slope,slope,fold)` puts the colour.
  const grainFire=(L,ink,rough=.5,flat=2,bump=.4)=>{
    const box=frame(L);if(!box)return;
    const [a,b,c,d]=box,w=b-a+1,Z=new Float32Array(w*(d-c+1)),Q=new Uint8Array(Z.length);
    for(const [x,y,r,thin,u,v,tag] of L){
      if(r<.8||thin>=1)continue;
      const s=max(1.1,26/r);
      for(let j=max(c+1,floor(y-r));j<=min(d-1,y+r);j++)for(let i=max(a+1,floor(x-r));i<=min(b-1,x+r);i++){
        const X=i+.5-x,Y=j+.5-y,q=X*X+Y*Y;if(q>r*r)continue;
        const g=grain(X*s+u,Y*s+v),e=q/(r*(1-rough+rough*g))**2;if(e>=1||thin>0&&grain(X*s*.7+v,Y*s*.7+u)+(1-e)*.25<thin*1.25)continue;
        const z=sqrt(1-e)*r+r*bump*g,o=(j-c)*w+i-a;if(z>Z[o]){Z[o]=z;Q[o]=tag;}
      }
    }
    // the planes: the same relief without its finest grain, and where it lies lower than what is round it, in the folds
    const M=calm(Z,w,2),D=calm(Z,w,8);
    for(let j=c+1;j<d;j++)for(let i=a+1;i<b;i++){
      const o=(j-c)*w+i-a;if(!Z[o])continue;
      const p=clamp(Z[o+1]-Z[o-1],-5,5),q=clamp(Z[o+w]-Z[o-w],-5,5),m=v=>v||M[o],P=clamp(m(M[o+1])-m(M[o-1]),-5,5)*1.5,R=clamp(m(M[o+w])-m(M[o-w]),-5,5)*1.5;
      ink(i,j,(.45*p+.72*q+.55*flat)/sqrt(p*p+q*q+flat*flat),Q[o],P,R,clamp((D[o]-M[o])/7,-1,1));
    }
  };
  // Grain smoke: puffs of the same form add up, so that the cloud is thick where many meet and thins at the rim. The puff that lies on
  // top at a cell says with its tag which of the `inks` colours it: `ink(x,y,light,how thick)`.
  const grainSmoke=(L,inks)=>{
    const box=frame(L);if(!box)return;
    const [a,b,c,d]=box,w=b-a+1,Z=new Float32Array(w*(d-c+1)),D=new Float32Array(Z.length),Q=new Uint8Array(Z.length);
    for(const [x,y,r,thin,u,v,tag] of L){
      if(r<.8||thin>=1)continue;
      const s=max(.9,20/r);
      for(let j=max(c+1,floor(y-r));j<=min(d-1,y+r);j++)for(let i=max(a+1,floor(x-r));i<=min(b-1,x+r);i++){
        const X=i+.5-x,Y=j+.5-y,q=(X*X+Y*Y)/r/r;if(q>=1)continue;
        const g=grain(X*s+u,Y*s+v),m=(1-q)*(.35+1.2*g)-thin*1.05;if(m<=0)continue;
        const o=(j-c)*w+i-a,z=(1-q)*r*(.55+.7*g);D[o]+=m;if(z>Z[o]){Z[o]=z;Q[o]=tag;}
      }
    }
    for(let j=c+1;j<d;j++)for(let i=a+1;i<b;i++){
      const o=(j-c)*w+i-a,m=D[o];if(m<.09)continue;
      const p=Z[o+1]-Z[o-1],q=Z[o+w]-Z[o-w];inks[Q[o]](i,j,(.45*p+.72*q+1.9)/sqrt(p*p+q*q+12),m<.2?.2:m<.36?.4:m<.6?.62:.82);
    }
  };
  // A tongue of flame: it stands on a narrow foot, swells, and its tip is torn; the rim is the coolest.
  const tongue=(f,t,x,y,h,w,ph,k=1)=>{for(let j=0;j<h;j++){const v=j/h,e=w*(v<.22?.45+.55*sqrt(v/.22):((1-v)/.78)**.85),c=x+sin(v*3.6-ph)*w*.75*v;for(let d=-e-.5;d<=e+.5;d+=.8){const m=grain((c+d)*2.6+90,(y-j)*1.7+t*7),o=7.1-(d/max(1,e))**2*2.9-v*3.7+(m-.5)*1.5;if(v>.4&&m<(v-.4)*.7)continue;put(f,c+d,y-j,tone(c+d,y-j,o,1),k);}}};
  // The ball: heat that boils under a rolling skin, with flames behind it for as far as `L`; (ux,uy) is the way they lie.
  const ball=(f,t,x,y,r,L,ux,uy,lift,flow)=>{
    const R=ceil(L+r)+4;for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
      const s=i*ux+j*uy,e0=j*ux-i*uy,z=s/L;if(s<-r-2||z>1)continue;
      const e=e0+(s>0?lift*z**1.5*L*ux*-1:0),q=abs(e);let c=-1,k=-1;
      const d=hypot(s,e)/r;
      if(d<1){const D=sqrt(1-d*d),m=grain(asin(clamp(s/r,-1,1))*15-flow*.42+80,asin(clamp(e/r,-1,1))*15+t*2.3),v=grain(asin(clamp(s/r,-1,1))*26-flow*.8,asin(clamp(e/r,-1,1))*26-t*3);c=2.5+D*4.4+(m-.5)*7.4+(v-.5)*3;if(s<-r*.45)c+=.8;if(d>.93)c=min(c,5);
        k=2.3+D*5.1+(m-.5)*7+(v-.5)*2.4-(s>0?s/r*.9:0);if(d>.93)k=min(k,5);}
      if(s>-r*.55){const u=max(0,z),n1=grain(s*1.15-flow+(e>0?70:0),e*.5+t*1.1),w=r*(1.12-u*.62)*(s<0?sqrt(max(0,1-(s/r)**2))*1.16:1)*(.5+.78*n1)*(u<.7?1:(1-u)/.3);
        if(q<w){const n2=grain(s*1.7-flow*1.1+30,e*2.6),g=7.4-q/w*3.6-u*4.6+(n2-.5)*3.6;if(g>.5&&(u<.35||n2>u*.62-.12)){c=max(c,min(g,7));k=max(k,min(7,7.2-(q/w)**1.3*3.6-u**.9*5+(n2-.5)*3.4));}}}
      if(c>=0)put(f,x+i,y+j,tone(x+i,y+j,k,1));
    }
  };
  // A broken lump of stone turned by `a`: every side of it takes the light its own way.
  const rock=(f,x,y,r,a,s,T,k=1)=>{
    if(r<1.7){put(f,x,y,T[2],k);put(f,x+1,y,T[1],k);if(r>1.1)put(f,x,y-1,T[3],k);return;}
    const n=5+s%3,C=[],R=ceil(r);for(let i=0;i<n;i++){const b=a+(i+.3*sin(s*7.3+i*2.1))/n*TAU,l=r*(.84+.2*sin(s*3.1+i*4.7));C.push([cos(b)*l,sin(b)*l]);}
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
      let m=1e9,l=0;for(let e=0;e<n;e++){const p=C[e],q=C[(e+1)%n],X=q[0]-p[0],Y=q[1]-p[1],L=hypot(X,Y),d=(X*(j-p[1])-Y*(i-p[0]))/L;if(d<m){m=d;l=(-Y*.5+X*.86)/-L;}}
      if(m<0)continue;put(f,x+i,y+j,T[m>r*.42?2:m<1&&l<-.2?0:l>.35?3:l>-.35?2:1],k);
    }
  };
  return {W,H,back,front,put,shine,develop,lit,tone,chase,streak,grainFire,grainSmoke,tongue,ball,rock,
    poly:E.poly,blaze:E.blaze,flame:E.flame,chunk:E.chunk,seam:E.seam,comet:E.comet,spike:S.spike,lick:S.lick,pour:S.pour,gash:G.gash,puffs:G.puffs};
}

// ---- other colours. A module that is given another fire draws on a pair of planes of its own; they are recoloured and laid down.
export const TINTS={
  fire:{name:'원래 불색',tones:null,ink:null},
  blue:{name:'푸른 불',tones:ramp('#16205c #1c3f9a #1f6fd6 #2f9bf0 #55bdf7 #93def9 #c9f1ff #eefbff #ffffff'),ink:[30,110,255]},
  violet:{name:'보랏빛 불',tones:ramp('#2a1152 #4b1a82 #7a2bb8 #a445dc #c56cf0 #de9cf8 #efc8fc #faeaff #ffffff'),ink:[150,50,255]},
  green:{name:'초록 불',tones:ramp('#10331f #1c5a2a #2c8a36 #4fb444 #86d05a #bfe67e #e0f4ab #f5fcda #ffffff'),ink:[60,210,70]}
};
const books=new Map();
// Only what is warm changes: a fire, not the stone or the smoke beside it. A colour between two steps keeps its distance to the nearest.
function recolour(name,c){
  let book=books.get(name);if(!book)books.set(name,book=new Map());
  const key=c|0xff000000;let v=book.get(key);
  if(v===undefined){
    const ch=s=>c>>>s&255,to=TINTS[name].tones;v=c&0xffffff;
    if(ch(0)-ch(16)>=40||FIRE.includes(key>>>0)){
      let best=1e9,k=0;for(const [i,f] of FIRE.entries()){const d=[0,8,16].reduce((n,s)=>n+((f>>>s&255)-ch(s))**2,0);if(d<best){best=d;k=i;}}
      v=[0,8,16].reduce((n,s)=>n|clamp((to[k]>>>s&255)+(ch(s)-(FIRE[k]>>>s&255))*.6|0,0,255)<<s,0);
    }
    book.set(key,v);
  }
  return v;
}
/** A plane that notices when a brush reaches for its cells, so that one on which nothing was drawn need not be looked through. */
export function sparePlane(W,H){
  const cells=new Uint32Array(W*H),plane={w:W,h:H,light:new Uint32Array(0),cells,used:false,get color(){plane.used=true;return cells;}};
  return plane;
}
/** Lays a spare plane over another one, in another colour or thinner, and wipes it. */
export function layDown(plane,to,{tint='fire',opacity=1}){
  if(!plane.used)return;plane.used=false;
  // Most of the plane is empty: eight cells are looked at in one go, and cells of one colour that lie side by side are recoloured once.
  const from=plane.cells,on=to.color,n=from.length;let last=0,ink=0;
  for(let i=0;i<n;i+=8){
    if(!(from[i]|from[i+1]|from[i+2]|from[i+3]|from[i+4]|from[i+5]|from[i+6]|from[i+7]))continue;
    for(let o=i;o<i+8&&o<n;o++){
      const c=from[o];if(!c)continue;from[o]=0;
      if(c!==last){last=c;ink=((tint==='fire'?c&0xffffff:recolour(tint,c))|0xff000000)>>>0;}
      over(on,o,ink,(c>>>24)/255*opacity);
    }
  }
}
