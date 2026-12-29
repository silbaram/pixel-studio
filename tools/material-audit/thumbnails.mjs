import {deflateSync} from 'node:zlib';
import {clearFrame,composite} from '../../upstream/src/core/fx.js';
import {materialFrame,materialSources,createPart,createParts} from '../../src/effects/material-parts/index.js';
import {besideVersion,currentQuality,qualityStyle,enhance} from '../../src/effects/material-parts/quality.js';
import {defaultEdition} from '../../src/effects/material-parts/defaults.js';
import {editionStyle} from '../../src/effects/material-parts/editions.js';
import {partRenderBounds} from '../../src/effects/material-parts/render-bounds.js';
import {pngParts,pngScanlines} from '../../src/core/png.js';

// The first column is the still. Eight further cells cover the active frames.
// Crop against a fixed rectangle within each strip so motion keeps its scale.
const cellW=168,cellH=104,steps=8,perPage=12;
// The largest plume is already cold smoke. Show its rolling flame on the
// card while retaining the measured energy peak in the source report.
const posters={'explosions/big-explosion#plume':22};
// The graded explosion fades to 0 alpha at 28F. Sample its visible glow
// through 21F (alpha 7/255) on the card only, keeping the entire timeline.
const previewEnds={'explosions/big-explosion#lights':21};
// Keep the native measurement loop independent of the card artwork. This
// runs before generated/frames.js exists, so derive the clock from the audit.
// A card shows the version a new layer starts with, on the same clock.
function cardAdjustment(source,key,frames,windows){
  const id=source+'#'+key,layer=besideVersion({id,quality:currentQuality(id,{}),edition:defaultEdition(id)});
  const {quality,edition}=layer;
  if(!quality&&!edition)return;
  const profile=quality&&qualityStyle(source,[layer]);
  const stylePass=edition?editionStyle(source,[layer],{}):profile;
  const part={source,key,frames,first:windows[0][0],last:windows.at(-1)[1]};
  const player=stylePass&&createPart(source,key,{stylePass});
  let at=0;
  return (frame,i)=>{
    if(player){
      while(at<i){player.update(1/player.meta.fps);at++;}
      player.draw(clearFrame(frame));
    }
    if(quality&&!profile)enhance(frame,part,i,quality);
    return !!edition;
  };
}
function bounds(frame){
  const {w,h,color,light}=frame;
  let x0=w,y0=h,x1=-1,y1=-1;
  for(let i=0;i<color.length;i++){
    if(!(color[i]>>>24)&&!(light[i]&0xffffff))continue;
    const x=i%w,y=Math.floor(i/w);
    x0=Math.min(x0,x);x1=Math.max(x1,x);
    y0=Math.min(y0,y);y1=Math.max(y1,y);
  }
  return x1<0?null:[x0,y0,x1+1,y1+1];
}
const union=(a,b)=>a?[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]:b;

