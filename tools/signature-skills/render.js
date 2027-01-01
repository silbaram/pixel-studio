// Standalone artwork. Import createSkill() for deterministic, actor-free passes or combat frames.
import * as fireBase from '../../upstream/src/fx/moves/fireball-throw.js'
import * as boltBase from '../../upstream/src/fx/moves/lightning-call.js'
import * as iceBase from '../../upstream/src/fx/moves/ice-lance-throw.js'
import * as swordBase from '../../upstream/src/fx/moves/sword-combo.js'
import * as meteorBase from '../../upstream/src/fx/moves/meteor-call.js'
import {halves as tempered} from '../remake-66/fireball-throw-tone.js'
import {halves as relit} from '../remake-64/lightning-call-a.js'
import {halves as faceted} from '../remake-64/ice-lance-throw-a.js'
import {halves as blazing} from '../remake-68/sword-combo-a2.js'
import {halves as driven} from '../remake-65/meteor-call-a2.js'
import {Target} from '../../upstream/src/core/act.js'
import {createFrame} from '../../upstream/src/core/fx.js'
import {figure} from '../remaining-review/figure.js'
import {poseOn} from '../remaining-review/stance.js'
import {crop,placeActor} from '../remaining-review/staging.js'
import {blendStage} from '../../studio/combat/field.js'
import {easel,whole} from '../remake-64/style-a.js'
import {W,H,X,Y,stamp} from './ink.js'
import {scores,parse,timing} from './scores.js'
import {fire,meteor} from './heat.js'
import {bolt,ice} from './cold.js'
import {slash} from './blade.js'

const drawings={
  fire:[fireBase,tempered,fire], bolt:[boltBase,relit,bolt], ice:[iceBase,faceted,ice],
  slash:[swordBase,blazing,slash], meteor:[meteorBase,driven,meteor]
}
function reactions(id,first,strength){
  const hit=(offset,push,skin,shiver=0,flash=.066)=>({
    t:(first+offset)/30,push:push*strength/100,skin,shiver,flash,straw:0
  })
  const clear=offset=>hit(offset,0,null,0,0)
  switch(id){
    case 'fire':return [hit(0,3.9,'char'),clear(24)]
    case 'bolt':return [hit(0,2.4,null),hit(2,.65,'shock',.72,0),clear(28)]
    case 'ice':return [hit(0,2.65,'ice'),clear(35)]
    case 'slash':return [hit(0,2.5),hit(8,2.9),hit(24,4.9,'red'),clear(30)]
    case 'meteor':return [hit(0,4.4,'char',.22),clear(40)]
  }
}
export function createSkill(input,reference=false){
  const options=parse(input)
  const {id,seed,reaction}=options
  const score=scores.find(s=>s.id===id)
  const {frames,hits}=timing(score,options,reference)
  const [base,original,draw]=drawings[id],x=X+2*base.act.target.x
  const events=reference?base.act.hits:reactions(id,hits[0],reaction)
  function halves(n,withActors=false){
    if(!Number.isInteger(n)||n<0||n>=frames)throw RangeError('프레임 범위 0~'+(frames-1))
    const dummy=new Target(base.act.target.x,seed+4)
    for(let i=0;i<=n;i++){
      for(const event of events)if(event.target!==false&&Math.ceil(event.t*30-1e-8)===i)dummy.hit(event)
      if(i)dummy.step(1/30)
    }
    const d={...easel(W,H),...options,n,x,base,dummy,h:n-hits[0],
      shake:dummy.shiver>0?(Math.floor(dummy.clock*30)&1?1:-1):0,
      poseAt(frame){this.pose=poseOn(base.act.poses,frame/30,score.length/30)}
    }
    if(reference){
      d.poseAt(n)
      stamp(d,original,n)
    }else draw(d)
    d.develop()
    const ox=X/2+Math.round(d.pose.x??0),oy=Y/2+Math.round(d.pose.y??0)
    if(withActors){
      const body=createFrame(W/2,H/2)
      dummy.draw(body.color,body.w,body.h,X/2,Y/2,false)
      dummy.drawStraw(body.color,body.w,body.h,X/2,Y/2,false)
      body.person=scale=>({...figure(d.pose,scale),ox,oy})
      placeActor(d.back,body,2)
    }
    return {front:d.front,back:d.back,foot:ox*2,pose:d.pose}
  }
  function render(n,withActors=false){
    const pair=halves(n,withActors)
    return {...whole(pair),foot:pair.foot}
  }
  return {frames,hits,halves,render,width:W,height:H,origin:[X,Y],target:[x,Y]}
}

// Both the player and the offline showcase use the same crop, foot shadows and light.
export function renderArenaTile(skill,n,ground){
  const frame=skill.render(n,true)
  const f=crop(frame)
  // Keep the contact shadows in the tile even if the actors end at the floor row.
  const yMax=Math.min(H,Math.max(Y+7,f.y+f.h)),pixels=new Uint32Array(f.w*(yMax-f.y))
  for(let y=f.y;y<yMax;y++){
    const start=y*W+f.x
    pixels.set(ground.subarray(start,start+f.w),(y-f.y)*f.w)
  }
  for(const cx of [frame.foot,skill.target[0]]){
    for(let y=-4;y<=5;y++){
      const r=Math.round(27*Math.sqrt(1-(y/5)**2))
      const i=(Y+y-f.y)*f.w
      pixels.fill(0xff21160e,i+Math.max(0,cx-r-f.x),i+Math.min(f.w,cx+r-f.x))
    }
  }
  blendStage(new Uint8ClampedArray(pixels.buffer),f.w,f.h,f)
  return {x:f.x,y:f.y,w:f.w,h:yMax-f.y,pixels}
}
