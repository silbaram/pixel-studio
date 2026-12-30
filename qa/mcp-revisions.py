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
        assert len(set(names)) == 14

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
    c.call("disconnect_studio")
    first.wait_for_selector("#mcp-open.connected", state="detached")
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
        fixture = create_fixture(peer, files)
        original_bytes = fixture.read_bytes()
        version = versions(peer, fixture)
        generated = feedback(peer)
        if opts.live:
            chrome = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")
            if chrome.is_file():
                os.environ.setdefault("CHROMIUM_PATH", str(chrome))
            with server(folder, env, opts.port) as origin, chromium() as browser:
                browser_run(browser, origin, peer, fixture, version, generated)
    assert fixture.read_bytes() == original_bytes
    print("Generated fixture unchanged")
