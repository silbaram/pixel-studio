"""A-5 fire and smoke. Use a temporary origin for all feedback."""
import json
from browser_tools import chromium, studio_server

errors = []
with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1220, "height": 960})
    page.set_default_timeout(9000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    url = base + '/docs/design-system/study.html'

    def images():
        return page.locator('#art canvas:visible').evaluate_all('cs=>cs.map(c=>c.toDataURL())')

    def save_review(note):
        page.fill('#note', note)
        for select in page.locator('#fields select').all():
            select.select_option(index=1)
        page.click('#save')

    page.goto(url + '#fire')
    page.wait_for_selector('#art canvas')
    save_review('original')
    page.click('#show-combine')
    assert page.input_value('#note') == ''
    assert page.input_value('#time') == '15'
    assert page.get_attribute('#time', 'max') == '59'
    first = images()
    assert len(set(first)) == 2
    page.fill('#note', 'temporary')
    for layer in ['fire', 'embers', 'smoke', 'all']:
        page.click('[data-layer='+layer+']')
        assert page.input_value('#time') == '15'
        assert page.input_value('#note') == 'temporary'
        pair = images()
        assert len(set(pair)) == (1 if layer == 'embers' else 2)
        assert (pair == first) == (layer == 'all')
    page.check('#guide')
    assert images() != first and '확인용' in page.inner_text('#mode')
    page.click('[data-layer=smoke]')
    page.uncheck('#loop')
    page.click('#run')
    page.wait_for_selector('#next:disabled')
    assert page.input_value('#time') == '59'
    assert page.locator('figcaption small').first.inner_text() == '재생 종료'
    assert len(set(images())) == 1
    save_review('composition')
    assert '2건' in page.inner_text('#count')
    page.reload()
    page.wait_for_selector('#art canvas')
    assert page.get_attribute('[data-layer=smoke]', 'aria-pressed') == 'true'
    assert page.input_value('#note') == 'composition'
    page.click('[data-layer=all]')
    assert images() == first
    page.click('#single')
    assert images() == first[1:]
    page.keyboard.press('ArrowLeft')
    assert images() == first[:1]
    page.click('#side')
    for s, b in [('3', 'bright'), ('17', 'gray'), ('73', 'arena')]:
        page.click('[data-seed="'+s+'"]')
        page.select_option('#bg', b)
        assert page.input_value('#note') == ''
        page.click('#events button:last-child')
        assert page.input_value('#time') == '46'
        assert len(set(images())) == 2
        page.click('#events [value="15"]')
        assert page.input_value('#time') == '15'
    page.click('#show-fire')
    assert not page.is_visible('#guideLabel')
    page.click('summary')
    page.locator('#history button').last.click()
    assert page.input_value('#note') == 'original'
    page.locator('#history button').first.click()
    assert page.input_value('#note') == 'composition'
    assert images() == first
    with page.expect_download() as result:
        page.click('#export')
    entries = json.loads(result.value.path().read_text(encoding='utf8'))['entries']
    assert len(entries) == 2
    row = next(r for r in entries if r['axis'] == 'combine')
    assert row['layerAtSave'] == 'smoke' and row['guideAtSave'] and not row['watchedAtNativeSpeed']
    assert set(row['answers']) == {'space', 'motion', 'lighting', 'brightness', 'transition', 'preference', 'note'}
    page.click('#tune')
    assert page.is_visible('#reveal') and page.input_value('#time') == '14'
    assert page.input_value('#note') == ''
    soft = images()
    assert len(set(soft)) == 2
    page.click('#resetReveal')
    assert page.input_value('#rise') == '6' and images() == [soft[0], soft[0]]
    page.click('#soft')
    assert page.input_value('#rise') == '14' and images() == soft
    page.click('[data-layer=fire]')
    assert not page.is_visible('#reveal') and len(set(images())) == 1
    page.click('[data-layer=all]')
    page.locator('#delay').press('ArrowRight')
    page.locator('#rise').press('ArrowLeft')
    assert page.input_value('#delay') == '1' and page.input_value('#rise') == '13'
    changed = images()
    assert changed[0] == soft[0] and changed[1] != soft[1]
    assert page.input_value('#time') == '14'
    save_review('timing')
    assert '3건' in page.inner_text('#count')
    page.reload()
    page.wait_for_selector('#reveal')
    assert images() == changed and page.input_value('#note') == 'timing'
    page.click('#soft')
    assert page.input_value('#note') == ''
    page.click('#tune')
    assert images() == first and page.input_value('#note') == 'composition'
    if not page.is_visible('#history'):
        page.click('summary')
    page.locator('#history button').first.click()
    assert images() == changed
    with page.expect_download() as result:
        page.click('#export')
    entries = json.loads(result.value.path().read_text(encoding='utf8'))['entries']
    assert [e['reveal'] for e in entries if 'reveal' in e] == [{'delay': 1, 'rise': 13}]
    page.click('#events button:last-child')
    assert len(set(images())) == 1 and page.locator('figcaption small').first.inner_text() == '46번'
    page.click('#soft')
    page.click('#events [value="19"]')
    previous = images()[1]
    page.click('#cooling')
    assert page.input_value('#time') == '18' and page.input_value('#rise') == '14'
    assert page.input_value('#note') == ''
    cooled = images()
    assert len(set(cooled)) == 2
    page.click('#next')
    assert images()[0] == previous
    page.click('#prev')
    page.click('[data-layer=embers]')
    assert len(set(images())) == 1
    page.click('[data-layer=fire]')
    assert len(set(images())) == 2
    page.click('[data-layer=all]')
    page.locator('#rise').press('Home')
    assert all(a != b for a, b in zip(cooled, images()))
    page.click('#soft')
    assert images() == cooled
    save_review('cooling')
    assert '4건' in page.inner_text('#count')
    page.reload()
    page.wait_for_selector('#reveal')
    assert images() == cooled and page.input_value('#note') == 'cooling'
    page.click('#cooling')
    assert images() == soft
    page.click('#tune')
    assert images() == first
    page.click('summary')
    page.locator('#history button').first.click()
    assert images() == cooled
    with page.expect_download() as result:
        page.click('#export')
    entries = json.loads(result.value.path().read_text(encoding='utf8'))['entries']
    heat = next(e for e in entries if e['axis'] == 'cooling')
    assert heat['reveal'] == {'delay': 0, 'rise': 14} and heat['answers']['note'] == 'cooling'
    page.set_viewport_size({'width': 320, 'height': 800})
    page.goto(url+'?axis=combine&layer=smoke#fire')
    page.wait_for_selector('#art canvas:visible')
    assert len(images()) == 1
    page.click('#tune')
    page.click('#choices button:first-child')
    page.locator('#rise').press('Home')
    assert page.get_attribute('#choices button:last-child', 'aria-pressed') == 'true'
    assert page.input_value('#rise') == '4'
    page.click('#side')
    page.click('#cooling')
    for w in (320, 375, 604, 876, 980):
        page.set_viewport_size({'width': w, 'height': 800})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), w
        assert page.locator('#art canvas').evaluate_all('cs=>cs.every(c=>c.getBoundingClientRect().width===264)')
    assert not errors, errors
    print('PASS A-5 combination: four layers, alignment, guide, playback, adjustable reveal, old and new feedback, JSON, mobile')
