# 직접 검토한 개선 후보

[진단 요약과 우선순위](README.md) · [방법](METHOD.md) · [확대 도판](detail.md)

행 링크에서 시드와 프레임과 다섯 원칙을 함께 볼 수 있다. 분리와 합성에서 같은 문제를 본 경우가 있으므로 아래 행 수를 개선 과제 수로 합산하지 않는다.

| 행 | 대상 | 먼저 볼 원칙 | 관찰 근거 | 비교 기준 |
|---|---|---|---|---|
| [L26](layers.md#l03) | `explosions/smoke-bomb#sim-vapour` 수증기 입자 | 형태와 세부 | 비슷한 둥근 덩어리 | [지면 연막](../../design-system/catalog.html?id=smoke.ground) |
| [L32](layers.md#l04) | `ice/frost-breath#pixels` 픽셀 무늬 | 색과 빛 | 밝은 배경에서 바깥 갈래가 배경에 묻힘 | [얼음 잔상](../../design-system/catalog.html?id=ice.trail) |
| [L75](layers.md#l09) | `lightning/ball-lightning#stroke` 선 자국 | 강약과 변화 | F62~65 매 장 굽이와 갈림점이 바뀜 | [번개 구체](../../design-system/catalog.html?id=lightning.orb) |
| [L87](layers.md#l10) | `ice/frost-nova#snowflake` 눈 결정 | 색과 빛 | 밝은 바탕에서 발광이 가지를 덮음 | [얼음 지면 폭발](../../design-system/catalog.html?id=ice.burst) |
| [L94](layers.md#l11) | `fire/flame-pillar#column` 기둥 | 색과 빛 | 빛을 꺼도 긴 흰 면이 내부를 가림 | [불 장벽](../../design-system/catalog.html?id=fire.wall) |
| [L95](layers.md#l11) | `fire/flamethrower#flame-tongue` 화염 갈래 | 형태와 세부 | 거의 같은 간격의 짧은 불끝 반복 | [화염방사기](../../design-system/catalog.html?id=fire.jet) |
| [L101](layers.md#l12) | `explosions/small-explosion#sim-smoke` 연기 입자 | 형태와 세부 | 거의 대칭인 두 줄과 중앙 원기둥 | [폭발 후 연기](../../design-system/catalog.html?id=smoke.burst) |
| [S13](composites.md#s02) | `explosions/small-explosion` 지면 폭발 | 형태와 세부 | 둥근 기둥과 양옆 같은 크기 점군 | [폭발 후 연기](../../design-system/catalog.html?id=smoke.burst) |
| [S14](composites.md#s02) | `explosions/smoke-bomb` 연막 | 형태와 세부 | 비슷한 타원 말림 연속 | [지면 연막](../../design-system/catalog.html?id=smoke.ground) |
| [S22](composites.md#s03) | `fire/flame-pillar` 화염 기둥 | 색과 빛 | 거의 전 높이를 흰 심이 차지 | [불 장벽](../../design-system/catalog.html?id=fire.wall) |
| [S23](composites.md#s03) | `fire/flamethrower` 화염 분사 | 색과 빛 | 밝은 배경에서 흰 줄과 불끝이 합쳐짐 | [화염방사기](../../design-system/catalog.html?id=fire.jet) |
| [S31](composites.md#s04) | `ice/frost-breath` 냉기 숨결 | 색과 빛 | 밝은 바탕에서 분사 심과 갈래 구분이 약함 | [얼음 잔상](../../design-system/catalog.html?id=ice.trail) |
| [S32](composites.md#s04) | `ice/frost-nova` 서리 파동 | 색과 빛 | 밝은 배경에 9~12의 눈꽃이 흰 점으로 합쳐짐 | [얼음 지면 폭발](../../design-system/catalog.html?id=ice.burst) |
| [S41](composites.md#s05) | `lightning/ball-lightning` 구형 번개 | 강약과 변화 | 62~65의 낙점은 비슷하나 경로 급변 | [번개 구체](../../design-system/catalog.html?id=lightning.orb) |
| [B3](basic.md#b01) | `part-body/얼음 결정` | 색과 빛 | 주황과 크림색이라 얼음 단서 약함 | [얼음 구체](../../design-system/catalog.html?id=ice.orb) |
| [B24](basic.md#b03) | `part-shards/얼음 파편` | 색과 빛 | 따뜻한 색이 불꽃 줄기와 겹침 | [얼음 지면 폭발](../../design-system/catalog.html?id=ice.burst) |
| [B28](basic.md#b04) | `part-smoke/뭉게연기` | 형태와 세부 | 비슷한 둥근 말림 반복 | [공중 연기](../../design-system/catalog.html?id=smoke.air) |
| [B29](basic.md#b04) | `part-smoke/뭉게연기/잿빛 기둥` | 색과 빛 | 넓은 황색 면이 불씨처럼 읽힘 | [공중 연기](../../design-system/catalog.html?id=smoke.air) |
