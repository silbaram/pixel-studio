"""Pair the current preview with a native reference for offline review."""
from pathlib import Path
from urllib.parse import quote
from browser_tools import chromium, studio_server

out = Path("artifacts/material-quality/touchups")
out.mkdir(parents=True, exist_ok=True)
parts = [
    ("arcane/rune-circle#line", "룬 마법진", "회전 사각형의 양 끝", 8),
    ("arcane/arcane-orb#ring", "마력 구체", "교차하는 궤도의 빈 칸", 6),
    ("holy/heal#hoop", "치유", "고리 위쪽의 끊긴 선", 10),
]
with studio_server() as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    sheets = {}
    for part, name, detail, zoom in parts:
        page.goto(base + "/pages/materials.html?part=" + quote(part))
        if part == "arcane/arcane-orb#ring":
            # Its confirmed version has contours of its own. The strength is for work from before it.
            assert page.is_disabled("#single-quality") and "보정 강도를 쓰지 않습니다" in page.get_attribute("#single-quality", "title")
            continue
        page.click("#single-quality")
        assert name in page.inner_text("#quality-title")
        if part == "holy/heal#hoop":
            # The hoop is clear of the initial flash at source frame 18.
            page.locator("#quality-time").evaluate("""slider=>{
              slider.value=13;
              slider.dispatchEvent(new Event('input'));
            }""")
        for view in ("solo", "group"):
            page.select_option("#quality-view", view)
            for bg in ("dark", "light"):
                page.select_option("#quality-bg", bg)
                page.wait_for_selector('#quality-dialog[aria-busy="false"]')
                assert page.is_hidden("#quality-error")
                pair = page.locator("#quality-dialog canvas").evaluate("""async (c,[id,group,light])=>{
                  const {reference}=await import('/qa/quality-reference.js');
                  const index=Number(document.querySelector('#quality-time').value);
                  return [reference(id,group,light,index,false),{url:c.toDataURL(),w:c.width,h:c.height}];
                }""",[part,view=="group",bg=="light"])
                # On light backgrounds the original additive flash clips both
                # versions of the complete heal to white at the repaired cells.
                saturated = (part, view, bg) == ("holy/heal#hoop", "group", "light")
                assert len(pair) == 2 and (pair[0]["url"] == pair[1]["url"]) == saturated, (part, view, bg)
                sheets.setdefault((view, bg), []).append([name, detail, zoom, pair])
        page.click("#quality-close")
        assert "보정 100%" in page.inner_text("#single-quality")
    assert not errors, errors

    # Present the two canvases unfiltered at identical integer magnification.
    for (view, bg), rows in sheets.items():
        group = view == "group"
        page.set_viewport_size({"width": 1024, "height": 700})
        page.set_content("""<meta charset="utf-8"><style>
          body{margin:0;background:#192331;color:#eff5fc;font:16px 'Malgun Gothic',sans-serif}
          main{padding:20px 24px 24px} header,section{display:grid;grid-template-columns:1fr 1fr;gap:8px}
          header{text-align:center;font-size:20px;font-weight:bold} header b{color:#b9f675}
          h2{font-size:17px;margin:20px 0 9px} small{margin-left:14px;color:#b5c8df;font-weight:400}
          div{display:grid;place-items:center;border-radius:6px} img{image-rendering:pixelated}
        </style><main><header>원본<b>개선판 100%</b></header></main>""")
        page.evaluate("""async ([rows,group,bg])=>{
          const main=document.querySelector('main');
          for(const [name,detail,zoom,pair] of rows){
            const k=group?3:zoom, title=document.createElement('h2'), hint=document.createElement('small');
            title.textContent=name;
            hint.textContent=detail+'  ·  '+(group?'원본 전체':'재료 단독')+' '+k+'배';
            title.append(hint);
            const row=document.createElement('section');
            main.append(title,row);
            for(const {url,w,h} of pair){
              const box=document.createElement('div'),img=new Image(w*k,h*k);
              box.style.background=bg==='dark'?'#101722':'#d8dce3';
              box.style.padding='14px 0';
              // The lifting hoop's canvas includes the full vertical travel.
              if(!group&&name==='치유'){
                box.style.height='250px';
                box.style.overflow='hidden';
                box.style.alignItems='start';
              }
              img.src=url;
              box.append(img);
              row.append(box);
              await img.decode();
            }
          }
        }""", [rows, group, bg])
        page.locator("main").screenshot(path=out / (view + "-" + bg + ".png"))
    print("PASS three library links, two native comparisons in two backgrounds and both views")
