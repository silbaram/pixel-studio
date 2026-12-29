import {fx} from '../../src/core/runtime.js';
import {composite} from '../../upstream/src/core/fx.js';
import {balance,canister,causeNames,drawingsOf,effects,ground,lean,outline,plate,sides,smokeCause,smokeCue,smokeDrawing} from './drawings.js';

const $=selector=>document.querySelector(selector),name=$('main').dataset.effect;
const {edition,kinds,last,length,seeds,shown}=effects[name],editions=drawingsOf(name);
const time=$('#time'),play=$('#play'),speed=$('#speed'),seed=$('#seed'),zoom=$('#zoom'),light=$('#light'),show=$('#show');
// The part of a drawing that is shown, counted from where the effect stands.
// The closest size shows the smoke at the height where it repeats itself.
const {views,labels,version,third,frames,low}={
  bomb:{
    views:{1:{width:220,height:150,left:122,top:138},2:{width:220,height:150,left:122,top:138},4:{width:116,height:100,left:66,top:94}},
    labels:{whole:'전체 효과',cloud:'연막 덩이만 · 픽셀 무늬 재료',vapour:'흩어지는 결만 · 수증기 재료'},
    version:'크고 작은 덩이',third:f=>'명암의 쏠림 '+lean(f).toFixed(2),frames:{29:' 착지',[last]:' 마지막 연기'},
    low:(drawing,f)=>'연막탄 '+(frame<45?'-':Math.round(drawing.canister(frame)*100)+'%')+' 보임 · 바닥 6칸 안의 연기 '+ground(drawing.at,f,6).cells+'칸'
  },
  blast:{
    views:{1:{width:250,height:214,left:125,top:194},2:{width:250,height:214,left:125,top:194},4:{width:140,height:120,left:70,top:122}},
    labels:{whole:'전체 효과',smoke:'연기만 · 연기 입자 재료'},
    version:'말려 오르는 연기',third:(f,at)=>'좌우 면적비 '+sides(at,f).share.toFixed(2),frames:{[last]:' 마지막 연기'},
    low:(drawing,f)=>{
      const {touch:[left,right],low,share,centre}=balance(drawing.at,f),side=centre<0?'왼쪽':'오른쪽';
      return '바닥 5줄에 닿은 너비 왼쪽 '+left+' · 오른쪽 '+right+'칸 · 바닥 20줄의 연기 '+Math.round(low)+
        ' · 좌우 면적차 '+Math.round(share*100)+'% · 무게중심 '+side+' '+Math.abs(centre).toFixed(1)+'칸 · 기둥과 끊긴 짙은 바닥 '+plate(drawing.at,f).apart+'열';
    }
  }
}[name];
const colors={dark:'#101721',bright:'#dde2eb'};
const causes={size:'크기 차이를 뺌',flow:'말리는 흐름을 뺌',tear:'찢겨 흩어짐을 뺌'};
let drawings,lows={},view,frame=shown[2],request=null,since=null,loading=0;

function stage(id,back,label){
  const box=document.createElement('div'),canvas=document.createElement('canvas');
  box.className='stage'+(back==='bright'?' bright':'');
  Object.assign(canvas.dataset,{name:id,back});
  canvas.setAttribute('aria-label',label+', '+(back==='dark'?'어두운 배경':'밝은 배경'));
  box.append(canvas);
  return box;
}
const line=(tag,textContent)=>Object.assign(document.createElement(tag),{textContent});
const names=Object.fromEntries(editions.map((e,i)=>[e,i?version+' '+i+'차':'원본']));
for(const box of document.querySelectorAll('[data-edition]')){
  const e=box.dataset.edition,output=line('output','');
  output.dataset.low=e;
  box.before(output);
  for(const [kind,label] of Object.entries(labels)){
    box.append(line('p',label));
    for(const back of Object.keys(colors))box.append(stage(kind+e,back,names[e]+', '+label));
  }
}
for(const [id,label] of [['whole','원본'],['whole'+edition,version],...causeNames.map(id=>[id,causes[id]])]){
  const item=document.createElement('div'),output=line('output','');
  output.dataset.cause=id;
  item.append(line('p',label),stage(id,'bright',label),output);
  $('#cause-list').append(item);
}
const all=[...document.querySelectorAll('canvas')],versions=[...document.querySelectorAll('.versions canvas')];
const seen=canvas=>!canvas.closest('figure[hidden]'),seenEditions=()=>editions.filter(e=>!$('[data-edition="'+e+'"]').closest('figure[hidden]'));

