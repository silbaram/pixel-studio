# Ferrum2D 적용

Pixel VFX Studio는 독립 도구입니다. 내보내기 기준은 `src/adapters/ferrum.js`의 `FERRUM_TARGET.commit`에 고정한 `silbaram/ferrum2d@3f023427208f7a04eacc7dea3d402df7e13dc451`입니다. 다른 체크아웃을 검사해도 이 값은 바뀌지 않습니다. 아래의 beta.8 배포판과 소스 계약을 구분하세요.

## 소스 계약 검사

Pixel Studio 루트에서 아래 두 명령 중 하나를 실행하세요. Windows PowerShell에서 스크립트 실행 정책이 npm을 막으면 `npm.cmd`를 쓰세요.

```sh
npm run verify:ferrum -- --repo /path/to/ferrum2d
node tools/check-ferrum.mjs --repo /path/to/ferrum2d
```

- Node 24 이상에서 `module.registerHooks`와 `module.stripTypeScriptTypes`의 `transform` 모드를 사용합니다. 기본 타입 제거만으로 읽을 수 없는 생성자 매개변수 속성도 처리합니다. 대상 SDK의 `.ts`를 메모리에서 변환하므로 별도 실행 플래그, 원격 접속, 엔진 설치·빌드가 필요 없습니다. 실험적 API 경고가 stderr로 나올 수 있습니다. 지정한 소스의 모듈이 실행되므로 신뢰하는 사본만 지정하세요.
- 성공 시 종료 코드 0과 JSON의 `passed: true`는 **지정한 소스**의 검사 통과를 뜻합니다. 직접 실행하면 stdout에 JSON만 기록합니다. 사용법 오류는 2, 지원 환경·경로·로딩 오류나 계약 위반은 1입니다. 오류의 단계와 원인을 stderr에서 확인하세요. 로딩 실패는 소비자 동작을 확인하지 못한 상태입니다.
- `expectedCommit`과 `observedCommit`은 고정 대상과 지정한 저장소의 HEAD입니다. `commitStatus`는 `match`(동일), `mismatch`(다른 해시), `unknown`(조회 불가)입니다. `matchesPinnedTarget`은 각각 true, false, null입니다. 조회 불가 사유는 `commitDiagnostic`에 나옵니다. Windows에서 WSL 공유 경로는 해당 배포판의 Git으로 조회합니다. 소유권 보호 설정은 바꾸지 않습니다.
- 고정판 확인에는 통과와 `match`가 **둘 다** 필요합니다. HEAD만으로는 수정 파일을 구별할 수 없으므로 그 저장소에서 `git status --short --branch`로 변경이 없는지 확인하세요. Git 정보가 없는 소스 압축본이나 상위 저장소 안의 사본은 `unknown`으로 표시됩니다. 다른 해시나 조회 불가는 stderr에도 표시하며, 그 자체로 소스 계약 검사를 건너뛰거나 실패로 바꾸지 않습니다.

## 출력 선택

- `.vfx.json`: 실행 가능한 원본 프로젝트. 제작 도구에서 다시 편집합니다.
- `.composite.png/.json`: 일반 alpha sprite용 PNG와 프레임 정보.
- `.color.png/.json`, `.light.png/.json`: 정확한 색/가산광 합성용 별도 자료.
- `.ferrum.json`: texture 이름, `components`, `previewScene`, 대상 commit과 주의사항.

`components.visual`은 `kind:'sprite'`, width/height, originX/Y, texture, `animationSet`을 직접 포함합니다. 각 프레임은 정규화한 UV이며, `frameDurationsMs`와 `loop`를 보존합니다. collider는 none입니다. Aseprite atlas import만 사용하면 Ferrum 현재 구현에서 duration과 pivot이 버려지므로 그 경로만으로 완성이라고 보지 않습니다.

## 소비자 게임 프로젝트에서

1. PNG와 JSON을 **게임 프로젝트**의 에셋 경로에 둡니다.
2. 로드할 텍스처에 사용 중이지 않은 숫자 id를 정하고 renderer에 로드하거나, 게임의 asset manifest/registry로 로드합니다.
3. 데이터 씬 적용 시 문자열 texture 이름을 실제 숫자 texture id로 바꾸는 resolver를 제공합니다. 기존 resolver를 덮어쓰지 말고 새 이름만 추가합니다.
4. `components`를 presentation-only entity에 연결합니다. 게임의 진짜 발사/확인된 충돌 이벤트에서 스폰하고, 실제 피격 판정은 게임이 계속 소유합니다.
5. one-shot 완료 후 제거합니다. Ferrum nonloop animation은 마지막 프레임을 유지하며 자동으로 entity를 삭제하지 않습니다.