export function buildThumbnails(results,sources=materialSources){
  const rows=sources.reduce((n,s)=>n+s.parts.length,0);
  const width=cellW*(steps+1),height=cellH*perPage,pages=[];
  const atlas=Buffer.alloc(width*height*4);
  function flush(){
    const bytes=deflateSync(pngScanlines(width,height,atlas),{level:6});
    pages.push(Buffer.concat(pngParts(width,height,bytes)));
    atlas.fill(0);
  }
  const entries={};
  function stamp(rgba,w,rect,col,row){
    const [x,y,r,b]=rect;
    const scale=Math.min((cellW-16)/(r-x),(cellH-12)/(b-y),4);
    const dw=Math.max(1,Math.round((r-x)*scale)),dh=Math.max(1,Math.round((b-y)*scale));
    const left=col*cellW+Math.floor((cellW-dw)/2),top=row*cellH+Math.floor((cellH-dh)/2);
    for(let j=0;j<dh;j++){
      const sy=y+Math.floor((j+.5)*(b-y)/dh);
      for(let i=0;i<dw;i++){
        // Keep the most visible subpixel when reducing sparse pixel art.
        let best=-1,alpha=-1;
        const x0=x+Math.floor(i*(r-x)/dw),x1=x+Math.max(Math.floor(i*(r-x)/dw)+1,Math.floor((i+1)*(r-x)/dw));
        const y0=scale>=1?sy:y+Math.floor(j*(b-y)/dh),y1=scale>=1?sy+1:y+Math.floor((j+1)*(b-y)/dh);
        for(let v=y0;v<y1;v++)for(let u=x0;u<x1;u++){
          const index=(v*w+u)*4;
          if(rgba[index+3]>alpha){best=index;alpha=rgba[index+3];}
        }
        if(alpha>0)atlas.set(rgba.subarray(best,best+4),((top+j)*width+left+i)*4);
      }
    }
  }
  let row=0;
  for(const {id,parts,meta} of sources){
    const report=results[id],fx=createParts(id),frame=materialFrame(id);
    const tracks=parts.map(({key})=>{
      const info=report.layers.find(l=>l.key===key);
      const end=previewEnds[id+'#'+key]??report.frames-1;
      const frames=info.windows.flatMap(([a,b])=>Array.from({length:Math.min(end,b)-a+1},(_,i)=>a+i));
      const samples=Array.from({length:steps},(_,i)=>frames[Math.floor((i+.5)*frames.length/steps)]);
      const adjust=cardAdjustment(id,key,report.frames,info.windows);
      const box=partRenderBounds({id:id+'#'+key,size:meta.size,origin:meta.origin});
      const card=box.size===meta.size?frame:materialFrame(id,box);
      return {key,info,poster:posters[id+'#'+key]??info.peak,samples,cells:new Map(),bounds:null,card,adjust};
    });
    for(let i=0;i<report.frames;i++){
      if(i)fx.update(1/fx.meta.fps);
      for(const track of tracks){
        const {key,info,samples,cells,card}=track;
        if(!info.windows.some(([a,b])=>i>=a&&i<=b))continue;
        fx.select([key]);fx.draw(clearFrame(frame));
        const rect=bounds(frame);
        if(!rect)throw Error('Missing thumbnail frame '+id+'#'+key+' '+i);
        track.bounds=union(track.bounds,rect);
        if(i===track.poster||samples.includes(i)){
          // Keep the source survey native. Cards and hover animations must
          // include the same light outside that crop as the live preview.
          if(card!==frame)fx.draw(clearFrame(card));
          let crop=card===frame?rect:bounds(card),seen=true;
          if(track.adjust?.(card,i)){const own=bounds(card);seen=!!own;crop=own??crop;track.versioned=true;}
          if(card!==frame||track.versioned)track.strip=union(track.strip,crop);
          const rgba=new Uint8ClampedArray(card.w*card.h*4);
          composite(card,rgba);
          cells.set(i,{rgba,rect:crop,seen});
        }
      }
    }
    for(const {key,info,poster,samples,cells,bounds:rect,card,strip} of tracks){
      const peak=cells.get(poster);
      stamp(peak.rgba,card.w,peak.rect,0,row%perPage);
      // A version can be gone before the original is. The last cells then keep what was there.
      let last=cells.get(samples[0]);
      samples.forEach((i,col)=>{
        if(cells.get(i).seen)last=cells.get(i);
        stamp(last.rgba,card.w,strip??rect,col+1,row%perPage);
      });
      entries[id+'#'+key]={row,first:info.windows[0][0],last:info.windows.at(-1)[1],peak:info.peak,poster,bounds:rect};
      row++;
      if(row%perPage===0||row===rows)flush();
    }
  }
  const data='// Generated by npm run extract:materials\nexport const thumbnailGrid = '+JSON.stringify({cellW,cellH,steps,rows,perPage})+
    ';\nexport const partFrames = {\n'+Object.entries(entries).map(([id,v])=>'  '+JSON.stringify(id)+': '+JSON.stringify(v)).join(',\n')+'\n};\n';
  return {pages,data};
}
