import {createGuidedCue,createCatalogCueProject} from '../../src/core/guided-authoring.js';
import {renderProject} from '../../src/core/runtime.js';
import {personalMaterials} from '../../src/effects/stage-materials.js';
import {materialPresets,applyMaterialPreset} from '../../src/effects/material-presets.js';

const el=(tag,text)=>{
  const node=document.createElement(tag);
  if(text)node.textContent=text;
  return node;
};
const $=sel=>document.querySelector(sel);
const time=$('#time'),play=$('#play'),stage=$('#comparison');
const hints={
  beam:'광선은 왼쪽에서 오른쪽으로 이동합니다. 마지막에 섬광선은 바로 꺼지고, 서리 곡선은 끝으로 모이고, 별빛 나선은 서서히 사라집니다.',
  glow:'잔광은 중심이 넓고 끝이 흐려집니다. 서리별의 빛살과 달무리의 반경 변화를 재생해 보세요.',
  body:'불씨는 중심이 작고 주위가 밝습니다. 회전별에서는 위성 세 개가 별 앞뒤를 돕니다.',
  trail:'불꽃 꼬리의 휨과 혜성비의 입자 밀도, 물결 리본 세 가닥의 움직임을 비교해 보세요.',
  shards:'솟는 불티는 위로 퍼졌다가 떨어집니다. 얼음 부채는 수평으로, 별빛은 회전하며 퍼집니다.',
  smoke:'잿빛 기둥은 좁게 모이고 서리 안개는 옆으로 퍼집니다. 소용돌이는 흔들리며 중심으로 줄어듭니다.',
  ring:'세 프리셋 모두 전체 고리입니다. 바깥으로 퍼지는 파문, 안쪽으로 모이는 고리, 퍼졌다 돌아오는 파동을 비교해 보세요.'
};
let views=[],seconds=0,end=0,running=false,last=0;

function add(section,cue,name){
  const project=createCatalogCueProject(cue,42);
  const canvas=el('canvas'),fig=el('figure'),caption=el('figcaption',name);
  canvas.dataset.effect=cue.effect;
  canvas.width=project.width;
  canvas.height=project.height;
  caption.append(el('span',project.duration.toFixed(2)+'초'));
  fig.append(caption,canvas);
  section.append(fig);
  views.push({project,ctx:canvas.getContext('2d')});
  end=Math.max(end,project.duration);
}
function draw(){
  const background=$('#bright').checked?'#d5dce3':'#0a1019';
  for(const {project,ctx} of views){
    const {width,height}=project;
    if(seconds>=project.duration){
      ctx.fillStyle=background;
      ctx.fillRect(0,0,width,height);
    }else{
      const {rgba}=renderProject(project,seconds,{background});
      ctx.putImageData(new ImageData(rgba,width,height),0,0);
    }
  }
  time.value=seconds;
  $('#clock').textContent=seconds.toFixed(2)+'초';
}
function select(spec){
  views=[];end=0;last=0;
  $('#pixel-review').hash=spec.material;
  for(const btn of $('nav').children)btn.setAttribute('aria-pressed',String(btn.dataset.role===spec.material));
  stage.replaceChildren();
  for(const sample of materialPresets(spec.id)){
    const section=el('section'),cue=createGuidedCue(spec.id);
    cue.options.style=sample.options.style;
    // A ring's style chooses the visible half. Compare the same motion in
    // each column so the other changes can be seen against that motion.
    if(spec.material==='ring')cue.options.expansion=sample.options.expansion;
    section.append(el('h2',sample.options.expansion??cue.options.style));
    add(section,cue,'기본값');
    add(section,applyMaterialPreset(cue,sample),sample.name);
    stage.append(section);
  }
  $('#hint').textContent=hints[spec.material];
  time.max=end;
  seconds=(spec.material==='ring' ? .56 : .3)*spec.duration;
  draw();
}
function toggle(on){
  running=on;
  last=0;
  play.textContent=on?'일시 정지':'재생';
}
function tick(now){
  if(running){
    if(!last)last=now;
    if(now-last>=1000/30){
      seconds=(seconds+(now-last)/($('#slow').checked?2000:1000))%end;
      last=now;
      draw();
    }
  }
  requestAnimationFrame(tick);
}
for(const spec of personalMaterials){
  if(!materialPresets(spec.id).length)continue;
  const btn=el('button',spec.material==='body'?'구체':spec.label);
  btn.dataset.role=spec.material;
  btn.onclick=()=>{
    select(spec);
    history.replaceState(null,'','#'+spec.material);
  };
  $('nav').append(btn);
}
play.onclick=()=>toggle(!running);
time.oninput=()=>{toggle(false);seconds=time.valueAsNumber;draw();};
$('#bright').onchange=draw;
const buttons=Array.from($('nav').children);
const initial=buttons.find(b=>b.dataset.role===location.hash.slice(1))??$('nav [data-role="shards"]');
select(personalMaterials.find(m=>m.material===initial.dataset.role));
requestAnimationFrame(tick);
