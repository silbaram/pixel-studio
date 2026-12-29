import {getMaterial} from '../src/effects/material-parts/catalog.js';
import {materialSources} from '../src/effects/material-parts/index.js';
import {newBundle,newMaterialLayer,createBundlePlayer} from '../src/effects/material-parts/bundle.js';
import {setEdition} from '../src/effects/material-parts/editions.js';
import {defaultEdition} from '../src/effects/material-parts/defaults.js';
import {composite} from '../upstream/src/core/fx.js';

// Independent native frame for the browser checks. Never mount a second
// canvas in Studio or change any saved selection to get the reference.
export function reference(id,group,light,at,graded){
  const part=getMaterial(id);
  const source=materialSources.find(s=>s.id===part.source);
  const layers=group?source.parts.map(p=>newMaterialLayer(source.id+'#'+p.key)):[newMaterialLayer(id)];
  // In the whole effect the neighbours start with their confirmed versions. The material itself is the one without.
  if(group)for(const row of layers)if(row.id!==id)setEdition(row,defaultEdition(row.id));
  if(!graded)delete layers.find(row=>row.id===id).quality;
  const player=createBundlePlayer({...newBundle(),timing:group?'original':'active',layers});
  const frame=player.render(group?at+part.first:at);
  const {w,h,left,top}=player.view;
  const image=new ImageData(frame.w,frame.h);
  composite(frame,image.data,light?0xe3dcd8:0x221710);
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  canvas.getContext('2d').putImageData(image,-left,-top);
  return {url:canvas.toDataURL(),w,h};
}
