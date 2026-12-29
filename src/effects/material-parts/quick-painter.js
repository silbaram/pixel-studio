// The painter's own operations once more, for a source whose picture takes longer than the
// frame it is shown for. Every cell gets the same numbers in the same order, so both planes
// are the same to the last bit. Only the work is less: a round shape visits the cells of a row
// that can be inside of it instead of its whole box, the place of the effect is read once for a
// shape and not for every cell, and the cells go straight into the frame.
//
// Only an upright painter of the common size is drawn like this, and only while the operations
// a shape ends up in are the painter's own. Everything else gets the operation from before.
import {Painter} from '../../../upstream/src/core/painter.js';

const {shade,disc,circle,ring,glow}=Painter.prototype;
const {floor,ceil,min,max,sqrt,atan2}=Math;
// The thresholds of put() in the painter.
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16);
// A style can take over an operation of its pass. It then stands on the pass itself.
const direct=(p,...names)=>p.sn===0&&p.cs===1&&p.fx===1&&!names.some(name=>Object.hasOwn(p,name));
const call=(v,d,angle)=>typeof v==='function'?v(d,angle):v;
// A shader inside the callback of another one clears what that one has set, as in the painter.
const OUT={c:0,a:1,l:0,k:0};

// put(), add() and blendPx() for a cell `i` that is inside of the frame. `a` and `k` have the
// fade of the painter in them.
function dither(C,i,sx,sy,c,a){
  if(a<1&&a<=BAYER[((sy&3)<<2)|(sx&3)])return;
  C[i]=c;
}
function lighten(L,i,c,k){
  const d=L[i];
  const r=min(255,(d&255)+(c&255)*k)|0,g=min(255,(d>>>8&255)+(c>>>8&255)*k)|0,b=min(255,(d>>>16&255)+(c>>>16&255)*k)|0;
  L[i]=255<<24|b<<16|g<<8|r;
}
function mingle(C,i,c,a){
  const d=C[i];
  // Over nothing the colour stays as it is.
  if(!d&&a>0){C[i]=(a*255&255)<<24|c&0xffffff;return;}
  const da=(d>>>24)/255,oa=a+da*(1-a),k=a/oa,rest=1-k;
  C[i]=(oa*255&255)<<24|((c>>>16&255)*k+(d>>>16&255)*rest&255)<<16|((c>>>8&255)*k+(d>>>8&255)*rest&255)<<8|(c&255)*k+(d&255)*rest&255;
}

