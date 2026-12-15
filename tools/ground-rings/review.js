import {ringPresets} from '../../src/effects/ground-ring-presets.js';
import {reviewRing,pixels,width,height} from './compare.js';

const $=id=>document.getElementById(id);
const notes=[
  '바닥을 스치는 주황색 띠가 빠르게 커집니다. 앞쪽은 밝아지고 뒤쪽은 더 옅게 사라집니다.',
  '하얀 띠의 두께가 점차 가늘어집니다. 확산이 끝난 뒤에도 고리와 양끝의 푸른빛이 잠깐 남습니다.',
  '처음에는 흰색과 주황색으로 번쩍이고, 중간부터 안쪽이 돌빛으로 바뀝니다.',
  '공중에서 커지는 구가 바닥에 닿는 반경을 반영했습니다. 원본의 검은 별에 가려졌던 빛이 프리셋에서는 조금 더 보입니다.'
];
const canvases=[$('reference'),$('result')];
for(const c of canvases){c.width=width;c.height=height;}
let data,d,index,playing=false,baseTime=0;
const mode=()=>$('actor').checked?'stack':'single';
function paint(){
  const i=$('frame').valueAsNumber,row=data.frames[i],key=mode();
  const pair=row[key];
  for(const [j,f] of pair.entries()){
    const bytes=pixels(f,$('bright').checked);
    if($('highlight').checked&&j===1){
      for(let k=0;k<f.color.length;k++){
        if(pair[0].color[k]!==f.color[k]||pair[0].light[k]!==f.light[k])
          bytes.set([255,25,120,255],k*4);
      }
    }
    canvases[j].getContext('2d').putImageData(new ImageData(bytes,width,height),0,0);
  }
  const m=row.metrics[key];
  $('metric').textContent='현재 차이　색상 '+m.color+' px　발광 '+m.light+' px';
  $('clock').textContent=(i+1)+' / '+d.frames+'　'+(i/30).toFixed(2)+'초';
  $('native').textContent='원본 '+(d.first+i)+'F';
  $('profile').textContent=d.name+' · '+(d.frames/30).toFixed(2)+'초';
}
function pause(){
  playing=false;
  $('play').textContent='재생';
}
function jump(i){
  pause();$('frame').value=i;paint();
}
function report(){
  const stats=data.frames.map(f=>f.metrics[mode()]);
  const changed=stats.filter(m=>m.color||m.light);
  $('diff').hidden=!changed.length;
  $('diff').onclick=()=>{$('highlight').checked=true;jump(stats.indexOf(changed[0]));};
  $('summary').textContent=d.name+'　'+(stats.length-changed.length)+' / '+d.frames+'프레임 일치';
  const light=stats.reduce((n,m)=>n+m.light,0);
  $('detail').textContent=notes[index]+(light?' 전체 발광 차이는 '+light+'픽셀이며 채널별 최대 밝기 차이는 '+Math.max(...stats.map(m=>m.delta))+'/255입니다.':'');
}
function select(i){
  index=i;d=ringPresets[i];data=reviewRing(d);
  [...$('presets').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  $('frame').max=d.frames-1;
  report();jump(Math.floor(d.frames*.34));
}
ringPresets.forEach((item,i)=>{
  const b=document.createElement('button');
  b.textContent=item.name;b.onclick=()=>select(i);
  $('presets').append(b);
});
$('start').onclick=()=>jump(0);
$('peak').onclick=()=>jump(data.peak);
$('end').onclick=()=>jump(d.frames-1);
$('frame').oninput=()=>jump($('frame').valueAsNumber);
for(const id of ['actor','bright','highlight'])$(id).onchange=()=>{report();paint();};
$('play').onclick=()=>{
  if(playing){pause();return;}
  playing=true;$('play').textContent='일시 정지';
  baseTime=performance.now()-$('frame').valueAsNumber*1000/15;
};
function tick(now){
  if(playing){
    const i=Math.floor((now-baseTime)*15/1000)%d.frames;
    if(i!==$('frame').valueAsNumber){$('frame').value=i;paint();}
  }
  requestAnimationFrame(tick);
}
select(Math.max(0,ringPresets.findIndex(d=>d.id===location.hash.slice(1))));
requestAnimationFrame(tick);
