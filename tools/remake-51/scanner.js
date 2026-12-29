// A second drawing of scifi/scanner, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: four green brackets snap round someone and a frame flashes outwards, a line reads them from head to
// foot and leaves their outline alight, cooling behind it; a leader runs to a readout that counts up, a bar of ten cells fills,
// OK blinks, and all of it lets go from the head down. The greens, the places, the sizes; ninety-six frames, round and round.
// New: each bracket comes in on its own, is squeezed by the stop and settles. The line is the near edge of a sheet of light
// carried by two sliders, and the sheet goes through the body: it leaves level lines that follow the body's own relief, which
// die away and leave the outline. One number drives the line, the per cent and the bar, so they always say the same thing.
// When it is done the answer runs back up the outline from the feet, and the brackets close on it once.
// The one who is scanned is not drawn. `halves` gives what is behind the body and what is in front of it apart; `render` puts
// the one over the other.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=224,H=156,LOOP=96,LOCK=9,FROM=12.6,SPAN=35.4,DONE=52.5,LET=75,GONE=88.5,CX=84,TALL=76,TOP=40,X0=52,X1=115,Y0=32,Y1=122,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,acos,PI}=Math;
const LEAF=ramp('#03140a #06301a #0c5a2c #16893e #2cc256 #7cf08c #d0ffd4 #ffffff'),leaf=v=>LEAF[clamp(round(v),0,7)];
// the light it gives, taken from its own ink; little red in it, so it does not bleach a pale ground
const LAMP=[(LEAF[4]&255)*.36,(LEAF[4]>>>8&255)*.36,(LEAF[4]>>>16&255)*.36];
const wrap=(v,m)=>((v%m)+m)%m;
// the shape that is read, every second row: how far in it begins, then how light it is, from the outline up in six steps
const BODY='l000 k05540 j0555410 j0544110 j04441320 j04312220 j0011120 h00005441300 g0554314333020 g05443133342020 g04432213222020 g0543212222200 f0554202222100 f0543202211100 f0543011111100 e0113202221110 e0511201111110 e0131105441110 f0133044321110 f0333144321120 f03332133201220 g0322143202220 h0211132022200 h0143132022200 h0421432032200 i01143203220 i044432033220 i044432033220 j04432012220 i041111031110 i044332033220 i04432203220 i04432033220 i04332033220 i04322032220 h01431000210000 h051155550333330 i0000000000000'.split(' ').map(r=>({at:2*(r.charCodeAt(0)-97)-24,tone:[...r.slice(1)].map(Number)}));
const lit=(x,y)=>{const r=BODY[y>>1];return y<0||!r?-1:r.tone[(x-r.at)>>1]??-1;},on=(x,y)=>lit(x,y)>=0;
// how far every cell round the body is from it, and the relief of the body, taken from its light and its width
const PAD=6,FAR=(()=>{const a=[];for(let y=-PAD;y<TALL+PAD;y++)for(let x=-24-PAD;x<24+PAD;x++){let d=9;if(on(x,y))d=0;else for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++)if(on(x+i,y+j))d=min(d,hypot(i,j));if(d<4.2)a.push([x,y,d]);}return a;})();
const LEVEL=(()=>{const a=[];for(let y=0;y<TALL;y++){const r=BODY[y>>1],n=r.tone.length*2;for(let x=r.at;x<r.at+n;x++){let s=0,k=0;for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const v=lit(x+i,y+j);if(v>=0){s+=v;k++;}}const q=(x+.5-r.at)/n*2-1,h=y-s/k*1.5-3*(1-q*q);if(wrap(h,7)<1.15)a.push([x,y]);}}return a;})();
// the letters: strokes on a grid of ten by eighteen
const GLYPH=Object.fromEntries(Object.entries({
  0:[12,3.1,'2,0 7,0 9,2 9,15 7,17 2,17 0,15 0,2 2,0'],1:[10,3.1,'.5,3.5 4,0 4,17','.5,17 7.5,17'],2:[12,3.1,'0,3 0,2 2,0 7,0 9,2 9,6 0,15 0,17 9,17'],
  3:[12,3.1,'0,2 2,0 7,0 9,2 9,6.5 7,8.5 3,8.5','7,8.5 9,10.5 9,15 7,17 2,17 0,15'],4:[12,3.1,'6.5,17 6.5,0 0,10 0,12 9.5,12'],5:[12,3.1,'9,0 0,0 0,7.5 7,7.5 9,9.5 9,15 7,17 2,17 0,15'],
  6:[12,3.1,'9,2 7,0 2,0 0,2 0,15 2,17 7,17 9,15 9,9.5 7,7.5 0,7.5'],7:[12,3.1,'0,0 9,0 9,3 4,11 4,17'],8:[12,3.1,'2,0 7,0 9,2 9,6.5 7,8.5 2,8.5 0,6.5 0,2 2,0','2,8.5 0,10.5 0,15 2,17 7,17 9,15 9,10.5 7,8.5'],
  9:[12,3.1,'0,15 2,17 7,17 9,15 9,2 7,0 2,0 0,2 0,7.5 2,9.5 9,9.5'],'%':[14,2.6,'11,0 1,17','1,1 3.6,1 3.6,4.6 1,4.6 1,1','8.4,12.4 11,12.4 11,16 8.4,16 8.4,12.4'],
  O:[15,4,'2.5,0 9,0 11.5,2.5 11.5,14.5 9,17 2.5,17 0,14.5 0,2.5 2.5,0'],K:[15,4,'0,0 0,17','10.5,0 1.5,8.7 11,17']}).map(([c,[wide,fat,...lines]])=>{
  const L=lines.map(l=>l.split(' ').map(p=>p.split(',').map(Number))),a=[];
  for(let y=-4;y<=21;y++)for(let x=-4;x<=wide+2;x++){let d=9;for(const l of L)for(let i=1;i<l.length;i++){const [ax,ay]=l[i-1],bx=l[i][0]-ax,by=l[i][1]-ay,k=clamp(((x-ax)*bx+(y-ay)*by)/(bx*bx+by*by));d=min(d,hypot(x-ax-bx*k,y-ay-by*k));}d-=fat/2;if(d<1.9)a.push([x,y,d]);}
  return [c,{wide:wide+3,cells:a}];
}));
// the one number: how much of the way the line has gone, and when it passed a row
const read=t=>.5-.5*cos(PI*clamp((t-FROM)/SPAN)),passed=y=>FROM+SPAN*acos(1-2*clamp((y+6)/84))/PI;
const back2=u=>1+3.2*(u-1)**3+2.2*(u-1)**2;

