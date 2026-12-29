"""Cannon shot: the original, the original in a taller frame and the rolling gun smoke side by side, and the new drawing chosen in every place."""
from shot_dirt_checks import errors, open_page, run

label = "말리는 포연"


def still(page, seed, frame, now, numbers):
    lost, differ = numbers("outside"), numbers("differ")
    for kind in ("cloud", "whole"):
        # Only what the original frame cut off is new, and nothing inside it moves.
        assert differ[f"{kind}/margin"] == 0 and lost[f"{kind}/margin"] == lost[f"{kind}/original"], (seed, frame, kind)
        for back in ("dark", "bright"):
            assert (now[f"{kind}/margin/{back}"] != now[f"{kind}/original/{back}"]) == (lost[f"{kind}/original"] > 0), (seed, frame, kind)
    assert lost["cloud/original"] > 0 or frame < 60 or seed == 53, (seed, frame)


def ball(browser, base, case):
    """The still of this material is the muzzle flash of frame 0, which stays. The ball differs once it flies."""
    page = open_page(browser)
    page.goto(base+"/pages/materials.html?part=projectiles%2Fcannonball%23solid")
    choice = page.locator("#single-variants .edition-control select")
    choice.wait_for()
    # The candidate is shown in a window one cell wider and taller, at the right and above. The pictures are compared inside the window of the original.
    size = lambda: page.evaluate("()=>[document.querySelector('#canvas').width,document.querySelector('#canvas').height]")
    window = size()
    picture = lambda: page.evaluate("""([w,h])=>{
      const from=document.querySelector('#canvas'),to=Object.assign(document.createElement('canvas'),{width:w,height:h});
      to.getContext('2d').drawImage(from,0,h-from.height);
      return to.toDataURL();
    }""", window)
    def at(frame):
        page.locator("#time").evaluate("(e,n)=>{e.value=n;e.dispatchEvent(new Event('input',{bubbles:true}));}", frame)
        return picture()
    plain = [at(0), at(6), at(12)]
    choice.select_option(case["edition"])
    now = [at(0), at(6), at(12)]
    assert size() == [window[0]+1, window[1]+1]
    assert now[0] == plain[0] and now[1] != plain[1] and now[2] != plain[2]
    choice.select_option("")
    assert [at(0), at(6), at(12)] == plain and size() == window and not errors
    page.close()
    print("PASS the ball in the material page, original again")


run(dict(page="cannonball", name="shot", lone="cloud", forms=["original", "margin", "candidate"], length=114, first=64,
         seeds=[17, 19, 53, 11, 15, 16, 4, 23, 41], frames=[8, 30, 44, 64], width=208, double=416, close=672, extras=["&edge=0"], still=still,
         files=[("whole", "candidate"), ("cloud", "candidate"), ("ball", "candidate"), ("cloud", "margin"), ("cloud", "original")], also=[ball],
         edition="rolling-gunsmoke", label=label, editions=[("rolling-gunsmoke", label)],
         parts=["projectiles/cannonball#cloud", "projectiles/cannonball#solid"], search="cannon", effect="pixelfx-projectiles-cannonball"))
