"""Check PCM packet clocks in two browser windows with different time origins."""

import asyncio
import base64
import io
import math
import struct
import unittest
import wave
from pathlib import Path

from playwright.async_api import async_playwright


def waveform():
    stream = io.BytesIO()
    with wave.open(stream, 'wb') as wav:
        wav.setparams((1, 2, 48000, 0, 'NONE', 'not compressed'))
        wav.writeframes(b''.join(
            struct.pack('<h', int(10000 * math.sin(i * math.tau * 440 / 48000)))
            for i in range(48000)
        ))
    return stream.getvalue()


async def exercise():
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(channel='msedge', headless=True,
            args=['--mute-audio', '--autoplay-policy=no-user-gesture-required'])
        try:
            page = await browser.new_page()
            base = 'http://localhost:18891'

            async def serve(route):
                if route.request.url.endswith('/test.wav'):
                    await route.fulfill(body=waveform(), content_type='audio/wav')
                else:
                    await route.fulfill(body='<!doctype html><body></body>', content_type='text/html')

            await page.route(base + '/**', serve)
            await page.add_init_script(path=Path(__file__).with_name('recorder-audio.js'))
            await page.goto(base)
            await page.wait_for_timeout(1000)
            async with page.expect_event('framenavigated', predicate=lambda f: f.url == base + '/frame'):
                await page.evaluate("""() => {
                    const frame = document.createElement('iframe');
                    frame.src = '/frame';
                    document.body.append(frame);
                }""")
            results = []
            for kind in ('media', 'graph'):
                await page.evaluate('() => __cinemaRecordAudio.begin()')
                onset = await page.evaluate("""async kind => {
                    const win = document.querySelector('iframe').contentWindow;
                    const now = () => win.performance.timeOrigin + win.performance.now();
                    if (kind === 'media') {
                        const audio = new win.Audio('/test.wav');
                        await audio.play();
                        return now();
                    }
                    const ctx = new win.AudioContext();
                    await ctx.resume();
                    const oscillator = ctx.createOscillator();
                    oscillator.connect(ctx.destination);
                    oscillator.start();
                    oscillator.stop(ctx.currentTime + .65);
                    return now();
                }""", kind)
                await page.wait_for_timeout(800)
                report = await page.evaluate('() => __cinemaRecordAudio.end()')
                for index, track in enumerate(report['tracks']):
                    track['packets'] = await page.evaluate(
                        '([id, count]) => __cinemaRecordAudio.read(id, 0, count)', [index, track['chunks']])
                await page.evaluate('() => __cinemaRecordAudio.clear()')
                results.append((kind, onset, report))
            return results
        finally:
            await browser.close()


class RecorderClockTest(unittest.TestCase):
    def test_direct_media_and_webaudio_use_their_context_owner_clock(self):
        for kind, onset, report in asyncio.run(exercise()):
            with self.subTest(kind=kind):
                self.assertEqual(report['preroll']['state'], 'ready')
                self.assertEqual(report['mediaErrors'], [])
                if kind == 'media':
                    self.assertEqual(report['mediaPaths'], ['/test.wav'])
                self.assertEqual(len(report['tracks']), 1)
                track, = report['tracks']
                self.assertEqual(track['errors'], [])
                self.assertEqual(track['flushState'], 'acked')
                clock_time, epoch = track['clock'][-1]
                first_signal = None
                for packet in track['packets']:
                    pcm = struct.iter_unpack('<ff', base64.b64decode(packet['pcm']))
                    first_signal = next((packet['frame'] + i for i, (left, right) in enumerate(pcm)
                                         if max(abs(left), abs(right)) > .03), None)
                    if first_signal is not None:
                        break
                self.assertIsNotNone(first_signal)
                first_signal_epoch = epoch + 1000 * (first_signal / track['sampleRate'] - clock_time)
                self.assertAlmostEqual(first_signal_epoch, onset, delta=350)


if __name__ == '__main__':
    unittest.main()
