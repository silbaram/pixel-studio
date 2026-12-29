"""Run Studio exports outside the editor. Only extract a fresh test-generated ZIP."""
import json
from base64 import b64decode, b64encode
from itertools import accumulate, repeat
from struct import iter_unpack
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


# The clock of a 60 Hz host after so many updates, added up as both engines do.
CLOCK=[0,*accumulate(repeat(1/60,240))]


# The kit trims each sheet and stores where its origin went. The foot must land
# on the contact point, and the 41 frames play over the layer's 1.35 seconds.
def check_ground_smoke(frames, data):
    layer=data["layers"][-1]
    assert len(layer["frames"])==41 and abs(layer["duration"]-1.35)<1e-9
    pivot=layer["pivot"]
    drawn=[f for f in frames if f[2]==layer["file"]]
    for run,tick,_,x,y,w,h,dx,dy,px,py,*_ in drawn:
        hit=next(e for e in data["runs"][run] if e["type"]=="contact")
        assert [dx,dy,px,py]==[-pivot["x"],-pivot["y"],hit["x"],hit["y"]]
        age=CLOCK[tick]-(hit["at"]+layer["delay"])
        rect=next(frame for frame in layer["frames"] if frame["end"]>age)
        assert [x,y]==[rect["x"],rect["y"]],(run,tick,age)
    print("PASS ground smoke foot and timing in the exported web kit",len(drawn),"draw samples")


# Every pixel of the drawing is in the sheet, at its distance from the origin.
def check_sheet(page, folder, data, index, name, size, least):
    layer=data["layers"][index]
    image=b64encode((folder/layer["file"]).read_bytes()).decode()
    result=page.evaluate("""async ([layer,image,index])=>{
      const {compileGuidedDocument}=await import('/src/core/guided-authoring.js');
      const {renderProject}=await import('/src/core/runtime.js');
      const {recipe}=compileGuidedDocument(vfxEasy.document),cue=vfxEasy.document.cues.at(index);
      const binding=recipe.bindings.find(b=>b.id===cue.id),project=recipe.assets.find(a=>a.id===binding.assetId).project;
      const {width,height}=project,{pivotX=0,pivotY=0}=binding.placement??{};
      const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(image),c=>c.charCodeAt(0))]),{premultiplyAlpha:'none'});
      const canvas=new OffscreenCanvas(bitmap.width,bitmap.height),c=canvas.getContext('2d');
      c.drawImage(bitmap,0,0);
      const sheet=c.getImageData(0,0,canvas.width,canvas.height).data;
      let pixels=0,wrong=0;
      for(const [i,r] of layer.frames.entries()){
        const {rgba}=renderProject(project,i/project.fps);
        for(let y=0;y<height;y++)for(let x=0;x<width;x++){
          const u=x-width/2-pivotX+layer.pivot.x,v=y-height/2-pivotY+layer.pivot.y,from=(y*width+x)*4,alpha=rgba[from+3];
          const at=((r.y+v)*canvas.width+r.x+u)*4,inside=u>=0&&v>=0&&u<r.w&&v<r.h;
          if(alpha)pixels++;
          if((inside?sheet[at+3]:0)!==alpha)wrong++;
          // Canvas premultiplies translucent colours, so compare the solid ones.
          else if(alpha===255&&[0,1,2].some(i=>sheet[at+i]!==rgba[from+i]))wrong++;
        }
      }
      return {size:[width,height],pixels,wrong,edition:cue.options.edition??null};
    }""",[layer,image,index])
    assert result["size"]==size and result["pixels"]>least and result["wrong"]==0,result
    print("PASS",name,"sheet matches the drawing",result["pixels"],"pixels")
    return result


