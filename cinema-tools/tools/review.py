"""Derive a local review from a complete linear capture."""
import json, re, subprocess, sys
from html import escape as esc
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from isolation import DEFAULT_TARGET, EVIDENCE, TARGETS, write_json
from contract import validate

def ff(*args):
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y',*map(str,args)],check=True,timeout=120)

def chapters(r):
    root=TARGETS.get(r.get('target',DEFAULT_TARGET))
    cues=r['markers']
    if root is not None and len(cues)==2:
        meta=root/'special-events'/r['event']/'metadata.json'
        if meta.is_file():
            info=json.loads(meta.read_text(encoding='utf8'))
            cues[1:1]=info['markers']
            r['title']=info['title']
    validate(r)
    lead=(r['startMs']-r['capture']['startMs'])/1000
    length=r['capture']['container']['durationSec']
    for cue in cues:
        at=lead+cue['seconds']
        if not 0<=at<length or not re.fullmatch('[a-z][a-z0-9-]*',cue['id']):
            raise ValueError('Cue outside recording or invalid ID')
        cue['mediaSec']=round(at,3)
    r['preRollSec']=round(lead,3)
    return cues

def clip(folder,r,section,handles,*,cues=None):
    if cues is None:cues=chapters(r)
    if not re.fullmatch('[a-z][a-z0-9-]{0,89}',section):raise ValueError('Invalid clip section')
    if not 0<=handles<=60:raise ValueError('Handles out of range')
    i=next((i for i,m in enumerate(cues) if m['id']==section),None)
    if i is None:raise ValueError('Available sections: '+', '.join(m['id'] for m in cues))
    start=max(0,cues[i]['mediaSec']-handles)
    duration=r['capture']['container']['durationSec']
    end=min(duration,(cues[i+1]['mediaSec'] if i+1<len(cues) else duration)+handles)
    name='clip-'+section+'.mp4'
    ff('-ss',start,'-i',folder/'playback.mp4','-t',end-start,'-c:v','libx264','-crf',18,
       '-c:a','aac','-b:a','160k','-movflags','+faststart',folder/name)
    r['clip']=dict(source='full linear playback',section=section,startSec=start,endSec=end,handlesSec=handles)
    r['artifacts']['clip']=name

