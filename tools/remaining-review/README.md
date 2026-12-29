# 남은 36종의 등록과 보완

2026-12-27 기준. 원본 244종에 확정판 313건이 있고, 확정판이 없는 원본은 없습니다. 313건은 버전 수입니다. 같은 원본에 버전이 여럿이면 각각 셉니다. 상태는 `catalog.js`가 실제 등록 목록(`src/effects/material-parts/approved-series.js`)에서 읽습니다.

## 먼저 등록한 33종

검토한 그림 파일을 고치지 않고 연결했습니다. 새로 추가할 때는 [기본판](../../docs/DEFAULT-VERSIONS.md)으로 시작하고, 완성 효과의 「그림 버전」에서 다른 확정판을 고릅니다.

| 묶음 | 효과 (`원본` → 버전) |
| --- | --- |
| SF 3 | `scifi/scanner` → scanning-relief · `scifi/glitch` → torn-signal · `scifi/warp-out` → unspooling-body |
| 타격·마법·환경 10 | `impacts/hit-flash` → spreading-shock · `explosions/cartoon-pow` → rubber-burst · `projectiles/muzzle-smg` → shoved-smoke · `projectiles/energy-disc` → hooked-saw · `arcane/arcane-beam` → twisted-beam · `arcane/arcane-missiles` → homing-darts · `shadow/life-steal` → returning-blood · `spawn/poof` → bitten-puff · `water/ripples` → second-ripple · `ui/confetti` → tumbling-paper |
| 화면 전환 9 | `transitions/burn-away` → running-embers · `iris` → leaved-iris · `star-iris` → whirling-star · `diamond-wipe` → locking-gems · `blinds` → swinging-slats · `glitch-wipe` → stalled-bands · `slash-wipe` → severed-dark · `shatter-wipe` → cracking-pane · `pixel-dissolve` → locking-pixels |
| 전투 동작 11 | `moves/dash-strike` → floor-line-dash · `sword-combo` → three-weights · `ground-pound` → lifted-floor · `arrow-shot` → trembling-arrow · `pistol-shots` → pierced-smoke · `rocket-launcher` → sagging-rocket · `earth-stomp` → rising-seam · `fireball-throw` → splashing-fire · `lightning-call` → answering-bolt · `holy-smite` → falling-weight · `meteor-call` → opened-rift |

원본 25종은 선택판에 없어서 기존 묶음 방식으로 함께 연결했습니다. 원본도 기본값과 모든 옵션에서 원래 엔진과 같은 그림을 냅니다.

## 보완해서 등록한 3종

보완판을 검증된 그림 그대로 등록했습니다. [세 판 비교](../remake-63/index.html)에서 원본과 첫판, 확정판을 같은 시드와 프레임으로 봅니다. 첫판 파일은 그대로 있고 선택판에는 넣지 않았습니다.

| 효과 → 버전 | 그대로 둔 것 | 첫판에서 고친 것 |
| --- | --- | --- |
| [타격 강조](../remake-63/index.html?effect=impact-frame&pair=12&frame=6) → parting-strokes | F0~3의 그림, 9장, F8 투명, 흑백 | F4부터 가는 획이 먼저, 굵은 획이 나중에 빠집니다. 시드 19의 F6에 화면의 20%, F7에 7%가 남습니다. 첫판은 3%와 0%였습니다. |
| [브라운관 전환](../remake-63/index.html?effect=crt-off&pair=12&frame=40) → springing-tube | F0~34의 그림, 다시 켜질 때의 반동, F11~34 완전 가림, F59 투명 | 화면 전체에 뿌리던 잡음을 가는 띠 두세 줄로 모았습니다. F40에 다음 장면을 덮는 칸이 첫판의 약 5분의 1입니다. |
| [얼음 창 던지기](../remake-63/index.html?effect=ice-lance-throw&pair=12&frame=65) → rooting-lance | 인물과 표적 위치, 충격 F35, 해제 F83, 131장, 창과 결정의 모양 | 색이 있는 그림의 아래 여백이 1px에서 6px로 늘었습니다. 빛까지 세면 2~5px입니다. 한 줄로 이어지던 바닥을 앞뒤 두 줄과 성긴 서리로 나눴습니다. |

브라운관 전환과 얼음 창 던지기의 원본은 선택판에 없어서 함께 연결했습니다. 모두 27종을 새로 연결한 셈입니다. 타격 강조의 원본은 전부터 있었습니다.

