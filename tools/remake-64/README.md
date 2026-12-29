# A 화풍 첫 묶음 5종과 운석 소환의 왼쪽 연출 제거판

2026-12-26. 여섯 그림 가운데 **세 장을 확정해 선택판에 넣었습니다.** 검토한 파일을 고치지 않고 그대로 연결했습니다. 나머지 세 장은 미등록 A 첫판입니다. 고친 그림은 [보완판](../remake-65/README.md)에 있고, 그 가운데 운석 소환과 신성 강타를 확정했습니다. 파이어볼은 확정판의 색만 다듬은 [색 확정판](../remake-66/README.md)(`tempered-fire`)을 등록했습니다.

| 그림 | 상태 | 선택판 이름 (버전) |
| --- | --- | --- |
| `meteor-call-cleared.js` | 확정 | 운석만 떨어지는 틈 (`lone-meteor`) |
| `ice-lance-throw-a.js` | 확정 | 면이 선 얼음 창 (`faceted-lance`) |
| `lightning-call-a.js` | 확정 | 같은 길로 다시 치는 번개 (`relit-path`) |
| `meteor-call-a.js` · `fireball-throw-a.js` · `holy-smite-a.js` | 미등록 첫판 | — |

먼저 확정한 `opened-rift`, `rooting-lance`, `answering-bolt`, `falling-weight`, `splashing-fire`도 선택판에 그대로 있습니다. 새로 추가할 때는 [기본판](../../docs/DEFAULT-VERSIONS.md)으로 시작합니다.

## 바로 보기

서버 주소는 `http://127.0.0.1:4182/tools/remake-64/index.html`입니다.

| 효과 | 비교 |
| --- | --- |
| 운석 소환 | [제거판 · A 첫판 · A 확정판 F63](index.html?effect=meteor-call&pair=234&actor=1&seed=1&frame=63) · [기존 확정판 · 제거판 · A 확정판 F63](index.html?effect=meteor-call&pair=124&actor=1&seed=1&frame=63) · [기존 확정판 ↔ 제거판 F63](index.html?effect=meteor-call&pair=12&actor=1&seed=1&frame=63) · [기존 확정판 · 제거판 · A 첫판 F63](index.html?effect=meteor-call&pair=123&actor=1&seed=1&frame=63) |
| 파이어볼 던지기 | [기존 확정판 ↔ 색 확정판 F44](index.html?effect=fireball-throw&pair=15&actor=1&seed=1&frame=44) · [기존 확정판 · A 보완판 · 색 확정판 F44](index.html?effect=fireball-throw&pair=145&actor=1&seed=1&frame=44) · [기존 확정판 · A 첫판 · A 보완판 F44](index.html?effect=fireball-throw&pair=134&actor=1&seed=1&frame=44) · [기존 확정판 ↔ A 첫판 F44](index.html?effect=fireball-throw&pair=13&actor=1&seed=1&frame=44) |
| 얼음 창 던지기 | [기존 확정판 ↔ A 확정판 F35](index.html?effect=ice-lance-throw&pair=13&actor=1&seed=1&frame=35) · [밝은 배경 발밑 F65](index.html?effect=ice-lance-throw&pair=13&actor=1&seed=1&frame=65&bg=light) |
| 번개 소환 | [기존 확정판 ↔ A 확정판 F23](index.html?effect=lightning-call&pair=13&actor=1&seed=1&frame=23) |
| 신성 강타 | [기존 확정판 ↔ A 확정판 F16](index.html?effect=holy-smite&pair=14&actor=1&seed=1&frame=16) · [기존 확정판 · A 첫판 · A 확정판 F16](index.html?effect=holy-smite&pair=134&actor=1&seed=1&frame=16) · [기존 확정판 ↔ A 첫판 F15](index.html?effect=holy-smite&pair=13&actor=1&seed=1&frame=15) |

