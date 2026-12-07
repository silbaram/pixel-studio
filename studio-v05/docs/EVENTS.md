# 이벤트 기반 VFX · v0.2

`src/core/event-runtime.js`는 외부에서 받은 이벤트를 시각 상태로 바꿉니다. 충돌·데미지·탄도 물리·자동 명중 판정을 하지 않습니다. 이벤트의 origin/confirmed는 호출자의 선언이며 인증 기능이 아닙니다.

## 계약

```js
const controller = createVfxEventRuntime({
  bodyLifetime: 4, trailLifetime: .35, impactLifetime: .8,
  maxBodies: 32, maxTrails: 128, maxImpacts: 32,
  allowedOrigins: ['gameplay']
});
controller.dispatch({
  schema: 'vfx-studio/event@1', eventId: 'shot-153',
  origin: 'gameplay', type: 'shot', entityId: 153,
  generation: 4, sequence: 0, x: 20, y: 40, seed: 17
});
controller.dispatch({
  eventId: 'move-153-1', origin: 'gameplay', type: 'move',
  entityId: 153, generation: 4, sequence: 1, x: 30, y: 40
});
// 실제 게임이 확인한 hit만 전달합니다. 테스트 입력은 origin:'preview'.
controller.dispatch({
  eventId: 'hit-153-2', origin: 'gameplay', type: 'hit',
  entityId: 153, generation: 4, sequence: 2, confirmed: true
});
controller.advance(.016);
```

- shot: 본체 생성. 선택적 `lifetime`은 시각 watchdog 수명이며 projectile의 게임 수명이 아닙니다.
- move: 게임이 준 위치로 본체를 옮기고 이전 위치부터 고정된 잔광 선분을 남깁니다. `teleport:true`는 연결 잔광을 만들지 않습니다. angle은 도 단위입니다.
- hit: 같은 entityId+generation의 본체만 종료하고 해당 위치에 impact를 만듭니다. `confirmed:true` 필수. 좌표를 생략하면 마지막 수신 위치를 사용합니다. `impactLifetime`으로 편집한 효과 길이를 전달할 수 있습니다.
- cancel/expire: 본체를 종료하며 impact를 만들지 않습니다.
- 본체 종료 이후에도 기존 trail/impact는 자기 수명으로 계속됩니다. advance()는 절대로 hit를 합성하지 않습니다.
- 시각 TTL/capacity로 본체가 사라져도 추적 중인 projectile은 종료되지 않습니다. 이후 move는 마지막 위치를 갱신하고, 실제 hit는 impact를 생성합니다. 본체를 자동 재생성하지 않습니다.

`eventId`는 origin별 중복 제거 키입니다. entityId+generation도 origin별로 분리되므로 preview가 gameplay 본체를 제거하지 않습니다. 각 identity의 sequence는 증가해야 합니다. 같은 generation의 terminal(hit/cancel/expire) 이후 사건, 구형 generation, 중복 사건은 이유와 함께 거부됩니다. 32비트 generation rollover를 지원합니다.

## 수명·메모리

snapshot()은 현재 visual bodies/trails/impacts, 논리적으로 추적 중인 projectiles, 진단 stats/events의 복사본을 반환합니다. projectiles는 게임 소유권을 대체하지 않고 마지막 수신 이벤트만 반영합니다.

시각 용량과 추적 기록 용량을 분리했습니다. 기록은 max(maxHistory,maxBodies)까지 유지하며, 초과 시 오래된 terminal 기록부터 제거하고 필요하면 가장 오래된 tracked identity를 제거합니다. 이벤트 중복 기록도 maxHistory로 제한됩니다. 그 범위를 벗어난 무제한 replay 방지를 보장하지 않습니다. 긴 세션에서는 게임 자체의 안정된 identity/sequence가 필요합니다.

