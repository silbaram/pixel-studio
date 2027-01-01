import {dice,hex} from '../remake-1/relief-forge.js'
import {W,H,Y} from './ink.js'

// One static pixel-art training ground shared by the two cameras.
export function arena(){
  const buf=new Uint32Array(W*H),q=dice(3,71)
  function box(x,y,w,h,color){
    const a=Math.max(0,Math.round(x)),b=Math.min(W,Math.round(x+w)),tone=hex(color)
    if(a>=b)return
    for(let j=Math.max(0,Math.round(y));j<Math.min(H,Math.round(y+h));j++)buf.fill(tone,j*W+a,j*W+b)
  }
  ;['#0b1427','#0e192e','#122039','#152640','#1a304a','#203954','#294662'].forEach((tone,i)=>box(0,62*i,W,68,tone))
  for(let i=0;i<156;i++)box(q()*W,q()*370,q()>.8?2:1,1,'#475e79')
  for(let i=0;i<45;i++){
    const x=q()*W,y=q.in(80,343)
    for(let j=0;j<4;j++)box(x+q.in(-24,28),y+j*3,q.in(6,70),3,y<180?'#192941':'#233b57')
  }
  for(let i=0;i<3;i++){
    const color=['#1c334d','#14293f','#101f32'][i]
    for(let x=0;x<W;x+=3){
      const y=340+36*i+Math.sin(x/69+i*8)*16+Math.sin(x/27+i)*11+Math.sin(x/11)*4+q.in(-3,3)
      box(x,y,3,470-y,color)
      if(i&&q()<.24){
        const height=q.in(9,46)
        for(let j=0;j<4;j++)box(x-j*2,y-height+j*height*.22,2+j*4,height*.35,color)
      }
    }
  }
  for(let i=0;i<23;i++){
    const x=i*39-21,y=q.in(354,425)
    box(x,y,15,Y-y,'#122036')
    box(x-2,y-4,19,6,'#182a40')
    box(x-2,y-5,18,2,'#253c50')
    if(i%4===0){
      box(x-6,y+3,25,6,'#101c30')
      box(x-1,y-15,12,10,'#132238')
      box(x+3,y-13,5,7,'#ffa967')
      box(x+4,y-12,3,4,'#ffe4a2')
      box(x-5,y-17,21,3,'#0f1a2b')
      box(x,y-20,11,3,'#162538')
    }
  }
  box(0,432,W,14,'#101d31')
  box(0,432,W,2,'#2a4157')
  for(let y=446,row=0;y<H;row++){
    const h=10+row*3
    for(let x=-((row%2)*40);x<W;x+=80){
      box(x,y,80,h,'#142035')
      box(x,y,79,h-2,row>3?'#19263b':q()<.5?'#203248':'#203145')
      box(x,y,79,1,'#2f485d')
      for(let i=0;i<4;i++)box(x+q()*61,y+2+q()*(h-6),q.in(3,17),1,'#19293e')
    }
    y+=h
  }
  return buf
}
