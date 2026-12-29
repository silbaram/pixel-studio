// Render both studies on the original combat backdrop. The counters below
// sample the same RGBA pixels that are sent to the canvases.
import {composite} from '../../upstream/src/core/fx.js';
import {floor,dummy} from '../../tools/style-scenes/battle.js';
import {bar} from '../../tools/material-research/combat-lab.js';
import {width as w,height as h} from '../../tools/material-research/combat-input.js';

const actor=new Image();
actor.src='../../studio/particles/character-guide.png';
await actor.decode();
const surface=(width=w,height=h)=>{
  const c=document.createElement('canvas');
  c.width=width;c.height=height;
  return c.getContext('2d',{willReadFrequently:true});
};
const word=image=>new Uint32Array(image.data.buffer);
const Y=c=>.2126*(c&255)+.7152*(c>>>8&255)+.0722*(c>>>16&255);
const rgba=(r,g,b)=>0xff000000|r|(g<<8)|(b<<16);

function sprites(){
  const tile=surface(31,43);
  const offsets=[];
  for(let i=0;i<2;i++){
    tile.clearRect(0,0,31,43);
    if(i)tile.drawImage(actor,0,0);
    else dummy(tile,15,25);
    const data=word(tile.getImageData(0,0,31,43)),list=[];
    for(let k=0;k<data.length;k++)if(data[k]>>>24)list.push((Math.floor(k/31)-25)*w+k%31-15);
    offsets.push(list);
  }
  return offsets;
}
const bodies=sprites();
const pattern=[];
for(let y=-13;y<=13;y++)for(let x=-13;x<=13;x++)if(x*x+y*y<=169)pattern.push(y*w+x);

function bars(data,units){
  for(const [i,u] of units.entries()){
    const pos=(u.y+bar.y)*w+u.x+bar.x;
    for(let y=-1;y<=bar.h;y++)for(let x=-1;x<=bar.w;x++){
      data[pos+y*w+x]=y<0||x<0||x===bar.w||y===bar.h?rgba(13,21,36)
        :x>=bar.w-5-3*i?rgba(105,71,90):i?rgba(105,215,193):rgba(255,173,114);
    }
  }
}
function background(ctx,view,light,{units,pose}){
  ctx.fillStyle=light?'#bbc0aa':'#223443';ctx.fillRect(0,0,w,h);
  floor(ctx,light);
  ctx.imageSmoothingEnabled=false;
  if(pose){
    const a=pose;
    ctx.drawImage(actor,Math.round(a.x-18*a.dx)-15,Math.round(a.y-18*a.dy)-25);
    ctx.strokeStyle='#65748c';ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(a.x-18*a.dx,a.y-18*a.dy);ctx.lineTo(a.x,a.y);ctx.stroke();
  }else if(view==='flight'){
    for(const delta of [-44,0,44])ctx.drawImage(actor,50,110+delta);
  }else if(view!=='zones')ctx.drawImage(actor,50,110);
  for(let i=units.length-1;i>=0;i--){
    const p=units[i];
    if(i)ctx.drawImage(actor,p.x-15,p.y-25);
    else dummy(ctx,p.x,p.y);
  }
  const raw=word(ctx.getImageData(0,0,w,h)),withBars=raw.slice();
  bars(withBars,units);
  return {raw,withBars};
}

