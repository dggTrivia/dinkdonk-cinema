"""Inspect and recover private Cinema media using the owner's trusted index."""

import hashlib
import shutil
import json
import os
import re
import stat
import subprocess
import tempfile
from collections import Counter, defaultdict
from pathlib import Path
from uuid import uuid4

LIBRARY = Path.home() / "Music" / "Cinema Event Music"

MANIFEST = Path(__file__).with_name("music-manifest.json")
STATE = (
    Path(os.environ.get("LOCALAPPDATA", Path.home() / ".config"))
    / "Nuddel Cinema"
    / "portable"
)
HEX = re.compile(r"[0-9a-f]{64}\Z")
STATUSES = ("matched", "missing", "different", "unavailable", "conflict", "unindexed")


def _json(path):
    def unique(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                raise ValueError(f"Duplicate JSON key {key} in {path.name}")
            result[key] = value
        return result

    return json.loads(path.read_text(encoding="utf-8-sig"), object_pairs_hook=unique)


def _write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(
        "w", dir=path.parent, encoding="utf-8", delete=False
    ) as stream:
        temporary = Path(stream.name)
        try:
            json.dump(data, stream, indent=2)
        except BaseException:
            stream.close()
            temporary.unlink(missing_ok=True)
            raise
    try:
        os.replace(temporary, path)
    finally:
        temporary.unlink(missing_ok=True)


def get_library():
    try:
        return Path(_json(STATE / "music-library.json")["folder"])
    except FileNotFoundError:
        return LIBRARY


def set_library(path):
    folder = _plain(Path(path).expanduser().absolute())
    if not folder.is_dir():
        raise ValueError("Choose an existing local music folder")
    _write_json(STATE / "music-library.json", {"folder": str(folder)})
    return folder


def _redirected(info):
    return stat.S_ISLNK(info.st_mode) or bool(
        getattr(info, "st_file_attributes", 0) & 0x400
    )


def _plain(path):
    for component in [*reversed(path.parents), path]:
        try:
            info = component.lstat()
        except FileNotFoundError:
            continue
        if _redirected(info):
            raise ValueError(f"Redirected path: {component}")
    return path


def _relative(name):
    if not isinstance(name, str) or not re.fullmatch(
        r"(?:\.private/)?[\w-]+(?:/[\w-]+)*\.[\w-]+", name
    ):
        raise ValueError(f"Invalid private media path: {name}")
    return name


def _inventory(root, name):
    path = _plain(root / "shared" / name)
    files = _json(path)
    if not isinstance(files, list):
        raise ValueError(f"Expected an array in {name}")
    for entry in files:
        _relative(entry)
    if len(set(entry.casefold() for entry in files)) != len(files):
        raise ValueError(f"Duplicate paths in {name}")
    return files


def _coverage(root):
    catalog = _json(MANIFEST)
    if catalog["version"] != 1:
        raise ValueError("Unsupported music manifest version")
    recordings = catalog["recordings"]
    paths = [rec["path"] for rec in recordings.values()]
    scores = _inventory(root, "local-scores.json")
    clips = _inventory(root, "local-clips.json")
    if len(set(paths)) != len(paths) or set(paths) != set(scores):
        raise ValueError(
            "Music manifest recordings must match shared/local-scores.json"
        )
    if sorted(catalog["clips"]) != sorted(clips) or set(paths) & set(clips):
        raise ValueError(
            "Music manifest clips must match shared/local-clips.json and be separate from scores"
        )
    all_tracks = [
        track for event in catalog["events"].values() for track in event["tracks"]
    ]
    if len(set(all_tracks)) != len(all_tracks) or set(all_tracks) != {
        rec["path"] for rec in recordings.values() if rec["required"]
    }:
        raise ValueError("Music manifest must assign every required track exactly once")
    originals = catalog["originals"]
    dependencies = [(name, name, "clip") for name in clips] + [
        (".private/originals/" + _relative(name), name, "original")
        for name in originals
    ]
    all_dependencies = [
        dep
        for show in catalog["events"].values()
        for dep in show.get("dependencies", [])
    ]
    if sorted(all_dependencies) != sorted(path for path, _, _ in dependencies):
        raise ValueError(
            "Music manifest must assign every private dependency exactly once"
        )
    return recordings, dependencies


def _trusted_index(library):
    try:
        index = _json(_plain(library / "index.json"))
    except FileNotFoundError:
        return {}
    if not isinstance(index, dict):
        raise ValueError("A music index must be a JSON object")
    return index


def _accepted(index, recording_id, record):
    # Stable IDs take precedence. Legacy entries can follow an explicitly reviewed rename.
    for key in (recording_id, record["path"], *record.get("previousPaths", [])):
        if key in index:
            entry = index[key]
            if not isinstance(entry, dict) or not isinstance(
                entry.get("approvedSha256", []), list
            ):
                raise ValueError(f"Invalid index entry for {recording_id}")
            approved = [entry.get("sha256"), *entry.get("approvedSha256", [])]
            if not all(
                isinstance(value, str) and HEX.fullmatch(value) for value in approved
            ):
                raise ValueError(f"Invalid approved hash for {recording_id}")
            return set(approved)
    return set()


def digest(file):
    with file.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def publish(src, dest, sha):
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=dest.parent, delete=False) as f:
        tmp = Path(f.name)
    try:
        shutil.copyfile(src, tmp)
        if digest(tmp) != sha:
            raise ValueError("Copy mismatch: " + dest.name)
        # Atomic no-clobber publication. Only the temporary copy is linked.
        os.link(tmp, dest)
    finally:
        tmp.unlink(missing_ok=True)


