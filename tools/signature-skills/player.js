import {scores,defaults,timing,parse} from './scores.js'
import {arena} from './arena.js'
import {W,H} from './ink.js'
import {downloadBlob,jsonBlob} from '../../studio/export/download.js'

const $=id=>document.getElementById(id)
const drafts=new Map(scores.map(s=>[s.id,defaults(s)]))
const ground=arena(),world=document.createElement('canvas')
world.width=W
world.height=H
const paint=world.getContext('2d'),surface=paint.createImageData(W,H)
const pixels=new Uint32Array(surface.data.buffer)
const sides=['draft','ref'].map(id=>$(id).querySelector('canvas').getContext('2d'))
const getScore=id=>scores.find(s=>s.id===id)??scores[0]
let score=getScore(new URLSearchParams(location.search).get('skill'))
let pair=false,loop=true,playing=false,ready=false,frame=0,first,last,view,worker,clock=0
let clips=[],cache=[],skipped=0

function play(on){
  playing=on&&ready
  clock=performance.now()
  $('play').textContent=playing?'일시 정지':'재생'
}
function draw(k){
  frame=Math.min(last,Math.max(first,k))
  $('scrub').value=frame
  const relative=frame-clips[0].hits[0]
  clips.forEach((clip,index)=>{
    const raw=clip.hits[0]+relative,n=Math.max(0,Math.min(clip.frames-1,raw))
    const {data}=cache[index][n]
    pixels.set(ground)
    for(let j=0;j<data.length;){
      const start=data[j++],count=data[j++]
      pixels.set(data.subarray(j,j+count),start)
      j+=count
    }
    paint.putImageData(surface,0,0)
    sides[index].drawImage(world,...view,0,0,view[2],view[3])
    const state=raw<0?'시작 전':raw>=clip.frames?'끝':clip.hits.includes(n)?'명중':''
    $(index?'oldTime':'newTime').textContent=state+'  F'+n+' / '+(clip.frames-1)
  })
  $('rate').textContent='30 FPS  ·  '+(relative>0?'+':'')+relative+' F  ·  생략 '+skipped
}
function seek(n){if(ready){play(false);draw(n)}}
function tick(now){
  if(playing){
    const step=1000/(30*Number($('speed').value)),delta=Math.floor((now-clock)/step)
    if(delta>0){
      clock+=delta*step
      skipped+=delta-1
      if(frame+delta<=last)draw(frame+delta)
      else if(loop){skipped=0;draw(first)}
      else{draw(last);play(false)}
    }
  }
  requestAnimationFrame(tick)
}
function busy(text){
  $('loading').hidden=!text
  $('loading').textContent=text
  for(const el of document.querySelectorAll('.transport button,.transport input,.transport select'))el.disabled=!!text
}
function start(){
  const boxes=cache.flat().map(f=>f.box)
  const left=Math.max(0,Math.min(...boxes.map(b=>b[0]))-40)
  const top=Math.max(0,Math.min(...boxes.map(b=>b[1]))-36)
  const right=Math.min(W,Math.max(...boxes.map(b=>b[2]))+40)
  const bottom=Math.min(H,Math.max(...boxes.map(b=>b[3]))+28)
  const w=Math.min(W,Math.max(right-left,(bottom-top)*2))
  const h=Math.min(H,Math.max(bottom-top,Math.ceil(w/(pair?1.65:2.38))))
  const center=(a,b,size,limit)=>Math.max(0,Math.min(limit-size,Math.round((a+b-size)/2)))
  view=[center(left,right,w,W),center(top,bottom,h,H),w,h]
  for(const ctx of sides){ctx.canvas.width=w;ctx.canvas.height=h}
  const hit=clips[0].hits[0]
  first=hit-Math.max(...clips.map(c=>c.hits[0]))
  last=hit+Math.max(...clips.map(c=>c.frames-c.hits[0]))-1
  Object.assign($('scrub'),{min:first,max:last})
  $('marks').replaceChildren()
  $('ticks').replaceChildren()
  clips[0].hits.forEach((v,i)=>{
    const b=document.createElement('button'),mark=document.createElement('i')
    b.textContent=(clips[0].hits.length===1?'명중':(i+1)+'타')+' F'+v
    b.onclick=()=>seek(v)
    $('marks').append(b)
    mark.style.left=100*(v-first)/(last-first)+'%'
    $('ticks').append(mark)
  })
  busy('')
  ready=true
  skipped=0
  draw(first)
  play(!document.hidden)
}
function run(index=0,save=false){
  const settings=drafts.get(score.id),reference=index===1
  const job=new Worker(new URL('./worker.js',import.meta.url),{type:'module'})
  worker=job
  const progress=n=>busy((save?'효과 분리 중':reference?'기준판 준비 중':'새 연출 준비 중')+'  '+n+' / '+clips[index].frames)
  progress(0)
  const fail=msg=>{
    if(job!==worker)return
    job.terminate()
    busy('처리 실패 · '+msg+'  다른 스킬을 선택하거나 다시 시도하세요.')
    $('edit').disabled=false
  }
  job.onerror=e=>fail(e.message || '로컬 HTTP 주소와 모듈 경로를 확인하세요.')
  job.onmessage=({data:f})=>{
    if(job!==worker)return
    if(f.error)return fail(f.error)
    if(f.zip){
      job.terminate()
      downloadBlob(f.zip,score.id+'-passes.zip')
      $('edit').disabled=false
      ready=true
      busy('')
    }else if(f.done){
      job.terminate()
      if(index+1<clips.length)run(index+1)
      else start()
    }else if(save)progress(f.progress)
    else{
      cache[index].push(f)
      if(f.n%5===0)progress(f.n+1)
    }
  }
  job.postMessage({settings,reference,save})
}
function load(s){
  worker?.terminate()
  worker=null
  play(false)
  ready=false
  score=s
  $('edit').disabled=false
  document.documentElement.style.setProperty('--accent',s.color)
  for(const b of $('skills').children)b.setAttribute('aria-pressed',String(b.dataset.id===s.id))
  $('name').textContent=s.title
  $('original').textContent=s.source+' · '+s.ref.map(v=>'F'+v).join(' / ')
  $('note').textContent=pair?'첫 명중을 맞춰 재생합니다. 시작과 끝의 차이는 각 안의 첫 장과 마지막 장으로 채웁니다.':s.note
  $('compare').setAttribute('aria-pressed',String(pair))
  $('ref').hidden=!pair
  clips=(pair?[false,true]:[false]).map(ref=>timing(s,drafts.get(s.id),ref))
  cache=clips.map(()=>[])
  run()
}
for(const [i,s] of scores.entries()){
  const button=document.createElement('button'),index=document.createElement('small')
  index.textContent='0'+(i+1)
  button.append(index,s.title)
  button.dataset.id=s.id
  button.style.setProperty('--tone',s.color)
  button.onclick=()=>{
    history.replaceState(null,'','?skill='+s.id)
    load(s)
  }
  $('skills').append(button)
}
$('compare').onclick=()=>{pair=!pair;load(score)}
$('loop').onclick=()=>{loop=!loop;$('loop').setAttribute('aria-pressed',String(loop))}
$('home').onclick=()=>{skipped=0;draw(first);play(true)}
$('prev').onclick=()=>seek(frame-1)
$('next').onclick=()=>seek(frame+1)
$('play').onclick=()=>{if(frame===last&&!playing)draw(first);play(!playing)}
$('scrub').oninput=e=>seek(Number(e.target.value))
$('speed').onchange=()=>{clock=performance.now()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)})
document.addEventListener('keydown',e=>{
  if(!ready||$('options').open||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,select'))return
  if(e.code==='Space'&&!e.target.matches('button'))$('play').click()
  else if(e.key==='ArrowLeft')seek(frame-1)
  else if(e.key==='ArrowRight')seek(frame+1)
  else if(e.key==='Home')$('home').click()
  else return
  e.preventDefault()
})

const inputs=$('form').elements
function fill(data){
  inputs.wind.min=score.wind-4
  inputs.wind.max=score.wind+10
  for(const el of $('form').querySelectorAll('input'))el.value=data[el.name]
}
$('edit').onclick=()=>{
  play(false)
  $('title').textContent=score.title+' 편집'
  $('unit').textContent=score.unit+' 수'
  $('error').textContent=''
  $('zip').disabled=!ready
  fill(drafts.get(score.id))
  $('options').showModal()
}
$('close').onclick=()=>$('options').close()
$('reset').onclick=()=>fill(defaults(score))
function apply(data){
  const next=parse(data)
  drafts.set(next.id,next)
  $('options').close()
  history.replaceState(null,'','?skill='+next.id)
  load(getScore(next.id))
}
$('form').onsubmit=e=>{
  e.preventDefault()
  const next=defaults(score)
  for(const el of $('form').querySelectorAll('input'))next[el.name]=el.valueAsNumber
  apply(next)
}
$('json').onclick=()=>downloadBlob(jsonBlob(drafts.get(score.id)),score.id+'.signature.json')
$('zip').onclick=()=>{
  $('options').close()
  $('edit').disabled=true
  ready=false
  run(0,true)
}
$('open').onclick=()=>$('file').click()
$('file').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  e.target.value=''
  try{
    if(file.size>16384)throw Error('16 KB 이하의 스킬 원본을 선택하세요.')
    const next=parse(JSON.parse(await file.text()))
    if($('options').open&&confirm(getScore(next.id).title+'의 이 탭 수정값을 파일 값으로 바꿀까요?'))apply(next)
  }catch(err){$('error').textContent=err instanceof SyntaxError?'올바른 JSON 파일이 아닙니다.':err.message}
}
load(score)
requestAnimationFrame(tick)
