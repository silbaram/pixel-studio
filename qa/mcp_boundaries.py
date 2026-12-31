"""Helpers for mcp-revisions.py --boundaries. Synthetic data only."""
import json
import subprocess
import uuid


def rejected(peer, tool, expected, **args):
    errors = peer.call(tool, fail=True, **args)["problems"]
    assert expected in errors[0], (tool, expected)


def handles(peer, files):
    plan = dict(title="Boundary A", launch=dict(frame=0, x=0, y=0), hit=dict(frame=4, x=0, y=0),
                layers=[dict(id="glow", material="part-glow", when="hit", place="hit", frames=12),
                        dict(id="wave", material="part-wave", when="hit", place="hit", frames=16)])
    source = peer.call("save_guided", plan=plan, confirmSave=True)["source"]
    fixture = files / source
    assert fixture.parent == files and fixture.is_file()
    ids = [peer.call("read_vfx", source=source)["work"] for _ in range(32)]
    assert peer.call("read_vfx", source=ids[0])["work"] == ids[0]
    fresh = peer.call("read_vfx", source=source)["work"]
    rejected(peer, "read_vfx", "work 또는 review ID가 만료", source=ids[0])
    assert peer.call("read_vfx", source=ids[1])["work"] == ids[1]
    review = peer.call("review_vfx", work=fresh, start=4, count=1)["review"]
    rejected(peer, "read_vfx", "refine_vfx", source=review)
    rejected(peer, "read_vfx", "파일명", source="../"+source)
    print("FIFO work eviction, review type and filename restrictions OK")
    return fixture, (fresh, review)


def after_restart(peer, fixture, handles):
    work, review = handles
    rejected(peer, "read_vfx", "work 또는 review ID가 만료", source=work)
    rejected(peer, "read_vfx", "work 또는 review ID가 만료", source=review)
    rejected(peer, "refine_vfx", "review ID가 만료", review=review, reason="QA", changes=[{"id": "cue-1", "x": 1}])
    assert peer.call("read_vfx", source=fixture.name)["name"] == "Boundary A"
    print("New process rejects old handles and reads the exact original basename")


def reorder(value):
    if isinstance(value, dict):
        return {k: reorder(v) for k, v in reversed(list(value.items()))}
    if isinstance(value, list):
        return [reorder(v) for v in value]
    return value


