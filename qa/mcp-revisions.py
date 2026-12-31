"""MCP acceptance run. Stdio and Studio use a fresh private test home and browser."""
import argparse
import base64
import json
import os
import shutil
import socket
import subprocess
import tempfile
import time
import uuid
from contextlib import contextmanager
from pathlib import Path
from browser_tools import chromium

ROOT = Path(__file__).resolve().parents[1]
NODE = shutil.which("node")
READY = "()=>{if(!window.vfxEasy)return false;if(vfxEasy.playing)document.querySelector('#play').click();return vfxEasy.settled}"
STATE = "()=>[vfxEasy.document,vfxEasy.historyLength,localStorage.getItem('pixel-vfx-studio.layers.v1')]"
BACKUP = "()=>JSON.parse(localStorage.getItem('pixel-vfx-studio.layers.v1.previous'))"


class Client:
    def __init__(self, proc, folder):
        self.proc = proc
        self.out = folder
        self.serial = 0
        info = self.request("initialize", {"protocolVersion": "2025-11-25", "capabilities": {},
                                           "clientInfo": {"name": "revisions", "version": "1"}})
        self.request("notifications/initialized", {}, True)
        names = [t["name"] for t in self.request("tools/list", {})["tools"]]
        print(info["serverInfo"], names, flush=True)
        assert len(names) == len(set(names)) == 17
        assert names[-3:] == ["diagnose_mcp", "combat_vfx", "compare_studio"]

    def request(self, method, params, notify=False):
        self.serial += 1
        packet = {"jsonrpc": "2.0", "method": method, "params": params}
        if not notify:
            packet["id"] = self.serial
        self.proc.stdin.write((json.dumps(packet, ensure_ascii=False) + "\n").encode())
        self.proc.stdin.flush()
        if notify:
            return
        reply = json.loads(self.proc.stdout.readline())
        assert reply["id"] == self.serial and "error" not in reply, reply.get("error")
        return reply["result"]

    def call(self, name, fail=False, picture=None, **args):
        result = self.request("tools/call", {"name": name, "arguments": args})
        data = result["structuredContent"]
        assert result["isError"] == fail, (name, data.get("problems"))
        if picture:
            block = result["content"][1]
            png = base64.b64decode(block["data"], validate=True)
            assert png.startswith(b"\x89PNG\r\n\x1a\n")
            (self.out / (picture + ".png")).write_bytes(png)
            (self.out / (picture + ".json")).write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf8")
        return data


@contextmanager
def client(folder, env):
    with subprocess.Popen([NODE, ROOT / "tools/mcp/stdio.mjs"], env=env, cwd=folder,
                          stdin=subprocess.PIPE, stdout=subprocess.PIPE) as proc:
        try:
            yield Client(proc, folder)
        finally:
            proc.stdin.close()
            try:
                proc.wait(timeout=7)
            except subprocess.TimeoutExpired:
                proc.kill()


def create_fixture(c, files):
    """Build a test work with the public tool in the isolated home. No personal files."""
    plan = dict(title="Timing QA", launch=dict(frame=10, x=-90, y=0), hit=dict(frame=40, x=58, y=0),
                layers=[
                    dict(id="gather", material="part-glow", when="launch", gap=-10, place="launch", frames=12),
                    dict(id="spark", material="part-shards", when="launch", place="launch", frames=8),
                    dict(id="trail", material="part-trail", when="flight", place="path", follow="orb", x=-8),
                    dict(id="aura", material="part-glow", when="flight", place="path", follow="orb"),
                    dict(id="orb", material="part-body", when="flight", place="path"),
                    dict(id="dust", material="part-smoke", when="hit", place="hit", y=20, frames=51),
                    dict(id="contact", material="part-glow", when="hit", place="hit", frames=14,
                         settings=[dict(key="radius", value=72)]),
                    dict(id="wave", material="part-wave", when="hit", place="hit", frames=16),
                    dict(id="floor", material="part-ring", when="hit", place="hit", y=20, frames=18),
                    dict(id="core", material="part-body", when="hit", place="hit", frames=6),
                    dict(id="chips", material="part-shards", when="hit", gap=2, place="hit"),
                    dict(id="ice", material="kit-ice-shard", motion="ice.shatter", when="hit", gap=2, place="hit")
                ])
    fixture = Path(c.call("save_guided", plan=plan, confirmSave=True)["path"])
    assert fixture.parent == files
    doc = json.loads(fixture.read_bytes())
    assert len(doc["cues"]) == 12 and doc["cues"][2]["follow"] == "cue-5"
    assert doc["cues"][4]["motion"] and doc["cues"][0]["group"]["id"] == "batch-1"
    assert round(doc["cues"][4]["duration"] * 30) == 30
    return fixture


