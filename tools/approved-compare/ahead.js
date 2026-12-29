// The next pictures of the comparison that is playing, drawn by a worker while the page shows
// the ones before. A picture now and then takes longer than it is shown for, and used to hold
// up the page until the clock had left out the one after it.
//
// Both sides of a picture come and go together, and no more than MOST pictures are there at a
// time. Eight are a quarter of a second: about one lap of the storm in eight has a picture that
// takes that long. Nothing waits for the worker to load: until it is two pictures ahead the
// page draws by itself as it always did, and so it does if there is no worker at all.
export const MOST=8;
// A picture may come this many late and is still shown, one with every refresh of the screen.
export const LATE=2;
// What the worker is drawing and what waits for it. More would only delay a change.
const BUSY=2;
// The first pictures of a new worker take three or four times as long as the later ones. It
// begins this far ahead of a page that is drawing by itself.
const START=4;
// The page helps itself after this many ms without a picture.
const PATIENCE=250;
// A worker holds all effects once more. It goes this long after the comparison was closed, and
// the next one that is opened starts another.
const REST=20000;

export function createAhead(load=()=>new Worker(new URL('./ahead-worker.js',import.meta.url),{type:'module'}),clock=()=>performance.now()){
  // `run` counts what is on show: an answer to an earlier one is dropped.
  let worker=null,gone=false,run=0,job=null,leads=false,since=0,want=[],at=0,reach=0,rest;
  const held=new Map(),asked=new Set();
  const nth=i=>(at+i)%job.frames,far=n=>(n-at+job.frames)%job.frames,near=n=>far(n)>0&&far(n)<=reach;
  function start(){
    clearTimeout(rest);
    if(worker||gone)return;
    try{
      worker=load();
      worker.onmessage=({data})=>{
        if(data.run!==run||!job)return;
        // The page draws that picture itself, and says what is wrong with it.
        if(data.error){job=null;leads=false;held.clear();return;}
        asked.delete(data.n);
        if(near(data.n))held.set(data.n,data.pair);
        ask();
      };
      worker.onerror=event=>{event.preventDefault?.();worker?.terminate();worker=null;gone=true;job=null;leads=false;held.clear();};
    }catch{gone=true;}
  }
  function ask(){
    for(const n of want){
      if(asked.size>=BUSY)break;
      if(held.has(n)||asked.has(n))continue;
      asked.add(n);
      worker.postMessage({run,n});
    }
  }
  return {
    start,
    get leads(){return leads;},
    get ready(){return [...held.keys()];},
    // What the next pictures are of: {id,seed,solo,background,light,frames}. Nothing with null.
    open(next){
      if(next)start();
      else{clearTimeout(rest);rest=setTimeout(()=>{worker?.terminate();worker=null;},REST);rest.unref?.();}
      run++;job=worker&&next;leads=false;since=0;want=[];held.clear();asked.clear();
      worker?.postMessage({run,job});
    },
    // Picture `n` is on show, and the clock is `behind` pictures further. With `still` it is
    // not running.
    aim(n,behind=0,still=false){
      if(!job)return;
      at=n;
      let from=1;
      // What cannot come in time any more is not drawn.
      if(behind>LATE)from=behind+1;
      else if(!leads&&!still){
        const known=[...held.keys(),...asked].map(far).filter(i=>i>0&&i<=START+MOST);
        from=known.length?Math.min(...known):START;
      }
      reach=from+MOST-1;
      want=[...new Set(Array.from({length:MOST},(_,i)=>nth(from+i)))];
      for(const k of held.keys())if(!near(k))held.delete(k);
      ask();
    },
    // How many pictures to go on now, of those `behind` is made of. 0: the next is on its
    // way. -1: the page has to draw.
    next(n,behind){
      if(!job)return -1;
      at=n;
      const has=i=>held.has(nth(i));
      leads||=has(1)&&has(2);
      if(!leads)return -1;
      const first=Math.max(1,behind-LATE);
      let step=0,coming=false;
      for(let i=first;i<=behind&&!step;i++){if(has(i))step=i;coming||=asked.has(nth(i));}
      for(let i=first-1;i>0&&!step;i--)if(has(i))step=i;
      since=step?0:since||clock();
      if(step)return step;
      if(coming&&clock()-since<PATIENCE)return 0;
      since=0;leads=false;
      return -1;
    },
    take(n){
      const pair=held.get(n);
      held.delete(n);
      return pair;
    }
  };
}
export const ahead=createAhead();
// A link to one comparison opens it at once. The page imports this file before all others, so
// the worker starts when the files have come and before the page works on them. Any earlier
// both would load at the same time, and the first picture come later.
if(globalThis.document&&new URLSearchParams(location.search).has('id'))ahead.start();
