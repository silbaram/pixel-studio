"""Research navigation, screen equality and optional 30 Hz playback timing."""
from studio_checks import studio_server, chromium
import json
import sys

with studio_server() as base, chromium() as browser:
    root = base + '/docs/combat-research/'
    p = browser.new_page(viewport={'width':1320,'height':950}, device_scale_factor=1)
    p.set_default_timeout(40000)
    errors = []
    p.on('pageerror', lambda exc: errors.append(str(exc)))
    p.on('response', lambda r: errors.append((r.url,r.status)) if r.status >= 400 else None)
    def load(q, legacy=False):
        page = 'combat-pair.html' if legacy else 'combat-third.html'
        p.goto(root + page + '?view=' + q)
        p.wait_for_selector('#marks button')
        assert not errors,errors

    def shot(id):
        return p.eval_on_selector('#'+id,'c=>c.toDataURL()')

    if '--timing' in sys.argv:
        # Observe the slider independently. Exclude preparation and vary order.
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
        for trial in range(3):
            order=['second','live','keys','buffer']
            for scene,opts,keys in [('volley','rate=3&life=24&backdrop=light',[36,46,56,66]),
                                    ('zones','angle=90&wall=1&mode=mono',[125,126,127])]:
                for run in order[trial:]+order[:trial]:
                    legacy=run=='second'
                    load(f'{scene}&seed=5&{opts}&frame=0&run={"live" if legacy else run}&repeat=0',legacy)
                    assert p.input_value('#ratePlay')=='1'
                    assert p.locator('#left').bounding_box()['width']==480
                    total=int(p.get_attribute('#frame','max'))+1
                    p.click('#play')
                    p.wait_for_function("document.querySelector('#play').textContent==='처음부터'")
                    missing=sorted(set(range(total))-set(p.evaluate('trace'))-{0,total-1})
                    r=json.loads(p.get_attribute('#performance','data-report'))
                    assert not errors and r['count']+r['skip']==total
                    print(scene,trial,run,total,'skip',r['skip'],'observed',len(missing),
                          'key misses',sorted(set(keys)&set(missing)),'prep',int(r['prep']),
                          'MiB',round(r['bytes']/1048576,2),'mean/max ms',round(r['ms']/r['count'],2),round(r['max'],2),flush=True)
        sys.exit(0)
    # The old catalogue fragment and shared frame URLs remain usable.
    p.goto(base+'/docs/design-system/catalog.html#combat')
    p.wait_for_url(root+'index.html#combat')
    assert p.locator('#combat li').count()==4
    p.wait_for_selector('.preview:nth-of-type(1) canvas:visible')
    previews = p.eval_on_selector_all('.preview', 'as=>as.map(a=>[a.href,a.querySelector("canvas").toDataURL()])')
    assert len(previews)==3
    for width in (360, 768, 1320):
        p.set_viewport_size({'width':width,'height':950})
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    for (href, image), side in zip(previews,['left','right','right']):
        for link in [href,href.replace('/combat-research/','/design-system/')]:
            p.goto(link)
            p.wait_for_selector('#marks button')
            assert p.url.startswith(root) and shot(side)==image, link
    p.click('a[href="./index.html"]')
    p.click('a[href="./combat-third.html"]')
    p.wait_for_selector('#marks button')
    assert p.locator('#chapters a').count()==6
    cases=[
        'flight&route=bend&seed=17&mode=mono&frame=21',
        'hearth&seed=79&backdrop=light&frame=118',
        'signal&material=ice&delay=4&seed=5&frame=30',
        'signal&material=fire&delay=4&speed=360&distance=60&result=miss&frame=11',
        'signal&material=lightning&delay=4&distance=60&speed=360&result=cancel&frame=6',
        'volley&seed=17&life=24&rate=3&frame=45',
        'volley&seed=53&life=24&rate=2&mode=ink&frame=50',
        'volley&seed=5&life=60&rate=0&frame=70',
        'zones&angle=90&wall=1&mode=mono&frame=125',
        'zones&angle=45&wall=0&frame=126',
        'zones&angle=90&rank=cross&wall=1&frame=127',
        'jet&aim=edge&seed=79&frame=130&backdrop=light',
        'jet&aim=reverse&seed=53&mode=ink&frame=75',
        'jet&aim=fixed&seed=53&frame=278']
    for q in cases:
        load(q,True)
        old=shot('right')
        p.click('#thirdLink')
        p.wait_for_selector('#leftTitle')
        p.wait_for_selector('#marks button')
        assert old==shot('left'),q
        result=shot('right')
        if q.startswith(('flight','hearth')) or 'life=60' in q or 'fixed' in q:
            assert result==old,q
        p.click('#next')
        p.click('#prev')
        assert result==shot('right')
        p.reload()
        p.wait_for_selector('#marks button')
        assert result==shot('right')
        for select in ['step','layer']:
            for item in p.eval_on_selector_all('#'+select+' option','a=>a.map(x=>x.value)'):
                p.select_option('#'+select,item)
        for width in [360,1320]:
            p.set_viewport_size({'width':width,'height':900})
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors,errors
    for scenario in ['dodge','lost','late','correct']:
        load('signal&scenario='+scenario+'&frame=30')
        current=shot('right')
        p.reload()
        p.wait_for_selector('#marks button')
        assert current==shot('right')
    load('volley&seed=17&frame=45')
    p.click('#measure')
    p.wait_for_selector('#totals p')
    assert '37/39' in p.inner_text('#totals') and '34/39' in p.inner_text('#totals')
    assert p.input_value('#frame')=='45'
    load('volley&seed=53&step=last&frame=74')
    assert shot('left')!=shot('right')
    p.click('#original')
    assert p.input_value('#step')=='reduce'
    load('signal&seed=53&frame=0&distance=60')
    p.click('#play')
    p.wait_for_function("Number(document.querySelector('#frame').value)>50")
    p.wait_for_function("Number(document.querySelector('#frame').value)<10")
    p.click('#play')
    assert not errors,errors
    print(len(cases),'second-study captures, 4 synthetic cases, stepping, layers, 360px, links and loop OK')