const plan=keep(seed=>{
  const q=dice(seed,223);
  return {
    u:q()*256,
    late:Array.from({length:4},()=>q.in(0,2.2)),
    free:Array.from({length:4},(_,i)=>i*.55+q.in(0,.7)),
    bits:Array.from({length:40},(_,i)=>{const y=floor((i+q())/40*TALL),r=BODY[clamp(y>>1,0,37)],side=q()<.5?-1:1;return {y,side,x:side<0?r.at-3:r.at+r.tone.length*2+2,v:q.in(2.2,6.4),up:q.in(-.7,.5),life:q.in(6,12),at:passed(y)+q.in(-.3,.8),long:q.in(1.5,4.5),hot:q()<.4};}),
    beads:Array.from({length:12},(_,i)=>({at:FROM+(i+q()*.8)/12*SPAN,dur:q.in(3,5.5)})),
  };
});

export function halves(n,seed=22){
  const t=wrap(floor(n),LOOP),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make(),P=plan(seed),glow=new Float32Array(W*H);
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const go=read(t),line=round(TOP-6+84*go),running=t>=FROM&&t<FROM+SPAN,speed=running?sin(PI*(t-FROM)/SPAN):0,sure=t-DONE,rest=t-LET;

  // the brackets: in with a snap, squeezed by the stop, settled; they press once when it is done, and then they are let go
  const nudge=sure>=0?3.4*exp(-sure/2.6)*cos(sure*.75):0,ring=t>=LOCK?2.6*exp(-(t-LOCK)/2.4)*cos((t-LOCK)*1.25):0;
  const corner=i=>{
    const come=clamp((t+1.6-P.late[i])/(LOCK-P.late[i])),gone=clamp((rest-P.free[i])/(GONE-LET-2.4)),out=28*(1-back2(come))+ring*.5-nudge+26*gone**2.6;
    const heat=max(t>=LOCK?exp(-(t-LOCK)/2.6):0,sure>=0?exp(-sure/2)+.8*exp(-(((sure-5)/1.6)**2)):0),blink=rest>7.4+P.free[i]?(wrap(rest-P.free[i],3)<1.5?.28:1):1,show=smooth(-.12,.16,come)*(1-smooth(.86,1,gone))*blink;
    return {out,heat,show,arm:14+5*(1-come)-(t>=LOCK?4*exp(-(t-LOCK)/2.2)*cos((t-LOCK)*.9):0)+4*gone,gone,go:1-come};
  };
  const C=[0,1,2,3].map(corner);
  C.forEach(({out,heat,show,arm,gone,go:far},i)=>{
    if(show<=0)return;
    const sx=i&1?-1:1,sy=i&2?-1:1,x=round((i&1?X1:X0)-sx*out),y=round((i&2?Y1:Y0)-sy*out),L=round(arm);
    const cell=(u,v,c,k)=>put(front,x+sx*u,y+sy*v,c,k*show);
    // a dark edge so that it holds on any ground, then the metal of it: bright outside, deeper inside, white at the corner
    for(let u=-1;u<=L+1;u++)for(let v=-1;v<=3;v++)if(u<0||v<0||v>2||u>L){cell(u,v,LEAF[1],.7);if(u>3)cell(v,u,LEAF[1],.7);else if(u<0&&v>=0)cell(v,u,LEAF[1],.7);}
    for(let u=0;u<=L;u++)for(let v=0;v<3;v++){
      if(u<v)continue;
      const tip=u>L-2?1.4:0,hot=u<4?7:v===0?5.6:v===1?5:3.6,c=leaf(min(7,hot-tip+heat*2.4-gone*1.6)),k=1-gone*.6*(grain(u*7+i*40,v*9+t*11)<gone?1:0);
      cell(u,v,c,k);if(u!==v)cell(v,u,c,k);
    }
    // the small claw inside it, which opens once it holds
    const open=t>=LOCK?smooth(0,4,t-LOCK)*(1-gone):0;
    for(let u=0;u<round(2+4*open);u++){cell(6+u,6,leaf(4+heat*3),.85*open);if(u)cell(6,6+u,leaf(4+heat*3),.85*open);}
    // it drags light behind it while it is on its way
    if(far>0||gone>0){const m=far>0?far*16:gone*9;for(let k=3;k<m;k++)put(front,x-(far>0?1:-1)*sx*k,y-(far>0?1:-1)*sy*k,leaf(5.5-k/m*3),.75*(1-k/m)*show);}
    shine(x,y,13+heat*8,(.34+.3*heat)*show);
  });

  // the frame that is thrown outwards when they hold: four sides that thin and come apart in the middle
  const a=(t-LOCK)/10;
  if(a>=0&&a<1)for(const [lag,power] of [[0,1],[.22,.45]]){
    const q=a-lag;if(q<0)continue;
    const e=6+20*(1-(1-q)**3),x0=round(X0-e),x1=round(X1+e),y0=round(Y0-e),y1=round(Y1+e),ink=leaf(7.4-q*4.6),open=smooth(.3,1,q),cut=5;
    const side=(len,at)=>{for(let i=cut;i<=len-cut;i++){const m=abs(i/len*2-1);if(m<open*.86)continue;const k=power*(1-q*q)*smooth(open*.86,open*.86+.2,m+.02);at(i,k);}};
    side(x1-x0,(i,k)=>{put(front,x0+i,y0,ink,k);put(front,x0+i,y1,ink,k);if(q<.35){put(front,x0+i,y0+1,LEAF[5],k*.7);put(front,x0+i,y1-1,LEAF[5],k*.7);}});
    side(y1-y0,(i,k)=>{put(front,x0,y0+i,ink,k);put(front,x1,y0+i,ink,k);if(q<.35){put(front,x0+1,y0+i,LEAF[5],k*.7);put(front,x1-1,y0+i,LEAF[5],k*.7);}});
    for(let i=1;i<cut;i++)for(const [x,y] of [[x0+i,y0+cut-i],[x1-i,y0+cut-i],[x0+i,y1-cut+i],[x1-i,y1-cut+i]])put(front,x,y,ink,power*(1-q*q));
    if(!lag)shine(CX,77,62,.3*(1-q)**2,.8);
  }

  // what has been read: level lines over the body that die away, and the outline, hot where the line has just been
  if(t>=FROM&&t<GONE){
    const wipe=rest>=0?mix(-6,TALL+5,clamp(rest/12.5)):-99,echo=sure>=0&&sure<14?TALL+8-sure*13:1e3;
    for(const [x,y] of LEVEL){const g=t-passed(y);if(g<0||g>17)continue;const k=(1-g/17)**1.2;put(front,CX+x,TOP+y,leaf(4.2+2.8*exp(-g/3.2)),.8*k);}
    for(const [x,y,d] of FAR){
      if(!d)continue;
      const g=t-passed(y);
      if(g<0)continue;
      const lost=y-wipe,w=lost<5?grain((x+40)*9+P.u,(y+9)*5+t*13):1;
      if(lost<0||lost<5&&w>lost/5)continue;
      const answer=exp(-(((y-echo)/9)**2))+(y>echo?exp(-(y-echo)/42)*(1-smooth(4,14,sure)):0),heat=max(exp(-g/6.5),answer),fat=2.3+1.2*heat;
      const v=4.3+2.9*heat-(rest>-10?.7*smooth(-10,0,rest):0);
      if(d<=fat)put(front,CX+x,TOP+y,leaf(d<1.5&&heat<.5?v-.9:v),1);
      else if(d<=fat+1.3)put(front,CX+x,TOP+y,LEAF[1],.62);
      if(heat>.35&&d<2&&!(x+y&3))shine(CX+x,TOP+y,5,.24*heat);
    }
  }

  // the sheet of light: its far edge and what lies between are behind the body, its near edge is the line
  if(running){
    const come=smooth(0,2.4,t-FROM+1)*(1-smooth(-1.6,.4,t-FROM-SPAN)),x0=X0-4,x1=X1+4,deep=7,far=9,half=(x1-x0)/2;
    for(let j=1;j<=deep;j++){const in0=round(j/deep*far);for(let x=x0+in0;x<=x1-in0;x++){const edge=j===deep||x===x0+in0||x===x1-in0;put(back,x,line-j,edge?LEAF[5]:LEAF[4],(edge?.7:(x+j&1?.16:.32))*come);}}
    // the light that hangs over the rows it has just been through, longer the faster it goes
    const tail=3+8*speed;
    for(let j=1;j<=tail;j++)for(let x=-24;x<24;x++)if(on(x,line-TOP-j))put(front,CX+x,line-j,leaf(j<3?6:5),.52*(1-j/(tail+1))*come);
    for(let x=x0;x<=x1;x++){
      const m=abs(x-(x0+x1)/2)/half,in_=on(x-CX,line-TOP),end=1-smooth(.86,1,m)*.5;
      put(front,x,line-1,LEAF[5],.55*end*come);put(front,x,line,in_||m<.5?LEAF[7]:LEAF[6],come);put(front,x,line+1,in_?LEAF[6]:LEAF[5],.95*come);put(front,x,line+2,LEAF[2],.5*end*come);
    }
    for(let y=line-14;y<=line+10;y++)for(let x=x0-10;x<=x1+10;x++){if(x<1||x>W-2||y<1||y>H-2)continue;const d=max(0,x0-x,x-x1),v=.44*come*(1-min(1,abs(y+.5-line)/(y<line?14:10)))**1.8*(1-d/11),o=y*W+x;if(v>glow[o])glow[o]=v;}
    // the sliders that carry it, and a little of the rail either side of them
    for(const s of [-1,1]){
      const x=s<0?x0-3:x1+3;
      for(let j=-15;j<=15;j++)if(abs(j)>5&&wrap(line+j,3)<2&&line+j>Y0+2&&line+j<Y1-2)put(front,x,line+j,LEAF[3],.8*(1-abs(j)/17)*come);
      for(let j=-5;j<=5;j++)for(let i=-3;i<=4;i++){const e=abs(j)+max(0,i)*1.1;if(e>5||i<-2&&abs(j)>4)continue;put(front,x-s*i,line+j,e>4||i<-2||i===-2&&abs(j)>3?LEAF[1]:abs(j)<2?LEAF[7]:abs(j)<3?LEAF[6]:LEAF[4],come);}
    }
    // where it touches the body on either side
    const r=BODY[(line-TOP)>>1];
    if(r&&line>=TOP)for(const x of [CX+r.at-2,CX+r.at+r.tone.length*2+1]){
      const s=3+(t+x&1)*2;
      for(let i=-s;i<=s;i++){put(front,x+i,line,LEAF[7],1-abs(i)/(s+1));put(front,x,line+i,LEAF[7],1-abs(i)/(s+1));}
      shine(x,line,12,.5);
    }
  }
  // the bits it knocks off the edges: thrown flat, slowed by the air
  for(const p of P.bits){
    const g=t-p.at;if(g<0||g>=p.life)continue;
    const d=p.v*(1-exp(-g*.16))/.16,v=p.v*exp(-g*.16),x=CX+p.x+p.side*d,y=TOP+p.y+p.up*g,k=1-g/p.life,L=max(1,round(p.long*v/p.v+v*.4));
    for(let i=0;i<L;i++)put(front,x-p.side*i,y,leaf((p.hot?7:5.6)-g/p.life*2-i/L*1.6),min(1,k*2.2)*(1-i/L*.5));
  }

  // the readout: a leader from the bracket, the number, the bar under it
  const lead=clamp((t-LOCK+1)/4)*(1-clamp((rest-6)/4)),k1=C[1];
  if(lead>0&&t<GONE){
    const bx=X1+round(k1.out),by=Y0-round(k1.out),px=bx+15,py=by+6,path=[[bx+2,by+1],[bx+9,by+12],[bx+13,by+12]],long=14.2+4,at=d=>{d=clamp(d,0,long);const q=d<13?[bx+2+7*d/13,by+1+11*d/13]:[bx+9+(d-13),by+12];return q;};
    for(let d=0;d<=long*lead;d+=.5){const [x,y]=at(d);put(front,x,y+1,LEAF[1],.35);put(front,x,y,LEAF[4],.85);}
    if(lead>.7)for(const [x,y] of [path[1]])for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)put(front,x+i,y+j,i||j?LEAF[3]:LEAF[6]);
    // what is read runs along it to the number
    for(const p of P.beads){const u=(t-p.at)/p.dur;if(u<0||u>1)continue;for(let i=0;i<4;i++){const [x,y]=at(long*u-i*1.3);put(front,x,y,leaf(7-i),1-i*.2);}}
    if(lead>=1&&rest<8){
      const told=clamp(rest/8),ok=sure>=0,word=ok?'OK':`${floor(go*100+1e-6)}%`,wide=[...word].reduce((s,c)=>s+GLYPH[c].wide,0),end=px+wide*(1-told)+(told?0:9),beat=ok?max(exp(-sure/2.4),.95*exp(-(((sure-8)/1.8)**2)),.8*exp(-(((sure-15)/1.8)**2))):0,sweep=ok?px-8+(sure-2)*6:-99,born=smooth(LOCK+3,LOCK+6,t);
      let x=px;
      for(const pass of [0,1]){x=px;for(const c of word){for(const [i,j,d] of GLYPH[c].cells){
        const X=x+i+2,Y=py+j+1;
        if(X>end)continue;
        if(!pass){if(d>0)put(front,X,Y,LEAF[0],d<1.2?.95:.4);put(front,X+1,Y+2,LEAF[1],.55);continue;}
        if(d>0)continue;
        const v=(j<9?6.2:5.7)-(d>-.6&&j>9?.5:0)+beat*1.6+(abs(X+j*.4-sweep)<3?1.4:0)+(told&&X>end-2?2:0);
        put(front,X,Y,leaf(v),born);
      }x+=GLYPH[c].wide;}}
      // ten cells: one that is not full yet fills from the left, one that has just filled is white and cools
      for(let i=0;i<10;i++){
        const u=clamp(go*10-i),X=px+1+i*6,Y=py+25;
        if(i>=10*(1-told))continue;
        const since=t-(FROM+SPAN*acos(1-(i+1)/5)/PI),heat=u>=1?exp(-max(0,since)/3):0;
        for(let y=-1;y<8;y++)for(let c=-1;c<5;c++){
          const rim=y<0||y>6||c<0||c>3,full=c<ceil(u*4)&&u>0;
          put(front,X+c,Y+y,rim?LEAF[0]:full?leaf((ok?5.9:5.1)-(y>4?.9:0)+(y<1?.7:0)+heat*2+beat*1.2):LEAF[2],(rim?.62:1)*born);
        }
      }
      shine(px+28,py+15,34,(.17+.2*beat)*(1-told)*born,1.25);
    }
  }

  for(let o=0;o<glow.length;o++){let v=glow[o];if(v<=.01)continue;const x=o%W,y=o/W|0;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=22){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
