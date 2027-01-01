import {compileGuidedDocument,serializeGuidedDocument} from '../../src/core/guided-authoring.js';
import {serializeSkillRecipe} from '../../src/core/skill-recipe.js';
import {zipBlob} from './download.js';
import {packageNotices,rendererNotice} from './game-notices.js';
import {playerFiles,playerUsage} from './ready-package.js';
import {buildStageAtlas} from '../../src/core/stage-atlas.js';
import {encodeAtlasPng} from '../../src/core/png.js';
import {sheetReport,sheetNote} from '../../src/core/sheet-size.js';
import {clipOf,enlarge,percent,scaledWork,validSheetScale} from '../../src/core/sheet-fit.js';
import {createFerrumBundle} from '../../src/adapters/ferrum.js';
import {roomSources,sourceRoom} from '../../src/core/stage-room.js';
import {cutNote,roomLoss,touchNote} from '../particles/room-words.js';

function stageFiles(out,withSheet=false){
 const snapshot=out.handoff.guidedDocument,losses=roomSources(snapshot).map(source=>roomLoss(sourceRoom(source),source.name)).filter(Boolean);
 const instructions=[
  snapshot.name,
  ...losses,
  '',
  '다시 편집하려면 '+(snapshot.scene?.type==='layers'?'VFX 제작':'스킬 제작')+'에서 이 ZIP을 끌어놓거나 열기에서 선택하세요. .guided.json도 열 수 있습니다.',
  '전투 테스트 → 작업 파일 열기에서 이 ZIP을 선택하고 표적에 사용을 누르세요. '+
    (withSheet?'지면 효과 교체에서 같은 ZIP을 고르면 완성 시트를 재생합니다.':'지면 효과 교체에는 선택 효과 게임용 ZIP을 사용합니다.'),
  '게임에서는 .skill.json의 효과 원본과 구간별 재생 설정을 사용하세요. .handoff.json에는 옵션과 이벤트 연결 정보가 있습니다.',
  ...(snapshot.scene?.type==='layers'?[
   '자유 레이어 VFX입니다. 효과 중심에 한 번 재생합니다. 모든 레이어의 시작 지연은 효과 자체의 0초 기준입니다.',
   '다른 스킬에서 원본을 쓰려면 VFX 제작에서 내 VFX에 보관한 뒤 원하는 사건에서 편집 묶음으로 추가하세요.'
  ]:snapshot.scene?[
   '효과 유형 · '+out.scenario.name,
   '중심 좌표에서 shot으로 시작합니다. 이동 없이 contact로 시각 효과를 발동하고 end의 reason을 completed로 지정해 끝냅니다.',
   '발동 시간(초) · '+out.scenario.events.filter(e=>e.event.type==='contact').map(e=>e.at).join(', '),
   '종료 시간(초) · '+snapshot.scene.duration+' · 종료 뒤에도 여운이 재생될 수 있습니다.',
   'preview 이벤트는 편집용입니다. 실제 게임에서 시각 효과를 발동할 시점과 좌표는 게임이 지정합니다.'
  ]:['발사·이동·확정 명중·종료 이벤트와 게임 좌표를 Studio 런타임 또는 사용하는 엔진에 연결하세요. 시나리오의 preview 이벤트는 편집용입니다.']),
  '',
  'cycle은 초 단위 재생 주기이며 untilEnd가 켜진 레이어는 대상이 종료될 때까지 반복합니다. motion 키 위치는 각 주기의 0~1입니다. blend가 add이면 빛으로 더합니다.',
  '카탈로그 효과의 옵션은 cues[].options에 구간별로 저장됩니다. 별도로 배치한 효과는 sources 또는 particleSources에 저장되며 여러 구간이 그 원본을 공유할 수 있습니다.',
  '파티클 노드 연결과 혼합 순서는 원본의 emitters[].enabled와 배열 순서에 저장됩니다.',
  '구간별 offsetX, offsetY는 사건 위치로부터 중심점까지의 픽셀 거리입니다. placement가 있으면 원본 중앙에서 pivotX, pivotY만큼 떨어진 점을 기준으로 scale 배율, rotation 시계 방향 각도(도)를 적용합니다. 기본값은 중앙, 1배, 0도입니다.',
  ...(snapshot.cues.some(c=>c.anchorToFeet)?['anchorToFeet가 켜진 명중 레이어는 사건에 groundY(표적의 바닥 Y, px)를 보내면 offsetY와 비행 각도 대신 발밑 기준과 0도를 사용합니다.']:[]),
  'AI 편집 시 node tools/render.mjs --project "파일명.zip" --describe로 구간 ID와 옵션을 확인하세요. --cue로 구간을 선택하고 --edits로 수정하세요. 공유 원본 전체에 적용하려면 --shared를, 선택 효과의 스프라이트 시트를 내보내려면 --export-cue를 사용하세요.'
 ];
 return {
  [snapshot.id+'.guided.json']:serializeGuidedDocument(snapshot),
  [snapshot.id+'.skill.json']:serializeSkillRecipe(out.recipe),
  [snapshot.id+'.handoff.json']:JSON.stringify(losses.length?{...out.handoff,losses}:out.handoff,null,2),
  ...packageNotices(),'START-HERE-KO.txt':instructions.join('\n')
 };
}

