import {loadSheet, importedSheet} from './sheets.js';
import {bindStageController} from './stage-controller.js';

const field = document.querySelector('#field'), ctx = field.getContext('2d');
const cast = document.querySelector('#cast'), upload = document.querySelector('#sheet');
const status = document.querySelector('#status'), score = document.querySelector('#score');
const light = document.querySelector('#light'), skill = document.querySelector('#skill');
const origin = {x:65,y:139}, target = {x:338,y:139}, radius = 13;
const ids = {ice:'ice-pillar-burst',body:'azure-flight-body',trail:'azure-detached-trail',
  impact:'electric-impact',sword:'sword-swing'};
const sheets = {};
const caster=new Image();
let uses=0, hits=0, flashUntil=0, importRevision=0;
let attacks=[], trails=[];
let pendingFrame=false;
const flashes=new Map();
let castAt=-Infinity;
const stage=bindStageController({ctx,origin,target,radius,onHit:hit,wake,onReset(assembled){
  // Single-sheet effects may overlap one another. Clear them on entering a new stage.
  if(assembled){attacks=[];trails=[];sheets.impact?.player.clear();}
  flashes.clear();castAt=-Infinity;flashUntil=0;
}});

function wake() {
  if(!pendingFrame){pendingFrame=true;requestAnimationFrame(draw);}
}

