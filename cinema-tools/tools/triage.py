"""Offline rehearsal triage. All shot times are playback.mp4 seconds."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import re
import subprocess

from PIL import Image, ImageDraw, ImageStat, __version__ as pillow_version
from operator_cli import lookup
from isolation import EVIDENCE
from review import ff


def summarize(run):
    cap = run.get('capture') or {}
    checks = run.get('checks', {})
    report = dict(build=run.get('build'), run=run.get('run'), state=run.get('state', 'unknown'),
                  checks=checks, cast=run.get('castChecks', []), independent='unknown',
                  visual='unknown', cueTiming='unknown', tint='unknown', identity='unknown')
    errors = run.get('errors') or []
    report['harness'] = [
        dict(stage=e.get('stage'), message=e.get('message', '')[:180])
        for e in errors if isinstance(e, dict)
    ]
    for channel, key in [('viewer', 'viewerGaps'), ('recorder', 'sourceGaps')]:
        gaps = cap.get(key)
        if not isinstance(gaps, list):
            report[channel] = 'unknown'
            continue
        report[channel] = dict(count=len(gaps), clock='capture seconds', gaps=sorted(
            gaps, key=lambda g: -g['durationMs']))
    return report


def independent(path, build):
    # A separate probe, never time-aligned to this MP4.
    raw = path.read_text(encoding='utf-8-sig')
    if not build or not raw.startswith('Build ' + build + ' '):
        raise ValueError('Independent build mismatch')
    match = re.search(r'^  playing interior, .*?(\d+) output holds >100 ms .*?, (\d+) rAF gaps >100 ms', raw, re.M)
    if not match:
        return 'unknown'
    return dict(file=str(path.resolve()), scope='separate playing interior, alignment unverified',
                holds=int(match[1]), viewerGaps=int(match[2]))


def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def edge_contrast(tile):
    # Middle two thirds of the lowest ~4% of a 256x144 preview.
    return ImageStat.Stat(tile.convert('L').crop((42,138,214,144))).stddev[0]


def sheet(video, out, rows, focus, shot_count):
    x, y, size = focus
    left = min(1-size, max(0, x-size/2))
    top = min(1-size, max(0, y-size/2))
    canvas = Image.new('RGB', (768, len(rows)*165), '#11161d')
    draw = ImageDraw.Draw(canvas)
    warnings = []
    for i, (label, before, after) in enumerate(rows):
        contrast = []
        for j, at in enumerate((before, after)):
            frame = out/'sample.png'
            ff('-threads', '2', '-ss', f'{at:.6f}', '-i', video, '-frames:v', '1', frame)
            with Image.open(frame) as im:
                w, h = im.size
                box = (round(left*w), round(top*h), round((left+size)*w), round((top+size)*h))
                dx, dy = j*384, i*165
                draw.text((dx+4, dy+3), f'{label}   {at:.3f}s', fill='white')
                tile = im.resize((256,144), Image.Resampling.LANCZOS)
                contrast.append(edge_contrast(tile))
                canvas.paste(tile, (dx,dy+18))
                canvas.paste(im.crop(box).resize((124,70)), (dx+258,dy+54))
            frame.unlink()
        if i < shot_count and contrast[1] - contrast[0] > 25:
            warnings.append(dict(shot=label, atSec=after, reason='New bottom-edge detail. Check face clearance.'))
    canvas.save(out/'pairs.jpg', quality=92)
    return warnings


def review_run(folder, shots, focus, probe):
    result = folder/'result.json'
    run = json.loads(result.read_bytes())
    if run.get('run') != folder.name or run.get('build') != folder.parent.name:
        raise ValueError('Saved run/build mismatch')
    report = summarize(run)
    report['source'] = str(result.resolve())
    video = folder/'playback.mp4'
    cap = run.get('capture') or {}
    duration = (cap.get('container') or {}).get('durationSec')
    rows = []
    if probe:
        report['independent'] = independent(probe, run['build'])
    if video.is_file() and duration and duration > .2:
        def pair(label, at, span=0):
            if not 0 <= at < duration:
                raise ValueError(f'{label} outside recording')
            rows.append((label, max(0, at-.1), min(duration-.08, at+span+.1)))

        for label, at in shots:
            pair(label, at)
        for channel in ('recorder', 'viewer'):
            data = report[channel]
            if isinstance(data, dict) and data['count']:
                gap = data['gaps'][0]
                pair(channel, gap['offsetSec'], gap['durationMs']/1000)
        for marker in run.get('markers', []):
            if marker.get('id') == 'restored' and 'mediaSec' in marker:
                pair('return', marker['mediaSec'])
                break
    report['pairs'] = rows
    report['focus'] = focus
    inputs = dict(result=digest(result), tool=digest(Path(__file__)), path=str(folder),
                  probe=[str(probe.resolve()), digest(probe)] if probe else None,
                  shots=shots, focus=focus)
    if rows:
        inputs.update(video=digest(video), pillow=pillow_version,
                      helper=digest(Path(__file__).with_name('review.py')),
                      ffmpeg=subprocess.check_output(['ffmpeg','-version']).splitlines()[0].decode())
    key = hashlib.sha256(json.dumps(inputs, sort_keys=True).encode()).hexdigest()
    out = EVIDENCE/'triage'/folder.name/key[:20]
    manifest = out/'findings.json'
    report['inputs'] = inputs
    out.mkdir(parents=True, exist_ok=True)
    if rows:
        image = out/'pairs.jpg'
        if manifest.exists() and image.exists():
            try:
                cached = json.loads(manifest.read_bytes())
                if cached.get('inputs') == json.loads(json.dumps(inputs)) and cached.get('imageHash') == digest(image):
                    return manifest, cached, 'reused'
            except ValueError:
                pass
        report['review'] = sheet(video, out, rows, focus, len(shots))
        report.update(image=str(image), imageHash=digest(image))
    manifest.write_text(json.dumps(report, indent=2), encoding='utf8')
    return manifest, report, 'written'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('run')
    parser.add_argument('--shot', action='append', default=[], metavar='LABEL=SECONDS')
    parser.add_argument('--focus', nargs=3, type=float, default=[.5,.5,.4], metavar=('X','Y','SIZE'))
    parser.add_argument('--probe', type=Path, help='same-build independent measure.txt')
    args = parser.parse_args()
    if len(args.shot)>4 or not all(0<=v<=1 for v in args.focus) or args.focus[2]<.05:
        parser.error('Use up to four shots and normalized focus values (size >= .05)')
    try:
        shots = []
        for spec in args.shot:
            name, value = spec.split('=',1)
            if not re.fullmatch('[A-Za-z0-9_-]{1,20}', name) or not math.isfinite(float(value)):
                raise ValueError('Expected short label and finite seconds')
            shots.append((name,float(value)))
        path, report, status = review_run(lookup(args.run), shots, args.focus, args.probe)
    except (ValueError, OSError, subprocess.CalledProcessError) as error:
        parser.error(str(error))
    print(status, path)
    print(report['state'], {k:v for k,v in report['checks'].items() if v!='passed'})
    for key in ('recorder','viewer'):
        data = report[key]
        print(key, 'unknown' if data=='unknown' else (data['count'], data['gaps'][:1]))
    print('pairs', len(report['pairs']), 'independent', report['independent'])
    for warning in report.get('review', []):
        print(warning)
    if report['harness']:
        print(report['harness'][0])
    return int(report['state']!='complete' or bool(report['harness']) or
               any(v!='passed' for v in report['checks'].values()))


if __name__ == '__main__':
    raise SystemExit(main())
