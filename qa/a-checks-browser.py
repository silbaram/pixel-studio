"""A-6 aerial explosion checks. Use an isolated origin for all review edits."""
from browser_tools import chromium, studio_server

with studio_server(isolated=True) as base, chromium() as browser:
    page = browser.new_page(viewport={'width': 1200, 'height': 960})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(12000)
    url = base + '/docs/design-system/study.html?axis=cooling&checks=1&seed=5#fire'
    page.goto(url)

    def ready():
        page.wait_for_selector('#checkActions:visible')
        assert page.locator('#checkResults .finding').count() == 6

    ready()
    assert page.locator('#checkResults .warn').count() == 1
    assert '1050' in page.locator('#checkResults .finding').nth(2).inner_text()
    page.locator('#checkResults select').nth(2).select_option(label='수정 후 재검토')
    page.fill('#checkNote', 'QA 16-17')
    assert page.locator('#history button').count() == 0
    page.reload()
    ready()
    assert page.input_value('#checkNote') == 'QA 16-17'
    assert page.locator('#checkResults select').nth(2).input_value() == '수정 후 재검토'
    with page.expect_download() as result:
        page.click('#checkDownload')
    report = result.value.path().read_text(encoding='utf-8')
    assert 'QA 16-17' in report and '수정 후 재검토' in report and 'checks=1' in report
    assert '1050' in report and '불씨와 잔열' in report
    page.click('#single')
    page.locator('#checkResults .finding button').nth(2).click()
    assert page.input_value('#time') == '17'
    assert page.locator('#views [aria-pressed=true]').get_attribute('data-layer') == 'smoke'
    assert page.locator('#choices button').first.get_attribute('aria-pressed') == 'true'
    page.locator('#checkResults .finding button').nth(3).click()
    assert page.is_checked('#guide')
    assert page.locator('#choices button').last.get_attribute('aria-pressed') == 'true'
    page.select_option('#speed', '.25')
    page.select_option('#zoom', '2')
    page.uncheck('#loop')
    page.click('#checkPlay')
    page.wait_for_selector('#next:disabled')
    assert page.input_value('#time') == '59'
    assert page.input_value('#speed') == page.input_value('#zoom') == '1'
    assert not page.is_checked('#guide')
    assert page.locator('#views [aria-pressed=true]').get_attribute('data-layer') == 'all'
    page.select_option('#bg', 'bright')
    ready()
    assert page.input_value('#checkNote') == ''
    assert page.locator('#checkResults .info', has_text='배경 가림').count() == 2
    page.select_option('#bg', 'dark')
    page.click('[data-seed="17"]')
    page.click('[data-seed="3"]')
    ready()
    assert page.input_value('#checkNote') == ''
    page.click('[data-seed="5"]')
    ready()
    assert page.input_value('#checkNote') == 'QA 16-17'
    page.locator('#rise').press('ArrowRight')
    ready()
    assert page.input_value('#checkNote') == ''
    page.click('#soft')
    ready()
    assert page.input_value('#checkNote') == 'QA 16-17'
    page.click('#show-fire')
    assert not page.is_visible('#checks') and 'checks=' not in page.url
    page.click('#show-combine')
    ready()
    assert page.locator('#checkResults .warn').count() == 3
    assert page.input_value('#checkNote') == ''
    for w in (320, 390, 768, 940, 1200):
        page.set_viewport_size({'width': w, 'height': 900})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), w
    page.click('#checkToggle')
    assert not page.is_visible('#checks') and 'checks=' not in page.url
    assert not errors, errors
    print('PASS A-6: diagnostics, scene navigation, normal playback, isolated decisions, worksheet, mobile')
