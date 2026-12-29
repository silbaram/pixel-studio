# 재료 분리와 조립 시범판

확정한 세 효과를 재료와 모듈로 나누고, 그 모듈만으로 같은 효과를 다시 조립해 보는 시범 화면입니다. 정식 목록과 스튜디오 저장본에는 연결하지 않았습니다.

| 효과 | 확정판 | 열기 |
| --- | --- | --- |
| 파이어볼 던지기 | `tempered-fire` 식으며 퍼지는 불덩이 | [비교](index.html?effect=fireball&example=usual) · [교체 예시](index.html?effect=fireball&example=rocket-blast&frame=46) |
| 발사와 폭발 | `piercing-blast` 표적을 뚫고 식는 폭발 | [비교](index.html?effect=rocket&example=usual) · [교체 예시](index.html?effect=rocket&example=fireball-blast&frame=38) |
| 지면 내리찍기 | `pressed-floor` 눌렸다 들리는 지면 | [비교](index.html?effect=ground&example=usual) · [교체 예시](index.html?effect=ground&example=rocket-column&frame=45) |

로컬 서버를 켠 뒤 `/tools/assembly-kit/index.html`로 엽니다.

## 세 단계

1. **재료** 17종은 겉모습입니다. 알갱이 불, 말리는 연기, 각진 돌처럼 무엇으로 칠하는지만 정합니다. → [materials.js](kit/materials.js)
2. **모듈** 41개는 재료에 움직임과 때를 붙인 것입니다. 모듈은 `발사`, `타격`, `표적 타격`, `비행 길` 가운데 하나에 붙고, 다른 무대로 옮기면 그 무대의 프레임과 자리를 따라갑니다. → [modules.js](kit/modules.js)
3. **조립법**은 무대 하나, 시드 하나, 모듈 16개 이하를 적은 JSON 문서입니다. 그림이나 코드는 들어 있지 않습니다. → [recipes.js](kit/recipes.js) · [document.js](kit/document.js)

켠 모듈은 한 화면에 앞뒤 순서대로 한 번씩만 그립니다. 확정판을 가리거나 잘라 쓰지 않습니다. 단독 재생은 그 모듈만 그립니다. 연기는 같은 종류끼리 한 덩어리로 모아 칠하고, 빛은 겹쳐도 더하지 않고 가장 센 값을 씁니다. 난수는 효과마다 한꺼번에 나누어 놓고 모듈이 제 몫만 가져가므로, 하나를 빼도 다른 모듈의 난수와 때는 바뀌지 않습니다.

## 파일

| 파일 | 하는 일 |
| --- | --- |
| [kit/cards.js](kit/cards.js) | 시드에서 나오는 모든 수. 확정판과 같은 순서로 나눕니다. |
| [kit/bench.js](kit/bench.js) | 앞뒤 두 장, 빛, 붓, 다른 불색 |
| [kit/stages.js](kit/stages.js) | 무대의 크기, 길이, 바닥, 사건, 비행 길 |
| [kit/assemble.js](kit/assemble.js) | 조립 문서를 한 장의 그림으로 |
| [kit/length.js](kit/length.js) | 전체 길이, F0보다 이른 부분, 시트 한 장에 들어가는 장수 |
| [kit/roles.js](kit/roles.js) | 역할 이름과 여러 효과가 함께 쓰는 함수 목록 |
| [sources.js](sources.js) · [worker.js](worker.js) · [player.js](player.js) | 확정판·조립·재료를 같은 길로 그리기, 미리 그리기와 30fps 재생 |
| [saves.js](saves.js) | 시범판 전용 저장 목록 |

## 새 조합 만들기

`빈 조립에서 시작`을 누르고 모듈을 찾아 `조립에 넣기`를 누릅니다. 붙는 장면과 자리는 자동으로 정해집니다. 모듈마다 크기, 퍼짐, 양, 머무는 길이, 늦추기, 자리, 진하기, 불색, 재료, 시드를 바꿀 수 있습니다. 이름으로 저장하거나 `.assembly.json` 파일로 주고받습니다.

코드를 고쳐야 하는 일은 새 재료, 새 움직임, 새 무대입니다. 무대는 지금 셋뿐이라 날아가는 길, 타격 프레임, 그림 크기는 화면에서 바꿀 수 없습니다. 도약에 맞춘 모듈 2개는 내리찍기 무대에서만 쓰고, 날아가는 모듈 5개는 내리찍기 무대에 놓을 수 없습니다.

## 길이와 잘리는 부분

조립의 길이는 무대 길이와 가장 늦게 끝나는 모듈 가운데 긴 쪽입니다. 머무는 길이와 늦추기를 최대로 올려도 332장이며 끝까지 재생하고 시트에도 모두 담습니다. 길이와 여운이 끝나는 프레임은 설정을 바꾸는 즉시 재생 막대 위에 나옵니다.

준비 동작이 있는 모듈 3개(손에 모이는 불, 도약과 낙하의 예고, 도약과 착지 직전의 먼지)는 다른 장면에 붙이거나 앞당기면 F0보다 먼저 시작할 수 있습니다. 이때 나오지 않는 장수와 모두 나오게 하는 늦추기 값을 알려 줍니다. 설정은 바꾸지 않습니다. 시트는 이 부분을 빼도 되는지 물은 뒤에만 만들고, 빠진 장수를 JSON의 `beforeFirstFrame`에 적습니다.

## 재생이 밀릴 때

미리 그리는 그림은 30장까지입니다. 그림이 늦으면 건너뛰지 않고 멈춰 기다립니다. 멈춘 횟수와 시간, 한 바퀴에 실제로 걸린 시간은 시드 줄 오른쪽에 나옵니다. 로켓 모듈 15개를 모두 다른 불색과 반투명으로 바꿔도 제 속도로 돌지만, 크게 키운 연기 모듈 16개를 저마다 다른 색으로 겹치면 첫 바퀴가 밀립니다.

## 검사

```
node --test tests/assembly-kit.test.mjs tests/assembly-kit-parts.test.mjs
node qa/run-browser.mjs assembly-kit
python qa/assembly-kit-speed.py
node tools/assembly-kit/measure.mjs --example
```

첫 줄은 세 효과의 모든 프레임이 확정판과 칸마다 같은지, 등록된 버전과도 같은지 확인합니다. 셋째와 넷째 줄은 재생과 한 장의 비용을 잽니다. `ASSEMBLY_FILE=파일.assembly.json`을 주면 셋째 줄이 그 조립을 잽니다.
