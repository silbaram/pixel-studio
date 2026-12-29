"""How VFX 제작 plays one of the effects that can be taken apart, one measurement after the other and each on a new page: the confirmed layer, the recommended assembly and, with `ASSEMBLY_HEAVY=1`, the longest one, each in the scene and in the window for its modules. `ASSEMBLY_STAGE=rocket` measures one effect, `ASSEMBLY_FILE=heavy.assembly.json` an assembly of your own.

For the scene: the real time of one round against the time it should take, the pictures the canvas got and the longest wait between two of them. For the window: the time until it starts to move, and the pictures it left out or waited for."""
import json
import os
from pathlib import Path
from browser_tools import chromium, studio_server

own = json.loads(Path(os.environ["ASSEMBLY_FILE"]).read_text(encoding="utf-8")) if os.environ.get("ASSEMBLY_FILE") else None
stages = [own["stage"]] if own else [os.environ["ASSEMBLY_STAGE"]] if os.environ.get("ASSEMBLY_STAGE") else ["fireball", "rocket", "ground"]
kinds = [own["name"]] if own else ["확정판", "추천 조합"]+(["가장 긴 조립"] if os.environ.get("ASSEMBLY_HEAVY") else [])
HOOK = """(()=>{const put=CanvasRenderingContext2D.prototype.putImageData;window.shots=[];
CanvasRenderingContext2D.prototype.putImageData=function(...a){put.apply(this,a);if(this.canvas.id==='easy-canvas')window.shots.push(performance.now());};})()"""
MAKE = """async([stage,kind,own])=>{const l=await import('/studio/easy/layer-model.js'),e=await import('/studio/easy/easy-model.js'),m=await import('/src/effects/assembly/model.js'),k=await import('/src/effects/assembly/generated/kit.js'),g=await import('/src/core/guided-authoring.js');
const d=e.addEffect(l.createLayerDocument(),m.effectOf(stage),'impact').document,c=d.cues[0],usual=m.usualOf(stage);
if(own)c.options.seed=own.seed;
if(own||kind)m.setAssembly(c,own??(kind===1?m.recommended(stage):{...usual,name:'가장 긴 조립',slots:usual.slots.map(s=>({...s,knobs:{delay:45,...(k.MODULES.get(s.module).knobs.includes('life')?{life:1.6}:{})}}))}),c.duration);
localStorage.setItem('pixel-vfx-studio.layers.v1',g.serializeGuidedDocument(d));return Math.ceil(c.duration*30-1e-7);}"""
ROUND = """()=>new Promise(done=>{document.querySelector('#loop').checked=true;shots.length=0;document.querySelector('#play').click();
let from=null,before=-1;const f=()=>{const t=vfxEasy.time;if(from===null&&shots.length)from=shots[0];
if(t<before-1){const s=shots.filter(x=>x>=from),gaps=s.slice(1).map((x,i)=>x-s[i]).sort((a,b)=>a-b);document.querySelector('#play').click();
done({round:performance.now()-from,shown:s.length,p95:gaps[Math.floor(gaps.length*.95)],longest:gaps.at(-1)});return;}
before=t;requestAnimationFrame(f);};requestAnimationFrame(f);})"""

with studio_server() as base, chromium() as browser:
    for stage in stages:
        for kind, name in enumerate(kinds):
            page = browser.new_context(viewport={"width": 1500, "height": 950}).new_page()
            page.add_init_script(HOOK)
            page.goto(base+"/pages/easy.html?layers=1")
            page.wait_for_function("window.vfxEasy")
            frames = page.evaluate(MAKE, [stage, kind, own])
            page.reload()
            page.wait_for_function("window.vfxEasy&&vfxEasy.document.cues.length===1&&shots.length")
            s = page.evaluate(ROUND)
            page.click("#edit-assembly")
            page.wait_for_function("vfxEasy.assembly.frames>0")
            page.evaluate("()=>{const s=document.querySelector('#kit-seek');s.value=0;s.dispatchEvent(new Event('input'));window.began=performance.now();document.querySelector('#kit-play').click();}")
            page.wait_for_function("vfxEasy.assembly.playing", timeout=30000, polling=5)
            ready = page.evaluate("performance.now()-began")
            page.wait_for_function("vfxEasy.assembly.round>0", timeout=60000, polling=50)
            w = page.evaluate("vfxEasy.assembly")
            took = sorted(w["took"])
            print(f"{stage:9}{name} {frames}장 · 장면: 한 바퀴 {s['round']:.0f}ms (제 길이 {frames/30*1000:.0f}), 그림 {s['shown']}장, 간격 95% {s['p95']:.0f}ms 최대 {s['longest']:.0f}ms"
                  f" · 편집 창: 준비 {ready:.0f}ms, 한 바퀴 {w['round']:.0f}ms (제 길이 {w['due']:.0f}), 놓친 장 {w['missed']}, 멈춤 {w['waits']}번 {w['stood']:.0f}ms, 한 장 평균 {sum(took)/len(took):.1f}ms 최대 {took[-1]:.0f}ms", flush=True)
            page.context.close()
