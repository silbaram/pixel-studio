import {zipBlob} from '../../studio/export/download.js'
import {crop} from '../remaining-review/staging.js'
import {W,H} from './ink.js'
import {arena} from './arena.js'
import {createSkill,renderArenaTile} from './render.js'

const ground=arena()
const spans=new Uint32Array(2*W*H)
function scene(skill,n){
  const f=renderArenaTile(skill,n,ground)
  const {pixels}=f,yMax=f.y+f.h
  // Store runs over the immutable backdrop. Hidden sky and trailing silence cost no frame buffers.
  let k=0
  for(let y=f.y;y<yMax;y++){
    const start=y*W+f.x,pos=(y-f.y)*f.w
    let x=0
    while(x<f.w){
      if(pixels[pos+x]===ground[start+x]){x++;continue}
      const left=x
      while(x<f.w&&pixels[pos+x]!==ground[start+x])x++
      spans[k++]=start+left
      spans[k++]=x-left
      spans.set(pixels.subarray(pos+left,pos+x),k)
      k+=x-left
    }
  }
  const data=spans.slice(0,k)
  return {data,box:[f.x,f.y,f.x+f.w,yMax]}
}
async function exportPasses(skill,settings){
  const files={'source.signature.json':JSON.stringify(settings,null,2)}
  const canvas=new OffscreenCanvas(1,1),ctx=canvas.getContext('2d')
  const info={fps:30,width:W,height:H,origin:skill.origin,target:skill.target,hits:skill.hits,
    order:['back','actor','front','light'],light:'add RGB',frames:[]}
  for(let n=0;n<skill.frames;n++){
    const pair=skill.halves(n),row={frame:n,pose:pair.pose}
    for(const side of ['back','front','light']){
      const light=side==='light',f=pair[light?'front':side]
      const color=light?f.light:f.color
      if(!color.some(Boolean))continue
      const tile=crop({w:W,h:H,color,light:color})
      if(light)for(let i=0;i<tile.color.length;i++)if(tile.color[i])tile.color[i]|=0xff000000
      canvas.width=tile.w
      canvas.height=tile.h
      ctx.putImageData(new ImageData(new Uint8ClampedArray(tile.color.buffer),tile.w,tile.h),0,0)
      const file=side+'/'+String(n).padStart(3,'0')+'.png'
      row[side]={file,x:tile.x,y:tile.y}
      files[file]=await canvas.convertToBlob()
    }
    info.frames.push(row)
    if(n%4===0)postMessage({progress:n+1})
  }
  files['frames.json']=JSON.stringify(info,null,2)
  postMessage({zip:await zipBlob(files)})
}
self.onmessage=async({data:{settings,reference,save}})=>{
  try{
    const skill=createSkill(settings,reference)
    if(save)return await exportPasses(skill,settings)
    for(let n=0;n<skill.frames;n++){
      const {data,box}=scene(skill,n)
      postMessage({n,data,box},[data.buffer])
    }
    postMessage({done:true})
  }catch(e){postMessage({error:e.message})}
}
