import {composite} from '../../upstream/src/core/fx.js';
import {inspectStrike,groups,measure,width,height,frames,fps} from '../../tools/electric-study/strike-analysis.js';
import {principles,comparePlanes} from './principles.js';

const $=id=>document.getElementById(id);
const number=n=>n.toLocaleString('ko-KR');
const blank=new Uint32Array(width*height);
const views=Array.from(document.querySelectorAll('canvas'),canvas=>{
  canvas.width=width;
  canvas.height=height;
  const ctx=canvas.getContext('2d');
  const image=ctx.createImageData(width,height);
  const label=canvas.nextElementSibling;
  return ({group,n,frame},mode)=>{
    const lightOnly=mode==='light';
    composite(lightOnly?{...frame,color:blank}:frame,image.data,lightOnly?0:0x221710,mode==='color'?0:1);
    ctx.putImageData(image,0,0);
    label.textContent=groups[group].label+' · '+n+'번';
    canvas.setAttribute('aria-label',label.textContent+' · '+document.querySelector('.modes [aria-pressed="true"]').textContent);
  };
});

function describe(id,[a,b]){
  const x=measure(a.frame),y=measure(b.frame);
  if(id==='light'){
    const d=comparePlanes(a.frame,b.frame);
    return '두 장면에서 달라진 칸　색과 불투명도 '+number(d.color)+'칸 · 빛 '+number(d.light)+'칸';
  }
  if(id==='energy')return '줄기의 순백색 면적　'+number(x.white)+'칸 → '+number(y.white)+'칸 · 가산광 합성 전';
  if(id==='form')return '타격광과 지면, 입자를 분리한 줄기를 오른쪽에서 확인하세요.';
  if(id==='response')return '오른쪽은 같은 순간의 균열, 지면 전류, 그을음입니다.';
  return '오른쪽은 줄기가 사라진 뒤입니다. 남은 빛은 입자에서 나옵니다.';
}

let rule,stills,current,mode='both',animation=null;
function render(samples,reading){
  current=samples;
  views.forEach((draw,i)=>draw(samples[i],mode));
  $('reading').textContent=reading;
}
function stop(){
  if(animation!==null)cancelAnimationFrame(animation);
  animation=null;
  $('play').textContent='▶ 움직임 보기';
  render(stills,describe(rule.id,stills));
}
function play(){
  // Keep the stills intact. Each player recycles its own frame buffers.
  const players=['all',rule.focus].map(group=>({group,read:inspectStrike(group)}));
  const start=performance.now(),rate=fps*Number($('speed').value);
  let last=-1;
  function tick(now){
    const n=Math.max(0,Math.floor((now-start)*rate/1000));
    if(n>=frames)return stop();
    if(last!==n){
      render(players.map(({group,read})=>({group,n,frame:read(n)})),
        '전체와 '+groups[rule.focus].label+' 동시 재생　'+n+' / '+(frames-1)+'번 · 끝나면 비교 장면으로 돌아갑니다.');
      last=n;
    }
    animation=requestAnimationFrame(tick);
  }
  $('play').textContent='■ 비교로 복귀';
  tick(start);
}

function select(){
  const hash=location.hash;
  // Preserve bookmarked poses from the earlier four-style study.
  if(/^#(overview|fireball|ice|lightning|shield|smoke)(\/|$)/.test(hash)){
    location.replace('../archive/design-system/targets.html'+location.search+hash);
    return;
  }
  rule=principles.find(p=>'#'+p.id===hash)??principles[0];
  for(const a of $('chapters').children){
    if(a.hash==='#'+rule.id)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  $('chapter').textContent='0'+(principles.indexOf(rule)+1)+'　/　'+rule.name;
  for(const key of ['title','rule','evidence','review'])$(key).textContent=rule[key];
  stills=rule.samples.map(([group,n])=>({group,n,frame:inspectStrike(group)(n)}));
  $('inspect').href='../../tools/electric-study/strike.html#'+rule.focus+'-'+stills[0].n;
  stop();
}

principles.forEach(({id,name},i)=>{
  const a=document.createElement('a'),num=document.createElement('span');
  a.href='#'+id;
  num.textContent='0'+(i+1);
  a.append(num,name);
  $('chapters').append(a);
});
for(const button of document.querySelectorAll('.modes button'))button.onclick=()=>{
  mode=button.value;
  for(const b of button.parentElement.children)b.setAttribute('aria-pressed',b===button);
  document.querySelector('.pair').classList.toggle('light',mode==='light');
  render(current,$('reading').textContent);
};
$('play').onclick=()=>animation===null?play():stop();
$('speed').onchange=()=>{if(animation!==null){stop();play()}};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&animation!==null)stop()});
window.addEventListener('hashchange',select);
select();