def moved(before, after):
    assert round(after["beats"]["hit"] * 30) == 45
    assert after["beats"]["launch"] == before["beats"]["launch"]
    assert len(after["cues"]) == len(before["cues"]) == 12
    for x, y in zip(before["cues"], after["cues"]):
        field = {"flight": "duration", "hit": "delay"}.get(x.get("link"))
        if field:
            assert abs((y[field] - x[field]) * 30 - 5) < 1e-6
            assert dict(y, **{field: x[field]}) == x
        else:
            assert y == x
    assert [round(c["delay"] * 30) for c in after["cues"] if c["id"] in ("cue-11", "cue-12")] == [47, 47]
    for key in before.keys() - {"id", "cues", "beats"}:
        assert before[key] == after[key]


def versions(c, fixture):
    call = c.call
    doc = json.loads(fixture.read_bytes())
    arranged = dict(doc, board={"nodes": {"cue-5": [160, 250]}, "folded": ["batch-1"]})
    arranged_path = fixture.with_name("vfx-" + str(uuid.uuid4()) + ".guided.json")
    arranged_path.write_text(json.dumps(arranged, ensure_ascii=False), encoding="utf8")
    board = call("read_vfx", source=arranged_path.name)
    linked = call("edit_vfx", work=board["work"], changes=[{"beat": "hit", "frame": 45}])
    assert call("read_vfx", source=linked["work"])["board"] == arranged["board"]
    call("read_vfx", source="../" + fixture.name, fail=True)
    original = call("read_vfx", source=fixture.name)
    assert original["beats"]["hit"] == 40
    work = original["work"]
    for patch in [[{"id": "cue-5", "follow": "cue-3"}], [{"beat": "hit", "frame": 45}, {"id": "unknown", "x": 0}],
                  [{"beat": "hit", "frame": 900}], [{"id": "cue-7", "settings": [{"key": "radius", "value": 999}]}]]:
        call("edit_vfx", work=work, changes=patch, fail=True)
    direct = call("edit_vfx", work=work, changes=[{"id": "cue-7", "x": 90, "settings": [{"key": "radius", "value": 60}]}])
    layer = call("read_vfx", source=direct["work"])["layers"][6]
    assert layer["settings"]["radius"] == 60 and layer["x"] == 90
    swapped = call("edit_vfx", work=work, changes=[{"id": "cue-7", "material": "part-wave"}])
    assert call("read_vfx", source=swapped["work"])["layers"][6]["material"] == "part-wave"
    result = call("edit_vfx", work=work, changes=[{"beat": "hit", "frame": 45}])
    assert {r["via"] for r in result["changes"]} == {"linked", "direct"}
    new = result["work"]
    assert call("read_vfx", source=work) == original
    call("save_version", work=new, confirmSave=False, fail=True)
    call("save_version", work=new, confirmSave=True, path="other", fail=True)
    saved = call("save_version", work=new, confirmSave=True)
    path = Path(saved["path"])
    assert path.parent == fixture.parent and path != fixture
    moved(doc, json.loads(path.read_bytes()))
    reopened = call("read_vfx", source=saved["source"])
    assert reopened["beats"]["hit"] == 45
    call("edit_vfx", work=reopened["work"], changes=[{"beat": "hit", "frame": 42}])
    call("review_vfx", work=work, start=38, count=6, picture="original")
    call("review_vfx", work=new, start=43, count=6, picture="shifted")
    clip = call("edit_vfx", work=new, changes=[{"id": "cue-7", "scale": 4, "y": 128}])
    fit = call("review_vfx", work=clip["work"], start=45, count=4, autoFit=True, picture="fit")
    assert fit["before"]["cut"] and not fit["after"]["cut"] and fit["decision"] == "measuredImprovement"
    assert fit["work"] != clip["work"] and fit["remaining"] == 2
    check = call("read_vfx", source=fit["work"])
    assert check["layers"][6]["placement"]["scale"] < 4
    assert call("read_vfx", source=clip["work"])["layers"][6]["placement"]["scale"] == 4
    print("Independent versions, timing and clipping check OK")
    return path