숫자 id가 필요한 `renderer.loadTexture`에 문자열 에셋 이름을 첫 인자로 전달하지 마세요. 오버로드가 문자열을 URL로 해석할 수 있습니다.

```js
const textureId = 42; // 게임에서 이미 사용 중인 id를 피하세요.
await renderer.loadTexture(textureId, imageUrl);
const textureResolver = name =>
  name === bundle.texture.id ? textureId : existingTextureResolver(name);
// 현재 게임의 data-scene apply 함수 options.textureId에 textureResolver를 전달하세요.
```

`previewScene`은 별도 테스트 씬입니다. 이를 진행 중인 게임에 전체 apply하면 기존 씬을 교체/초기화할 수 있으므로 VFX 스폰 함수로 사용하지 않습니다.

## 완료 이벤트와 소멸

export의 `clip.emitEvents`는 true입니다. 엔진 생성 시 `includeGameplayEvents:false`로 끄지 마세요. `onFrame(state)`에서 `state.gameplayEvents`를 읽고 entity id **와 generation**, clip id를 함께 비교합니다.

```js
function cleanupFinishedVfx(engine, state, liveVfx) {
  const completed = new Set();
  for (const event of state.gameplayEvents) {
    if (event.kind === 'spriteAnimationOverflow') {
      // 게임의 telemetry에 남기고, 아래 TTL 보조 정책도 유지하세요.
      continue;
    }
    if (event.kind !== 'spriteAnimationCompleted' || event.tokenId !== 0) continue;
    const key = `${event.actorId}:${event.actorGeneration}`;
    if (liveVfx.has(key)) completed.add(key);
  }
  // 이벤트 순회 이후 제거. id만 매칭하면 재사용된 다른 엔티티를 지울 수 있습니다.
  for (const key of completed) {
    const handle = liveVfx.get(key); // {entityId, entityGeneration}
    engine.despawnPhysicsEntity(handle);
    liveVfx.delete(key);
  }
}
```

이 공개 despawn 메서드는 현재 소스에서 rigid body 유무와 관계없이 handle이 일치하는 entity를 제거합니다. 이름은 physics이지만 이 동작은 소스로 확인했습니다. 루프 효과, 강제 중단, overflow 시에는 게임의 시각 전용 TTL/명시 cleanup도 유지하세요. draw 시간으로 collisionDamage를 만들면 안 됩니다. `spriteAnimationFrame`의 frame 0 시작 cue는 설정/재시작 시 자동 이벤트가 나오지 않으므로 필요하면 명시적으로 처리합니다.

v0.2의 `createGameplayVfxBridge`는 identity-aware 이벤트 실행기의 실제 콜백 브리지이며, `createFerrumVfxEventAdapter`는 공개 Ferrum data-scene API를 호출하는 실행 가능한 소비자 어댑터입니다. body/trail/impact 세 역할의 atlas와 이미 활성화된 data scene, texture resolver를 게임이 제공해야 합니다. UI Event kit 또는 CLI `render:event-kit`는 세 역할과 실행 runtime 파일을 함께 내보냅니다. [EVENTS.md](EVENTS.md)의 정확한 이벤트/수명/설치 계약을 따르세요. 실제 게임에 설치하여 실행한 검증은 별도이며, UI Event test는 항상 preview 출처의 수동/명시적 시나리오입니다.

## 정확한 가산광

Ferrum의 현재 DataScene sprite visual에는 개별 blendMode 필드가 없습니다. 렌더러의 setSpriteMaterial은 다음 renderCommands 전체에 적용될 수 있으므로 일반 씬 material을 additive로 바꾸지 마세요.

안전한 기본 경로는 composite PNG입니다. 정확한 경로는 VFX color와 light command pass를 분리하고 color는 alpha, light는 additive로 그린 뒤 원래 material을 복원하는 게임측 렌더 구성입니다. 엔진에 두 PNG entity만 추가해서 정확한 가산광이 자동 적용된다고 가정하면 안 됩니다. 화면 공간 glow와 world point light도 서로 다릅니다.

## 확인한 것 / 아직 확인하지 않은 것

