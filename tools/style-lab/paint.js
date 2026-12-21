// Local, reusable role map. Low byte = ink role, high byte = coverage.
// Keep the strongest coverage, then take the frontmost role on ties.
// Layers are still blended by the Studio painter.
export function makeSurface({left,top,width,height,step}) {
  const w=width/step,h=height/step;
  const cells=new Uint16Array(w*h);
  const roles={edge:1,shade:2,base:3,mid:4,lit:5,hot:6,spark:7};
  function set(x,y,tone,alpha=1){
    if(x<1||x>=w-1||y<1||y>=h-1)throw Error('Drawing exceeds study margin');
    const coverage=Math.round(alpha*255);
    const i=y*w+x;
    // A fading ember crossing an opaque surface must never punch a hole in it.
    if(coverage>0&&coverage>=(cells[i]>>>8))cells[i]=(coverage<<8)|tone;
  }
  const ix=x=>Math.floor((x-left)/step);
  const iy=y=>Math.floor((y-top)/step);
  function dot(x,y,tone,alpha){
    set(ix(x),iy(y),tone,alpha);
  }
  function line(x,y,x1,y1,tone,alpha){
    const a=ix(x),b=iy(y),dx=ix(x1)-a,dy=iy(y1)-b;
    const n=Math.max(1,Math.abs(dx),Math.abs(dy));
    for(let i=0;i<=n;i++)set(a+Math.round(dx*i/n),b+Math.round(dy*i/n),tone,alpha);
  }
  function fill(x0,y0,x1,y1,at){
    const endX=ix(x1),endY=iy(y1);
    for(let y=iy(y0);y<=endY;y++)for(let x=ix(x0);x<=endX;x++){
      const tone=at(left+(x+.5)*step,top+(y+.5)*step);
      if(tone)set(x,y,tone);
    }
  }
  // Facets have one shared vertex list so their edges stay closed on both grids.
  function poly(points,tone,alpha){
    const xs=points.map(p=>ix(p[0])),ys=points.map(p=>iy(p[1]));
    const n=points.length;
    for(let y=Math.min(...ys);y<=Math.max(...ys);y++){
      let lo=Infinity,hi=-Infinity;
      for(let i=0;i<n;i++){
        const j=(i+1)%n;
        if((ys[i]>y)===(ys[j]>y))continue;
        const x=xs[i]+(xs[j]-xs[i])*(y-ys[i])/(ys[j]-ys[i]);
        lo=Math.min(lo,x);hi=Math.max(hi,x);
      }
      for(let x=Math.round(lo);x<=Math.round(hi);x++)set(x,y,tone,alpha);
    }
    for(let i=0;i<n;i++)line(...points[i],...points[(i+1)%n],tone,alpha);
  }
  function star(x,y,r,alpha=1){
    line(x-r,y,x+r,y,roles.lit,alpha);
    line(x,y-r,x,y+r,roles.lit,alpha);
    dot(x,y,roles.spark,alpha);
  }
  function paint(p,shader){
    p.each(left,top,left+width,top+height,(x,y,sx,sy)=>{
      const u=ix(x),v=iy(y);
      if(u<0||v<0||u>=w||v>=h)return;
      shader(p,cells,v*w+u,w,sx,sy,x,y);
    });
  }
  return {clear:()=>cells.fill(0),roles,dot,line,fill,poly,star,paint};
}

// Keep continuous coverage for the last embers and frost. The additive bands
// are confined to the outside of the body so they never bleach its facets.
export function detailedInk(palette,light) {
  return (p,cells,i,w,sx,sy,x,y)=>{
    const value=cells[i];
    if(value){
      p.blendPx(sx,sy,palette[value&255],(value>>>8)/255);
    }else if(light){
      const d2=(x*x+y*y)/900;
      if(d2>=1)return;
      const band=light.band(1-d2);
      if(light.visible(band,sx,sy))p.add(sx,sy,palette[3],light.power[band]);
    }
  };
}

// Add a single outside contour around joined facets, not around each polygon.
export function flatInk(palette) {
  const solid=cell=>cell>=0x8000;
  return (p,cells,i,w,sx,sy)=>{
    if(solid(cells[i]))p.blendPx(sx,sy,palette[cells[i]&255],1);
    else if(solid(cells[i-1])||solid(cells[i+1])||solid(cells[i-w])||solid(cells[i+w]))
      p.blendPx(sx,sy,palette[0],1);
  };
}
