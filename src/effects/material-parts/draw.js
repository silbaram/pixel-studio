import {paintFrame} from '../../core/composition.js';
import {createPart,materialFrame,materialSources} from './index.js';
import {getMaterial} from './catalog.js';
import {partRenderBounds} from './render-bounds.js';
import {enhance,qualityStyle,validateQuality} from './quality.js';

const lengths=new Map(materialSources.map(({id,meta})=>[id,Math.ceil(meta.fps*meta.duration-1e-9)]));

// Share the library's native simulation and coordinate system, including
// dither thresholds. A seek must give the same result after a reverse scrub.
export function drawMaterial(p,t,ctx){
  const {settings:s,source,key,first,count}=ctx.params;
  if(!Number.isInteger(first)||first<0||!Number.isInteger(count)||count<1||first+count>(lengths.get(source)??0))
    throw Error('Invalid material frame range');
  const sample=Math.floor(t*30*s.speed+1e-8);
  if(!s.repeat&&sample>=count)return;
  const frame=first+sample%count;
  const id=source+'#'+key;
  const quality=Object.hasOwn(s,'quality')&&validateQuality(id,s.quality);
  const stylePass=quality&&qualityStyle(source,[{id,quality}]);
  const player=createPart(source,key,{seed:s.seed,palette:s.palette,stylePass});
  const part=getMaterial(id);
  const buffer=materialFrame(source,partRenderBounds(part));
  for(let i=0;i<frame;i++)player.update(1/30);
  player.draw(buffer);
  if(quality&&!stylePass)enhance(buffer,part,frame,quality);
  tint(buffer,s);
  paintFrame(p,buffer);
}

function tint(buffer,s){
  // Some passes use hard-coded colors or only additive light. Tint both
  // planes after the draw, leaving the default colors bit-exact.
  const rgb=parseInt(s.color.slice(1),16),tint=rgb!==0xffffff;
  if(!tint&&s.opacity===1)return;
  const red=rgb>>16,green=(rgb>>8)&255,blue=rgb&255;
  const shade=(v,k)=>{
    const a=v&255,b=(v>>8)&255,c=(v>>16)&255;
    const light=Math.max(a,b,c)/255;
    return Math.round((tint?red*light:a)*k)|(Math.round((tint?green*light:b)*k)<<8)|
      (Math.round((tint?blue*light:c)*k)<<16);
  };
  const {color,light}=buffer;
  for(let i=0;i<color.length;i++){
    if(color[i])color[i]=s.opacity?(Math.round((color[i]>>>24)*s.opacity)<<24)|shade(color[i],1):0;
    if(light[i])light[i]=s.opacity?(light[i]&0xff000000)|shade(light[i],s.opacity):0;
  }
}
