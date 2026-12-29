"""Check the live default drawings and the separate art reference sheets."""
import csv
import os
from pathlib import Path

from browser_tools import chromium, studio_server


with Path("docs/archive/design-system/BASELINE.csv").open(encoding="utf-8", newline="") as stream:
    baseline = {r["표본"]: r for r in csv.DictReader(stream) if r["종류"] == "기본"}

out = Path(os.environ.get("PIXEL_STUDIO_UI_REPORT") or "artifacts/design-system")
out.mkdir(parents=True, exist_ok=True)
errors = []
with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1080, "height": 1500}, device_scale_factor=1)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(base + "/tools/smoke/index.html")
    page.wait_for_selector("#frames button")
    for name, bg in [("dark", "#101721"), ("bright", "#dde2eb")]:
        samples = page.evaluate("""async bg => {
            const {createGuidedCue,createCatalogCueProject}=await import('../../src/core/guided-authoring.js');
            const {renderProject}=await import('../../src/core/runtime.js');
            const {materials,baseStyles}=await import('../../src/effects/stage-materials.js');
            const sheet=document.createElement('canvas');
            sheet.width=1080;
            sheet.height=80+materials.length*174;
            const ctx=sheet.getContext('2d');
            ctx.imageSmoothingEnabled=false;
            ctx.fillStyle='#0b1017';
            ctx.fillRect(0,0,sheet.width,sheet.height);
            ctx.fillStyle='#edf4ff';
            ctx.font='bold 22px Malgun Gothic';
            ctx.fillText('High Detail Pixel   /   기본 재료 8종',20,42);
            ctx.font='15px Malgun Gothic';
            ctx.fillStyle='#adc0d7';
            ctx.fillText('재생 길이 40% 시점    ·    시드 5    ·    정수 배율',712,42);
            const results={};
            for(const [row,spec] of materials.entries()){
                const cue=createGuidedCue(spec.id);
                const samples=baseStyles(spec).map(style=>{
                    cue.options.style=style;
                    const project=createCatalogCueProject(cue,5);
                    const result=renderProject(project,project.duration*.4,{background:bg});
                    const {color,light}=result.frame;
                    const colors=new Set(),lights=new Set();
                    let opaque=0,partial=0;
                    for(let i=0;i<color.length;i++){
                        const alpha=color[i]>>>24,l=light[i]&0xffffff;
                        if(alpha)colors.add(color[i]&0xffffff);
                        if(l)lights.add(l);
                        if(alpha===255)opaque++;
                        else if(alpha)partial++;
                    }
                    if(!result.stats.bounds||result.stats.clipped)throw Error(style+' bounds');
                    results[spec.id+'/'+style]=[colors.size,lights.size,opaque,partial];
                    return {style,...result};
                });
                const zoom=Math.min(3,...samples.map(({stats:{bounds:b}})=>
                    Math.floor(Math.min(328/b.width,124/b.height))));
                if(zoom<1)throw Error(spec.id+' does not fit the sheet');
                for(const [col,{style,width,height,rgba,stats:{bounds:b}}] of samples.entries()){
                    const x=18+col*350,y=68+174*row;
                    ctx.fillStyle='#1a2533';ctx.fillRect(x,y,344,166);
                    ctx.fillStyle='#edf4ff';ctx.font='bold 14px Malgun Gothic';
                    ctx.fillText((spec.material==='body'?'구체':spec.label)+'  /  '+style,x+12,y+23);
                    ctx.fillStyle='#bcf689';ctx.fillText(zoom+'×',x+308,y+23);
                    ctx.fillStyle=bg;ctx.fillRect(x,y+34,344,132);
                    const tmp=document.createElement('canvas');
                    tmp.width=width;tmp.height=height;
                    tmp.getContext('2d').putImageData(new ImageData(rgba,width,height),0,0);
                    ctx.drawImage(tmp,b.x,b.y,b.width,b.height,
                        x+Math.round((344-zoom*b.width)/2),y+34+Math.round((132-zoom*b.height)/2),
                        b.width*zoom,b.height*zoom);
                }
            }
            document.body.replaceChildren(sheet);
            sheet.id='sheet';
            sheet.style.cssText='position:fixed;inset:0;width:1080px;height:auto;max-width:none';
            return results;
        }""", bg)
        assert len(samples) == 24 and samples.keys() == baseline.keys()
        for key, values in samples.items():
            fields = ("40% 색상 수", "40% 빛 수", "40% 불투명 px", "40% 반투명 px")
            expected = [int(baseline[key][field]) for field in fields]
            assert values == expected, (key, values, expected)
        page.locator("#sheet").screenshot(path=out / ("materials-" + name + ".png"))
    print("PASS 24 default drawings on two backgrounds", out)

    url = base + "/docs/design-system/index.html"
    page.set_viewport_size({"width": 1180, "height": 1000})
    page.goto(url)
    page.wait_for_selector('#chapters [aria-current]')
    assert page.inner_text('h1') == '공통 작화 원칙'
    assert page.locator('footer a[href="./COMMON.md"]').count() == 1
    assert page.locator('footer a[href="./README.md"]').count() == 1
    assert page.locator('#chapters a').count() == 5
    capture = lambda: page.eval_on_selector_all('.pair canvas', 'cs=>cs.map(c=>c.toDataURL())')
    assert page.eval_on_selector_all('.pair canvas','cs=>cs.length===2 && cs.every(c=>c.width===240 && c.height===264)')
    for name in ['form','light','energy','response','decay']:
        page.click(f'#chapters a[href="#{name}"]')
        page.wait_for_selector(f'#chapters a[href="#{name}"][aria-current]')
        assert all(page.inner_text(selector).strip() for selector in ['#rule', '#evidence', '#review']), name
        page.click('.modes button[value="color"]')
        left,right = capture()
        assert (left==right) == (name=='light'), name
        page.click('.modes button[value="light"]')
        first,second = capture()
        assert first!=second and left!=first, name
        page.click('.modes button[value="both"]')
        assert page.locator('#inspect').get_attribute('href').startswith('../../tools/electric-study/strike.html#')
    page.goto(url+'#light')
    page.wait_for_selector('#chapters a[href="#light"][aria-current]')
    assert '11,583' in page.inner_text('#reading')
    stills=capture()
    page.select_option('#speed','.25')
    page.click('#play')
    page.wait_for_function("document.querySelector('#reading').textContent.includes('동시 재생')")
    page.click('.modes button[value="color"]')
    page.click('#play')
    left,right=capture()
    assert left==right
    page.click('.modes button[value="both"]')
    page.select_option('#speed','1')
    page.click('#play')
    page.wait_for_function("document.querySelector('#play').textContent.includes('움직임 보기')")
    assert capture()==stills
    with page.expect_download() as worksheet:
        page.click('.download')
    record = worksheet.value.path().read_text(encoding='utf-8')
    assert record.startswith('# 공통 작화 기록')
    assert all(name in record for name in ['형태와 세부','색과 빛','강약과 변화','주변 반응','소멸과 여운'])
    for width in (320,390,768,960,1180):
        page.set_viewport_size({'width':width,'height':900})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
    page.click('#inspect')
    page.wait_for_selector('#groups [value="channel"][aria-pressed="true"]')
    assert page.input_value('#time')=='24'
    print("PASS common drawing principles, independent colour and light, playback, worksheet and strike evidence")

    page.goto(url)
    page.click('a[href$="targets.html#overview"]')
    page.wait_for_selector('#matrix canvas')
    assert page.url.endswith('/docs/archive/design-system/targets.html#overview')
    page.click('header a[href$="design-system/index.html"]')
    page.wait_for_selector('#chapters [aria-current]')
    assert page.url == url

    # Old pose links still open the archived study.
    page.goto(url+'#fireball')
    page.wait_for_selector("#frames button[aria-pressed=true]")
    assert page.url.endswith('/docs/archive/design-system/targets.html#fireball')
    styles = ["detail", "retro", "toon", "arcane"]
    frames = page.locator("#frames button")
    # Load the reference pixels independently of the page's card order.
    page.evaluate("""async () => {
        const files = ['targets','targets-retro','targets-toon','targets-arcane','fireball-stage3'];
        window.expectedSheets=await Promise.all(files.map(async file=>{
            const img=new Image();
            img.src=file+'.png';
            await img.decode();
            if(img.width!==704||img.height!==(file==='fireball-stage3'?288:720))throw Error(file);
            const ref=document.createElement('canvas');
            ref.width=img.width;
            ref.height=img.height;
            const ctx=ref.getContext('2d',{willReadFrequently:true});
            ctx.drawImage(img,0,0);
            return ctx;
        }));
    }""")

    def check_frame(canvas, sheet, row, col):
        result = canvas.evaluate("""(canvas,[sheet,row,col])=>{
            const pixels=canvas.getContext('2d').getImageData(0,0,176,144).data;
            const ref=window.expectedSheets[sheet].getImageData(col*176,row*144,176,144).data;
            let count=0;
            for(let i=0;i<pixels.length;i+=4){
                if(pixels[i+3]){
                    count++;
                    const x=i/4%176,y=Math.floor(i/4/176);
                    if(sheet!==4 && (!x||!y||x===175||y===143))return ['edge',x,y];
                }
            }
            // Canvas readback can round translucent RGB differently by one.
            // Require exact alpha, opaque ink and empty space.
            const i=pixels.findIndex((v,i)=>{
                const alpha=ref[i|3];
                const tolerance=i%4!==3 && alpha>0 && alpha<255 ? 1 : 0;
                return Math.abs(v-ref[i])>tolerance;
            });
            if(i>=0)return ['channel',i,pixels[i],ref[i]];
            return count>0;
        }""", [sheet, row, col])
        assert result is True, (sheet, row, col, result)

    for bg, background in enumerate(["dark", "bright"]):
        page.locator("#bright").set_checked(bg == 1)
        for row, name in enumerate(["fireball", "ice", "lightning", "shield", "smoke"]):
            page.click(f'nav a[href="#{name}"]')
            page.wait_for_selector(f'nav a[href="#{name}"][aria-current]')
            assert not page.locator("#reference").is_visible()
            for col in range(4):
                frames.nth(col).click()
                page.wait_for_selector(f'#frames button:nth-child({col+1})[aria-pressed=true]')
                assert page.locator(".card:visible").count() == 4
                for sheet, style in enumerate(styles):
                    check_frame(page.locator(f".card.{style} canvas"), sheet, row, col)
                if row == 0:
                    if col == 1:
                        page.screenshot(path=out / f"four-styles-{background}.png", full_page=True)
                    page.click(f".card.{styles[col]}")
                    page.wait_for_selector("#reference")
                    check_frame(page.locator("#reference canvas"), 4, bg, col)
                    check_frame(page.locator(".card:visible canvas"), col, row, col)
                    page.click("#back")
                    page.wait_for_selector("#gallery.compare")
        page.click('nav a[href="#overview"]')
        page.wait_for_selector("#matrix canvas")
        assert page.locator("#matrix canvas").count() == 20
        for i, canvas in enumerate(page.locator("#matrix canvas").all()):
            check_frame(canvas, i % 4, i // 4, 2 if i // 4 == 4 else 1)
        page.locator("#matrix").screenshot(path=out / f"overview-{background}.png")
        page.click("#matrix .arcane.stage:last-child")
        page.wait_for_selector("#gallery.solo")
        check_frame(page.locator(".card:visible canvas"), 3, 4, 2)
    page.click('nav a[href="#fireball"]')
    page.wait_for_selector("#gallery.compare")
    for zoom in [1, 2, 3]:
        page.click(f'[data-zoom="{zoom}"]')
        assert all(c.bounding_box()["width"] == zoom * 176 for c in page.locator(".card canvas").all())
    for width in [1024, 768, 390, 375, 368, 320]:
        page.set_viewport_size({"width": width, "height": 810})
        page.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
        sizes = page.locator(".card canvas").evaluate_all(
            "list=>list.map(c=>[c.clientWidth,c.parentElement.clientWidth])")
        assert all(w <= space and w % 176 == 0 for w, space in sizes), (width, sizes)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.set_viewport_size({"width": 375, "height": 810})
    page.screenshot(path=out / "styles-mobile.png", full_page=True)
    page.click(".card.toon")
    page.wait_for_function("document.querySelector('#reference canvas').offsetWidth===352")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.goto(url + "#overview")
    page.reload()
    page.wait_for_selector("#matrix canvas")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert all(c.bounding_box()["width"] == 176 for c in page.locator("#matrix canvas").all())
    page.click("#matrix .arcane.stage:last-child")
    page.wait_for_selector("#gallery.solo")
    assert page.locator("h1").bounding_box()["y"] >= 0
    page.reload()
    page.wait_for_selector("#gallery.solo")
    assert page.locator("#sheet").get_attribute("href") == "targets-arcane.png"
    page.click("#back")
    page.wait_for_selector("#gallery.compare")
    assert frames.nth(2).get_attribute("aria-pressed") == "true"
    assert not errors, errors
    print("PASS 4 styles × 20 poses, two backgrounds, overview, fireball comparison and mobile layout")
