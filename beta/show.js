'use strict'
const {skills:source,width,height,tile,cols}=window.PIXEL_BETA
const en=document.documentElement.lang==='en'
const copy={
  ice:['Frost Shatter','fine shards','An ice lance pierces the target. Splinters fly first, then heavy crystals fall and frost spreads across the floor.'],
  fire:['Fireburst','embers','A fireball bursts against the target’s chest. Embers carry its momentum forward.'],
  slash:['Triple Slash','sparks','Dash in, slash down, cut back up, then finish with a two-handed overhead strike.'],
  meteor:['Meteor Fall','rock chips','A tumbling meteor picks up speed and cracks the ground. Flames linger as the rocks settle.'],
  bolt:['Thunderbolt','sparks','Lightning arcs across the ground. Two frames later, current crawls up the target and fades.']
}
const skills=en?source.map(s=>{
  const [title,unit,note]=copy[s.id]
  return {...s,title,unit,note}
}):source
const $=id=>document.getElementById(id)
const screenCanvas=$('screen'), ctx=screenCanvas.getContext('2d')
const field=document.createElement('canvas'), paint=field.getContext('2d')
field.width=width
field.height=height
const film=document.querySelector('video')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
// Centre X, top, view height, minimum width, and thumbnail focus.
const cameras={
  ice:[408,276,252,632,63],fire:[438,164,412,716,69],slash:[346,266,286,542,51],
  meteor:[406,32,538,716,60],bolt:[332,46,480,492,54]
}
let skill=skills[0], wind=1, power=1, take, frame=0, images, ticket=0
let playing=false, userPaused=false, start=0, timer=0
const languageLinks=document.querySelectorAll('[data-language]')
// Pass only public demo settings. Keep file:// and static subpaths independent of storage.
function languageURLs(){
  const params=new URLSearchParams({skill:skill.id,wind,power})
  if(!$('controls').hidden)params.set('lab','1')
  if(userPaused&&images)params.set('hold',frame)
  for(const a of languageLinks){
    const section=a.closest('#film')?'#film':location.hash
    a.href=(en?'index.html?':'en.html?')+params+section
  }
}
function load(src){
  const image=new Image()
  image.src='art/'+src+'.png'
  return image.decode().then(()=>image)
}
const ground=load('arena')
function project(background=images[0]){
  const [center,top,h,min]=cameras[skill.id]
  const ratio=screenCanvas.clientWidth/screenCanvas.clientHeight
  const w=Math.max(min,Math.round(h*ratio))
  const viewH=Math.max(h,Math.round(w/ratio))
  const left=Math.round(w/2)-center, y=Math.round((viewH-h)/2)-top
  if(screenCanvas.width!==w||screenCanvas.height!==viewH){
    screenCanvas.width=w
    screenCanvas.height=viewH
    ctx.imageSmoothingEnabled=false
  }
  ctx.fillStyle='#0b1427'
  ctx.fillRect(0,0,w,viewH)
  // Extend only the empty arena outside the camera. Never reflect the actors.
  for(let i=Math.floor(-left/width);left+i*width<w;i++){
    if(i===0)continue
    ctx.save()
    ctx.translate(left+(i+(i&1))*width,y)
    if(i&1)ctx.scale(-1,1)
    ctx.drawImage(background,0,0)
    ctx.restore()
  }
  ctx.drawImage(field,left,y)
}
function show(n){
  if(!images)return
  frame=n
  $('frame').value=n
  $('time').textContent='F'+String(n).padStart(3,'0')+' / '+take.sequence.length
  paint.drawImage(images[0],0,0)
  const map=skill.frames[take.sequence[n]]
  for(let i=0;i<map.length;i+=2){
    const dest=map[i], index=map[i+1]
    paint.drawImage(images[1+Math.floor(index/(cols*cols))],
      index%cols*tile,Math.floor(index/cols)%cols*tile,tile,tile,
      (dest*tile)%width,Math.floor(dest*tile/width)*tile,tile,tile)
  }
  project()
  if(!playing)languageURLs()
}
function tick(now){
  if(!playing)return
  const n=Math.floor(Math.max(0,now-start)*30/1000)%take.sequence.length
  if(n!==frame)show(n)
  timer=requestAnimationFrame(tick)
}
function run(on){
  cancelAnimationFrame(timer)
  playing=on&&!!images
  $('play').textContent=playing?'Ⅱ':'▶'
  $('play').title=en?(playing?'Pause':'Play'):(playing?'일시 정지':'재생')
  $('play').setAttribute('aria-label',$('play').title)
  if(playing){
    userPaused=false
    film.pause()
    start=performance.now()-frame*1000/30
    timer=requestAnimationFrame(tick)
  }
  languageURLs()
}
function mark(id,index){
  Array.from($(id).children).forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
}
function scene(auto,held){
  run(false)
  mark('wind',wind)
  mark('power',power)
  take=skill.variants[wind*3+power]
  $('frame').max=take.sequence.length-1
  const hits='F'+take.hits.join(' / F')
  $('values').textContent=en
    ?'Windup '+take.wind+'f · Hit '+hits+'\n'+take.count+' '+skill.unit+' · Recoil '+take.reaction+'%'
    :'시전 '+take.wind+'프레임 · 명중 '+hits+'\n'+skill.unit+' '+take.count+'개 · 반동 '+take.reaction+'%'
  show(held??(auto?0:skill.still+take.hits[0]-skill.variants[4].hits[0]))
  if(auto)run(true)
}
async function choose(s,auto=true,initial){
  const current=++ticket
  run(false)
  images=null
  skill=s
  wind=initial?.wind??1
  power=initial?.power??1
  languageURLs()
  document.body.style.setProperty('--accent',s.color)
  const poster=$('poster')
  poster.src='art/'+s.id+'-cover.png'
  poster.alt=s.title+(en?' on impact':' 명중 장면')
  poster.hidden=false
  // Use the final camera while a large sheet is decoding.
  Promise.all([ground,poster.decode()]).then(([background])=>{
    if(ticket!==current||images)return
    paint.drawImage(poster,0,0)
    project(background)
    poster.hidden=true
  }).catch(()=>{/* A failed cover doesn't prevent playback of intact sheets. */})
  $('name').textContent=s.title
  $('note').textContent=s.note
  screenCanvas.setAttribute('aria-label',s.title+(en?' combat preview':' 전투 장면'))
  mark('choices',skills.indexOf(s))
  const buttons=document.querySelectorAll('.transport button, input, aside button')
  buttons.forEach(b=>b.disabled=true)
  $('message').textContent=en?'Loading attack…':'장면 준비 중…'
  $('values').textContent=$('time').textContent=''
  try{
    const loaded=await Promise.all([ground,...Array.from({length:s.pages},(_,i)=>load(s.id+'-'+i))])
    if(current!==ticket)return
    images=loaded
    $('message').textContent=''
    buttons.forEach(b=>b.disabled=false)
    scene(auto&&!motion.matches&&!document.hidden&&film.paused&&screenCanvas.getBoundingClientRect().bottom>0,initial?.hold)
    $('poster').hidden=true
  }catch(e){
    if(current===ticket)$('message').textContent=en?'Could not load this attack. Extract the entire ZIP and try again.':'장면을 열 수 없습니다. 전체 폴더를 다시 풀어 주세요.'
  }
}
function button(id,text,action){
  const b=document.createElement('button')
  b.textContent=text
  b.onclick=action
  $(id).append(b)
  return b
}
for(const s of skills){
  const b=button('choices',s.title,()=>choose(s))
  const img=new Image(), focus=cameras[s.id][4]
  img.src='art/'+s.id+'-cover.png'
  img.alt=''
  b.style.setProperty('--tint',s.color)
  b.style.setProperty('--center',focus+'%')
  b.style.setProperty('--dx',-focus+'%')
  b.append(img)
}
const windLabels=en?['Short','Default','Long']:['짧게','기본','길게']
const powerLabels=en?['Light','Default','Heavy']:['가볍게','기본','강하게']
windLabels.forEach((title,i)=>button('wind',title,()=>{wind=i;scene(!motion.matches)}))
powerLabels.forEach((title,i)=>button('power',title,()=>{power=i;scene(!motion.matches)}))
$('reset').onclick=()=>{wind=power=1;scene(!motion.matches)}
function pauseByUser(){
  userPaused=true
  run(false)
}
$('play').onclick=()=>playing?pauseByUser():run(true)
$('restart').onclick=()=>{show(0);run(true)}
$('frame').oninput=e=>{pauseByUser();show(+e.target.value)}
$('hit').onclick=()=>{pauseByUser();show(take.hits.find(n=>n>frame)??take.hits[0])}
film.onplay=()=>{if(!film.paused)run(false)}
motion.onchange=()=>run(false)
document.addEventListener('visibilitychange',()=>{if(document.hidden)run(false)})
new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting)run(false)
}).observe(screenCanvas)
new ResizeObserver(()=>{if(images)project()}).observe(screenCanvas)
let iceRequested=false
function panel(edit){
  $('controls').hidden=!edit
  $('try').href=edit?'#gallery':'#lab'
  $('try').textContent=en?(edit?'Showcase　←':'Tune an attack　↗'):(edit?'쇼케이스로　←':'직접 바꿔보기　↗')
  languageURLs()
}
function route(){
  const edit=location.hash==='#lab'
  const openIce=edit&&iceRequested
  iceRequested=false
  if(['#film','#guide','#rights'].includes(location.hash)){
    run(false)
    return
  }
  film.pause()
  panel(edit)
  if(openIce)return choose(skills[0],!userPaused)
  if(images){
    if(edit&&(userPaused||playing))return
    if(!edit)wind=power=1
    scene(!motion.matches&&!userPaused)
  }
}
// Native anchors still scroll and manage history. Only a changed hash emits hashchange.
for(const link of document.querySelectorAll('a[href="#lab"]')){
  link.addEventListener('click',event=>{
    if(link.hash!=='#lab'||event.defaultPrevented||event.button!==0||
      event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
    iceRequested=link.id==='iceDemo'
    if(location.hash==='#lab')route()
  })
}
window.addEventListener('hashchange',route)
const params=new URLSearchParams(location.search)
const initialSkill=skills.find(s=>s.id===params.get('skill'))??skills[0]
const level=key=>/^[012]$/.test(params.get(key))?Number(params.get(key)):1
const initial={wind:level('wind'),power:level('power')}
const held=params.get('hold')
if(/^\d{1,3}$/.test(held)&&Number(held)<initialSkill.variants[initial.wind*3+initial.power].sequence.length){
  initial.hold=Number(held)
  userPaused=true
}
if(params.get('lab')==='1')panel(true)
route()
choose(initialSkill,!userPaused,initial)
