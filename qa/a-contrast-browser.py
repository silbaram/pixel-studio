"""Approved vs research, through the actual guide and frame links."""
from browser_tools import chromium, studio_server

scenes = [
    ("lightning.orb", "orb", 20, 2, 5),
    ("ice.spikes", "spikes", 42, 43, 5),
    ("ice.block", "block", 20, 21, 53),
    ("fire.floor", "floor", 102, 21, 17),
]
with studio_server() as server, chromium() as browser:
    root = server+"/docs/design-system/"
    p = browser.new_page(viewport={"width": 1280, "height": 940}, device_scale_factor=1)
    p.set_default_timeout(18000)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("response", lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)

    def pixels(selector):
        return p.locator(selector).evaluate("c=>c.toDataURL()")

    def open_at(key, seed, n):
        p.goto(root+f"contrast.html?view={key}&seed={seed}&frame={n}")
        p.wait_for_selector("#marks button")
        assert p.input_value("#frame") == str(n)
        assert p.inner_text("#play") == "재생"

    def fits():
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), p.url

    def detail_pixels(selector, x, y):
        # The three-panel guides center the same sprite in different cameras.
        return p.locator(selector).evaluate("""(c,[x,y])=>{
          const patch=document.createElement("canvas");
          patch.width=patch.height=96;
          patch.getContext("2d").drawImage(c,48-(x??Math.round(c.width/2)),48-(y??Math.round(c.height/2)));
          return patch.toDataURL();
        }""", [x, y])

    total = 0
    for item, key, n, same, seed in scenes:
        revision = {"floor":"second","spikes":"third"}.get(key,"first")
        p.goto(root+f"catalog.html?id={item}&seed={seed}&frame={n}")
        approved = pixels("#scene")
        if key == "spikes":
            assert p.locator('#links a[href*="step=seam"][href*="angle=62"]').count() == 1
        p.locator('#links a[href*="contrast.html"]').first.click()
        p.wait_for_selector("#marks button")
        assert p.input_value("#frame") == str(n)
        if key == "spikes":
            assert p.input_value("#step") == "adopted" and p.input_value("#ringAngle") == "45"
            previous = pixels("#left")
            assert previous != approved == pixels("#right")
            assert "기준작" in p.inner_text("#after")
            p.click('[data-angle="90"]')
            overhead = pixels("#right")
            p.select_option("#step", "third")
            older, newer = pixels("#left"), pixels("#right")
            assert older != newer == overhead
            assert "이전 비교" in p.inner_text("#status")
            p.select_option("#step", "reference")
            assert pixels("#right") == newer
            p.select_option("#step", "baseline")
            assert pixels("#right") == older
            p.click('[data-angle="45"]')
            assert pixels("#left") == previous
            p.select_option("#step", "second")
            first, old = pixels("#left"), pixels("#right")
            assert first != old == approved
            p.select_option("#step", "first")
            assert pixels("#left") == previous and pixels("#right") == first
            p.select_option("#step", "third")
            assert pixels("#left") == pixels("#right") == old
            p.click('[data-angle="90"]')
        elif key == "floor":
            assert p.input_value("#step") == "second"
            first = pixels("#left")
            assert pixels("#right") == approved and first != approved
            assert "기준작" in p.inner_text("#after")
            p.select_option("#step", "baseline")
            old = pixels("#left")
            assert old != approved and pixels("#right") == approved
            p.select_option("#step", "first")
            assert pixels("#left") == old and pixels("#right") == first
            p.select_option("#step", "second")
        else:
            assert p.is_hidden("#step") and "기준작" in p.inner_text("#after")
            assert pixels("#right") == approved and pixels("#left") != approved
        assert p.request.get(p.locator("#history").evaluate("a=>a.href")).ok
        p.click(f'#marks [data-frame="{same}"]')
        assert pixels("#left") == pixels("#right")
        p.click("#prev")
        assert p.input_value("#frame") == str(same-1)
        p.click("#next")
        assert p.input_value("#frame") == str(same)
        p.select_option("#zoom", "2")
        p.select_option("#speed", "0.25")
        p.reload()
        assert p.input_value("#zoom") == "2" and p.input_value("#speed") == "0.25"
        assert p.input_value("#frame") == str(same)
        assert p.input_value("#step") == revision
        for s in [5, 17, 53, 79]:
            open_at(key, s, 120 if key == "floor" and s == 53 else n)
            assert p.input_value("#step") == "first"
            fits()
            assert p.input_value("#speed") == "1" and p.input_value("#zoom") == "1"
            assert p.evaluate("left.clientWidth===left.width && right.clientWidth===right.width")
            # Change the real controls and compare the canvases after each redraw.
            count = p.evaluate("""key=>{
              const change=(id,v)=>{
                const e=document.getElementById(id);
                e.value=v;e.dispatchEvent(new Event("change"));
              };
              let checks=0;
              const angles=key==="orb"?[0]:key==="floor"?[0,30,45,55,60,65,70,75,90]:
                key==="spikes"?[0,30,45,60,75,90]:[0,30,45,90];
              const steps=key==="spikes"?["first","second","baseline","third","reference","adopted"]:
                key==="floor"?["first","second","baseline"]:["first"];
              for(const a of angles){
                if(key!=="orb"){
                  const slider=document.getElementById('ringAngle');
                  slider.value=a;slider.dispatchEvent(new Event('input'));
                }
                for(const bg of ["dark","light"])for(const mode of ["color","ink","mono"]){
                  change("backdrop",bg);change("mode",mode);
                  for(const step of steps){
                    change("step",step);
                    const data=[left,right].map(c=>c.getContext("2d").getImageData(0,0,c.width,c.height).data);
                    const diff=data[0].some((v,i)=>v!==data[1][i]);
                    const same=(key==="floor"&&a===90)||(step==="third"&&a<=45);
                    if(diff===same)throw Error([key,a,bg,mode,step,"comparison"]);
                    if(mode==="mono"&&data.some(d=>!d.every((v,i)=>i%4>1||v===d[i+1])))throw Error("colour");
                    checks++;
                  }
                }
              }
              return checks;
            }""", key)
            assert count == {"orb":6,"block":24,"floor":162,"spikes":216}[key]
            total += count
        # 1x real clock, wrap the actual loop and finish without repeating.
        p.goto(root+f"contrast.html?view={key}&seed={seed}&step={revision}"+
               ("&mode=ink&backdrop=dark&angle=90&range=focus" if key=="spikes" else ""))
        p.wait_for_function("Number(frame.value)>=3")
        assert p.input_value("#speed") == "1"
        if key == "floor":
            p.select_option("#range", "focus")
            assert p.get_attribute("#frame", "min") == "90"
            assert p.get_attribute("#frame", "max") == "179"
        p.evaluate("""()=>{frame.value=Number(frame.max)-3;frame.dispatchEvent(new Event('input'))}""")
        p.click("#play")
        p.wait_for_function("Number(frame.value)<Number(frame.min)+12")
        p.uncheck("#repeat")
        p.select_option("#range", "full")
        p.wait_for_function("frame.value===frame.max && play.textContent==='다시 재생'")
        if key != "orb":
            assert pixels("#left") == pixels("#right")
        print("PASS", item, "approved, control matrix, loop and end")

    # The historical right panel must also be the new left panel.
    spikes = root+"contrast.html?view=spikes&backdrop=light&mode=color"
    p.goto(spikes+"&step=third&seed=53&angle=62&frame=41&zoom=3")
    old = pixels("#right")
    p.select_option("#step", "seam")
    assert pixels("#left") == old != pixels("#right")
    p.reload()
    assert p.input_value("#step") == "seam" and p.input_value("#zoom") == "3"
    assert p.input_value("#ringAngle") == "62" and p.input_value("#frame") == "41"
    assert pixels("#left") == old and "구분선 조정안" in p.inner_text("#after")
    assert "기준작" in p.inner_text("#after")
    p.click("#next")
    assert p.input_value("#frame") == "42" and pixels("#left") != pixels("#right")
    p.click("#next")
    assert p.input_value("#frame") == "43" and pixels("#left") == pixels("#right")
    for seed in [5,17,53,79]:
        p.goto(spikes+f"&step=seam&seed={seed}&frame=41")
        assert p.input_value("#ringAngle") == "62"
        count = p.evaluate("""()=>{
          const set=(id,v,event="change")=>{
            const e=document.getElementById(id);
            e.value=v;e.dispatchEvent(new Event(event));
          };
          let checked=0;
          for(const n of [41,42]){
            set("frame",n,"input");
            for(const a of [45,55,60,62,65,70,75,80,90]){
              set("ringAngle",a,"input");
              for(const bg of ["light","dark"])for(const mode of ["color","ink","mono"]){
                set("backdrop",bg);
                set("mode",mode);
                const same=left.toDataURL()===right.toDataURL();
                if(same!==(a===45||a===90))throw Error([n,a,bg,mode,"seam"]);
                checked++;
              }
            }
          }
          return checked;
        }""")
        assert count == 108
        total += count
    p.goto(spikes+"&step=seam&seed=53&angle=62&range=focus")
    assert p.input_value("#zoom") == p.input_value("#speed") == "1"
    assert p.inner_text("#play") == "일시정지"
    p.wait_for_function("Number(frame.value)>=43")
    p.wait_for_function("Number(frame.value)<41")
    print("PASS seam, previous 62 degree frame, 1x playback and 36-49 wrap")

    for seed, n, bg, mode in [(53,41,"light","color"),(17,42,"dark","ink"),(79,42,"light","mono"),(5,43,"dark","color")]:
        query = f"seed={seed}&frame={n}&backdrop={bg}&mode={mode}&zoom=1"
        p.goto(root+"ice-guide.html?"+query+"#shatter")
        p.wait_for_selector("#marks button")
        assert "예고 구분선 보완" in p.inner_text("#scope")
        expected = [detail_pixels(f"#pictures canvas >> nth={i}", None, None) for i in range(3)]
        p.click("#warning")
        p.wait_for_selector("#marks button")
        assert p.input_value("#step") == "seam" and p.input_value("#ringAngle") == "62"
        assert p.input_value("#frame") == str(n)
        assert p.input_value("#mode") == mode and p.input_value("#backdrop") == bg
        registered = pixels("#right")
        p.select_option("#step","adopted")
        assert registered == pixels("#right")
        p.select_option("#step","seam")
        for i, a in enumerate([0,45,90]):
            p.click(f'[data-angle="{a}"]')
            assert expected[i] == detail_pixels("#right",149,106), (seed,n,a,bg,mode)
    print("PASS approved warning and separation, all three guide cameras")

    # The 45 degree panels must display the atlas' actual additive light.
    for key, n, x, y in [("spikes", 42, 149, 106), ("burst", 1, 88, 106)]:
        p.goto(root+f"catalog.html?id=ice.{key}&seed=5&frame={n}&zoom=1&mode=color")
        p.wait_for_selector("#links a")
        expected = detail_pixels("#scene", x, y)
        p.click("#links a")
        p.wait_for_selector("#marks button")
        assert expected == detail_pixels("#pictures canvas >> nth=1", None, None), key

    for item, key, n, _, seed in (scenes[0], scenes[2]):
        for mode in ("color", "ink", "mono"):
            p.goto(root+f"catalog.html?id={item}&seed={seed}&frame={n}&zoom=1&backdrop=light&mode={mode}")
            p.click("#links a")
            p.wait_for_selector("#marks button")
            if key == "block":
                actual = detail_pixels("#pictures canvas >> nth=1", None, None)
                p.click("#warning")
                p.wait_for_selector("#marks button")
                expected = detail_pixels("#right", 125, 100)
            else:
                actual = detail_pixels("#left", None, None)
                p.click("#charge")
                p.wait_for_selector("#marks button")
                expected = detail_pixels("#right", 88, 72)
            assert p.input_value("#frame") == str(n) and actual == expected, (p.url, mode)

    p.set_viewport_size({"width":320,"height":760})
    for _, key, n, _, seed in scenes:
        open_at(key,seed,n)
        if key=="spikes":
            p.select_option("#step","third")
        fits()
        p.select_option("#zoom","3")
        fits()
        assert p.locator("#chapters [aria-current]").count()==1
    assert not errors, errors
    print("PASS", total, "condition pairs, frame links, previous comparisons and 320px layout")