clear()는 scene-reset에 해당하는 명시적인 새 epoch입니다. 모든 visual과 추적/dedup 기록을 비우므로 이전 eventId를 다시 받을 수 있습니다. 장면을 바꿀 때 caller가 이전 채널의 지연 이벤트도 차단해야 합니다. 시간은 단조 증가하며 reset 후에도 유지됩니다. 이벤트·시각 TTL은 초 단위이고 부동소수 오차를 위한 1ns 경계 여유를 둡니다.

## 콜백 브리지

`createGameplayVfxBridge({spawn,stop,update,...limits})`는 gameplay 입력만 받습니다. dispatch/emit, update(dt), snapshot, synchronize, completeVisual, clear, dispose를 제공합니다. update 콜백은 위치/각도가 바뀐 경우에만 호출합니다. 본체 stop을 먼저 처리한 다음 impact를 spawn합니다.

spawn은 성공 시 handle을 반환하고 실패한다면 외부 상태를 만들기 전에 throw해야 합니다. handle을 반환하지 않고 외부 entity를 만든 뒤 throw하면 브리지는 그 불확실한 외부 자원을 알 수 없습니다. stop 실패는 handle을 보존해 synchronize()에서 재시도할 수 있고, 다른 자원 cleanup도 계속 시도합니다. 콜백 중 dispatch/clear 등 재진입 변이는 차단합니다. dispose 중 cleanup 실패 시 오류를 처리한 뒤 재시도하세요.

## 실제 Ferrum API 어댑터

`createFerrumVfxEventAdapter`는 추상 계획이 아니라 실행 가능한 소비자 코드입니다. Ferrum 패키지를 도구에 설치하지 않고 `engine`과 `createDataSceneRuntimeTarget`을 호출자가 전달합니다.

1. 이미 data scene이 활성화되어 있어야 하며 `dataSceneActive:true`를 명시합니다. 어댑터는 씬을 전환하지 않습니다.
2. body/trail/impact 세 atlas bundle과 textureId resolver를 전달합니다. 텍스처 로딩은 소비자 게임이 담당합니다.
3. 공개 `target.spawnSceneInstance`로 생성합니다. 이동 본체만 kinematic body와 **enabled:false collider**를 사용합니다. 실제 게임 충돌에 참가하지 않습니다. 공개 authoring validator는 body+collider:none을 금지하므로 disabled collider가 필요합니다.
4. 위치 변경 시에만 공개 `setPhysicsBodyPosition`/`setPhysicsBodyRotation`을 호출합니다. body가 없는 정지 잔광/impact는 움직이지 않습니다.
5. 제거는 generation을 포함한 handle로 `despawnPhysicsEntity`를 호출합니다. 완료 이벤트는 actorId+actorGeneration+tokenId를 모두 비교합니다. overflow는 알리고 TTL cleanup을 유지합니다.
6. nonloop 역할 수명은 실제 asset frameDurationsMs 또는 fps에서 계산합니다. loop body는 기본 4초 시각 watchdog이며 options 또는 shot.lifetime으로 바꿀 수 있습니다. impact는 event kit에서 one-shot 복사본입니다. 원본 작업 프로젝트의 loop 설정은 바꾸지 않습니다.

`npm run render:event-kit` 또는 UI Event kit export는 반복형 푸른 본체, 분리 잔광, 선택한 impact를 실제 PNG/JSON 세 역할로 만들고 실행 가능한 runtime source tree와 helper를 함께 제공합니다. 단일 효과 export 하나만으로 세 역할 구성이 완성되지는 않습니다. trail의 nominalLength가 원본 atlas 여백을 보정합니다.

실제 Ferrum source의 public target·validator·event decoder를 사용하고 native 호출만 mock한 검사는 통과했습니다. 이는 실제 Wasm/GPU 게임에서 플레이한 증거가 아니며, 사용 중인 Ferrum 버전과 실제 texture/scene 상태에서 별도 확인해야 합니다. 정확한 가산광 pass 역시 자동 구현하지 않습니다.
