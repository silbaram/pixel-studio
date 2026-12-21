# 1.9.0 재질별 VFX 표현 연구 진행 상황

[7단계 개발계획](1.9.0.md) · [완료 기록](completed/v1.9.0/TASKS.md) · [미완료 목록](pending/README.md) · [전체 계획](README.md)

## 지금 진행하는 일

[A 화풍 검증 계획](1.9.0.md#a-화풍-검증-계획) · 5-4 후속 연구 · 2026년 12월 21일

**[전투 공통 규칙 확정](../docs/design-system/catalog.html#combat) · [3차는 검토 중](../docs/design-system/combat-third.html)**　세 탄의 앞끝, 확인된 접촉점과 관측 잔상, 평면·연막 접지와 환경 불, 개선 24장 연사 기본 합성과 새 탄의 빛 차폐, 체력바 최상단을 반영했다. [3차 기록](../docs/design-system/COMBAT-3.md)은 감속·입체 깊이·분사·조건부 감쇠·재생 실험이다. 기준작은 35종이다.

**[전투 통합 검증 2차 · 부분 채택](../docs/design-system/combat-pair.html)**　여섯 장면에서 1차와 합성 순서·입력 처리 실험을 같은 시각에 대조한다. [측정 기록](../docs/design-system/COMBAT-2.md)에 지면 깊이, 연사 가림과 여운, 지연 도중 대기, 자유 조준, 준비 비용과 재생 누락을 구분했다. 35종과 불·연기 결합 기준은 유지했다.

**[전투 통합 검증 1차](../docs/design-system/combat-lab.html)**　35종을 여섯 장면에 조합했다. [체력바·후속탄 가림과 신호 지연, 자유 조준 기록](../docs/design-system/COMBAT.md)을 남겼다. 승인 상태와 제품 동작은 유지하고 실제 게임의 합성 순서와 입력 지연 검증은 [후속 작업](pending/README.md)에 남겼다.

**[번개 투사체 명중 2차 채택](../docs/design-system/catalog.html?id=lightning.hit&route=bend&seed=5&frame=43)**　[기본 비교 오른쪽](../docs/design-system/projectiles.html?view=bolt&route=bend&seed=5&frame=43)과 [중심광 비교 왼쪽](../docs/design-system/projectiles.html?view=core&route=bend&seed=5&frame=43)을 그대로 등록했다. 첫 섬광 완화와 가지 방향 조정을 함께 쓰고 +5·+9의 재점등을 유지한다. [투사체 8종](../docs/design-system/projectiles.html?view=guide&ref=lightning.hit)과 [통합 35종](../docs/design-system/catalog.html)으로 갱신했다. 중심광 보완은 비교용으로 보존한다.

**[투사체 2차 2종 채택 · 이전 기록](../docs/design-system/projectiles.html?view=guide)**　[번개 취소](../docs/design-system/catalog.html?id=lightning.cancel)와 [얼음 명중](../docs/design-system/catalog.html?id=ice.hit) 2차를 그대로 채택해 당시 투사체 7종, 총 34종이었다. [번개 명중 2차와 중심광 보완](../docs/design-system/projectiles.html?view=core&route=bend&seed=5&range=focus)은 [당시 비교 대상](../docs/design-system/PROJECTILES.md)이었다.

**[번개·얼음 투사체 1차 5종 채택](../docs/design-system/projectiles.html?view=guide)**　두 재질의 비행·만료와 얼음 취소를 채택해 총 32종이다. [번개 취소](../docs/design-system/projectiles.html?view=recall&route=bend&signal=18&seed=5)와 [번개 명중](../docs/design-system/projectiles.html?view=bolt)·[얼음 명중](../docs/design-system/projectiles.html?view=shatter)은 [당시 2차 검토 대상](../docs/design-system/PROJECTILES.md)이었다.

**[번개·얼음 투사체 1차 · 최초 기록](../docs/design-system/projectiles.html)**　직선과 굽이에서 같은 신호를 넣어 [번개](../docs/design-system/projectiles.html?view=lightning)와 [얼음](../docs/design-system/projectiles.html?view=ice)의 명중·만료·취소를 비교한다. [입력과 검증 범위](../docs/design-system/PROJECTILES.md)를 확인한다. 기존 기준작 27종과 불·연기 결합표는 유지한다.

**[얼음 가시 예고 보완 3차 · 구분선 조정 채택](../docs/design-system/catalog.html?id=ice.spikes&seed=53&frame=41&backdrop=light)**　[62° 비교](../docs/design-system/contrast.html?view=spikes&step=seam&seed=53&angle=62&backdrop=light&mode=color&frame=41&zoom=3)의 오른쪽 전 구간을 등록했다. 시드 5·17·53·79에서 91개 각도와 90장씩, 총 32,760장의 색·알파·가산광이 등록 전과 일치한다. [시점별 예시](../docs/design-system/ice-guide.html?seed=53&frame=41&mode=color#shatter)와 [측정 및 한계](../docs/design-system/CONTRAST.md)를 확인한다. 총 27종이며 나머지 26종과 불·연기 결합은 유지했다.

**[불바닥 불결 보완 2차 채택](../docs/design-system/contrast.html?view=floor&step=second&seed=17&angle=45&range=focus&mode=mono)**　밝기 추가 조정 없이 등록했다. 다른 26종과 불·연기 결합은 같다. [가시 보완 2·3차](../docs/design-system/contrast.html?view=spikes&step=third&angle=90&backdrop=dark&mode=ink&range=focus)는 구분선 조정 전의 비교 기록이다.

**[기준작 27종](../docs/design-system/catalog.html) 중 두 장면 갱신**　번개 구체 1차 휴지기 보완판과 얼음 블록 파쇄 2차 예고 보완판을 채택했다. [가시 예고](../docs/design-system/contrast.html?view=spikes&step=second)와 [불바닥 불결](../docs/design-system/contrast.html?view=floor&step=second)은 당시 보완 1·2차를 비교했다. [근거와 한계](../docs/design-system/CONTRAST.md)에 개선 폭과 남은 차이를 기록했다.

**[명암과 형태 보완 연구](../docs/design-system/contrast.html) · 처음 네 장면을 비교한 기록**　번개 구체 휴지기의 전류, 얼음 가시와 블록의 파쇄 예고, 불바닥의 낮은 불결을 같은 조건으로 비교한다. [관찰과 측정](../docs/design-system/CONTRAST.md)에 밝기 차이와 숯 노출 감소를 함께 기록했다. 관련 Node 검사 377개와 Chrome 대표 조건 312쌍을 확인했다. [기준작 27종](../docs/design-system/catalog.html)과 불·연기 결합은 그대로다.

**[A 화풍 통합 가이드 · 기준작 27종](../docs/design-system/catalog.html)과 [불·연기 결합 기준](../docs/design-system/catalog.html#combine) 확정**　번개 3종·얼음 5종·불 12종·연기 7종을 연결했다. 새 제작에서 단발 60장 명중·모닥불·횃불·화염방사기의 내장 연기를 용도별 승인본 하나로 교체한다. 개선 24장 연사·불바닥·장벽, 기존 승인본과 명중 실험·저장 작업은 유지한다. 선호와 실험은 따로 표시했다.

[프레임 회귀 검사](../tests/a-catalog.test.mjs)에서 시드 5·53의 27종 전 구간 색·알파·가산광이 등록 전과 일치했다. [Chrome 검사](../qa/a-catalog-browser.py)로 27종·상세 경로 54개, 기존 불·연기 19종과 결합 4종, 배경·색·재생·반복·종료·좁은 화면을 점검했다. 연구용 화면의 결과다. [제품과 실전 검증](pending/README.md)은 남아 있다.

**[연기 통합 가이드 · 기준작 7종](../docs/design-system/smoke-study.html) 확정**　[단발·강공격 폭발 후 연기 3차](../docs/design-system/smoke-study.html?view=burst&step=guide&seed=5&backdrop=light)를 일곱 번째로 등록했다. [2차와 3차 비교](../docs/design-system/smoke-study.html?view=burst&step=third&seed=5&backdrop=light)의 오른쪽과 시드 5·17·53·79에서 합성·연기 단독 480장의 색·알파·가산광이 일치한다. [통합 검사](../qa/a-smoke-guide-browser.py)로 기준작을 재생하고 320px과 1280px에서 이전 시안과 대조했다. 전체 Node 테스트 1,124개와 Chrome 검사 9종을 통과했다. 불 기준작 12개와 이전 연기 6종은 그대로다. 실제 전투와 엔진 이식 검증은 [후속 과제](pending/README.md)다.

**[앞서 확정한 연기 6종과 충돌 반응 실험](../docs/design-system/README.md#연기-역할별-연구) · 이전 기록**　지면 연막 A-5 원래 농도, 독립 공중 연기·화염방사기 연기 1차에 모닥불·횃불·이동 잔상 연기 2차를 추가했다. 이동 잔상은 도착 시각을 아는 장면이 기준이고 신호 뒤에만 감속하는 방식은 별도 실험이다. 당시 Node 테스트 440개와 Chrome 검사 8종이 통과했다.

**[연기 역할별 1차 연구](../docs/design-system/smoke-study.html?view=torch&seed=17&backdrop=light) · 이전 비교**　일곱 장면에서 형태와 농도, 표적 가림과 종료를 측정했다. 당시 관련 Node 검사 417개와 Chrome 재생·탐색을 확인했다.

**[모닥불 2차 탑뷰 보완판](../docs/design-system/fire-guide.html?view=camp&seed=53) 확정**　[유지 반복](../docs/design-system/fire-hearth.html?view=campGuide&seed=53&angle=90)과 [소화](../docs/design-system/fire-hearth.html?view=campGuideEnd&seed=17&angle=90&frame=138&backdrop=light)를 한 기준작으로 등록했다. [보완 전후](../docs/design-system/fire-hearth.html?view=campPlus&seed=53&angle=90&mode=mono&frame=53)의 오른쪽이 기준이다. [파이어볼 대비](../docs/design-system/fire-hearth.html?view=contrast&angle=90)에서는 왼쪽이 모닥불 기준작이다. [횃불 2차](../docs/design-system/fire-guide.html?view=torch&seed=17)도 그대로 유지한다.

**[불 재질 통합 가이드](../docs/design-system/fire-guide.html) 완료**　공통 규칙과 재생 예시 15개를 연결했다. 비행 잔상 2차, 파이어볼 종료·폭발 6개, 모닥불 2차 탑뷰 보완판, 횃불 2차, 불바닥 3차 밝기 보완, 화염 장벽 3차와 화염방사기 2차까지 기준작 12개를 표시한다. [선택과 예외](../docs/design-system/README.md#불-재질-연구)에 두 구체, A-5 불길과 공중 폭발의 선호를 구분했다. [실제 게임 검증](pending/README.md#a-화풍-후속-연구)은 남아 있다. [통합 검증 기록](completed/v1.9.0/TASKS.md#불-재질-가이드-통합)에서 대조한 시드와 화면 조건을 확인한다.

**[화염방사기 2차 기준작 확정](../docs/design-system/fire-jet.html?view=guide&segment=full&seed=53)**　제작자가 [전체 비교](../docs/design-system/fire-jet.html?view=second&segment=full&seed=53)의 오른쪽 2차를 선택했다. 가이드와 [기본 예시](../docs/design-system/fire-jet.html)에서 승인본을 그대로 재생한다. 여섯 시드의 337장 전체에서 등록 전후 색과 가산광이 일치했고, Chrome에서 두 화면을 각각 696개 조건으로 대조했다. 관련 Node 테스트 370개와 Chrome 검사 5종이 통과했다. 편집기와 게임 엔진은 유지했다.

**[화염방사기 2차 연구](../docs/design-system/fire-jet.html?view=second&segment=full&seed=53) · 오른쪽 2차 채택**　[시드 5의 278번](../docs/design-system/fire-jet.html?view=second&segment=end&seed=5&backdrop=light&frame=278)에서 잔열이 불결을 따라 갈라진다. [하향 전환](../docs/design-system/fire-jet.html?view=second&segment=turn&seed=53)에서 먼저 나간 불의 휨을 줄이고 연기 모양과 간격을 바꿨다. [여섯 시드의 전후 측정](../docs/design-system/README.md#화염방사기)을 남겼다. 관련 Node 테스트 369개와 Chrome 검사 2종이 통과했다. 원본과 1차, 편집기는 유지했다.

**[화염방사기 1차 연구](../docs/design-system/fire-jet.html?segment=full&seed=53) · 비교 기록**　원본과 같은 조건에서 [지속 분사](../docs/design-system/fire-jet.html?segment=loop&seed=53), [방향 전환](../docs/design-system/fire-jet.html?segment=turn&seed=53), [분사 중단](../docs/design-system/fire-jet.html?segment=end&seed=53)을 비교한다. 불길이 나온 순간의 방향을 유지하고 분리된 입자는 각자 식는다. [측정과 한계](../docs/design-system/README.md#화염방사기)를 남겼다. 관련 Node 테스트 364개와 Chrome 검사 5종이 통과했다. 원본과 기존 기준작, 편집기를 유지했다.

**[불바닥 3차 밝기 보완 · 이전 기준작](../docs/design-system/fire-zones.html?view=floorPlus&seed=53&angle=45)**　제작자가 [3차 비교](../docs/design-system/fire-zones.html?view=floorPlus&seed=79&angle=90&segment=loop)의 오른쪽을 선택했다. [기본 예시](../docs/design-system/fire-zones.html?view=standards&seed=53&angle=45)는 왼쪽 불바닥 보완판과 오른쪽 화염 장벽 3차다. 시드 5·79의 탑뷰와 53의 45°에서 단독 가이드와 기본 예시의 불바닥이 선택한 그림과 일치했다. 관련 Node 테스트 357개와 Chrome 검사 4종이 통과했다. 렌더링과 편집기는 유지했다.

**[화염 장벽 3차 기준작 확정](../docs/design-system/fire-zones.html?view=guide&seed=53&angle=30) · [불바닥 3차 밝기 비교 기록](../docs/design-system/fire-zones.html?view=floorPlus&seed=79&angle=90&segment=loop)**　장벽의 기존 그림을 유지하고 기준작 표시를 추가했다. 불바닥은 발생 위치와 높이, 가장자리와 빛의 양을 유지하고 안쪽의 색 분포만 바꿨다. [측정과 관찰](../docs/design-system/README.md#불바닥과-화염-장벽)을 남겼다. 관련 Node 테스트 356개와 Chrome 검사 4종이 통과했다. 편집기에는 적용하지 않았다.

**[불바닥·화염 장벽 3차](../docs/design-system/fire-zones.html?view=zones3&seed=53&angle=45) · 장벽 확정 · 불바닥 비교 기록**　[불바닥의 밝기](../docs/design-system/fire-zones.html?view=floor3&seed=53&angle=45&segment=loop), [양끝의 높이](../docs/design-system/fire-zones.html?view=wall3&seed=17&angle=30&segment=loop), [밝은 탑뷰](../docs/design-system/fire-zones.html?view=wall3&seed=53&angle=90&backdrop=light&segment=loop), [소화 중 잔열](../docs/design-system/fire-zones.html?view=wall3&seed=17&angle=30&segment=end)을 2차와 비교한다. [시드별 편차와 관찰 기록](../docs/design-system/README.md#불바닥과-화염-장벽)을 남겼다. 관련 Node 테스트 354개와 Chrome 검사 4종이 통과했다. 원본과 1·2차, 기존 편집기를 유지했다.

**[불바닥·화염 장벽 2차](../docs/design-system/fire-zones.html?view=zones2&seed=53&angle=30) · 비교 기록**　[장벽 소화](../docs/design-system/fire-zones.html?view=wall2&seed=53&angle=30&segment=end)에서 불끝이 낮아져 바닥의 잔열로 이어진다. [불바닥 안쪽과 외곽](../docs/design-system/fire-zones.html?view=floor2&seed=53&angle=45&segment=loop), [장벽 양끝](../docs/design-system/fire-zones.html?view=wall2&seed=17&angle=30&segment=loop), [탑뷰의 구분](../docs/design-system/fire-zones.html?view=zones2&seed=53&angle=90&segment=loop)을 비교한다. [시드 6개 측정과 한계](../docs/design-system/README.md#불바닥과-화염-장벽)를 기록했다. 관련 Node 테스트 350개와 Chrome 검사 4종이 통과했다. 1차와 원본을 유지했으며 편집기에는 적용하지 않았다.

**[불바닥·화염 장벽 1차](../docs/design-system/fire-zones.html?view=zones&seed=53) · 비교 기록**　[밑동 깊이](../docs/design-system/fire-zones.html?view=shape&seed=53)와 [장벽 높이·흐름](../docs/design-system/fire-zones.html?view=wall&seed=53)을 분리해 비교한다. [검증 기록](../docs/design-system/README.md#불바닥과-화염-장벽)에 점화, 90장 반복, 공급 중단 후 소멸과 시점별 관찰값을 정리했다. 관련 Node 테스트 345개와 Chrome 검사 4종(불바닥·장벽, 파이어볼 기준, 재질 비교, 모닥불·횃불)이 통과했다. 기존 원본과 편집기는 유지했다.

**[파이어볼 종료 기준 6개 확정](../docs/design-system/fire-end.html?view=guide&seed=53)**　명중·만료 2차, 취소 3차, 오래된 불끝부터 식히는 잔상과 취소 예외, 단발·강공격 60장, [연사용 개선 24장](../docs/design-system/fire-end.html?view=repeat&rate=3&seed=53)을 등록했다. [가로 틈 수정 전후](../docs/design-system/fire-end.html?view=seams&seed=53&frame=44&mode=ink)와 네 발 연사를 검증했다. 관련 Node 테스트 339개와 Chrome 검사 10종이 통과했다. 게임 내 가독성은 별도 검증 대상이다.

**[취소 3차와 연사용 폭발](../docs/design-system/README.md#3차-비교) · 비교 기록**　[취소 세 방식](../docs/design-system/fire-end.html?view=cancel3&seed=53)과 [폭발 단발](../docs/design-system/fire-end.html?view=quick3&seed=53), [초당 2발](../docs/design-system/fire-end.html?view=quick3&rate=2&seed=53)과 [초당 3발](../docs/design-system/fire-end.html?view=quick3&rate=3&seed=53)을 비교했다. 네 발의 중첩과 마지막 소멸을 연구 화면에서 확인했다. 관련 Node 테스트 335개와 Chrome 검사 9종 통과.

**[파이어볼 종료 2차](../docs/design-system/README.md#파이어볼-종료) · 비교 기록**　[명중](../docs/design-system/fire-end.html?view=hit2&seed=53) · [만료](../docs/design-system/fire-end.html?view=expire2&seed=53) · [취소](../docs/design-system/fire-end.html?view=cancel2&seed=53) · [연사용 별도 후보](../docs/design-system/fire-end.html?view=quick&seed=53). 1차를 보존하고 같은 경로에서 접촉 순간의 밝기와 면적, 잔열 이동, 수축 시간을 비교했다. 관련 Node 테스트 330개와 Chrome 검사 8종이 통과했다.

**[파이어볼 종료 1차](../docs/design-system/README.md#파이어볼-종료) · 비교 기록**　[명중·만료·취소](../docs/design-system/fire-end.html?view=end&seed=53) → [잔상 소멸](../docs/design-system/fire-end.html?view=wake&seed=53) → [5-4 원본과 A-5 폭발](../docs/design-system/fire-end.html?view=hit&seed=53). 경로 4종, 구체 2종과 잔상 종료를 확인했다. 관련 Node 테스트 323개와 Chrome 검사 7종이 통과했다.

**[모닥불·횃불 1차](../docs/design-system/README.md#모닥불횃불-1차-기록) · 비교 기록**　[폭](../docs/design-system/fire-hearth.html?view=width&seed=53) → [접지](../docs/design-system/fire-hearth.html?view=still&seed=53) → [이동·소화](../docs/design-system/fire-hearth.html?view=move&seed=53) → [전투용 불과 대비](../docs/design-system/fire-hearth.html?view=contrast1&seed=53). 시드 8개로 반복·부착·분리·소멸을 확인했다. 관련 Node 테스트 296개와 Chrome 검사 6종이 통과했다.

**[불 재질 연구](1.9.0.md#5-4-후속-불-재질-연구) · 비행 잔상 2차 기준작 확정**　[직선 이동](../docs/design-system/materials.html?axis=trail2&route=normal&orb=flow&seed=53#fire)과 [방향 전환](../docs/design-system/materials.html?axis=trail2&route=bend&orb=flow&seed=53#fire)에서 왼쪽 1차와 오른쪽 2차를 비교한다. 형태만 변경, 흐름만 변경, 연결과 움직임 보완을 순서대로 볼 수 있다. [원본과 1차](../docs/design-system/materials.html?axis=trail&route=normal&orb=flow&seed=53#fire)도 유지한다. 오른쪽 2차가 기준이며 두 구체의 쓰임은 미정이다.

시드 53에서 구체 16px 뒤의 평균 폭이 22.4→28.0px로 넓어졌다. Chrome 직선 12~35번의 전방 이동 추정값은 평균 3.79→1.25px/장이다. [작화 기준과 측정](../docs/design-system/README.md#불-잔상-비교)에 여섯 시드의 범위와 예외를 기록했다. 시드 8개로 표시 경계와 원본 구체를 검사했고 관련 Node 테스트 288개와 Chrome 검사 5종(불 잔상, 재질 비교, 불 구체, 발사 비교, 전기 연구)을 통과했다.

**[번개 재질 연구](1.9.0.md#5-4-후속-번개-재질-연구) 완료 · 2026년 12월 20일**　[기준작 세 형태](../docs/design-system/materials.html?axis=guide&seed=5#lightning)는 구체 1차, 잔상 1차, 충격 고리를 켠 폭발 2차다. 제작자는 폭발 1차와 2차, 고리 끔과 켬 비교에서 모두 오른쪽을 선택했다. [작화 기준](../docs/design-system/README.md#번개-재질-연구)과 [제작 양식](../docs/design-system/WORKSHEET.md#번개-형태별-기록)에 반영했다. [판정 및 검증 기록](completed/v1.9.0/TASKS.md#번개-재질-연구-완료)으로 이관했다.

| 순서 | 내용 | 상태 |
| --- | --- | --- |
| A-1 | [공통 작화 원칙](../docs/design-system/COMMON.md)과 [A 화풍 연구 범위](../docs/design-system/README.md) 분리 | 완료 · [원본 비교](../docs/design-system/index.html) · [제작 양식](../docs/design-system/WORKSHEET.md) |
| A-2 | [원본 연막의 명암과 앞뒤 가림 분석](../docs/material-research/SMOKE-BOMB.md) | 분석·선호 기록 완료 · [팽창·소멸](../tools/material-research/smoke.html#original-23)의 입체감과 연기다운 인상 유지 |
| A-3 | [원본 얼음 가시의 면과 빛 분석](../docs/material-research/ICE-SPIKES.md) | 분석·선호 기록 완료 · [성장·파쇄](../tools/material-research/ice.html#original-7)의 정교함 유지 |
| A-4 | [A 화면 규칙 일곱 가지](../docs/design-system/README.md)와 재질별 제작 출발값 | 초안 보완 완료 · [정점과 감쇠](../docs/design-system/rules.html#timing) · [제작 양식](../docs/design-system/WORKSHEET.md) |
| A-5 | [새 연기](../docs/design-system/study.html#smoke) · [불길](../docs/design-system/study.html?axis=flame#fire) · [공중 폭발](../docs/design-system/study.html?axis=cooling#fire) 검증 | 제작자 선호 기록 완료 · 지면 연기 6/6 · 불길 6/6 유지 |
| A-6 | 공중 폭발의 불길과 연기 전환 점검 · [제작 양식](../docs/design-system/WORKSHEET.md) | [세 가지 경고](../docs/design-system/study.html?axis=combine&checks=1#fire) 구현·기술 검증·화면 점검 완료 |

전체 화풍 기준은 [원본 낙뢰](../docs/material-research/LIGHTNING-STRIKE.md)다. [지면 연기](../docs/design-system/README.md#새-연기에서-유지할-표현)와 [불길](../docs/design-system/README.md#새-불길에서-유지할-표현)은 이번에 선택한 여섯 요소를 각각 유지한다. 흰 중심과 불씨는 단독과 조합을 나누지 않은 종합 선호다. 5-4 외부 판별과 제품 적용은 별도다.

**재료별 시점 기준 정리**　[제작 기준](../docs/design-system/README.md#재료별-시점-적용-방식)과 [점검표](../docs/design-system/WORKSHEET.md#공통-시점-확인)에 화면·지면·입체 공간·이동 방향을 구분했다. 기존 공통 시점 프리셋 6개와 1° 단위 조절은 유지한다. 재료에 따라 편집기 동작을 바꾸는 작업은 디자인 시스템 완성 뒤 진행한다.

**얼음 재질 연구 완료 · 2026년 12월 20일**　제작자가 블록 파쇄 2차를 선택해 [얼음 기준작 다섯 형태](../docs/design-system/ice-guide.html)를 확정했다. 구체 3차, 가시 5차와 시점 3차, 잔상 3차, 지면 폭발 잔해 배치 3차와 시점 2차, 블록 파쇄 2차다. [작화 기준](../docs/design-system/README.md#얼음-작화-기준)과 [제작 양식](../docs/design-system/WORKSHEET.md#얼음-형태별-기록)에 반영하고 [판정 및 검증 기록](completed/v1.9.0/TASKS.md#얼음-재질-연구-완료)으로 정리했다. 5-4 외부 판별과 편집기 적용은 별도로 남아 있다.

**불 구체 · 두 표현 유지**　제작자가 좋아한 빛의 띠가 도는 5-4 원본과 불꽃형 2차를 모두 남긴다. [단독 비교](../docs/design-system/materials.html#fire)에서 두 표현을 확인할 수 있다. 1차 시안은 비교 자료로 보존한다. 충전·발사·비행의 용도별 선호와 조립은 보류했다.

**기본 재료 확장**　[파생 표현 개발계획](1.9.0.md#기본-재료와-파생-표현)에 설정·프리셋·재질·조립으로 표현할 수 있는 범위와 새 기본 재료를 추가할 기준을 정했다. 편집기 적용은 5-5에서 채택한 범위에 따라 6단계에서 진행한다.

## 재질 연구 진행 기록

**1단계 완료** · 원본 244개의 분리 재료 1,890개에 1차 연구 분류를 부여했다. [연구 화면](../tools/material-research/index.html)과 [분류표](../docs/material-research/README.md)에서 원본과 레이어를 대조할 수 있다. 맥락 추정 582개와 묶음 출력 65개는 판독이 더 필요하다.

**2~4단계 완료** · [전기와 줄기 비교, 불·얼음·연기의 세 차례 판별](../docs/archive/material-research/README.md#전기-판별)을 마쳤다. 제품 원본을 유지한다.

**5단계 진행 중** · [조합 규격](../docs/archive/material-research/COMBINATIONS.md)과 [12개 가설](../docs/archive/material-research/hypotheses/README.md), [변경판 검증](../docs/archive/material-research/CONTRASTS.md)을 마쳤다. [조사 자료와 근거 수준](../docs/material-research/README.md)은 재질 연구에 남겼다.

**5-4 제작자 점검 1회 완료 · 외부 판별 대기** · [실제 응답과 분석](../docs/archive/material-research/ROUND5.md)에서 12편 중 10편이 일치했다. 불 구체는 모름, 불 폭발은 연기였다. 확인용 2쌍 모두 일치했다. 본 비교 4쌍 중 3쌍과 후속 불 잔상 1쌍에서 차이를 보고했다. 제작자 기록은 외부 판별에 합산하지 않는다.

**5-4 후속 시안·기술 검사 완료** · [불 구체 3안](../tools/material-research/combinations/fire.html#orb)과 [불 폭발 5안](../tools/material-research/combinations/fire.html#burst-embers)을 비교한다. 불티 움직임은 양쪽에 같은 열기를 적용했다. [구간별 차이](../docs/archive/material-research/FIRE-STUDY.md)를 기록했다. 새 시안의 사람 검토와 기존 5-4의 외부 판별은 별개로 남아 있다.

**5-4 재연구 · 폭발 시안 구현과 기술 검사 완료** · 12월 17일 불 폭발 검토 의견을 반영해 [불덩어리와 연기를 따로 재생](../tools/material-research/combinations/fire.html#structure-body)할 수 있게 했다. [이전 A 실험](../tools/material-research/combinations/fire.html#structure-style)에서는 불꽃 안쪽의 명암만 바꿨다. [외곽과 연기 시점 비교 결과](../docs/archive/material-research/FIRE-BURST.md)에 따른 표현 채택은 보류한다. 구체 표면과 실제 잔상의 조합, 판별 근거를 바탕으로 한 규칙 검토가 남아 있다.

**기존 원본 낙뢰 분석 완료** · 제작자가 고른 A의 기준작은 [기존 원본 낙뢰](../tools/electric-study/strike.html)다. [원본의 줄기·빛·지면 반응](../docs/material-research/LIGHTNING-STRIKE.md)을 분석했다.

| 단계 | 범위 | 상태 |
| --- | --- | --- |
| 1 | 원본과 분리 재료의 재질 분류 | 완료 |
| 2 | 전기 관찰, 규칙, 시안, 판별, 편집기 연결 | 완료 · 실제 판별 1회 |
| 3 | 판별 도구·줄기 비교·연구 기록·다음 양식 | 완료 · 실제 판별 1회 |
| 4 | 불·얼음·연기 개별 연구 | 완료 · 세 차례 판별 후 제품 원본 유지 |
| 5 | 네 재질과 세 가지 형태의 조합 | 진행 중 · 5-4 제작자 점검 완료 · 외부 판별 대기 |
| 6 | 화풍 및 편집기 통합과 호환성 검증 | 제품 원본의 기술 검증은 선행 가능 · 새 표현은 판별 후 채택한 범위만 진행 |
| 7 | 물·흙과 바위 확장, 빛·바람·마력 별도 연구 | 예정 |
