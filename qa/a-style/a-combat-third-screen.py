from studio_checks import studio_server, chromium
import json

with studio_server() as base, chromium() as browser:
    p=browser.new_page()
    p.goto(base+'/docs/combat-research/combat-third.html?view=zones&frame=0')
    p.evaluate("async()=>{window.check=await import('/qa/a-style/a-combat-third-screen.mjs')}")
    for rate in [3,2]:
        for step in ['full','last']:
            for seed in [5,17,53,79]:
                rows=p.evaluate('a=>check.volley3(...a)',[seed,rate,step])
                assert rows[0]['sameLast']==(step=='full')
                print(rate,step,seed,json.dumps(rows if step=='full' else rows[:1],separators=(',',':')),flush=True)
    for mode in ['ink','mono']:
        print(mode,p.evaluate("a=>check.volley3(...a)",[17,3,'full',mode,'light']),flush=True)
    for angle in (45,90):
        for wall,rank in [(False,'normal'),(True,'normal'),(True,'cross')]:
            print(angle,wall,rank,p.evaluate("a=>check.zones3(...a)",[angle,wall,rank]),flush=True)