- 현재 검사 대상은 기본 효과 5개, 0.1001초 잔여 시간, 비행 본체와 분리 잔광까지 8개입니다. 각 장면을 `resolveSceneAuthoringDocument`, `resolveDataSceneComponentsSpec`, `resolveDataSceneSpriteAnimationSet`에 전달하고 크기·기준점, UV 순서, 장별 시간과 합계, 반복·이벤트 설정을 대조합니다. 초기 7개 기록은 당시 기본 효과가 4개였을 때의 결과입니다.
- `previewScene`은 `ferrum2d.consumer.scene-authoring` 버전 1입니다. 엔진에 넘기는 부분은 이 장면이나 `components`입니다. Pixel의 `vfx-studio/atlas@1` 메타데이터 또는 `.ferrum.json` 바깥 구조 전체를 엔진에서 자동으로 읽는 과정은 검사하지 않습니다.
- 한 클립에는 1~256장의 UV와 같은 길이의 `frameDurationsMs`(각 1~1,000,000ms)를 넣고 `fps`는 함께 지정하지 않습니다. 일반 프로젝트의 끝 잔여가 1ms 미만이면 앞 장에 합칩니다. 긴 조립 시트에서 `clipOf`로 줄인 엔진용 목록은 원래 시트의 일부 UV를 가리키고 생략한 장의 시간은 앞 장에 합칩니다. 256장 초과 시트 전체를 한 클립으로 전달할 수는 없습니다. 이 경계와 긴 조립은 Pixel 자체 검사에서 별도로 다룹니다.
- 실제 공개 createDataSceneRuntimeTarget·event decoder를 사용하고 native 호출만 mock하여 spawn→kinematic move→hit 본체 제거→generation/clip 완료 처리→잔광 독립 유지→overflow→clear/dispose를 확인. 실제 Wasm/GPU 테스트는 아님.
- frame UV/타이밍/중심 pivot/256 제한/1ms 최소 duration 보존 검증.
- 공개 texture loading overload, 완료 이벤트 이름, actor generation, despawn 구현을 소스로 확인.
- 실제 Ferrum Wasm+WebGL 게임에서 발사→충돌→VFX 소멸을 실행한 검증은 이 초기 독립 도구 결과에 포함되지 않습니다. 소스 validator 통과를 실제 엔진 렌더 검증으로 표현하지 않습니다.


## 설치 경로와 확인된 버전 경계

2026-11-05 공식 GitHub API에서 [beta.8](https://github.com/silbaram/ferrum2d/releases/tag/ferrum-web-v0.1.0-beta.8)의 공개 runtime tarball과 SHA-256을 확인했습니다. 이 배포는 npm registry가 아니라 GitHub Release Assets를 사용하며, 미리 빌드된 Wasm을 포함하므로 소비자가 항상 Rust를 설치할 필요는 없습니다. Release 본문의 오래된 draft 설명보다 API의 `draft:false`·published 상태를 구분해서 확인했습니다. 다운로드/설치/실행은 이번 검사에서 수행하지 않았습니다.

- 공식 beta.8 source: `ccf627b3901f73a6109528573789af37dffbbc4e`. runtime asset: `ferrum2d-ferrum-web-0.1.0-beta.8.tgz`. SHA-256: `d6e2167ff7ac833dd99de2ce78852436152ee7a4c5169c78e64db846e37e51c2`.
- beta.8 실제 source validator는 `fps` 필수·clip당32프레임입니다. 현재 export의 frameDurationsMs 기반36프레임 Azure를 전달하면 fps 오류, fps로 바꿔도32프레임 제한으로 거절되는 것을 재현했습니다. variable duration/완료 event 등을 최신 개발소스와 같다고 가정하지 마세요.
- 이 도구의 현재 target은 `3f023427208f7a04eacc7dea3d402df7e13dc451`의 개발소스 계약입니다. 해당 버전에서 만든 일치하는 JS/Wasm과 실제 game 검증이 필요합니다. beta 전용 다운샘플/기능 저하 fallback을 자동 적용하지 않습니다.
- 2026-11-05 기록은 소스 빌드와 실제 브라우저 실행을 포함하지 않습니다. 엔진을 빌드해 확인할 때는 검사하려는 커밋의 README와 패키지 스크립트를 따르세요. 이 소스 계약 검사에는 Wasm과 브라우저가 필요 없습니다.

독립 Studio 자체는 Node20+만으로 실행됩니다. Ferrum 설치는 독립 효과 제작/렌더/검수의 전제 조건이 아닙니다.