# Record the actual Canvas draw calls at every update of a 60 Hz clock, as main.gd --verify does.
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
        let finished=false;
        for(tick=1;tick<=240&&!finished;tick++){
          t+=1/60;
          while(i<events.length&&events[i].at<=t){
            player.dispatch(events[i],events[i].at);
            i++;
          }
          player.draw(t);
          finished=i===events.length&&ctx.canvas.dataset.active==='0';
        }
        if(!finished)throw Error('unfinished replay');
      }
      ctx.drawImage=draw;
      return frames;
    }""",data["runs"])
    assert {f[2] for f in frames}=={layer["file"] for layer in data["layers"]}
    if data["stationary"]:
        check_ground_smoke(frames,data)
    if not data["stationary"]:
        impacts={layer["file"] for layer in data["layers"] if layer["trigger"]=="contact"}
        assert len(impacts)==7 and all(f[2] not in impacts for f in frames if f[0]==2)
        body=next(layer for layer in data["layers"] if layer["follow"])
        assert abs(body["duration"]-.7)<1e-6
        for run,tick,file,x,y,w,h,dx,dy,px,py,*_ in frames:
            if file!=body["file"]:
                continue
            at=CLOCK[tick]
            owner=next(e for e in reversed(data["runs"][run]) if e["at"]<=at and e["type"] in ["shot","move"])
            assert abs(px-owner["x"]-7)<.001 and abs(py-owner["y"])<.001
            rect=next(frame for frame in body["frames"] if frame["end"]>at%.7)
            assert [x,y,w,h]==[rect[k] for k in ("x","y","w","h")]
    return frames


# What the web player shows 1 ms before, at and 1 ms after every change. The steps in
# between differ from the change by one binary digit: there the two engines must agree
# (check-godot.mjs), and a clip that starts at 0 must change exactly on time.
def check_boundaries(game, data, folder):
    source=Path(__file__).with_name("engine-boundaries.js").read_text(encoding="utf-8")
    result=game.evaluate(source[source.index("data=>"):],data)
    (folder/"web-boundaries.json").write_text(json.dumps(result),encoding="utf-8")
    place=lambda frame:[frame[k] for k in ("x","y","w","h")]
    decode=lambda text:[number for number, in iter_unpack("<d",b64decode(text))]
    pictures=laps=hits=cancelled=0
    for case,rows in zip(result["cases"],result["drawn"],strict=True):
        if "run" not in case:
            layer=data["layers"][case["layer"]]
            frames=[place(frame) for frame in layer["frames"]]
            for (lap,index,step),row in zip(case["marks"],rows,strict=True):
                following=frames[index+1] if index+1<len(frames) else frames[0] if layer["loop"] else None
                shown=[sprite[1:5] for sprite in row[3] if sprite[0]==layer["file"]]
                sharp=case["at"]+layer["delay"]==0 and lap==0
                expected=[frames[index]] if step==-2 or sharp and step<0 else [following] if step==2 or sharp else [frames[index],following]
                assert (shown[0] if shown else None) in expected and len(shown)<2,(layer["file"],case["at"],lap,index,step,shown)
                pictures+=lap==0
                laps+=lap>0
            continue
        events=data["runs"][case["run"]]
        exact={mark[0] for mark in case["marks"] if mark and mark[1]==0}
        assert exact|{0}=={event["at"] for event in events}|{0},"every event has a refresh at its very time"
        for clock,row in zip(decode(case["clocks"]),rows,strict=True):
            past=[event for event in events if event["at"]<=clock]
            assert row[0]==sum(event["type"]=="contact" for event in past),(case["run"],clock,row[0])
            files={sprite[0] for sprite in row[3]}
            for layer in data["layers"]:
                # A body that follows its owner is gone at the very refresh of its end.
                gone=layer["follow"] and any(event["type"]=="end" for event in past)
                first=next((event for event in past if event["type"]==layer["trigger"]=="contact"),None)
                assert not gone or layer["file"] not in files,(case["run"],clock,layer["file"])
                if first and not layer["follow"] and first["at"]+layer["delay"]<=clock:
                    age=clock-(first["at"]+layer["delay"])
                    assert (layer["file"] in files)==(layer["loop"] or age<layer["duration"]),(case["run"],clock,layer["file"])
                    hits+=1
            cancelled+=any(event["reason"]=="cancelled" for event in past)
        assert rows[-1][1]==0 and rows[-1][2],"an example ends empty"
    print("PASS web boundaries",pictures,"picture,",laps,"repeat,",hits,"hit and",cancelled,"cancel steps")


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
            page.select_option("#material-family","fire")
            page.fill("#material-query","fire/campfire#flame-tongue")
            page.click('#material-results [data-id="fire/campfire#flame-tongue"]')
            page.click("#sample-add")
            page.select_option("#material-family","")
            for part in ['explosions/big-explosion#wave','ice/frost-nova#ring','impacts/ground-slam#ring']:
                page.fill('#material-query',part)
                page.click('#material-results [data-id="'+part+'"]')
                page.click('#sample-add')
                page.click('#convert-part')
                assert page.evaluate('vfxEasy.document.cues.at(-1).originalPart')==part
            page.fill("#material-query","")
            for role in ['glow','body','trail','shards','smoke','ring','beam']:
                page.click('[data-add-material="'+role+'"]')
                sample=2 if role in ('body','trail','shards','smoke') else 1
                page.click(f'[data-material-preset="{sample}"]')
            # A chosen drawing version must reach both engines like any other layer.
            page.fill("#material-query","lightning/ball-lightning#stroke")
            page.click('#material-results [data-id="lightning/ball-lightning#stroke"]')
            page.click("#sample-add")
            page.select_option("#inspector .edition-control select","held-path")
            page.fill("#material-query","fire/flame-pillar#column")
            page.click('#material-results [data-id="fire/flame-pillar#column"]')
            page.click("#sample-add")
            page.select_option("#inspector .edition-control select","slim-core")
            page.fill("#material-query","ice/frost-nova#snowflake")
            page.click('#material-results [data-id="ice/frost-nova#snowflake"]')
            page.click("#sample-add")
            page.select_option("#inspector .edition-control select","narrow-glow")
            page.fill("#material-query","")
            page.click('[data-add-material="smoke"]')
            page.select_option("#inspector .edition-control select","mixed-sizes")
            # The one shape with its own canvas size, next to 192 px layers.
            page.click('[data-add-material="smoke"]')
            page.select_option('#inspector [aria-label="재료 모양"]','지면 연막')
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
            page.click("#picker-parts")
            page.click("#picker-library")
            page.fill("#part-search","ice/frost-nova#ring")
            page.click('#part-grid [data-id="ice/frost-nova#ring"]')
            page.click("#part-apply")
            page.click("#convert-part")
            assert page.evaluate('vfxEasy.document.cues.at(-1).originalPart')=="ice/frost-nova#ring"
            # The layer list above is full, so these chosen versions travel with the skill.
            # The smoke plays at twice its speed, so all of it fits into the four seconds of a run.
            for part,edition,seconds in [("explosions/smoke-bomb#pixels","rolling-lumps","2.25"),
                                         ("explosions/small-explosion#sim-smoke","curling-smoke","1.6"),
                                         ("fire/flamethrower#flame-tongue","varied-tongues",None)]:
                page.get_by_role("button",name="맞았을 때 효과 추가").click()
                page.click("#picker-parts")
                page.click("#picker-library")
                page.fill("#part-search",part)
                page.click('#part-grid [data-id="'+part+'"]')
                page.click("#part-apply")
                page.select_option("#inspector .edition-control select",edition)
                for label,value in [("재생 속도","2"),("보이는 시간 (초)",seconds)] if seconds else []:
                    control=page.locator(f'#inspector [aria-label="{label}"]')
                    control.evaluate("el=>{for(;el;el=el.parentElement)if(el.tagName==='DETAILS')el.open=true}")
                    control.fill(value)
                    control.press("Tab")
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
        if mode=="layers":
            check_sheet(page,folder,data,-1,"ground smoke",[256,256],50000)
            billow=check_sheet(page,folder,data,-2,"mixed-sizes billow",[256,192],50000)
            assert billow["edition"]=="mixed-sizes" and len(data["layers"][-2]["frames"])==41
            flake=check_sheet(page,folder,data,-3,"narrow-glow snowflake",[288,192],400)
            assert flake["edition"]=="narrow-glow" and len(data["layers"][-3]["frames"])==13
            column=check_sheet(page,folder,data,-4,"slim-core flame pillar",[184,336],100000)
            assert column["edition"]=="slim-core" and len(data["layers"][-4]["frames"])==56
            bolt=check_sheet(page,folder,data,-5,"held-path bolt",[136,104],400)
            assert bolt["edition"]=="held-path" and len(data["layers"][-5]["frames"])==4
        if mode=="skill":
            tongues=check_sheet(page,folder,data,-1,"varied-tongues flamethrower",[184,104],5000)
            assert tongues["edition"]=="varied-tongues" and len(data["layers"][-1]["frames"])==48
            for index,name,size,edition in [(-2,"curling explosion smoke",[300,240],"curling-smoke"),(-3,"rolling smoke bomb",[260,176],"rolling-lumps")]:
                smoke=check_sheet(page,folder,data,index,name,size,100000)
                assert smoke["edition"]==edition and len(data["layers"][index]["frames"])>=48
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
        check_boundaries(game,data,folder)
        long_session(game,data)
        game.close()
        print("PASS exported",mode,"web example",len(frames),"draw samples",folder)
    assert not errors,errors
    (out/"latest.txt").write_text(str(dest),encoding="utf-8")
