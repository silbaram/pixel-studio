# Current v0.5 extension

Multi-cue Recipe @2 is documented in [CUE-ASSEMBLY.md](CUE-ASSEMBLY.md). The section below describes the preserved v0.4 / Recipe @1 baseline, not the new @2 limits.

# Skill Recipe / Scenario v0.4

2D 독립 authoring의 첫 수직 기능입니다. Effect Project를 바꾸거나 엔진에 의존하지 않습니다. 고급 효과 편집기의 **스킬 레시피** 버튼으로 들어가거나 `/pages/recipe.html`을 엽니다.

## 사용 순서

1. 고급 효과 편집기에서 원본을 제작하고 **코드 적용**을 누르세요. **스킬 레시피** 버튼은 마지막 적용 원본을 브라우저 로컬에 복사하고 recipe 화면으로 이동합니다.
2. **현재 작업실 원본 추가** 또는 **효과 원본 열기**로 원본을 추가합니다. 사용자의 코드, 레이어, 키프레임, 합성 metadata, seed를 원형 그대로 보존합니다. 추가한 원본은 각 사건의 원본 선택란에서 직접 선택해야 합니다. 자동으로 기본 그림으로 대체하지 않습니다.
3. body, 이동 trail, contact, 필요한 end 사유에 원본을 연결합니다. **연결 없음**은 시각을 생성하지 않습니다. 고정된 8개 단계로 진행하는 pipeline이 아닙니다. 각 사건 route당 원본 1개만 연결하는 첫 버전입니다. 다중 effect를 쓰려면 **효과 조합**에서 먼저 조합할 수 있습니다.
4. Scenario를 선택하고 재생·일시정지·step·seek합니다. JSON 편집으로 사건 시각, 위치, ID, sequence 등을 바꿀 수 있습니다. 입력은 preview origin만 받으며 실제 충돌이나 damage를 계산하지 않습니다.
5. **레시피 저장**으로 **원본 전체, 연결, 시나리오**가 들어 있는 `.skill.json`을 저장합니다. **레시피 열기** / 로컬 복원은 실행 코드 확인 후 동작합니다. 원본별 Effect Project도 내려받을 수 있습니다. recipe import는 Effect editor의 현재 원본을 변경하지 않습니다. 연결한 원본에 그림 밖으로 나가 잘린 파티클이 있으면 편집 화면 위와 저장한 뒤의 알림에 어느 원본에서 몇 장이 잘렸는지 나옵니다. 파일의 내용은 바뀌지 않습니다. [잘린 파티클을 알리는 곳](SHARED-MATERIALS.md#잘린-파티클을-알리는-곳)

## 사건 계약

- `shot`: 새 owner/generation과 body clock을 시작합니다.
- `move`: 위치/각도를 갱신하며 움직인 구간에 detached trail을 만듭니다. teleport는 연결 선분을 만들지 않습니다.
- `contact`: `confirmed:true`를 요구하는 **비종료 접촉**입니다. body ID, `createdAt`, source clock, active owner를 유지하면서 독립 접촉 시각을 시작합니다. 이름이 비슷해도 기존 `hit`의 의미를 바꾸지 않습니다.
- `end`: `reason`은 `expired`, `broken`, `cancelled`, `completed`, `hit` 중 하나입니다. 해당 owner/generation만 종료합니다. 그 사유에 연결한 end source가 있을 때만 종료 시각을 생성합니다. `end(reason:'hit')` 자체가 contact를 만드는 것은 아닙니다.
- 기존 `hit`는 여전히 terminal이며 impact를 만듭니다. Recipe wrapper는 contact source로 라우팅하고 follow contact일 경우 종료 후에도 보이는 snapshot impact로 바꿉니다. 기존 cancel/expire도 유지됩니다.
- `clear`는 명시적 전체 reset/replay epoch에만 사용합니다. 개별 end는 clear를 호출하지 않습니다.

모든 이벤트는 origin/entityId/generation/sequence/eventId를 갖습니다. 중복, 과거 sequence/generation, 이미 끝난 generation은 거부합니다. preview/gameplay identity를 분리합니다. visual timeout/capacity는 게임 owner를 종료하지 않습니다.

Recipe binding이 visual source, attachment, duration을 정합니다. 호출자가 넣은 bindingId/visual/attachment/duration으로 다른 source를 몰래 고르거나 lifetime을 늘릴 수 없습니다. shot의 `lifetime`은 gameplay owner의 명시 override를 허용합니다. 없으면 body binding duration, 그다음 recipe bodyLifetime(기본30s)을 씁니다.

## 부착과 수명

- **follow**: body 및 선택 contact가 현재 owner 위치/각도를 따릅니다. contact는 body clock을 재시작하지 않으며, 자기 visual duration 또는 owner 종료 중 먼저 온 시점에 제거됩니다. 별도 위치 offset은 아직 지원하지 않습니다.
- **snapshot**: 사건 위치·각도를 고정하고 one-shot 수명을 마칩니다.
- **detached**: owner 종료와 독립적으로 자기 수명을 마칩니다. 이 2D 첫 버전에서 snapshot과 detached는 모두 고정 위치 one-shot이며, 구분 metadata는 보존됩니다. detached 이동 시뮬레이션은 없습니다.
- trail은 각 move의 두 점에 고정되는 선분입니다. `Source span px`로 원본이 차지하는 가로 길이를 정해 실제 이동 거리로 scale합니다. 기본84px이며 다른 원본에는 알맞게 바꾸세요.
- body는 원본의 `loop`/duration을 유지하며 절대 age로 샘플합니다. 이벤트 시각은 binding duration에 맞춰 원본 전체를 샘플합니다. source seed 원본은 보존되지만 재생은 이벤트/owner seed를 사용합니다.
- 잔여 fade/삭제가 있을 뿐 particle emitter의 StopEmitting/Drain 모델은 구현하지 않았습니다.

## Scenario 및 seek

Scenario에는 처음 30초 동안 최대 512개의 preview 사건을 기록합니다. 사건 이후에 남은 효과도 재생하며, 지연과 효과 수명을 포함한 재생 상한은 180초입니다. 각 sample은 새 전용 runtime을 만들고 사건 경계에서 정확한 dt만큼 진행합니다. 역탐색·반복 재생은 게임 callback에 접근하지 않습니다. 같은 recipe/seed/scenario/time이면 같은 snapshot과 pixels를 생성합니다. 실제 게임 integration과 gameplay event feed는 포함하지 않습니다.

샘플:
- Cinder Bolt: own flame body → detached ember trail → contact burst → end(hit).
- Piercing: contact 두 번에도 body 유지 → end(expired).
- Shield: contact 세 번에도 body clock 유지 → end(expired)는 작은 release ring, end(broken)은 외곽 shards.

## 검증과 제한

- `npm test`에 runtime 및 recipe 회귀 포함.
- `npm run render:recipes`는 4 시나리오의 24 CPU PNG snapshot, contact sheet, 원본 recipe, 상태 JSON을 생성합니다.
- `npm run test:recipe:browser`는 실제 Chromium/Playwright 브라우저 점검 스크립트입니다. 서버를 먼저 켜야 하고 Python Playwright 및 `/usr/bin/chromium`이 필요합니다.
- 이 실행 환경에서 Chromium은 process singleton socket `Operation not permitted`로 기동하지 못했습니다. 권한 검토 후 실행도 같은 오류여서 **브라우저 재생·시각 UI·다운로드/복원은 실제 브라우저 미검증**입니다. 테스트 코드를 제공하는 것은 통과의 증거가 아닙니다.
- Ferrum/게임 엔진 실행 검증은 하지 않았습니다. 기존 Effect Project/Event kit export는 별도입니다. **Skill Recipe export는 아직 없으며 Ferrum Event kit adapter는 contact/end를 명시적으로 거부합니다.** Ferrum beta.8 비호환 경계도 그대로입니다. 조용히 이전 kit로 대체하지 않습니다.
- 코드 import는 신뢰 확인 후 Worker에서 실행합니다. 시간 제한은 보안 sandbox가 아닙니다. Node 렌더 도구는 저장소 내 직접 검토한 내장 샘플만 사용합니다.