def feedback(c):
    plan = dict(title="대기와 고리", launch=dict(frame=0, x=0, y=0), hit=dict(frame=2, x=0, y=0),
                layers=[dict(id="wave", material="part-wave", when="hit", place="hit", frames=15)])
    generated = c.call("validate_plan", plan=plan)
    before = c.call("review_vfx", work=generated["work"], start=0, count=5, allowBlank=[0, 1],
                    intent="두 장 기다렸다가 고리", picture="wait")
    assert before["before"]["intended"] == [0, 1]
    for i in range(4):
        result = c.call("refine_vfx", review=before["review"], reason="대기를 줄여 보는 반례",
                        changes=[{"beat": "hit", "frame": 0}], fail=i == 3, picture="regression" if i == 0 else None)
        if i < 3:
            assert result["decision"] == "keep" and result["work"] == generated["work"]
    print("Protected blank and three-try limit OK")
    return generated["work"]


@contextmanager
def server(folder, env, port):
    with socket.socket() as probe:
        probe.bind(("127.0.0.1", port))
    with subprocess.Popen([NODE, ROOT / "tools/serve.mjs"], cwd=folder, env=dict(env, HOST="127.0.0.1", PORT=str(port)),
                          stdout=subprocess.PIPE) as proc:
        try:
            origin = "http://127.0.0.1:" + str(port)
            assert origin.encode() in proc.stdout.readline()
            yield origin
        finally:
            proc.terminate()


def battle_cases(c):
    assert c.call("diagnose_mcp")["studio"]["state"] == "unpaired"
    plans = []
    for i, motion in enumerate(("ice.shatter", "ice.spray", "ice.crumble")):
        plan = dict(title="빙결 파쇄 강타 " + str(i+1), launch=dict(frame=0, x=0, y=0),
                    hit=dict(frame=6+2*i, x=0, y=0), layers=[
                        dict(id="pulse", material="part-glow", when="hit", place="hit", frames=12),
                        dict(id="wave", material="part-wave", when="hit", place="hit", frames=16),
                        dict(id="ice", material="kit-ice-shard", motion=motion, when="hit", place="hit", gap=2)])
        plans.append(c.call("validate_plan", plan=plan)["work"])
    entries = [dict(work=w) for w in plans]
    c.call("combat_vfx", entries=entries, fail=True)
    c.call("combat_vfx", entries=[dict(work=plans[0], hit=900)], fail=True)
    result = c.request("tools/call", dict(name="combat_vfx", arguments=dict(entries=entries[:2], start=-2, count=8)))
    assert not result["isError"], result["structuredContent"]
    report = result["structuredContent"]
    assert report["width"] == 960 and report["height"] == 216*8
    for i, run in enumerate(report["runs"]):
        assert run["hit"] == 6+2*i and run["basis"] == "beat"
        assert [s["relative"] for s in run["samples"]] == list(range(-2, 6))
        assert all(s["contactMs"] == 0 and s["targetFlash"] and not (s["lightSum"] or s["colorPixels"])
                   for s in run["opening"])
        assert not run["samples"][2]["targetFlash"]
        assert any(s["nearLight"] or s["nearColor"] for s in run["samples"][2:])
    assert len(result["content"]) == 3
    for block, name in zip(result["content"][1:], ("battle.png", "battle.apng")):
        data = base64.b64decode(block["data"], validate=True)
        assert data.startswith(b"\x89PNG\r\n\x1a\n")
        if name.endswith("apng"):
            assert data.count(b"fcTL") == 8 and b"acTL" in data
        (c.out / name).write_bytes(data)
    (c.out / "battle.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf8")
    clip = c.call("edit_vfx", work=plans[0], changes=[dict(id="cue-1", y=100, scale=3)])["work"]
    # Identical renders still have pixels outside the field.
    pair = c.call("combat_vfx", entries=[dict(work=clip)]*2, start=1, count=3)
    assert pair["runs"][0]["samples"] == pair["runs"][1]["samples"]
    assert any(s["cut"] for s in pair["runs"][0]["samples"])
    c.call("combat_vfx", entries=entries[2:], scale=.5, background="bright", count=3, picture="half")
    return plans


