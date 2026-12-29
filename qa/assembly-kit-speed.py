"""How the trial page of tools/assembly-kit plays at 30 frames a second, one after the other and each time on a new page with a new worker: the confirmed drawing alone, the assembly alone, both side by side, and the hit in a loop. `ASSEMBLY_KIT=rocket` measures one effect, `ASSEMBLY_EXAMPLE=1` the first example instead of the usual assembly, `ASSEMBLY_FILE=heavy.assembly.json` an assembly of your own.

Told apart are the time until enough pictures lie ready for the first one to move, the real time of one round against the time it should take, the pictures that were left out, and how often and how long it stood still."""
import json
import os
from pathlib import Path
from browser_tools import chromium, studio_server

examples = {"fireball": "rocket-blast", "rocket": "fireball-blast", "ground": "rocket-column"}
file = Path(os.environ["ASSEMBLY_FILE"]) if os.environ.get("ASSEMBLY_FILE") else None
effects = [json.loads(file.read_text(encoding="utf-8"))["stage"]] if file else [os.environ["ASSEMBLY_KIT"]] if os.environ.get("ASSEMBLY_KIT") else list(examples)
example = os.environ.get("ASSEMBLY_EXAMPLE") == "1"


def lap(browser, base, effect, name, query, laps=1):
    context = browser.new_context(viewport={"width": 1500, "height": 1000})
    page = context.new_page()
    # The figures are left out, so that only the effects are measured.
    page.goto(f"{base}/tools/assembly-kit/index.html?effect={effect}&example={examples[effect] if example else 'usual'}{'' if file else '&play=1'}{query}")
    if file:
        page.set_input_files("#file", file)
        page.wait_for_function("document.querySelector('#said').textContent.includes('파일을 열었습니다')")
        page.evaluate("document.querySelector('#seek').value=0;document.querySelector('#seek').dispatchEvent(new Event('input'))")
        page.evaluate("document.querySelector('#play').click()")
    page.wait_for_function("assemblyTrial.numbers.playing", timeout=30000)
    page.wait_for_function("n=>assemblyTrial.numbers.rounds>=n", arg=laps, timeout=60000, polling=100)
    s = page.evaluate("assemblyTrial.numbers")
    sides = " · ".join(f"{n} {s[k]['all']['mean']:.1f} (95% {s[k]['all']['p95']:.0f}, 최대 {s[k]['all']['max']:.0f}, 그리기만 {s[k]['draw']['mean']:.1f})" for n, k in (("확정판", "confirmed"), ("재조립판", "assembled")) if s[k]["pictures"])
    print(f"{effect:9}{name:14} 준비 {s['ready']:.0f}ms · 한 바퀴 {s['round']:.0f}ms (제 길이 {s['due']:.0f}) · 놓친 장 {s['missed']} · 멈춤 {s['waits']}번 {s['stood']:.0f}ms{' F'+', F'.join(map(str, s['where'])) if s['where'] else ''} · 한 장 ms: {sides}", flush=True)
    context.close()
    return s


with studio_server() as base, chromium() as browser:
    lost = 0
    for effect in effects:
        for name, query, laps in (("확정판만", "&side=confirmed&frame=0", 1), ("재조립판만", "&side=assembled&frame=0", 1), ("나란히", "&frame=0", 1), ("타격 반복", "&loop=hit", 4)):
            if file and name in ("확정판만", "타격 반복"):
                continue
            s = lap(browser, base, effect, name, query, laps)
            lost += s["missed"]+s["waits"]
    print("놓치거나 멈춘 장", lost)
