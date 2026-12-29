// The brushes for a blade, for the two sword drafts of this folder, and a sieve for the smoke of all five. Style A has no reference for steel, so this is a reading of what
// it says about lightning and fire: the white heart is thin and goes first, the blue way stays behind for a moment, and it ends from
// the oldest place on. The other brushes are those of ../remake-64/style-a.js, which stays as it is.
import {clamp} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';
import {soft} from '../remake-64/style-a.js';

const {sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt}=Math;
// deep blue to white: the steps of the ice and of the lightning of style A
export const STEEL=ramp('#191948 #263f9a #1c6fd6 #33b9f3 #8fdcff #dcf4ff #ffffff');

// A blade that passes through its turning points [when, x, y, angle] without a corner. Two ends of it come back for every moment.
export const swing=(K,near,far)=>u=>{
  let i=0;while(i<K.length-2&&u>K[i+1][0])i++;
  const a=K[max(0,i-1)],b=K[i],c=K[i+1],d=K[min(K.length-1,i+2)],k=clamp((u-b[0])/(c[0]-b[0])),h=c[0]-b[0];
  const at=n=>{const p=(c[n]-a[n])/max(.01,c[0]-a[0])*h,q=(d[n]-b[n])/max(.01,d[0]-b[0])*h;return (2*k**3-3*k*k+1)*b[n]+(k**3-2*k*k+k)*p+(3*k*k-2*k**3)*c[n]+(k**3-k*k)*q;};
  const x=at(1),y=at(2),w=at(3),l=typeof far==='function'?far(u):far;
  return [x+cos(w)*near,y+sin(w)*near,x+cos(w)*l,y+sin(w)*l];
};

export function edges({put,curls},W,H){
  // Smoke of style A opens from the middle as it goes. On a small lump that leaves a wire of single cells, which reads as a drawn
  // ring and not as dust. So a lump keeps only what is thick enough, three cells or for the big ones five, and pinholes in it close:
  // it breaks into tufts instead.
  const puffs=(L,{f,thick=1,...o})=>{
    L=L.filter(p=>p.r>1.5&&p.gone<1);if(!L.length)return;
    let a=W,b=0,c=H,d=0;for(const p of L){a=min(a,p.x-p.r*1.3);b=max(b,p.x+p.r*1.3);c=min(c,p.y-p.r*1.3);d=max(d,p.y+p.r*1.3);}
    a=max(1,floor(a));b=min(W-2,ceil(b));c=max(1,floor(c));d=min(H-2,ceil(d));if(b<a||d<c)return;
    const S=new Uint32Array(W*H),left=new Uint8Array(W*H),by=[-W-1,-W,-W+1,-1,1,W-1,W,W+1];
    curls(L,{f:{w:W,h:H,color:S},...o});
    const holes=[];for(let y=c;y<=d;y++)for(let x=a;x<=b;x++){const i=y*W+x;if(S[i]>>>24)continue;let n=0,last=0;for(const k of by)if(S[i+k]>>>24){n++;last=S[i+k];}if(n>5)holes.push(i,last);}
    for(let j=0;j<holes.length;j+=2)S[holes[j]]=holes[j+1];
    // `left` counts how far a cell lies from the nearest gap, up to `thick`; whatever is near enough to a cell in the middle stays
    for(let k=0;k<=thick;k++)for(let y=c;y<=d;y++)for(let x=a;x<=b;x++){const i=y*W+x;if(k?left[i]===k&&by.every(q=>left[i+q]>=k):S[i]>>>24)left[i]=k+1;}
    const near=[];for(let q=-thick;q<=thick;q++)for(let p=-thick;p<=thick;p++)if(q*q+p*p<=thick*thick+1)near.push(q*W+p);
    for(let y=c;y<=d;y++)for(let x=a;x<=b;x++){const i=y*W+x;if(!left[i]||!near.some(q=>left[i+q]>thick))S[i]=0;}
    // a crumb that is no more than that one thick spot goes as well
    for(let y=c;y<=d;y++)for(let x=a;x<=b;x++){
      const i=y*W+x;if(!S[i])continue;
      const lot=[[i,S[i]]];S[i]=0;for(let n=0;n<lot.length;n++)for(const k of by){const j=lot[n][0]+k;if(S[j]){lot.push([j,S[j]]);S[j]=0;}}
      if(lot.length>near.length*1.6)for(const [j,v] of lot)over(f.color,j,(v|0xff000000)>>>0,(v>>>24)/255);
    }
  };
  // The face that a blade cuts through the air: `at(u)` gives its two ends; every cell learns when it was cut and how far along the blade.
  const sweep=(at,a,b,ink)=>{
    let L=0,p=at(a);for(let i=1;i<=24;i++){const q=at(a+(b-a)*i/24);L+=max(hypot(q[2]-p[2],q[3]-p[3]),hypot(q[0]-p[0],q[1]-p[1]));p=q;}
    const U=new Float32Array(W*H),V=new Float32Array(W*H),N=max(1,ceil(L/.6));let x0=W,x1=0,y0=H,y1=0;
    for(let i=0;i<=N;i++){const u=a+(b-a)*i/N,[x,y,X,Y]=at(u),l=hypot(X-x,Y-y);for(let d=0;d<=l;d+=.6){const e=d/l,c=floor(x+(X-x)*e),r=floor(y+(Y-y)*e);if(c<2||r<2||c>W-3||r>H-3)continue;const o=r*W+c;U[o]=u+2;V[o]=e;x0=min(x0,c);x1=max(x1,c);y0=min(y0,r);y1=max(y1,r);}}
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const o=y*W+x;if(U[o])ink(x,y,U[o]-2,V[o]);}
  };
  // What a cut opens: a long wound along `way`, hot in its middle and torn into threads that all run along the cut. It has a direction
  // and no points round it. `long` reaches ahead, `back` behind; `torn` pulls it apart from the rim, `cool` takes it down the steps.
  const gash=(f,x,y,way,{long,back=long*.7,wide,key=0,flow=0,torn=0,cool=0,tones,low=1e9,k=1})=>{
    const c=cos(way),s=sin(way),R=ceil(max(long,back))+2,T=tones.length-1;
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
      if(y+j>low)continue;const S=i*c+j*s,E=j*c-i*s,u=S>0?S/long:-S/back;if(u>=1||abs(E)>wide*1.7+1)continue;
      const hair=soft(E/2.3+key*7,S/34-flow*.12+key),side=E>0?key:key+9,swell=soft(S/21+side*3,side+flow*.1),fray=soft(S/7.5+side*5,side-flow*.2),w=wide*(1-u)**(1.05-.3*swell)*(1+.4*swell+(.22+.3*torn)*fray)*(E>0?1:.82),q=abs(E)/max(.6,w);
      if(q>1+hair*.75||hair<torn*2.1-1.1-(1-q)*.5)continue;
      const v=T+.9-q*q*T*.44-u*T*.36+hair*1.2-cool;if(v<.2)continue;
      put(f,x+i,y+j,tones[clamp(round(v),0,T)],k);
    }
  };
  return {sweep,gash,puffs};
}
