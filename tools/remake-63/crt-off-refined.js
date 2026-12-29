// A revision of the second drawing of transitions/crt-off (tools/remake-57/crt-off.js), which stays as it was.
// Kept to the cell: the first thirty-five frames, the picture squeezed into a line, the line into a ball that springs and
// cools, and the line that comes on again; the way the picture jumps open too far, falls back once and settles; the bright
// band that rolls down; sixty frames, once. Hidden from frame 11 to frame 34, clear on the last frame.
// New: the static. The first drawing sowed snow evenly over the whole of the next picture, thickest where it should first be
// read, about frame 40, and laid a pale veil over it. A tube that has lost its line does not do that: the trouble sits in a few
// thin bars that roll while the picture catches, torn into short dashes. So the static keeps to two or three bars, wears thin
// in ten frames, is cooler and half as strong, and the picture between the bars is clean. The veil is half as bright.
import {clamp,grain,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LAST=60,CX=320,CY=180,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const TUBE=ramp('#060a14 #0e1a33 #1a3360 #2a5a9a #4a8fd0 #8cc4f0 #d4ecff #ffffff'),COVER=ramp('#0b0a10');
const LAMP=[(TUBE[5]&255)*.13,(TUBE[5]>>>8&255)*.36,(TUBE[5]>>>16&255)*.36];
const SQUEEZE=1.8,LINE=10.2,DOT=16.8,COLD=26,ON=31.8,LONG=34.8,OPEN=42.6;
const roll=(a,b,c)=>{let h=Math.imul(a+101,374761393)^Math.imul(b+57,668265263)^Math.imul(c+13,1274126177);h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>15,2246822519);return ((h^h>>>14)>>>0)/4294967296;};

// half the height of the picture, and half the length of the line
const tall=t=>{
  if(t<SQUEEZE)return CY;if(t<LINE)return CY*(1-((t-SQUEEZE)/(LINE-SQUEEZE))**3);if(t<LONG)return 0;
  const g=t-LONG,u=min(1,g/(OPEN-LONG));return CY*(1-(1-u)**3)*(1-(u<1?0:.075*max(0,sin((t-OPEN)*.72))*exp(-(t-OPEN)*.2)));
};
const long=t=>t<LINE?CX:t<DOT?CX*(1-((t-LINE)/(DOT-LINE))**2):t<ON?0:(CX+30)*(1-2**(-9*(t-ON)/(LONG-ON)));

