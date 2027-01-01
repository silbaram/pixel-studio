import {createRenderClient} from '../../src/core/worker-client.js';
import {drawCaster,drawTarget,floor,composite,target,casterURL,FIELD_WIDTH,FIELD_HEIGHT} from '../combat/field.js';
import {FPS} from '../easy/frame-time.js';
import {battle} from './battle.js';
import {checkedWork,diffWork} from './work.js';

// No editor callbacks other than "inspect this particular candidate".
// Render into private backs; publish a whole row only at one common offset.
export function mountChoices(root,original,item,select,message){
  const {choices,background,scale}=item;
  if(![2,3].includes(choices.length)||![1,.5].includes(scale)||!['bright','dark'].includes(background))
    throw Error('비교 조건을 확인하세요.');
  const caster=new Image();
  caster.src=casterURL.href;
  const entries=choices.map(({doc,mode,hit,label,current},index)=>{
    if(checkedWork(doc).id!==original.id||!['patch','append','version'].includes(mode))throw Error('다른 작업의 제안입니다.');
    if(mode!=='version')diffWork(original,doc);
    const run=battle(doc,hit,scale);
    const card=document.createElement('div');
    card.innerHTML='<strong></strong><canvas></canvas><p></p><button type="button" disabled></button>';
    card.querySelector('strong').dataset.literal='';
    card.querySelector('strong').textContent=(index+1)+' · '+label;
    const canvas=card.querySelector('canvas'),button=card.querySelector('button');
    canvas.width=FIELD_WIDTH;canvas.height=FIELD_HEIGHT;
    const action=current?'현재 작업':({patch:'일부 수정',append:'레이어 추가',version:'전체 교체'})[mode];
    canvas.setAttribute('aria-label',(index+1)+'안 전투 테스트');
    button.textContent=current?'현재 작업 · 비교용':(index+1)+'안 선택 · '+action;
    button.onclick=()=>{if(!current)select(index);};
    const back=canvas.cloneNode();
    return {run,card,button,current,canvas,back,caption:card.querySelector('p'),worker:createRenderClient({timeoutMs:8000})};
  });
  root.replaceChildren();
  const grid=document.createElement('div');
  grid.id='mcp-grid';grid.append(...entries.map(e=>e.card));
  const controls=document.createElement('div');
  controls.id='mcp-playback';
  controls.innerHTML='<button type="button">함께 재생</button><button type="button">충돌로</button><input type="range" step="1" aria-label="충돌 기준 상대 프레임"><output></output>';
  const [play,reset]=controls.querySelectorAll('button'),seek=controls.querySelector('input');
  seek.min=String(-Math.max(...entries.map(e=>e.run.hit)));
  seek.max=String(Math.max(...entries.map(e=>e.run.frames-e.run.hit-1)));
  seek.value='0';
  root.append(grid,controls);
  let disposed=false,playing=false,timer,drawing=false;
  function pause(){
    clearTimeout(timer);playing=false;play.textContent='함께 재생';
  }
  async function paint(){
    if(disposed||drawing)return;
    drawing=true;
    const delta=Number(seek.value),started=performance.now();
    try{
      await caster.decode();
      for(const {back,run,worker} of entries){
        if(disposed||delta!==Number(seek.value))break;
        const ctx=back.getContext('2d'),{age,lit,snapshot}=run.at(run.hit+delta);
        floor(ctx,background==='bright');
        drawCaster(ctx,caster,age);
        drawTarget(ctx,target,lit);
        if(snapshot){
          const {frame}=await worker.renderLive(snapshot,run.recipe,{width:run.width,height:run.height});
          composite(ctx,frame);
        }
      }
      drawing=false;
      if(disposed)return;
      if(delta!==Number(seek.value))return paint();
      for(const {canvas,back,run,button,current,caption} of entries){
        const n=run.hit+delta;
        canvas.getContext('2d').drawImage(back,0,0);
        canvas.dataset.frame=String(n);
        caption.textContent=(n<0?'시작 전':n>=run.frames?'종료':'F'+n)+' · 기준 F'+run.hit+' · '+run.frames+'장';
        button.disabled=current;
      }
      controls.querySelector('output').textContent='기준 '+(delta>0?'+':'')+delta+'장';
      if(playing)timer=setTimeout(()=>{
        seek.value=String(delta>=Number(seek.max)?Number(seek.min):delta+1);
        paint();
      },Math.max(0,1000/FPS-(performance.now()-started)));
    }catch{
      if(disposed)return;
      drawing=false;pause();
      for(const e of entries)e.button.disabled=true;
      message('전투 화면 생성 실패 · 프레임을 바꿔 재시도하거나 취소하세요.');
    }
  }
  play.onclick=()=>{
    if(playing)return pause();
    playing=true;play.textContent='일시정지';
    if(seek.value==='0'||seek.value===seek.max)seek.value=seek.min;
    paint();
  };
  reset.onclick=()=>{pause();seek.value='0';paint();};
  seek.oninput=()=>{pause();paint();};
  paint();
  return {pause,dispose(){disposed=true;pause();for(const e of entries)e.worker.dispose();root.replaceChildren();}};
}