function updateScore() { score.textContent = '명중 '+hits+' / 사용 '+uses; }
function hit(at,index=0) { hits++; flashUntil=at+160;flashes.set(index,flashUntil);updateScore(); }
function floor() {
  const bright=light.checked;
  ctx.fillStyle=bright?'#ddd9c5':'#182336';ctx.fillRect(0,0,field.width,field.height);
  ctx.fillStyle=bright?'#bbc0aa':'#223443';ctx.fillRect(0,103,480,113);
  ctx.strokeStyle=bright?'#a9af99':'#304450';ctx.beginPath();
  for(let y=112;y<216;y+=20){
    ctx.moveTo(0,y+.5);ctx.lineTo(480,y+.5);
    for(let x=(y%40===12?0:24);x<480;x+=48){ctx.moveTo(x,y);ctx.lineTo(x,y+20);}
  }
  ctx.stroke();
}
function drawTarget(point,lit) {
  const x=Math.round(point.x),y=Math.round(point.y);
  ctx.fillStyle='#664c43';ctx.fillRect(x-3,y,6,17);ctx.fillRect(x-11,y+15,22,3);
  for(const [r,color] of [[13,'#44343a'],[11,'#f1cf97'],[8,'#ad5845'],[5,'#f1cf97'],[2,lit?'#fff9b0':'#863f35']]){
    ctx.fillStyle=color;
    for(let dy=-r;dy<=r;dy++){
      const span=Math.floor(Math.sqrt(r*r-dy*dy));
      ctx.fillRect(x-span,y+dy,2*span+1,1);
    }
  }
}
function use(x,y) {
  if (cast.disabled) return;
  const start=performance.now(), kind=skill.value;
  const aimed=Math.hypot(x-target.x,y-target.y)<=radius;
  if(stage.active){
    if(!stage.cast(x,y,start))return;
  } else if (kind==='bolt') {
    const dx=x-origin.x, dy=y-origin.y, distance=Math.hypot(dx,dy);
    if (distance<1) return;
    const ux=dx/distance, uy=dy/distance, tx=target.x-origin.x, ty=target.y-origin.y;
    const along=tx*ux+ty*uy, side=Math.abs(tx*uy-ty*ux);
    const contact=along>0 && side<=radius;
    const travel=contact ? along-Math.sqrt(radius*radius-side*side) : Math.hypot(field.width,field.height);
    attacks.push({kind,start,ux,uy,angle:Math.atan2(dy,dx),contact,travel,end:travel/.36,nextTrail:36});
  } else {
    const sheet=sheets[kind];
    const socket=sheet.atlas.meta.vfx.layers?.flash;
    const isSword=kind==='sword';
    const burst=sheet.atlas.meta.vfx.options?.burstTime;
    const impactMs=isSword ? socket.start*1000 : Number.isFinite(burst) ? burst*1000 : 0;
    attacks.push({kind,sheet,start,contact:aimed,impactMs,landed:false,
      x:isSword?x-socket.x:x, y:isSword?y-socket.y:y,end:sheet.duration});
  }
  castAt=start;uses++;updateScore();wake();
}
function step(now) {
  for (const a of attacks) {
    const age=now-a.start;
    if (a.kind==='bolt') {
      while(a.nextTrail<=Math.min(a.end,age)){
        const length=36*.36, distance=a.nextTrail*.36-length/2;
        trails.push({start:a.start+a.nextTrail,x:origin.x+a.ux*distance,y:origin.y+a.uy*distance,angle:a.angle,length});
        a.nextTrail+=36;
      }
      if(age>=a.end && a.contact){
        hit(a.start+a.end);
        sheets.impact.player.play(origin.x+a.ux*a.travel,origin.y+a.uy*a.travel,a.start+a.end);
      }
    } else if(!a.landed && age>=a.impactMs && a.impactMs<a.end){
      a.landed=true;
      if(a.contact)hit(a.start+a.impactMs);
    }
  }
  attacks=attacks.filter(a=>now<a.start+a.end);
  trails=trails.filter(t=>now<t.start+sheets.trail.duration);
}
function draw(now) {
  pendingFrame=false;
  step(now);floor();ctx.imageSmoothingEnabled=false;
  const age=now-castAt;
  const phase=age<75?'windup':age<180?'cast':age<360?'recover':'idle';
  field.dataset.pose=phase;
  const lean=phase==='windup'?-2:phase==='cast'?4:phase==='recover'?Math.round((360-age)/60):0;
  ctx.drawImage(caster,origin.x-15+lean,origin.y-25+(phase==='windup'?2:0));
  if(phase==='cast'){
    ctx.fillStyle='#b8edff';ctx.fillRect(origin.x+7,origin.y-17,8,3);
    ctx.fillStyle='#fbf7bc';ctx.fillRect(origin.x+15,origin.y-18,4,5);
  }
  stage.targets(now).forEach((point,i)=>drawTarget(point,now<flashes.get(i)));
  for(const t of trails){
    ctx.save();ctx.translate(t.x,t.y);ctx.rotate(t.angle);ctx.scale(t.length/84,1);
    sheets.trail.player.drawFrame(ctx,0,0,now-t.start);ctx.restore();
  }
  for(const a of attacks){
    const age=now-a.start;
    if(a.kind==='bolt'){
      ctx.save();ctx.translate(origin.x+a.ux*age*.36,origin.y+a.uy*age*.36);ctx.rotate(a.angle);
      sheets.body.player.drawFrame(ctx,0,0,age%sheets.body.duration);ctx.restore();
    } else a.sheet.player.drawFrame(ctx,a.x,a.y,age);
  }
  const impacts=sheets.impact.player.draw(ctx,now);
  const stagePlaying=stage.draw(now);
  if(attacks.length || trails.length || impacts || stagePlaying || now<flashUntil||age<360||stage.moving)wake();
}
cast.onclick=()=>{const point=stage.targets(performance.now())[0];use(point.x,point.y);};
field.onpointerdown=e=>{
  const rect=field.getBoundingClientRect();
  use((e.clientX-rect.left)*field.width/rect.width,(e.clientY-rect.top)*field.height/rect.height);
};
function describeGround() {
  const {atlas}=sheets.ice, burst=atlas.meta.vfx.options?.burstTime;
  status.textContent='지면 효과 · '+atlas.meta.image+' · '+atlas.frames.length+'프레임'+
    (Number.isFinite(burst)?' · 폭발 '+burst+'초':'');
}
upload.onchange=async()=>{
  const files=Array.from(upload.files), revision=++importRevision;
  if(!files.length)return;
  try{
    const next=await importedSheet(files);
    if(revision!==importRevision){next.image.close();return;}
    attacks=attacks.filter(a=>a.kind!=='ice');
    sheets.ice.image.close();sheets.ice=next;skill.value='ice';
    skill.selectedOptions[0].textContent=next.atlas.meta.frameTags?.[0]?.name===ids.ice?'얼음 기둥':'가져온 지면 효과';
    skill.dispatchEvent(new Event('change'));
    describeGround();wake();
  }catch(error){if(revision===importRevision)status.textContent='교체 실패 · '+error.message;}
  finally{if(revision===importRevision)upload.value='';}
};
async function start() {
  await Promise.all(Object.entries(ids).map(async([role,id])=>{
    const url=new URL('./assets/'+id+'.composite.json',import.meta.url);
    const response=await fetch(url);
    if(!response.ok)throw Error(id+' 프레임 정보를 읽을 수 없습니다.');
    const atlas=await response.json(), png=await fetch(new URL(atlas.meta.image,url));
    if(!png.ok)throw Error(id+' PNG를 읽을 수 없습니다.');
    sheets[role]=await loadSheet(atlas,await png.blob());
  }));
  caster.src=new URL('../particles/character-guide.png',import.meta.url).href;
  await caster.decode();
  light.onchange=wake;
  cast.disabled=false;upload.disabled=false;describeGround();stage.start();wake();
}
start().catch(error=>{status.textContent=error.message;});
