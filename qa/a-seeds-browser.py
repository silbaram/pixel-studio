"""A-5 seed controls. Only the isolated test origin receives reviews."""
import json
from browser_tools import chromium, studio_server

errors = []
with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={'width': 1220, 'height': 950})
    page.set_default_timeout(9000)
    page.on('pageerror', lambda error: errors.append(str(error)))
    url = base + '/docs/design-system/study.html?axis=cooling'
    page.goto(url + '&seed=0#fire')
    page.wait_for_selector('#art canvas')

    def images():
        return page.locator('#art canvas:visible').evaluate_all('cs=>cs.map(c=>c.toDataURL())')

    def seed():
        return page.input_value('#seed')

    zero = images()
    assert seed() == '0'
    assert len(zero) == 2
    for bad in ['-1', '0.5', 'NaN', '', '4294967296', '1e6']:
        page.fill('#seed', bad)
        page.click('#applySeed')
        assert page.is_visible('#seedError') and images() == zero and 'seed=0' in page.url
    page.locator('#seed').press('Escape')
    assert seed() == '0' and not page.is_visible('#seedError')
    page.fill('#seed', '0042')
    page.locator('#seed').press('Enter')
    custom = images()
    assert seed() == '42' and 'seed=42' in page.url
    assert all(a != b for a, b in zip(zero, custom))
    page.fill('#note', 'keep a draft for 42')
    page.click('#randomSeed')
    value = seed()
    assert value != '42' and 0 <= int(value) <= 4294967295
    assert page.input_value('#note') == ''
    page.click('#previousSeed')
    assert seed() == '42' and images() == custom
    assert page.input_value('#note') == 'keep a draft for 42'
    page.click('#next')
    page.click('#lockSeed')
    assert page.locator('#seed').is_editable() is False
    for selector in ['#applySeed', '#randomSeed', '#previousSeed', '#randomLoop', '[data-seed="5"]']:
        assert page.is_disabled(selector)
    page.click('#show-smoke')
    assert seed() == '42' and 'locked=1' in page.url
    page.click('#show-combine')
    page.click('#cooling')
    assert images() == custom and page.is_disabled('#randomSeed')
    page.reload()
    page.wait_for_selector('#art canvas')
    assert seed() == '42' and images() == custom and page.is_disabled('#randomSeed')
    page.click('#lockSeed')
    page.fill('#seed', '4294967295')
    page.click('#applySeed')
    assert seed() == '4294967295'
    maximum = images()
    for select in page.locator('#fields select').all():
        select.select_option(index=1)
    page.fill('#note', 'custom seed QA')
    page.click('#save')
    page.uncheck('#loop')
    page.check('#randomLoop')
    assert page.is_checked('#loop')
    # Observe two complete loops, with both panes on the same clock.
    runs = page.evaluate("""async()=>{
      const list=[],time=document.querySelector('#time'),seed=document.querySelector('#seed');
      const play=document.querySelector('#run');
      play.click();
      const start=performance.now();
      let last=-1;
      while(performance.now()-start<8000){
        const t=Number(time.value);
        if(t!==last){
          if(t===0)list.push([]);
          list.at(-1).push([t,seed.value,...Array.from(document.querySelectorAll('figcaption small'),s=>s.textContent)]);
          last=t;
          if(list.length===3)break;
        }
        await new Promise(requestAnimationFrame);
      }
      play.click();
      return list;
    }""")
    assert len(runs) == 3
    for frames in runs[:2]:
        assert [f[0] for f in frames] == list(range(60))
        assert len(set(f[1] for f in frames)) == 1
        assert all(f[2] == f[3] == str(f[0])+'번' for f in frames)
    assert runs[0][0][1] == '4294967295'
    assert runs[0][0][1] != runs[1][0][1] != runs[2][0][1]
    assert 'seed='+seed() in page.url or seed() == '5'
    assert page.input_value('#note') == ''
    page.click('#lockSeed')
    assert not page.is_checked('#randomLoop')
    page.click('#lockSeed')
    page.click('#previousSeed')
    assert seed() == runs[1][0][1]
    page.check('#randomLoop')
    page.fill('#note', 'typing stops shuffle')
    assert not page.is_checked('#randomLoop')
    page.reload()
    page.wait_for_selector('#art canvas')
    page.click('summary')
    page.click('#history button')
    assert seed() == '4294967295' and images() == maximum
    assert page.input_value('#note') == 'custom seed QA'
    with page.expect_download() as result:
        page.click('#export')
    data = json.loads(result.value.path().read_text(encoding='utf8'))
    assert data['entries'][0]['seed'] == 4294967295
    page.goto(url + '&seed=-2#fire')
    page.wait_for_selector('#seedError')
    assert seed() == '5'
    for w in (320, 375, 605, 820, 1080):
        page.set_viewport_size({'width': w, 'height': 840})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), w
    assert not errors, errors
    print('PASS A-5 seeds: input, pin, deterministic reopen, previous, synchronized loop changes, reviews and mobile')