// Keep what can be seen of every drawn frame, so a second round never waits.
function cached({read,x,y}){
  const {width,height,left,top}=views[1],frames=[];
  return n=>frames[n]??=crop(read(n));
  function crop(f){
    const out={w:width,h:height,color:new Uint32Array(width*height),light:new Uint32Array(width*height)};
    for(let row=0;row<height;row++){
      const line=y-top+row,from=line*f.w+x-left;
      if(line<0||line>=f.h)continue;
      for(let column=Math.max(0,left-x);column<Math.min(width,f.w-x+left);column++){
        out.color[row*width+column]=f.color[from+column];
        out.light[row*width+column]=f.light[from+column];
      }
    }
    return out;
  }
}
function load(value){
  drawings={};
  for(const e of editions){
    for(const kind of Object.keys(kinds))drawings[kind+e]=cached(smokeDrawing(name,kind,value,e||undefined));
    // The floor is measured on the layers' own frames, also outside the view.
    const whole=smokeDrawing(name,name==='bomb'?'whole':'smoke',value,e||undefined);
    lows[e]={at:whole,read:whole.read,canister:name==='bomb'?canister(whole):null};
  }
  for(const id of causeNames)drawings[id]=cached(smokeCause(name,id,value));
}
function paint(canvas){
  const source=drawings[canvas.dataset.name](frame),back=colors[canvas.dataset.back],base=views[1];
  const image=new ImageData(source.w,source.h),c=canvas.getContext('2d');
  composite(source,image.data,fx.hex(back),light.checked?1:0);
  c.fillStyle=back;
  c.fillRect(0,0,view.width,view.height);
  c.putImageData(image,view.left-base.left,view.top-base.top);
}
function draw(){
  time.value=frame;
  $('#clock').textContent=frame+' / '+(length-1)+'번 · '+(frame/30).toFixed(2)+'초';
  time.setAttribute('aria-valuetext',frame+'번 프레임');
  for(const button of $('#frames').children)button.setAttribute('aria-pressed',String(Number(button.value)===frame));
  // The causes and the counts wait while playing, so they never slow it down.
  const match=$('#match');
  if(request===null){
    all.filter(seen).forEach(paint);
    const wholes=editions.map(e=>drawings['whole'+e](frame));
    const differ=(p,q)=>p.color.reduce((n,v,i)=>n+(v!==q.color[i]||p.light[i]!==q.light[i]),0);
    // Each version against the one before it.
    const counts=wholes.slice(1).map((f,i)=>differ(wholes[i],f)),steps=['원본과 1차','1차와 2차','2차와 3차','3차와 4차'];
    match.textContent=frame+'번의 전체 효과에서 달라진 칸: '+counts.map((n,i)=>steps[i]+' '+n+'개').join(', ');
    counts.forEach((n,i)=>{match.dataset[['count','second','third','fourth'][i]]=n;});
    for(const output of document.querySelectorAll('[data-low]')){
      const drawing=lows[output.dataset.low];
      output.textContent=low(drawing,drawing.read(frame));
    }
    for(const output of document.querySelectorAll('[data-cause]')){
      const f=drawings[output.dataset.cause](frame),{pieces,torn}=outline(f),{left:x,top:y}=views[1];
      output.textContent='조각 '+pieces+'개 · 윤곽의 찢김 '+torn.toFixed(1)+' · '+third(f,{x,y});
      Object.assign(output.dataset,{pieces,torn});
    }
    $('#causes').classList.remove('waiting');
  }else{
    versions.filter(seen).forEach(paint);
    if(!match.dataset.count)return;
    match.textContent='재생을 멈추면 달라진 칸을 셉니다.';
    delete match.dataset.count;
    for(const output of document.querySelectorAll('[data-low]'))output.textContent='재생을 멈추면 이 그림을 잽니다.';
    $('#causes').classList.add('waiting');
  }
}
// The link to what is on screen, so a reload or a shared link opens it again:
// a still, or a round that starts from this frame at this speed.
function address(playing=false){
  const query=new URLSearchParams({seed:seed.value,frame});
  if(!light.checked)query.set('light',0);
  if(zoom.value!=='1')query.set('zoom',zoom.value);
  if(show?.value)query.set('show',show.value);
  if(speed.value!=='1')query.set('speed',speed.value);
  if(playing)query.set('play',1);
  history.replaceState(null,'','?'+query);
}
function tick(now){
  since??=now;
  const interval=1000/(30*Number(speed.value)),steps=Math.floor((now-since)/interval);
  if(steps>0){
    since+=steps*interval;
    frame=(frame+steps)%length;
    draw();
  }
  request=requestAnimationFrame(tick);
}
function pause(){
  loading++;
  cancelAnimationFrame(request);
  request=null;
  play.textContent='▶ 재생';
}
function seek(n){
  pause();
  frame=n;
  draw();
}
play.onclick=async()=>{
  const busy=play.textContent!=='▶ 재생';
  pause();
  if(busy){draw();return address();}
  address(true);
  // Draw every frame once before the clock starts, without freezing the page.
  const run=loading,wanted=Object.keys(kinds).flatMap(kind=>seenEditions().map(e=>kind+e));
  let shownAt=0;
  for(let n=0;n<length;n++)for(const id of wanted){
    drawings[id](n);
    if(performance.now()-shownAt<40)continue;
    play.textContent='준비 '+Math.floor(n/length*100)+'%';
    await new Promise(done=>setTimeout(done));
    if(run!==loading)return;
    shownAt=performance.now();
  }
  since=null;
  request=requestAnimationFrame(tick);
  play.textContent='Ⅱ 일시 정지';
};
speed.onchange=()=>{since=null;address(request!==null);};
time.oninput=()=>seek(time.valueAsNumber);
// Once per drag: browsers limit how often a page may change its address.
time.onchange=()=>address();
function resize(){
  view=views[zoom.value];
  $('main').classList.toggle('close',zoom.value!=='1');
  $('main').style.setProperty('--size',view.width*Number(zoom.value)+'px');
  for(const canvas of all)Object.assign(canvas,{width:view.width,height:view.height});
  // On a narrow screen the middle of the effect is what shows first.
  for(const {parentElement:box} of all)box.scrollLeft=(box.scrollWidth-box.clientWidth)/2;
}
light.onchange=()=>{draw();address(request!==null);};
// Only some of the versions, larger beside each other: `3-4` are the third and the fourth.
function choice(){
  const wanted=show?.value?show.value.split('-').map(Number):null;
  for(const box of document.querySelectorAll('.versions [data-edition]'))box.closest('figure').hidden=!!wanted&&!wanted.includes(editions.indexOf(box.dataset.edition));
  $('main').classList.toggle('some',!!wanted);
  resize();
}
if(show)show.onchange=()=>{
  pause();
  choice();
  draw();
  address();
};
zoom.onchange=()=>{resize();if(request===null)draw();address(request!==null);};
// Only a drawing under review needs a file. The others are in the editor's list.
for(const button of document.querySelectorAll('[data-review]'))button.onclick=async()=>{
  const {saveReview}=await import('../review-file.js'),e=button.dataset.review;
  saveReview(smokeCue(name,'whole',seed.valueAsNumber,e),names[e]+' 검토',e+'-seed'+seed.value+'.guided.json');
};
function choose(value){
  pause();
  seed.value=value;
  for(const button of $('#presets').children)button.setAttribute('aria-pressed',String(Number(button.value)===value));
  load(value);
  draw();
  address();
}
const valid=value=>Number.isInteger(value)&&value>=0&&value<=999999;
seed.onchange=()=>choose(valid(seed.valueAsNumber)?seed.valueAsNumber:seeds[0]);
const button=(value,label)=>Object.assign(document.createElement('button'),{value,textContent:label});
for(const value of seeds){
  const b=button(value,value);
  b.onclick=()=>choose(value);
  $('#presets').append(b);
}
for(const n of [...shown,last,length-1,0]){
  const b=button(n,n+'번'+(frames[n]??(n===length-1?' 끝':n?'':' 처음')));
  b.onclick=()=>{seek(n);address();};
  $('#frames').append(b);
}
time.max=length-1;
const query=new URLSearchParams(location.search),wanted=Number(query.get('frame'));
if(query.get('frame')&&Number.isInteger(wanted)&&wanted>=0&&wanted<length)frame=wanted;
light.checked=query.get('light')!=='0';
if(['2','4'].includes(query.get('zoom')))zoom.value=query.get('zoom');
if(['0.25','0.5'].includes(query.get('speed')))speed.value=query.get('speed');
if(show&&[...show.options].some(o=>o.value===query.get('show')))show.value=query.get('show');
choice();
choose(query.get('seed')&&valid(Number(query.get('seed')))?Number(query.get('seed')):seeds[0]);
if(query.get('play')==='1')play.click();
