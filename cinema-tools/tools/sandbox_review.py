"""Build flat, offline reviews of general Cinema sandbox runs."""
import json
import math
import re
from collections import Counter
from html import escape
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps


STYLE = """
:root{color-scheme:dark;--ink:#f0e9dd;--muted:#beb6a9;--accent:#efbd85;--line:#494037;--card:#26211d}
*{box-sizing:border-box}body{margin:0;background:#161412;color:var(--ink);font:16px/1.5 system-ui,sans-serif}
main{max-width:1180px;margin:auto;padding:clamp(20px,5vw,65px)}header{padding-bottom:22px;border-bottom:1px solid var(--line)}
h1{font:normal clamp(2.7rem,7vw,5rem)/1.05 Georgia,serif;margin:.12em 0 .2em;letter-spacing:-.045em}
h2{font:normal 1.85rem Georgia,serif;margin:1.3em 0 .55em}p{margin:.45em 0 1em;color:var(--muted)}
.kicker{font-size:.77rem;text-transform:uppercase;letter-spacing:.14em;color:var(--accent)}
.notice{border-left:3px solid var(--accent);padding:.7rem 1rem;background:var(--card)}
a{color:var(--accent)}a:hover,button:hover{color:white}a:focus-visible,button:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
video,img{display:block;width:100%;background:#0d0c0b}video{max-height:70vh}figure{margin:0}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:12px}
.card{background:var(--card);border:1px solid var(--line);overflow:hidden}.card img{aspect-ratio:16/9;object-fit:contain}
.card figcaption{padding:.6rem .8rem;overflow-wrap:anywhere}
nav{display:flex;flex-wrap:wrap;align-items:center;gap:.55rem 1rem;margin:.8rem 0}
button{background:var(--card);border:1px solid var(--line);color:var(--accent);padding:.5rem .75rem;cursor:pointer;font:inherit}
table{border-collapse:collapse;width:100%;text-align:left}th,td{padding:.55rem .65rem;border-bottom:1px solid var(--line)}
th[scope=row]{font-weight:normal;overflow-wrap:anywhere}.table{overflow:auto}.passed{color:#b9d8a2}.failed,.blocked{color:#ffab8d}
.untested{color:var(--muted)}details{margin:.75rem 0}summary{cursor:pointer}pre{white-space:pre-wrap;overflow-wrap:anywhere}
"""
TITLES = {"room-tour": "Room tour", "controls": "Control panel", "audience": "Audience",
          "environment": "Environment", "inspect": "Model inspection", "models":"Scene inventory"}
STATES = {"passed", "failed", "blocked", "untested"}
FLAT_FILE = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.-]*\.(?:jpg|html|mp4|m4a|json)")
SIZE = (400, 225)
INK, BACKGROUND = "#f0e9dd", "#26211d"


def _e(value):
    return escape(str(value), quote=True)


def _file(folder, name, suffix=None):
    if not isinstance(name, str) or not FLAT_FILE.fullmatch(name):
        return None
    path = folder / name
    if suffix and path.suffix != suffix:
        return None
    return path if path.resolve().parent == folder.resolve() and path.is_file() else None


def _number(value):
    return type(value) in (int, float) and math.isfinite(value)


def _status(value):
    return f'<td class="{value if value in STATES else "untested"}">{_e(value or "missing")}</td>'


def _table(headers, rows):
    cols = "".join(f'<th scope="col">{_e(title)}</th>' for title in headers)
    return f'<div class="table"><table><thead><tr>{cols}</tr></thead><tbody>{"".join(rows)}</tbody></table></div>'


def _checks(checks):
    rows = (f'<tr><th scope="row">{_e(key)}</th>{_status(value)}</tr>' for key, value in checks.items())
    return _table(("Check", "Result"), rows) if checks else "<p>No checks recorded.</p>"


def _details(title, value):
    return f'<details><summary>{_e(title)}</summary><pre>{_e(json.dumps(value, ensure_ascii=False, indent=2))}</pre></details>'


