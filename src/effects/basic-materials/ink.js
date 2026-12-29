// The colours of the redrawn basic materials. A person picks one or two; the steps from shade to light are made from them the way the
// palettes of style A go (docs/design-system/SUMMARY.md): shade turns to a neighbouring cooler hue and never to grey, light turns to the
// hue that is brightest beside it, and white is only the last step.
import {BRUSHES} from '../assembly/generated/kit.js';

const {clamp,mix}=BRUSHES,{round,max,min}=Math;
export const STEPS=9,OWN=4;
const channel=(c,s)=>c>>>s&255;
const pack=([r,g,b])=>(0xff000000|round(clamp(b)*255)<<16|round(clamp(g)*255)<<8|round(clamp(r)*255))>>>0;
export const parse=text=>{const v=parseInt(text.slice(1),16);return (0xff000000|(v&255)<<16|v&0xff00|v>>16)>>>0;};
export const blend=(a,b,k)=>[0,8,16].reduce((n,s)=>n|round(mix(channel(a,s),channel(b,s),k))<<s,0xff000000)>>>0;
export const lampOf=c=>[channel(c,0),channel(c,8),channel(c,16)];

function toHsl(c){
  const r=channel(c,0)/255,g=channel(c,8)/255,b=channel(c,16)/255,hi=max(r,g,b),lo=min(r,g,b),d=hi-lo,l=(hi+lo)/2;
  if(!d)return [0,0,l];
  const h=hi===r?((g-b)/d+6)%6:hi===g?(b-r)/d+2:(r-g)/d+4;
  return [h*60,d/(1-Math.abs(2*l-1)),l];
}
function fromHsl(h,s,l){
  const a=s*min(l,1-l),f=n=>{const k=(n+((h%360)+360)%360/30)%12;return l-a*max(-1,min(k-3,9-k,1));};
  return pack([f(0),f(8),f(4)]);
}
// Where the shade and the light of a hue go: [hue, hue of its shade, hue of its light].
const WAYS=[[0,-24,40],[20,-10,50],[40,8,53],[55,24,57],[90,140,66],[130,166,92],[170,206,174],[200,238,186],[225,250,190],[265,254,300],[300,268,322],[335,296,352],[360,336,400]];
const way=h=>{const i=max(1,WAYS.findIndex(w=>h<=w[0])),[a,A,Z]=WAYS[i-1],[b,B,Y]=WAYS[i],k=(h-a)/(b-a);return [mix(A,B,k),mix(Z,Y,k)];};
const DARK=[[.8,.27,.86],[.58,.45,.95],[.34,.64,1],[.14,.83,1]],LIGHT=[[.5,.22],[.82,.46],[.96,.76]];

const cache=new Map();
/** Nine steps, dark to white. The fifth is the chosen colour itself. An accent that is not plain white takes over the bright end. */
export function tonesOf(color,accent='#ffffff'){
  const key=color+accent;let list=cache.get(key);if(list)return list;
  const c=parse(color),[h,s,l]=toHsl(c),[shade,light]=way(h),grey=clamp(1-s/.18),rich=mix(.62,1,s*(1-Math.abs(2*l-1))),hot=accent.toLowerCase()!=='#ffffff'?parse(accent):0;
  const down=DARK.map(([turn,dim,keep])=>blend(fromHsl(mix(h,shade,turn),s*keep*rich,l*dim),fromHsl(250,.26,l*dim),grey));
  // a colour that is nearly white already still needs a lit side
  const top=max(.95,l),up=LIGHT.map(([turn,k])=>fromHsl(mix(h,light,turn),mix(s,1,.35*(1-grey)),mix(l,top,k)));
  if(hot)[.34,.7,1].forEach((k,i)=>{up[i]=blend(up[i],hot,k);});
  list=[...down,c,...up,hot?blend(hot,0xffffffff,.62):0xffffffff];
  if(cache.size>64)cache.delete(cache.keys().next().value);
  cache.set(key,list);
  return list;
}
/**
 * Eight steps of smoke, from its cold shade to its lit top. The sixth is the chosen colour; what is lit goes to the accent with the warm
 * tint that the smoke of the basic materials has always had, and the shade goes to a cold violet and never to grey.
 */
export function smokeTones(color,accent='#ffffff'){
  const c=parse(color),a=parse(accent),dim=k=>blend(0xff000000,c,k),cold=(k,shade,m)=>blend(dim(k),parse(shade),m);
  const low=cold(.74,'#765986',.42);
  return [cold(.23,'#312c49',.55),cold(.35,'#413b5e',.55),cold(.47,'#514474',.54),low,blend(low,c,.55),c,
    blend(c,blend(a,parse('#ffb685'),.44),.5),blend(c,blend(a,parse('#ffd795'),.4),.9)];
}