def browser_cases(browser, origin, peer, fixture, root, ready, state):
    ctx = browser.new_context(viewport={"width": 1280, "height": 720})
    errors = []
    ctx.on("weberror", lambda e: errors.append(str(e.error)))
    page = ctx.new_page()
    page.set_default_timeout(12000)
    url = origin + "/pages/easy.html?layers=1"

    def connect():
        if not page.is_visible("#mcp-panel"):
            page.click("#mcp-open")
        page.click("#mcp-invite:enabled")
        page.wait_for_selector("#mcp-code:visible")
        peer.call("connect_studio", code=page.input_value("#mcp-code"))
        return peer.call("read_vfx", source="studio")["work"]

    # Substitute just the historical module in this private tab. Never
    # change the checkout or reload a user's tab.
    legacy = subprocess.check_output(["git", "show", "f40821c65e01585d33a2136ac1183d01f00695e9:studio/mcp/panel.js"],
                                     cwd=root).decode("utf8")
    page.route("**/studio/mcp/panel.js", lambda r: r.fulfill(content_type="text/javascript", body=legacy), times=1)
    page.goto(url)
    page.wait_for_function(ready)
    assert page.locator("#mcp-check").count() == 0
    connect()
    before = page.evaluate(state)
    assert peer.call("disconnect_studio")["confirmed"]
    page.wait_for_selector("#mcp-open.connected", state="detached", timeout=4000)
    assert "새 코드" in page.inner_text("#mcp-message") and page.evaluate(state) == before
    page.close()
    print("Legacy tab disconnects before the receipt timeout")

    page = ctx.new_page()
    page.set_default_timeout(12000)
    page.goto(url)
    page.wait_for_function(ready)

    def load(path, accept=True):
        page.once("dialog", lambda dialog: dialog.accept() if accept else dialog.dismiss())
        with page.expect_event("dialog"):
            page.set_input_files("#document-file", path)

    def write(doc):
        path = fixture.with_name("vfx-" + str(uuid.uuid4()) + ".guided.json")
        with path.open("x", encoding="utf8") as f:
            json.dump(doc, f, ensure_ascii=False)
        return path

    load(fixture)
    page.wait_for_function("()=>vfxEasy.document.name==='Boundary A'")
    base = connect()
    current = page.evaluate(state)
    other = write(dict(current[0], name="Boundary B"))
    shared = []

    def watch(req):
        if req.url == origin+"/api/mcp" and req.post_data_json.get("doc", {}).get("name") == "Boundary B":
            shared.append(True)

    page.on("request", watch)
    load(other, False)
    assert page.evaluate(state) == current
    assert peer.call("read_vfx", source="studio")["name"] == "Boundary A"
    # Failure after confirmation, before the working copy can be changed.
    page.evaluate("""()=>{
        const real=Storage.prototype.setItem;
        Storage.prototype.setItem=function(k,v){
          if(k==='pixel-vfx-studio.layers.v1'){
            Storage.prototype.setItem=real;
            throw new DOMException('QA','QuotaExceededError');
          }
          return real.call(this,k,v);
        };
    }""")
    load(other)
    assert peer.call("read_vfx", source="studio")["name"] == "Boundary A"
    assert page.evaluate(state) == current
    load(other)
    page.wait_for_function("()=>vfxEasy.document.name==='Boundary B'")
    page.wait_for_selector("#mcp-invite:enabled")
    assert not peer.call("studio_status")["connected"] and not shared
    page.remove_listener("request", watch)
    assert page.evaluate("vfxEasy.document.id") == current[0]["id"]
    peer.call("read_vfx", source=base, fail=True)
    connect()
    page.click("#mcp-hide")
    page.click("#undo")
    page.wait_for_function("()=>!document.querySelector('#mcp-invite').disabled")
    assert not peer.call("studio_status")["connected"]
    assert page.evaluate(state)[0] == current[0]
    print("Cancelled/failed imports retain the room; same-ID import and crossing undo revoke it")

    base = connect()
    original = page.evaluate(state)[0]
    same = peer.call("read_vfx", source=write(reorder(original)).name)["work"]
    reverse = peer.call("read_vfx", source=write(dict(original, cues=original["cues"][::-1])).name)["work"]
    rejected(peer, "compare_studio", "중복", base=base,
             choices=[dict(work=base, mode="patch"), dict(work=same, mode="version")])
    variants = peer.call("compare_studio", base=base,
                         choices=[dict(work=same, mode="version"), dict(work=reverse, mode="version")])
    assert [c["current"] for c in variants["choices"]] == [True, False]
    page.wait_for_selector("#mcp-grid>div:nth-child(2) button:enabled")
    assert page.is_disabled("#mcp-grid>div:first-child button")
    page.click("#mcp-cancel")
    page.wait_for_selector("#mcp-choices", state="hidden")
    print("Object member permutations deduplicated; layer order retained")

    for gate in ("before-claim", "claim", "authorize", "finish"):
        work = peer.call("edit_vfx", work=base, changes=[dict(id="cue-1", x=13)])["work"]
        peer.call("propose_studio", base=base, work=work, mode="patch")
        page.wait_for_selector("#mcp-apply:enabled")
        before = page.evaluate(state)
        # Pause before dispatch or after the real relay accepted an action.
        page.evaluate("""action=>{
          const original=window.fetch;
          window.releaseQA=null;
          window.fetch=async(input,options)=>{
            if(action==='before-claim'&&input==='/api/mcp'&&JSON.parse(options.body).action==='claim'){
              window.fetch=original;
              await new Promise(resolve=>window.releaseQA=resolve);
            }
            const reply=await original.call(window,input,options);
            if(input==='/api/mcp'&&JSON.parse(options.body).action===action&&reply.ok){
              window.fetch=original;
              await new Promise(resolve=>window.releaseQA=resolve);
            }
            return reply;
          };
        }""", gate)
        page.click("#mcp-apply")
        page.wait_for_function("()=>!!window.releaseQA")
        if gate == "finish":
            applied = page.evaluate(state)
            assert applied[1] == before[1]+1 and applied[0]["cues"][0]["offsetX"] == 13
            page.click("#mcp-close")
            page.wait_for_selector("#mcp-invite:enabled")
            assert not peer.call("studio_status")["connected"]
            base = connect()
            page.evaluate("()=>window.releaseQA()")
            assert peer.call("read_vfx", source="studio")["layers"][0]["x"] == 13
            assert not peer.call("studio_status").get("last")
            assert page.evaluate(state) == applied
            continue
        result = peer.call("disconnect_studio")
        assert result["confirmed"] and bool(result.get("applyInFlight")) == (gate == "authorize")
        if gate == "authorize":
            page.wait_for_timeout(1650)
        page.evaluate("()=>window.releaseQA()")
        page.wait_for_selector("#mcp-open.connected", state="detached")
        assert page.evaluate(state) == before
        base = connect()
        assert not peer.call("studio_status").get("last")
    assert peer.call("disconnect_studio")["confirmed"]
    page.wait_for_selector("#mcp-open.connected", state="detached")
    ctx.close()
    assert not errors, errors
    print("Close after claim and expired final permission cannot apply or finish in a new room")
