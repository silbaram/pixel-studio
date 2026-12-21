// Same four backgrounds and RGB legend across the smoke and ice studies.
export function studyBackgrounds(width,height,ground){
  // Crop of the 480 x 216 combat practice field, centred on the actor's feet.
  const arena=Uint32Array.from({length:width*height},(_,i)=>{
    const x=i%width+Math.floor((480-width)/2),y=Math.floor(i/width)+176-ground;
    if(y<103)return 0x362318;
    const line=y>=112&&((y-112)%20===0||x%48===24*(1-Math.floor((y-112)/20)%2));
    return line?0x504430:0x433422;
  });
  return {dark:0x221710,gray:0x808080,bright:0xe3dcd8,arena};
}

// Measure the final RGB image including the chosen background. The second
// count is a sensitivity check, not a threshold for human perception.
export function compareRGB(a,b,mask){
  let changed=0,large=0;
  for(let i=0;i<a.length;i+=4){
    const delta=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));
    if(delta)changed++;
    if(delta>=8)large++;
    if(mask){
      mask[i]=delta>=8?189:delta?85:16;
      mask[i+1]=delta>=8?246:delta?119:23;
      mask[i+2]=delta>=8?126:delta?160:34;
      mask[i+3]=255;
    }
  }
  return {changed,large};
}