class _HashCache:
    def __init__(self):
        self.path = STATE / "music-hashes.json"
        try:
            self.previous = _json(self.path)
        except (OSError, ValueError):
            self.previous = {}
        if not isinstance(self.previous, dict):
            self.previous = {}
        self.current = {}

    def hash(self, file):
        info = file.stat()
        key = [info.st_size, info.st_mtime_ns, info.st_ctime_ns, info.st_ino]
        cached = self.previous.get(str(file))
        valid = (
            isinstance(cached, list)
            and len(cached) == 2
            and cached[0] == key
            and isinstance(cached[1], str)
            and HEX.fullmatch(cached[1])
        )
        sha = cached[1] if valid else digest(file)
        self.current[str(file)] = [key, sha]
        return sha

    def save(self):
        try:
            _write_json(self.path, {**self.previous, **self.current})
        except OSError:
            # A read-only profile still permits a full check.
            pass


def _scan(library, cache):
    hashes, names = defaultdict(list), set()
    inaccessible = False

    def access_failed(error):
        nonlocal inaccessible
        inaccessible = True

    for folder, dirs, files in os.walk(library, onerror=access_failed):
        base = Path(folder)
        safe_dirs = []
        for name in dirs:
            try:
                if not _redirected((base / name).lstat()):
                    safe_dirs.append(name)
            except OSError as error:
                access_failed(error)
        dirs[:] = sorted(safe_dirs)
        for name in sorted(files):
            file = base / name
            if file == library / "index.json":
                continue
            try:
                info = file.lstat()
                if _redirected(info) or not stat.S_ISREG(info.st_mode):
                    continue
                hashes[cache.hash(file)].append(file)
                names.add(name.casefold())
            except OSError as error:
                access_failed(error)
    return hashes, names, inaccessible


def _validate_restore(root, paths):
    if (
        ".release-work" in {part.lower() for part in root.parts}
        or "review-v2" in {part.lower() for part in root.parts}
        or os.path.lexists(root / "CLAUDE-REVIEW.md")
        or not (root / ".git").exists()
    ):
        raise ValueError("Use a private Git checkout, never the public review tree")

    def git(*args):
        result = subprocess.run(
            ["git", "-C", str(root), *args], text=True, capture_output=True
        )
        if args[0] != "check-ignore" or result.returncode != 1:
            result.check_returncode()
        return result.stdout.splitlines()

    if Path(git("rev-parse", "--show-toplevel")[0]).resolve() != root:
        raise ValueError("Choose the root of a private Git checkout")
    if git("ls-files", "--", *paths) or set(git("check-ignore", "--", *paths)) != set(
        paths
    ):
        raise ValueError("Every private score must be Git-ignored and untracked")


def _status(row, status, reason=None):
    row["status"] = status
    if reason:
        row["reason"] = reason
    return row


def _present(root, row, hashes):
    try:
        file = _plain(root / row["path"])
        info = file.lstat()
        if not stat.S_ISREG(info.st_mode):
            return _status(row, "conflict", "Destination is not a regular file")
        if not hashes:
            return _status(row, "unindexed", "No trusted recording fingerprint")
        actual = digest(file)
        row["sha256"] = actual
        if actual in hashes:
            return _status(row, "matched")
        return _status(row, "different", "Checkout mismatch")
    except FileNotFoundError:
        return None
    except ValueError:
        return _status(row, "conflict", "Redirected destination")
    except OSError:
        return _status(row, "unavailable", "Cannot read destination")


