"""Ground explosion: the original, the two confirmed versions and the two drawings under review side by side, still links, choosing, saving and exporting, with the original of an old save beside them."""
from smoke_masses_checks import run
from version_names import listed

run(dict(name="small-explosion", editions=[("curling-smoke", "말려 오르는 연기"), ("curling-smoke-4", "말려 오르는 연기 4차")], kind="blast", offered=listed["explosions/small-explosion"], defaults=("curling-smoke-4", "torn-fire-curling-4"),
         drafts=[("curling-smoke-2", "말려 오르는 연기 2차 · 검토 중"), ("curling-smoke-3", "말려 오르는 연기 3차 · 검토 중")], pair="3-4",
         seeds=[7, 17, 1234],
         frames=[8, 16, 25, 34, 51, 68], length=162, width=250, close=560,
         parts=["explosions/small-explosion#sim-smoke"],
         search="explosion", effect="pixelfx-small-explosion"))