export function render(n,seed=1){
  const t=floor(n),out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},ink=out.color;
  if(!(t>=0&&t<LAST))return out;
  const black=COVER[0];
  const put=(x,y,c,k=1)=>{x=floor(x);y=floor(y);if(x>=0&&y>=0&&x<W&&y<H&&k>.03)over(ink,y*W+x,c,min(1,k));};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(0,floor(y-r));j<=min(H-1,ceil(y+r));j++)for(let i=max(0,floor(x-r*wide));i<=min(W-1,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  // a turning star of light: four long rays that taper, four short ones
  const glint=(x,y,L,a,A,B,k=1)=>{
    if(L<1.5)return;
    for(let r=0;r<8;r++){const q=r&1,l=q?L*.4:L,c=cos(a+r*TAU/8),s=sin(a+r*TAU/8);for(let d=0;d<=l;d+=.7){const u=d/l,w=(q?.9:1.9)*(1-u)*min(1,L/12);for(let e=-w;e<=w;e+=.7)put(x+c*d-s*e,y+s*d+c*e,u<.45?A:B,k*(1-u*.4));}}
    shine(x,y,6+L*1.5,.8*k);
  };
  const h=tall(t),off=t<ON,buzz=.84+.16*roll(t,seed,1),far=1-h/CY;

  if(h>0){
    // the dark comes in from above and below, bent, and shivers while the tube loses hold of the picture
    const bend=off?.62*smooth(0,.55,far):.4*far,shiver=off?6*sin(far*PI):7*far*far;
    for(let x=0;x<W;x++){
      const X=(x+.5-CX)/CX,half=min(CY+1,h*(1-bend*X*X*min(1,far*3))+(far>.004?sin(X*7+t*2.1+seed)*shiver*(.4+.6*X*X):0));
      if(h>=CY-.01&&far<=.004)continue;
      for(let y=0;y<H;y++){
        const d=abs(y+.5-CY),e=half-d,o=y*W+x;
        if(e>0){
          // the picture burns brighter the smaller it gets, and its lines come apart
          const k=.7*far*far+(y&2?.1*far:0)+.5*max(0,1-e/15)**2;glow[o]=k*buzz;
          if(e<3.2)ink[o]=TUBE[e<1.2?7:e<2.2?6:5];continue;
        }
        // where it was a moment ago the glass still glows
        const was=off?t-SQUEEZE-(LINE-SQUEEZE)*max(0,1-min(1,d/CY/(1-bend*X*X*.8)))**(1/3):-e/9,v=(off?4.4-was*1.05:3.4-was*2.2)*(1-.3*X*X)-(y%4<2?0:1.5);
        ink[o]=v<.6?black:TUBE[clamp(round(v),0,5)];if(v>1.6)glow[o]=.14*(v-1.6);
      }
    }
  }else ink.fill(black);

  if(t>=LINE&&t<ON+.01||t>=ON&&t<LONG){
    const w=long(t),g=t-DOT,fresh=off?1-smooth(LINE,LINE+4,t):.7;
    // the last of the glow over the whole glass, and the thread the line leaves behind it
    if(off)for(let y=0;y<H;y+=2){const d=abs(y-CY)/CY,v=3.1-(t-LINE)*.62-d*3.4;if(v>.6)for(let x=0;x<W;x++){const X=(x-CX)/CX;if(v-X*X>.6&&y%4<2)ink[y*W+x]=TUBE[clamp(round(v-X*X),0,3)];}}
    if(off)for(let x=0;x<W;x++){const X=abs(x+.5-CX)/CX,was=t-LINE-(DOT-LINE)*sqrt(max(0,1-X)),v=5-was*.72;if(was>0&&v>.6){const c=TUBE[clamp(round(v),0,5)];put(x,CY,c);put(x,CY-1,c);if(v>3){put(x,CY+1,TUBE[2]);put(x,CY-2,TUBE[2]);}shine(x,CY,5,.06*v);}}
    if(w>1){
      // the line: what it loses in length it gains in body
      const fat=off?1.6+7*(1-w/CX)**1.6:1.4+2.4*(1-w/CX);
      for(let x=max(0,floor(CX-w));x<min(W,CX+w);x++){
        const u=abs(x+.5-CX)/w,y=CY+(grain(x*.11+seed*9,t*13)-.5)*(3+3*u)*(off?1:1.6),b=fat*(1-u**5)*(.8+.45*grain(x*.5,t*21+7))+(u>.9?1.6*(1-(u-.9)*8):0),R=ceil(b+4+4*fresh);
        for(let j=-R;j<=R;j++){const e=abs(j)-b;if(e<4+4*fresh)put(x,y+j,TUBE[e<=0?7:e<1.2?6:e<2.4?5:e<4?4:3],e<=2.4?1:fresh>.1&&(x+j&1)?.8:e<4?.5:0);}
      }
      for(let i=0;i<34;i++){const x=CX+(roll(i,t,seed)*2-1)*w,s=roll(i,t,seed+5)<.5?-1:1,l=4+roll(i,t,seed+9)**2*22;for(let j=0;j<l*.3;j++)put(x+j*(roll(i,t,3)-.5),CY+s*(l+j),TUBE[roll(i,t,8)<.4?7:5]);}
      for(let x=CX-w;x<=CX+w;x+=26)shine(x,CY,46,.42*buzz);shine(CX,CY,70+w*.45,(.5+.4*(1-w/CX))*buzz);
    }
    if(off&&g>-2&&t<COLD){
      // all of it in one ball: it stretches, springs back, and cools from the outside in
      const u=clamp(g/(COLD-DOT)),s=g<0?1:1+.9*sin(g*1.5)*exp(-g*.5),r=(11-8*sqrt(u))*(g<0?1+g*.2:1),R=ceil(r*2.4),hot=7.4-6*u;
      for(let j=-R;j<=R;j++)for(let i=-R*2;i<=R*2;i++){const d=hypot(i/s,j*sqrt(s))/r;if(d<1.55)put(CX+i,CY+j,TUBE[clamp(round(hot-max(0,d-.55)*4.4),1,7)],d<1.2?1:.7);}
      const arm=(46*exp(-max(0,g)*.36)+6)*(1-u);for(let i=-arm*2;i<=arm*2;i++){const e=1-abs(i)/arm/2;put(CX+i,CY,TUBE[clamp(round(hot*e+.6),1,7)],e*1.6);}
      if(g>=0)glint(CX,CY,40*exp(-g*.5),.2+g*.08,TUBE[7],TUBE[5]);shine(CX,CY,96*(1-u*.6),.95*(1-u)**1.4);
    }
    if(!off){const k=1-(t-ON)/4;glint(CX,CY,46*k,.4+(t-ON)*.2,TUBE[7],TUBE[5]);shine(CX,CY,150,.9*k);}
  }

  // on again: snow, a glow that dies away, and one bright band that rolls down
  if(t>=LONG){
    const g=t-LONG,u=clamp((t-OPEN)/16.4),live=exp(-g*.17)*(1-smooth(9,15,g));
    // the static: bars that roll upwards while the picture catches, torn into dashes that lie along the lines of the tube
    const dash=(x,y,l,c,k)=>{y=floor(y/2)*2;if(abs(y+1-CY)>h-5)return;for(let i=0;i<l;i++)put(x+i,y,TUBE[c],k*(i<1||i>l-2?.5:1));};
    if(live>.02){
      for(let b=0;b<3;b++){
        const at=((.17+b*.36+.1*roll(b,seed,2)-g*(.021+b*.004))%1+1)%1,y=CY+(at*2-1)*h*.94,thick=(b===1?26:15)*(.4+.6*live),many=round((b===1?300:150)*live);
        for(let i=0;i<many;i++){const r=roll(i,t,b*17+seed),s=roll(i,t,b*17+seed+5),v=(roll(i,t,b*17+seed+9)+roll(i,t,b*17+seed+11)-1);dash(floor(r*(W+20))-10,y+v*thick,5+floor(s*s*34),s<.16?6:s<.62?5:3,.3+.34*live);}
      }
      // a few specks that belong to no bar
      for(let i=0;i<round(210*live);i++)dash(floor(roll(i,t,seed+31)*W),CY+(roll(i,t,seed+33)*2-1)*h,3,roll(i,t,seed+35)<.4?5:3,.42);
    }
    if(t<58&&t>=41)for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const b=-46+u*(H+100)+10*sin(x*.012+t*.35)*(1-u),v=(.17*(1-u)**2+.62*max(0,1-abs(y-b)/24)**2*(1-u*.8)+(y&2?.08*(1-u):0))*(1-smooth(55,58,t));
      const o=y*W+x;if(v>.012&&v>glow[o]&&!(ink[o]>>>24===255))glow[o]=v;
    }
  }
  for(let o=0;o<glow.length;o++){const v=min(1,glow[o]);if(v>.01)out.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return out;
}
