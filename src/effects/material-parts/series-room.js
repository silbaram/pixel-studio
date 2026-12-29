// Logical margins for alternative drawings. The source anchors stay fixed as controls change.
// This function is also embedded in the portable artwork by the packer.
export function seriesRoom(id,o,d){
  const more=k=>Math.max(0,Math.ceil((o[k]??d[k])-d[k]));
  let left=0,top=0,right=0,bottom=0;
  if(d.height)top=more('height');
  if(d.reach)right=more('reach');
  if(id==='spiral-missile')bottom=Math.max(0,Math.ceil(d.height-o.height));
  if(id==='copper-tracer')left=more('length');
  if(id==='layered-crescent'||id==='recoiling-arc'){
    left=right=more('radius');
    top=bottom=Math.ceil(left*.7);
  }
  if(d.aim!==undefined&&o.aim!==d.aim){
    const reach=id==='cleaved-star'?118:84;
    // Move the crop to the impact centre for reverse and vertical strikes.
    left=reach+24;
    right=reach-24;
    top+=reach;
    bottom=reach;
  }
  return {left,top,right,bottom};
}
