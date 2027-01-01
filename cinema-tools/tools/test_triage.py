import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from PIL import Image
import triage


class Triage(unittest.TestCase):
    def test_missing_is_unknown(self):
        report = triage.summarize(dict(state='incomplete', errors=[dict(message='hidden')]))
        self.assertEqual(report['state'], 'incomplete')
        self.assertEqual(report['harness'][0]['message'], 'hidden')
        for key in ('viewer','recorder','independent','tint','identity','cueTiming'):
            self.assertEqual(report[key], 'unknown')

    def test_clocks(self):
        gap = dict(offsetSec=3, durationMs=800)
        data = triage.summarize(dict(capture=dict(viewerGaps=[], sourceGaps=[gap])))
        self.assertEqual(data['viewer']['count'], 0)
        self.assertEqual(data['recorder']['gaps'], [gap])

    def test_probe(self):
        with TemporaryDirectory() as tmp:
            path = Path(tmp)/'probe.txt'
            path.write_text('Build b test\n  playing interior, 9 output holds >100 ms (1 enclosed), 2 rAF gaps >100 ms')
            self.assertEqual(triage.independent(path,'b')['holds'], 9)
            with self.assertRaises(ValueError):
                triage.independent(path,'other')

    def test_pairs_and_reuse(self):
        def fake(*args):
            im = Image.new('RGB',(256,144))
            if float(args[args.index('-ss')+1])>1:
                im.paste('white',(80,135,140,144))
            im.save(args[-1])

        with TemporaryDirectory() as tmp, patch.object(triage,'EVIDENCE',Path(tmp)), \
                patch.object(triage,'ff',side_effect=fake) as decoder, \
                patch('subprocess.check_output',return_value=b'ffmpeg'):
            folder = Path(tmp)/'build'/'take'
            folder.mkdir(parents=True)
            run = dict(run='take', build='build', capture=dict(container=dict(durationSec=3)))
            result = folder/'result.json'
            result.write_text(json.dumps(run))
            video = folder/'playback.mp4'
            video.write_bytes(b'a')

            def render():
                return triage.review_run(folder,[('cut',1)], [.5,.5,.4], None)

            path, report, _ = render()
            self.assertEqual(report['review'][0]['atSec'],1.1)
            self.assertEqual(render()[2],'reused')
            self.assertEqual(decoder.call_count,2)
            (path.parent/'pairs.jpg').write_bytes(b'bad')
            self.assertEqual(render()[2],'written')
            video.write_bytes(b'b')
            self.assertNotEqual(render()[0],path)
            result.write_text(json.dumps(dict(run,state='incomplete')))
            self.assertEqual(render()[2],'written')
