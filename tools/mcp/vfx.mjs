import {basename} from 'node:path';
import {compileGuidedDocument} from '../../src/core/guided-authoring.js';
import {save} from './files.mjs';
import {generated,versionTool} from './versions.mjs';
import {prepareRecipePreview} from '../../src/core/skill-recipe.js';
import {checkPlan,planEnd,PLAN_LIMITS} from '../../studio/ai/plan.js';
import {planMaterials,planMaterial,candidatesFor} from '../../studio/ai/plan-materials.js';
import {buildPlan} from '../../studio/ai/plan-document.js';
import {FPS,frameTime} from '../../studio/easy/frame-time.js';
import {encodePNG} from '../png.mjs';
import {putRgbaCell} from './frames.mjs';
import {checkArguments,tools} from './schema.mjs';

const rules={
  fps:FPS,maxLayers:PLAN_LIMITS.layers,latestStart:PLAN_LIMITS.start,coordinateLimit:PLAN_LIMITS.place,
  time:'F0 시작. launch.frame ≤ hit.frame. when=launch/flight는 발사, hit는 충돌, free는 F0에 gap을 더합니다. gap 기본 0.',
  duration:'frames=0 또는 생략은 비행이면 충돌까지, 그 외는 재료 기본 길이. once는 수명까지, loop는 반복, stretch는 지정 길이로 재생. 비행은 충돌 후 최대 '+PLAN_LIMITS.linger+'장.',
  position:'중앙 기준 px. x 오른쪽, y 아래. place=path는 flight에서 발사→충돌 직선 이동. follow는 다른 레이어 id로 한 단계만. x,y는 상대 위치이며 기본 0.',
  anchor:'on=air는 공중, floor는 지면 기준입니다. 바닥 재료는 지면선 y를 맞추세요. 공중 폭발이라면 지면은 보통 충돌보다 25~45px 아래입니다.',
  timing:'비행에는 launch.frame < hit.frame이 필요합니다. frames는 0~255이고 재료별 most가 상한입니다. 한번만 재생되는 비행체가 먼저 끝나면 loop 동작을 확인하세요.',
  settings:'motion별 settings의 키만 사용. 값은 재료 settings의 범위·선택지에 따릅니다. room은 평상시 좌·상·우·하 공간 추정치입니다. fadeIn/Out 기본 0장.'
};

const normalize=s=>String(s).normalize('NFC').toLowerCase().replace(/\s+/g,'');
const compact=({id,name,about,kind,motions})=>({id,name,kind,about,motions:motions.map(m=>m.id)});
function search({query='',offset=0,limit=10}){
  const q=normalize(query),words=query.trim().split(/\s+/).map(normalize);
  // A direct name or motion match ranks above thematic suggestions. The
  // unfiltered catalog is also pageable, even for materials without keywords.
  const score=m=>{
    const names=[m.id,m.name,...m.motions.flatMap(x=>[x.id,x.name]),...m.settings.flatMap(s=>s.values??[])].map(normalize);
    if(names.includes(q))return 4;
    if(names.some(s=>s.includes(q)))return 3;
    const haystack=[...names,normalize(m.about)].join(' ');
    return words.every(w=>haystack.includes(w))?2:0;
  };
  const matches=q?planMaterials.map(m=>[m,score(m)]).filter(([,n])=>n).sort((a,b)=>b[1]-a[1]).map(([m])=>m):planMaterials;
  const end=offset+limit;
  return {catalogSize:planMaterials.length,total:matches.length,offset,nextOffset:end<matches.length?end:null,
    materials:matches.slice(offset,end).map(compact),
    ...(q&&!offset&&matches.length<limit?{suggestions:candidatesFor(query).filter(m=>!matches.includes(m)).slice(0,limit-matches.length).map(compact)}:{})};
}

function material(id){
  const m=planMaterial(id);
  if(!m)throw Error('없는 재료입니다. search_materials에서 ID를 확인하세요: '+id);
  return m;
}

