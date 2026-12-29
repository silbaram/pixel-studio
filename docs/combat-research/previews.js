import {pair} from '../../tools/material-research/combat-pair.js';
import {third} from '../../tools/material-research/combat-third.js';
import {renderer} from './combat-render.js';

// Use the same inputs as the linked frame. The first pane of the 1–2
// comparison reproduces the original study, the others show the right pane.
for(const link of document.querySelectorAll('.preview')){
  const url=new URL(link.href);
  const {frame,...options}=Object.fromEntries(url.searchParams);
  for(const key of ['seed','angle','life','rate'])if(key in options)options[key]=Number(options[key]);
  if('wall' in options)options.wall=options.wall==='1';
  const study=url.pathname.endsWith('combat-third.html')?third(options):pair(options);
  const side=url.pathname.endsWith('combat-lab.html')?0:1;
  const canvas=link.querySelector('canvas');
  canvas.getContext('2d').putImageData(renderer(study)(Number(frame))[side].image,0,0);
  canvas.hidden=false;
}
