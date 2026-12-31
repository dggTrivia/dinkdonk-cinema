import base64
import json
import math
import shutil
import struct
import subprocess
import tempfile
import unittest
from array import array
from importlib.util import find_spec
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from recorder import expects_audio, AUDIO_SCRIPT, FPS, Frame, Recorder, _calibration_onsets, clock_fit, frame_metrics, timeline


class RecorderTests(unittest.TestCase):
    def test_silent_effects_do_not_disable_music_checks(self):
        self.assertTrue(expects_audio({"sound": False, "music": True}))
        self.assertFalse(expects_audio({"sound": False, "music": False}))
        self.assertTrue(expects_audio({"sound": True, "music": False}))

    @unittest.skipUnless(shutil.which("node"), "Node.js required")
    def test_worklet_flushes_before_a_render_gap(self):
        script = AUDIO_SCRIPT.read_text(encoding="utf8").split("const processor = `", 1)[1].split("`;", 1)[0]
        program = """
        import assert from 'node:assert/strict';
        const messages = [];
        globalThis.AudioWorkletProcessor = class {
          constructor() { this.port = {postMessage: data => messages.push(data)}; }
        };
        globalThis.registerProcessor = (_, Processor) => globalThis.RecorderTap = Processor;
        """ + script + """
        const sink = new globalThis.RecorderTap();
        const render = frame => {
          globalThis.currentFrame = frame;
          const signal = new Float32Array(128).fill(.125);
          return sink.process([[signal, signal]], [[new Float32Array(128)]]);
        };
        render(0); render(128); render(384); render(512);
        sink.port.onmessage();
        assert.equal(render(640), false);
        assert.deepEqual(messages.slice(0, -1).map(({packet, frame, samples}) =>
          [packet, frame, samples.length / 2, samples[0]]), [[0, 0, 256, .125], [1, 384, 256, .125]]);
        assert.deepEqual(messages.at(-1), {flushed: true, packets: 2, frames: 512});
        """
        done = subprocess.run(["node", "--input-type=module"], input=program, text=True,
                              capture_output=True, timeout=10)
        self.assertEqual(done.returncode, 0, done.stderr)

    @unittest.skipUnless(shutil.which("node"), "Node.js required")
    def test_silent_native_preroll_does_not_create_a_capture_track(self):
        program = """
        import assert from 'node:assert/strict';
        let opened = 0, closed = 0, connected = 0, modules = 0;
        globalThis.AudioNode = class {
          connect() { connected++; }
          disconnect() {}
          start() { assert.equal(this.offset.value, 0); }
        };
        globalThis.AudioContext = class {
          constructor() {
            opened++;
            this.audioWorklet = {addModule: async url => {
              assert.ok(url.startsWith('blob:'));
              modules++;
            }};
            this.destination = {};
            this.clock = 0;
            this.state = 'running';
          }
          createConstantSource() { return Object.assign(new AudioNode(), {offset:{value:1}, context:this}); }
          resume() { return Promise.resolve(); }
          close() { closed++; return Promise.resolve(); }
          getOutputTimestamp() { return {contextTime: this.clock += .06, performanceTime: 1}; }
        };
        globalThis.HTMLMediaElement = class {};
        globalThis.window = globalThis.parent = globalThis;
        globalThis.document = {querySelectorAll: () => []};
        globalThis.requestAnimationFrame = () => 1;
        globalThis.cancelAnimationFrame = () => {};
        """ + AUDIO_SCRIPT.read_text(encoding="utf8") + """
        await __cinemaRecordAudio.begin();
        const ended = await __cinemaRecordAudio.end();
        assert.equal(ended.preroll.state, 'ready');
        assert.deepEqual(ended.tracks, []);
        __cinemaRecordAudio.clear();
        assert.deepEqual([opened, closed, connected, modules], [1, 1, 1, 1]);
        """
        done = subprocess.run(["node", "--input-type=module"], input=program, text=True,
                              capture_output=True, timeout=10)
        self.assertEqual(done.returncode, 0, done.stderr)

    def test_presentation_sorting_and_repetition(self):
        frames = [Frame(1000, 0, 1), Frame(1035, 1, 1), Frame(1180, 2, 1)]
        output = list(timeline(frames, 1233))
        self.assertEqual([frame.offset for frame in output], [0, 1, 1, 1, 1, 2, 2])
        metrics = frame_metrics(frames, output, 1233)
        self.assertEqual(metrics["repeatedOutputFrames"], 4)
        self.assertEqual(metrics["sourceGaps"], [{"offsetSec": .035, "durationMs": 145}])

    def test_clock_fit_preserves_epoch_and_supplies_drift(self):
        origin = 1770000000000
        points = [(seconds, origin + seconds * 1000.4) for seconds in range(1, 6)]
        offset, scale, residual = clock_fit(points)
        self.assertAlmostEqual(offset, origin, places=2)
        self.assertAlmostEqual(scale, 1000.4, places=2)
        self.assertLess(residual, .002)
        self.assertIsNone(clock_fit([]))

    def test_clock_discontinuity_is_visible(self):
        points = [(1, 2000), (2, 3000), (3, 4500), (4, 5500)]
        _, scale, residual = clock_fit(points)
        self.assertEqual(scale, 1000)
        self.assertGreater(residual, 100)

    @unittest.skipUnless(find_spec("numpy"), "NumPy required")
    def test_effect_matching_accounts_for_overlapping_audio(self):
        import numpy as np
        from check_kiss import RATE, match, peck_reference

        source = np.random.default_rng(11)
        peck = peck_reference(source.normal(0, .1, RATE // 3))
        mixed = source.normal(0, .015, RATE * 2)
        begin = round(.953 * RATE)
        mixed[begin:begin + len(peck)] += peck
        actual, score, margin = match(mixed, peck, .9)
        self.assertAlmostEqual(actual, .953, delta=1 / RATE)
        self.assertGreater(score, .9)
        self.assertGreater(margin, .7)

    @unittest.skipUnless(find_spec("numpy"), "NumPy required")
    def test_kiss_effect_references_use_the_runs_staged_target(self):
        import numpy as np
        from check_kiss import check

        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            result = {
                "event": "kiss", "run": "fixture", "target": "next-sdk", "startMs": 1000,
                "options": {"music": False}, "capture": {"startMs": 1000},
                "artifacts": {"video": "playback.mp4"}, "markers": [{"id": "contact", "seconds": 1}],
            }
            (root / "result.json").write_text(json.dumps(result), encoding="utf8")
            samples = np.ones(8)
            stage = root / "next-sdk"
            with (patch.dict("check_kiss.TARGETS", {"next-sdk": stage}),
                  patch("check_kiss.decode", return_value=samples) as decode,
                  patch("check_kiss.peck_reference", return_value=samples),
                  patch("check_kiss.match", side_effect=lambda _a, _b, expected: (expected, 1, 1))):
                self.assertEqual(check(root)["state"], "passed")
                self.assertEqual([call.args[0] for call in decode.call_args_list], [
                    root / "playback.mp4", *(stage / "shared" / f"kiss-{cue}.webm" for cue in ("pass", "peck", "stands")),
                ])

    @unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "FFmpeg required")
    def test_encode_and_decode_three_markers(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp)
            result = {"options": {"sound": True}, "checks": {}, "artifacts": {}}
            rec = Recorder(None, path, result)
            rec.workdir = tempfile.TemporaryDirectory(dir=path)
            work = Path(rec.workdir.name)
            try:
                rec.spool = (work / "test.jpgs").open("w+b")
                frame_positions = []
                for color in ("0x102030", "magenta"):
                    jpeg = subprocess.check_output([
                        "ffmpeg", "-v", "error", "-f", "lavfi", "-i", f"color={color}:s=128x96",
                        "-frames:v", "1", "-c:v", "mjpeg", "-f", "image2pipe", "-",
                    ])
                    frame_positions.append((rec.spool.tell(), len(jpeg)))
                    rec.spool.write(jpeg)
                video_bursts = (6, 15, 24)
                for frame in range(FPS):
                    color = any(0 <= frame - burst < 4 for burst in video_bursts)
                    rec.frames.append(Frame(100000 + frame * 1000 / FPS, *frame_positions[color]))
                rec.end_ms = 101000
                source = work / "test.f32"
                audio_rate = 48000
                audio_start = .05
                pcm = array("f")
                for sample in range(audio_rate):
                    sec = sample / audio_rate + audio_start
                    pulse = any(0 <= sec - burst / FPS < .12 for burst in video_bursts)
                    level = .25 * math.sin(sample / audio_rate * 2 * math.pi * 997) if pulse else 0
                    pcm.extend((level, level))
                source.write_bytes(pcm.tobytes())
                rec.audio_files = [(source, audio_rate, 100000 + audio_start * 1000)]
                rec.metrics.update({
                    "startMs": 100000, "viewport": {"width": 128, "height": 96},
                    "audioSources": [{"errors": [], "missingSamples": 0, "clockResidualMs": 0,
                                      "peakDbfs": -12, "clippedChannelSamples": 0}],
                })
                rec._encode()
                self.assertEqual(rec.metrics["state"], "complete")
                self.assertEqual(result["checks"]["captureDecode"], "passed")
                self.assertEqual(result["checks"]["captureAudio"], "passed")
                visual, audio = _calibration_onsets(path / result["artifacts"]["video"])
                self.assertEqual(len(visual), 3)
                self.assertEqual(len(audio), 3)
                for actual, tone, expected in zip(visual, audio, video_bursts):
                    self.assertAlmostEqual(actual, expected / FPS, delta=.001)
                    self.assertAlmostEqual(tone, expected / FPS, delta=.01)
            finally:
                rec._close_files()


class AudioPacketTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.pcm = struct.pack("<ff", .25, .25) * 256
        packets = [dict(packet=index, frame=frame, pcm=base64.b64encode(self.pcm).decode("ascii"))
                   for index, frame in enumerate((256, 640))]
        self.viewer = SimpleNamespace(evaluate=AsyncMock(return_value=packets))
        self.recording = Recorder(self.viewer, temp.name, {})
        self.recording.workdir = temp
        self.recording.metrics["startMs"] = 1000
        self.track = {
            "sampleRate": 48000, "clock": [(0, 1000)], "requestedAt": 1000,
            "firstReceivedAt": 1020, "frames": 512, "chunks": 2, "flushState": "closed", "errors": [],
        }

    async def test_actual_gap_is_preserved_at_the_quantum_boundary(self):
        await self.recording._collect_track(0, self.track)
        timing = self.recording.metrics["audioSources"][0]
        self.assertEqual(timing["errors"], [])
        self.assertEqual(timing["flushState"], "closed")
        self.assertEqual(timing["missingSamples"], 128)
        self.assertEqual(timing["gaps"], [{"atSec": .0107, "samples": 128}])
        pcm, _, _ = self.recording.audio_files[0]
        self.assertEqual(pcm.read_bytes(), self.pcm + bytes(128 * 8) + self.pcm)

    async def test_truncated_packet_batch_and_frame_count_fail(self):
        packets = self.viewer.evaluate.return_value
        self.viewer.evaluate.return_value = packets[:1]
        with self.assertRaisesRegex(ValueError, "packet batch length"):
            await self.recording._collect_track(0, self.track)
        self.viewer.evaluate.return_value = packets
        with self.assertRaisesRegex(ValueError, "sample count"):
            await self.recording._collect_track(0, {**self.track, "frames": 640})


if __name__ == "__main__":
    unittest.main()
