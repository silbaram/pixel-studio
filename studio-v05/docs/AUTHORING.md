# 코드 작성 계약

프로젝트 schema: `vfx-studio/project@1`. `source`는 `fx`를 인자로 받는 함수 본문입니다. 반환값은 `{layers:[...]}`이고 각 레이어에는 고유 id와 `draw(p,t,ctx)`가 필요합니다. 레이어 배열의 순서가 색 도형의 순서입니다. 빛은 별도 버퍼에 누적한 뒤 마지막에 합성됩니다.

```js
const { hex, rand, TAU } = fx;
return { layers: [
  { id: 'sparks', name: '01 · Sparks', draw(p, t, ctx) {
    const u = t / ctx.duration;
    for (let i = 0; i < 24; i++) {
      const angle = rand(ctx.seed, i, 0) * TAU;
      const radius = (10 + rand(ctx.seed, i, 1) * 35) * u;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      p.dot(x, y, hex('#b6f4ff'), 1 - u);
      p.glow(x, y, 5, hex('#319cff'), (1 - u) * .3);
    }
  }}
]};
```

`p`는 중심 pivot 기준 픽셀 좌표의 Painter입니다. `p.px`, `dot`, `line`, `polyline`, `beam`, `circle`, `disc`, `ellipse`, `ring`, `arc`, `poly`, `tri`, `glow`, `glowLine`, `glowRing`, `shade`를 지원합니다. 완전한 API는 `vendor/pixelfx/painter.js`의 JSDoc을 읽으세요. `fx.bezier(a,b,c,d,u)`는 cubic Bézier 좌표를 반환하므로 여러 점으로 샘플링해 polyline을 구성할 수 있습니다. `fx.hex`, `mix`, `lerp`, `clamp`, `ease`, `rand`, `noise` 등 원본 수학/색 API도 사용 가능합니다.

- `t`: 효과 전체의 절대시간(초). `ctx.localTime`: 현재 레이어 start 이후 시간.
- `ctx.duration`, `ctx.progress`, `ctx.seed`, `ctx.params`, `ctx.width`, `ctx.height`, `ctx.fx`.
- params.scale은 로컬 좌표/도형/빛의 크기를 함께 바꿉니다. params.intensity는 가산광 강도입니다. params.angle은 도 단위입니다.
- 레이어 source의 start/end, 프로젝트 layers[id].start/end로 시간 창을 정합니다. start 포함/end 제외입니다. 프로젝트 값이 우선합니다.
- layers[id].opacity는 색의 ordered-dither/반투명도와 빛 강도에 적용됩니다. enabled=false이면 건너뜁니다.
- draw는 픽셀 작성 외에 상태를 바꾸면 안 됩니다. 랜덤 상태를 누적하지 말고 particle id와 seed로 계산하세요.
- Math.random, Date, performance, 네트워크, 파일 시스템, 무한 반복, 전역/closure 변이는 금지합니다. 이 규약은 자동 보안 검증이 아닙니다.

## 색과 빛

`color`는 straight-alpha 색 버퍼입니다. `dot`/`circle` 등의 부분 opacity는 픽셀 미학을 위한 ordered dither, `blend`/`disc`는 실제 반투명도를 씁니다. `light`는 RGB 가산량입니다.

`composite` PNG는 투명 배경으로 평탄화한 호환용 이미지입니다. 흰 배경에 가져오면 실제 가산광보다 더 색이 남거나 어두워 보일 수 있습니다. 정확한 합성은 color PNG를 SRC_ALPHA/ONE_MINUS_SRC_ALPHA, light PNG를 SRC_ALPHA/ONE으로 같은 좌표에 순서대로 그리는 것입니다. light PNG의 RGB는 최대 채널로 정규화하고 alpha가 그 최대 강도를 저장합니다. 일반 alpha PNG 하나로 모든 배경에서 정확한 additive를 보존할 수 없습니다.

## 품질 확인

원본 크기와 확대에서 읽히는 실루엣, anticipation→peak→decay, 핵심/잔광 대비, 인접 프레임 이동량, 처음/끝의 불연속, 배경 대비를 봅니다. 눈에 거슬리는 세밀한 noise는 seed를 늘리기보다 구조를 줄여 해결합니다. code edit마다 check와 contact sheet를 다시 생성합니다.

## v0.2 시각 레이어 편집과 시간

`project.layerOrder`는 id 배열입니다. 명시한 레이어부터 그린 뒤 나머지는 소스 순서를 유지합니다. 삭제된 소스 id는 무시하며 중복 id는 거부합니다. 소스 자체를 정규식으로 재작성하지 않습니다.

`layers[id].x/y`는 캔버스 중심에서의 픽셀 이동량이며 글로벌 회전/scale에 의해 다시 회전하지 않습니다. `angle`은 글로벌 angle에 더하고, `scale`은 글로벌 scale과 곱합니다. 이 값들은 레이어 코드와 별도로 저장됩니다.