## 나중에 더한 버전 13종

이미 확정판이 있는 열두 효과에 버전을 더했습니다. 운석 소환은 둘입니다. 검토한 그림 파일 그대로이며, 먼저 확정한 버전도 목록에 남아 있습니다. 편집기의 「그림 버전」에는 원본 다음에 확정한 순서대로 나옵니다.

| 효과 → 새 버전 | 함께 있는 버전 | 그림 |
| --- | --- | --- |
| [운석 소환](../remake-64/index.html?effect=meteor-call&pair=12&actor=1&seed=1&frame=63) → 운석만 떨어지는 틈 (`lone-meteor`) | `opened-rift` | 왼쪽 마법진과 빛기둥만 뺐습니다. |
| [얼음 창 던지기](../remake-64/index.html?effect=ice-lance-throw&pair=13&actor=1&seed=1&frame=35) → 면이 선 얼음 창 (`faceted-lance`) | `rooting-lance` | A 화풍 |
| [번개 소환](../remake-64/index.html?effect=lightning-call&pair=13&actor=1&seed=1&frame=23) → 같은 길로 다시 치는 번개 (`relit-path`) | `answering-bolt` | A 화풍 |
| [운석 소환](../remake-64/index.html?effect=meteor-call&pair=24&actor=1&seed=1&frame=63) → 바닥에 박히는 운석 (`driven-boulder`) | `opened-rift`, `lone-meteor` | A 화풍. 왼쪽 마법진과 빛기둥이 없습니다. |
| [신성 강타](../remake-64/index.html?effect=holy-smite&pair=14&actor=1&seed=1&frame=16) → 각진 빛의 망치 (`bevelled-hammer`) | `falling-weight` | A 화풍 |
| [파이어볼 던지기](../remake-64/index.html?effect=fireball-throw&pair=15&actor=1&seed=1&frame=44) → 식으며 퍼지는 불덩이 (`tempered-fire`) | `splashing-fire` | 움직임은 그대로 두고 색과 명암만 A 화풍 |
| [돌진 타격](../remake-67/index.html?effect=dash-strike&pair=13&actor=1&seed=1&frame=8) → 먼지가 뒤따르는 돌진 (`lagging-dust`) | `floor-line-dash` | A 화풍 |
| [화살 발사](../remake-67/index.html?effect=arrow-shot&pair=14&actor=1&seed=1&frame=25) → 휘었다 튕기는 화살 (`bowed-arrow`) | `trembling-arrow` | A 화풍 |
| [연속 발사](../remake-67/index.html?effect=pistol-shots&pair=14&actor=1&seed=1&frame=25) → 마지막이 무거운 세 발 (`heavier-third`) | `pierced-smoke` | A 화풍 |
| [연속 베기](../remake-67/index.html?effect=sword-combo&pair=14&actor=1&seed=1&frame=44) → 불기둥으로 맺는 연속 베기 (`blazing-finish`) | `three-weights` | A 화풍 |
| [지면 내리찍기](../remake-67/index.html?effect=ground-pound&pair=14&actor=1&seed=1&frame=26) → 눌렸다 들리는 지면 (`pressed-floor`) | `lifted-floor` | A 화풍. 연기는 기존 확정판의 방식입니다. |
| [연속 마법탄](../remake-69/index.html?effect=arcane-missiles&pair=14&actor=1&seed=3&frame=36) → 온 길로 찢겨 튀는 다섯 발 (`splintering-darts`) | `homing-darts` | A 화풍 |
| [발사와 폭발](../remake-69/index.html?effect=rocket-launcher&pair=14&actor=1&seed=1&frame=37) → 표적을 뚫고 식는 폭발 (`piercing-blast`) | `sagging-rocket` | A 화풍 |

버전 목록(`editions.js`)은 효과마다 재제작 버전을 여럿 담습니다. 원본 244종과 원본 묶음은 바뀌지 않았습니다. 그림의 기록은 [A 첫 묶음](../remake-64/README.md), [A 보완판](../remake-65/README.md), [파이어볼 색 확정판](../remake-66/README.md), [전투 동작 5종](../remake-67/README.md), [고친 전투 동작 4종](../remake-68/README.md), [힘이 닿는 순간 5종](../remake-69/README.md)에 있습니다. 파이어볼 던지기의 A 첫판과 A 보완판은 미등록 시안입니다. 대지 강타, 마력 광선, 생명 흡수는 [A 시안](../remake-69/README.md)이 있고 아직 등록하지 않았습니다.