// The two operations drawings call for every cell of their own shapes.
export const cells={
  blendPx(p,sx,sy,c,a){
    a*=p.fade;
    if(!c||a<=.004)return;
    const x=sx-p.ox,y=sy-p.oy,w=p.w;
    if(!(x<0||y<0||x>=w||y>=p.h))mingle(p.C,y*w+x,c,a);
  },
  add(p,sx,sy,c,k=1){
    k*=p.fade*p.lightK;
    if(k<=.004)return;
    const x=sx-p.ox,y=sy-p.oy,w=p.w;
    if(!(x<0||y<0||x>=w||y>=p.h))lighten(p.L,y*w+x,c,k);
  }
};
export const quick={
  shade(x0,y0,x1,y1,fn){
    if(!direct(this,'put','add','each'))return shade.call(this,x0,y0,x1,y1,fn);
    const {tx,ty,ox,oy,w,h,C,L,fade}=this,bright=fade*this.lightK,o=OUT;
    const left=max(floor(min(tx+x0,tx+x1)),ox),right=min(ceil(max(tx+x0,tx+x1)),ox+w-1);
    const top=max(floor(min(ty+y0,ty+y1)),oy),bottom=min(ceil(max(ty+y0,ty+y1)),oy+h-1);
    for(let sy=top;sy<=bottom;sy++){
      const y=sy+.5-ty;
      for(let sx=left,i=(sy-oy)*w+left-ox;sx<=right;sx++,i++){
        o.c=0;o.a=1;o.l=0;o.k=0;
        const c=fn(sx+.5-tx,y,o)||o.c;
        if(c)dither(C,i,sx,sy,c,o.a*fade);
        if(o.k>0){
          const k=o.k*bright;
          if(!(k<=.004))lighten(L,i,o.l||c,k);
        }
      }
    }
  },
  disc(cx,cy,r,c,a){
    if(!(r>=.5)||!direct(this,'blendPx','each'))return disc.call(this,cx,cy,r,c,a);
    const plain=typeof c!=='function'&&typeof a!=='function',{C,fade}=this;
    if(plain&&(!c||a*fade<=.004))return;
    rows(this,cx,cy,r,0,(i,sx,sy,dx,dy,d2)=>{
      if(plain)return mingle(C,i,c,a*fade);
      const d=sqrt(d2)/r,angle=atan2(dy,dx),tone=call(c,d,angle),own=call(a,d,angle)*fade;
      if(tone&&!(own<=.004))mingle(C,i,tone,own);
    });
  },
  circle(cx,cy,r,c,a=1){
    if(!(r>=.6)||!direct(this,'put','shade','each'))return circle.call(this,cx,cy,r,c,a);
    const plain=typeof c!=='function'&&typeof a!=='function',{C,fade}=this;
    if(plain&&!c)return;
    rows(this,cx,cy,r,0,(i,sx,sy,dx,dy,d2)=>{
      if(plain)return dither(C,i,sx,sy,c,a*fade);
      const d=sqrt(d2)/r,angle=atan2(dy,dx),tone=call(c,d,angle),own=call(a,d,angle);
      if(tone)dither(C,i,sx,sy,tone,own*fade);
    });
  },
  ring(cx,cy,r,w,c,a=1){
    if(!(r>0)||!direct(this,'put','shade','each'))return ring.call(this,cx,cy,r,w,c,a);
    const inner=max(0,r-w),{C,fade}=this;
    rows(this,cx,cy,r,inner,(i,sx,sy,dx,dy,d2)=>{
      const v=w>0?(sqrt(d2)-inner)/(r-inner||1):1,angle=atan2(dy,dx),tone=call(c,v,angle),own=call(a,v,angle);
      if(tone)dither(C,i,sx,sy,tone,own*fade);
    });
  },
  glow(x,y,r,c,k=.5){
    if(r<1||k<=.004)return;
    if(Object.hasOwn(this,'add'))return glow.call(this,x,y,r,c,k);
    const cx=this.toX(x,y),cy=this.toY(x,y),{ox,oy,w,h,L}=this,bright=this.fade*this.lightK;
    const top=max(floor(cy-r),oy),bottom=min(ceil(cy+r),oy+h-1);
    for(let sy=top;sy<=bottom;sy++){
      const dy=(sy+.5-cy)/r,q=dy*dy;
      if(q>=1)continue;
      const half=r*sqrt(1-q)+1;
      for(let sx=max(floor(cx-r),floor(cx-half),ox),end=min(ceil(cx+r),ceil(cx+half),ox+w-1),i=(sy-oy)*w+sx-ox;sx<=end;sx++,i++){
        const dx=(sx+.5-cx)/r,d=dx*dx+q;
        if(d>=1)continue;
        const f=1-sqrt(d),own=f*f*k*bright;
        if(!(own<=.004))lighten(L,i,c,own);
      }
    }
  }
};
// The cells between two circles around one middle, as each() and the test of a shape find them.
// A row starts a cell early and ends one late, and the test itself decides.
function rows({tx,ty,ox,oy,w,h},cx,cy,r,inner,cell){
  const left=max(floor(tx+(cx-r)),ox),right=min(ceil(tx+(cx+r)),ox+w-1),rr=r*r,ii=inner*inner;
  for(let sy=max(floor(ty+(cy-r)),oy),bottom=min(ceil(ty+(cy+r)),oy+h-1);sy<=bottom;sy++){
    const dy=sy+.5-ty-cy,q=dy*dy;
    if(q>rr)continue;
    const mid=tx+cx-.5,half=sqrt(rr-q)+1,hole=q<ii?sqrt(ii-q)-1:0;
    const from=max(left,floor(mid-half)),to=min(right,ceil(mid+half)),row=(sy-oy)*w-ox;
    // Where the hole begins and ends in this row, if there is one.
    const a=hole>0?ceil(mid-hole):to+1,b=hole>0?floor(mid+hole):to;
    for(let sx=from;sx<=to;sx++){
      if(sx===a&&b>a)sx=b;
      const dx=sx+.5-tx-cx,d2=dx*dx+q;
      if(d2>rr||d2<ii)continue;
      cell(row+sx,sx,sy,dx,dy,d2);
    }
  }
}
