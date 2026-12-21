# Pixel VFX Studio 문서

[빠른 시작](QUICK-START-KO.html) · [작업 복구](QUICK-START-KO.html#restore) · [A 화풍 35종 재생](design-system/catalog.html) · [전투 통합 3차 비교](design-system/combat-third.html) · [개발 진행 상황](../plans/TASKS.md)

## 사용과 게임 연동

| 하려는 일 | 안내와 예제 |
| --- | --- |
| 시작하고 편집하기 | [프로젝트 시작하기](../README.md) · [자유 레이어](../README.md#자유-레이어에서-vfx-만들기) · [안내형 조립기](GUIDED-AUTHORING-KO.md) |
| 스킬을 조립하고 확인하기 | [효과 조립 · 레시피 @2](CUE-ASSEMBLY.md) · [이전 레시피 @1](SKILL-RECIPES.md) · [전투 테스트](QUICK-START-KO.html#practice) |
| 코드로 효과 만들기 | [효과 작성](AUTHORING.md) · [파티클 모듈](PARTICLE-MODULES.md) · [AI 작업 흐름](AI-WORKFLOW.md) |
| 예제로 시작하기 | [검 휘두르기](examples/sword-swing.skeleton.json) · [푸른 불 파티클](examples/blue-fire-impact.particles.json) · [불 타격 색상·지연 변경](examples/blue-impact.edits.json) |
| 게임에 연결하기 | [웹·Godot](ENGINE-KIT-KO.md) · [Ferrum2D](FERRUM.md) · [이벤트 계약](EVENTS.md) |
| 검사 실행하기 | [개발 환경과 검사 명령](../README.md#개발-환경) · [브라우저 검사](../qa/UI-QA.md) · [버전별 검증 기록](../plans/completed/README.md) |

## 현재 제작과 연구

**확정**　[A 화풍 기준작 35종](design-system/README.md#기준작과-적용-범위), [새 제작의 불·연기 결합표](design-system/catalog.html#combine), [전투 공통 규칙](design-system/catalog.html#combat)을 따른다. 아래 번개와 얼음에는 각각 비행·명중·만료·취소가 포함된다.

| 재질 | 기준작 재생 | 제작과 비교 |
| --- | --- | --- |
| 번개 7종 | [구체·잔상·공중 폭발](design-system/materials.html?axis=guide&seed=5#lightning) · [투사체](design-system/projectiles.html?view=guide&ref=lightning.flight) | [작화 기준](design-system/README.md#번개-재질-연구) · [충격 고리](design-system/materials.html?axis=burst2&ring=1&seed=5#lightning) |
| 얼음 9종 | [구체·가시·잔상·지면 폭발·블록 파쇄](design-system/ice-guide.html) · [투사체](design-system/projectiles.html?view=guide&ref=ice.flight) | [작화 기준](design-system/README.md#얼음-작화-기준) · [명암과 형태 보완](design-system/CONTRAST.md) |
| 불 12종 | [불 통합 가이드](design-system/fire-guide.html) · [비행 잔상](design-system/fire-guide.html?view=flight) · [파이어볼 종료·폭발](design-system/fire-end.html?view=guide) | [선택과 예외](design-system/README.md#불-재질-연구) · [제작 양식](design-system/WORKSHEET.md#불-형태별-기록) |
| 연기 7종 | [연기 통합 가이드](design-system/smoke-study.html) | [역할별 농도와 수명](design-system/README.md#연기-역할별-연구) · [제작 양식](design-system/WORKSHEET.md#연기-역할별-기록) |

### 전투 통합 검증

**검토 중**　[2·3차 비교](design-system/combat-third.html)에서 [이동 표적과 신호 지연](design-system/combat-third.html?view=signal&material=ice&seed=5&delay=4&frame=33)을 먼저 본다. [3차 측정과 한계](design-system/COMBAT-3.md)와 [검토할 다섯 항목](../plans/pending/README.md#전투-통합-3차-검토)을 함께 확인한다.

- [1차 여섯 장면](design-system/combat-lab.html) · [관찰 기록](design-system/COMBAT.md) · [1·2차 비교](design-system/combat-pair.html) · [2차 중 확정한 범위](design-system/COMBAT-2.md)
- [번개·얼음 투사체 8종](design-system/projectiles.html?view=guide) · [선정과 검증](design-system/PROJECTILES.md) · [전투 합성 순서](design-system/COMMON.md#전투-합성-순서)

### 작화와 원본 분석

- **그리기**　[디자인 시스템](design-system/README.md) · [공통 작화 원칙](design-system/COMMON.md) · [낙뢰로 다섯 원칙 보기](design-system/index.html) · [제작 양식](design-system/WORKSHEET.md)
- **형태와 움직임**　[재질별 제작 기준](design-system/README.md#재질별-제작-기준) · [네 재질 비교](design-system/materials.html#ice) · [세 원본과 일곱 가지 표현 후보](design-system/rules.html) · [검증 계획](../plans/1.9.0.md#a-화풍-검증-계획)
- **연구 근거**　[재질 연구 안내](material-research/README.md) · [낙뢰 렌더링 원리](material-research/LIGHTNING-STRIKE.md) · [연구 결과와 가설](material-research/FINDINGS.md)
- **재료 찾기**　[원본 분석](material-audit/README.md) · [재료 목록](material-audit/materials.html) · [원본과 레이어 비교](../tools/material-research/index.html) · [재질별 집계](material-research/SUMMARY.md) · [분류표](material-research/CLASSIFICATION.csv)

<details>
<summary>불 상세 장면과 선호 기록, 이전 A-5 비교</summary>

- **불 상세**　[모닥불 탑뷰](design-system/fire-hearth.html?view=campGuide&seed=53&angle=90) · [횃불](design-system/fire-hearth.html?view=guide&seed=17) · [불바닥과 화염 장벽](design-system/fire-zones.html?view=standards) · [화염방사기](design-system/fire-jet.html?view=guide)
- **선호 기록 3건**　[구체](design-system/materials.html#fire) · [불길](design-system/study.html?axis=flame&seed=5#fire) · [공중 폭발](design-system/study.html?axis=cooling&seed=5#fire)
- **모닥불 비교**　[탑뷰](design-system/fire-hearth.html?view=campPlus&angle=90) · [소화 138번](design-system/fire-hearth.html?view=campPlusEnd&seed=17&angle=90&frame=138&backdrop=light)
- **A-5 연구**　[불·연기 조합](design-system/study.html?axis=combine#fire) · [새 연기](design-system/study.html#smoke) · [불 폭발](design-system/study.html#fire) · [단일 요소 실험](design-system/trials.html#smoke-shade)

</details>

## 이전 자료 찾기

[보관함](archive/README.md)에서 [과거 검증 기록](VALIDATION.md), [기존 재료 품질](archive/quality/README.md), [이전 화풍 실험](archive/design-system/README.md), [재질별 실험과 판별](archive/material-research/README.md)을 찾을 수 있다. 연구 단계와 남은 일은 [개발계획](../plans/README.md)에서 확인한다.