## 새 시연 인물

비교 화면의 「새 인물」을 고르면 회색 인물 대신 모험가가 섭니다. 기본은 기존 인물이며 링크에 `look=new`를 붙이면 새 인물로 열립니다. 그림과 PNG, 저장본은 바뀌지 않습니다. `figure.js`가 겉모습을, `stance.js`가 대기와 복귀 자세, 서 있을 때의 호흡을 맡습니다. 피격 점멸은 그림에 회색 인물의 윤곽이 있어 바꿀 수 없습니다. 근거와 범위는 [시연 인물 기록](../remake-67/README.md#새-시연-인물)에 있습니다.

## 알고 쓸 한계

- **인물** 화면 오류의 그림에는 인물이 들어 있으니 따로 겹치지 마세요. 전송 퇴장은 F12까지만 인물을 보이고 F13부터 숨기세요. 피격 점멸은 기본 자세에 맞췄습니다.
- **화면 전환** 그림판은 320×180이고 기준점은 원본처럼 왼쪽 위입니다. 가운데를 기준으로 놓으려면 중심점을 160, 90으로 바꾸세요. 크기는 1.6배까지입니다. 타격 강조는 2배까지 키울 수 있지만 1.6배를 넘으면 원본처럼 양옆이 잘립니다. 2배에서는 가운데 512px만 보입니다. 조리개와 별 전환의 초점은 읽기 전용입니다.
- **전투 동작** 원본에 색 옵션이 없습니다. 크기 상한은 그림 폭에 따라 1.05~2배(얼음 창은 1.55배)이고, 넓은 동작을 돌리면 512px 그림판에서 끝이 잘릴 수 있습니다.
- **내보내기** 발사와 폭발(Rocket launcher), 파이어볼 던지기(Fireball throw), 운석 소환(Meteor call)은 기본 크기에서 시트 한 변이 4096px를 넘을 수 있습니다. 「4096px 안에 맞추기」는 모든 장이 들어갈 때만 열 수를 바꾸므로 이 셋에는 듣지 않을 수 있습니다. 얼음 창 던지기는 기본 크기에서 들어가고, 1.5배에서는 넘을 수 있습니다. 이때는 시트를 만들기 전에 예상 크기와 방법을 알리고 저장할지 묻습니다. 장수는 기본 크기의 시험 장면에서만 모두 유지되는 것을 확인했습니다. 크기를 키우거나 여러 효과를 함께 쓰면 전부터 있던 한도 때문에 중간 장이 빠질 수 있고, 그 장수도 미리 알립니다. 번개 소환의 원본은 한 장(F24)이 위쪽 가장자리에 닿지만 잘려 나간 그림은 확인되지 않았습니다. 자세한 수치는 [분류와 큰 시트 안내](SHEETS-AND-KINDS.md)에 있습니다.
- **옵션** 만화 타격의 문구와 생명 흡수의 어두운 색은 바꿀 수 없습니다. 에너지 원반의 회전은 속도를 바꾸면 단계로 달라집니다.
- **투명 PNG** 빛은 밝은 배경에서 화면과 다르게 보일 수 있습니다. 화면 밝기를 비교할 때는 비교 PNG를 쓰세요.
- **분류** 새로 연결한 원본 27종은 주요 종류, 포함 요소와 구간 추천에서 찾을 수 있습니다. 화면 전환 10종은 「UI 연출」에 있고 구간 추천에는 나오지 않습니다. 그보다 먼저 연결된 36종도 분류해 「미분류」는 없습니다. [36종의 종류와 근거](SHEETS-AND-KINDS.md#먼저-연결된-36종)
- **빠른 밝기 변화** 타격 강조와 화면 오류에 있습니다. 비교 화면은 정지 상태로 열립니다.

## 확인

```text
node --test tests/remakes-51-62.test.mjs tests/remaining-review.test.mjs
node --test tests/sheet-size.test.mjs tests/component-taxonomy.test.mjs
node --test tests/style-a-drafts.test.mjs tests/preview-figure.test.mjs
node tools/remake-2/pack.mjs --check
```

`component-taxonomy`의 「explicit classification covers every connected effect」는 연결한 원본 238종이 한 번씩 분류되어 있는지 봅니다. 분류하지 않고 새 원본을 연결하면 실패하고 그 ID를 알려 줍니다.
