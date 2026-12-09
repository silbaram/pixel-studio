import {compileGuidedDocument,serializeGuidedDocument} from '../../src/core/guided-authoring.js';
import {serializeSkillRecipe} from '../../src/core/skill-recipe.js';
import {zipBlob} from './download.js';
import {STUDIO_LICENSE,PIXELFX_LICENSE,PIXELFX_NOTICE} from './licenses.js';

export async function buildStagePackage(snapshot){
 const out=compileGuidedDocument(snapshot);
 const instructions=[
  snapshot.name,
  '',
  '다시 편집하려면 이 ZIP을 구간 편집기에 끌어놓거나 열기에서 선택하세요. .guided.json도 열 수 있습니다.',
  '게임에서는 .skill.json의 효과 원본과 구간별 재생 설정을 사용하세요. .handoff.json에는 옵션과 이벤트 연결 정보가 있습니다.',
  '발사·이동·확정 명중·종료 이벤트와 게임 좌표를 Studio 런타임 또는 사용하는 엔진에 연결하세요. 시나리오의 preview 이벤트는 편집용입니다.',
  '',
  '카탈로그 효과의 옵션은 cues[].options에 구간별로 저장됩니다. 별도로 배치한 효과는 sources 또는 particleSources에 저장되며 여러 구간이 그 원본을 공유할 수 있습니다.',
  '파티클 노드 연결과 혼합 순서는 원본의 emitters[].enabled와 배열 순서에 저장됩니다.',
  'AI 편집 시 node tools/render.mjs --project "파일명.zip" --describe로 구간 ID와 옵션을 확인하세요. --cue로 구간을 선택하고 --edits로 수정하세요. 공유 원본 전체에 적용하려면 --shared를, 선택 효과의 스프라이트 시트를 내보내려면 --export-cue를 사용하세요.'
 ];
 return zipBlob({
  [snapshot.id+'.guided.json']:serializeGuidedDocument(snapshot),
  [snapshot.id+'.skill.json']:serializeSkillRecipe(out.recipe),
  [snapshot.id+'.handoff.json']:JSON.stringify(out.handoff,null,2),
  'LICENSE.txt':STUDIO_LICENSE,'third-party/pixelfx-LICENSE.txt':PIXELFX_LICENSE,
  'third-party/pixelfx-NOTICE.md':PIXELFX_NOTICE,'START-HERE-KO.txt':instructions.join('\n')
 });
}
