import {compileGuidedDocument,serializeGuidedDocument} from '../../src/core/guided-authoring.js';
import {pruneStageSources} from '../../src/core/stage-sources.js';
import {practiceTargets} from '../../src/core/flight-pattern.js';
import {buildStageAtlas} from '../../src/core/stage-atlas.js';
import {cycleFraction,sampleMotion,trackOf,trackPosition} from '../../src/core/layer-playback.js';
import {loneCue} from '../../src/core/layer-links.js';
import {encodeAtlasPng} from '../../src/core/png.js';
import {sheetReport} from '../../src/core/sheet-size.js';
import {castSequence} from '../combat/stage-playback.js';
import {pickVariant} from '../../src/core/skill-variants.js';
import {packageNotices} from './game-notices.js';
import {gameHtml,webGame} from './web-game.js';
import {godotFiles} from './godot-game.js';
import {zipBlob} from './download.js';
import {roomSources,sourceRoom} from '../../src/core/stage-room.js';
import {roomLoss} from '../particles/room-words.js';

// Both engines compare the same numbers. 1/30 s, 1/60 s and 1 ms are whole numbers of
// this unit, and main.gd uses it to restore what Godot's JSON reader rounds.
const wholeTime=seconds=>Math.round(seconds*3e6)/3e6;

function example(stage,x,outcome){
  const origin={x:60,y:139},target={x,y:139};
  const targets=()=>practiceTargets(target,1+(stage.doc.flight?.links??0),false,0);
  const run=castSequence(stage,1,origin,target,target,13,{speed:240,outcome,targets});
  const usesGround=stage.recipe.bindings.some(b=>b.anchorToFeet);
  return run.events.map(({at,event:e})=>({
    at:wholeTime(at),id:e.entityId,type:e.type,x:e.x,y:e.y,angle:e.angle??0,reason:e.reason??'',
    ...(usesGround&&Number.isFinite(e.groundY)?{groundY:e.groundY}:{})
  }));
}

function layerStage(doc,cue,number){
  // Bake local transforms only. Screen-space translations are applied after
  // rotation and trail scaling, just as they are in renderEventScene.
  const local=structuredClone({...doc,scene:{type:'layers',duration:0},cues:[loneCue(cue)]});
  delete local.flight;delete local.beats;delete local.board;delete local.variantCount;
  const row=local.cues[0];
  Object.assign(row,{delay:0,offsetX:0,offsetY:0,trigger:'contact',phase:'impact',attachment:'snapshot'});
  for(const key of row.motion??[]){key.x=0;key.y=0;}
  delete row.reason;delete row.untilEnd;delete row.anchorToFeet;delete row.variantLocked;
  pruneStageSources(local);
  const stage=compileGuidedDocument(local);
  if(number>1){
    stage.recipe.bindings[0].variantCount=doc.variantCount;
    stage.scenario.events[0].event.variantNumber=number;
  }
  if(cue.untilEnd&&cue.cycle){
    stage.recipe.bindings[0].duration=cue.cycle;
    stage.scenario.duration=Math.max(stage.scenario.duration,cue.cycle);
  }
  return stage;
}

// Atlas bounds, pivots and frame packing can differ between seeds.
function sheetInfo(doc,cue,atlas,file){
  const body=doc.cues.find(c=>c.id===cue.follow),track=body&&trackOf(body);
  let duration=0;
  const frames=atlas.metadata.frames.map(({frame,duration:ms})=>{
    const phase=cue.cycle?cycleFraction(duration,cue.cycle):duration/cue.duration;
    const motion=sampleMotion(cue.motion,phase),at=track?trackPosition(track,cue.delay+duration-body.delay):{x:0,y:0};
    duration+=ms/1000;
    return {...frame,end:wholeTime(duration),dx:cue.offsetX+motion.x+at.x,dy:cue.offsetY+motion.y+at.y};
  });
  return {file,frames,pivot:atlas.metadata.meta.vfx.pivot,duration:wholeTime(duration)};
}

async function sameImage(a,b){
  if(a.size!==b.size)return false;
  const left=new Uint8Array(await a.arrayBuffer()),right=new Uint8Array(await b.arrayBuffer());
  return left.every((byte,i)=>byte===right[i]);
}

// Budget decoded pixels before allocating the next sheet, including fixed layers.
export function checkVariantLayout(pixels,{width,height}){
  if((pixels+width*height)*4>256*1024*1024)
    throw Error('게임 시트가 256 MiB를 넘습니다. 변형 수를 줄이거나 큰 레이어를 고정하세요.');
}