def check_disconnect(page, origin, c):
    """Record only actions and HTTP statuses, never pairing tokens or documents."""
    endpoint = origin + "/api/mcp"
    before = page.evaluate(STATE)
    actions, replies = [], []

    def sent(request):
        if request.url == endpoint:
            actions.append(request.post_data_json["action"])

    def received(response):
        if response.url == endpoint:
            replies.append(response)

    page.on("request", sent)
    page.on("response", received)
    try:
        assert c.call("disconnect_studio")["confirmed"] is True
        page.wait_for_selector("#mcp-open.connected", state="detached")
        assert "새 코드" in page.text_content("#mcp-message")
        assert not page.eval_on_selector("#mcp-invite", "el=>el.hidden")
        assert page.evaluate(STATE) == before
        assert replies and all(r.status == 200 for r in replies), [r.status for r in replies]
        assert replies[-1].json() == {"closed": True, "reason": "disconnected"}
        # The final poll may already have started before the listeners were added.
        assert replies[-1].request.post_data_json["action"] == "poll"
        assert set(actions) <= {"poll"}, actions
    finally:
        page.remove_listener("request", sent)
        page.remove_listener("response", received)

    # Independent HTTP controls through the isolated test context, outside the
    # tab's network log. A receipt must not authorize any further proposal.
    headers = {"Origin": origin, "Sec-Fetch-Site": "same-origin", "Content-Type": "application/json"}
    key = replies[-1].request.post_data_json["key"]
    for action in ("claim", "finish"):
        assert page.request.post(endpoint, headers=headers, data=dict(action=action, key=key)).status == 409
    unknown = dict(action="poll", key=uuid.uuid4().hex[:24])
    assert page.request.post(endpoint, headers=headers, data=unknown).status == 409
    assert page.request.post(endpoint, headers={**headers, "Origin": "null"}, data=unknown).status == 403
    print("Normal disconnect acknowledged with no tab close or HTTP error; invalid room and permissions rejected")


def replacement_run(page, c, saved):
    """Reuse the private QA document. Never edit the input or the real profile."""
    assert Path(saved["path"]).parent == c.out / "Pixel-Studio-MCP"
    fixture = json.loads(Path(saved["path"]).read_bytes())
    fixture["name"] = "Fractional replacement"
    fixture["cues"][0]["delay"] = .25
    path = Path(saved["path"]).with_name("vfx-" + str(uuid.uuid4()) + ".guided.json")
    with path.open("x", encoding="utf8") as f:
        json.dump(fixture, f, ensure_ascii=False)
    candidate = c.call("read_vfx", source=path.name)["work"]
    base = c.call("read_vfx", source="studio")["work"]
    old = page.evaluate(STATE)
    previous = page.evaluate(BACKUP)
    c.call("compare_studio", base=base, choices=[dict(work=base, mode="patch"),
           dict(work=candidate, mode="version")])
    page.click("#mcp-grid>div:nth-child(2) button:enabled")
    page.wait_for_selector("#mcp-apply:enabled")
    assert page.inner_text("#mcp-adjust span") == "7.5"
    for step, expected in [(1, "8.5"), (-1, "7.5"), (1, "8.5")]:
        page.click(f"#mcp-adjust [data-step='{step}']")
        page.wait_for_selector("#mcp-apply:enabled")
        assert page.inner_text("#mcp-adjust span") == expected
    page.route("**/api/mcp", lambda route: route.abort(), times=1)
    page.wait_for_selector("#mcp-retry:visible")
    assert not page.is_visible("#mcp-apply") and page.evaluate(STATE) == old
    page.click("#mcp-retry")
    page.wait_for_selector("#mcp-apply:enabled")
    assert page.inner_text("#mcp-adjust span") == "8.5"
    assert "2안" in page.inner_text("#mcp-version")
    assert "F8.5" in page.inner_text("#mcp-proposal ol")
    assert page.evaluate(STATE) == old and page.evaluate(BACKUP) == previous
    page.screenshot(path=c.out / "restored-adjustment.png")
    page.once("dialog", lambda d: d.accept())
    page.click("#mcp-apply")
    page.wait_for_selector("#mcp-proposal", state="hidden")
    new = page.evaluate(STATE)
    assert new[1] == old[1]+1 and json.loads(new[2]) == new[0]
    assert new[0]["name"] == fixture["name"] and abs(new[0]["cues"][0]["delay"]*30 - 8.5) < 1e-6
    assert page.evaluate(BACKUP) == old[0]
    page.click("#mcp-hide")
    page.click("#undo")
    assert page.evaluate(STATE)[0] == old[0]
    page.click("#redo")
    assert page.evaluate(STATE)[0] == new[0]
    assert c.call("read_vfx", source="studio")["layers"][0]["start"] == 8.5
    page.click("#mcp-open")


