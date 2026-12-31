"""Generate a small special event using the staged Cinema Next template."""

import argparse
import difflib
import html
import json
import os
import re
import shutil
import stat
import sys
import tempfile
from dataclasses import dataclass
from pathlib import Path


RECIPES = Path(__file__).with_name("generate_assets")
from isolation import TARGETS, validate_workspace, check_movie, Lease
DEFAULT_ROOT = TARGETS["next-sdk"]
SLUG = re.compile(r"[a-z][a-z0-9]*(?:-[a-z0-9]+)*\Z")
RESERVED = {"con", "prn", "aux", "nul", "com1", "com2", "com3", "com4", "com5", "com6", "com7", "com8", "com9",
            "lpt1", "lpt2", "lpt3", "lpt4", "lpt5", "lpt6", "lpt7", "lpt8", "lpt9", "studio"}
REGISTRY = "shared/event-manager.js"
CONTROL = "control.html"
RENDERER = "shared/three-aud-life.js"
TEMPLATE = "special-events/_template/event.js"


class PlanError(Exception):
    """The requested layout or event conflicts with this generator's contract."""


@dataclass(frozen=True)
class Plan:
    root: Path
    event: Path
    files: dict[str, bytes]
    expected: dict[str, bytes]
    updates: dict[str, bytes]


def slug_ok(value):
    return bool(len(value) <= 40 and SLUG.fullmatch(value) and value not in RESERVED)


def linked(path):
    try:
        return path.is_symlink() or bool(getattr(path.lstat(), "st_file_attributes", 0)
                                         & stat.FILE_ATTRIBUTE_REPARSE_POINT)
    except FileNotFoundError:
        return False


def checked(path):
    for part in (path, *path.parents):
        if linked(part):
            raise PlanError(f"Symbolic link or reparse point in target path: {part}")
    return path


def replace_once(source, old, new, location):
    if source.count(old) != 1:
        raise PlanError(f"Expected one insertion point in {location}. Review its current wiring manually.")
    return source.replace(old, new, 1)


def validated_markers(rows, duration):
    ids = set()
    previous = -1
    for row in rows:
        moment = row.get("seconds")
        name = row.get("id")
        label = row.get("label")
        if (not isinstance(name, str) or not slug_ok(name) or name in ids
                or not isinstance(label, str) or not label.strip()
                or type(moment) not in (float, int) or not 0 <= moment < duration or moment <= previous):
            raise PlanError(f"Invalid, repeated or out-of-order marker: {row}")
        ids.add(name)
        previous = moment


def cover():
    from io import BytesIO
    from PIL import Image
    output = BytesIO()
    Image.new("RGB", (320, 180), "#252B42").save(output, "WEBP", lossless=True)
    return output.getvalue()


def metadata_for(event_id):
    title = event_id.replace("-", " ").title()
    metadata = {"id": event_id, "title": title, "tagline": "CINEMA ORIGINAL", "duration": 12,
                "summary": "A short special event for one seated guest.", "castLabel": "1 seated guest",
                "markers": []}
    if metadata["id"] != event_id or type(metadata["duration"]) is not int or metadata["duration"] <= 0:
        raise PlanError("Event metadata ID and duration do not match the requested event.")
    validated_markers(metadata["markers"], metadata["duration"])
    return metadata


def js_string(value):
    return json.dumps(value, ensure_ascii=False).replace("<", "\\u003c")


def wired_control(source, metadata, newline):
    event_id = metadata["id"]
    key = js_string(event_id)
    meta = metadata["tagline"] + f"   /   {metadata['duration']} SEC"
    item = f'<option value="{event_id}">{html.escape(metadata["title"])}</option>'
    tail = '<option value="tunnel">Inception · The Long Way Back</option>'
    source = replace_once(source, tail, tail + item, CONTROL)
    anchor = "  const featureCopy={" + newline
    copy = f"    {key}:[{js_string(meta)},{js_string(metadata['summary'])}]," + newline
    source = replace_once(source, anchor, anchor + copy, CONTROL)
    anchor = "'Cinema originals':["
    source = replace_once(source, anchor, anchor + f"{key},", CONTROL)
    anchor = "$('sp-cast').textContent=({"
    return replace_once(source, anchor, anchor + f"{key}:{js_string(metadata['castLabel'])},", CONTROL)


