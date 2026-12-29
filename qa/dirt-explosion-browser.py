"""Dirt explosion: the original and the rising dust side by side, dust that stands on the floor from frame 25 to 43, and the new drawing chosen in every place."""
from shot_dirt_checks import run
from version_names import listed

label = "솟는 흙먼지"


def still(page, seed, frame, now, numbers):
    gap, columns = numbers("gap"), numbers("columns")
    if 25 <= frame <= 43:
        assert gap["dust/original"] >= 10 and gap["dust/candidate"] == 0 and columns["dust/candidate"] == 48, (seed, frame, gap, columns)


run(dict(page="dirt-explosion", name="dirt", lone="dust", forms=["original", "candidate"], length=108, first=31,
         seeds=[3, 10, 22, 40, 7, 17, 53], frames=[8, 25, 31, 35, 43], width=260, double=520, close=704, extras=[], still=still,
         files=[("whole", "candidate"), ("dust", "candidate"), ("dust", "original")],
         edition="rising-dirt", label=label, editions=[("rising-dirt", label)], offered=listed["explosions/dirt-explosion"],
         parts=["explosions/dirt-explosion#sim-smoke"], search="dirt explosion", effect="pixelfx-explosions-dirt-explosion"))
