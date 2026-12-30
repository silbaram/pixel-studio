# Windows에서 대화 AI와 Pixel Studio 연결하기

[제작자 가이드](STUDIO-GUIDE.md) · [AI에게 건넬 지침](MCP-AGENT.md) · [도구 규격과 검사](MCP.md) · [문서 모음](README.md)

현재 대화의 AI가 재료를 고르고, PC의 Pixel Studio가 검증하고 그립니다. **이미 쓰는 클라이언트 한 곳만** 아래에서 고르세요. 이 MCP에는 추가 모델이나 API 키가 필요 없습니다. 대화 서비스 자체의 요금과 데이터 처리 정책은 그대로 적용됩니다. 도구 결과와 미리보기는 대화에 전달되므로 공유 가능한 작업만 연결하세요.

| 목적 | 필요한 것 |
| --- | --- |
| 채팅에서 만들고 파일로 받기 | 클라이언트가 로컬 Node.js 프로세스를 실행합니다. 저장 전까지 웹 화면을 열 필요가 없습니다. |
| 열린 작업을 읽고 옆에서 비교하기 | 위 설정에 더해 [Studio 탭 연결](#열린-탭에서-비교하기)을 한 번 합니다. |
| 캔버스의 **AI로 만들기** 사용 | [내장 AI 설정](AI-DRAFTS.md)을 따르세요. 예시 초안 또는 Studio 서버에 연결한 모델을 사용하며, MCP 등록과는 독립적입니다. |

## 1. 경로 확인

Windows용 Node.js 20 이상과 `tools/mcp/stdio.mjs`가 들어 있는 Pixel Studio 소스 전체를 준비하세요. 저장소 루트에서 PowerShell로 다음 세 줄을 실행합니다.

```powershell
node --version
(Get-Command node.exe).Source
(Resolve-Path -LiteralPath '.\tools\mcp\stdio.mjs').Path
```

두 경로를 각각 **실행 파일**과 **첫 번째 인수**로 사용합니다. 아래 `C:\Program Files\nodejs\node.exe`와 `C:\Projects\Pixel Studio\tools\mcp\stdio.mjs`는 예시이므로 실제 절대 경로로 바꾸세요. 작업 폴더 지정이나 패키지 설치가 필요 없습니다. 연결 유형은 **stdio**입니다. 웹 주소나 `/api/mcp`를 등록하지 마세요.

## 2. 사용할 클라이언트 하나 선택

[Codex](#codex) · [Claude Code](#claude-code) · [Antigravity](#antigravity) · [Orca 봇](#orca-봇)

설정 파일을 편집할 때는 사본을 먼저 보관합니다. 다른 서버와 옵션은 유지하고, `pixel-studio`가 이미 있으면 해당 항목의 경로만 확인하세요. 경로에 공백이 있어도 실행 파일과 인수를 한 경로로 합치지 마세요. 개인 경로가 들어간 설정은 공유 저장소에 올리지 마세요.

### Codex

**CLI**에서 먼저 `codex mcp list`로 확인하고 없으면 등록합니다. `--` 다음에 공백이 있는 두 경로를 각각 따옴표로 감쌉니다.

```powershell
codex mcp add pixel-studio -- 'C:\Program Files\nodejs\node.exe' 'C:\Projects\Pixel Studio\tools\mcp\stdio.mjs'
codex mcp list
```

**파일로 설정**하려면 CLI 등록을 생략합니다. 사용자 기본 파일은 `%USERPROFILE%\.codex\config.toml`이며, 신뢰한 프로젝트 안에만 두려면 해당 프로젝트의 `.codex\config.toml`에 추가합니다. TOML 작은따옴표 안에서는 역슬래시를 그대로 씁니다.

```toml
[mcp_servers.pixel-studio]
command = 'C:\Program Files\nodejs\node.exe'
args = ['C:\Projects\Pixel Studio\tools\mcp\stdio.mjs']
```

대상 프로젝트에서 새 Codex 세션을 열고 `/mcp`를 확인하세요. IDE 확장에서는 톱니바퀴 → **MCP servers → Add server → STDIO**로도 등록할 수 있습니다. 저장 후 확장을 다시 시작합니다. [OpenAI MCP 안내](https://developers.openai.com/codex/mcp/) · [설정 범위와 프로젝트 신뢰](https://developers.openai.com/codex/config-basic/)

### Claude Code

도구를 쓸 **프로젝트 폴더**에서 실행하세요. `--scope local`은 현재 프로젝트에서 본인만 쓰며 기본 `%USERPROFILE%\.claude.json`의 해당 프로젝트 항목에 저장됩니다. 먼저 `claude mcp list`를 확인하세요.

```powershell
claude mcp add --transport stdio --scope local pixel-studio -- 'C:\Program Files\nodejs\node.exe' 'C:\Projects\Pixel Studio\tools\mcp\stdio.mjs'
claude mcp get pixel-studio
```

`--scope user`는 이 사용자의 모든 프로젝트, `--scope project`는 팀과 공유할 프로젝트 루트의 `.mcp.json`입니다. 옵션은 서버명 앞에 둡니다. 여기서는 `node.exe`를 직접 실행합니다. 프로젝트를 다시 열고 `/mcp`에서 연결 상태를 확인하세요. [Claude Code 공식 MCP 안내](https://code.claude.com/docs/en/mcp)

### Antigravity

Gemini를 쓰는 **Google Antigravity IDE**에서 에이전트 패널 상단 **… → MCP Servers → Manage MCP Servers → View raw config**를 엽니다. 공식 문서상 전역은 `%USERPROFILE%\.gemini\config\mcp_config.json`, 작업공간은 신뢰한 폴더 아래 `.agents\mcp_config.json`입니다. 설치판이 다른 위치를 열면 그 파일과 적용 범위를 먼저 확인하세요. 별도 제품인 Gemini CLI의 `settings.json`은 이 절차에서 수정하지 않습니다.

빈 파일에만 아래 전체를 사용합니다. 기존 파일에는 `mcpServers` 안의 `"pixel-studio"` 항목만 합치고 항목 사이에 쉼표를 두세요. JSON 문자열의 역슬래시는 두 번 씁니다.

```json
{
  "mcpServers": {
    "pixel-studio": {
      "command": "C:\\Program Files\\nodejs\\node.exe",
      "args": ["C:\\Projects\\Pixel Studio\\tools\\mcp\\stdio.mjs"]
    }
  }
}
```

저장 뒤 IDE의 MCP Servers에서 항목을 확인하고, 반영되지 않으면 작업을 저장한 뒤 IDE를 다시 여세요. [Google Antigravity IDE 공식 MCP 안내](https://antigravity.google/docs/mcp/?tab=ide)

**Antigravity App**에서는 **Plugins → Installed → MCP Servers → Copy Config File Path**로 설정 파일 경로를 복사합니다. 해당 파일에 위 항목을 추가하고 저장한 뒤 서버 옆 **⋮ → Restart**를 선택하세요. Knowledge Work 화면에서는 MCP Servers가 숨겨지므로 **Settings → General → Interface Layout**에서 **Software Engineering**을 선택하면 보입니다. [Google Antigravity App 공식 MCP 안내](https://antigravity.google/docs/mcp/)

### Orca 봇

**특정 봇만** 쓸 때는 봇이 실행되는 Windows PC에서 다음 명령을 사용합니다. `MyBot`을 실제 대상 봇 이름으로 바꾸고, 첫 명령에서 본인 도구와 상속된 도구를 확인하세요. 같은 서버가 보이면 추가를 생략합니다.

```powershell
orca bot tools --environment local --bot 'MyBot'
orca bot tools add 'node C:/Projects/pixel-studio/tools/mcp/stdio.mjs' --name pixel-studio --environment local --bot 'MyBot'
orca bot tools --environment local --bot 'MyBot'
```

Orca에는 실행 명령 전체를 **한 인수**로 넘깁니다. 이 예는 봇 환경의 PATH에서 `node`가 실행되고 **소스 경로에 공백이 없는 경우**입니다. PATH에 없다면 `node` 대신 공백 없는 실행 파일의 절대 경로를 넣습니다. 설치판별 중첩 따옴표 처리는 확인하지 않았습니다.

경로에 공백이 있으면 [봇 전용 MCP 추가 요청](https://orca.dev/docs/bots/connectors)을 이용할 수 있습니다. 원하는 봇에 다음 문장을 보내되 경로 두 곳을 바꾸세요. 등록 후 위 마지막 명령으로 대상과 시작 상태를 확인하세요.

> 이 봇에만 pixel-studio를 로컬 stdio 도구로 추가해 줘. 실행 파일은 `C:\Program Files\nodejs\node.exe`이고 인수는 `C:\Projects\Pixel Studio\tools\mcp\stdio.mjs` 하나야. 상속된 도구나 기존 등록이 있으면 중복 추가하지 말고 알려 줘.

다음 대화 턴에서 도구를 확인하고 안 보이면 해당 봇의 새 대화에서 다시 확인합니다. `orca bot tools connect`는 브라우저 로그인용입니다. Studio 탭은 아래의 일회용 코드로 연결합니다. 호스트 전체 설정은 **Settings → MCP servers**에 있습니다. Skills 페이지가 있는 버전에서는 **Settings → Skills & MCP**로 표시됩니다.

[Orca 봇 전용 도구](https://orca.dev/docs/bots/connectors) · [호스트 설정과 반영 시점](https://orca.dev/docs/agents/mcp-servers) · 설치판 확인 명령 `orca bot tools add --help`, `orca bot tools --help`

## 3. 연결 확인과 첫 요청

대화에서 아래 한 문장으로 읽기부터 확인하세요. Pixel Studio 1.1.0 서버가 제공하는 도구는 [14개](MCP-AGENT.md)입니다. 클라이언트에 따라 이름에 접두사가 붙거나 필요한 시점에만 표시됩니다.

> Pixel Studio의 search_materials로 ‘얼음 파편’을 찾아 실제 재료 ID와 움직임을 보여 줘. 저장하거나 탭에 보내지 마.

### 파일로 받기

> 30fps로 충돌 순간에 파문이 터지고 두 장 뒤 얼음 파편이 튀는 효과를 만들어 줘. 충돌 전후를 연속 그림으로 보여 주고 아직 저장하지 마.

그림을 확인한 다음 **“지금 고른 안을 새 편집 파일로 한 번 저장하고 경로를 알려 줘.”**라고 요청하세요. 실행 계정의 `%USERPROFILE%\Pixel-Studio-MCP`에 새 `vfx-<UUID>.guided.json`이 생깁니다. [VFX 제작](http://127.0.0.1:4181/pages/easy.html?layers=1)의 **열기**에서 파일을 선택하세요. 다음 대화에선 해당 파일명만 지정해 수정할 수 있습니다. Studio에서 직접 고친 내용은 원래 MCP 파일에 자동 반영되지 않습니다.

### 열린 탭에서 비교하기

1. 현재 작업을 **작업 파일 저장**으로 보관하세요. 탭 연결은 이 PC의 `127.0.0.1` 포트 **4182·4183·4184**에서만 사용합니다. 기본 4181은 파일 방식에 쓸 수 있습니다. 지원 포트의 최신 서버가 있으면 그대로 쓰세요. 없으면 소스 루트에서 비어 있는 포트로 아래처럼 실행하고 창을 열어 둡니다.

```powershell
node --input-type=module -e "process.env.HOST='127.0.0.1';process.env.PORT='4183';await import('./tools/serve.mjs')"
```

2. [4183 VFX 제작](http://127.0.0.1:4183/pages/easy.html?layers=1)을 열고 필요하면 저장해 둔 파일을 여세요. 포트가 달라지면 보관함과 자동 저장 공간도 달라집니다.
3. 캔버스 오른쪽 위 **MCP 연결 → 이 작업의 연결 코드 만들기**를 누르세요. 2분 안에 신뢰하는 대화 한 곳에만 코드를 전달합니다. 연결 중에는 현재 VFX와 이후 편집 내용이 공유됩니다. 충돌 기준이 있는 작업이라면 “이 탭의 충돌을 3장 늦추고 파편 간격은 유지해. 비교 제안만 보내 줘.”라고 요청해 보세요. 코드는 설정·주소·공유 기록에 넣지 마세요.
4. **현재 작업 보기 / 수정안 보기**로 비교합니다. **취소**하면 기존 작업이 유지됩니다. **이 수정안 적용**은 한 번에 실행 취소할 수 있습니다. 끝나면 **연결 해제**를 누르세요. 적용한 작업은 Studio에서 파일로도 보관할 수 있습니다.

지원 대상은 내장 재료와 효과로 만든 **자유 레이어 VFX**입니다. 스킬·개인 소스·외부 원본은 직접 편집하지 않습니다. 스킬에 쓰려면 적용한 VFX를 **내 VFX에 보관**한 뒤 [명중에 연결](STUDIO-GUIDE.md#보관하고-스킬-명중에-연결하기)하세요.

## 막힐 때

| 증상 | 먼저 확인할 것 |
| --- | --- |
| 서버가 시작되지 않음 | 클라이언트가 실행되는 PC의 Node 버전과 파일 경로를 확인합니다. stdio를 직접 실행했을 때 입력을 기다리는 것은 정상입니다. |
| 도구가 5개만 보임 | 이전 프로세스일 수 있습니다. 해당 클라이언트의 서버만 다시 연결하고 목록을 새로 읽으세요. 임시 작업 ID는 다시 받아야 합니다. |
| 검색은 되는데 그림이 안 보임 | 클라이언트가 도구의 이미지 결과를 표시하는지 확인하세요. 파일을 요청한 경우 Studio에서 직접 확인할 수 있습니다. |
| 연결 버튼 없음 또는 코드 만료 | VFX 제작인지, 호스트와 포트가 맞는지 확인하세요. 탭을 바꾸거나 연결이 끊겼으면 새 코드로 다시 읽습니다. |
| 적용 전에 작업이 바뀜 | 현재 작업을 다시 읽고 바뀐 부분을 비교한 뒤 새 제안을 요청합니다. 예전 제안을 재전송하지 마세요. |
| 파일 읽기 거절 | 전용 폴더의 MCP 파일명만 받습니다. 다른 편집본은 직접 열어 탭으로 연결하세요. [지원 범위와 제한](MCP.md#열려-있는-pc-vfx-제작과-연결) |
