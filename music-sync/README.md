# nuddel Cinema Music Sync

<img src="../docs/images/cinema-music.svg" alt="Music Sync reads your private index, matches recordings by content and checks cue rules offline. The dashboard shows the results." width="100%">

**Is the right file installed?** Music Sync checks that locally, even after you rename a track. **Did the music start on cue?** That needs a separate [Lab playback check](../cinema-tools/README.md#record-with-music). You can check your whole folder first and rehearse the shows that need attention.

On another Windows PC, use the nuddel/integrated Git checkout with Git, Python 3.11 or newer and Node.js 24 or newer. No pip or npm install is needed.

1. Copy your **Cinema Event Music** folder privately, including **index.json**. Keep it outside the checkout. The index maps each recording to its exact SHA-256 digest. Filenames and subfolders can change.
2. Double-click **Music Sync.bat** at the top of the checkout. Choose your music folder when prompted, or press **F** to change it. You can also drop a folder onto the batch file.
3. Review the matches. Press **R** to restore missing scores. Existing files are left alone, including different cuts. The folder choice is saved locally.
4. Open **Special events → Check music**. The portable tool verifies recordings and checks cue logic offline. The **starts checked** count needs a separate Lab playback run. Existing Lab receipts are preserved. Refresh those with your Lab after a merge.

The folder covers 21 score files including three alternates. LOTR Balrog uses two optional private cuts at `special-events/lotr/audio/departure.webm` and `special-events/lotr/audio/fellowship.webm`. Without those cuts, leave music off for effects and dialogue. It includes the opening cues for Marauder’s Map and Dementors. Add the exact cuts and their index entries to your private music folder when updating a backup. With a private checkout, the matching `.private/media.json` fingerprints also identify approved recordings. LOTR Balrog includes its four effects and scene files in Git. Music Sync checks them against the bundled hashes. Eight other assets remain private, comprising six First Kernel clips and the original audio versions of Sky Exit and Rotating Corridor. For the full private installation, retain your own private media and its matching `.private/media.json`. Music Sync never supplies or downloads missing films. A missing private dependency produces a nonzero exit even when every song restored correctly.

On the command line, run these from the checkout root. The first command previews matches and refreshes the local dashboard status. The second also restores missing songs.

```powershell
python music-sync/sync.py "D:\Cinema Event Music"
python music-sync/sync.py "D:\Cinema Event Music" --restore
```

Use only your own trusted index and code. The command checks event logic by running extracts from this checkout in Node. It never runs an event or connects to OBS. Keep the library, private receipts and recordings out of Git.
