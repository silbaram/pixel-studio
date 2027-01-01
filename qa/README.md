# Pixel VFX Studio 검사 안내

[브라우저 준비와 캡처](UI-QA.md) · [전체 실행 명령](../package.json) · [프로젝트 문서](../docs/README.md) · [버전별 검증 기록](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/completed/README.md)

저장소 루트에서 Node.js 20 이상으로 실행합니다. 브라우저 검사에는 Python 3.10 이상과 Playwright도 필요합니다.

## 검사 선택

| 확인할 내용 | 실행 명령 |
| --- | --- |
| HTML 식별자와 UI 연결 빠른 검사 | `node qa/ui-static-check.mjs` |
| [코어 회귀 검사](../tests/) 전체 | `npm test` |
| 편집·이벤트·내보내기·파티클 UI 모델 | `npm run test:ui` |
| 브라우저 검사 이름과 배포 검사 포함 여부 | `node qa/run-browser.mjs --list` |
| 게임용 ZIP 저장과 다시 열기 | `npm run test:game:browser` |
| 재료 도서관과 무대·변형 | `npm run test:materials:browser` |
| [A 화풍 35종](../docs/design-system/catalog.html)과 나란히 비교 | `npm run test:design:browser` |
| [지면 연막](../docs/design-system/GROUND-SMOKE.md)의 비교 화면과 편집 흐름 | `node qa/run-browser.mjs ground-smoke` |
| 지면 연막의 [조절 범위와 전투 명중 위치](../docs/design-system/GROUND-SMOKE.md#3단계-판정) 측정 | `node qa/ground-smoke-range.mjs` · `--hits` |
| [구형 번개 경로 유지](../docs/design-system/BALL-LIGHTNING.md)의 비교 화면, 선택, 저장, 출력 | `node qa/run-browser.mjs ball-lightning` |
| 구형 번개의 심·몸통·빛 측정과 전후 시트 | `node tools/ball-lightning/report.mjs` · `--sheet 파일.png 9` |
| [서리 파동 좁은 발광](../docs/design-system/FROST-NOVA.md)의 비교 화면, 선택, 저장, 출력 | `node qa/run-browser.mjs frost-nova` |
| 서리 파동의 가지 구분과 빛의 양 측정, 전후 시트 | `node tools/frost-nova/report.mjs` · `--sheet 파일.png 4` |
| [냉기 숨결 선명한 갈래](../docs/design-system/FROST-BREATH.md)의 비교 화면, 선택, 검토 파일, 저장, 출력 | `node qa/run-browser.mjs frost-breath` |
| 냉기 숨결의 갈래와 틈의 차이, 빛과 색을 따로 바꾼 비교 | `node tools/frost-breath/report.mjs 1 120` |
| [뭉게연기 크고 작은 말림 1차와 2차](../docs/design-system/BILLOW.md)의 비교 화면, 선택, 저장, 출력 | `node qa/run-browser.mjs billow` |
| 미확정 [잿빛 기둥 회색 윗면](../docs/design-system/ASH-COLUMN.md)의 비교 화면, 선택과 원본 복귀, 저장, 출력 | `node qa/run-browser.mjs ash-column` |
| 잿빛 기둥의 황색 면, 명암, 배경에 묻힌 윤곽, 전후 시트 | `node tools/ash-column/report.mjs 1 120` · `--sheet 파일.png 5` |
| [포물선 비행 말리는 포연](../docs/design-system/CANNON-SHOT.md)의 비교 화면, 선택과 원본 복귀, 저장, 출력 | `node qa/run-browser.mjs cannonball` |
| 포물선 비행의 **위아래 여백**, 전에 저장한 작업의 크기 유지 | `node qa/run-browser.mjs cannonball-margin` |
| 개별 재료의 [**멀리 가는 조각까지 담기**](../docs/SHARED-MATERIALS.md#시드에-따라-멀리-가는-조각). 새 레이어, 전에 저장한 작업, 드문 시드까지 담는 여섯 재료와 불방울 안내, 이전 버전에서 열 파일, 내 재료, 시트 한도의 질문과 취소, 스킬 제작. `LIBRARY=saved`처럼 하나씩 나눠 돌릴 수 있다. | `node qa/run-browser.mjs kit-margin` |
| [4096px 시트](../docs/design-system/CANNON-SHOT.md#4096px-시트). 새 VFX의 Cannon shot, 전에 저장한 작업, 들어가지 않는 효과를 편집기의 저장 버튼으로 내보내 PNG와 좌표를 대조 | `node qa/run-browser.mjs sheet-size` |
| [흙 폭발 솟는 흙먼지](../docs/design-system/DIRT-EXPLOSION.md)의 비교 화면, 선택과 원본 복귀, 저장, 출력 | `node qa/run-browser.mjs dirt-explosion` |
| [충격 연기](../docs/design-system/IMPACT-SMOKE.md) 가운데 확정한 내려치기와 바위 낙하, 미확정 천둥 파동의 비교 화면, 편집기와 같은 그림인지, 선택, 작업 파일, 원본 복귀, 저장, 출력, 편집기 1배속 재생. `IMPACT_SMOKE=thunder`처럼 하나씩 나눠 돌릴 수 있다. | `node qa/run-browser.mjs impact-smoke` |
| 충격 연기의 원호 윤곽, 바닥에 닿은 열, 좌우 겹침, 짙기, 많은 시드의 잘림, 전후 시트 | `node tools/impact-smoke/report.mjs` · `--edges` · `--sheet 파일.png hammer whole 9 16,30` |
| [연기 첫 묶음](../docs/design-system/SMOKE-BATCH-1.md) 여덟 효과의 비교 화면, 편집기와 같은 그림인지, 작업 파일, 원본과 좁은 흰 심으로의 복귀, 저장, 출력, 편집기 1배속 재생, 세 곳에서의 선택. 모두 확정. `SMOKE_BATCH=smite,zap`처럼 나눠 돌릴 수 있다. | `node qa/run-browser.mjs smoke-batch` |
| [연기 둘째 묶음](../docs/design-system/SMOKE-BATCH-2.md) 일곱 효과의 같은 검사와, 가장 멀리 가는 장면이 비교 창 안에 있는지. 모두 확정. `SMOKE_BATCH=quake,slam`처럼 나눠 돌릴 수 있다. | `node qa/run-browser.mjs smoke-batch-2` |
| [연기 셋째 묶음](../docs/design-system/SMOKE-BATCH-3.md) 다섯 폭발의 같은 검사. 모두 확정. 대형 구름 폭발은 재료가 13개라 원본도 편집기의 1배속을 조금 못 따라가므로 기준이 느슨하다. 대폭발은 내려받는 16층 파일과 화면의 그림이 칸마다 같은지, 22재료 보기가 따로 있는지도 본다. `SMOKE_BATCH=nuke,big`처럼 나눠 돌릴 수 있다. | `node qa/run-browser.mjs smoke-batch-3` |
| [연기 넷째 묶음](../docs/design-system/SMOKE-BATCH-4.md) 다섯 발사와 비행의 같은 검사와, 가장 멀리 가는 장면이 비교 창 안에 있는지. 연속 발사광만 미확정이고 나머지 넷은 확정. `SMOKE_BATCH=pistol,smg`처럼 나눠 돌릴 수 있다. | `node qa/run-browser.mjs smoke-batch-4` |
| [연기 다섯째 묶음](../docs/design-system/SMOKE-BATCH-5.md) 계속 나오는 일곱 연기와 화염 기둥 위의 그을음의 같은 검사와, 연기와 다른 버전을 두 레이어로 따로 바꾸고 되돌리기. 확정된 불, 불끝, 흰 심, 먼지와 함께 쓰는 조합까지 비교가 15개다. 소환 등장은 끝을 고치기 전의 그림과도 견주고, 화염 기둥은 바닥 먼지와 그을음의 높이를 나눠 본다. 소환 등장의 1차 말고는 모두 확정. `SMOKE_BATCH=breath,emp`처럼 나눠 돌릴 수 있다. | `node qa/run-browser.mjs smoke-batch-5` |
| [연기 여섯째·일곱째 묶음](../docs/design-system/SMOKE-BATCH-6.md) 수증기 다섯과 떨어지는 먼지 둘의 같은 검사와, 확정된 좁은 발광·솟는 흙먼지·가시의 흙먼지와 함께 쓰는 조합, 불꽃놀이 2차와 1차의 비교. 비교가 12개다. 완성 효과가 없는 셋은 레이어 9·10·14개 파일로 본다. 불꽃놀이 1차 말고는 모두 확정. `SMOKE_BATCH=frost,warp`처럼 나눠 돌릴 수 있다. | `node qa/run-browser.mjs smoke-batch-6` |
| 비교 화면이 왼쪽 그림을 무엇이라 부르는지. 파일에 든 버전, 단추와 파일 이름을 대조하고, 옅게 남은 연기와 빈 장을 나누어 적는지 본다. **왼쪽이 원본이 아닌 비교를 더하면 이 표에도 적는다.** | `node --test tests/comparison-words.test.mjs` |
| [완성 효과의 재료·모듈 편집](../README.md#완성-효과의-재료와-모듈-바꾸기). 확정판과 같은 517장, 교체·조정·복원, 장면 적용, 저장과 재편집, PNG·시트, 앞 잘림의 확인, 324장 로켓의 두 시트를 줄이거나 지금 크기로 저장하고 취소하기. `ASSEMBLY_STUDIO=canvas,long`처럼 나눠 돌릴 수 있다. | `node qa/run-browser.mjs assembly-studio` |
| [라이브러리](../README.md#vfx-제작에서-재료-고르기). 두 주소의 새 탭과 새로고침, 완성 효과 244장의 중복, 분리 재료 69종의 단독 추가와 재편집, 빛 재료 5종과 물 재료 6종, 전기 재료 3종, 얼음 재료 6종, 흩날리는 재료 4종, 획득물 재료 3종, 문양 재료 3종, 빛기둥 재료 2종, 베기 재료 3종, 타격 불티, 구르는 먼지, 공중의 연기 2종, 불 5종, 돌 2종과 마름모 조각, 불꽃놀이의 불꽃과 온기 2종, 깎은 먼지, 알알이 식는 탄 바닥, 불 품은 구름과 불방울·불씨의 새 모양, 바닥에 깔린 빛과 섬광 돔과 총구의 순간광, 무기와 번개가 지나간 자국 7개의 검색부터 시트까지, 그림자 방울의 움직임과 색, 교체와 시트, 녹는 방울과 작은 십자, 불길 이음의 검색과 설명, 원으로 칠하는 먼지와 연기의 설명과 파티클로 다시 만들기, 파티클이 잘릴 때의 안내와 추가 단추, 합친 줄과 안내형 조립기, 레시피 편집기의 안내, 창 크기 네 가지에서 안내가 입력과 미리보기를 가리지 않는지, 교체, 직접 정한 시간의 유지, 미리보기의 빠른 전환, 내보내기, 예전 링크, 스킬 제작. 개별 재료 576장의 중복과 잘린 이름, 모양 고르기, 긴 모양 목록의 검색·분류·키보드·한글 조합과 지나가는 분류 제목, 그림이 같은 두 쌍의 자리, 이전 판 탭과 함께 쓰는 즐겨찾기와 내 재료. `LIBRARY=addresses,solo`처럼 나눠 돌릴 수 있다. | `node qa/run-browser.mjs library` |
| [기본 재료 12종 전후 비교](../docs/BASIC-MATERIALS.md). 모양 29가지의 같은 순간, 주소 복원, 연속 그림, 이전 카드 1,614장의 대응표. | `node qa/run-browser.mjs basic-materials` |
| 그 세 효과의 1배속 재생과 준비 시간. 하나씩 따로 잰다. `ASSEMBLY_STAGE=rocket`, `ASSEMBLY_HEAVY=1` | `python -B qa/assembly-studio-speed.py` |
| 대폭발의 불과 연기를 빠르게 그리는 길이 전의 길과 같은 그림인지. | `node --test tests/big-explosion-speed.test.mjs` |
| 그 빠른 길을 편집기 파일의 모든 조합에서 실제로 쓰는지. 그림이 같아도 전의 길로 돌아가면 실패한다. 제품 코드에는 세는 부분이 없다. | `node --test tests/big-explosion-work.test.mjs` |
| 효과와 재료마다 허용하는 그림 버전. 손으로 적은 표와 편집기의 목록을 대조하고, 다른 효과의 버전과 빠진 버전을 찾는다. **버전을 더하면 이 표에도 적는다.** | `node --test tests/version-lists.test.mjs` |
| [불 첫 묶음](../docs/design-system/FIRE-BATCH-1.md) 다섯 불길의 비교 화면, 편집기와 같은 그림인지, 작업 파일, 불과 연기를 따로 바꾸고 되돌리기, 저장, 출력, 편집기 1배속 재생. 연기와 함께 쓰는 조합까지 비교가 아홉 개다. 모두 확정. `FIRE_BATCH=breath,tornado`처럼 나눠 돌릴 수 있다. | `node qa/run-browser.mjs fire-batch` |
| [불 둘째 묶음](../docs/design-system/FIRE-BATCH-2.md) 세 불과 두 내장 연기의 같은 검사와, 원본·불만·연기만·동시 네 파일을 따로 바꾸고 되돌리기, 대폭발의 16층 파일과 22재료 보기의 구분. 연기와 함께 쓰는 조합까지 비교가 여덟 개다. 모두 확정. `FIRE_BATCH=jetpack,shadow`처럼 나눠 돌릴 수 있다. | `node qa/run-browser.mjs fire-batch-2` |
| [불 셋째 묶음](../docs/design-system/FIRE-BATCH-3.md) 불의 고리, 화염 기둥, 화염 숨결, 파이어볼, 대폭발의 같은 검사와, 이미 있던 버전마다 새 불을 더하고 하나씩 되돌리기. 비교가 18개다. 모두 확정. `FIRE_BATCH=ring,fireball`처럼 나눠 돌릴 수 있다. | `node qa/run-browser.mjs fire-batch-3` |
| [화염 분사 끝의 불](../docs/design-system/JET-TIP.md)을 원본, 확정 불끝, 확정 연기, 둘 다와 견준 네 비교와, 여섯 층 파일에서 재료마다 하나씩 되돌리기. 미확정. `FIRE_BATCH=tip,tip-both`처럼 나눠 돌릴 수 있다. | `node qa/run-browser.mjs jet-tip` |
| [번개 첫 묶음](../docs/design-system/LIGHTNING-BATCH-1.md) 다섯 번개를 원본과 견준 비교와, 전기 타격·전기 충전을 확정 연기와 함께 쓴 비교. 비교가 7개다. 두 층 파일에서 전류와 연기를 하나씩 되돌린다. 첫 검토판이라 미확정이다. `BOLT_BATCH=zap,coil`처럼 나눠 돌릴 수 있다. | `node qa/run-browser.mjs bolt-batch-1` |
| [번개 첫 묶음 보완](../docs/design-system/LIGHTNING-BATCH-1-LIT.md) 같은 일곱 비교를 원본, 첫 검토판, 보완판 세 그림으로 본다. 세 판의 작업 파일을 편집기에서 각각 연다. 보완판은 모두 확정이고, 재료 목록·레이어·완성 효과에서도 직접 고른다. `BOLT_BATCH`로 나눠 돌릴 수 있다. | `node qa/run-browser.mjs bolt-batch-1-lit` |
| [전기 충전의 새 후보](../docs/design-system/CHARGE-BOLTS.md)를 원본, 첫 검토판, 직전 보완판과 견준 비교 두 개. 네 판의 작업 파일을 편집기에서 각각 열고, 층 파일에서 전류와 확정 연기를 따로 되돌린다. 직전 보완판만 확정이고 새 후보와 첫 검토판은 목록에 없는지 본다. `CHARGE_BOLTS=charge:page`나 `charge-smoke:files`처럼 넷으로 나눠 돌릴 수 있다. | `node qa/run-browser.mjs charge-bolts` |
| [번개 둘째 묶음](../docs/design-system/LIGHTNING-BATCH-2.md) 다섯 잔전류를 원본과 견준 비교와, 전기 충전·천둥 파동·전자기 파동을 확정 줄기나 확정 연기와 함께 쓴 비교. 비교가 10개다. 층 파일에서 전류, 줄기와 연기를 하나씩 되돌린다. 천둥 파동은 확정이라 재료 목록과 레이어에서 직접 고르고, 나머지 넷은 미확정이라 목록에 없는지 본다. `BOLT_BATCH=charge:page`나 `pulse-smoke:files`처럼 스무 부분으로 나눠 돌릴 수 있다. | `node qa/run-browser.mjs bolt-batch-2` |
| [플라스마 폭발의 선택판](../docs/design-system/PLASMA-ARCS.md)을 원본, 첫 검토판과 견준 비교. 화면이 센 고리의 칸, 세 판의 작업 파일, 첫 검토판의 비교와 오가는 링크를 본다. 선택판은 확정이라 재료 목록, 레이어와 완성 효과에서 직접 고르고, 첫 검토판은 목록에 없는지 본다. `PLASMA_ARCS=page`나 `files`로 나눠 돌릴 수 있다. | `node qa/run-browser.mjs plasma-arcs` |
| [얼음 첫 묶음](../docs/design-system/ICE-BATCH-1.md) 다섯 효과의 작은 조각을 원본과 견준 비교. 화면이 센 칸과 읽히는 비율, 1배속 재생과 눈보라의 이음매, 재료·전체·확정된 서리 파동과 함께의 작업 파일을 편집기에서 여는 것, 층을 하나씩 되돌리기, 저장과 시트를 본다. 빙결과 얼음 파열은 확정이라 재료 목록, 레이어와 완성 효과에서 직접 고르고, 나머지 셋은 목록에 없는지 본다. `ICE_BATCH=freeze:page`나 `spikes:files`처럼 열 부분으로 나눠 돌릴 수 있다. | `node qa/run-browser.mjs ice-batch-1` |
| [얼음 가시와 눈보라의 보완판](../docs/design-system/ICE-SECOND.md)을 원본, 1차와 견준 비교. 확정한 두 그림을 재료 목록, 레이어와 완성 효과에서 직접 고르고, 1차는 목록에 없는지 본다. 화면이 센 칸과 흰 덩이, 세 판의 작업 파일을 편집기에서 열고 되돌리기, 저장과 시트, 1차 비교와 오가는 링크를 본다. 1차나 보완판을 쓰는 동안 보정 강도 버튼이 꺼지고 원본에서 다시 듣는지를 편집기와 재료 도서관에서 본다. `ICE_SECOND=spikes:page`나 `editor`처럼 일곱 부분으로 나눠 돌릴 수 있다. | `node qa/run-browser.mjs ice-second` |
| 두 보완판의 면적·불투명한 양·흰 덩이·읽히는 칸·이음매, 가시의 점선과 그림 밖으로 잘린 칸 | `node tools/ice-second/report.mjs blizzard 17,53,8069` · `edge 1-60` |
| [얼음 둘째 묶음](../docs/design-system/ICE-BATCH-2.md) 창의 서리 잔상과 냉기 입자, 파열 조각의 테, 빙결의 냉기를 원본, 이 재료를 숨긴 그림과 견준 비교와, 원본을 유지하는 눈꽃 알갱이의 같은 화면. 창의 두 그림, 확정된 부스러기, 확정된 조각과 함께 쓴 비교도 본다. 비교가 8개다. 화면이 센 칸, 두 배경과 빛, 1배속 재생과 창의 이음매, 재료·전체·숨긴 파일을 편집기에서 열고 되돌리기, 저장과 시트를 본다. 숨김 파일이 화면과 같은 빙결 둘과 개별 층 참고용인 여섯을 단추 이름, 안내와 실제 색으로 나눠 본다. 잔상과 두 냉기는 확정이라 재료 목록, 레이어와 완성 효과에서 직접 고르고, 파열의 테와 함께 쓰는 값은 목록에 없는지 본다. `ICE_BATCH_2=wake:page`나 `freeze:files`처럼 열여섯 부분으로 나눠 돌릴 수 있다. | `node qa/run-browser.mjs ice-batch-2` |
| 다섯 재료의 면적·불투명한 양·흰 덩이·장마다 바뀌는 칸, 전체 안에서 두 배경과 빛 켬·끔마다 읽히는 칸 | `node tools/ice-batch-2/report.mjs wake,mist 13,17,53` · 끝에 `0/4`처럼 적으면 시드를 나눠 잰다 |
| [물 첫 묶음](../docs/design-system/WATER-BATCH-1.md) 부서지는 파도의 몸통과 거품, 간헐천의 물기둥, 물 튀김에서 되솟는 줄기, 물 분사의 물줄기를 원본, 이 재료를 숨긴 그림과 견준 비교. 파도의 두 그림을 함께 쓴 비교까지 6개다. 화면이 센 칸, 두 배경과 빛, 1배속 재생과 물 분사의 이음매, 재료와 전체의 원본과 새 그림 파일을 편집기에서 열고 되돌리기, 저장과 시트를 본다. 숨긴 그림은 같은 그림이 되는 파일이 없어 받기 단추가 없는지도 본다. 파도의 몸통과 물 분사는 확정이라 재료 목록, 레이어와 완성 효과에서 직접 고른다. 몸통과 거품을 함께 쓴 파도는 완성 효과에서만 고르고, 거품 하나와 나머지 둘은 목록에 없는지 본다. `WATER_BATCH_1=wave:page`나 `column:files`처럼 열두 부분으로 나눠 돌릴 수 있다. | `node qa/run-browser.mjs water-batch-1` |
| 다섯 재료의 면적·흰 덩이·장마다 바뀌는 칸, 전체 안에서 두 배경과 빛 켬·끔마다 읽히는 칸 | `node tools/water-batch-1/report.mjs wave,foam 6,17,53` · 끝에 `0/4`처럼 적으면 시드를 나눠 잰다 |
| [바람 첫 묶음](../docs/design-system/WIND-BATCH-1.md) 회오리바람의 흙먼지와 윗구름, 나뭇잎 폭풍의 발밑 바람, 눈보라의 바람 띠를 원본, 이 재료를 숨긴 그림과 견준 비교. 회오리바람의 두 검토판을 함께 쓴 비교와, 눈보라의 확정된 눈안개에 바람 띠를 더한 비교까지 6개다. 화면이 센 칸, 두 배경과 빛, 1배속 재생과 이음매, 재료와 전체의 원본과 새 그림 파일을 편집기에서 열고 되돌리기, 저장과 시트를 본다. 발밑 바람과 바람 띠는 확정이라 재료 목록, 레이어와 완성 효과에서 직접 고른다. 숨긴 그림에 받기 단추가 없는지, 회오리바람의 둘과 함께 쓰는 값은 목록에 없는지, 확정된 눈안개는 목록에 그대로 있는지도 본다. `WIND_BATCH_1=dust:page`나 `gusts:files`처럼 열두 부분으로 나눠 돌릴 수 있다. | `node qa/run-browser.mjs wind-batch-1` |
| 네 바람 재료의 면적·흰 덩이·장마다 바뀌는 칸, 전체 안에서 두 배경과 빛 켬·끔마다 읽히는 칸 | `node tools/wind-batch-1/report.mjs dust,cloud 4,17,53` · 끝에 `0/4`처럼 적으면 시드를 나눠 잰다 |
| [흙·바위 첫 묶음](../docs/design-system/EARTH-BATCH-1.md) 지면 강타의 바위와 균열, 무거운 착지의 균열, 흙 폭발의 흙덩이, 대지 가시의 파편, 지진의 땅 조각을 원본, 이 재료를 숨긴 그림과 견준 비교. 다섯 효과의 확정된 먼지와 층으로 쌓은 비교까지 11개다. 화면이 센 칸, 두 배경과 빛, 1배속 재생, 재료와 전체의 원본과 새 그림 파일을 편집기에서 열고 되돌리기, 저장과 시트를 본다. 두 균열은 확정이라 재료 목록, 레이어와 완성 효과에서 직접 고르고, 나머지 넷은 목록에 없는지, 확정된 먼지는 목록에 그대로 있는지도 본다. `EARTH_BATCH_1=stones:page`나 `rift:files`처럼 스물두 부분으로 나눠 돌릴 수 있다. | `node qa/run-browser.mjs earth-batch-1` |
| 여섯 흙·바위 재료의 면적·흰 덩이·장마다 바뀌는 칸, 전체 안에서 두 배경과 빛 켬·끔마다 읽히는 칸 | `node tools/earth-batch-1/report.mjs stones,clods 4,17,53` · 끝에 `0/4`처럼 적으면 시드를 나눠 잰다 |
| [마법·마력 첫 묶음](../docs/design-system/MAGIC-BATCH-1.md) 주문 충전의 모이는 고리, 마력 구체의 궤도, 연속 마법탄의 머리, 마력 폭발의 고리, 마법진 발동의 바닥 파문을 원본, 이 재료를 숨긴 그림과 견준 비교 5개. 화면의 수치가 보이는 그림의 칸을 직접 센 값과 같은지, 두 배경과 빛, 1배속 재생, 재료와 전체의 원본과 새 그림 파일을 편집기에서 열고 되돌리기, 저장과 시트를 본다. 모이는 고리와 궤도는 확정이라 재료 목록, 레이어와 완성 효과에서 직접 고른다. 마력 폭발은 완성 효과에서만 고르고, 고리 하나와 나머지 둘은 목록에 없는지도 본다. `MAGIC_BATCH_1=strands:page`나 `bolt:files`처럼 열 부분으로 나눠 돌릴 수 있다. | `node qa/run-browser.mjs magic-batch-1` |
| 다섯 마력 재료의 면적·흰 덩이·장마다 바뀌는 칸, 전체 안에서 두 배경과 빛 켬·끔마다 읽히는 칸 | `node tools/magic-batch-1/report.mjs strands,bolt 5,17,53` · 끝에 `0/4`처럼 적으면 시드를 나눠 잰다 |
| [에너지장 첫 묶음](../docs/design-system/ENERGY-BATCH-1.md) 내파의 어두운 구, 방어막 충돌의 막, 에너지 원반의 몸, 전송 발판의 떠오르는 고리를 원본, 이 재료를 숨긴 그림과 견준 비교 4개. 화면의 수치가 보이는 그림의 칸을 직접 센 값과 같은지, 두 배경과 빛, 1배속 재생, 재료와 전체의 원본과 새 그림 파일을 편집기에서 열고 되돌리기, 저장과 시트를 본다. 방어막은 확정이라 재료 목록, 레이어와 완성 효과에서 직접 고른다. 전송 발판은 완성 효과에서만 고르고, 그 재료 하나와 나머지 둘은 목록에 없는지, 숨긴 그림에 받기 단추가 없는지도 본다. `ENERGY_BATCH_1=fold:page`나 `disc:files`처럼 여덟 부분으로 나눠 돌릴 수 있다. | `node qa/run-browser.mjs energy-batch-1` |
| 네 에너지장 재료의 면적·흰 덩이·장마다 바뀌는 칸, 전체 안에서 두 배경과 빛 켬·끔마다 읽히는 칸 | `node tools/energy-batch-1/report.mjs fold,shell 2,17,53` · 끝에 `0/4`처럼 적으면 시드를 나눠 잰다 |
| [보완판 다섯](../docs/design-system/SECOND-BATCH-1.md) 회오리바람의 흙먼지와 윗구름, 흙 폭발의 흙덩이, 연속 마법탄의 머리, 마법진 발동의 바닥 파문을 원본, 1차와 견준 비교. 회오리바람의 둘을 함께 쓴 비교와 흙덩이를 확정 먼지와 함께 쓴 비교까지 7개다. 화면의 수치가 보이는 그림의 칸을 직접 센 값과 같은지, 두 배경과 빛, 1배속 재생, 무작위 시드, 세 판의 재료와 전체 파일을 편집기에서 열고 되돌리기, 저장과 시트, 1차 비교로 가는 링크를 본다. 1차와 보완판이 어느 목록에도 없는지도 본다. `SECOND_BATCH_1=dust:page`나 `surge:files`처럼 열네 부분으로 나눠 돌릴 수 있다. | `node qa/run-browser.mjs second-batch-1` |
| 다섯 보완판의 칸, 흰 덩이, 두 배경에서 구분되는 칸, 원본보다 약한 장의 비율과 가장 약한 장면 | `node tools/second-batch-1/report.mjs dust,surge 1-60` · 시드는 `40,18`처럼 적어도 된다 |
| [연기와 불의 확정](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/TASKS.md#연기와-불의-확정) 과 [번개 다섯 가지의 확정](../docs/design-system/LIGHTNING-BATCH-1-LIT.md#등록-전후의-검사), [천둥 파동 잔전류의 확정](../docs/design-system/LIGHTNING-BATCH-2.md#천둥-파동의-등록-전후), [플라스마 폭발 방전의 확정](../docs/design-system/PLASMA-ARCS.md#등록-전후), [빙결과 얼음 파열의 확정](../docs/design-system/ICE-BATCH-1.md#등록-전후), [얼음 가시와 눈보라 보완판의 확정](../docs/design-system/ICE-SECOND.md#등록-전후), [열한 가지의 확정](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/TASKS.md#선택-버전-열한-가지의-확정), [네 가지의 추가 확정](https://github.com/silbaram/pixel-studio/blob/a0958397db373e60fbd059072675d5e7857bde86/plans/TASKS.md#선택-버전-네-가지의-추가-확정) 뒤에 전에 받은 작업 파일 123개를 편집기에서 열어 그림, 이름, 원본 복귀와 취소, 복제, 저장, ZIP을 본다. 두 층의 버전이 모두 목록에 있는 파일 다섯 개는 층을 하나씩 되돌리고 다시 고른다. `LATER_APPROVED=1/4`처럼 나눠 돌리고, `LATER_ZIPS=폴더`로 ZIP을 남겨 견줄 수 있다. | `node qa/run-browser.mjs later-approved` |
| 다섯 묶음의 같은 수치, 비교 창에 필요한 크기와 전후 시트 | `node tools/impact-smoke/report.mjs smite,cleave` · `--edges smite 1 250` · `--reach quake 1 100` |
| 버전 없이 저장한 [예전 날씨 11종의 크기](../docs/DEFAULT-VERSIONS.md#예전-날씨의-크기). 연 모습, 배경과 입자가 함께 바뀌는지, 취소와 다시 실행, 저장과 다시 열기, 두 시트, 이전 버전에서 열 복사본, 노드 창과 안내형 조립기를 본다. `WEATHER=rain,snow`나 `WEATHER=marked,guided`처럼 나눠 돌릴 수 있다. | `node qa/run-browser.mjs weather-size` |
| 솟는 흙먼지의 편집기 1배속 재생에서 빠지는 구간, 바꾼 뒤 이전 그림이 남는지. 다른 프로그램을 닫고 실행한다. | `node qa/run-browser.mjs dirt-playback` |
| 같은 효과의 레이어 열다섯 개를 편집기에서 1배속으로 재생할 때 빠지는 장, 도중에 멈추기·탐색·버전·시드·색·복제·교체를 한 뒤 이전 그림이 남는지. 다른 프로그램을 닫고 실행한다. | `node qa/run-browser.mjs layers-playback` |
| 편집기가 뜨는 즉시 열거나 재생할 때 첫 장부터 나오는지, 기다리는 동안의 정지·탐색·교체·시드 변경과 반복. 다른 프로그램을 닫고 실행한다. | `node qa/run-browser.mjs playback-start` |
| 새 브라우저 프로필의 첫 재생에서 0~6번이 순서대로 보이는지. 다음 재생과 나눠 적고, 모의 멈춤과 그동안의 조작도 본다. 화면의 갱신 시각으로 재고, 페이지가 늦게 실행된 시각은 따로 적는다. 다른 프로그램을 닫고 실행한다. | `node qa/run-browser.mjs playback-first` |
| [**선택 레이어만 ZIP**을 풀어 연 미리보기](../docs/design-system/DIRT-EXPLOSION.md#zip-미리보기의-첫-재생)의 첫 자동 재생과 직접 누른 재생. Chrome이 화면에 실제로 표시한 시각으로 잰다. 다른 프로그램을 닫고 실행한다. | `node qa/run-browser.mjs preview-first` |
| 두 효과의 둥근 윤곽, 묻힌 윤곽, 탄의 색 차이, 바닥과의 빈 곳, 전후 시트 | `node tools/shot-dirt/report.mjs shot 1 36` · `dirt 1 36` · `--sheet 파일.png shot whole 17 4,14,44,64` |
| 뭉게연기의 면적과 떨어진 조각, 조절값의 끝, 전후 시트 | `node tools/billow/report.mjs` · `--edges` · `--sheet 파일.png 5` |
| [화염 기둥 좁은 흰 심](../docs/design-system/FLAME-PILLAR.md)의 비교 화면, 선택, 저장, 출력 | `node qa/run-browser.mjs flame-pillar` |
| 화염 기둥의 흰 심 폭과 결의 수 측정, 전후 시트 | `node tools/flame-pillar/report.mjs` · `--sheet 파일.png 5` |
| [화염 분사 크고 작은 불끝](../docs/design-system/FLAMETHROWER.md)의 비교 화면, 선택, 저장, 출력 | `node qa/run-browser.mjs flamethrower` |
| 화염 분사의 불끝 구분과 크기, 원인별 비교, 전후 시트 | `node tools/flamethrower/report.mjs` · `--sheet 파일.png 3` |
| [연막 크고 작은 덩이 1차와 2차](../docs/design-system/SMOKE-BOMB.md), [지면 폭발 말려 오르는 연기 1차와 4차, 검토 중인 2차·3차](../docs/design-system/SMALL-EXPLOSION.md)의 비교 화면, 선택, 검토 파일, 저장, 출력 | `node qa/run-browser.mjs smoke-bomb small-explosion` |
| 두 연기의 말림·찢김과 좌우 차이, 하나씩 뺀 비교, 전후 시트 | `node tools/smoke-masses/report.mjs bomb` · `blast` · `bomb --sheet 파일.png 3` |
| 전투 통합 1·2·3차 | `node qa/run-browser.mjs a-combat-lab a-combat-pair a-combat-third` |
| [AI로 만들기](../docs/AI-DRAFTS.md). 조립안의 재료·범위·시간·연결 검사, 서버의 키 보호와 실패 처리, 만들기·중단·다시 만들기·적용·실행 취소·저장·시트까지의 화면. [모의 서버](mock-model.mjs)가 답하므로 실제 모델의 품질은 알 수 없다. | `npm run test:ai` |
| [로컬 MCP](../docs/MCP.md#로컬-인수-검사) 도구 목록·렌더·편집·임시 홈 저장과 탭 연결 | `node qa/mcp-client.mjs` · `python -B -X utf8 qa/mcp-revisions.py --live` |
| 배포 전 브라우저 검사만 | `npm run test:release:browser` |
| 코어 → UI 모델 → 배포 전 브라우저 검사 | `npm run test:release` |

편집기의 목록에는 원본이 없습니다. 위 검사에서 원본으로 되돌리는 단계는 버전 없이 저장한 작업이나 묶음을 열어 확인합니다. 공통 단계는 [`old_saves.py`](old_saves.py)에 있습니다.

`--list`는 브라우저 설치 없이 실행할 수 있습니다. `*-browser.py`에서 접미사를 뺀 이름을 하나 이상 지정하면 입력한 순서대로 실행합니다. 예를 들어 `node qa/run-browser.mjs a-catalog studio-upgrade`로 두 검사를 묶을 수 있습니다. 배포 검사는 [실행기](run-browser.mjs)의 `release` 목록만 사용합니다.

### A 화풍과 라이브러리 검사

[A 화풍 연구](a-style/)에는 브라우저 검사, 수치 측정 스크립트와 전투 비교 기준을 함께 둡니다. `node qa/run-browser.mjs a-catalog`처럼 기존 검사 이름을 그대로 사용합니다. 파일 경로로 직접 실행할 때는 `qa/a-style/`에서 찾습니다.

[라이브러리 실행기](library-browser.py)는 [기능별 검사](library_checks/)를 기존 순서로 실행합니다. `LIBRARY`에 검사 이름을 공백 없이 쉼표로 나열하면 해당 항목만 순서대로 실행합니다. 생략하면 44개를 모두 실행합니다. 아래 PowerShell 예제는 세 항목만 확인하고 기존 환경 변수 값을 복원합니다.

```powershell
$previousLibrary = $env:LIBRARY
try {
    $env:LIBRARY = 'addresses,links,replace'
    node qa/run-browser.mjs library
} finally {
    $env:LIBRARY = $previousLibrary
}
```

| 확인할 내용 | 모듈과 선택 이름 |
| --- | --- |
| 진입·검색·모양·즐겨찾기 | [catalog](library_checks/catalog.py) · `addresses, effects, cards, shapes, alike, favorites, links` |
| 빛·광선·섬광 | [lighting](library_checks/lighting.py) · `lights, rays, beam, comet, flash` |
| 물·전기·얼음·불 | [elements](library_checks/elements.py) · `water, volt, ice, burn, pearl` |
| 획득물·문양·그림자 | [symbols](library_checks/symbols.py) · `drift, loot, glyph, tar` |
| 베기·타격·돌 | [impacts](library_checks/impacts.py) · `blade, moves, blow, rock, chip, ring` |
| 먼지·연기·구름 | [atmosphere](library_checks/atmosphere.py) · `dust, fume, billow, scorch, cloud` |
| 불티·궤적 | [trails](library_checks/trails.py) · `flung, trace` |
| 파티클·잘림 안내 | [particles](library_checks/particles.py) · `puffs, room, row` |
| 추가·교체·시간·출력·스킬 | [editing](library_checks/editing.py) · `solo, replace, time, flight, switch, export, skill` |

## 별도 준비가 필요한 검사

- 재료 품질 보고서는 `npm run audit:quality`로 만든 뒤 `node qa/run-browser.mjs material-quality`로 오프라인 동작을 확인합니다.
- Godot 연동은 `node qa/run-browser.mjs engine-kit`으로 내보낸 뒤 Godot이 설치된 환경에서 `node qa/check-godot.mjs`로 확인합니다. 60Hz 갱신마다, 그리고 프레임·반복·명중·취소·종료의 [경계 앞뒤](../docs/ENGINE-KIT-KO.md#5-시간-계산과-기존-zip)에서 웹과 같은 프레임인지 대조합니다.
- 전투 화면 부하를 측정하려면 `python -B qa/a-style/a-combat-third-browser.py --timing`을 실행합니다. [측정 조건과 해석](../docs/combat-research/COMBAT-3.md)을 함께 확인합니다.

## 기준 자료와 생성 결과

| 위치 | 용도와 관리 방법 |
| --- | --- |
| [fixtures/upgrade/](fixtures/upgrade/README.md) | 이전 버전 JSON·ZIP과 비교값입니다. `studio-upgrade` 일반 검사는 이 자료를 읽습니다. `--capture`는 기준 자료를 다시 만들 때만 사용합니다. |
| [a-combat-baseline.json](a-style/a-combat-baseline.json) · [a-combat-pair-baseline.json](a-style/a-combat-pair-baseline.json) | 작화와 합성 결과의 회귀 비교값입니다. 같은 이름의 `.mjs`를 옵션 없이 Node로 실행해 대조합니다. |
| `qa/.browser-tools/` | 운영체제와 Python 버전별 로컬 설치 도구입니다. 다른 환경에서 다시 설치할 수 있습니다. |
| `artifacts/` | 생성 결과를 모읍니다. UI 캡처는 `capture-ui/`, 내보내기 검사는 `ui-event-kit.zip`과 `ui-export-fixture/`에 저장합니다. |
