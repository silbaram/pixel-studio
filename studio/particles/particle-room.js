import {createRenderClient} from '../../src/core/worker-client.js';
import {joinedRoom,roomSources} from '../../src/core/stage-room.js';
import {FRAME_SCHEMA} from '../../src/core/frame-source.js';
import {josa} from '../josa.js';
import {roomBrief,roomLoss,roomWarning,waysOut} from './room-words.js';

// Asked for beside the preview that is playing, in a worker of its own, and once for each state of a layer.
let client=null;
const known=new Map();
export function particleRoom(document,options={}){
  if(document.schema===FRAME_SCHEMA)return Promise.resolve(joinedRoom(document));
  const key=JSON.stringify([document,options]);
  if(!known.has(key)){
    client??=createRenderClient();
    if(known.size>=32)known.delete(known.keys().next().value);
    const asked=client.particleRoom(document,options);
    known.set(key,asked);
    asked.catch(()=>known.delete(key));
  }
  return known.get(key);
}

/** The layers of a work that are in its files and can lose something, as `show` below takes them. The sheets themselves do not tell. */
export const layersOf=work=>roomSources(work).map(document=>[document,document.name]);

// A layer that cannot be asked does not silence the others.
const roomsOf=async(items,options)=>(await Promise.all(items.map(async([document,name])=>{
  try{return {room:await particleRoom(document,options),name};}catch{return {};}
}))).filter(({room})=>room?.cut);
/** What the layers of a file lose, one sentence for each that does. */
export const lossesOf=async items=>(await roomsOf(items)).map(({room,name})=>roomLoss(room,name));
/** A handoff that says so too. One that loses nothing stays as it is. */
export async function toldHandoff(handoff,items){
  const losses=await lossesOf(items);
  return losses.length?{...handoff,losses}:handoff;
}

// In a window with little room one line tells how much is lost, and the rest is opened. With `apply` the values that keep everything are buttons.
function briefly(node,apply){
  const details=document.createElement('details'),line=document.createElement('summary'),all=document.createElement('p'),ways=document.createElement('div');
  ways.className='room-ways';ways.setAttribute('role','group');ways.setAttribute('aria-label','모두 담기는 값');
  details.append(line,all);node.append(details,...(apply?[ways]:[]));
  let shown='';
  return (rooms,text,left)=>{
    node.hidden=!text;
    // Opened, it stays so while the values are tried out and nothing is lost for a while. Another window begins with it closed.
    if(left)details.open=false;
    if(text===shown)return;
    shown=text;line.textContent=roomBrief(rooms);all.textContent=text;
    if(!apply)return;
    ways.replaceChildren(...rooms.flatMap(waysOut).flatMap(({id,name,values})=>[
      Object.assign(document.createElement('span'),{textContent:(name?'「'+name+'」 ':'')+'하나만 바꾸면 모두 담깁니다'}),
      ...values.map(({key,value,label})=>Object.assign(document.createElement('button'),{type:'button',textContent:label,title:label+josa(label,'으로')+' 바꾸기',onclick:()=>apply(id,key,value)}))
    ]));
  };
}
/** Keeps what a place on the page says about the layers it is given. Values that are still being changed are waited for. */
export function bindParticleRoom(node,{words=roomWarning,brief=false,apply,...options}={}){
  let asked=0,timer=0;
  const write=brief?briefly(node,apply):(rooms,text)=>{if(node.textContent!==text)node.textContent=text;node.hidden=!text;};
  write([],'');
  // `items` are [document, name]; an empty name speaks of "this" layer.
  return function show(items){
    const turn=++asked;
    clearTimeout(timer);
    if(!items.length){write([],'',true);node.setAttribute('aria-busy','false');return;}
    // Until the answer is there the line is still about the values before.
    node.setAttribute('aria-busy','true');
    timer=setTimeout(async()=>{
      const lost=await roomsOf(items,options);
      if(turn!==asked)return;
      write(lost.map(({room})=>room),lost.map(({room,name})=>words(room,name)).join('\n'));
      node.setAttribute('aria-busy','false');
    },150);
  };
}