def comparison_run(browser, origin, c, plans):
    context = browser.new_context(viewport={"width": 1280, "height": 720})
    errors = []
    context.on("weberror", lambda e: errors.append(str(e.error)))
    page = context.new_page()
    page.set_default_timeout(15000)
    page.goto(origin + "/pages/easy.html?layers=1")
    page.wait_for_function(READY)
    page.click("#mcp-open")
    for status, body, expected in [(404, "unknown", "지원하지 않는"), (403, "no", "거부"),
                                   (500, "fail", "오류가 발생"), (200, "{}", "응답 형식")]:
        page.route("**/api/mcp", lambda route: route.fulfill(status=status, body=body), times=1)
        page.click("#mcp-check")
        page.wait_for_function("s=>document.querySelector('#mcp-message').textContent.includes(s)", arg=expected)
    page.click("#mcp-check")
    page.wait_for_function("()=>document.querySelector('#mcp-message').textContent.includes('1.2.0')")
    page.click("#mcp-invite")
    page.wait_for_selector("#mcp-code:visible")
    c.call("connect_studio", code=page.input_value("#mcp-code"))
    base = c.call("read_vfx", source="studio")["work"]
    assert c.call("diagnose_mcp")["studio"]["compare"]
    old = page.evaluate(STATE)
    choices = [dict(work=w, mode="append", label=str(i+1)) for i, w in enumerate(plans)]
    c.call("compare_studio", base=base, choices=choices[:1], fail=True)
    c.call("compare_studio", base=base, choices=choices[:1]*2, fail=True)
    for apply in (False, True):
        proposal = c.call("compare_studio", base=base, choices=choices)
        page.wait_for_selector("#mcp-grid button:enabled")
        assert not page.is_visible("#mcp-apply") and page.evaluate(STATE) == old
        c.call("compare_studio", base=base, choices=choices, fail=True)
        page.click("#mcp-playback button:first-child")
        page.wait_for_function("""()=>{
          const frames=Array.from(document.querySelectorAll('#mcp-grid canvas'), c=>+c.dataset.frame);
          return frames[0]>0 && frames[0]<6 && frames[1]===frames[0]+2 && frames[2]===frames[0]+4;
        }""")
        page.click("#mcp-playback button:nth-child(2)")
        page.wait_for_function("()=>document.querySelector('#mcp-grid canvas').dataset.frame==='6'")
        page.screenshot(path=c.out / "three.png")
        page.click("#mcp-grid>div:nth-child(2) button")
        page.wait_for_selector("#mcp-apply:enabled")
        beat_line = "기준 시점 없음 → 발사 F0 · 충돌 F8"
        assert " ".join(page.inner_text("#mcp-proposal ol li:first-child").split()) == beat_line
        page.click("#mcp-adjust [data-step='1']")
        page.wait_for_selector("#mcp-apply:enabled")
        assert "시작 (F) 8 → 9" in " ".join(page.inner_text("#mcp-proposal ol").split())
        assert " ".join(page.inner_text("#mcp-proposal ol li:first-child").split()) == beat_line
        if not apply:
            page.screenshot(path=c.out / "append-beats.png")
        assert page.evaluate(STATE) == old
        if not apply:
            page.click("#mcp-back")
            page.wait_for_selector("#mcp-grid button:enabled")
            page.click("#mcp-cancel")
            page.wait_for_selector("#mcp-choices", state="hidden")
            assert page.evaluate(STATE) == old
            # Drop only the next poll, preserving the current pairing.
            page.route("**/api/mcp", lambda route: route.abort(), times=1)
            page.wait_for_selector("#mcp-retry:visible")
            page.click("#mcp-retry")
            page.wait_for_selector("#mcp-open.connected")
            assert c.call("read_vfx", source="studio")["revision"] == c.call("read_vfx", source=base)["revision"]
        else:
            page.click("#mcp-apply")
            page.wait_for_selector("#mcp-proposal", state="hidden")
            last = c.call("studio_status")["last"]
            assert last == dict(id=proposal["id"], status="applied", choice=1, adjusted=True)
    doc = c.call("read_vfx", source="studio")
    assert page.evaluate("vfxEasy.document.beats") == {"launch": 0, "hit": 8 / 30}
    assert doc["layers"][0]["start"] == 9 and doc["layers"][2]["settings"]["motion"] == "ice.spray"
    assert c.call("read_vfx", source=plans[1])["layers"][0]["start"] == 8
    c.call("compare_studio", base=base, choices=choices, fail=True)
    saved = c.call("save_version", work=doc["work"], confirmSave=True)
    reopened = c.call("read_vfx", source=saved["source"])
    assert reopened["layers"] == doc["layers"]
    c.call("compare_studio", base=doc["work"], choices=[dict(work=doc["work"], mode="patch"),
           dict(work=plans[2], mode="version")])
    page.wait_for_selector("#mcp-grid button:enabled")
    assert page.is_disabled("#mcp-grid>div:first-child button")
    page.click("#mcp-grid button:enabled")
    page.once("dialog", lambda d: d.dismiss())
    unchanged = page.evaluate(STATE), page.evaluate(BACKUP)
    page.click("#mcp-apply")
    assert page.is_visible("#mcp-proposal")
    assert (page.evaluate(STATE), page.evaluate(BACKUP)) == unchanged
    page.click("#mcp-hide")
    page.click("#undo")
    page.wait_for_function("()=>document.querySelector('#mcp-decision').hidden")
    assert page.evaluate(STATE)[0] == old[0]
    page.click("#redo")
    assert c.call("read_vfx", source="studio")["layers"] == doc["layers"]
    replacement_run(page, c, saved)
    check_disconnect(page, origin, c)
    c.call("combat_vfx", entries=[dict(work=doc["work"])], fail=True)
    previous = page.evaluate(BACKUP)
    page.reload()
    page.wait_for_function(READY)
    assert page.evaluate("vfxEasy.document.name") == "Fractional replacement"
    replaced = page.evaluate(STATE)[0]
    page.click("details.more > summary")
    page.once("dialog", lambda d: d.accept())
    page.click("#restore-backup")
    assert page.evaluate(STATE)[0] == previous
    if page.is_visible("details.more[open] > summary"):
        page.click("details.more[open] > summary")
    page.click("#mcp-open")
    page.click("#mcp-invite")
    page.wait_for_selector("#mcp-code:visible")
    c.call("connect_studio", code=page.input_value("#mcp-code"))
    base = c.call("read_vfx", source="studio")["work"]
    c.call("compare_studio", base=base, choices=[dict(work=base, mode="patch"),
           dict(work=plans[2], mode="version")])
    page.click("#mcp-grid>div:nth-child(2) button:enabled")
    page.wait_for_selector("#mcp-apply:enabled")
    # Fail only the write of the current draft after the backup was written.
    page.evaluate("doc=>localStorage.setItem('pixel-vfx-studio.layers.v1.previous',JSON.stringify(doc))", replaced)
    unchanged = page.evaluate(STATE), page.evaluate(BACKUP)
    assert unchanged[0][0] != unchanged[1]
    page.evaluate("""()=>{
      const real=Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,value){
        if(key==='pixel-vfx-studio.layers.v1'){
          Storage.prototype.setItem=real;
          throw new DOMException('QA','QuotaExceededError');
        }
        return real.call(this,key,value);
      };
    }""")
    page.once("dialog", lambda d: d.accept())
    page.click("#mcp-apply")
    page.wait_for_function("()=>document.querySelector('#mcp-message').textContent.includes('저장 공간')")
    assert (page.evaluate(STATE), page.evaluate(BACKUP)) == unchanged
    page.click("#mcp-invite:enabled")
    page.wait_for_selector("#mcp-code:visible")
    assert not c.call("studio_status")["connected"]
    c.call("connect_studio", code=page.input_value("#mcp-code"))
    detached = c.call("read_vfx", source="studio")["work"]
    dropped = []

    def drop_close(route):
        if route.request.post_data_json["action"] == "close":
            dropped.append(True)
            route.abort()
        else:
            route.continue_()

    page.route("**/api/mcp", drop_close)
    page.click("#mcp-close")
    page.wait_for_function("()=>document.querySelector('#mcp-message').textContent.includes('중계 해제 미확인')")
    assert len(dropped) == 2
    assert page.evaluate(STATE)[0] == previous
    files = set((c.out / "Pixel-Studio-MCP").iterdir())
    c.call("save_version", work=detached, confirmSave=True, fail=True)
    assert set((c.out / "Pixel-Studio-MCP").iterdir()) == files
    assert c.call("disconnect_studio")["confirmed"] is True
    context.close()
    assert not errors, errors
    print("Diagnostics, combat comparison, retry, pick, adjustment, cancellation and undo OK")


