"""Compare first-run output, navigation and real frame presentation in Chrome."""
import json
import sys
from browser_tools import chromium, studio_server

timing = '--timing' in sys.argv
with studio_server() as base, chromium() as browser:
    p = browser.new_page(viewport={'width':1320, 'height':950}, device_scale_factor=1)
    p.set_default_timeout(40000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('response', lambda r: errors.append((r.url,r.status)) if r.status >= 400 else None)
    root = base+'/docs/design-system/'
    old, new = root+'combat-lab.html?', root+'combat-pair.html?'
    def sample(q, first=False):
        p.goto((old if first else new)+q)
        p.wait_for_selector('#marks button')
    def image(id='left'):
        return p.eval_on_selector('#'+id, 'c=>c.toDataURL()')
    def check():
        assert not errors, errors
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),p.url

    if timing:
        # The same RAF observer samples both pages. A temporary detour to the
        # prep screen is not part of playback and is timed separately.
        p.add_init_script("""window.trace=[];
        function observe(){
          const el=document.querySelector('#frame');
          if(el && document.querySelector('#play').textContent==='일시정지'){
            const n=Number(el.value);
            if(trace.at(-1)!==n)trace.push(n);
          }
          requestAnimationFrame(observe)
        }
        requestAnimationFrame(observe)""")
        for trial in range(2):
            for view,opts,hot in [('volley','rate=3&life=24&backdrop=light',[36,46,56,66]),
                                   ('zones','angle=90&wall=1&mode=mono',[125,126,127])]:
                order=['legacy','live','buffer']
                for run in (order[::-1] if trial else order):
                    sample(f'view={view}&seed=5&{opts}&compare=all&repeat=0&frame=0&run={run}', run=='legacy')
                    assert p.input_value('#ratePlay')=='1'
                    total=int(p.get_attribute('#frame','max'))+1
                    p.click('#play')
                    p.wait_for_function("document.querySelector('#play').textContent==='처음부터'")
                    seen=set(p.evaluate('trace'))|{0,total-1}
                    missing=sorted(set(range(total))-seen)
                    report=p.get_attribute('#performance','data-report')
                    if report:
                        r=json.loads(report)
                        assert r['count']+r['skip']==total
                        assert r['skip']==len(missing),(missing,r)
                        assert r['seen']==[v for v in hot if v in seen]
                        prep=int(r['prep'])
                    else:
                        prep=0
                    print(trial,view,run,total,p.inner_text('#performance'),'prep',prep,
                          'missed',len(missing),'key misses',sorted(set(hot)-seen),flush=True)
                    check()
        sys.exit(0)
    p.goto(root+'catalog.html')
    p.click('a[href="./combat-pair.html"]')
    p.wait_for_selector('#marks button')
    assert p.locator('#chapters a').count()==6
    cases=[('flight&seed=17&route=bend&mode=mono',21),
           ('volley&seed=5&rate=3&life=24',45),
           ('volley&seed=5&rate=0&life=60&backdrop=light',70),
           ('zones&seed=5&angle=90&wall=1&mode=mono',125),
           ('zones&seed=53&angle=45&wall=0',126),
           ('hearth&seed=79&backdrop=light',118),
           ('jet&seed=5&mode=ink&keys=0,117,131,0;60,117,131,180;120,117,131,0;180,117,131,-90',75),
           ('jet&seed=53&aim=fixed',278),
           ('signal&material=ice&delay=4&seed=5',33),
           ('signal&material=fire&delay=2&distance=60&seed=17',11)]
    for opts,n in cases:
        q='view='+opts+'&frame='+str(n)
        sample(q,True)
        original=image()
        sample(q)
        assert original==image(),opts
        assert p.locator('#left').bounding_box()['width']==480
        after=image('right')
        assert (original==after)==('aim=fixed' in q),opts
        p.click('#next')
        p.click('#prev')
        assert image('right')==after
        p.reload()
        p.wait_for_selector('#marks button')
        assert image('right')==after
        for option in p.eval_on_selector_all('#step option','a=>a.map(o=>o.value)'):
            p.select_option('#step',option)
        for option in p.eval_on_selector_all('#layer option','a=>a.map(o=>o.value)'):
            p.select_option('#layer',option)
        p.set_viewport_size({'width':360,'height':860})
        check()
        p.set_viewport_size({'width':1320,'height':950})
        check()
        print(opts,n,'identical first frame, steps and layers OK',flush=True)
    sample('view=jet&frame=75&aim=reverse')
    p.click('summary')
    p.fill('#keys','0,117,131,0\n60,177,131,45')
    p.click('#apply')
    assert 'keys=' in p.url
    changed=image('right')
    p.reload()
    p.wait_for_selector('#marks button')
    assert changed==image('right')
    p.click('a[data-view="flight"]')
    p.wait_for_selector('#route')
    p.click('#play')
    sample('view=signal&distance=60&delay=0&seed=53&frame=0')
    p.click('#play')
    p.wait_for_function("document.querySelector('#play').textContent==='일시정지'")
    p.wait_for_function("Number(document.querySelector('#frame').value)>50")
    p.wait_for_function("Number(document.querySelector('#frame').value)<10")
    p.click('#play')
    assert 'frame=' in p.url
    # Validate the compressed replay at multiple nonsequential seeks.
    for n in [0,5,9,18,34,42]:
        p.eval_on_selector('#frame',"(r,n)=>{r.value=n;r.dispatchEvent(new Event('input'))}",n)
        frame=image('right')
        p.select_option('#run','live')
        assert image('right')==frame
        p.select_option('#run','buffer')
    check()
    print('replay buffer, repeat, aim editing and URL state OK')
