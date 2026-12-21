import {frameToRGBA} from '../../../src/core/runtime.js';
import {encodeAtlasPng} from '../../../src/core/png.js';
import {zipBlob} from '../../../studio/export/download.js';
import {width,height} from '../../style-scenes/brush.js';
import {fps,standalone} from './forms.js';
import {render} from './render.js';

// Standalone samples use the local pivot and no travel, contact or damage
// events. Keep additive light separate, including for black backgrounds.
export function sheets(shape,material,seed){
  const {frames,pivot,loop}=standalone(shape,material,seed,0);
  const columns=6,rows=Math.ceil(frames/columns);
  const sheet=()=>({width:columns*width,height:rows*height,rgba:new Uint8ClampedArray(columns*width*rows*height*4)});
  const color=sheet(),light=sheet();
  for(let i=0;i<frames;i++){
    const frame=render(standalone(shape,material,seed,i));
    for(const [atlas,rgba] of [[color,frameToRGBA(frame,'color')],[light,frameToRGBA(frame,'light','#000000')]]){
      const left=i%columns*width,top=Math.floor(i/columns)*height;
      for(let y=0;y<height;y++)atlas.rgba.set(rgba.subarray(y*width*4,(y+1)*width*4),
        ((top+y)*atlas.width+left)*4);
    }
  }
  const metadata={schema:'pixel-studio/form-study@1',shape,material,seed,fps,loop,frames,
    width,height,columns,rows,pivot,events:[],planes:{'color.png':'source-over','light.png':'lighter'}};
  return {metadata,color,light};
}

export async function archive(shape,material,seed){
  const {metadata,color,light}=sheets(shape,material,seed);
  return zipBlob({'sample.json':JSON.stringify(metadata,null,2),
    'color.png':await encodeAtlasPng(color),'light.png':await encodeAtlasPng(light)});
}