def validate_renderer(source):
    # The standard named/random single seated guest already carries the FX option.
    for anchor in ("case 'labFeature': {", "const pool = nope && !c.first && c.cinematicFit !== false",
                   ": available.filter(w => (!c.first || w.nick === c.first) &&",
                   "if (pool.length) cast.push(pool[Math.floor(Math.random()*pool.length)]);",
                   "const eventOptions={id:c.show,memory:c.memory,cast,", "sound:c.sound!==false,voice:c.voice!==false,"):
        replace_once(source, anchor, anchor, RENDERER)


def from_template(source):
    source = source.replace("\r\n", "\n")
    location = TEMPLATE
    signature = "export function createEvent({T, root, world, signal, travel}) {"
    source = replace_once(source, signature, signature, location)
    source = replace_once(source, "    duration: 12,", "    duration: metadata.duration,", location)
    return 'import metadata from "./metadata.json" with {type: "json"};\n' + source


def plan_event(root, event_id):
    if not isinstance(event_id, str) or not slug_ok(event_id):
        raise PlanError("Use a unique lowercase event ID of up to 40 letters, digits and single hyphens.")
    root = checked(Path(os.path.abspath(root)))
    if not root.is_dir():
        raise PlanError("The target must be a staged Cinema checkout.")
    event = checked(root / "special-events" / event_id)
    if event.exists():
        raise PlanError(f"Event directory already exists: {event_id}")
    sources = {name: checked(root / name).read_bytes() for name in (REGISTRY, CONTROL, RENDERER, TEMPLATE)}
    metadata = metadata_for(event_id)
    signature = rf"['\"]{re.escape(event_id)}['\"]\s*[:,\]]|\b{re.escape(event_id)}\s*:"
    for name in (REGISTRY, CONTROL):
        decoded = sources[name].decode("utf-8")
        if re.search(signature + rf'|value="{re.escape(event_id)}"', decoded, re.IGNORECASE):
            raise PlanError(f"Event ID already appears in {name}: {event_id}")
    validate_renderer(sources[RENDERER].decode("utf-8"))
    registry = sources[REGISTRY].decode("utf-8")
    anchor = "export const registry=Object.freeze({"
    newline = "\r\n" if b"\r\n" in sources[REGISTRY] else "\n"
    registration = f" {js_string(event_id)}:[{js_string(event_id)},'createEvent'],"
    registry = replace_once(registry, anchor + newline, anchor + newline + registration + newline, REGISTRY)
    control = sources[CONTROL].decode("utf-8")
    newline = "\r\n" if b"\r\n" in sources[CONTROL] else "\n"
    files = {
        "event.js": from_template(sources[TEMPLATE].decode("utf-8")).encode("utf-8"),
        "metadata.json": (json.dumps(metadata, ensure_ascii=False, indent=2) + "\n").encode("utf-8"),
        "cover.webp": cover(),
        "README.md": author_notes(metadata).encode("utf-8"),
        "event.test.mjs": (RECIPES / "event.test.mjs.in").read_bytes(),
    }
    return Plan(root, event, files, sources, {REGISTRY: registry.encode("utf-8"),
                                            CONTROL: wired_control(control, metadata, newline).encode("utf-8")})


def author_notes(metadata):
    event = metadata["id"]
    return (f'# {metadata["title"]}\n\n{metadata["summary"]}\n\n'
            'This event uses the Special Events picker in Seating. It resolves one awake seated guest at Run.\n'
            + '\n`metadata.json` defines the runtime and extraction markers. The generator renders picker copy from the same '
              'metadata. When editing picker copy after generation, keep the corresponding `control.html` entries in sync.\n'
            + f'\nFrom the checkout root run `node --test special-events/{event}/*.test.mjs event-lifecycle.test.mjs`. '
              'After running the show, review its normal Stop, cold Run, replay and return.\n'
            + '\nTo remove the event, delete this folder and remove only its registry entry and its four generated '
              'picker entries (option, feature copy, Cinema originals entry and cast label).\n')