def report(folder,r,section=None,handles=2):
    cues=chapters(r)
    if section:clip(folder,r,section,handles,cues=cues)
    movie=folder/'playback.mp4'
    cap=r['capture']
    length=cap['container']['durationSec']
    moments=[(.09,'Before')]+[(c['mediaSec'],c['label']) for c in cues]+[(length-.14,'After')]
    for point in (.2,.42,.6,.8):
        t=length*point
        if min(abs(t-at) for at,_ in moments)>.65:moments.append((t,'Playback'))
    moments.sort()
    board=Image.new('RGB',(1440,312*((len(moments)+2)//3)),(15,20,27))
    draw=ImageDraw.Draw(board)
    try:font=ImageFont.truetype('segoeui.ttf',19)
    except OSError:font=ImageFont.load_default(size=17)
    frames=[]
    for i,(at,label) in enumerate(moments):
        frame='frame-%02d.jpg'%i
        ff('-ss',max(0,at),'-i',movie,'-frames:v','1','-q:v','2',folder/frame)
        frames.append(dict(time=at,label=label,file=frame))
        x,y=480*(i%3),312*(i//3)
        with Image.open(folder/frame) as img:board.paste(img.resize((480,270),Image.Resampling.LANCZOS),(x,y))
        draw.text((x+14,y+275),f'{at:05.2f}s   {label[:34]}',fill='#e1e7f4',font=font)
    board.save(folder/'storyboard.jpg',quality=92)
    r['frames']=frames
    r['artifacts'].update(storyboard='storyboard.jpg',review='index.html',trace='trace.json')
    if cap['container'].get('audioCodec'):
        ff('-i',movie,'-vn','-c:a','copy',folder/'effects.m4a')
        r['artifacts']['audio']='effects.m4a'
    compare(folder,r)
    write_json(folder/'chapters.json',cues)
    r['checks']['chapters']='passed'
    write_json(folder/'result.json',r)
    render(folder,r)

def compare(folder,r):
    # Compare identical semantic beats when the cast or pre-roll differs.
    previous=sorted(folder.parents[1].glob('*/*/index.html'),key=lambda p:p.parent.name,reverse=True)
    for index in previous:
        if index.parent.name>=folder.name or index.parent.parent==folder.parent:continue
        prior=json.loads((index.parent/'result.json').read_text(encoding='utf8'))
        if prior.get('quality')!=r['quality'] or not prior.get('frames'):continue
        labels={cue['label'] for cue in r['markers']}
        old={f['label']:f for f in prior['frames']}
        pairs=[(old[f['label']],f) for f in r['frames'] if f['label'] in labels and f['label'] in old]
        if not pairs:continue
        board=Image.new('RGB',(1280,len(pairs)*406),(15,20,27))
        draw=ImageDraw.Draw(board)
        try:font=ImageFont.truetype('segoeui.ttf',19)
        except OSError:font=ImageFont.load_default(size=17)
        for i,pair in enumerate(pairs):
            for j,(frame,source) in enumerate(zip(pair,(index.parent,folder))):
                path=source/frame['file']
                if path.resolve().parent!=source.resolve():raise ValueError('Unsafe comparison frame')
                with Image.open(path) as im:board.paste(im.resize((640,360)),(640*j,406*i))
                draw.text((640*j+16,406*i+364),f"{['Previous','Current'][j]}   {frame['time']:.2f}s   {frame['label'][:41]}",fill='#e1e7f4',font=font)
        board.save(folder/'comparison.jpg',quality=92)
        r['previousRun']=prior['run']
        r['artifacts']['comparison']='comparison.jpg'
        return

def gap_links(cap):
    if 'viewerGaps' not in cap:
        return ''
    rows=[]
    for key,label in [('viewerGaps','Viewer'),('sourceGaps','Capture')]:
        for gap in cap[key]:
            at=gap['offsetSec']
            rows.append((at,f'<button data-t="{max(0,at-.5):.3f}">{label} · {at:.2f}s · {gap["durationMs"]:.0f} ms</button>'))
    if not rows:
        return '<p>No viewer or capture gaps over 100 ms.</p>'
    return '<p>Inspect each pause from half a second before it. Viewer and capture times may overlap.</p>'+''.join(row for _,row in sorted(rows))

def render(folder,r):
    cap=r['capture']
    c=cap['container']
    name=r.get('title',{'kiss':'Kiss Cam'}.get(r['event'],r['event']))
    buttons=''.join(f'<button data-t="{m["mediaSec"]}">{m["mediaSec"]:.2f}s · {esc(m["label"])}</button>' for m in r['markers'])
    gallery=''.join(f'<a href="{f["file"]}"><img src="{f["file"]}"><br>{f["time"]:.2f}s · {esc(f["label"])}</a>' for f in r['frames'])
    checks=''.join(f'<li class="{v}">{esc(k)} <b>{v}</b></li>' for k,v in r['checks'].items())
    extra=''.join(f'<a href="{esc(f)}">{esc(k)}</a> ' for k,f in r['artifacts'].items() if k in ('audio','clip','storyboard','trace','comparison','alignment'))
    if (folder/'contact-aligned.mp4').is_file() and (folder/'contact-aligned.json').is_file():
        extra+='<a href="contact-aligned.mp4">Contact-aligned copy</a><a href="contact-aligned.json">Sync measurements</a>'
    warnings=' · '.join([esc(k) for k,v in r['checks'].items() if v=='failed'])
    verdict='Review flags · '+warnings if warnings else 'Recording '+esc(cap['state'])
    music='Music on.' if r.get('options',{}).get('music') else 'Music off.'
    details=music+' Only audio routed through the viewer’s Web Audio graph is captured.'
    if r.get('reviewMedia'):details+=' Review substitutes requested for '+', '.join(map(esc,r['reviewMedia']))+'.'
    html=f"""<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>{esc(name)} • Rehearsal</title><style>
body{{font:16px/1.45 system-ui;background:#101319;color:#e3e6ee;margin:3vw auto;padding:0 3vw;max-width:1100px}}
h1{{font-size:clamp(2em,5vw,3.3em);margin:0}}small,p{{color:#b5bfd0}}video,img{{width:100%;border-radius:5px}}video{{max-height:68vh;background:#08090b}}
button,a{{color:#8cd9cb;margin:0 12px 8px 0}}button{{background:#1a272c;cursor:pointer;border:1px solid #385655;border-radius:6px;padding:10px}}
section{{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(250px,1fr))}}
ul{{padding:0;column-width:245px}}li{{display:flex;justify-content:space-between;padding:6px;border-bottom:1px solid #333944}}
.passed b{{color:#8cd9cb}}.failed b,strong{{color:#ffbc8d}}a:hover,button:hover{{color:white}}</style>
<small>CINEMA NEXT &nbsp; / &nbsp; {esc(r['build'])} &nbsp; / &nbsp; {esc(r['run'])}</small>
<h1>{esc(name)}</h1><p>{r['fixture']['guests']} simulated guests · seed {r['fixture']['seed']} · {c['width']} × {c['height']} · 30 fps · {c['durationSec']:.2f}s &nbsp; <strong>{verdict}</strong></p>
<video id=movie src="playback.mp4" controls playsinline preload=metadata></video>
<nav>{buttons}</nav><p>{details}</p>
<a href="playback.mp4">Full MP4</a>{extra}<a href="result.json">Result JSON</a><a href="chapters.json">Chapters</a>
<h2>Frames</h2><section>{gallery}</section><h2>Checks</h2><ul>{checks}</ul>
<p>Compositor interval p95 {cap['sourceIntervalP95Ms']} ms · {len(cap['sourceGaps'])} gaps over 100 ms · {cap['repeatedOutputFrames']} repeated output frames · audio peak {c.get('audioPeakDbfs','unknown')} dBFS</p>
{gap_links(cap)}
<script>const player=document.getElementById('movie');for(const b of document.querySelectorAll('button'))b.onclick=()=>{{player.currentTime=Number(b.dataset.t);player.pause()}}</script></html>"""
    (folder/'index.html').write_text(html,encoding='utf8')

if __name__=='__main__':
    folder=Path(sys.argv[1]).resolve()
    if not folder.is_relative_to(EVIDENCE):raise ValueError('Review only runs under evidence/')
    report(folder,json.loads((folder/'result.json').read_text(encoding='utf8')),sys.argv[2] if len(sys.argv)>2 else None)