def _write_page(folder, title, subtitle, body):
    html = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{_e(title)} · Cinema QA</title><style>{STYLE}</style></head>
<body><main><header><div class="kicker">Cinema QA Sandbox</div><h1>{_e(title)}</h1><p>{_e(subtitle)}</p></header>
{body}</main></body></html>"""
    (folder / "index.html").write_text(html, encoding="utf8")


def _thumb(path):
    with Image.open(path) as img:
        return img.size, ImageOps.pad(img.convert("RGB"), SIZE, color="#0d0c0b")


def _sheet(path, rows):
    cols = max(map(len, rows), default=1)
    width, height = SIZE
    stride = height + 42
    image = Image.new("RGB", (cols * width, max(1, len(rows)) * stride), BACKGROUND)
    draw = ImageDraw.Draw(image)
    font = ImageFont.load_default(size=17)
    if not rows:
        draw.text((16, 16), "No usable frames", fill=INK, font=font)
    for y, row in enumerate(rows):
        for x, (item, caption) in enumerate(row):
            left, top = x * width, y * stride
            image.paste(item, (left, top))
            draw.text((left + 12, top + height + 9), caption[:58], fill=INK, font=font)
    image.save(path, quality=91)


def _frames(folder, run):
    labels = Counter(frame["label"] for frame in run.get("frames", []))
    valid, issues = {}, []
    for frame in run.get("frames", []):
        label = frame["label"]
        path = _file(folder, frame.get("file"), ".jpg")
        if labels[label] > 1:
            message = f"Duplicate frame label {label}."
            if message not in issues:
                issues.append(message)
        elif not path:
            issues.append(f"Missing or unsafe JPEG for {label}.")
        else:
            valid[label] = (frame, path)
    return valid, issues


def _caption(frame):
    parts = [frame["label"]]
    if frame.get("panel"):
        parts.append("panel")
    if _number(frame.get("time")):
        parts.append(f'{frame["time"]:.2f}s')
    return " · ".join(parts)


def _timings(capture):
    container = capture.get("container", {})
    result = {key: capture.get(key) for key in (
        "method", "state", "fps", "viewport", "viewerIntervalP95Ms", "sourceIntervalP95Ms",
        "repeatedOutputFrames", "outputFrames",
    )}
    result.update({key: container.get(key) for key in ("durationSec", "audioCodec", "audioPeakDbfs")})
    for key in ("viewerGaps", "sourceGaps"):
        gaps = capture.get(key)
        result[key] = len(gaps) if isinstance(gaps, list) else None
    return result


def _timing_table(a, b):
    def cell(data, key):
        value = data.get(key)
        return _e(value) if value is not None else "—"

    fields = (
        ("durationSec", "Capture duration (s)"), ("sourceIntervalP95Ms", "Compositor interval p95 (ms)"),
        ("viewerGaps", "Viewer gaps over 100 ms"), ("sourceGaps", "Compositor gaps over 100 ms"),
        ("repeatedOutputFrames", "Repeated output frames"),
    )
    rows = (f'<tr><th scope="row">{label}</th><td>{cell(a, key)}</td><td>{cell(b, key)}</td></tr>'
            for key, label in fields)
    return _table(("Capture measurement", "A", "B"), rows) if a or b else ""


def _player(folder, run, frames):
    movie = _file(folder, run["artifacts"].get("video"), ".mp4")
    if not movie:
        return "<p>Still frames only.</p>"
    duration = (run.get("capture") or {}).get("container", {}).get("durationSec")
    cues = []
    for frame, _ in frames.values():
        time = frame.get("time")
        if not frame.get("panel") and _number(time) and time >= 0 and (not _number(duration) or time < duration):
            cues.append((time, _caption(frame)))
    if len(cues) < 3 and _number(duration) and duration > 0:
        cues.extend((duration * part, label) for part, label in [(0, "Start"), (.5, "Midpoint"), (.9, "Near end")])
    buttons = "".join(f'<button type="button" data-t="{at:.6f}">{_e(label)}</button>' for at, label in sorted(cues))
    return f"""<video id="movie" src="{movie.name}" controls playsinline preload="metadata"></video>
