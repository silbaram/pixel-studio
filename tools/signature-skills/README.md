# 스킬 연습장 · PC 검토용

프로젝트 루트에서 `node tools/serve.mjs`를 실행한 다음 출력 주소의 `/tools/signature-skills/index.html`을 엽니다. 같은 작업 공간의 서버가 이미 켜져 있으면 해당 주소를 그대로 사용하세요. HTML을 파일로 직접 열면 모듈과 워커가 차단될 수 있습니다.

기본은 **30fps · 1배속 · 반복**입니다. 처음에는 선택한 스킬 한 편을 그립니다. **기준판과 비교**를 켜면 왼쪽의 확정판과 오른쪽의 시안이 첫 명중에 동기화됩니다. 두 안에 같은 화각과 시드를 씁니다. 시작·종료 시점이 다른 동안에는 각 안의 첫 장 또는 마지막 장이 유지됩니다. 시점 표시는 0부터 셉니다. 하단의 ±F는 첫 명중 기준이고 생략은 이번 반복에서 화면 시계가 건너뛴 프레임 수입니다.

| 링크 | 기본 시안 | 기준판 및 주요 프레임 |
| --- | --- | --- |
| [화염 폭렬탄](./index.html?skill=fire) | 112장 · F26 | tempered-fire F43 |
| [뇌격](./index.html?skill=bolt) | 56장 · F18, 접지 F18~21, 감전 F20 | relit-path F23·32·38 |
| [빙결 파쇄](./index.html?skill=ice) | 96장 · F24 | faceted-lance F35, 해빙 F83 |
| [연속 베기](./index.html?skill=slash) | 80장 · F14·22·38 | blazing-finish F2·17·20·42 |
| [운석 낙하](./index.html?skill=meteor) | 138장 · F36 표적 왼쪽 28px 지면 | driven-boulder F62 |

- 명중 또는 각 타격 버튼으로 이동해서 좌우 방향키로 한 장씩 확인합니다. Home은 처음부터 재생합니다. 버튼에 포커스가 있을 때는 Space로 해당 버튼을 누릅니다.
- **시안 편집 · 내보내기**에서 시전 프레임, 추가 입자 수, 표적 반동, 시드를 바꾸고 **변경 후 재생**을 누릅니다. 시전 길이는 동작과 피해 반응을 함께 옮깁니다. 입자 수는 시안에서 더한 입자에만 적용합니다.
- 수정값은 현재 탭 메모리에만 남습니다. 새로고침 전에 편집 창을 다시 열어 **원본 JSON 받기**를 누르세요. 이 화면의 **원본 열기**로 같은 스킬을 복원할 수 있습니다. 전용 `.signature.json`이며 정식 Studio의 `.guided.json` 가져오기와 호환되지 않습니다.
- **레이어 ZIP 받기**는 인물과 무대가 없는 PNG와 원본을 만듭니다. `frames.json`의 각 장에서 해당 파일을 (x, y)에 배치합니다. 비어 있는 패스는 생략됩니다. 배경 효과(back) → 캐릭터 → 전경 효과(front) → 빛(light RGB 가산) 순서입니다. 원점과 표적 좌표는 발밑입니다.

## 코드로 사용하기

```js
import {createSkill} from './render.js'
import {defaults, scores} from './scores.js'
const skill = createSkill({...defaults(scores[2]), wind:18, seed:9})
const hit = skill.hits[0]
const {back, front, pose} = skill.halves(hit) // 빛은 front.light
const combined = skill.render(hit, true) // 캐릭터와 표적 포함, 무대 제외
```

[시안 정의](./scores.js)와 [동작·피격](./render.js)을 공통으로 사용합니다. [화염과 운석](./heat.js), [뇌격과 빙결](./cold.js), [베기](./blade.js)의 작화·궤적은 독립적으로 바꿀 수 있습니다. 같은 저장소의 기존 확정판과 A 화풍 브러시, 캐릭터 리그, 전투 합성기를 가져옵니다. 검토용 무대와 카메라를 쓰며 정식 목록이나 작업 저장소에 등록하지 않습니다.
