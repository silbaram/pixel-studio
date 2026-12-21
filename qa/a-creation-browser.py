"""A-5 creation lab. All review data lives on a temporary origin."""
import json
from browser_tools import chromium, studio_server

errors = []
with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={"width": 1220, "height": 980})
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(9000)
    url = base + '/docs/design-system/study.html'
    page.goto(url + '#smoke')
    page.wait_for_selector('#art canvas')
    assert page.evaluate('scrollY') == 0
    assert page.locator('#art canvas:visible').count() == 3
    assert page.input_value('#time') == '17'

    def images():
        return page.locator('#art canvas:visible').evaluate_all('list=>list.map(c=>c.toDataURL())')

    def fits():
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), page.viewport_size
        assert page.locator('#art canvas:visible').evaluate_all("""list=>list.every(c=>{
            const box=c.getBoundingClientRect(),p=c.parentElement.getBoundingClientRect();
            return box.left>=p.left-.5&&box.right<=p.right+.5&&box.width===264;
        })"""), page.viewport_size

    first = images()
    assert len(set(first)) == 3
    page.click('#single')
    assert images() == first[2:]
    page.keyboard.press("ArrowLeft")
    assert images() == first[1:2]
    page.click('#art canvas:visible')
    assert images() == first[2:]
    page.click('#side')
    for a, tick in [('phase', '78'), ('end', '134'), ('start', '46')]:
        page.select_option('#align', a)
        assert page.locator('figcaption small').first.inner_text() == tick+'번'
        if a == 'phase':
            assert '압축' in page.inner_text('#mode')
        if a == 'start':
            assert images() == first
    page.click('[data-seed="17"]')
    page.select_option('#bg', 'arena')
    page.select_option('#align', 'end')
    page.fill('#note', 'QA temp')
    page.select_option('#bg', 'bright')
    assert page.input_value('#note') == ''
    page.select_option('#bg', 'arena')
    assert page.input_value('#note') == 'QA temp'
    page.select_option('#zoom', '3')
    assert page.locator('canvas').first.evaluate('c=>c.getBoundingClientRect().width') == 792
    page.select_option('#zoom', '1')
    page.uncheck('#loop')
    page.click('#run')
    page.wait_for_selector('#next:disabled')
    assert page.input_value('#time') == '40'
    page.click('#prev')
    assert page.input_value('#time') == '39'
    for select in page.locator('#fields select').all():
        select.select_option(index=1)
    page.click('#save')
    assert '1건' in page.inner_text('#count')
    page.reload()
    page.wait_for_selector('#art canvas')
    assert page.input_value('#note') == 'QA temp'
    assert page.input_value('#seed') == '17' and page.input_value('#align') == 'end'
    page.fill('#note', 'QA updated')
    page.click('#save')
    page.click('[data-seed="5"]')
    page.select_option('#bg', 'dark')
    for k in ('smoke', 'fire'):
        page.click('#show-'+k)
        assert len(set(images())) == 3
        for axis in ('contour' if k == 'smoke' else 'shape', 'motion',
                     'onset' if k == 'smoke' else 'timing', 'shade', 'material',
                     'grain' if k == 'smoke' else 'detail'):
            page.click(f'#views [data-axis="{axis}"]')
            pair = images()
            assert len(set(pair)) == 2
            assert page.locator('select[name=decision]').count() == 1
            page.click('#next')
            page.click('#prev')
            assert images() == pair
        for w in (320, 390, 618, 876, 936, 1180):
            page.set_viewport_size({'width': w, 'height': 900})
            fits()
    page.click('summary')
    page.click('#history button')
    assert page.input_value('#note') == 'QA updated'
    with page.expect_download() as res:
        page.click('#export')
    data = json.loads(res.value.path().read_text(encoding='utf8'))
    assert data['study'] == 'A-5-creation' and len(data['entries']) == 1
    row = data['entries'][0]
    assert row['seed'] == 17 and row['align'] == 'end' and row['bg'] == 'arena'
    assert row['answers']['note'] == 'QA updated'
    page.set_viewport_size({'width': 375, 'height': 812})
    page.goto(url+'?axis=timing&seed=73#fire')
    page.wait_for_selector('#art canvas:visible')
    assert page.locator('#art canvas:visible').count() == 1
    assert page.input_value('#time') == '5'
    page.click('#side')
    fits()
    page.click('[data-axis="flame"]')
    assert 'axis=flame' in page.url
    assert page.input_value('#time') == '8'
    assert page.locator('figcaption b').all_text_contents() == ['이전 독립 불꽃', '새 불길과 불씨']
    pair = images()
    assert len(set(pair)) == 2
    assert page.locator('#fields select').count() == 3
    for select in page.locator('#fields select').all():
        select.select_option(index=1)
    page.fill('#note', 'QA isolated flames')
    page.click('#save')
    page.click('[data-axis="all"]')
    assert page.input_value('#note') == ''
    page.click('[data-axis="flame"]')
    page.reload()
    page.wait_for_selector('#art canvas:visible')
    assert images() == pair and page.input_value('#note') == 'QA isolated flames'
    page.click('#single')
    assert images() == pair[1:]
    page.keyboard.press('ArrowLeft')
    assert images() == pair[:1]
    page.click('#events [value="23"]')
    page.click('#side')
    assert len(set(images())) == 2
    page.click('#show-combine')
    page.click('summary')
    page.locator('#history button', has_text='불길만 비교').click()
    assert images() == pair and page.input_value('#seed') == '73'
    with page.expect_download() as result:
        page.click('#export')
    data = json.loads(result.value.path().read_text(encoding='utf8'))
    row, = [r for r in data['entries'] if r['axis'] == 'flame']
    assert row['answers']['preference'] == '새 불길과 불씨' and 'reveal' not in row
    assert page.locator('[data-axis="dissolve"]').count() == 0
    assert page.locator('[data-axis="contour"]').count() == 0
    assert not page.is_visible('#flatLabel')
    page.click('#show-smoke')
    assert page.locator('[data-axis="flame"]').count() == 0
    for w in (320, 390, 610, 876, 940, 1180):
        page.set_viewport_size({'width': w, 'height': 900})
        fits()
    page.click('[data-axis="dissolve"]')
    assert 'axis=dissolve' in page.url and page.input_value('#time') == '34'
    pair = images()
    assert len(set(pair)) == 2
    page.click('#events [value="13"]')
    assert len(set(images())) == 1
    page.click('#events [value="34"]')
    for select in page.locator('#fields select').all():
        select.select_option(index=1)
    page.fill('#note', 'QA dissolve')
    page.click('#save')
    page.click('[data-axis="material"]')
    assert page.input_value('#note') == ''
    page.click('#events [value="13"]')
    assert len(set(images())) == 2
    page.reload()
    page.wait_for_selector('#art canvas')
    page.click('summary')
    page.locator('#history button', has_text='소멸만 비교').click()
    assert images() == pair and page.input_value('#note') == 'QA dissolve'
    assert page.input_value('select[name=preference]') == '풀리며 사라짐'
    page.click('[data-axis="contour"]')
    assert page.input_value('#time') == '29' and not page.is_checked('#flat')
    outline = images()
    assert len(set(outline)) == 2
    for select in page.locator('#fields select').all():
        select.select_option(index=1)
    page.fill('#note', 'QA contour')
    page.click('#save')
    page.click('#single')
    page.keyboard.press('ArrowRight')
    page.check('#flat')
    assert page.input_value('#time') == '29' and 'axis=shape' in page.url
    assert images() != outline[1:] and page.input_value('#note') == ''
    page.uncheck('#flat')
    assert images() == outline[1:] and page.input_value('#note') == 'QA contour'
    page.click('#side')
    page.check('#flat')
    assert images()[0] == outline[0]
    for select in page.locator('#fields select').all():
        select.select_option(index=1)
    page.fill('#note', 'QA legacy shape')
    page.click('#save')
    page.reload()
    page.wait_for_selector('#art canvas')
    assert page.is_checked('#flat') and page.input_value('#note') == 'QA legacy shape'
    page.click('summary')
    page.locator('#history button', has_text='실루엣 비교').click()
    assert not page.is_checked('#flat') and images() == outline
    assert page.input_value('#note') == 'QA contour'

    def check_smoke_variants(group, first, second, first_mark, second_mark, label):
        tab = f'[data-axis="{first}"]'
        menu = f'#{group}Cut'
        page.click(tab)
        assert page.input_value('#time') == first_mark and page.input_value(menu) == first
        assert not page.is_visible('#flatLabel')
        assert page.locator('#timingCut:visible, #detailCut:visible').count() == 1
        shots = {}
        for axis in (first, second, group):
            page.select_option(menu, axis)
            assert 'axis=' + axis in page.url and page.input_value('#time') == first_mark
            assert page.input_value('#note') == ''
            shots[axis] = images()
            for select in page.locator('#fields select').all():
                select.select_option(index=1)
            page.fill('#note', 'QA ' + axis)
            page.click('#save')
        assert len({pair[0] for pair in shots.values()}) == 1
        assert len({pair[1] for pair in shots.values()}) == 3
        page.click('#single')
        page.keyboard.press('ArrowRight')
        page.select_option(menu, second)
        assert images() == shots[second][1:]
        page.click('#side')
        page.reload()
        page.wait_for_selector('#art canvas')
        assert page.input_value('#time') == second_mark and page.input_value('#note') == 'QA ' + second
        assert page.input_value(menu) == second
        page.click('summary')
        page.locator('#history button', has_text=label).click()
        assert images() == shots[first] and page.input_value('#note') == 'QA ' + first
        assert page.locator(tab).get_attribute('aria-pressed') == 'true'
        return set(shots)

    variants = check_smoke_variants('timing', 'onset', 'expansion', '11', '12', '발생 시점')
    variants |= check_smoke_variants('detail', 'grain', 'wisps', '20', '25', '표면의 작은 결')
    with page.expect_download() as result:
        page.click('#export')
    data = json.loads(result.value.path().read_text(encoding='utf8'))
    assert {r['axis']: r['answers']['note'] for r in data['entries'] if r['axis'] in variants} == {
        axis: 'QA ' + axis for axis in variants}
    page.click('#show-fire')
    assert not page.is_visible('#flatLabel')
    assert not page.is_visible('#timingLabel')
    assert not page.is_visible('#detailLabel')
    assert page.locator('[data-axis="onset"]').count() == 0
    assert page.locator('[data-axis="grain"]').count() == 0
    page.click('[data-axis="flame"]')
    page.click('#side')
    chosen = images()[1]
    groups = [('flame-rim', 'flame-shape'), ('flame-flow', 'flame-motion'), ('flame-timing',),
              ('flame-shade', 'burst-white'), ('flame-material',), ('flame-detail', 'burst-embers')]
    cuts = [axis for group in groups for axis in group]
    assert page.locator('[data-axis^="flame-"]').count() == 6
    for group in groups:
        tab = f'[data-axis="{group[0]}"]'
        page.click(tab)
        assert page.is_visible('#flameLabel') == (len(group) > 1)
        mark = page.input_value('#time')
        initial = images()
        for axis in group:
            if axis != group[0]:
                page.select_option('#flameCut', axis)
                assert page.input_value('#time') == mark
                if axis.startswith('flame-'):
                    assert images()[0] == initial[0] and images()[1] != initial[1]
            assert page.locator(tab).get_attribute('aria-pressed') == 'true'
            assert 'axis=' + axis in page.url
            assert page.get_attribute('#time', 'max') == ('59' if axis.startswith('burst-') else '33')
            assert page.input_value('#note') == ''
            assert len(set(images())) == 2
            assert page.locator('#fields select').count() == 3
            for select in page.locator('#fields select').all():
                select.select_option(index=1)
            page.fill('#note', 'QA ' + axis)
            page.click('#save')
        if len(group) > 1:
            if group[1].startswith('burst-'):
                page.click('#events [value="46"]')
            page.select_option('#flameCut', group[0])
            assert images() == initial
            assert page.input_value('#note') == 'QA ' + group[0]
        page.click('#events [value="8"]')
        assert images()[0] == chosen
    page.click('[data-axis="flame-rim"]')
    page.select_option('#flameCut', 'flame-shape')
    page.click('#events [value="8"]')
    page.click('#single')
    assert images() == [chosen]
    page.keyboard.press('ArrowRight')
    assert images() != [chosen]
    page.click('#side')
    page.reload()
    page.wait_for_selector('#art canvas')
    assert images()[0] == chosen and page.input_value('#note') == 'QA flame-shape'
    for w in (320, 390, 876, 1220):
        page.set_viewport_size({'width': w, 'height': 900})
        fits()
    page.click('summary')
    page.locator('#history button', has_text='불길 · 움직임').click()
    assert page.input_value('#note') == 'QA flame-motion'
    assert page.input_value('#flameCut') == 'flame-motion'
    page.locator('#history button', has_text='불씨 · 전체 조합').click()
    assert page.input_value('#note') == 'QA burst-embers'
    assert page.input_value('#flameCut') == 'burst-embers'
    assert page.get_attribute('#time', 'max') == '59'
    page.reload()
    page.wait_for_selector('#art canvas')
    assert page.input_value('#note') == 'QA burst-embers'
    with page.expect_download() as result:
        page.click('#export')
    data = json.loads(result.value.path().read_text(encoding='utf8'))
    assert {r['axis']: r['answers']['note'] for r in data['entries'] if r['axis'] in cuts} == {
        axis: 'QA ' + axis for axis in cuts}
    page.click('[data-axis="all"]')
    assert page.locator('[data-axis="flame-rim"]').count() == 0
    assert not page.is_visible('#flameLabel')
    assert page.locator('[data-axis="shape"]').count() == 1
    assert not errors, errors
    print('PASS A-5 creation: six isolated flame variants, smoke dissolve, contour, timing and detail, legacy views, single view, storage, JSON, responsive widths')
