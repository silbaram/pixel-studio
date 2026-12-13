import {effectClassification} from './effect-classification.js';
// Browsing metadata only. Never migrate IDs, options, or saved recipe schemas.
export const components = Object.freeze([
 {id:'body',label:'본체·형태',status:'완성 효과로 선택',detail:'검기·구체·고리 등. 복합 효과는 본체만 분리되지 않고 전체가 추가됩니다.'},
 {id:'particle',label:'파티클',status:'독립 방출기 조립 가능',detail:'15가지 입자 모양과 원본 추출 설정을 조립합니다. 완성 효과 속 입자는 별도로 추출되는 것이 아닙니다.'},
 {id:'trail',label:'트레일·잔상',status:'일부 완성 효과에 포함',detail:'꼬리·잔상 표현을 포함하는 효과. 게임 이동 경로를 기록하는 범용 리본 편집기는 없습니다.'},
 {id:'surface',label:'셰이더·표면',status:'GPU 셰이더 편집 미지원',detail:'현재는 CPU 픽셀 그리기와 색상 처리입니다. GPU 셰이더·배경 굴절·표면 재질 편집은 지원하지 않습니다.'},
 {id:'light',label:'발광·조명',status:'2D 가산 발광 옵션',detail:'지원 효과의 발광 세기를 조절합니다. 주변 게임 오브젝트에 빛을 비추는 조명은 아닙니다.'},
 {id:'flipbook',label:'플립북',status:'시트 내보내기 가능',detail:'완성 결과를 PNG 프레임 시트로 내보냅니다. 외부 시트를 입자 텍스처로 가져오는 기능은 없습니다.'},
 {id:'decal',label:'데칼',status:'미지원',detail:'표면에 붙이는 자국·투사·지속 흔적 시스템은 없습니다. 평면 마법진과 데칼은 구분합니다.'},
 {id:'camera',label:'카메라',status:'고급 화면 흔들림 미리보기만',detail:'고급 효과 편집기의 이벤트 미리보기에서 명중 시 화면을 흔듭니다. 조립 가능한 카메라 레이어·게임 카메라 연결은 없습니다.'}
]);
export const componentById = id => components.find(c=>c.id===id);
export const primaryKinds=Object.freeze({projectile:'투사체',melee:'검기·근접 공격',impact:'타격·폭발',cast:'발사·시전',particles:'입자·잔여 연출',beam:'빔·분사',magic:'마법·영역',environment:'환경·소품',spawn:'등장·소멸',ui:'UI 연출',pickup:'아이템',character:'생물·캐릭터',other:'미분류'});
const unknown=Object.freeze({primaryKind:'other',components:Object.freeze([]),recommendedStages:Object.freeze([])});
const authoredParticle=Object.freeze({primaryKind:'particles',components:Object.freeze(['particle']),recommendedStages:Object.freeze([])});
const authoredSkeleton=Object.freeze({primaryKind:'character',components:Object.freeze(['body','trail','particle','light']),recommendedStages:Object.freeze([])});
export function effectMetadata(effect) {
 const m=effect.sourceKind==='skeleton'?authoredSkeleton:effect.particle?authoredParticle:effectClassification[effect.id]??unknown;
 return {...m,primaryLabel:primaryKinds[m.primaryKind],composition:'whole-effect',basis:effect.particle?'particle-lab':effect.sourceKind??'catalog-metadata'};
}
export function effectComponents(effect) { return [...effectMetadata(effect).components]; }
export function matchesComponent(effect,id='all') {return id==='all'||effectComponents(effect).includes(id);}
export function componentLabels(effect) {return effectComponents(effect).map(id=>componentById(id).label).join(' · ')||'기타 완성 연출';}
export function effectSearchText(effect) {return [effect.id,effect.label,effect.description,...(effect.tags??[]),...(effect.upstream?.tags??[]),effectMetadata(effect).primaryLabel,componentLabels(effect)].join(' ').toLowerCase();}
export function isStageRecommended(effect,stage) {return effectMetadata(effect).recommendedStages.includes(stage);}
export function capabilityMessage(id) {if(id==='light')return '빛줄기·광원 등 발광이 주요 표현인 효과입니다. 단순 발광 세기 옵션 유무로 분류하지 않습니다. 게임 조명은 아닙니다.';return componentById(id)?.detail??'포함 구성요소로 찾습니다. 같은 완성 효과가 여러 종류에 나타날 수 있으며, 추가하면 효과 전체가 들어갑니다.';}
