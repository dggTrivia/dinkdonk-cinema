import unittest, json, tempfile, threading
from pathlib import Path
from urllib.request import Request, build_opener, ProxyHandler
from urllib.error import HTTPError
from unittest.mock import patch
from review import chapters,clip
from operator_cli import preview_server,lookup

class Reviews(unittest.TestCase):
    def setUp(self):
        self.r=json.loads(Path(__file__).with_name('example.json').read_text())
        self.r.update(capture=dict(startMs=self.r['startMs']-700,container=dict(durationSec=24)))
    def test_gap_links(self):
        from review import gap_links
        self.assertEqual(gap_links({'sourceGaps':[]}), '')
        self.assertIn('No viewer',gap_links({'sourceGaps':[],'viewerGaps':[]}))
        links=gap_links({'viewerGaps':[dict(offsetSec=.22,durationMs=146)],
                         'sourceGaps':[dict(offsetSec=3.6,durationMs=150)]})
        self.assertIn('data-t="0.000">Viewer',links)
        self.assertIn('data-t="3.100">Capture',links)
    def test_handles_and_preroll(self):
        self.assertEqual(chapters(self.r)[0]['mediaSec'],.7)
        with self.assertRaises(ValueError):clip(None,self.r,'nowhere',2)
        with self.assertRaises(ValueError):clip(None,self.r,'start',float('nan'))
    def test_invalid_cues(self):
        self.r['markers'].append(dict(id='start',label='Duplicate',seconds=1))
        with self.assertRaises((AssertionError,ValueError)):chapters(self.r)
        self.r['markers'][1].update(id='end',seconds=300)
        with self.assertRaises(ValueError):chapters(self.r)
    def test_chapters_use_the_runs_staged_target(self):
        self.r['target']='next-sdk'
        self.r['markers'].append(dict(id='restored',label='Returned',seconds=8))
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder)
            targets={name:root/name for name in ('next','next-sdk')}
            for target in targets.values():
                event=target/'special-events'/'kiss'
                event.mkdir(parents=True)
                (event/'metadata.json').write_text(json.dumps({
                    'title':target.name,'markers':[dict(id=target.name,label='Marker',seconds=3)],
                }),encoding='utf8')
            with patch.dict('review.TARGETS',targets):
                cues=chapters(self.r)
                self.assertEqual(cues[1]['id'],'next-sdk')
                self.assertEqual(cues[1]['mediaSec'],3.7)
                self.assertEqual(self.r['title'],'next-sdk')
    def test_one_review_only(self):
        with self.assertRaises(ValueError):lookup('../lab')
        with tempfile.TemporaryDirectory() as d:
            folder=Path(d).resolve()
            (folder/'index.html').write_bytes(b'hello')
            (folder/'video.mp4').write_bytes(b'abcdef')
            (folder/'error.txt').write_bytes(b'do not serve')
            server,url=preview_server(folder)
            with server:
                worker=threading.Thread(target=server.serve_forever,daemon=True)
                worker.start()
                try:
                    web=build_opener(ProxyHandler({}))
                    with web.open(url) as res:self.assertEqual(res.read(),b'hello')
                    with web.open(Request(url+'video.mp4',headers={'Range':'bytes=1-3'})) as res:
                        self.assertEqual(res.status,206)
                        self.assertEqual(res.read(),b'bcd')
                    for path in ('error.txt','../index.html','%2e%2e/index.html','video.mp4/'):
                        with self.assertRaises(HTTPError):web.open(url+path)
                finally:server.shutdown()
            worker.join()

if __name__=='__main__':unittest.main()
