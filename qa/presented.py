"""When a drawing really was on the screen, from a trace of Chrome. A page only knows its refreshes: a new browser can replace a picture on the canvas before the screen had it, and what a page notes about that picture looks the same."""
import json

categories = ["cc", "benchmark", "blink.user_timing", "devtools.timeline"]
mark = "refresh-"


def presented(path):
    """`{n: ms}` for the callbacks that called `performance.mark('refresh-'+n)`: when the frame each one drew for was presented, or None where Chrome dropped it."""
    with open(path, encoding="utf-8") as file:
        events = json.load(file)["traceEvents"]
    marks = [e for e in events if e["name"].startswith(mark)]
    assert marks, "the trace has no refresh of the page"
    own = [e for e in events if e["pid"] == marks[0]["pid"]]
    # A callback runs inside the main frame of one refresh. The report of that frame
    # carries its number, and the commit of its drawing.
    commits, reports = {}, {}
    for e in own:
        if e["name"] == "Commit" and e["ph"] == "b":
            commits.setdefault(e["id2"]["local"], []).append(e["ts"])
    for e in sorted((e for e in own if e["name"] == "PipelineReporter"), key=lambda e: e["ts"]):
        rows = reports.setdefault(e["id2"]["local"], [])
        if e["ph"] == "b":
            rows.append([e["ts"], None, e["args"].get("frame_reporter", {})])
        elif rows:
            rows[-1][1] = e["ts"]
    shown = {}
    for id_, rows in reports.items():
        for start, end, report in rows:
            if end and report.get("state") == "STATE_PRESENTED_ALL" and report.get("frame_type") not in ("FORKED", "BACKFILL") \
                    and any(start <= at <= end for at in commits.get(id_, [])):
                shown[report["frame_sequence"]] = end/1000
    assert shown, "the trace of this browser does not say what was presented"
    found = {}
    for e in own:
        if e["name"] == "ProxyMain::BeginMainFrame" and e["ph"] == "X" and e["tid"] == marks[0]["tid"]:
            for m in marks:
                if e["ts"] <= m["ts"] <= e["ts"]+e.get("dur", 0):
                    found[int(m["name"][len(mark):])] = shown.get(e["args"].get("begin_frame_id"))
    # Only the callbacks at the very end can be without their frame, when the trace was stopped in it.
    without = [int(m["name"][len(mark):]) for m in marks if int(m["name"][len(mark):]) not in found]
    assert len(without) < 3 and all(n > max(found) for n in without), (without, len(marks))
    return found | dict.fromkeys(without)
