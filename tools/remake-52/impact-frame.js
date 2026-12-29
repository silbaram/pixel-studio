// A second drawing of impacts/impact-frame, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: two frames of white paper with black lines aimed at the hit, two frames the other way round, then
// four in which the lines are drawn out past the edges and are gone; only black and white; a ragged burst in the middle.
// New: the lines are the same lines from first to last, so the eye can follow them. They are still on their way in on the
// first frame, slam into the middle on the second, are thrown back by the burst on the third, hang, and leave: the light ones
// first, the heavy ones late, all of them faster and faster. Broad strokes are made with a dry brush whose hairs part at the
// tip. On the way out every line carries a black edge, so that it is seen on a pale ground as well as on a dark one.
// `halves` gives nothing behind and all of it in front; `render` puts the one over the other. Outside its frames there is
// nothing at all.
import {clamp,dice,grain,keep} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LAST=8,CX=320,CY=180,MANY=64,{sin,floor,round,max,abs,hypot,atan2,PI}=Math,TAU=PI*2;
const TONE=ramp('#000000 #ffffff'),INK=TONE[0],PAPER=TONE[1];
// where every cell lies as seen from the hit: its angle and how far off it is, on an oval
const PAD=8,WW=W+PAD*2,ANGLE=new Float32Array(WW*(H+PAD*2)),FAR=new Float32Array(ANGLE.length);
for(let y=0,o=0;y<H+PAD*2;y++)for(let x=0;x<WW;x++,o++){const X=x-PAD-CX+.5,Y=(y-PAD-CY+.5)*1.35;ANGLE[o]=(atan2(Y,X)+TAU)%TAU;FAR[o]=hypot(X,Y);}

const plan=keep(seed=>{
  const q=dice(seed,307);
  const strokes=Array.from({length:MANY},(_,i)=>{const broad=q()<.2;return {a:(i+q.in(.14,.86))/MANY*TAU,in_:broad?q.in(64,100):q.in(38,146),w:broad?q.in(11,18):q.in(2.4,7.4),broad,late:broad?q.in(.35,1):q.in(-.5,.55),lean:q.in(-.5,.5),u:q()*256};});
  return {strokes,ph:q()*TAU,u:q()*256,at:[[q.in(-4,4),q.in(-3,3)],[q.in(-2,2),q.in(-2,2)]].map(p=>p.map(round))};
});

export function halves(n,seed=19){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),out=front.color,[jx,jy]=t<2?P.at[t]:[0,0],turn=[-.012,0,.01,.014,.016,.018,.02,.022][t],flip=t===2||t===3,ink=flip?PAPER:INK,paper=flip?INK:PAPER;
  // each stroke as it is now: where its tip is, how broad it is, how far its hairs have parted
  const now=P.strokes.map(p=>{
    const go=max(0,(t-3-p.late*.45)/4.4),tip=t===0?p.in_*1.3+30:t===1?p.in_*.86:t===2?p.in_*1.16+10:t===3?p.in_*1.26+16:p.in_*1.22+12+330*go**1.5;
    return {...p,a:p.a+turn,tip,w:p.w*[.8,1.12,1,.94][t>3?3:t]*(t>3?max(.12,1-go*(p.broad?.8:.95)):1)};
  });
  // the burst in the middle: pressed small, thrown open, turned inside out, a hollow ring
  const size=[15,27,36,41][t]??0,core=[4,9,14,24][t]??0,spike=a=>size*(.62+.34*abs(sin(a*5+P.ph+t*.3))**1.6+.24*abs(sin(a*11+P.ph*2.7-t*.2))+.08*sin(a*23+P.ph));
  for(let y=0,o=0;y<H;y++)for(let x=0;x<W;x++,o++){
    const i=(y+PAD-jy)*WW+x+PAD-jx,a=ANGLE[i],far=FAR[i];
    if(t<4&&far<size*1.3){const r=spike(a);if(far<r){out[o]=far<core*(.8+.3*abs(sin(a*7+P.ph)))?paper:ink;continue;}if(t>1&&far<r+3){out[o]=paper;continue;}}
    let hit=0;const slot=floor(a/TAU*MANY);
    for(let k=-1;k<=1;k++){
      const p=now[(slot+k+MANY)%MANY],from=far-p.tip;if(from<=0)continue;
      let d=a-p.a;if(d>PI)d-=TAU;else if(d<-PI)d+=TAU;
      const w=p.w*clamp(from/(p.broad?110:72))**.85,off=d*far+p.lean*w*.4,e=abs(off);
      if(w<.45||e>w+2.2)continue;
      if(e>w){if(!hit)hit=2;continue;}
      // the dry brush: hairs part along the stroke near its tip and at its sides
      if(p.broad&&w>3){const hair=grain(p.u+off*1.7,from*.045+p.u);if(hair<.36*(1-clamp(from/150))+.16*(e/w)**2){if(t>3)hit=2;continue;}}
      hit=1;break;
    }
    out[o]=t<4?hit===1?ink:paper:hit===1?PAPER:hit===2?INK:0;
  }
  return {back,front};
}

export function render(n,seed=19){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
