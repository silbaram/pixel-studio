// Serialized as a standalone script. No editor modules, server or browser storage required.
export function webGame(data,pickVariant){
  const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
  // Match Godot's nearest filtering when drawImage rotates or scales a sprite.
  ctx.imageSmoothingEnabled=false;
  const status=document.querySelector('output'),buttons=[...document.querySelectorAll('button')];
  const images=new Map();
  for(const layer of data.layers)for(const sheet of [layer,...(layer.variants??[])]){
    if(!sheet||images.has(sheet.file))continue;
    const image=new Image();
    image.src=sheet.file;
    images.set(sheet.file,image);
  }
  let choice,lastVariant=0;
  if(data.variantCount){
    const label=document.createElement('label');
    choice=document.createElement('select');
    choice.add(new Option('사용마다 랜덤','0'));
    for(let i=1;i<=data.variantCount;i++)choice.add(new Option('#'+i,String(i)));
    label.append(' VFX 변형 ',choice);
    status.before(label);
  }
  function beginCast(requested=0){
    if(!data.variantCount)return 1;
    lastVariant=Number.isInteger(requested)&&requested>=1&&requested<=data.variantCount?
      requested:pickVariant(data.variantCount,lastVariant);
    return lastVariant;
  }
  const owners=new Map();
  let active=[],queue=[],clock=0,last=0,frame=0,hits=0,targets=[];
  function reset(){
    cancelAnimationFrame(frame);frame=0;owners.clear();active=[];queue=[];clock=0;last=0;hits=0;targets=[];
    draw(0);
  }
  function dispatch(event,at=clock){
    const {id,x,y,angle,type,reason}=event;
    const number=type==='shot'?beginCast(event.variantNumber):owners.get(id)?.number??1;
    const owner={x,y,angle,number};
    const previous=owners.get(id)??owner;
    if(type==='end')owners.delete(id);
    else if(type==='shot'||type==='move')owners.set(id,owner);
    if(type==='contact')hits++;
    const count=active.length;
    data.layers.forEach(layer=>{
      if(layer.trigger!==type||type==='end'&&layer.reason!==reason)return;
      const trail=type==='move';
      if(trail&&(event.teleport||Math.hypot(x-previous.x,y-previous.y)<.001))return;
      let position=trail?{x:(previous.x+x)/2,y:(previous.y+y)/2,angle:Math.atan2(y-previous.y,x-previous.x)*180/Math.PI}:owner;
      if(layer.anchorToFeet&&Number.isFinite(event.groundY)&&Math.abs(event.groundY)<=1e7){
        // Frame dy already includes the static offset. Keep the animated part.
        position={x,y:event.groundY-layer.offsetY,angle:0};
      }
      const stretch=trail?Math.hypot(x-previous.x,y-previous.y)/84:1;
      const sheet=layer.variants?.[number-2]??layer;
      active.push({layer,sheet,id,position,stretch,start:at+layer.delay});
    });
    if(active.length!==count)active.sort((a,b)=>a.layer.order-b.layer.order);
  }
  function draw(now){
    ctx.fillStyle='#111c2b';ctx.fillRect(0,0,480,216);
    ctx.fillStyle='#26374b';ctx.fillRect(0,165,480,51);
    ctx.fillStyle='#324960';
    for(let y=165;y<216;y+=16)ctx.fillRect(0,y,480,1);
    ctx.fillStyle='#536fa3';ctx.fillRect(48,138,8,19);ctx.fillRect(59,138,8,19);
    ctx.fillStyle='#96c7fa';ctx.fillRect(48,124,17,18);ctx.fillRect(50,114,14,11);
    ctx.fillStyle='#182636';ctx.fillRect(55,117,10,4);
    ctx.fillStyle='#ffdc8f';ctx.fillRect(60,118,2,2);ctx.fillRect(64,128,8,5);
    for(const point of targets){
      ctx.fillStyle=now>=point.at?'#ffe6a6':'#c68760';
      ctx.beginPath();ctx.arc(point.x,point.y,13,0,2*Math.PI);ctx.fill();
      ctx.fillStyle='#753e42';ctx.beginPath();ctx.arc(point.x,point.y,8,0,2*Math.PI);ctx.fill();
      ctx.fillStyle='#ffe6a6';ctx.fillRect(point.x-2,point.y-2,4,4);
    }
    active=active.filter(({layer,sheet,id,position,stretch,start})=>{
      const p=layer.follow?owners.get(id):position;
      if(!p)return false;
      let age=now-start;
      if(age<0)return true;
      if(age>=sheet.duration&&!layer.loop)return false;
      age%=sheet.duration;
      const r=sheet.frames.find(row=>age<row.end)??sheet.frames.at(-1);
      ctx.save();ctx.translate(p.x+r.dx,p.y+r.dy);ctx.rotate(p.angle*Math.PI/180);ctx.scale(stretch,1);
      if(layer.add)ctx.globalCompositeOperation='lighter';
      ctx.drawImage(images.get(sheet.file),r.x,r.y,r.w,r.h,-sheet.pivot.x,-sheet.pivot.y,r.w,r.h);
      ctx.restore();return true;
    });
    status.textContent=(lastVariant?'#'+lastVariant+' · ':'')+'발동 '+hits+'회 · '+(queue.length||active.length?'재생 중':'완료');
    canvas.dataset.active=active.length;
  }
  function tick(ms){
    if(!last)last=ms;
    clock+=(ms-last)/1000;last=ms;
    while(queue.length&&queue[0].at<=clock){const e=queue.shift();dispatch(e,e.at);}
    draw(clock);
    if(queue.length||active.length)frame=requestAnimationFrame(tick);
  }
  function play(index,requested=0){
    reset();
    const variantNumber=beginCast(requested);
    queue=data.runs[index].map(e=>e.type==='shot'?{...e,variantNumber}:e);
    targets=queue.filter(e=>e.type==='contact');
    frame=requestAnimationFrame(tick);
  }
  Promise.all([...images.values()].map(img=>img.decode())).then(()=>{
    buttons.forEach((button,i)=>{button.disabled=false;button.onclick=()=>play(i,Number(choice?.value));});
    window.studioGame={play,dispatch,draw,reset,beginCast,get variantNumber(){return lastVariant;}};
    if(data.stationary)buttons[2].hidden=true;
    play(0);
  }).catch(()=>status.textContent='PNG 로드 실패 · ZIP 전체를 같은 폴더에 풀어 주세요.');
}

export const gameHtml=`<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pixel Studio · 웹 게임 테스트</title>
<style>body{background:#0b1019;color:#e7eefb;max-width:960px;margin:6vh auto;padding:15px;font:16px system-ui}
canvas{width:100%;image-rendering:pixelated;background:#111c2b}button{cursor:pointer;background:#b9f583;border:0;border-radius:6px;padding:10px;margin:12px 6px 0 0}
output{display:block;margin-top:14px}h1{font-size:22px}</style></head>
<body><h1>웹 게임 테스트</h1><canvas width="480" height="216"></canvas>
<button disabled>가까이</button><button disabled>멀리</button><button disabled>중간 취소</button>
<output>시트 읽는 중…</output><script src="game.js"></script></body></html>`;
