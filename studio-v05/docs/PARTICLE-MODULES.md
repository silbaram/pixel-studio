# 재사용 가능한 파티클 소스

`src/effects/particle-modules.js`는 **소스 생성용** `emberBurst`, `smokePuff`, `flash`를 제공합니다. 생성된 Effect Project는 일반 프로젝트와 같은 실행 가능한 JavaScript `source`를 보존합니다. 저장한 JSON을 다시 열 때 별도 모듈 설치나 런타임 수정이 필요하지 않습니다. 사용자 소스와 동일한 검토·신뢰·Worker 경계를 적용하세요.

```js
import {
  emberBurst, smokePuff, flash, createParticleProject,
} from './src/effects/particle-modules.js';

const impact = createParticleProject([
  smokePuff({id:'smoke', count:10, life:[1.05, 1.25], opacity:.55}),
  flash({id:'flash', life:.28, size:10}),
  emberBurst({id:'embers', count:38, speed:[22, 71], gravity:48}),
], {id:'cinder-impact', name:'Cinder impact', width:160, height:160, seed:42});
```

모듈 배열 순서가 레이어 순서입니다. 연기는 뒤, 짧은 섬광은 가운데, 불티는 앞에 놓는 기본 예시입니다. 레이어마다 기존 enabled/opacity/transform/clock/keyframe 편집이 그대로 적용됩니다. `createParticleSource(modules)`는 프로젝트 대신 소스 문자열만 반환합니다.

## 수정 가능한 값

공통 `id`와 `name`은 레이어 식별자와 표시 이름입니다. 시간은 초, 길이는 픽셀, speed/lift는 픽셀/초, gravity는 픽셀/초²입니다. 양의 y/gravity는 아래쪽이고 smoke speed는 위쪽 이동입니다. 프로젝트 회전은 도 단위지만 ember `angle`은 라디안입니다.

- **emberBurst**: `count` 기본38, 최대128. `life` [.45,1.2], `delay` 0, `speed` [22,71], `angle` [0,2π], `lift` 12, `gravity` 48. `size` 1, `streak` .025, `opacity` 1, `colors` 최대8개, `glowColor`, `glowSize`, `glowOpacity`, `seedOffset`. size는 불티 지름이고 작은 불티는 단일 픽셀입니다. colors는 수명에 따라 균등 구간으로 바뀝니다.
- **smokePuff**: `count` 기본10, 최대64. `life` [1.05,1.25], `delay` [.06,.24], `speed` [22,27], `radius` [7,21], `drift` 9, `size` [4,9], `growth` .9, `fadeIn` .14, `opacity` .55. `colors`, `highlightColor`, `highlightOpacity`, `seedOffset`. size는 퍼프 반경, growth는 수명 끝의 추가 반경 비율, drift는 수명 전체의 수평 이동량입니다. fadeIn 0도 지원합니다.
- **flash**: `life` .28, `delay` 0, `size` 10, `opacity` 1, `color`, `ringColor`, `glowColor`, `glowOpacity`. size는 중심 반경이며 고리와 빛도 비례해서 변합니다.

ember/smoke의 `life`, `delay`, `speed`, `size`, ember `angle`, smoke `radius`는 숫자 하나 또는 `[최솟값, 최댓값]`으로 설정합니다. flash life/delay는 숫자 하나입니다. 색은 `#RRGGBB` 문자열만 지원합니다. 알려지지 않은 옵션, NaN/Infinity, 역전 범위, 잘못된 색·중복 ID, 예산 초과는 소스 실행 전에 오류가 됩니다.

최대24모듈, 합계512입자입니다. life는 1/120–4초, delay는 0–2초, speed는 0–256px/s로 제한합니다. 기존512px 캔버스·256프레임·atlas 메모리 제한도 유지됩니다. 큰 속도·크기·scale은 유효한 값이라도 화면 밖으로 나갈 수 있으므로 렌더 검수가 필요합니다.

## 결정성·저장·수명

각 입자는 `fx.rand(seed + seedOffset, index, channel)`와 요청 시각에서 직접 계산합니다. 누적 상태, 프레임 delta, 이전 샘플, Math.random, 현재 시각을 사용하지 않습니다. 새 컴파일·역방향 탐색·프레임 건너뛰기·반복 샘플이 같은 픽셀을 만듭니다. count를 바꿔도 기존 인덱스 입자의 궤적은 유지됩니다.

생성기 기본 duration은 가장 늦은 `delay + life`를 fps 격자에 올림한 값입니다. 기본 smoke+flash+embers는1.5초입니다. 명시적인 duration이 입자 수명을 자르면 거부합니다. `createParticleProject([flash()], {duration:.28})`처럼 정확한 길이를 지정할 수 있습니다. 각 레이어의 sourceDuration이 자기 수명을 보존하며, 프로젝트는 one-shot입니다.

`particleModules` 메타데이터에는 정규화한 매개변수를 남깁니다. **렌더링은 source가 기준**이며, 메타데이터만 바꾸면 그림은 바뀌지 않습니다. 매개변수로 재생성하려면 해당 kind의 factory에 options를 다시 전달하고 source/project를 교체하세요. 소스 직접 편집과 생성기 재실행을 자동 병합하지 않습니다. JSON/recipe 저장·복원은 source와 메타데이터를 그대로 보존합니다.

이 버전은 유한한 burst/puff입니다. 지속 방출률, 부모 이동을 따라 새 입자 생성, collision/force field, 방출 중단 후 emitter drain은 구현하지 않았습니다. contact owner가 끝난 뒤 시각 효과가 남는 것은 기존 snapshot/detached 수명 계약이며 emitter 시뮬레이션이 아닙니다.

## 강화 Fireball과 단계 조합

```js
import {createEnhancedFireballRecipe} from './src/effects/enhanced-fireball.js';
const recipe = createEnhancedFireballRecipe({
  embers:{count:48, gravity:60}, smoke:{opacity:.4}, flash:{size:12},
  contact:{width:192, height:192},
});
```

`createSkillRecipe('fireball')`를 복제하고 contact 원본만 세 레이어로 교체합니다. body/trail 소스와 binding, contact/end 이벤트 순서는 보존합니다. contact binding 길이는 새 프로젝트 길이에 맞추고, scenario 끝도 마지막 contact와 잔여 수명이 모두 보이도록 늘립니다. 원본 fireball 생성기는 바꾸지 않습니다.

단계별 큐에 사용할 때는 각각 별도 프로젝트로 생성할 수 있습니다.

```js
const flashProject = createParticleProject([flash()], {id:'contact-flash', duration:.28});
const emberProject = createParticleProject([emberBurst()], {id:'contact-embers'});
const smokeProject = createParticleProject([smokePuff({delay:0})], {id:'contact-smoke'});
// 큐가 smoke를 .08초 지연한다면 내부 delay:0을 명시해 중복 지연을 피합니다.
```

## 검사

`node --test tests/particle-modules.test.mjs`는 직접/재사용/역 seek 결정성, seed 변화, 실제 parameter 렌더 변화, 닫힌 식의 중력 궤적, 지연/종료/0입자, 저장 왕복, 원본 body/trail 보존, 기본 atlas/직접 렌더 일치와 경계 픽셀, 잘못된 입력을 검사합니다. 수치 검사는 실제 브라우저 재생이나 미술적 승인, 게임 엔진 연결을 대신하지 않습니다.