전에 쓰던 링크의 `pair` 번호는 그대로입니다. 1은 기존 확정판, 2는 제거판, 3은 A 첫판, 4는 보완판, 5는 색을 다듬은 판이고 0은 오리지널입니다. 얼음 창과 번개는 3이, 운석과 신성 강타는 4가, 파이어볼은 5가 확정판이 됐습니다. 같은 번호를 두 번 쓰면(`55`, `44`, `33`) 한 그림에 왼쪽은 기존 인물, 오른쪽은 [새 시연 인물](../remake-67/README.md#새-시연-인물)을 세웁니다. 링크에 `look`이 없으면 기존 인물입니다.

[확정판 비교실](../approved-compare/index.html?kind=added)에서 새로 확정한 6종만 볼 수 있습니다. [운석 소환](../approved-compare/index.html?id=lone-meteor&seed=1&frame=63)을 비롯한 이 다섯 효과의 화면에는 보고 있던 시드와 프레임으로 이 비교 화면에 넘어오는 단추가 있습니다.

## 왼쪽 연출의 발생원

시전자를 감싼 보라색 마법진과 빛기둥은 비교 화면이 두 번 겹쳐 그린 것이 아닙니다. 오리지널 `moves/meteor-call`이 시전자 자리에서 `arcane/magic-circle-cast`를, 표적 자리에서 `fire/meteor`를 이어 부르고, 확정판이 두 장면을 모두 다시 그렸습니다.

`meteor-call-cleared.js`는 확정판의 사본에서 시전자 자리의 장면을 그리는 부분을 뺐습니다. 마법진, 기둥, 고리, 떠오르는 조각과 그 발광이 함께 없어집니다. 자르거나 가리지 않았습니다. 시드 난수를 부르는 순서를 지켜 나머지 그림은 확정판과 같습니다.

- 바뀐 장은 시드 1에서 F0~110과 F112입니다. F0은 빛만 다르고 색 칸은 같습니다. 처음에 F1~112로 적은 것을 바로잡았습니다. 가로 464px부터 오른쪽은 모든 장에서 확정판과 한 칸도 다르지 않습니다.
- F63에는 가로 270px 왼쪽에 남은 칸이 없습니다.
- 운석이 나오는 보라색 틈과 궤적, 충돌, 잔해, 193장의 길이는 그대로입니다.

## 기준작과 바꾼 점

기준은 [A 화풍 요약](../../docs/design-system/SUMMARY.md)과 [기준작 35종](../../docs/design-system/catalog.html)입니다. 기준작의 코드나 픽셀을 옮기지 않고 색 단계, 면을 나누는 방법, 정점과 소멸의 순서를 가져왔습니다. 공용 붓은 `style-a.js`에 있습니다.

| 효과 | 본 기준작 | 확정판과의 차이 | 시안에서 바꾼 것 | 그대로 둔 것 |
| --- | --- | --- | --- | --- |
| 운석 소환 | `fire.flight` `fire.contact` `fire.cool` `smoke.burst` `smoke.ground` | 불과 연기가 잔 알갱이로 뭉치고 빛이 화면 절반까지 번진다 | 제거판에서 출발. 넓은 단색 면, 말리는 연기, 광원 가까운 빛, 크기가 다른 적은 파편 | 틈 위치, 낙하 경로, F62 충돌, F179 그을음 해제 |
| 파이어볼 던지기 | `fire.flight` `fire.contact` `fire.single` `smoke.burst` `fire.camp` | 겉면이 잘게 끓고 불티가 많고 빛이 넓다 | 층이 분명한 불, 닿은 다음 장의 정점, +7부터 비는 가운데, 뒤따라 말리는 연기 | 공의 속도, F43 충격 |
| 얼음 창 던지기 | `ice.flight` `ice.hit` `ice.spikes` `ice.block` `ice.trail` | 흰 면이 넓고 눈가루가 많다 | 그늘·옆면·앞면·능선이 나뉜 결정면, 능선을 건너는 반사, F81·82 흰 예고 뒤 분리 | F35 충격, F83 해제, 창의 무게와 관성, 아래 여백 |
| 번개 소환 | `lightning.hit` `lightning.burst` `lightning.flight`, 오리지널 낙뢰 | 줄기 전체가 희고 내리칠 때마다 길이 바뀐다 | 흰 심과 푸른 줄기를 나누고, 심이 빠진 길을 남겼다가 같은 길을 다시 밝힘 | F23·32·38의 세 번 타격 |
| 신성 강타 | `fire.contact`의 정점과 식는 순서, `smoke.ground`, 다섯 원칙 | 금빛 먼지와 빛이 많아 망치 면이 묻힌다 | 고정된 면의 망치, 두 장의 흰빛, 크기가 다른 빛날 아홉, 말리는 먼지 | F15 충격, 무거운 낙하 |

**기준작이 없는 부분**　신성 계열, 운석의 돌, 보라색 틈에는 A 기준작이 아직 없습니다. 다섯 원칙과 불·연기 기준에서 옮긴 해석입니다. 화풍이 맞는지는 이 부분에서 가장 먼저 판단해야 합니다.

얼음 창의 바닥 얼음은 발 뒤와 옆에 두었습니다. 표적의 밑동을 덮지 않아 밝은 배경에서도 발이 먼저 보입니다.

### 잰 차이

시드 1·7에서 네 장마다 잰 평균입니다. 합격선이 아니라 바뀐 방향을 보는 값입니다. 「잔 점」은 6칸 이하로 떨어진 조각, 「흰 칸」은 세 색이 모두 232 이상인 칸입니다.

| 효과 | 색 칸 | 빛이 닿는 칸 | 떨어진 조각 | 잔 점 | 흰 칸 |
| --- | --- | --- | --- | --- | --- |
| 운석 소환 | 20132 → 10605 | 39833 → 8663 | 66 → 21 | 40 → 11 | 605 → 30 |
| 파이어볼 던지기 | 4555 → 3563 | 14116 → 3563 | 20 → 10 | 7 → 3 | 43 → 73 |
| 얼음 창 던지기 | 6395 → 4464 | 19290 → 5872 | 43 → 25 | 22 → 10 | 1140 → 51 |
| 번개 소환 | 6126 → 5222 | 39944 → 13588 | 44 → 12 | 22 → 2 | 407 → 451 |
| 신성 강타 | 5192 → 4639 | 20034 → 8766 | 55 → 18 | 29 → 6 | 121 → 112 |

운석의 색 칸에는 왼쪽 연출이 빠진 몫도 들어 있습니다. 파이어볼과 번개의 흰 칸은 조금 늘었습니다.

## 파일

| 파일 | SHA-256 앞 16자리 |
| --- | --- |
| `style-a.js` | `153a2cd898512e33` |
| `meteor-call-cleared.js` | `f63c09d5479e6c39` |
| `meteor-call-a.js` | `983fc6c4ef311177` |
| `fireball-throw-a.js` | `77cc932644a98f52` |
| `ice-lance-throw-a.js` | `1f7bcc31c10ea74b` |
| `lightning-call-a.js` | `bf223d9667b848d2` |
| `holy-smite-a.js` | `4e44a720df19eaec` |

`catalog.js`, `index.html`, `compare.js`, `renderer.js`는 비교 화면입니다.

## 확인한 것

- 다섯 그림 모두 기존 확정판과 그림판 크기, 길이, 충격 프레임이 같습니다. 마지막 장은 비어 있고, 뒤 장면 위에 앞 장면을 얹으면 전체 그림과 같습니다.
- Chrome에서 처음부터 끝까지 1배속으로 재생했습니다. 193·205·131·90·84장이 빠짐없이 나왔고 시간도 맞았습니다. 처음 한 번은 프레임을 준비하느라 1~10초 기다립니다. 운석 소환의 세 판 비교가 가장 깁니다.
- 밝은 배경, 빛 끔, 인물 켬·끔, 겹쳐 보기, 시드와 프레임 링크, 전체·앞·뒤 투명 PNG, 비교 PNG, 폭 390px 화면을 확인했습니다.

```text
node --test tests/style-a-drafts.test.mjs
```

## 한계

- 이 문서의 표와 점검은 제작 과정의 자체 점검입니다.
- 투명 PNG의 빛은 밝은 배경에서 화면과 다르게 보일 수 있습니다. 밝기는 비교 PNG로 보세요.
- 카메라 흔들림과 타격 정지는 비교 화면에 넣지 않았습니다. 확정판과 같은 조건입니다.
- 확정한 세 장은 편집기의 저장·복원과 내보내기에서도 확인했습니다. [등록 기록](../remaining-review/README.md)에 있습니다. A 첫판 세 장은 등록하지 않아 시험하지 않았습니다.
