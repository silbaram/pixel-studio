"""Shared by the playback checks: note every picture that reaches the canvas of the editor, and compare the canvas with a fresh worker."""
import json
from pathlib import Path
from old_saves import OLD, versions
from smoke_masses_checks import doc, open_page

version = "#inspector .edition-control select"
# Note the time of every picture where it is put on the canvas, and which one is there at each refresh of the screen.
watch = """()=>{
  const asked=new Map(),seen=new WeakSet(),send=Worker.prototype.postMessage,put=CanvasRenderingContext2D.prototype.putImageData;
  let answer=null;
  window.plays={drawn:[],shown:[],refreshes:[]};
  // `pause=[after,long]` stops the screen once, as a new browser does on its own:
  // no refresh for `long` ms, `after` ms after the first picture of a playback.
  // Everything else goes on.
  const next=window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame=run=>next(function again(now){
    const first=plays.drawn[window.laps?.[0]?.from]?.at(-1),[after,long]=window.pause??[0,0],since=performance.now()-first;
    if(since>=after&&since<after+long)next(again);
    else run(now);
  });
  // The picture that is on the canvas at each refresh stays on the screen until the next
  // one. Each refresh has its own time. This code runs somewhat later, when the page gets
  // to it: up to 12 ms in a new browser, although the screen kept its pace.
  requestAnimationFrame(function look(refresh){
    plays.refreshes.push([refresh,plays.drawn.length-1,performance.now()]);
    requestAnimationFrame(look);
  });
  Worker.prototype.postMessage=function(m,...rest){
    if(m.type==='scenario'&&m.options.pickRegions){
      if(!seen.has(this)){
        const receive=this.onmessage;
        const take=e=>{
          answer=asked.get(e.data.id)??null;
          asked.delete(e.data.id);
          if(answer)answer.push(performance.now());
          return receive.call(this,e);
        };
        // `slow` stands for a worker that is still loading, on any computer. Like a
        // real worker it answers in order, also after the delay is taken away.
        const late=[];
        let due=0;
        this.onmessage=e=>{
          const now=performance.now(),wait=Math.max(window.slow??0,late.length?due-now:0);
          if(!wait&&!late.length)return take(e);
          due=now+wait;
          late.push(e);
          setTimeout(()=>take(late.shift()),wait);
        };
        seen.add(this);
      }
      asked.set(m.id,[m.time,performance.now()]);
    }
    return send.call(this,m,...rest);
  };
  CanvasRenderingContext2D.prototype.putImageData=function(...args){
    put.apply(this,args);
    if(this.canvas.id==='easy-canvas'&&answer)plays.drawn.push([...answer,performance.now()]);
    answer=null;
  };
}"""
# The canvas against a worker that has drawn nothing else: the work in the editor, or the one that is given.
current = """async work=>{
  const {createRenderClient}=await import('/src/core/worker-client.js'),{compileGuidedDocument}=await import('/src/core/guided-authoring.js');
  const canvas=document.querySelector('#easy-canvas'),{recipe,scenario}=compileGuidedDocument(work??vfxEasy.document),client=createRenderClient();
  const {rgba}=await client.renderScenario(recipe,scenario.id,vfxEasy.time,{width:canvas.width,height:canvas.height,pass:'composite',background:document.querySelector('#background').value,pickRegions:true});
  client.dispose();
  const now=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
  return rgba.reduce((n,v,i)=>n+(v!==now[i]),0);
}"""


def missing(times):
    drawn = {int(t*30+1e-6) for t in times}
    return [n for n in range(108) if n not in drawn]


def works(browser, base, target):
    """The dust alone and the complete dirt explosion as the comparison page saves them, each in the original and in the new drawing."""
    page = open_page(browser)
    page.goto(base+"/tools/shot-dirt/dirt-explosion.html?seed=3&frame=9")
    page.wait_for_selector("main[data-counted]")
    found = {}
    for kind in ("dust", "whole"):
        with page.expect_download() as download:
            page.click(f'[data-review="{kind}/candidate"]')
        file = Path(target)/(kind+".json")
        download.value.save_as(file)
        work = json.loads(file.read_text(encoding="utf-8"))
        plain = json.loads(json.dumps(work))
        del plain["cues"][0]["options"]["edition"]
        found[kind] = plain, work
    page.close()
    return found


