"""Verify native 4x files and rendered draws recorded by the existing avatarqa probe."""
from collections import Counter
import json, sys
from pathlib import Path
from PIL import Image
from isolation import LAB, EVIDENCE, write_json

def verify(run):
    manifest=json.loads((LAB/'avatar-4x/manifest.json').read_text(encoding='utf8'))
    by_file={row['file']:row for row in manifest}
    counts=Counter()
    alpha=Counter()
    checks=[]
    for a in manifest:
        kind=a['kind']
        counts[kind]+=1
        with Image.open(LAB/'avatar-4x'/a['file']) as im:
            if list(im.size)!=a['size'] or a['size']!=[n*4 for n in a['sourceSize']]:
                raise ValueError(a['name']+' dimensions')
            if 'A' in im.getbands() or 'transparency' in im.info:alpha[kind]+=1
            if kind=='animation':
                if im.n_frames!=a['frames']+int(im.info.get('default_image',False)):
                    raise ValueError(a['name']+' frame count')
                for index,delay in enumerate(a['delaysMs'],start=int(im.info.get('default_image',False))):
                    im.seek(index)
                    if abs(im.info.get('duration',0)-delay)>.1:raise ValueError(a['name']+' delays')
            if kind=='sprite-strip' and (sum(a['spriteWidths'])*4!=im.width or len(a['spriteWidths'])!=a['frames']):
                raise ValueError(a['name']+' strip')
    if counts!=dict(still=243,animation=70,**{'sprite-strip':41}):raise ValueError(counts)
    result=json.loads((run/'result.json').read_text(encoding='utf8'))
    qa=result['avatars']['main']
    for key,value in qa['assets'].items():
        tag,name=key.split(':',1)
        if tag!='glroom' or name not in ('PEPE','YEE','PepoPunch','ALARMA','Askers','SHROOMSTINY'):continue
        a=by_file[value['file']]
        if value['size']!=a['size']:raise ValueError(key+' runtime resolution')
        drawn=qa['rooms'].get(tag,{}).get(name,{})
        if a['kind']=='animation' and len(drawn.get('frames',[]))<2:raise ValueError('static '+name)
        if a['kind']=='sprite-strip' and (value['distinctSpriteCells']<=1 or not drawn.get('wraps')):raise ValueError('strip '+name)
        with Image.open(LAB/'avatar-4x'/a['file']) as im:
            bounds=im.convert('RGBA').getchannel('A').getextrema()
        checks.append(dict(name=name,kind=a['kind'],nativeSize=value['size'],alphaRange=bounds,
            cells=value['distinctSpriteCells'],drawnFrames=len(drawn.get('frames',[])),wraps=drawn.get('wraps')))
    if len({row['kind'] for row in checks})!=3:raise ValueError('Missing format in runtime sample')
    out=dict(run=result['run'],counts=counts,filesWithAlpha=alpha,rendered=checks)
    write_json(EVIDENCE/'avatars.json',out)
    print(json.dumps(out))

if __name__=='__main__':verify(Path(sys.argv[1]))
