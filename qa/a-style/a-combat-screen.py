"""Reproduce coverage and final pixel measurements in a real browser."""
from studio_checks import chromium, studio_server
import json

with studio_server() as base, chromium() as browser:
    p = browser.new_page()
    p.goto(base + '/docs/combat-research/combat-lab.html?view=flight&frame=0')
    p.evaluate("async()=>{window.measure=await import('/qa/a-style/a-combat-screen.mjs')}")
    for test in [[24, 3, 'front'], [24, 3, 'add'], [24, 3, 'full'], [24, 3, 'reduce'], [24, 2, 'full'],
                 [60, 0, 'full'], [60, 3, 'full'], [24, 3, 'full', 'ink', 'light']]:
        results = p.evaluate("args=>measure.volley(...args)", test)
        print(test, json.dumps(results, separators=(',', ':')), flush=True)
    for view, n, options in [
        ('zones', 125, {'angle': a, 'wall': wall, 'mode': 'mono'})
        for a in (45, 90) for wall in (False, True)
    ] + [('zones', 125, {'wall': True, 'rank': 'cross', 'angle': 90}),
         ('zones', 125, {'wall': True, 'angle': 90, 'step': 'floor'}),
         ('volley', 45, {}), ('volley', 45, {'step': 'front'}), ('volley', 70, {'rate': 0, 'life': 60}),
         ('volley', 52, {'rate': 0, 'fog': 'ground', 'step': 'feet'}),
         ('hearth', 84, {}), ('hearth', 118, {})]:
        print(view, n, options, p.evaluate("a=>measure.checkScene(...a)", [{'view':view, **options}, n]))