def _dependency_rows(root, dependencies):
    if not dependencies:
        return []
    try:
        fingerprints = _json(_plain(root / ".private/media.json"))
    except (OSError, ValueError):
        fingerprints = {}
    rows = []
    bundled = _json(MANIFEST).get("bundledClips", {})
    for path, key, kind in dependencies:
        if kind == "clip" and path in bundled:
            kind = "bundled"
        row = {"path": path, "kind": kind, "required": True}
        sha = bundled[path] if kind == "bundled" else fingerprints.get(key)
        approved = {sha} if isinstance(sha, str) and HEX.fullmatch(sha) else set()
        rows.append(
            _present(root, row, approved)
            or _status(row, "missing", "Media dependency absent")
        )
    return rows


def inspect(root, library=None, restore=False):
    """Check score bytes and separately report private clip and original dependencies."""
    root = _plain(Path(root).absolute()).resolve(strict=True)
    library = (
        Path(library if library is not None else get_library()).expanduser().absolute()
    )
    records, dependencies = _coverage(root)
    marker = _plain(root / ".private/media.json")
    pins = _json(marker) if marker.exists() else None
    if restore:
        if pins is None and not _plain(library / "index.json").is_file():
            raise ValueError("Select your trusted music folder including index.json")
        _validate_restore(root, [record["path"] for record in records.values()])
        if root == library or root in library.parents or library in root.parents:
            raise ValueError("Keep the private music folder outside the checkout")
    available = True
    try:
        index = _trusted_index(_plain(library))
        available = library.is_dir()
    except OSError:
        available = False
        index = {}
    files, pending = [], []
    cache = _HashCache()
    candidates = None
    for recording_id, record in records.items():
        name = record["path"]
        row = {"path": name, "recording": recording_id, "required": record["required"]}
        files.append(row)
        approved = _accepted(index, recording_id, record)
        if pins is not None:
            pin = pins.get(name)
            if (
                not isinstance(pin, str)
                or not HEX.fullmatch(pin)
                or (approved and pin not in approved)
            ):
                _status(
                    row,
                    "conflict",
                    "Private launcher and library fingerprints disagree",
                )
                continue
            # A locally approved alternate still needs a reviewed launcher index update.
            approved = {pin}
        if _present(root, row, approved):
            continue
        if not available:
            _status(row, "unavailable", "Music folder is unavailable")
            continue
        if not approved:
            _status(row, "unindexed", "No trusted recording fingerprint")
            continue
        if candidates is None:
            candidates = _scan(library, cache)
        hashes, names, inaccessible = candidates
        matches = sorted(sha for sha in approved if sha in hashes)
        if len(matches) > 1:
            _status(
                row, "conflict", "Several different approved recordings are available"
            )
        elif matches:
            sha = matches[0]
            _status(row, "missing", "Exact library match available")
            row["restorable"] = True
            pending.append((hashes[sha][0], root / name, sha, row))
        elif inaccessible:
            _status(row, "unavailable", "Cannot read all library candidates")
        elif Path(name).name.casefold() in names or any(
            (sha + Path(name).suffix).casefold() in names for sha in approved
        ):
            _status(row, "different", "Library mismatch")
        else:
            _status(row, "missing", "Exact recording is absent from the library")
    cache.save()
    restored = 0
    if restore and pending:
        # Verify the entire batch before publishing any score.
        for source, dest, sha, _ in pending:
            if digest(_plain(source)) != sha or _plain(dest).exists():
                raise ValueError(
                    f"Restore inputs changed during inspection: {dest.name}"
                )
        log = STATE / "recovery" / (uuid4().hex + ".json")
        recovery = {
            "checkout": str(root),
            "pending": [row["path"] for _, _, _, row in pending],
            "restored": [],
            "complete": False,
        }
        _write_json(log, recovery)
        for source, dest, sha, row in pending:
            publish(_plain(source), _plain(dest), sha)
            restored += 1
            recovery["restored"].append(row["path"])
            _write_json(log, recovery)
            _status(row, "matched")
            row.pop("reason")
            row.pop("restorable")
            row["sha256"] = sha
        recovery["complete"] = True
        _write_json(log, recovery)
    counts = Counter(row["status"] for row in files)
    return {
        "files": files,
        "dependencies": _dependency_rows(root, dependencies),
        "summary": {
            **{status: counts[status] for status in STATUSES},
            "restored": restored,
        },
        "required": sum(row["required"] for row in files),
        "verified": counts["matched"],
        "missing": [row["path"] for row in files if row["status"] == "missing"],
        "conflicts": [
            f"{row['reason']}: {row['path']}"
            for row in files
            if row["status"] not in ("missing", "matched")
        ],
        "restored": restored,
    }
