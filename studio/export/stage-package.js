import {compileGuidedDocument,serializeGuidedDocument} from '../../src/core/guided-authoring.js';
import {zipBlob} from './download.js';
import {STUDIO_LICENSE,PIXELFX_LICENSE,PIXELFX_NOTICE} from './licenses.js';

export async function buildStagePackage(snapshot){
 const out=compileGuidedDocument(snapshot);
 const instructions=[
  snapshot.name,
  '',
  '다시 편집하려면 구간 편집기의 열기에서 .guided.json을 선택하세요.',
  '게임에서는 .skill.json의 효과 원본과 구간별 재생 설정을 사용하세요. .handoff.json에는 옵션과 이벤트 연결 정보가 있습니다.',
  '발사·이동·확정 명중·종료 이벤트와 게임 좌표를 Studio 런타임 또는 사용하는 엔진에 연결하세요. 시나리오의 preview 이벤트는 편집용입니다.',
  '',
  '파티클 원본은 particleSources에 저장됩니다. cues[].effect가 같은 구간은 한 원본을 공유합니다.',
  '노드 연결과 혼합 순서는 원본의 emitters[].enabled와 배열 순서에 저장됩니다.',
  'AI 편집 시 --describe로 구간과 레이어 ID를 확인하세요. --cue로 지정한 구간만 수정하며 --shared를 추가하면 원본을 공유하는 모든 구간에 적용됩니다.'
 ];
 return zipBlob({
  [snapshot.id+'.guided.json']:serializeGuidedDocument(snapshot),
  [snapshot.id+'.skill.json']:JSON.stringify(out.recipe,null,2),
  [snapshot.id+'.handoff.json']:JSON.stringify(out.handoff,null,2),
  'LICENSE.txt':STUDIO_LICENSE,'third-party/pixelfx-LICENSE.txt':PIXELFX_LICENSE,
  'third-party/pixelfx-NOTICE.md':PIXELFX_NOTICE,'START-HERE-KO.txt':instructions.join('\n')
 });
}