def browser_run(browser, origin, c, fixture, version, generated):
    context = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
    errors = []
    context.on("weberror", lambda e: errors.append(str(e.error)))

    def open_page(file=None):
        page = context.new_page()
        page.set_default_timeout(12000)
        page.on("dialog", lambda d: d.accept())
        page.goto(origin + "/pages/easy.html?layers=1")
        page.wait_for_function(READY)
        if file:
            page.set_input_files("#document-file", file)
            page.wait_for_function("id=>vfxEasy.document.id===id", arg=json.loads(file.read_bytes())["id"])
            page.wait_for_function(READY)
        return page

    def connect(page):
        page.click("#mcp-open")
        page.click("#mcp-invite")
        page.wait_for_selector("#mcp-code:visible")
        code = page.input_value("#mcp-code")
        c.call("connect_studio", code=code)
        page.wait_for_selector("#mcp-open.connected")
        page.click("#mcp-hide")
        return code

    def offer(page, base, work, mode="patch"):
        args = dict(base=base, work=work, mode=mode)
        c.call("propose_studio", **args)
        page.wait_for_selector("#mcp-apply:enabled")
        c.call("propose_studio", **args, fail=True)

    first = open_page(fixture)
    second = open_page()
    code = connect(first)
    base = c.call("read_vfx", source="studio")["work"]
    c.call("connect_studio", code=code, fail=True)
    work = c.call("edit_vfx", work=base, changes=[{"beat": "hit", "frame": 45}])["work"]
    old = first.evaluate(STATE)
    offer(first, base, work)
    assert first.evaluate(STATE) == old and not second.is_visible("#mcp-proposal")
    first.click("#mcp-compare")
    first.wait_for_function("()=>document.querySelector('#mcp-version').textContent==='현재 작업'")
    assert first.is_disabled("#mcp-apply")
    first.click("#mcp-compare")
    first.wait_for_selector("#mcp-apply:enabled")
    first.screenshot(path=c.out / "studio.png")
    first.click("#mcp-cancel")
    first.wait_for_selector("#mcp-proposal", state="hidden")
    assert first.evaluate(STATE) == old
    offer(first, base, work)
    first.click("#mcp-apply")
    first.wait_for_selector("#mcp-proposal", state="hidden")
    now = first.evaluate(STATE)
    moved(old[0], now[0])
    assert now[1] == old[1] + 1 and json.loads(now[2]) == now[0]
    first.click("#mcp-hide")
    first.click("#undo")
    assert first.evaluate(STATE)[0] == old[0]
    first.click("#redo")
    assert first.evaluate(STATE)[0] == now[0]
    current = c.call("read_vfx", source="studio")
    assert current["beats"]["hit"] == 45
    c.call("propose_studio", base=base, work=work, mode="patch", fail=True)
    next_work = c.call("edit_vfx", work=current["work"], changes=[{"id": "cue-7", "x": 86}])["work"]
    offer(first, current["work"], next_work)
    first.click("#mcp-hide")
    first.click("#undo")
    first.wait_for_function("()=>document.querySelector('#mcp-proposal').hidden")
    assert first.evaluate(STATE)[0] == old[0]
    check_disconnect(first, origin, c)
    c.call("connect_studio", code=code, fail=True)
    c.call("read_vfx", source=next_work, fail=True)
    first.close()
    second.close()
    reopened = open_page(version)
    assert reopened.evaluate("vfxEasy.document") == json.loads(version.read_bytes())
    reopened.close()
    context.close()
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    blank = open_page()
    connect(blank)
    base = c.call("read_vfx", source="studio")["work"]
    offer(blank, base, generated, "append")
    blank.click("#mcp-close")
    for _ in range(15):
        if not c.call("studio_status")["connected"]:
            break
        time.sleep(.1)
    assert not c.call("studio_status")["connected"]
    assert blank.evaluate(STATE)[0]["cues"] == []
    context.close()
    assert not errors, errors
    print("Tab pairing, cancel, apply, history, stale offers and disconnect OK")