function assemble(input){
  const raw={summary:'',...input,layers:input.layers.map((l,i)=>{
    const m=material(l.material);
    const movement=l.motion===undefined
      ?m.motions.find(v=>v.id==='loop')??m.motions[0]
      :m.motions.find(v=>v.id===l.motion);
    if(!movement)throw Error('layers['+i+'] '+m.id+'의 motion은 '+JSON.stringify(m.motions.map(x=>x.id))+' 중 하나입니다.');
    const motion=movement.id;
    for(const s of l.settings??[]){
      if(!movement.settings.includes(s.key))throw Error('layers['+i+'] '+m.id+'의 '+motion+'에서 '+s.key+' 사용 불가. 가능: '+movement.settings.join(', '));
    }
    return {role:'',gap:0,frames:0,follow:'',x:0,y:0,fadeIn:0,fadeOut:0,settings:[],...l,motion};
  })};
  const {plan,problems,notes}=checkPlan(raw);
  if(!plan)return {problems};
  const {document,layers}=buildPlan(plan);
  const timeline=layers.map(l=>({
    id:l.id,cueId:l.cueId,start:l.start,frames:l.frames,last:l.start+l.frames-1,
    follow:l.follow,place:l.place,settings:l.settings
  }));
  for(const l of layers){
    if(l.when==='flight'&&l.start+l.frames<plan.hit.frame)notes.push(l.id+' 비행 레이어가 충돌 전에 끝납니다.');
  }
  const frames=planEnd(plan);
  return {document,raw,info:{ok:true,fps:FPS,frames,seconds:frameTime(frames),timeline,notes}};
}

function preview(document,info,{frames=[Math.min(document.beats?Math.round(document.beats.hit*FPS):0,info.frames-1)],background='#182032'}){
  if(background!=='transparent'&&!/^#[0-9a-f]{6}$/i.test(background))throw Error('background는 #rrggbb 또는 transparent여야 합니다.');
  if(frames.some(n=>n>=info.frames))throw Error('미리보기 프레임은 0~'+(info.frames-1)+'입니다.');
  const {recipe,scenario}=compileGuidedDocument(document),draw=prepareRecipePreview(recipe);
  const {width:w,height:h}=recipe.preview,cols=Math.min(frames.length,3),width=w*cols,height=h*Math.ceil(frames.length/cols);
  if(width*height>3_000_000)throw Error('미리보기 픽셀 상한을 초과했습니다. 프레임 수를 줄이세요.');
  const image=Buffer.alloc(width*height*4);
  const cells=frames.map((n,i)=>{
    const x=i%cols*w,y=Math.floor(i/cols)*h;
    const {rgba,stats}=draw(scenario.id,frameTime(n),{...recipe.preview,pass:'composite',background:background==='transparent'?null:background});
    putRgbaCell(image,width,x,y,rgba,w,h);
    return {frame:n,x,y,bounds:stats.bounds??null,touchesEdge:stats.clipped};
  });
  const png=encodePNG(width,height,image);
  if(png.length>4*1024*1024)throw Error('미리보기가 4 MiB를 넘습니다. 프레임 수를 줄이세요.');
  return {data:{...info,background,width,height,cellWidth:w,cellHeight:h,cells},png};
}

export async function callTool(name,args){
  const {inputSchema}=tools.find(t=>t.name===name);
  checkArguments(inputSchema,args);
  if(name==='search_materials')return {data:search(args)};
  if(name==='describe_materials')return {data:{rules,materials:args.ids.map(material)}};
  if(!Object.hasOwn(args,'plan'))return versionTool(name,args);
  if(JSON.stringify(args.plan).length>PLAN_LIMITS.characters)throw Error('조립안이 너무 깁니다.');
  const {problems,document,raw,info}=assemble(args.plan);
  if(problems)return {data:{ok:false,problems}};
  if(name==='validate_plan')return {data:{...info,plan:raw,work:generated(document)}};
  if(name==='preview_plan')return preview(document,info,args);
  if(name==='save_guided'&&args.confirmSave===true){
    const path=await save(document);
    return {data:{...info,path,source:basename(path)}};
  }
  throw Error('파일 생성은 사용자가 요청했을 때만 confirmSave=true로 실행하세요.');
}
