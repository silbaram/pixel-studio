# Pixel VFX Studio 문서

[빠른 시작](QUICK-START-KO.html) · [작업 복구](QUICK-START-KO.html#restore) · [A 화풍 35종 재생](design-system/catalog.html) · [전투 통합 연구](combat-research/index.html) · [남은 개발 항목](#남은-개발-항목)

## 사용과 게임 연동

| 하려는 일 | 안내와 예제 |
| --- | --- |
| 시작하고 편집하기 | [첫 타격 재생과 저장](QUICK-START-KO.html#first-hit) · [제작자 가이드](STUDIO-GUIDE.md) · [프로젝트 시작하기](../README.md) · [자유 레이어](../README.md#자유-레이어에서-vfx-만들기) · [안내형 조립기](GUIDED-AUTHORING-KO.md) |
| 설명으로 VFX 초안 만들기 | [AI로 만들기와 모델 연결](AI-DRAFTS.md) · [조립안 형식](AI-DRAFTS.md#조립안-형식) |
| 대화에서 VFX를 만들고 열린 탭에 수정안 보내기 | [클라이언트별 설정과 사용법](MCP-SETUP.md) · [AI용 지침](MCP-AGENT.md) · [MCP 규격과 검사](MCP.md) |
| 스킬을 조립하고 확인하기 | [효과 조립 · 레시피 @2](CUE-ASSEMBLY.md) · [이전 레시피 @1](SKILL-RECIPES.md) · [전투 테스트](QUICK-START-KO.html#practice) |
| 코드로 효과 만들기 | [효과 작성](AUTHORING.md) · [파티클 모듈](PARTICLE-MODULES.md) · [AI 작업 흐름](AI-WORKFLOW.md) |
| 재료를 하나씩 쓰기 | [기본 재료 12종과 한 목록](BASIC-MATERIALS.md) · [분리 재료와 공용 재료](SHARED-MATERIALS.md) · [재사용 예시](SHARED-MATERIALS.md#재사용-예시) · [241종 대조표](SHARED-SURVEY.md) |
| 새로 추가할 때의 그림 버전 | [기본판을 고르는 순서](DEFAULT-VERSIONS.md) · [원본 244종의 기본판 표](DEFAULT-VERSIONS.csv) |
| 예제로 시작하기 | [검 휘두르기](examples/sword-swing.skeleton.json) · [푸른 불 파티클](examples/blue-fire-impact.particles.json) · [불 타격 색상·지연 변경](examples/blue-impact.edits.json) |
| 게임에 연결하기 | [웹·Godot](ENGINE-KIT-KO.md) · [Ferrum2D](FERRUM.md) · [이벤트 계약](EVENTS.md) |
| 검사 실행하기 | [개발 환경과 검사 명령](../README.md#개발-환경) · [브라우저 검사](../qa/UI-QA.md) · [버전별 검증 기록](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/completed/README.md) |

## 현재 제작과 연구

### A 화풍 디자인 시스템

[한 쪽 요약](design-system/SUMMARY.md)에서 다섯 원칙과 네 재질의 기준을 먼저 본다. 화면으로는 [다섯 작화 원칙](design-system/catalog.html#rules)과 [재질별 적용 예시](design-system/catalog.html#examples)에서 확인한다. [기준작 35종](design-system/README.md#기준작과-적용-범위)과 [새 제작의 불·연기 결합표](design-system/catalog.html#combine)가 확정됐다. 번개와 얼음에는 각각 비행·명중·만료·취소가 포함된다.

| 재질 | 기준작 재생 | 제작과 비교 |
| --- | --- | --- |
| 번개 7종 | [구체·잔상·공중 폭발](design-system/materials.html?axis=guide&seed=5#lightning) · [투사체](design-system/projectiles.html?view=guide&ref=lightning.flight) | [작화 기준](design-system/README.md#번개-재질-연구) · [충격 고리](design-system/materials.html?axis=burst2&ring=1&seed=5#lightning) |
| 얼음 9종 | [구체·가시·잔상·지면 폭발·블록 파쇄](design-system/ice-guide.html) · [투사체](design-system/projectiles.html?view=guide&ref=ice.flight) | [작화 기준](design-system/README.md#얼음-작화-기준) · [명암과 형태 보완](design-system/CONTRAST.md) |
| 불 12종 | [불 통합 가이드](design-system/fire-guide.html) · [비행 잔상](design-system/fire-guide.html?view=flight) · [파이어볼 종료·폭발](design-system/fire-end.html?view=guide) | [선택과 예외](design-system/README.md#불-재질-연구) · [제작 양식](design-system/WORKSHEET.md#불-형태별-기록) |
| 연기 7종 | [연기 통합 가이드](design-system/smoke-study.html) | [역할별 농도와 수명](design-system/README.md#연기-역할별-연구) · [제작 양식](design-system/WORKSHEET.md#연기-역할별-기록) |

[번개·얼음 투사체 8종](design-system/projectiles.html?view=guide) · [선정과 검증](design-system/PROJECTILES.md)

### 작화와 원본 분석

- **그리기**　[한 쪽 요약](design-system/SUMMARY.md) · [상세 기준](design-system/README.md) · [공통 작화 원칙](design-system/COMMON.md) · [낙뢰로 다섯 원칙 보기](design-system/index.html) · [제작 양식](design-system/WORKSHEET.md)
- **형태와 움직임**　[재질별 제작 기준](design-system/README.md#재질별-제작-기준) · [네 재질 비교](design-system/materials.html#ice) · [세 원본과 일곱 가지 표현 후보](design-system/rules.html) · [검증 계획](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/completed/v1.9.0/README.md#a-화풍-검증-계획)
- **연구 근거**　[재질 연구 안내](material-research/README.md) · [낙뢰 렌더링 원리](material-research/LIGHTNING-STRIKE.md) · [연구 결과와 가설](material-research/FINDINGS.md)
- **재료 찾기**　[원본 분석](material-audit/README.md) · [재료 목록](material-audit/materials.html) · [원본과 레이어 비교](../tools/material-research/index.html) · [재질별 집계](material-research/SUMMARY.md) · [분류표](material-research/CLASSIFICATION.csv)

<details>
<summary>불 상세 장면과 선호 기록, 이전 A-5 비교</summary>

- **불 상세**　[모닥불 탑뷰](design-system/fire-hearth.html?view=campGuide&seed=53&angle=90) · [횃불](design-system/fire-hearth.html?view=guide&seed=17) · [불바닥과 화염 장벽](design-system/fire-zones.html?view=standards) · [화염방사기](design-system/fire-jet.html?view=guide)
- **선호 기록 3건**　[구체](design-system/materials.html#fire) · [불길](design-system/study.html?axis=flame&seed=5#fire) · [공중 폭발](design-system/study.html?axis=cooling&seed=5#fire)
- **모닥불 비교**　[탑뷰](design-system/fire-hearth.html?view=campPlus&angle=90) · [소화 138번](design-system/fire-hearth.html?view=campPlusEnd&seed=17&angle=90&frame=138&backdrop=light)
- **A-5 연구**　[불·연기 조합](design-system/study.html?axis=combine#fire) · [새 연기](design-system/study.html#smoke) · [불 폭발](design-system/study.html#fire) · [단일 요소 실험](design-system/trials.html#smoke-shade)

</details>

## 전투 통합 검증

[전투 연구 홈](combat-research/index.html) · [확정한 전투 합성 순서](combat-research/index.html#combat) · [검증 양식](combat-research/README.md#검증-기록-양식)

- [1차 여섯 장면](combat-research/combat-lab.html)과 [1·2차 비교](combat-research/combat-pair.html)에서 유닛 배치와 표시 순서를 검증했다. [2차 채택 범위](combat-research/COMBAT-2.md)를 확인한다.
- [2·3차 비교](combat-research/combat-third.html)는 검토 중이다. [이동 표적과 신호 지연](combat-research/combat-third.html?view=signal&material=ice&delay=4&seed=5&frame=33)부터 [측정과 한계](combat-research/COMBAT-3.md), [검토할 다섯 항목](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/pending/README.md#전투-통합-3차-검토)을 본다.

### 이동 표적 추적과 명중 보정

PC [전투 테스트 → 명중 확인](STUDIO-GUIDE.md#이동-표적과-명중-확인)에서 지연·회피·위치 정정·유실과 재수신을 모의 시험한다. 접근 보정은 표시만 조절하고 스킬과 판정은 유지한다. 실제 엔진 통신·다중 클라이언트의 동기화와 사용자 인식 검증은 [기존 후속 과제](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/pending/README.md)에 남아 있다.

### 지면 효과의 발밑 기준

PC [스킬 제작](STUDIO-GUIDE.md#발밑-고정)에서 투사체의 명중 레이어별로 **발밑 고정**을 켤 수 있다. 기본값은 꺼짐이다. [지면 연막](design-system/GROUND-SMOKE.md#전투에서-연막이-떠-보이는-이유)을 곡선 명중에서도 수평으로 놓으려면 전투 테스트에서 확인하고 [웹·Godot 출력](ENGINE-KIT-KO.md)에도 표적의 바닥 높이를 전달한다.

### 스킬 사용마다 VFX 변형 선택

PC [스킬 제작 → 비행 연출 → VFX 변형](STUDIO-GUIDE.md#스킬-사용마다-vfx-변형)에서 투사체에 4·8·16가지 변형을 설정한다. [전투 테스트와 웹·Godot](ENGINE-KIT-KO.md#시전별-변형)에서 같은 번호를 지정해 재현할 수 있다. 기존 작업은 고정 재생한다.

### 지면·입체 재료의 시점 조절

PC [VFX·스킬 제작 → 공통 시점](STUDIO-GUIDE.md#지면-고리와-얼음-가시의-공통-시점)에서 지면 고리와 얼음 가시에 [공통 시점 기준](design-system/README.md#공통-시점-조절)을 적용한다. 직접 각도를 선택하기 전에는 기존 그림을 유지한다.

## 남은 개발 항목

### 공개 베타

[PC 체험판](../beta/README.md)과 영상은 대표 스킬 5종의 시전 시간과 타격 강도 조절을 보여 준다. [첫 타격 제작](QUICK-START-KO.html#first-hit)과 [전투 예제](../pages/combat.html?example=projectile)는 본편에서 실행한다. AI 초안 제작부터 MCP 부분 수정과 전투 비교까지 담는 별도 영상은 미정이다. 공개 대상과 일정, [생성 결과물의 상업 이용 및 표시 조건](../beta/README.md#이용-조건)은 소유자 결정이 필요하다.

## 이전 자료 찾기

[보관함](archive/README.md)에서 [과거 검증 기록](VALIDATION.md), [기존 재료 품질](archive/quality/README.md), [이전 화풍 실험](archive/design-system/README.md), [A 화풍 비교 이력](archive/a-style/README.md), [재질별 실험과 판별](archive/material-research/README.md)을 찾을 수 있다. 버전별 검증과 보류안은 [이전 개발 기록](https://github.com/silbaram/pixel-studio/tree/a0958397db373e60fbd059072675d5e7857bde86/plans)에서 확인한다.