// Signed preservation of the original bright/dark pattern. A bright but
// structureless flash has nearly zero projection on the clean rings.
function contrast(pixels,clean,pos,offsets){
  let a=0,b=0,ab=0,aa=0;
  for(const k of offsets){
    const x=Y(clean[pos+k]),y=Y(pixels[pos+k]);
    a+=x;b+=y;ab+=x*y;aa+=x*x;
  }
  return (ab-a*b/offsets.length)/(aa-a*a/offsets.length||1);
}
const strip=Array.from({length:bar.w*bar.h},(_,i)=>Math.floor(i/bar.w)*w+i%bar.w);
function measure(pixels,bg,r,lit){
  const {stats,units,hud,above}=r,u=units[0],center=u.y*w+u.x;
  const meters={
    ink:stats.units[0].ink,hp:stats.units[0].hp,visible:above[0].ink,
    glare:lit?stats.units[0].glare:0,
    rings:contrast(pixels,bg.withBars,center,pattern),
    bars:units.map(v=>contrast(pixels,bg.withBars,(v.y+bar.y)*w+v.x+bar.x,strip)),
    side:units.slice(1).map((v,i)=>contrast(pixels,bg.raw,v.y*w+v.x,bodies[1])),
    over:above.map(v=>v.ink),hud,hits:stats.hits,follow:stats.follow
  };
  if(r.pole!=null){meters.pole=r.pole;meters.body=r.body}
  if(r.inspect)meters.luma=pattern.reduce((sum,k)=>sum+Y(pixels[center+k]),0)/pattern.length;
  if(stats.head){
    const {indices,blocked}=stats.head;
    let error=0,changed=0,weight=0,inner=0,edge=0,ni=0,ne=0;
    for(const [k,c,l,d] of indices){
      const alpha=(c>>>24)/255;
      const ch=s=>Math.min(255,Math.round((c>>>s&255)*alpha+(bg.withBars[k]>>>s&255)*(1-alpha)+(lit?(l>>>s&255):0)));
      const value=Y(pixels[k]);
      const gap=Math.abs(value-Y(rgba(ch(0),ch(8),ch(16))));
      error+=alpha*gap;
      if(gap>=20)changed+=alpha;
      weight+=alpha;
      if(d<=64){inner+=value;ni++}
      if(d>=144){edge+=value;ne++}
    }
    meters.blocked=blocked;
    meters.headError=error/(weight||1);
    meters.changed=changed/(weight||1);
    meters.edge=inner/(ni||1)-edge/(ne||1);
  }
  return meters;
}

export function renderer(study,layer='all'){
  const ctx=surface(),lit=study.o.mode==='color',light=study.o.backdrop==='light';
  const dynamic=['jet','signal'].includes(study.o.view);
  let fixed;
  function paint(r){
    const {frame,stats,units,hud}=r;
    const bg=fixed??background(ctx,study.o.view,light,r);
    if(!dynamic)fixed=bg;
    // Preserve authoring order outside each sprite, even at partial overlaps.
    if(stats.over)for(const [i,p] of units.entries()){
      const start=p.y*w+p.x,top=stats.over[i];
      for(const offset of bodies[i?1:0]){
        const k=start+offset;
        frame.color[k]=top.color[k];frame.light[k]=top.light[k];
      }
    }
    const image=new ImageData(w,h),pixels=word(image);
    composite(frame,image.data,hud?bg.raw:bg.withBars,Number(lit));
    if(hud)bars(pixels,units);
    if(study.o.mode==='mono')for(let k=0;k<pixels.length;k++){
      const v=Math.round(Y(pixels[k]));
      pixels[k]=rgba(v,v,v);
    }
    return {image,metrics:measure(pixels,bg,r,lit)};
  }
  return n=>{
    const [left,right]=study.read(n,layer);
    const a=paint(left);
    // Unchanged third-study poses need only one final composite.
    return [a,left.inspect&&left.frame===right.frame?a:paint(right)];
  };
}

// Store only changed scanline spans relative to one base image. Typical runs
// use a few MB; there is no persistent or cross-configuration cache.
export function buffer(){
  let base,bytes=0;
  const entries=[];
  function pack({image,metrics}){
    const data=word(image),ranges=[];
    let size=0;
    if(!base){base=data;bytes+=data.byteLength}
    for(let start=0;start<data.length;start+=w){
      let a=start,b=start+w;
      while(a<b&&data[a]===base[a])a++;
      if(a===b)continue;
      while(data[b-1]===base[b-1])b--;
      ranges.push(a,b);size+=b-a;
    }
    const spans=Uint32Array.from(ranges),patch=new Uint32Array(size);
    for(let j=0,t=0;j<spans.length;j+=2){
      const a=spans[j],b=spans[j+1];
      patch.set(data.subarray(a,b),t);
      t+=b-a;
    }
    bytes+=patch.byteLength+spans.byteLength;
    return {spans,patch,metrics};
  }
  const images=[new ImageData(w,h),new ImageData(w,h)];
  function unpack({spans,patch,metrics},i){
    const image=images[i],data=word(image);data.set(base);
    for(let j=0,t=0;j<spans.length;j+=2){
      const a=spans[j],b=spans[j+1];
      data.set(patch.subarray(t,t+b-a),a);
      t+=b-a;
    }
    return {image,metrics};
  }
  return {has:n=>!!entries[n],save(n,pair){entries[n]=pair.map(pack)},
    load:n=>entries[n].map(unpack),size:()=>bytes};
}
