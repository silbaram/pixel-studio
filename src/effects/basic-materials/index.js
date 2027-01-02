// The twelve basic materials, redrawn at the level of the confirmed A drawings. A project calls `fx.drawBasicMaterial` for one picture; the
// settings, their limits and the length of a layer are those of the material as before. A layer without this edition never comes here.
import {tableOf,wearAway} from './bench.js';
import {parse,tonesOf} from './ink.js';
import {bodies,glows,trails} from './travel.js';
import {beams,rings,shardKinds,waves} from './impact.js';
import {smokes} from './smoke.js';
import {PIECES,pieces,sootOf} from './pieces.js';

const kinds={body:bodies,trail:trails,glow:glows,wave:waves,shards:shardKinds,smoke:smokes,ring:rings,beam:beams};
const {ceil,floor,hypot,max,min,round}=Math;

/** Which of the kinds goes on without a seam while no ending is chosen. */
export const GOES_ON=new Set(['body','trail','glow']);

// Lays a picture of twice the density down on the painter. At its own size four cells become one, mixed by how much they cover; at twice the
// size every cell is one pixel; anything else is looked up in the same way.
function layDown(p,{color:C,light:L,w:W,h:H},opacity){
  const plain=p.fx===1&&p.sn===0&&p.cs===1&&Number.isInteger(p.tx-W/4)&&Number.isInteger(p.ty-H/4);
  if(plain){
    const left=p.tx-W/4,top=p.ty-H/4;
    for(let y=0;y<H>>1;y++)for(let x=0,k=2*y*W;x<W>>1;x++,k+=2){
      const c0=C[k],c1=C[k+1],c2=C[k+W],c3=C[k+W+1],l0=L[k],l1=L[k+1],l2=L[k+W],l3=L[k+W+1];
      if(c0|c1|c2|c3){
        const a0=c0>>>24,a1=c1>>>24,a2=c2>>>24,a3=c3>>>24,a=a0+a1+a2+a3;
        if(a){const m=s=>round((a0*(c0>>>s&255)+a1*(c1>>>s&255)+a2*(c2>>>s&255)+a3*(c3>>>s&255))/a);p.blendPx(left+x,top+y,(0xff000000|m(16)<<16|m(8)<<8|m(0))>>>0,a/1020*opacity);}
      }
      if((l0|l1|l2|l3)&0xffffff){const m=s=>round(((l0>>>s&255)+(l1>>>s&255)+(l2>>>s&255)+(l3>>>s&255))/4);p.add(left+x,top+y,m(0)|m(8)<<8|m(16)<<16,opacity);}
    }
    return;
  }
  const size=hypot(p.cs,p.sn),s=max(1,min(4,ceil(2/size-1e-7))),n=s*s,X=[],Y=[];
  for(const x of [-W/4,W/4])for(const y of [-H/4,H/4]){X.push(p.toX(x,y));Y.push(p.toY(x,y));}
  for(let y=max(p.oy,floor(min(...Y)));y<min(p.oy+p.h,ceil(max(...Y)));y++)for(let x=max(p.ox,floor(min(...X)));x<min(p.ox+p.w,ceil(max(...X)));x++){
    let a=0,r=0,g=0,b=0,R=0,G=0,B=0;
    for(let j=0;j<s;j++)for(let i=0;i<s;i++){
      const u=x+(i+.5)/s,v=y+(j+.5)/s,q=floor(2*p.fromX(u,v)+W/2),k=floor(2*p.fromY(u,v)+H/2);if(q<0||k<0||q>=W||k>=H)continue;
      const c=C[k*W+q],l=L[k*W+q],m=c>>>24;a+=m;r+=m*(c&255);g+=m*(c>>>8&255);b+=m*(c>>>16&255);R+=l&255;G+=l>>>8&255;B+=l>>>16&255;
    }
    if(a)p.blendPx(x,y,(0xff000000|round(b/a)<<16|round(g/a)<<8|round(r/a))>>>0,a/255/n*opacity);
    if(R+G+B)p.add(x,y,round(R/n)|round(G/n)<<8|round(B/n)<<16,opacity);
  }
}

/** One picture of a basic material. `role` says which of them, `ctx.params.variant` which of its shapes. */
export function drawBasicMaterial(p,time,ctx,role){
  const o=ctx.params.material,age=ctx.progress/((o.lifetime??100)/100);
  if(age>=1&&o.lifetime!==undefined)return;
  let gone=0,placed=p;
  const release=o.lifetime===undefined?.35:.55,over=o.accentColor!==undefined&&o.ending!==undefined&&o.ending!=='기본'?max(0,(age-1+release)/release):0;
  if(over>=1)return;
  if(o.ending==='서서히 사라짐')gone=over;
  else if(o.ending==='중심으로 수축'&&over){const left=1-over,scale=left*(2-left);placed=Object.create(p);placed.scale*=scale;placed.cs*=scale;placed.sn*=scale;}
  const width=role==='ring'?320:256,height=role==='ring'&&ctx.params.viewElevation!==undefined?320:
    role==='smoke'&&ctx.params.variant===3?256:192;
  const x=tableOf({width,height,time,length:ctx.duration,seed:o.patternSeed??ctx.seed,o,...(role==='beam'?{tones:tonesOf(o.color,o.coreColor)}:{}),loop:GOES_ON.has(role)&&(!o.ending||o.ending==='기본'),gone});
  kinds[role][ctx.params.variant](x);
  x.b.develop();x.after?.();
  wearAway(x,gone);
  layDown(placed,x.f,o.opacity);
}

/** One picture of one of the four pieces of the first Studio. `o.palette` holds nine colours, dark to white. */
export function drawBasicPiece(p,time,ctx,piece){
  const o=ctx.params.material,[width,height]=PIECES[piece],x=tableOf({width,height,time,length:ctx.duration,seed:ctx.seed,o,loop:piece==='fireball',tones:o.palette.map(parse)});
  x.soot=sootOf(o.palette);pieces[piece](x);
  x.b.develop();
  layDown(p,x.f,o.opacity);
}
