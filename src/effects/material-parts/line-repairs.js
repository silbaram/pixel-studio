import {contours,bridge} from './contour-quality.js';
const rune='arcane/rune-circle#line',orb='arcane/arcane-orb#ring',heal='holy/heal#hoop';
const star='arcane/magic-circle-cast#line';
export const repairProfiles=new Map([
  [rune,'회전하는 사각형의 앞뒤 선이 만나는 곳에서 한 칸 튀는 부분을 맞춥니다.'],
  [orb,'마력 구체를 도는 두 궤도의 빈 칸에만 원래 선 색을 옅게 채웁니다.'],
  [heal,'치유의 고리 뒷선에서 끊겨 보이는 부분을 옅게 잇습니다.'],
  [star,'마법진의 두 삼각형이 만나는 중심선을 한 칸 이내로 맞춥니다.'],
  ...Array.from(contours,([id,rule])=>[id,rule.description])
]);

// Both halves of a projected polygon clip at y=0. With floor-based cells
// the last back row is -1 and the first front row is 0, not a shared row.
function alignEdges(p,amount,triangle){
  const {line}=p,back=p.layer==='back';
  const snapY=y=>Math.abs(y)<1e-8?(back?-1:0):y;
  // Where a vertex lands on a grid line, take the cell inside the polygon.
  const snapX=x=>{
    const n=Math.round(x);
    if(Math.abs(x-n)>1e-8)return x;
    if(n===0)return back?-1:0;
    return n>0?n-1:n;
  };
  p.line=(x,y,u,v,c,alpha=1)=>{
    // Only the pen draws the two triangles. Leave ticks and fading ink alone.
    if(triangle&&(typeof c!=='function'||alpha!==1))return line.call(p,x,y,u,v,c,alpha);
    const a=snapX(x),b=snapY(y),d=snapX(u),e=snapY(v);
    if(amount===1||a===x&&b===y&&d===u&&e===v)return line.call(p,a,b,d,e,c);
    // Cross-fade only the cells that move, keeping shared pixels fully solid.
    const cells=new Map(),trace=Object.create(p);
    trace.put=(sx,sy,color)=>cells.set(sy*p.w+sx,{sx,sy,color,weight:1-amount});
    line.call(trace,x,y,u,v,c);
    trace.put=(sx,sy,color)=>{
      const i=sy*p.w+sx;
      cells.set(i,{sx,sy,color,weight:cells.has(i)?1:amount});
    };
    line.call(trace,a,b,d,e,c);
    for(const {sx,sy,color,weight} of cells.values())p.blendPx(sx,sy,color,weight);
  };
}

// Only restore samples the native curve actually attempted. A repeated
// sample, a bead or a previously drawn layer must not build up extra opacity.
function fillGaps(p,id,amount){
  const {put}=p;
  p.put=(x,y,c,a=1)=>{
    put.call(p,x,y,c,a);
    if(id===orb?a!==.4&&a!==.7:a!==.8)return;
    if(!c||p.C[(y-p.oy)*p.w+x-p.ox])return;
    const alpha=Math.round(255*a*amount*.5);
    put.call(p,x,y,(c&0xffffff)|(alpha<<24));
  };
}

export function repairStyle(source,layers){
  const weights=new Map();
  for(const {id,quality} of layers)if(quality&&repairProfiles.has(id))weights.set(id,quality.strength/100);
  if(!weights.size)return;
  return (p,key)=>{
    const id=source+'#'+key,amount=weights.get(id);
    if(!amount)return;
    if(contours.has(id))return bridge(p,contours.get(id),amount);
    if(id===rune||id===star)alignEdges(p,amount,id===star);
    else if(id===orb||p.layer==='back')fillGaps(p,id,amount);
  };
}