<nav aria-label="Playback checkpoints">{buttons}<a href="{movie.name}">Full MP4</a></nav>
<script>
const player = document.getElementById("movie");
for (const button of document.querySelectorAll("button[data-t]")) {{
  button.addEventListener("click", () => {{ player.pause(); player.currentTime = Number(button.dataset.t); }});
}}
</script>"""


def checkpoint_clip(folder, r, section, handles):
    """Derive a clip from a named viewer checkpoint without replaying any actions."""
    from review import clip
    from isolation import write_json
    if (r.get('schema') != 2 or r.get('state') != 'complete'
            or r.get('artifacts', {}).get('video') != 'playback.mp4'
            or not _file(folder, 'playback.mp4', '.mp4')):
        raise ValueError('Use a completed sandbox recording with a full MP4')
    duration = r['capture']['container']['durationSec']
    cues = [{'id': f['label'], 'mediaSec': f['time']} for f in r['frames'] if not f.get('panel')]
    last = -1
    for cue in cues:
        at = cue['mediaSec']
        if not _number(at) or not last < at < duration or at < 0:
            raise ValueError('Invalid viewer checkpoint times')
        last = at
    clip(folder, r, section, handles, cues=cues)
    render(folder, r)
    write_json(folder / 'result.json', r)


def render(folder: Path, r: dict):
    """Write flat review assets and register them in the mutable run."""
    frames, issues = _frames(folder, r)
    tiles, gallery = [], []
    for frame, path in frames.values():
        try:
            _, thumbnail = _thumb(path)
        except OSError:
            issues.append(f'Could not decode {frame["label"]}.')
            continue
        tiles.append((thumbnail, _caption(frame)))
        caption = _e(_caption(frame))
        gallery.append(f'<figure class="card"><a href="{path.name}"><img src="{path.name}" alt="{caption}" loading="lazy"></a><figcaption>{caption}</figcaption></figure>')
    _sheet(folder / "storyboard.jpg", [tiles[i:i+3] for i in range(0, len(tiles), 3)])
    r.setdefault("artifacts", {}).update(review="index.html", storyboard="storyboard.jpg")
    fixture = r.get("fixture", {})
    subtitle = " · ".join(str(v) for v in (
        r.get("target"), r.get("build"), r.get("run"), r.get("quality"), r.get("room"),
        f'{fixture.get("guests")} guests', f'seed {fixture.get("seed")}', fixture.get("layout"),
    ) if v is not None)
    state = r.get("state", "incomplete").capitalize()
    flags = sum(value in ("failed", "blocked") for value in r.get("checks", {}).values())
    files = {"Storyboard": "storyboard.jpg", "Result JSON": "result.json"}
    cut = _file(folder, r["artifacts"].get("clip"), ".mp4")
    if cut:
        files["Checkpoint clip"] = cut.name
    for label, name in (("Panel at failure", "panel-failure.jpg"), ("Viewer at failure", "viewer-failure.jpg")):
        if _file(folder, name):
            files[label] = name
    if r["artifacts"].get("models")=="models.json":
        files[f"Scene inventory ({r.get('modelCount',0)})"]="models.json"
    trace = _file(folder, r["artifacts"].get("trace", "trace.json"))
    if trace:
        files["Trace"] = trace.name
    links = "".join(f'<a href="{name}">{label}</a>' for label, name in files.items())
    capture = r.get("capture")
    diagnostics = ""
    if fixture.get("guests"):
        diagnostics += "<p>Lab Fill adds synthetic occupants. The dashboard counts seated chatters separately. Check testCount and occupied against the saved cast. A partial fill can trigger a capacity warning.</p>"
    if capture:
        diagnostics = "<h2>Capture</h2><p>Viewer and compositor timing can overlap. GPU timing requires a separate controlled run.</p>"
        diagnostics += _details("Capture measurements", _timings(capture))
        if not (capture.get("container") or {}).get("audioCodec"):
            diagnostics += "<p>Silent recording. No supported viewer audio was captured.</p>"
    if r.get("model") is not None:
        diagnostics += _details("Model inspection", r["model"])
    if r.get("modelViews"):
        diagnostics += _details("Inspection cameras", r["modelViews"])
    if r.get("observations"):
        diagnostics += _details("Observed room and panel state", r["observations"])
    notes = "".join(f"<li>{_e(item)}</li>" for item in [*issues, *r.get("errors", [])])
    body = f"""<p class="notice">{_e(state)} · {flags} failed or blocked checks</p>
{_player(folder, r, frames)}<nav aria-label="Review files">{links}</nav>
<h2>Checkpoints</h2><div class="grid">{"".join(gallery)}</div>
{"<ul>" + notes + "</ul>" if notes else ""}<h2>Checks</h2>{_checks(r.get("checks", {}))}{diagnostics}"""
    scenario = r.get("scenario")
    _write_page(folder, TITLES.get(scenario, scenario or "Run review"), subtitle, body)



def _compatibility(a, b):
    mismatches = []
    for key in ("schema", "target", "scenario", "quality", "room", "event"):
        if a.get(key) != b.get(key):
            mismatches.append(f"{key} differs.")
    for key in ("guests", "seed", "layout"):
        av, bv = a.get("fixture", {}).get(key), b.get("fixture", {}).get(key)
        if av is None or bv is None or av != bv:
            mismatches.append(f"Fixture {key} differs or is missing.")
    for key in ("object", "views"):
        if a.get("options", {}).get(key) != b.get("options", {}).get(key):
            mismatches.append(f"Inspection {key} differs.")
    return mismatches


def _pixels(a, b):
    delta = np.abs(np.asarray(a, dtype=np.int16) - np.asarray(b, dtype=np.int16))
    changed = np.max(delta, axis=2) >= 16
    heat = np.asarray(a, dtype=np.uint8).copy() // 3
    heat[changed] = (255, 160, 83)
    return Image.fromarray(heat), {
        "meanAbsolute8Bit": round(float(delta.mean()), 3),
        "changedPercentAt16": round(float(changed.mean() * 100), 3),
    }


def _differences(a, b):
    return {key: {"A": a.get(key), "B": b.get(key)} for key in sorted(a.keys() | b.keys())
            if a.get(key) != b.get(key)}


def _observation_diffs(a, b, labels):
    left = {o["label"]: o for o in a.get("observations", [])}
    right = {o["label"]: o for o in b.get("observations", [])}
    state, other, missing = [], [], []
    for label in labels:
        av, bv = left.get(label), right.get(label)
        if av is None or bv is None:
            missing.append(label)
            continue
        for key, values in _differences(av, bv).items():
            entry = {"label": label, "field": key, **values}
            (state if key in ("room", "phase", "occupied") else other).append(entry)
    return {"changes": state, "diagnostics": other, "missing": missing}


def _model_check(a, b):
    left, right = a.get("model"), b.get("model")
    if not left:
        return {"verdict": "blocked", "message": "A did not record the reference model."}
    if not right:
        verdict = "failed" if b.get("modelError") else "blocked"
        return {"verdict": verdict, "message": "B did not record the reference model.", "error": b.get("modelError")}
    av, bv = [m.get("hidden") or m.get("displaced") or m for m in (left, right)]
    ap, bp = av.get("transform", {}).get("position"), bv.get("transform", {}).get("position")
    aw, bw = av.get("worldBounds", {}).get("center"), bv.get("worldBounds", {}).get("center")
    matrix_a = av.get("transform", {}).get("matrixWorld")
    matrix_b = bv.get("transform", {}).get("matrixWorld")
    matrix_delta = None
    if matrix_a is not None and matrix_b is not None and len(matrix_a) == len(matrix_b) == 16:
        matrix_delta = max(abs(x - y) for x, y in zip(matrix_a, matrix_b))
    changed = (
        left.get("path") != right.get("path")
        or av.get("visible", left.get("visible")) != bv.get("visible", right.get("visible"))
        or (matrix_delta is not None and matrix_delta > .0001)
        or (matrix_delta is None and ap != bp)
    )
    result = {
        "verdict": "failed" if changed else "passed",
        "message": "Runtime model identity, visibility or transform changed." if changed else "Runtime model placement matched.",
        "path": {"A": left.get("path"), "B": right.get("path")},
        "visible": {"A": av.get("visible", left.get("visible")), "B": bv.get("visible", right.get("visible"))},
        "position": {"A": ap, "B": bp}, "boundsCenter": {"A": aw, "B": bw},
        "matrixMaxAbsoluteDelta": matrix_delta,
        "asset": {"A": left.get("asset"), "B": right.get("asset")},
    }
    return result


def _performance(a, b, compatible):
    left = _timings(a["capture"]) if a.get("capture") else {}
    right = _timings(b["capture"]) if b.get("capture") else {}
    note = "Controlled GPU timing unavailable. Viewer and compositor gaps may overlap."
    if not left or not right:
        return {"status": "untested", "A": left, "B": right, "note": "A capture is missing. " + note}
    settings = ("method", "fps", "viewport")
    matched = (compatible and left["state"] == right["state"] == "complete"
               and all(left[key] is not None and left[key] == right[key] for key in settings))
    deltas = {}
    if matched:
        for key in ("viewerIntervalP95Ms", "sourceIntervalP95Ms"):
            if _number(left[key]) and _number(right[key]):
                deltas[key] = round(right[key] - left[key], 3)
        for key in ("viewerGaps", "sourceGaps"):
            if all(_number(t[key]) and _number(t["durationSec"]) and t["durationSec"] > 0 for t in (left, right)):
                deltas[key + "PerMinute"] = round(60 * (right[key]/right["durationSec"] - left[key]/left["durationSec"]), 3)
    else:
        note = "Capture settings differ, are missing, or a capture is incomplete. " + note
    return {"status": "inconclusive", "A": left, "B": right, "matchedSettings": matched,
            "deltaBMinusA": deltas, "note": note}


def _camera_matches(a, b):
    if not isinstance(a, dict) or not isinstance(b, dict):
        return a == b
    if a.keys() != b.keys():
        return False
    for key, value in a.items():
        other = b[key]
        if (isinstance(value, list) and isinstance(other, list) and len(value) == len(other)
                and all(map(_number, value)) and all(map(_number, other))):
            if not all(math.isclose(x, y, abs_tol=.0001) for x, y in zip(value, other)):
                return False
        elif value != other:
            return False
    return True


def _paired_frames(before, a, after, b, out, mismatches):
    left, issues_a = _frames(before, a)
    right, issues_b = _frames(after, b)
    rows, pairs = [], []
    issues = [*(f"A · {message}" for message in issues_a), *(f"B · {message}" for message in issues_b)]
    for label, (af, ap) in left.items():
        if label not in right:
            issues.append(f"B is missing checkpoint {label}.")
            continue
        bf, bp = right[label]
        if bool(af.get("panel")) != bool(bf.get("panel")):
            issues.append(f"Camera and panel sources are mixed at {label}.")
            continue
        ca = a.get("modelViews", {}).get(label, af.get("camera"))
        cb = b.get("modelViews", {}).get(label, bf.get("camera"))
        camera_matches = bool(af.get("panel")) or (bool(ca) and bool(cb) and _camera_matches(ca, cb))
        if not camera_matches:
            issues.append(f"Recorded camera transforms differ at {label}." if ca and cb else f"Missing camera at {label}.")
        try:
            size_a, ai = _thumb(ap)
            size_b, bi = _thumb(bp)
        except OSError:
            issues.append(f"Could not decode a JPEG at {label}.")
            continue
        metrics = {}
        row = [(ai, "A · " + _caption(af)), (bi, "B · " + _caption(bf))]
        if size_a != size_b:
            issues.append(f"JPEG dimensions differ at {label}.")
        elif not mismatches and camera_matches:
            diff, metrics = _pixels(ai, bi)
            row.append((diff, f'Delta · {metrics["changedPercentAt16"]:.2f}% over threshold'))
        filename = f"pair-{len(rows)+1:02}.jpg"
        _sheet(out / filename, [row])
        pairs.append({"label": label, "file": filename, "timeA": af.get("time"), "timeB": bf.get("time"),
                      "sizeA": list(size_a), "sizeB": list(size_b), "panel": bool(af.get("panel")), **metrics})
        rows.append(row)
    _sheet(out / "comparison.jpg", rows)
    return pairs, issues, sorted(right.keys() - left.keys())


def _comparison_page(out, r):
    a, b = r["A"], r["B"]
    subtitle = f'{TITLES.get(r["scenario"], r["scenario"])} · {a["quality"]} · seed {r["fixture"].get("seed")}'
    findings = [*r["mismatches"], *r["frameIssues"]]
    if r["observedState"]["changes"]:
        findings.append("Room, phase or occupancy differed at matched checkpoints.")
    if r["observedState"]["missing"]:
        findings.append("Observed state missing at " + ", ".join(r["observedState"]["missing"]) + ".")
    if r.get("model"):
        findings.append(r["model"]["message"])
    if r["addedFrames"]:
        findings.append("Additional checkpoints in B · " + ", ".join(r["addedFrames"]))
    notes = "".join(f"<li>{_e(item)}</li>" for item in findings)
    pairs = "".join(
        f'<figure class="card"><figcaption>{_e(p["label"])}</figcaption>'
        f'<a href="{p["file"]}"><img src="{p["file"]}" alt="{_e(p["label"])} A/B stills" loading="lazy"></a></figure>'
        for p in r["pairs"]
    )
    rows = (f'<tr><th scope="row">{_e(key)}</th>{_status(a["checks"].get(key))}{_status(b["checks"].get(key))}</tr>'
            for key in sorted(a["checks"].keys() | b["checks"].keys()))
    status = "Matched settings" if not r["mismatches"] else "Incompatible settings"
    state = r["state"].capitalize()
    timing = r["performance"]
    noise = "Same-build comparison. Differences estimate variation between these runs." if r["sameBuild"] else "Seeded guests can still move and animate differently between runs."
    if (r.get("model") or {}).get("verdict") == "failed":
        noise = "Model visibility, identity or placement changed. Incidental motion may also contribute."
    body = f"""<p class="notice">{state} · {status} · {len(r["pairs"])} matched checkpoints</p>
