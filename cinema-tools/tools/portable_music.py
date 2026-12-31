"""Access the checkout's shared offline music library without a second copy."""

import sys

from isolation import DEV


MUSIC_SYNC = DEV.parent / "music-sync"
sys.path.insert(0, str(MUSIC_SYNC))
try:
    from music_library import MANIFEST, _plain, _write_json, digest, get_library, inspect, set_library
finally:
    sys.path.remove(str(MUSIC_SYNC))
