"""Run Studio exports outside the editor. Only extract a fresh test-generated ZIP."""
import json
from pathlib import Path
from zipfile import ZipFile
from tempfile import mkdtemp
from browser_tools import chromium, studio_server


def long_session(game, data):
    # Reuse one scene and many distinct owner IDs. Nothing is reset between casts.
    session=game.context.new_cdp_session(game)
    game.evaluate("window.studioGame.reset()")
    samples=[]
    count=0
    for batch in [50,500,500]:
        game.evaluate("""({events,start,batch})=>{
          const player=window.studioGame,canvas=document.querySelector('canvas');
          for(let id=start;id<start+batch;id++){
            const t=id*5;
            for(const e of events)player.dispatch({...e,id},t+e.at);
            player.draw(t+events.at(-1).at+.15);
            if(canvas.dataset.active==='0')throw Error('missing impact');
            player.draw(t+4);
            if(canvas.dataset.active!=='0')throw Error('retained layer');
          }
        }""",dict(events=data["runs"][0],start=count+1,batch=batch))
        count+=batch
        session.send("HeapProfiler.collectGarbage")
        samples.append(round(session.send("Runtime.getHeapUsage")["usedSize"]/1024))
    session.detach()
    assert game.inner_text("output")==f"발동 {count}회 · 완료"
    print("PASS 1050 casts without reset, JS heap KiB after GC at 50/550/1050",samples)


# Sample the actual Canvas draw calls on the same 60 Hz clock as the Godot check.
def capture_frames(game, data):
    frames=game.evaluate("""runs=>{
      const frames=[],ctx=document.querySelector('canvas').getContext('2d');
      const player=window.studioGame,draw=ctx.drawImage;
      let run,tick;
      ctx.drawImage=function(image,x,y,w,h,dx,dy,...rest){
        if(ctx.imageSmoothingEnabled)throw Error('Expected nearest filtering for pixel art');
        const m=ctx.getTransform();
        frames.push([run,tick,image.src.split('/').pop(),x,y,w,h,dx,dy,m.e,m.f,m.a,m.b]);
        draw.call(this,image,x,y,w,h,dx,dy,...rest);
      };
      for(run=0;run<runs.length;run++){
        player.reset();
        let t=0,i=0;
        const events=runs[run];
        for(tick=1;tick<=240;tick++){
          t+=1/60;
          while(i<events.length&&events[i].at<=t){
            player.dispatch(events[i],events[i].at);
            i++;
          }
          if(tick%10===1)player.draw(t);
        }
        if(i!==events.length||ctx.canvas.dataset.active!=='0')throw Error('unfinished replay');
      }
      ctx.drawImage=draw;
      return frames;
    }""",data["runs"])
    assert {f[2] for f in frames}=={layer["file"] for layer in data["layers"]}
    if not data["stationary"]:
        impacts={layer["file"] for layer in data["layers"] if layer["trigger"]=="contact"}
        assert len(impacts)==4 and all(f[2] not in impacts for f in frames if f[0]==2)
        body=next(layer for layer in data["layers"] if layer["follow"])
        assert abs(body["duration"]-.7)<1e-6
        for run,tick,file,x,y,w,h,dx,dy,px,py,*_ in frames:
            if file!=body["file"]:
                continue
            at=tick/60
            owner=next(e for e in reversed(data["runs"][run]) if e["at"]<=at and e["type"] in ["shot","move"])
            assert abs(px-owner["x"]-7)<.001 and abs(py-owner["y"])<.001
            rect=next(frame for frame in body["frames"] if frame["end"]>at%.7)
            assert [x,y,w,h]==[rect[k] for k in ("x","y","w","h")]
    return frames