<nav aria-label="Comparison files"><a href="comparison.jpg">Comparison sheet</a><a href="result.json">Result JSON</a></nav>
{"<ul>" + notes + "</ul>" if notes else ""}
<h2>Checkpoints</h2><p>Orange marks a channel difference of 16 or more on a 0–255 scale. {_e(noise)} Frame times mark separate run clocks.</p>{pairs}
<h2>Comparison checks</h2>{_checks(r["checks"])}
<h2>Run checks</h2>{_table(("Check", "A", "B"), rows)}
<h2>Observations</h2>{_details("Room, panel and renderer", r["observedState"])}
{_details("Model identity, placement and asset", r["model"]) if r.get("model") else ""}
<h2>Timing diagnostics</h2><p>{_e(timing["note"])}</p>{_timing_table(timing["A"], timing["B"])}{_details("Capture measurements", timing)}
{_details("Run identity and fixture", {k: {f: v for f, v in r[k].items() if f in ("build", "run", "fixture", "errors")} for k in ("A", "B")})}"""
    _write_page(out, "Sandbox comparison", subtitle, body)


def compare(before: Path, after: Path, out: Path):
    """Compare two schema-2 results and write a portable local package."""
    before, after, out = before.resolve(), after.resolve(), out.resolve()
    if out in (before, after) or any(out.is_relative_to(source) for source in (before, after)):
        raise ValueError("Comparison output must be outside both run folders.")
    a, b = [json.loads((folder / "result.json").read_text(encoding="utf8")) for folder in (before, after)]
    if any(r.get("schema") != 2 or r.get("scenario") not in TITLES
           or not isinstance(r.get("frames"), list) for r in (a, b)):
        raise ValueError("Compare requires two schema-2 sandbox runs.")
    out.mkdir(parents=True, exist_ok=True)
    mismatches = _compatibility(a, b)
    pairs, issues, added = _paired_frames(before, a, after, b, out, mismatches)
    observations = _observation_diffs(a, b, [pair["label"] for pair in pairs])
    raw_checks = _differences(a.get("checks", {}), b.get("checks", {}))
    lost = [key for key, item in raw_checks.items() if item["A"] == "passed" and item["B"] != "passed"]
    failed = [key for key, status in b.get("checks", {}).items() if status == "failed"]
    blocked = [key for key, status in b.get("checks", {}).items() if status == "blocked"]
    candidate_status = "failed" if failed else "blocked" if lost or blocked else "passed"
    if not b.get("checks") or (b.get("state") != "complete" and candidate_status == "passed"):
        candidate_status = "blocked"
    reference_status = "passed"
    if a.get("state") != "complete" or not a.get("checks") or any(
        value in ("failed", "blocked") for value in a["checks"].values()
    ):
        reference_status = "blocked"
    observed_status = "failed" if observations["changes"] else "blocked" if observations["missing"] or not pairs else "passed"
    checks = {
        "compatibility": "blocked" if mismatches else "passed",
        "matchedFrames": "blocked" if not pairs or issues else "passed",
        "observedState": "blocked" if mismatches else observed_status,
        "candidateChecks": candidate_status,
        "referenceChecks": reference_status,
        "visualDifference": "untested" if not any("changedPercentAt16" in pair for pair in pairs) else "passed",
        "performance": "untested",
    }
    model = None
    if a["scenario"] == b["scenario"] == "inspect":
        model = _model_check(a, b) if not mismatches else {"verdict": "blocked", "message": "Model settings are incompatible."}
        checks["modelPlacement"] = model["verdict"]
    def run_summary(run):
        fields = ("target", "run", "build", "quality", "fixture", "state", "errors",
                  "model", "modelError", "observations", "capture")
        return {key: run.get(key) for key in fields} | {"checks": run.get("checks", {})}
    r = {
        "schema": 2, "scenario": b["scenario"], "event": None, "fixture": b.get("fixture", {}),
        "state": "incomplete" if any(v in ("blocked", "failed") for v in checks.values()) else "complete",
        "A": run_summary(a), "B": run_summary(b),
        "sameBuild": a.get("build") is not None and a["build"] == b.get("build"),
        "checks": checks, "checkChanges": raw_checks, "lostChecks": lost, "candidateFailures": failed,
        "mismatches": mismatches, "pairs": pairs, "frameIssues": issues, "addedFrames": added,
        "observedState": observations, "model": model, "performance": _performance(a, b, not mismatches),
        "artifacts": {"review": "index.html", "comparison": "comparison.jpg", "result": "result.json"},
    }
    _comparison_page(out, r)
    temp = out / "result.tmp"
    temp.write_text(json.dumps(r, indent=2, ensure_ascii=False, allow_nan=False), encoding="utf8")
    temp.replace(out / "result.json")
    return r
