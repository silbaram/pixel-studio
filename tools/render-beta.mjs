// Bake the new signature takes (never the reference tracks) for offline playback.
import {writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {scores, defaults} from './signature-skills/scores.js'
import {createSkill,renderArenaTile} from './signature-skills/render.js'
import {arena} from './signature-skills/arena.js'
import {W,H} from './signature-skills/ink.js'
import {encodePNG} from './png.mjs'

const save=(name,bytes)=>writeFileSync(new URL('../beta/art/'+name,import.meta.url),bytes)
const png=(name,w,h,p)=>save(name+'.png',encodePNG(w,h,new Uint8ClampedArray(p.buffer)))
const ground=arena(), tile=32, cols=64, capacity=cols*cols, side=cols*tile
png('arena',W,H,ground)

function scene(skill,n){
  const {x,y,w,h,pixels}=renderArenaTile(skill,n,ground)
  const p=ground.slice()
  for(let row=0;row<h;row++){
    p.set(pixels.subarray(row*w,(row+1)*w),(y+row)*W+x)
  }
  return p
}

function bake(id,still){
  const s=scores.find(s=>s.id===id), variants=[], frames=[], patches=new Map(), seen=new Map()
  const sheet=new Uint32Array(side*side), block=new Uint32Array(tile*tile)
  let pages=0
  function flush(rows){
    png(id+'-'+pages++,side,tile*Math.ceil(rows/cols),sheet)
    sheet.fill(0)
  }
  // A frame lists changed cells only. Store each distinct 32px tile once per skill.
  function pack(p){
    const map=[]
    for(let y=0;y<H;y+=tile)for(let x=0;x<W;x+=tile){
      let dirty=false
      for(let j=0;j<tile;j++)for(let i=0;i<tile;i++){
        const k=(y+j)*W+x+i
        block[j*tile+i]=p[k]
        if(p[k]!==ground[k])dirty=true
      }
      if(!dirty)continue
      const key=createHash('sha256').update(block).digest('base64')
      if(!patches.has(key)){
        const index=patches.size%capacity
        patches.set(key,patches.size)
        const at=(Math.floor(index/cols)*side+index%cols)*tile
        for(let j=0;j<tile;j++)sheet.set(block.subarray(j*tile,(j+1)*tile),at+j*side)
        if(index===capacity-1)flush(capacity)
      }
      map.push(y/tile*(W/tile)+x/tile,patches.get(key))
    }
    const key=map.join(',')
    if(!seen.has(key))seen.set(key,frames.push(map)-1)
    return seen.get(key)
  }
  for(const wind of [s.wind-4,s.wind,s.wind+10]){
    for(const [count,reaction] of [[0,60],[s.count,100],[32,120]]){
      const settings={...defaults(s),wind,count,reaction}
      const skill=createSkill(settings), sequence=[]
      for(let n=0;n<skill.frames;n++){
        const p=scene(skill,n)
        if(variants.length===4&&n===still)png(id+'-cover',W,H,p)
        sequence.push(pack(p))
      }
      variants.push({wind,count,reaction,hits:skill.hits,sequence})
    }
  }
  if(patches.size%capacity)flush(patches.size%capacity)
  console.log(s.title+' · '+variants.length+'개 조합 · PNG 시트 '+pages+'장')
  return {id,title:s.title,unit:s.unit,note:s.note,color:s.color,pages,still,variants,frames}
}
const skills=[['ice',27],['fire',30],['slash',40],['meteor',41],['bolt',19]].map(args=>bake(...args))
save('frames.js','window.PIXEL_BETA = '+JSON.stringify({width:W,height:H,tile,cols,skills})+';\n')
