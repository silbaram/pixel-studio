"""The first playback of a new browser. It stops the screen once while the opening plays, to prepare its graphics: every picture of the opening still comes on the screen, in order and long enough to be seen, and nothing after it is hurried. The first run of each new browser profile counts and is printed apart from the next one in the same browser."""
import json
from statistics import linear_regression, median
from tempfile import TemporaryDirectory
from browser_tools import chromium, studio_server
from playback_checks import finish, interrupted, start, works
from smoke_masses_checks import errors

opening = 6  # F1 to F6: the clock of the editor waits for the screen in the first 0.2 s


def on_screen(laps, drawn, refreshes):
    """How long each 1/30 s was on the screen, the pauses of the screen in the opening, and the speed after it."""
    own = laps[0]["from"]
    assert drawn[own][0] == 0, drawn[own]
    shown, ran, order, came, paused = {}, {}, [], {}, 0
    for (at, n, was), (until, _, then) in zip(refreshes, refreshes[1:]):
        if n < own:
            continue
        # The refresh that first had this drawing on the canvas.
        came.setdefault(n, at)
        frame = int(drawn[n][0]*30+1e-6)
        if until-at > 35 and frame <= opening:
            paused += until-at
        shown[frame] = shown.get(frame, 0)+until-at
        ran[frame] = ran.get(frame, 0)+then-was
        order += [frame] if order[-1:] != [frame] else []
    lost = [n for n in range(opening+1) if n not in shown]
    # From many pictures: a single one that came a refresh late is no slower clock.
    ats, times = zip(*[(at, drawn[n][0]*1000) for n, at in came.items() if drawn[n][0] > .25])
    speed = linear_regression(ats, times).slope
    late = median(at-time for at, time in zip(ats[:9], times[:9]))-came[own]
    text = f"lost {lost or 0}, F1-F{opening} on the screen for {' '.join(str(round(shown.get(n, 0))) for n in range(1, opening+1))} ms, screen paused {paused:.0f} ms, clock {late:.0f} ms behind afterwards, then {speed:.3f}x"
    if any(abs(ran.get(n, 0)-shown.get(n, 0)) > 8 for n in range(1, opening+1)):
        text += f". The page came late to a refresh: {' '.join(str(round(ran.get(n, 0))) for n in range(1, opening+1))} ms between its callbacks"
    return lost, shown, order, paused, late, speed, text


def faults(lost, shown, order, paused, late, speed, _):
    found = [f"F{n} never came" for n in lost]
    if order != sorted(order):
        found.append(f"out of order {order}")
    # Two refreshes of a common screen.
    found += [f"F{n} for {shown[n]:.1f} ms" for n in range(1, opening+1) if n in shown and shown[n] <= 17]
    # Only the pause is added, and it is not made up for later.
    if late >= paused+45:
        found.append(f"{late:.0f} ms behind after a pause of {paused:.0f} ms")
    if abs(speed-1) >= .03:
        found.append(f"then {speed:.3f}x")
    return found


def seen(page):
    result = on_screen(*page.evaluate("[laps,plays.drawn,plays.refreshes]"))
    print("   ", result[-1], flush=True)
    assert not (found := faults(*result)), found


def self_check():
    """What this check accepts and refuses, on refreshes of a 75 Hz screen that are made up."""
    pace = 40/3

    def judge(change=lambda times: times, ran=lambda n: 1):
        times = change([n*pace/1000 for n in range(46)])
        drawn = [[time, 0, 0, 0] for time in times]
        return faults(*on_screen([{"from": 0}], drawn, [[1000+n*pace, n, 1000+n*pace+ran(n)] for n in range(46)]))

    def swap(times, old, new):
        """The refreshes that showed picture `old` show picture `new(0)`, `new(1)`, ... instead."""
        at = [n for n, time in enumerate(times) if int(time*30+1e-6) == old]
        return [new(n-at[0])/30+.001 if n in at else time for n, time in enumerate(times)]

    assert judge() == []
    # The page came 12 ms late to one refresh. The screen kept its pace.
    assert judge(ran=lambda n: 12 if n == 3 else 1) == []
    assert judge(lambda t: swap(t, 3, lambda n: 2)) == ["F3 never came"]
    assert judge(lambda t: swap(t, 6, lambda n: 6 if n == 2 else 5)) == ["F6 for 13.3 ms"]
    assert judge(lambda t: swap(t, 4, lambda n: 4 if n else 2))[0].startswith("out of order")
    assert judge(lambda t: [0]*6+t[:-6]) == ["80 ms behind after a pause of 0 ms"]
    # The last picture came one refresh late. A clock that is 4% too fast or too slow is something else.
    assert judge(lambda t: t[:-1]+t[-2:-1]) == []
    for rate in (.96, 1.04):
        assert judge(lambda t: [min(time, .2)+max(0, time-.2)*rate for time in t]) == [f"then {rate:.3f}x"]
    print("PASS a late page is no fault; a lost, short, misplaced or late picture and a wrong speed are")


def in_the_pause(browser, base, work):
    page = start(browser, base, "open", json.dumps(work), pause=[45, 600])
    page.wait_for_function("performance.now()-plays.drawn[laps[0]?.from]?.at(-1)>100", polling=10)
    assert page.evaluate("vfxEasy.playing&&vfxEasy.time>0&&vfxEasy.time<.1")
    return page


self_check()
with studio_server(isolated=True) as base, TemporaryDirectory() as target:
    with chromium() as browser:
        found = works(browser, base, target)
    print("  the first playback of a new browser, and the next one in it")
    for kind, pair in found.items():
        for form, work in zip(("original", "new drawing"), pair):
            print("   ", kind, form)
            with chromium() as browser:
                for turn in range(2):
                    page = start(browser, base, "open", json.dumps(work))
                    page.wait_for_function("laps.length>0&&!vfxEasy.playing" if not turn else "laps.length>0&&vfxEasy.time>.8")
                    seen(page)
                    if not turn:
                        first, end = page.evaluate("[plays.drawn[laps[0].from][3],laps[0].end]")
                        assert 3.55 < (end-first)/1000 < 3.8, (first, end)
                    finish(page)
    print("PASS the opening of a new browser, on the screen in order")
    with chromium() as browser:
        for after in (0, 25, 45, 70, 110):
            for kind, long in (("dust", 55), ("whole", 120)):
                print(f"    {kind} new drawing, the screen stopped {long} ms, {after} ms after the first picture")
                page = start(browser, base, "open", json.dumps(found[kind][1]), pause=[after, long])
                page.wait_for_function("laps.length>0&&vfxEasy.time>.6")
                seen(page)
                finish(page)
        print("PASS a pause of the screen anywhere in the opening")
        interrupted(lambda: in_the_pause(browser, base, found["dust"][1]), found["dust"][1], found["dust"][0])
        print("PASS stop, seek, version, undo, another file and seed during the pause")
    assert not errors, errors
