# 웹 게임과 Godot 4에서 스킬 재생하기

[개발판 사용법](../README.md) · [1.4.0 연동 계획](../plans/completed/v1.4.0/README.md) · [연동 검증 기록](../plans/completed/v1.4.0/TASKS.md)

## 1. 예제 만들기

1. 스킬 제작에서 투사체를 선택한다. 이동에 보이는 레이어를 넣고, 명중에 짧은 섬광을 추가한다.
2. **비행 연출**을 열고 곡선 또는 유도를 고른다. 전투 테스트에서 거리와 이동 조건을 바꿔 본다.
3. 편집기로 돌아가 **게임용 내보내기 → 웹 · Godot 테스트 ZIP 저장**을 누른다. VFX 제작 화면에서도 같은 방식으로 제자리 효과를 내보낼 수 있다.
4. ZIP 전체를 빈 폴더에 푼다. 직접 내보낸 자료만 실행한다. 원본을 수정하려면 `work.guided.json`을 스튜디오에서 연다.

## 2. 웹 게임 검증

먼저 `game.html`을 브라우저에서 연다. 별도 Studio 서버나 보관함 없이 같은 폴더의 PNG를 읽는다. **가까이**와 **멀리**에서 이동 시간과 도착 위치를 비교하고 **중간 취소**에서 명중 연출이 생기지 않는지 확인한다. 고정 위치 효과는 위치만 바꿔 재생한다.

웹 예제의 `game.js`는 예제 사건을 자동 재생한다. 자체 게임에서 재생할 때는 시트 로드가 끝나 `window.studioGame`이 생성된 뒤 다음처럼 게임의 경과 시간과 좌표를 전달한다. 콜백마다 `draw`를 실행하고 같은 발사의 사건에는 같은 숫자 ID를 사용한다.

```js
const game = window.studioGame;
game.reset();
const started = performance.now();
const event = (type, x, t, reason = '') =>
  game.dispatch({id: 1, type, x, y: 139, angle: 0, reason}, t);
event('shot', 60, 0);
let arrived = false;
function tick(now) {
  const t = (now - started) / 1000;
  if (t < 1) {
    event('move', 60 + 240 * t, t);
  } else if (!arrived) {
    arrived = true;
    event('contact', 300, 1);
    event('end', 300, 1, 'hit');
  }
  game.draw(t);
  if (t < 5) requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
```

위 코드는 1초 비행 예시다. 게임의 실제 도착 시점에 `contact`를 보내고, 취소한 경우에는 `contact`를 생략한 채 `end`의 `reason`을 `cancelled`로 지정한다. 장면을 닫을 때는 호출 측의 프레임 루프를 중지하고 `reset()`으로 남은 재생을 비운다.

## 3. 같은 파일로 Godot 적용 시험

Godot 4에서 압축을 푼 폴더의 `project.godot`을 가져와 F5로 실행한다. 숫자 키 1, 2, 3으로 같은 세 가지 경우를 비교한다. 제자리 효과에는 비행 취소가 적용되지 않는다. `main.gd`가 `events.json`과 레이어별 PNG를 읽어 Sprite2D의 영역과 중심점을 갱신한다. 다른 프로젝트에 넣을 때는 파일 경로를 실제 폴더 위치에 맞추고 게임 시간이 시작될 때 `reset()`을 호출한다. 게임 측 사건을 `dispatch(event, elapsed)`로 보낸다.

| 공통 데이터 | 의미 |
| --- | --- |
| `layers[].file`, `frames` | 시트 파일명, 각 프레임의 픽셀 영역, 시트 시작부터 해당 프레임이 끝나는 시간(초) |
| `frames[].dx`, `frames[].dy` | 화면 좌표로 더할 X·Y 이동량(픽셀). 레이어 위치와 키프레임 이동을 합친 값이며 회전과 길이 배율을 적용하지 않는다. |
| `order` | 잔상 0, 따라가는 본체 1, 나머지 2 순서로 그린다. 같은 값이면 생성 순서를 유지한다. |
| `pivot`, `delay`, `duration` | 픽셀 단위 중심점, 사건 후 지연과 재생 길이(초) |
| `trigger`, `reason`, `follow`, `loop` | 발생할 사건, 종료 원인, 이동 추적, 종료까지 반복 여부 |
| `runs` | 시험용 사건 목록. 시간은 초, 위치는 픽셀, 회전은 도 단위 |
| `id`, `type`, `x`, `y`, `angle` | 시전별 숫자 ID, 사건 이름, 화면상 위치, 방향 |

표적 위치와 사건은 예제를 생성할 때 정해진다. 움직이는 표적을 그대로 이식하려면 게임에서 위치를 계속 전달한다. 순간 이동은 `move`에 `teleport: true`를 넣으면 이동 전후를 잇는 잔상을 생략한다. 종료까지 반복하는 레이어는 지정한 한 주기를 시트에 담고 `end`에서 멈춘다. 웹과 Godot의 시트 혼합, 확대 필터와 회전 결과는 스튜디오의 발광 합성과 차이가 날 수 있다. 게임의 피해량과 실제 충돌 규칙은 게임에서 결정한다.

## 4. 개발 검증과 확장 순서

1. 저장소에서 `node qa/run-browser.mjs engine-kit`을 실행하면 격리된 Chrome에서 스킬과 VFX를 각각 저장하고 웹 예제를 실행한다. Canvas가 그린 프레임 표본을 `web-frames.json`으로 저장하고 초기화 없이 각 예제를 1,050회씩 실행한다. 성공한 출력 폴더는 `artifacts/engine-kits/latest.txt`에서 확인한다.
2. 같은 PC에서 `GODOT_BIN`을 Godot 4 실행 파일 경로로 지정하거나 PATH에 `godot`을 준비한다. `node qa/check-godot.mjs`로 방금 만든 두 예제에서 명중·취소와 재생 종료를 확인한다. 웹과 같은 60Hz 시간축에서 10프레임 간격으로 Sprite2D가 선택한 영역, 중심점, 위치와 회전을 웹 표본과 비교한다. 화면 없이 실행하므로 화면 색과 발광은 F5로 직접 확인한다.
3. 다음 엔진은 하나씩 추가한다. 같은 PNG와 사건 데이터, 발사 거리, 재생 종료 기준을 사용한다. 실제 실행 환경, 화면 차이, 실패한 항목을 기록한 뒤 다음 엔진으로 넘어간다.
