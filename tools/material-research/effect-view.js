// Orthographic elevation about the ground's X axis. All distances use
// the same world pixel. Height is positive up, depth positive toward us.
export function effectView(angle){
  if(!Number.isFinite(angle)||angle<0||angle>90)throw RangeError('Invalid view elevation');
  const tilt=angle*Math.PI/180;
  const c=angle===90?0:Math.cos(tilt),s=Math.sin(tilt);
  const y=(height,z)=>s*z-c*height;
  const near=(height,z)=>c*z+s*height;
  return {
    angle,y,near,
    ground:z=>s*z,
    project:(x,height,z)=>[x,y(height,z),near(height,z)]
  };
}