export async function buildStagePackage(snapshot){
 return zipBlob(stageFiles(compileGuidedDocument(snapshot)));
}

// `sheetScale` draws the whole work smaller for this sheet alone. The work and the recipe inside the package keep their size.
export async function buildStageReadyPackage(input,{sheetScale=1,...options}={}){
 const out=compileGuidedDocument(input);
 const snapshot=out.handoff.guidedDocument;
 const small=validSheetScale(sheetScale)<1?scaledWork(snapshot,sheetScale):null;
 if(sheetScale<1&&!small)throw Error('이 작업은 시트에 맞춰 줄여 저장할 수 없습니다. 투사체 경로와 25%보다 작은 효과는 줄이지 않습니다.');
 const atlas=await buildStageAtlas(small?compileGuidedDocument(small):out,options);
 options.signal?.throwIfAborted();
 const {metadata,stats}=atlas, vfx=metadata.meta.vfx;
 if(small)vfx.sheetScale=sheetScale;
 vfx.renderer.notice=rendererNotice;
 const sheet=sheetReport(metadata);
 const png=await encodeAtlasPng(atlas);
 options.signal?.throwIfAborted();
 const files=stageFiles(out,true);
 // A clip of that engine ends at 256 frames. A longer sheet stays whole, and only the list for the engine passes over some of it.
 const clip=clipOf(atlas),skipped=metadata.frames.length-clip.metadata.frames.length,skipping=skipped?'Ferrum2D는 한 클립에 256장까지 재생합니다. stage.ferrum.json만 '+metadata.frames.length+'장 가운데 '+skipped+'장을 건너뜁니다. 발사·타격과 마지막 장면, 전체 시간은 그대로이고 시트에는 모두 들어 있습니다.':'';
 files['stage.ferrum.json']=JSON.stringify(createFerrumBundle(clip,{textureId:'stage-'+snapshot.id}),null,2);
 const help='START-HERE-KO.txt';
 files[help]=[
  snapshot.scene?'재생 위치는 효과의 중심입니다.':'투사체 경로는 미리보기와 같습니다. 재생 위치가 발사점입니다. 실제 표적에 맞춰 이동하려면 구간 연동 자료를 사용하세요.',
  '각 프레임의 duration에 따라 재생하세요. 투명 PNG의 빛은 배경에 따라 원본의 더하기 혼합과 다르게 보일 수 있습니다.',
  ...(small?['시트의 그림은 작업의 '+percent(sheetScale)+' 크기입니다. 원래 크기로 보이려면 '+enlarge(sheetScale)+'배로 그리세요. 편집 원본과 레시피는 원래 크기 그대로입니다.']:[]),
  ...(stats.frameCount<stats.requestedFrames?['한 시트에 맞춰 재생 시간을 유지하고 중간 프레임을 줄였습니다.'+(vfx.omittedAtMs?' '+stats.requestedFrames+'장 가운데 '+stats.frameCount+'장이 들어 있고, 빠진 시각은 atlas.json의 omittedAtMs에 있습니다.':'')]:[]),
  ...(stats.clippedFrames&&!stats.cutFrames?[touchNote(stats.clippedFrames)]:[]),
  ...(stats.cutFrames?[cutNote(stats.cutFrames)]:[]),
  ...(snapshot.sheet&&!sheet.compatible?[sheetNote(sheet)]:[]),
  playerUsage(snapshot.scene?.type==='layers'?'VFX 제작':'스킬 제작',vfx.sourceProject,undefined,false),
  'Ferrum2D용 stage.ferrum.json에는 atlas.png의 텍스처와 기준점, 프레임별 재생 시간이 들어 있습니다.'+(skipping?' '+skipping:''),
  '명령줄에서 다시 만들려면 node tools/render.mjs --project "이 파일.zip" --export-stage'+(small?' --sheet-scale '+sheetScale:vfx.omittedAtMs?' --fewer-frames':'')+' --out artifacts 를 실행하세요.',
  files[help]
 ].join('\n\n');
 // A projectile can travel much further to one side of the firing point.
 const {rect}=vfx.stage,{x,y}=vfx.pivot;
 const preview={name:snapshot.name,width:2*Math.max(x,rect.width-x),height:2*Math.max(y,rect.height-y)};
 const blob=await zipBlob({...files,...playerFiles(preview,metadata,png)});
 options.signal?.throwIfAborted();
 return {blob,filename:'stage-'+snapshot.id+'.sheet.zip',durationMs:vfx.durationMs,sheet,...stats,sheetScale,skipping,
  preview:{png,width:atlas.width,rgba:atlas.rgba,metadata}};
}
