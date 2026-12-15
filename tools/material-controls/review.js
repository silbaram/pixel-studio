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
  glow:'잔광은 시간에 따라 사라집니다. 서리별의 광선과 달무리의 가장자리가 밝은 배경에서 어떻게 보이는지 확인해 보세요.',
  body:'불씨가 커졌다 작아지는 속도와 회전별의 표면 회전을 비교해 보세요.',
  trail:'꼬리의 끝을 위아래로 휘었습니다. 혜성비에서는 입자가 이동하는 속도도 달라집니다.',
  shards:'기본값은 사방으로 퍼집니다. 솟는 불티는 위로, 얼음 부채는 오른쪽으로 모입니다.',
  smoke:'잿빛 기둥은 오른쪽으로 올라갑니다. 서리 안개는 왼쪽으로 흐르며 재생 길이의 75%에서 사라집니다.'
};
let views=[],seconds=0,end=0,running=false,last=0;

function add(section,cue,name){
  const project=createCatalogCueProject(cue,42);
  const canvas=el('canvas'),fig=el('figure'),caption=el('figcaption',name);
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
  for(const btn of $('nav').children)btn.setAttribute('aria-pressed',String(btn.dataset.role===spec.material));
  stage.replaceChildren();
  for(const sample of materialPresets(spec.id)){
    const section=el('section'),cue=createGuidedCue(spec.id);
    cue.options.style=sample.options.style;
    section.append(el('h2',cue.options.style));
    add(section,cue,'기본값');
    add(section,applyMaterialPreset(cue,sample),sample.name);
    stage.append(section);
  }
  $('#hint').textContent=hints[spec.material];
  time.max=end;
  seconds=.3*spec.duration;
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
  btn.onclick=()=>select(spec);
  $('nav').append(btn);
}
play.onclick=()=>toggle(!running);
time.oninput=()=>{toggle(false);seconds=time.valueAsNumber;draw();};
$('#bright').onchange=draw;
$('nav').querySelector('[data-role="shards"]').click();
requestAnimationFrame(tick);
