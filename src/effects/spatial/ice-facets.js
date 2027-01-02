export const icePalette=[0xff481919,0xff682322,0xff9a3f26,0xffd16b15,0xfff3b933,0xffffea58,0xffffffb1,0xffffffff];
export const fifthWave={lit:[2.6,4.4],inner:[1.85,3.5],far:[1.1,2.2],tip:true};

// Coordinates run from foot to tip (u) and across the long axis (s, px).
export function blade(ice,wave,u,s,l,r,ridge,length,jag,back,glint){
  const left=s+l,right=r-s,d=s-ridge;
  let tone;
  if(d<0){
    // Lit face: one plane that brightens toward the ridge. No separate edge
    // line, so the face never splits into parallel stripes.
    const k=left/Math.max(1,ridge+l);
    tone=k>.42?6:u>.3?5:4;
    if(u<.08)tone--;
  }else{
    // Shadow face: deep at the far edge, one step lighter beside the ridge.
    const k=d/Math.max(1,r-ridge);
    tone=right<1.1?1:k>.5?2:3;
    // Light returned through the root: one sliver parallel to the far edge.
    if(length>26&&u>.06&&u<.34&&right>1.2&&right<2.3)tone=4;
  }
  if(d>=0&&d<.55&&u>=.12)tone=6;
  if(jag>=0&&Math.abs(u-jag)*length<.8&&d>.3)tone=5;
  if(u>.9)tone=d<.5?7:5;

  // The moving reflection crosses the lit face first, then the ridge and a
  // shorter, dimmer section on the far face.
  if(glint>=0){
    const inner=wave.inner&&d>=.53&&d/Math.max(1,r-ridge)<=.5;
    const delay=d<-.53?0:d<.53||inner?.055:.14;
    const dist=Math.abs((u-glint+delay)*length+.46*d);
    // The lit face is already pale near the ridge, so the white core is
    // taller than in the third paint to stay visible against it.
    const [litCore,litBand]=wave.lit,[farCore,farBand]=wave.far;
    if(d<.53&&dist<litBand)tone=dist<litCore?7:Math.max(tone,6);
    else if(inner&&dist<wave.inner[1])tone=dist<wave.inner[0]?7:Math.max(tone,6);
    else if(d>=.53&&right>.7&&dist<farBand)tone=Math.max(tone,dist<farCore?6:5);
    if(wave.tip&&d<.53&&u>.8&&glint>.8)tone=7;
  }
  return ice[Math.max(0,tone-back)];
}