def describe(plan):
    target = plan.event.relative_to(plan.root).as_posix()
    for name in plan.files:
        print(f"Create {target}/{name}")
    for name, updated in plan.updates.items():
        diff = difflib.unified_diff(plan.expected[name].decode("utf-8").splitlines(),
                                    updated.decode("utf-8").splitlines(),
                                    fromfile=name, tofile=name, lineterm="", n=0)
        print("\n".join(diff))


def apply(plan):
    lock = checked(plan.root / ".cinema-create-event.lock")
    try:
        handle = lock.open("x")
    except FileExistsError as error:
        raise PlanError("Another event generation holds the checkout lock.") from error
    with handle:
        pass
    staging = None
    created = False
    changed = []
    preserve = False
    try:
        if checked(plan.event).exists():
            raise PlanError(f"Event directory already exists: {plan.event.name}")
        for name, old in plan.expected.items():
            if checked(plan.root / name).read_bytes() != old:
                raise PlanError(f"Checkout changed after planning: {name}")
        staging = Path(tempfile.mkdtemp(prefix=".cinema-create-event-", dir=plan.root))
        event_dir = staging / plan.event.name
        event_dir.mkdir()
        for name, data in plan.files.items():
            (event_dir / name).write_bytes(data)
        for index, (name, new) in enumerate(plan.updates.items()):
            for suffix, data in (("next", new), ("original", plan.expected[name])):
                temporary = staging / f"{index}.{suffix}"
                temporary.write_bytes(data)
                shutil.copymode(plan.root / name, temporary)
        # mkdir is an exclusive publication guard, including on POSIX where a
        # directory rename could replace an unrelated newly created empty folder.
        plan.event.mkdir()
        created = True
        for name in plan.files:
            (event_dir / name).rename(plan.event / name)
        for index, name in enumerate(plan.updates):
            target = checked(plan.root / name)
            if target.read_bytes() != plan.expected[name]:
                raise PlanError(f"Checkout changed during generation: {name}")
            os.replace(staging / f"{index}.next", target)
            changed.append((index, name))
    except BaseException as error:
        rollback_errors = []
        for index, name in reversed(changed):
            try:
                target = checked(plan.root / name)
                if target.read_bytes() != plan.updates[name]:
                    raise PlanError(f"Cannot restore concurrently edited {name}")
                os.replace(staging / f"{index}.original", target)
            except (OSError, PlanError) as restore_error:
                rollback_errors.append(str(restore_error))
        if created and not rollback_errors:
            try:
                for name, expected in plan.files.items():
                    path = checked(plan.event / name)
                    if path.is_file() and path.read_bytes() == expected:
                        path.unlink()
                plan.event.rmdir()
            except (OSError, PlanError) as restore_error:
                rollback_errors.append(str(restore_error))
        if rollback_errors:
            preserve = True
            raise PlanError(f"{error}; rollback incomplete, staged originals are at {staging}. "
                            + " | ".join(rollback_errors)) from error
        raise
    finally:
        try:
            if staging and not preserve:
                shutil.rmtree(staging)
        finally:
            lock.unlink()


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("id", help="unique lowercase ID for the event folder and picker")
    parser.add_argument("--write", action="store_true", help="apply the plan to the checkout")
    args = parser.parse_args()
    try:
        validate_workspace()
        if not (DEFAULT_ROOT / ".git").is_dir():
            raise PlanError("Run python cinema.py stage --target next-sdk first.")
        plan = plan_event(DEFAULT_ROOT, args.id)
        if args.write:
            check_movie()
            with Lease("gpu", "generator", "next-sdk"):
                apply(plan)
            print(f"Created {plan.event.relative_to(plan.root).as_posix()} and wired the Special Events picker.")
            if plan.root.resolve() == DEFAULT_ROOT.resolve():
                print("After implementing the scene and tests, rehearse from cinema-tools.")
                print(f"python cinema.py rehearse {args.id} --target next-sdk --record --repeat 2")
                print("Review the MP4, sound, Stop and return. Check result.json before handoff.")
        else:
            describe(plan)
    except (OSError, ValueError, PlanError) as error:
        parser.exit(1, f"Cannot create event: {error}\n")


if __name__ == "__main__":
    main()