start/end는 전역 타임라인의 표시 구간입니다. 애니메이션 자체의 시간은 `timeOffset`/`timeScale`로 별도로 바꿉니다.

- draw(p,t,ctx)의 t와 ctx.sourceTime = (timelineTime - timeOffset) × timeScale.
- ctx.timelineTime = 원래 전역 시간.
- ctx.localTime = (timelineTime - 표시 구간 start) × timeScale. 즉 표시 구간에서 흐른 시간입니다.
- ctx.progress = sourceTime / project.duration.
- sourceTime이 0보다 작거나 원본 duration 이상이면 해당 레이어는 그리지 않습니다.

따라서 구간을 이동하는 것과 source clock을 이동하는 것은 다릅니다. UI의 clock 연결 옵션을 사용할 때만 두 값이 함께 이동합니다. 직접 만든 효과가 localTime을 사용하는지 global/source t를 사용하는지 확인하세요.

## v0.3 키프레임과 보간 곡선

`layers[id].tracks`에 x/y/angle/scale/opacity/timeOffset/timeScale 속성별 키 배열을 저장합니다. 키는 `{time, value, easing?}`입니다. time은 효과 전체 타임라인의 초 단위이며 엄격히 증가해야 합니다. 값 범위는 같은 이름의 정적 속성과 같습니다. 트랙이 있으면 정적 값 대신 샘플한 값을 사용합니다. 첫 키 이전과 마지막 키 이후에는 끝 값을 유지합니다.

```js
layers: { sparks: { tracks: {
  x: [{time:0, value:-24, easing:[.25,.1,.25,1]}, {time:1, value:24}],
  opacity: [{time:0, value:0}, {time:.2, value:1}, {time:1, value:0}]
} } }
```

보간은 **출발 키**의 easing을 사용합니다. 지원 값은 `linear`, `hold`, `ease-in`, `ease-out`, `ease-in-out` 또는 cubic-bezier 제어점 배열 `[x1,y1,x2,y2]`입니다. 네 제어값 모두0..1로 제한해 속성 경계를 넘는 overshoot를 방지합니다. ease-in/out은 2차, ease-in-out은 smoothstep입니다. CSS의 같은 이름과 수학적으로 동일하다고 가정하지 마세요.

키는 트랙당64개, 프로젝트 전체1024개까지입니다. 조합은 child 원본과 group의 키를 모두 합산합니다. 키의 시간·값·곡선·예산은 사용자 source 실행 전에 검증합니다. 키프레임은 global 표시 시간에서 샘플한 뒤 source clock 변환을 적용합니다. timeOffset/timeScale 트랙은 의도적인 시간 불연속을 만들 수 있으며, 상태 누적형 시뮬레이션에 사용하지 않습니다.

## 여러 효과를 그룹으로 조합

`composeProjects(inputs, options)`는 원본 프로젝트를 별도 그룹 레이어로 결합합니다. 이 함수는 원본 source를 실행하지 않습니다. 실제 컴파일과 렌더는 기존의 신뢰 확인/Worker 경계에서 수행합니다.

```js
const combined = composeProjects([
  {id:'flight', project:body, start:0, end:1, x:-30},
  {id:'burst', project:impact, start:1, x:40}
], {id:'shot-and-burst', name:'Shot and burst', width:256, height:192});
```

각 그룹은 child의 원본 캔버스·seed·params·레이어·키프레임·순서·loop를 보존합니다. 그룹 layer의 start/end는 전체 표시 시간, timeOffset/timeScale은 child source clock을 정합니다. 기본 timeOffset은 start입니다. 그룹 위치/회전/scale/opacity/키프레임을 편집할 수 있습니다. 색과 빛은 따로 nearest sampling으로 합성합니다. 캔버스 밖으로 나간 것은 crop되므로 검수하세요.

그룹8개, 원본 draw 레이어 합24개, child source 합90000자로 제한합니다. 중첩 composition은 지원하지 않습니다. `getCompositionInputs(project)`는 현재 그룹의 순서·시간·변환·tracks를 보존한 원본 목록을 반환하므로 여기에 새 입력을 추가하고 rebuild하세요.

조합 source는 `return fx.compose(...)`로 생성되며 `composition.inputs`에 원본을 보존합니다. 둘의 불일치는 거부합니다. 그룹 내부 원본은 별도 프로젝트에서 편집해 다시 조합하세요. 전체 생성 source를 수동 편집하려면 먼저 composition metadata를 제거해야 하며, 그 뒤에는 원본 목록 기반 재편집을 보장하지 않습니다. 조합은 시각 시간 편집이며 충돌·피해 사건을 만들어 내지 않습니다.