export async function buildEngineKit(doc,{client,signal,onProgress=()=>{},onLayout=()=>{},onSheet=()=>{}}={}){
  const stage={...compileGuidedDocument(doc),doc};
  const cues=doc.cues.filter(c=>c.enabled);
  if(!cues.length)throw Error('게임에 적용할 효과를 하나 이상 켜 주세요.');
  const data={format:'pixel-studio/atlas-events@1',stationary:!!doc.scene,layers:[],
    runs:[example(stage,193,'auto'),example(stage,393,'auto'),example(stage,393,'cancel')]};
  const files={...packageNotices(),...godotFiles,'work.guided.json':serializeGuidedDocument(doc)};
  const total=stage.recipe.bindings.reduce((n,b)=>n+(b.variantCount??1),0);
  let pixels=0,done=0;
  for(const [i,cue] of cues.entries()){
    const count=stage.recipe.bindings[i].variantCount??1,sheets=[],unique=[];
    for(let number=1;number<=count;number++){
      signal?.throwIfAborted();
      const atlas=await buildStageAtlas(layerStage(doc,cue,number),{client,signal,
        onLayout:sheet=>{
          if(total>cues.length)checkVariantLayout(pixels,sheet);
          return onLayout(sheet,cue);
        },
        onProgress:(n,frames)=>onProgress(done+n/frames,total)});
      const png=await encodeAtlasPng(atlas);
      signal?.throwIfAborted();
      const file='layer-'+i+(number===1?'':'-v'+number)+'.png';
      const sheet=sheetInfo(doc,cue,atlas,file);
      for(const prior of unique){
        if(await sameImage(files[prior.file],png)){
          sheet.file=prior.file;
          break;
        }
      }
      if(sheet.file===file){
        files[file]=png;
        pixels+=atlas.width*atlas.height;
        unique.push(sheet);
        onSheet(sheetReport(atlas.metadata),cue);
      }
      const original=number>1&&sheet.file===sheets[0].file&&JSON.stringify(sheet)===JSON.stringify(sheets[0]);
      sheets.push(original?null:sheet);
      done++;
    }
    const [base,...variants]=sheets;
    if(variants.some(Boolean)){
      base.variants=variants;
      data.variantCount=count;
    }
    const order=cue.trigger==='move'?0:cue.trigger==='shot'&&cue.attachment==='follow'?1:2;
    data.layers.push({...base,delay:wholeTime(cue.delay),order,
      ...(cue.anchorToFeet?{anchorToFeet:true,offsetY:cue.offsetY}:{}),
      trigger:cue.trigger,reason:cue.reason??'',follow:cue.attachment==='follow',loop:!!cue.untilEnd,add:cue.blend==='add'});
  }
  const json=JSON.stringify(data);
  files['events.json']=json;
  files['game.html']=gameHtml;
  files['game.js']='('+webGame.toString()+')('+json+','+pickVariant.toString()+');';
  files['START-HERE-KO.txt']=[
    ...(data.variantCount?['변형 1~'+data.variantCount+'번 · 웹 선택 후 재생, Godot V로 다음 번호 재생. 연발·연쇄는 시전마다 studioGame.beginCast() 또는 begin_cast()를 한 번만 호출해 각 shot에 같은 variantNumber를 넣으세요. 1번은 원본입니다.']:[]),
    '전체 압축 해제 후 game.html을 여세요. 첫 실행 예제는 근거리이며, 투사체는 원거리와 중간 취소도 비교할 수 있습니다.',
    'Godot 4에서 project.godot을 가져와 F5로 실행하세요. 1 근거리, 2 원거리, 3 취소입니다. 제자리 VFX는 위치만 바뀝니다.',
    'Godot에서는 main.gd의 reset()으로 기존 재생을 비우고 dispatch(event, elapsed)로 새 사건을 전달합니다. 시간 단위는 초입니다.',
    'events.json의 runs는 시험 사건입니다. 실제 게임에서는 studioGame.reset() 후 dispatch(event, 초)와 draw(초)를 순서대로 호출하세요.',
    'event는 id(발사마다 다른 정수), type(shot, move, contact, end), x, y, angle(도), reason(종료 원인)을 사용합니다.',
    ...(data.layers.some(l=>l.anchorToFeet)?['발밑 고정 레이어는 contact에 표적의 바닥 높이 groundY(화면 좌표, px)를 넣으면 세로 보정과 비행 각도를 무시합니다. 생략하면 기존 위치와 방향을 씁니다.']:[]),
    '스킬과 VFX의 각 레이어는 시간과 기준점이 있는 PNG 시트입니다. 블렌딩과 잔상은 엔진별로 조금씩 다를 수 있습니다.',
    '편집 원본은 work.guided.json입니다. 실행 파일은 직접 내보낸 자료만 사용하세요.',
    ...roomSources(doc).map(source=>roomLoss(sourceRoom(source),source.name)).filter(Boolean)
  ].join('\n');
  return zipBlob(files);
}