out=Path("artifacts/engine-kits")
out.mkdir(exist_ok=True,parents=True)
dest=Path(mkdtemp(dir=out)).resolve()
with studio_server(isolated=True) as base, chromium() as browser:
    page=browser.new_page(accept_downloads=True)
    page.set_default_timeout(20000)
    errors=[]
    page.on("pageerror",lambda err:errors.append(str(err)))
    for mode in ["skill","layers"]:
        page.goto(base+"/pages/easy.html"+("?layers=1" if mode=="layers" else ""))
        page.wait_for_function("!!window.vfxEasy")
        if mode=="layers":
            page.click("#tab-catalog")
            page.select_option("#material-family","fire")
            page.fill("#material-query","불꽃")
            page.click('#material-results [data-id="fire/campfire#flame-tongue"]')
            page.click("#sample-add")
            page.select_option("#material-family","")
            for part in ['explosions/big-explosion#wave','ice/frost-nova#ring','impacts/ground-slam#ring']:
                page.fill('#material-query',part)
                page.click('#material-results [data-id="'+part+'"]')
                page.click('#sample-add')
                page.click('#convert-part')
                assert page.evaluate('vfxEasy.document.cues.at(-1).originalPart')==part
            page.click("#tab-basic")
            for role in ['glow','body','trail','shards','smoke','ring','beam']:
                page.click('[data-add-material="'+role+'"]')
                sample=2 if role in ('body','trail','shards','smoke') else 1
                page.click(f'[data-material-preset="{sample}"]')
            page.click("#layer-export")
        else:
            # The owner loop deliberately differs from the 1.2 s preview clip.
            for label,value in [("반복 주기 (초)","0.7"),("가로 위치","7")]:
                control=page.locator(f'#inspector [aria-label="{label}"]')
                control.evaluate("el=>{for(;el;el=el.parentElement)if(el.tagName==='DETAILS')el.open=true}")
                control.fill(value)
                control.press("Tab")
            page.click("#open-materials")
            page.select_option("#material-mode","add")
            page.click("#material-toggle")
            for part in ["wave","shards","beam"]:
                page.check(f'[data-material="{part}"] .material-pick input')
            page.click("#material-apply")
            page.get_by_role("button",name="맞았을 때 효과 추가").click()
            page.click("#picker-library")
            page.fill("#part-search","ice/frost-nova#ring")
            page.click('#part-grid [data-id="ice/frost-nova#ring"]')
            page.click("#part-apply")
            page.click("#convert-part")
            assert page.evaluate('vfxEasy.document.cues.at(-1).originalPart')=="ice/frost-nova#ring"
            page.click("#flight-pattern summary")
            page.select_option("#pattern-path","curve")
        with page.expect_download(timeout=60000) as task:
            page.click("#export-engine")
        folder=dest/mode
        task.value.save_as(dest/("pixel-studio-"+mode+"-web-godot.zip"))
        with ZipFile(task.value.path()) as z:
            assert all('..' not in name and not name.startswith('/') for name in z.namelist())
            z.extractall(folder)
        data=json.loads((folder/"events.json").read_text(encoding="utf-8"))
        assert (folder/"project.godot").is_file() and (folder/"main.gd").is_file()
        assert json.loads((folder/"work.guided.json").read_text(encoding="utf-8"))==page.evaluate("vfxEasy.document")
        if mode=="skill":
            assert data["runs"][0][-1]["at"]<data["runs"][1][-1]["at"]
            assert data["runs"][2][-1]["reason"]=="cancelled"
        game=browser.new_page()
        game.on("pageerror",lambda err:errors.append(str(err)))
        game.goto((folder/"game.html").as_uri())
        game.wait_for_function("!!window.studioGame")
        for i in range(2 if mode=='layers' else 3):
            game.locator("button").nth(i).click()
            game.wait_for_function("Number(document.querySelector('canvas').dataset.active)>0")
            if i==1:
                game.wait_for_timeout(120)
                game.screenshot(path=folder/"web-preview.png")
            game.wait_for_function("document.querySelector('output').textContent.includes('완료')")
            assert game.inner_text("output")==("발동 0회 · 완료" if i==2 and mode=="skill" else "발동 1회 · 완료")
        if mode=="skill":
            # A host game can feed its own time and positions instead of replaying a preset.
            assert game.evaluate("""()=>{
              const game=window.studioGame,canvas=document.querySelector('canvas');
              game.reset();
              game.dispatch({id:91,type:'shot',x:70,y:80,angle:0},0);
              game.dispatch({id:91,type:'move',x:180,y:80,angle:20},.2);
              game.draw(.2);
              const live=canvas.dataset.active;
              game.dispatch({id:91,type:'end',x:180,y:80,angle:20,reason:'cancelled'},.3);
              game.draw(.3);
              return live==='1'&&canvas.dataset.active==='0';
            }""")
        frames=capture_frames(game,data)
        (folder/"web-frames.json").write_text(json.dumps(frames),encoding="utf-8")
        long_session(game,data)
        game.close()
        print("PASS exported",mode,"web example",len(frames),"draw samples",folder)
    assert not errors,errors
    (out/"latest.txt").write_text(str(dest),encoding="utf-8")