saved = "pixel-vfx-studio.layers.v1"
# Runs in the task after the editor is there, long before its worker has loaded.
# `laps` notes when a playback starts and what the clock says until its first picture.
early = """([act,text,repeat,slow,pause])=>{
  const {port1,port2}=new MessageChannel(),laps=window.laps=[];
  window.slow=slow;
  window.pause=pause;
  let was=false,last=0;
  const look=()=>{
    const {playing,time}=vfxEasy;
    if(playing&&(!was||time+.5<last))laps.push({from:plays.drawn.length,at:performance.now(),waited:[]});
    const lap=laps.at(-1);
    if(playing&&lap&&plays.drawn.length===lap.from)lap.waited.push(time);
    if(was&&!playing&&lap)lap.end=performance.now();
    was=playing;last=time;
    requestAnimationFrame(look);
  };
  window.openWork=(text,name='work.json')=>{
    const files=new DataTransfer(),input=document.querySelector('#document-file');
    files.items.add(new File([text],name));
    input.files=files.files;
    input.dispatchEvent(new Event('change',{bubbles:true}));
  };
  port1.onmessage=()=>{
    if(!window.vfxEasy)return port2.postMessage(0);
    port1.close();
    document.querySelector('#loop').checked=repeat;
    act==='open'?openWork(text):document.querySelector('#play').click();
    look();
  };
  port2.postMessage(0);
}"""


def start(browser, base, act, text="", repeat=False, slow=0, pause=None, address="/pages/easy.html?layers=1", keep=None):
    page = open_page(browser)
    if keep:
        page.goto(base+address)
        page.wait_for_function("!!window.vfxEasy")
        page.evaluate("([key,text])=>localStorage.setItem(key,text)", [saved, keep])
    page.add_init_script(f"({watch})()")
    page.add_init_script(f"({early})({json.dumps([act, text, repeat, slow, pause])})")
    page.goto(base+address)
    return page


def finish(page):
    page.evaluate("localStorage.clear()")
    page.close()


def interrupted(waiting, work, other):
    """`waiting` opens a work and returns while its clock waits. What is done meanwhile counts, and no picture of before comes back.
    `other` is `work` as it was saved before there were versions, which is the only way to the original."""
    edition = work["cues"][0]["options"]["edition"]
    assert "edition" not in other["cues"][0]["options"]
    seek = "at=>{const s=document.querySelector('#seek');s.value=at;s.dispatchEvent(new Event('input'))}"

    def settled(page, what, playing=False, time=None):
        page.wait_for_timeout(900)
        page.evaluate("()=>{window.slow=0;window.pause=null}")
        page.wait_for_timeout(250)
        assert page.evaluate("vfxEasy.playing") == playing, what
        if playing:
            page.click("#play")
            page.wait_for_timeout(200)
        assert time is None or abs(page.evaluate("vfxEasy.time")-time) < 1e-9, what
        assert page.evaluate(current) == 0, what

    def again(page, what):
        # Played by hand afterwards, from the start.
        page.evaluate("()=>{plays.drawn.length=laps.length=0}")
        page.click("#play")
        page.wait_for_function("plays.drawn.length>5")
        assert page.evaluate("plays.drawn[0][0]===0&&vfxEasy.playing"), what
        page.click("#play")
        page.wait_for_timeout(200)
        assert page.evaluate(current) == 0, what

    page = waiting(work)
    held = page.evaluate("()=>{document.querySelector('#play').click();return vfxEasy.time}")
    settled(page, "stopped", time=held)
    again(page, "stopped")
    finish(page)

    page = waiting(work)
    page.evaluate(seek, 1.2)
    settled(page, "seek", time=1.2)
    again(page, "seek")
    finish(page)

    # The old save gets the version, and undo gives it back its drawing.
    page = waiting(other)
    page.select_option(version, edition)
    assert doc(page) == work and OLD not in versions(page.locator(version))
    settled(page, "version chosen")
    assert page.evaluate(current, other) > 0
    page.click("#undo")
    page.wait_for_timeout(200)
    assert doc(page) == other and versions(page.locator(version))[0] == OLD and page.evaluate(current) == 0
    finish(page)

    # With the version there is no way back to the original in the list. It comes with the old save, in the place of this work.
    page = waiting(work)
    assert OLD not in versions(page.locator(version))
    page.evaluate("text=>openWork(text)", json.dumps(other))
    page.wait_for_function("()=>vfxEasy.document.cues[0]&&!vfxEasy.document.cues[0].options.edition")
    settled(page, "replaced")
    assert doc(page) == other and page.evaluate(current, work) > 0
    again(page, "replaced")
    page.click("#undo")
    page.wait_for_timeout(200)
    assert doc(page) == work and page.evaluate(current) == 0
    finish(page)

    # A new seed plays on, from the first picture that has it.
    page = waiting(work)
    held, before = page.evaluate("""()=>{
      const find=s=>document.querySelector(s),now=[vfxEasy.time,plays.drawn.length];
      find('#vfx-seed-toggle').click();
      find('#vfx-seed').value='40';
      find('#vfx-seed-apply').click();
      return now;
    }""")
    page.wait_for_function("n=>plays.drawn.length>n", arg=before)
    assert page.evaluate("n=>plays.drawn[n][0]", before) == held
    settled(page, "seed", playing=True)
    assert doc(page)["cues"][0]["options"]["seed"] == 40
    finish(page)
