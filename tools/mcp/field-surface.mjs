// Only the bundled, non-interlaced RGBA sprite. No user-supplied path or PNG.
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {drawCaster,drawTarget,floor,target} from '../../studio/combat/field.js';

function readCaster(){
  const image=readFileSync(new URL('../../studio/particles/character-guide.png',import.meta.url));
  const w=image.readUInt32BE(16),h=image.readUInt32BE(20),stride=w*4;
  if(w!==31||h!==43||image[24]!==8||image[25]!==6||image[28])throw Error('전투 캐릭터 PNG 형식을 확인하세요.');
  const parts=[];
  for(let i=8;i+12<=image.length;){
    const size=image.readUInt32BE(i);
    if(image.toString('ascii',i+4,i+8)==='IDAT')parts.push(image.subarray(i+8,i+8+size));
    i+=12+size;
  }
  const bytes=inflateSync(Buffer.concat(parts),{maxOutputLength:h*(stride+1)});
  const data=Buffer.alloc(h*stride);
  for(let y=0;y<h;y++){
    const start=y*(stride+1),filter=bytes[start];
    if(filter>4)throw Error('전투 캐릭터 PNG 필터 오류');
    for(let x=0;x<stride;x++){
      const i=y*stride+x,a=x<4?0:data[i-4],b=y?data[i-stride]:0,c=x>=4&&y?data[i-stride-4]:0;
      const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);
      const paeth=pa<=pb&&pa<=pc?a:pb<=pc?b:c;
      data[i]=bytes[start+x+1]+[0,a,b,(a+b)>>1,paeth][filter];
    }
  }
  return {w,h,data};
}

// Integer rectangles, the floor's axis-aligned grid and one source-over sprite
// are all that the combat page uses before compositing its live effect planes.
let caster;
export function fieldSurface(bright,age,lit){
  caster??=readCaster();
  const width=480,height=216,pixels=new Uint8ClampedArray(width*height*4);
  function rect(x,y,w,h,hex,alpha=1){
    const rgb=parseInt(hex.slice(1),16);
    for(let j=Math.max(y,0);j<Math.min(height,y+h);j++)for(let i=Math.max(x,0);i<Math.min(width,x+w);i++){
      const pos=4*(j*width+i);
      for(let k=0;k<3;k++)pixels[pos+k]=pixels[pos+k]*(1-alpha)+((rgb>>(16-k*8))&255)*alpha;
      pixels[pos+3]=255;
    }
  }
  const ctx={
    canvas:{width,height},
    fillRect(x,y,w,h){rect(x,y,w,h,this.fillStyle);},
    beginPath(){this.grid=[];},
    moveTo(x,y){this.start=[x,y];},
    lineTo(x,y){this.grid.push([...this.start,x,y]);},
    stroke(){
      for(const [x,y,u,v] of this.grid)if(x===u)rect(x-1,y,2,v-y,this.strokeStyle,.5);
      for(const [x,y,u,v] of this.grid)if(y===v)rect(x,Math.floor(y),u-x,1,this.strokeStyle);
    },
    drawImage({w,h,data},x,y){
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const src=4*(j*w+i),dst=4*((y+j)*width+x+i),a=data[src+3]/255;
        for(let k=0;k<3;k++)pixels[dst+k]=pixels[dst+k]*(1-a)+data[src+k]*a;
      }
    }
  };
  floor(ctx,bright);
  const pose=drawCaster(ctx,caster,age);
  drawTarget(ctx,target,lit);
  return {pixels,pose};
}