if __name__ == "__main__":
    args = argparse.ArgumentParser()
    args.add_argument("--live", action="store_true")
    mode = args.add_mutually_exclusive_group()
    mode.add_argument("--compare", action="store_true", help="Only the 1.2 diagnostics, combat and candidate cases")
    mode.add_argument("--boundaries", action="store_true", help="Copy boundaries, delayed approvals and temporary IDs")
    args.add_argument("--port", type=int, default=4183, choices=[4183, 4184])
    opts = args.parse_args()
    folder = Path(tempfile.mkdtemp(prefix="pixel-mcp-qa-"))
    print("Evidence:", folder, flush=True)
    files = folder / "Pixel-Studio-MCP"
    files.mkdir()
    env = {k: v for k, v in os.environ.items() if k.upper() in {"PATH", "SYSTEMROOT", "TEMP", "TMP", "WINDIR"}}
    env.update(HOME=str(folder), USERPROFILE=str(folder))
    home = subprocess.check_output([NODE, "-p", "require('node:os').homedir()"], env=env).decode().strip()
    assert Path(home) == folder, "Refusing to save outside isolated home"
    with client(folder, env) as peer:
        if opts.boundaries:
            import mcp_boundaries as checks
            fixture, handles = checks.handles(peer, files)
            original_bytes = fixture.read_bytes()
        elif opts.compare:
            plans = battle_cases(peer)
        else:
            fixture = create_fixture(peer, files)
            original_bytes = fixture.read_bytes()
            version = versions(peer, fixture)
            generated = feedback(peer)
        if opts.live:
            chrome = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")
            if chrome.is_file():
                os.environ.setdefault("CHROMIUM_PATH", str(chrome))
            with server(folder, env, opts.port) as origin, chromium() as browser:
                if opts.boundaries:
                    checks.browser_cases(browser, origin, peer, fixture, ROOT, READY, STATE)
                elif opts.compare:
                    comparison_run(browser, origin, peer, plans)
                else:
                    browser_run(browser, origin, peer, fixture, version, generated)
    if opts.boundaries:
        with client(folder, env) as restarted:
            checks.after_restart(restarted, fixture, handles)
    if not opts.compare:
        assert fixture.read_bytes() == original_bytes
        print("Generated fixture unchanged")
