"""Shared page, rendering, form and download helpers."""
import io
import os
import re
import zipfile
from pathlib import Path


KEY = "pixel-vfx-studio.layers.v1"
PARENTS = re.compile(r"파이어볼|로켓|지면|fireball|rocket|\bground\b", re.I)
faults, asked = [], []
# The picture at a time. A fixed wait took the picture before for the new one where the machine was slow: the editor says when it has drawn what was asked for.
DRAWN = "await (async()=>{const end=performance.now()+20000;while(!vfxEasy.settled){if(performance.now()>end)throw new Error('not drawn');await new Promise(r=>setTimeout(r,10));}})();"
LOOK = """async at=>{if(vfxEasy.playing)document.querySelector('#play').click();const s=document.querySelector('#seek');s.value=at;s.dispatchEvent(new Event('input'));"""+DRAWN+"""
    const c=document.querySelector('#easy-canvas'),d=await crypto.subtle.digest('SHA-1',c.getContext('2d').getImageData(0,0,c.width,c.height).data);return [...new Uint8Array(d)].join();}"""
FRAMES = "()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))"
INK = """id=>{const c=document.querySelector(id),d=new Uint32Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer);let n=0;for(const v of d)if(v!==d[0])n++;return n;}"""
MATERIALS = "576종 · 모양 1,989가지"
ITEMS = "async()=>{const m=await import('/studio/materials/library-items.js');return {effects:m.finishedEffects.map(({id,title,versions,assembly,whole,parts})=>({id,title,versions,assembly,whole,parts})),kit:m.kitItems.map(({id,title,shared,motions})=>({id,title,shared,motions}))};}"


def new_page(browser, width=1440, height=960):
    context = browser.new_context(viewport={"width": width, "height": height}, accept_downloads=True, reduced_motion="reduce")
    return tab(context)


def tab(context):
    page = context.new_page()
    page.set_default_timeout(9000)
    page.on("pageerror", lambda e: faults.append(str(e)))
    # The page of the materials has a line for a copy opened without a server, which the server does not let run.
    page.on("console", lambda m: faults.append(m.text) if m.type == "error" and not re.search("favicon|materials.html", (m.location or {}).get("url", "")) else None)
    page.on("dialog", lambda d: (asked.append(d.message), d.accept()))
    return page


def start(page, base, query="", name="easy.html?layers=1"):
    page.goto(base+"/pages/"+name+query)
    page.wait_for_function("window.vfxEasy")


def doc(page):
    return page.evaluate("vfxEasy.document")


def stored(page):
    """Everything this browser keeps, as text."""
    return page.evaluate("JSON.stringify(Object.entries(localStorage).sort())")


def drawn(page):
    page.wait_for_function("()=>vfxEasy.stats?.regions.some(r=>r.id===vfxEasy.selectedId&&!r.empty)")


# A picture is taken when there is something to see: the cards in view have theirs, and an open window has drawn its preview.
# Of a list that is scrolled only the part that shows counts: a picture farther down is not fetched yet.
READY = """()=>{const seen=i=>{const r=i.getBoundingClientRect();let top=0,bottom=innerHeight;
      for(let p=i.parentElement;p;p=p.parentElement)if(getComputedStyle(p).overflowY!=='visible'){const b=p.getBoundingClientRect();top=Math.max(top,b.top);bottom=Math.min(bottom,b.bottom);}
      return r.width&&r.bottom>top&&r.top<bottom};
    const empty=document.querySelector('#sample-empty');if(document.querySelector('#sample-dialog')?.open&&!empty.hidden&&empty.textContent!=='미리보기 없음')return false;
    return [...document.images].every(i=>i.complete&&i.naturalWidth||!seen(i))}"""


def shot(page, name):
    if folder := os.getenv("LIBRARY_SHOTS"):
        Path(folder).mkdir(parents=True, exist_ok=True)
        page.wait_for_function(READY)
        page.screenshot(path=Path(folder)/(name+".png"))


def shown(page):
    return page.inner_text('#library-tabs [aria-selected="true"]'), page.inner_text("#material-total")


def set_field(page, label, value):
    """Types a value into a field of the layer panel, also into one that is folded away."""
    page.evaluate("""([label,value])=>{const i=document.querySelector('#inspector [aria-label="'+label+'"]');for(let e=i;e;e=e.parentElement)if(e.tagName==='DETAILS')e.open=true;
      i.value=value;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));}""", [label, value])


def package(page, button, folder):
    with page.expect_download(timeout=60000) as got:
        page.click(button)
    file = Path(folder)/got.value.suggested_filename
    got.value.save_as(file)
    return got.value.suggested_filename, file, zipfile.ZipFile(io.BytesIO(file.read_bytes()))
