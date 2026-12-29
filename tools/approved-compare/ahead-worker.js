// Draws the pictures ahead.js asks for, with the same code as the page.
import {entries,createPair} from './catalog.js';

let run=0,job=null,draw=null,work=Promise.resolve();
async function answer({data}){
  if('job' in data){
    ({run,job}=data);draw=null;
    if(!job)return;
    try{
      draw=createPair(entries.find(e=>e.id===job.id),job.seed,job.solo);
    }catch(error){self.postMessage({run,error:error?.message??String(error)});}
    return;
  }
  if(data.run!==run||!draw)return;
  try{
    const pair=draw(data.n,job.background,job.light);
    self.postMessage({run,n:data.n,pair},pair.sides.map(side=>side.pixels.buffer));
  }catch(error){self.postMessage({run,n:data.n,error:error?.message??String(error)});}
}
// One after the other, for a comparison can take a moment to load.
self.onmessage=message=>{work=work.then(()=>answer(message));};
