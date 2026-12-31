"""Make a separate viewing copy aligned to the first visible Kiss Cam heart frame."""
import json, math, re, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from check_kiss import check, RATE
from isolation import LAB, write_json
from operator_cli import lookup, read

def ff(*args):
    return subprocess.run(['ffmpeg','-hide_banner','-xerror',*map(str,args)],
                          capture_output=True,check=True,timeout=90)

def contact(folder,result):
    movie=folder/'playback.mp4'
    cap=result['capture']
    info=cap['container']
    if (result['event']!='kiss' or result['options']['music'] or cap['fps']!=30
        or (info['width'],info['height'])!=(1920,1080) or result['checks']['captureAudio']!='passed'):
        raise ValueError('Needs an intact 1080p30 effects-only Kiss Cam capture')
    center=next(m['mediaSec'] for m in result['markers'] if m['id']=='contact')
    first=math.floor((center-.3)*30)
    # V2 icon at (640,535) on a 1280 by 720 overlay. Require a clear bloom.
    frames=ff('-i',movie,'-vf',f'trim=start_frame={first}:end_frame={first+21},crop=90:60:915:772',
              '-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','-').stdout
    rgb=np.frombuffer(frames,dtype=np.uint8).reshape(-1,60,90,3)
    r,g,b=rgb.transpose(3,0,1,2)
    counts=((r>220)&(g<125)&(b>95)&(b<200)).sum(axis=(1,2))
    indices=np.flatnonzero(counts>150)
    if len(indices)<4 or indices[0]<4 or max(counts[:indices[0]])>30 or min(counts[indices[0]+2:])<1500:
        raise ValueError('Ambiguous contact heart, review manually')
    visual=(first+int(indices[0]))/30
    def onset(times):
        hits=[at for at in times if abs(at-visual)<.22]
        if len(hits)!=1:raise ValueError('Ambiguous peck onset')
        return hits[0]
    def sound_onset(path):
        decoded=ff('-i',path,'-af','silencedetect=n=-40dB:d=0.25,volumedetect','-f','null','-').stderr.decode(errors='replace')
        return onset([float(t) for t in re.findall(r'silence_end: ([\d.]+)',decoded)])
    # Ignore very quiet AAC pre-echo. Measure the same threshold on both decodes.
    heard=sound_onset(movie)
    advance=round((heard-visual)*RATE)
    if not 0<advance<.15*RATE or info['silenceStartsSec'][0]!=0 or info['silenceEndsSec'][0]<.25:
        raise ValueError('No safe advance using opening silence')
    name='contact-aligned.mp4'
    with tempfile.TemporaryDirectory(dir=folder) as tmp:
        tmp=Path(tmp)
        ff('-i',movie,'-map','0:v:0','-map','0:a:0','-c:v','copy','-af',
           f'atrim=start_sample={advance},asetpts=PTS-STARTPTS,apad=pad_len={advance}',
           '-c:a','aac','-b:a','256k','-movflags','+faststart',tmp/name)
        aligned=sound_onset(tmp/name)
        write_json(tmp/'result.json',dict(result,artifacts=dict(video=name)))
        measured=check(tmp,LAB/'shared')
        if abs(aligned-visual)>.015 or measured['state']!='passed':
            raise ValueError(('Derived copy failed contact or scheduled effects checks',visual,heard,aligned,measured['matches']))
        proof=dict(source=movie.name,copy=name,firstPinkFrameSec=visual,pinkPixelCounts=counts.tolist(),
                   onsetThresholdDb=-40,originalOnsetSec=heard,advancedSamples=advance,rate=RATE,
                   alignedOnsetSec=aligned,scheduledFx=measured)
        (tmp/name).replace(folder/name)
        write_json(folder/'contact-aligned.json',proof)
        from review import render
        render(folder,result)
        print(json.dumps(proof))

if __name__=='__main__':
    folder=lookup(sys.argv[1])
    contact(folder,read(folder/'result.json'))
