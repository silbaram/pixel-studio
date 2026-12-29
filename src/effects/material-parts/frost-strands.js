// The gust of the frost breath with strands that have an edge, a lit upper side
// and a shaded lower one. Exported with the complete effect as text, so it only
// uses its arguments. Where the cold air is, how it moves and how it thins out
// comes from the original's own density. Only the step of the palette and the
// opacity that a density gets are new.
export function createFrostStrands(tileFbm,clamp){
  // Computed as the original does, 0 outside the cone.
  const density=(x,y,t,{seed,spread})=>{
    const u=x/170,half=2.5+x*(Math.tan(spread)*1.08),middle=7*u*u,v=(y-middle)/half;
    if(v*v>=1||u>=1)return 0;
    const n=tileFbm(x*.055-t/1.2*10,(y-middle)*.15+7,10,0,seed,2),edge=(1-v*v)*(u<.08?u/.08:1)*(1-u)**.8;
    return clamp(.5+n*1.3+(1-Math.abs(v))*.35*(1-u)**1.5)*edge;
  };
  return {density,cell(x,y,t,o){
    const d=density(x,y,t,o);
    // Denser below than above on the upper side of a strand, the other way under it.
    const side=density(x,y+1.6,t,o)-density(x,y-1.6,t,o);
    // The outermost cells stay blue all round, so a strand never opens into a
    // bright ground. Towards the end the steps follow the thinner air a little.
    const tone=(d+side*(side>0?clamp((d-.14)/.24):1))*(1-x/170)**-.3;
    const step=tone>1.12?7:tone>.92?6:tone>.72?5:tone>.46?4:tone>.23?3:2;
    // A little denser near the mouth, and the original's own opacity at the end.
    const body=1-x/170;
    return [step,Math.min(.78+.06*body,d*(.95+.15*body))*clamp((d-.08)/(.3-.12*body))];
  }};
}
// The four lights that cover the strands, with their colour, strength and place.
// Only their reach changes: the two beams along the gust and the glow of the mouth.
export const frostLight=Object.freeze({beam:16,end:Object.freeze([108,5.4]),core:5,mouth:19,heart:8});
