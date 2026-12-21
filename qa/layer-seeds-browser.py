"""VFX seed editing and output, using disposable storage and real renders."""
import json
from zipfile import ZipFile
from browser_tools import chromium, studio_server

with studio_server(isolated=True) as base, chromium() as browser:
    errors = []
    page = browser.new_page(viewport={"width": 1366, "height": 860})
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda dialog: dialog.accept())
    page.set_default_timeout(12000)
    url = base + '/pages/easy.html?layers=1'
    page.goto(url)
    page.wait_for_function('!!window.vfxEasy')

    def doc():
        return page.evaluate('vfxEasy.document')

    def history():
        return page.evaluate('vfxEasy.historyLength')

    def seed():
        return int(page.input_value('#vfx-seed'))

    def apply(value):
        page.fill('#vfx-seed', str(value))
        page.click('#vfx-seed-apply')

    def draw():
        page.wait_for_function('vfxEasy.stats?.colorPixels > 0 && Math.abs(vfxEasy.state.time-.42)<.00001')
        return page.locator('#easy-canvas').evaluate('c=>c.toDataURL()')

    def seek():
        page.locator('#seek').evaluate("el=>{el.value=.42;el.dispatchEvent(new Event('input'))}")

    page.click('#vfx-seed-toggle')
    assert page.is_disabled('#vfx-seed-loop')
    apply(177)
    page.click('[data-add-material="smoke"]')
    page.wait_for_function('vfxEasy.playing && vfxEasy.stats?.colorPixels>0')
    page.click('#play')
    assert seed() == 177 and page.is_enabled('#vfx-seed-loop')
    seek()
    original = draw()
    n = history()
    initial = seed()
    for bad in ['-1', '1.5', '', '4294967296']:
        apply(bad)
        assert page.get_attribute('#vfx-seed', 'aria-invalid') == 'true'
        assert history() == n and doc()['seed'] == initial
    page.locator('#vfx-seed').press('Escape')
    assert seed() == initial
    apply(42)
    changed = draw()
    assert doc()['seed'] == 42 and original != changed
    assert page.evaluate('vfxEasy.time') == .42
    assert history() == n+1
    page.click('#undo')
    seek()
    assert seed() == initial and draw() == original
    page.click('#vfx-seed-back')
    assert seed() == 42 and draw() == changed
    page.click('#vfx-seed-random')
    assert seed() != 42 and doc()['seed'] == seed()
    page.click('#vfx-seed-back')
    assert seed() == 42
    page.check('#vfx-seed-loop')
    previous = history()
    page.click('#play')
    page.wait_for_function("Number(document.querySelector('#vfx-seed').value)!==42")
    first = seed()
    page.wait_for_function("a=>Number(document.querySelector('#vfx-seed').value)!==a", arg=first)
    second = seed()
    assert doc()['seed'] == 42 and history() == previous
    page.click('#vfx-seed-lock')
    assert page.is_disabled('#vfx-seed-random') and page.is_disabled('#vfx-seed-loop')
    assert not page.is_checked('#vfx-seed-loop')
    assert seed() == doc()['seed'] == second and history() == previous+1
    page.click('#play')
    seek()
    fixed = draw()
    page.reload()
    page.wait_for_function('!!window.vfxEasy')
    page.click('#vfx-seed-toggle')
    seek()
    assert page.is_disabled('#vfx-seed-random') and seed() == second and draw() == fixed
    page.click('#vfx-seed-lock')
    assert page.is_enabled('#vfx-seed-random')
    apply(0)
    assert doc()['seed'] == 0
    page.check('#vfx-seed-loop')
    page.click('#play')
    page.wait_for_function("Number(document.querySelector('#vfx-seed').value)!==0")
    page.click('#play')
    assert doc()['seed'] == seed() and not page.is_checked('#vfx-seed-loop')
    page.click('[data-seed="73"]')
    assert doc()['seed'] == 73
    page.check('#vfx-seed-loop')
    page.click('#play')
    page.wait_for_function("Number(document.querySelector('#vfx-seed').value)!==73")
    choice = seed()
    page.click('#layer-export')
    assert not page.is_checked('#vfx-seed-loop') and doc()['seed'] == choice
    page.click('#play')
    page.click('#layer-export')
    page.click('#vfx-seed-back')
    assert doc()['seed'] == 73
    page.click('#layer-save')
    page.fill('#assembly-vfx-name', 'Seed 73')
    page.click('#save-assembly-vfx')
    assert page.is_visible('#view-stored-vfx')
    assert page.evaluate("""async()=>{const {listVfx}=await import('/studio/easy/vfx-library.js');
       return listVfx(localStorage).items.some(({document:d})=>d.name==='Seed 73' && d.seed===73)}""")
    with page.expect_download() as result:
        page.click('#save-document')
    assert json.loads(result.value.path().read_text(encoding='utf8'))['seed'] == 73
    page.click('#layer-export')
    with page.expect_download(timeout=60000) as result:
        page.click('#export-composite')
    with ZipFile(result.value.path()) as archive:
        name = next(n for n in archive.namelist() if n.endswith('.guided.json'))
        assert json.loads(archive.read(name))['seed'] == 73
    page.click('#layer-export')
    page.click('#tab-catalog')
    page.select_option('#material-family', 'fire')
    page.fill('#material-query', '연기')
    page.click('#material-results [data-id="fire/campfire#smoke-puff"]')
    page.click('#sample-add')
    assert page.inner_text('label[for=vfx-seed]') == '레이어 시드'
    before = doc()
    apply(1000000)
    assert doc() == before and page.get_attribute('#vfx-seed','aria-invalid') == 'true'
    apply(999999)
    assert doc()['cues'][-1]['options']['seed'] == 999999 and doc()['seed'] == 73
    assert doc()['cues'][0] == before['cues'][0]
    page.click('#vfx-seed-random')
    assert 0 <= seed() < 999999 and doc()['cues'][-1]['options']['seed'] == seed()
    for w in (320, 390, 750, 970, 1180, 1440):
        page.set_viewport_size({'width': w, 'height': 830})
        assert page.locator('#vfx-seeds').evaluate('e=>e.scrollWidth<=e.clientWidth+1'), w
    page.goto(base + '/pages/easy.html')
    page.wait_for_function('!!window.vfxEasy')
    assert page.is_hidden('#vfx-seed-toggle') and page.is_hidden('#vfx-seeds')
    assert not errors, errors
    print('PASS VFX seed editor: pixels, input, undo, random loops, pin, save, JSON, ZIP, local seed, mobile and skill isolation')
