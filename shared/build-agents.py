import bpy,math,os
from math import sin,cos,pi
base = os.path.dirname(os.path.abspath(__file__))
assert bpy.data.filepath in ('',os.path.join(base,'double-exposure.blend'))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
for m in list(bpy.data.materials):
 if not m.users:bpy.data.materials.remove(m)
bpy.context.preferences.filepaths.save_version=0
palette={}
def node(n,p=None,x=0,y=0,z=0):
 o=bpy.data.objects.new(n,None);bpy.context.collection.objects.link(o);o.parent=p;o.location=(x,-z,y);return o
def piece(p,c,x,y,z,a,b,d,r=0,n='detail',tilt=0):
 if r<0:bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=14)
 elif r==9:bpy.ops.mesh.primitive_cylinder_add(vertices=24,depth=2)
 else:bpy.ops.mesh.primitive_cube_add(size=2)
 o=bpy.context.object;o.name=n;o.parent=p;o.location=(x,-z,y);o.scale=(a,d,b)
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if r>0 and r!=9:
  v=o.modifiers.new('Soft edges','BEVEL');v.width=r;v.segments=3
 if r<0:
  for poly in o.data.polygons:poly.use_smooth=True
 o.rotation_euler.y=tilt
 if c not in palette:
  m=bpy.data.materials.new('Tone_'+c);m.use_nodes=True
  m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=tuple((v/255)**2.2 for v in bytes.fromhex(c))+(1,)
  palette[c]=m
 o.data.materials.append(palette[c]);return o
black='101522';slate='2b3446';white='fff5de';lens='080b12';silver='b4d4dc';cyan='76faff'

from mathutils import Vector
from math import exp,sqrt,copysign
def surface(p,c,n,verts,faces,smooth=True):
 m=bpy.data.meshes.new(n)
 m.from_pydata([(x,-z,y) for x,y,z in verts],[],faces);m.update()
 o=bpy.data.objects.new(n,m);bpy.context.collection.objects.link(o);o.parent=p
 if c not in palette:
  mat=bpy.data.materials.new('Tone_'+c);mat.use_nodes=True
  mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=tuple((v/255)**2.2 for v in bytes.fromhex(c))+(1,)
  palette[c]=mat
 m.materials.append(palette[c])
 for f in m.polygons:f.use_smooth=smooth
 return o
def rings(p,c,n,rows):
 N=len(rows[0])
 faces=[(r*N+j,r*N+(j+1)%N,(r+1)*N+(j+1)%N,(r+1)*N+j) for r in range(len(rows)-1) for j in range(N)]
 if n not in ("Obsidian","Frame"):faces.extend([tuple(reversed(range(N))),tuple(range((len(rows)-1)*N,len(rows)*N))])
 return surface(p,c,n,sum(rows,[]),faces)
def loft(p,c,n,keys,powr=1,detail=32,warp=None):
 rows=[]
 for y,w,d,z in keys:
  row=[]
  for j in range(detail):
   a=2*pi*j/detail
   x=w*copysign(abs(sin(a))**powr,sin(a));v=z+d*copysign(abs(cos(a))**powr,cos(a))
   row.append(warp(x,y,v,a) if warp else (x,y,v))
  rows.append(row)
 return rings(p,c,n,rows)
def strand(p,c,n,pts,r,aspect=1):
 rows=[];pts=list(map(Vector,pts))
 for j,v in enumerate(pts):
  t=(pts[min(j+1,len(pts)-1)]-pts[max(j-1,0)]).normalized()
  h=t.cross(Vector((0,0,1)) if abs(t.z)<.94 else Vector((0,1,0))).normalized()
  if j and h.dot(prev)<0:h=-h
  prev=h;b=h.cross(t);rad=r[j] if type(r)==list else r
  rows.append([tuple(v+rad*(h*cos(a*pi/5)+b*sin(a*pi/5)*aspect)) for a in range(10)])
 return rings(p,c,n,rows)
def panel(p,c,n,pts):
 o=surface(p,c,n,pts,[tuple(range(len(pts)))],False)
 v=o.modifiers.new('Thickness','SOLIDIFY');v.thickness=.004
 v=o.modifiers.new('Edge','BEVEL');v.width=.002;v.segments=2
 return o
def fitted(keys):
 a=[Vector(k) for k in keys];out=[]
 for j in range(len(a)-1):
  b,c=a[j:j+2];l=a[max(0,j-1)];r=a[min(j+2,len(a)-1)]
  for t in [0,.25,.5,.75]:
   out.append(tuple(b+(c-l)*(.5*t)+(2*l-5*b+4*c-r)*(.5*t*t)+(3*b-3*c-l+r)*(.5*t**3)))
 return out+[keys[-1]]

def neuralizer(parent):
 t=node('FlashUnit',parent,0,-.30,.03);t.rotation_euler.x=pi/2
 steel='c5ceda';dark='353c4a';ink='101522';red='ff2820'
 loft(t,steel,'Chrome barrel',[(-.198,.006,.006,0),(-.195,.018,.018,0),(-.185,.032,.032,0),(-.165,.039,.039,0),(-.14,.04,.04,0),(.084,.04,.04,0),(.088,.035,.035,0),(.31,.035,.035,0),(.314,.04,.04,0),(.342,.04,.04,0),(.35,.037,.037,0),(.363,.031,.031,0),(.374,.018,.018,0),(.378,.002,.002,0)],1,64)
 for y0,y1 in [(-.14,.086),(.311,.34)]:
  rows=[]
  for y,w in [(y0,.04),(y0+.002,.042),(y1-.002,.042),(y1,.04)]:
   rows.append([((w-.002*(j%4==0))*sin(j*pi/72),y,(w-.002*(j%4==0))*cos(j*pi/72)) for j in range(144)])
  rings(t,steel,'Fluted collar',rows)
 for y,r in [(-.143,.04),(.089,.037),(.308,.037),(.342,.04),(.359,.032)]:
  piece(t,dark,0,y,0,r,.00145,r,9,'Steel seam')
 piece(t,steel,0,.197,.019,.032,.106,.017,.004,'Chrome fascia')
 piece(t,'535764',0,.198,.036,.029,.104,.001,.001,'Inset')
 for y,r in [(.267,.024),(.208,.019),(.155,.018)]:
  for z,rad,c in [(.037,r+.002,ink),(.04,r,steel),(.043,r-.002,dark)]:
   d=piece(t,c,0,y,z,rad,.0018,rad,9,'Dial bezel');d.rotation_euler.x=-pi/2
  for j in range(12):
   a=pi*j/6
   piece(t,white if j else red,(r-.005)*sin(a),y+(r-.005)*cos(a),.045,.00075,.0018,.0005,0,'Index',a)
  piece(t,red,-r,y,.045,.0025,.0025,.001,-1,'Setting')
 def label(s,y,size,c,z):
  bpy.ops.object.text_add();o=bpy.context.object;o.parent=t;o.location=(0,-z,y);o.rotation_euler.x=pi/2
  o.data.body=s;o.data.size=size;o.data.align_x='CENTER';o.data.align_y='CENTER';o.data.extrude=.00018
  o.data.materials.append(palette[c]);bpy.ops.object.convert(target='MESH')
 for s,y in [('60',.267),('12',.208),('TH',.155),('HOURS',.233),('WEEKS',.181),('M  A  F',.128)]:
  label(s,y,.009,white,.046)
 piece(t,ink,0,.107,.038,.027,.011,.002,.001,'Year window')
 label('1997',.107,.019,red,.041)
 piece(t,'65ff77',.024,.24,.039,.003,.003,.002,-1,'Ready')
 strand(t,steel,'Pocket clip',[(-.027,-.173,0),(-.05,-.153,0),(-.055,-.12,0),(-.052,-.05,0),(-.045,-.016,0)],[.008,.009,.004,.004,.002],1.45)
 for y in [-.15,-.166]:piece(t,ink,0,y,.039,.005,.005,.002,-1,'Screw')
 piece(t,ink,0,.302,.036,.027,.008,.006,.005,'Lens gasket')
 bulb=piece(t,red,0,.302,.042,.024,.006,.005,-1,'Pulse')
 for frame,size in [(1,1),(12,1.24),(20,1)]:
  bulb.scale=(size,)*3;bulb.keyframe_insert('scale',frame=frame)
 for c in [steel,dark]:
  bs=palette[c].node_tree.nodes.get('Principled BSDF');bs.inputs['Metallic'].default_value=.94;bs.inputs['Roughness'].default_value=.22

for i,k in enumerate(['Ace','Rook']):
 o=node(k);o.location.x=i*2
 skin=['92553c','c68e71'][i];hair=['18151a','534f50'][i]
 suit=['111722','161921'][i];seam='303543';shadow=['743820','aa6c50'][i]
 hip=node(k+'Body',o,0,.56,0)
 loft(hip,suit,'Wool jacket',fitted([(-.105,.214,.135,0),(-.09,.221,.138,0),(.142,.185,.12,.003),(.29,.202,.145,0),(.423,.253,.132,-.004),(.478,.218,.106,0),(.519,.103,.087,0)]),.79)
 loft(hip,skin,'Neck',[(.46,.097,.092,0),(.536,.086,.091,0),(.653,.103,.114,0)])
 loft(hip,white,'Collar stand',[(.452,.107,.111,0),(.52,.091,.095,0)])
 panel(hip,white,'Shirt',[(-.105,.482,.108),(0,.226,.154),(.105,.482,.108),(0,.505,.1)])
 panel(hip,black,'Silk tie',[(-.015,.45,.133),(-.031,.27,.159),(0,.232,.16),(.031,.27,.159),(.015,.45,.133)])
 piece(hip,black,0,.45,.133,.023,.024,.017,.006,tilt=.785)
 piece(hip,white,.151,.332,.128,.04,.007,.009,.002,tilt=.09)
 for y in [.195,.112]:piece(hip,'434754',0,y,.135,.011,.011,.006,-1)
 for s in [-1,1]:
  def lapel(c,n,points):panel(hip,c,n,[(x*s,y,z) for x,y,z in points][::s])
  lapel(white,'Collar',[(0,.465,.127),(.049,.392,.152),(.089,.481,.116),(.084,.525,.088)])
  lapel(seam,'Notch',[(.012,.202,.161),(.142,.437,.12),(.116,.446,.12),(.138,.47,.123),(.092,.508,.098)])
  lapel('232938','Lapel',[(.003,.164,.154),(.158,.403,.139),(.114,.436,.144),(.084,.47,.146),(.026,.295,.165)])
  piece(hip,seam,s*.14,.058,.112,.055,.012,.009,.004,tilt=.04*s)
  sign='L' if s<0 else 'R'
  leg=node(k+'Leg'+sign,o,s*.107,.58,0)
  loft(leg,suit,'Trouser thigh',[(-.305,.076,.076,0),(-.251,.083,.088,0),(-.058,.102,.115,0),(.028,.096,.1,0)])
  shin=node(k+'Knee'+sign,leg,0,-.265,0)
  loft(shin,'1a1e29','Pressed cuff',[(-.241,.08,.088,0),(-.211,.087,.09,.004),(-.187,.077,.08,0),(-.06,.078,.084,0),(.031,.082,.085,0)],.81)
  piece(shin,lens,0,-.268,.05,.085,.044,.141,.038)
  piece(shin,'080a11',0,-.3,.05,.087,.013,.144,.012)
  arm=node(k+'Arm'+sign,hip,s*.237,.415,0)
  loft(arm,suit,'Sleeve',fitted([(-.242,.066,.071,0),(-.208,.07,.077,0),(-.041,.081,.092,0),(.027,.07,.073,0),(.056,.035,.037,0)]))
  fore=node(k+'Elbow'+sign,arm,0,-.218,0)
  loft(fore,suit,'Forearm',[(-.226,.061,.067,0),(-.199,.062,.068,0),(-.063,.072,.074,0),(.014,.067,.072,0),(.039,.051,.06,0)])
  piece(fore,white,0,-.232,0,.057,.019,.061,9)
  piece(fore,silver,s*.059,-.229,0,.009,.009,.009,-1)
  piece(fore,skin,s*.021,-.30,-.006,.052,.067,.072,-1,'Palm')
  for j in range(4):
   z=.053-j*.031
   piece(fore,skin,s*.006,-.327,z,.054-j*.003,.031,.019,-1,'Finger',s*.07)
  piece(fore,skin,-s*.034,-.292,.032,.028,.047,.029,-1,'Thumb',-.38*s)
 if not i:neuralizer(bpy.data.objects['AceElbowR'])
 head=node(k+'Head',hip,0,.734,.018)
 head.scale=(.592,.645,.648) if i else (.566,.616,.64)

 def anatomy(x,y,z,a):
  def b(u,v,w,h):return exp(-((abs(x)-u)/w)**2-((y-v)/h)**2)
  f=max(0,cos(a))
  v=abs(x)
  z+=f*(.021*b(.11,.052,.083,.028)-.019*b(.105,.005,.064,.032)+.024*b(.14,-.064,.075,.04)+.022*b(0,-.15,.115,.045)+.03*b(0,-.244,.073,.039)-.008*b(0,-.205,.065,.014))
  # continuous nose, alar wings and philtrum
  if i:
   z+=f*(.046*b(0,-.006,.038,.069)+.078*b(0,-.073,.042,.035)+.043*b(.046,-.087,.021,.019)-.016*b(.036,-.099,.012,.008)+.006*b(.015,-.122,.011,.024))
  else:
   # Broad continuous bridge and rounded tip. Place nostrils below the wings.
   z+=f*(.048*b(0,-.017,.054,.079)+.072*b(0,-.077,.056,.037)+.034*b(.056,-.085,.024,.022)+.015*b(0,-.102,.019,.015)-.009*b(.043,-.102,.018,.007)+.004*b(.015,-.127,.012,.021))
  line=-.16-.012*(v/.095)**2+.002*sin(91*v)
  z+=f*((.015 if i else .022)*b(.028,line+.009,.051,.009)+.019*b(0,line-.011,.065,.011)-.009*b(0,line,.072,.004))
  z-=f*(.009 if i else .003)*b(.079-.48*(y+.1),-.145,.008,.051)
  if i:
   for q in [.096,.13,.16]:z-=f*.0023*b(.02,q+.009*sin(32*v),.136,.003)
   z-=f*.005*b(.022,.064,.006,.033)
  return x,y,z
 keys=[(-.293,.044,.071,.105),(-.267,.114,.15,.065),(-.212,.192 if i else .165,.184,.017),(-.145,.209 if i else .195,.214,.003),(-.056,.226,.24,-.009),(.019,.232,.249,-.016),(.103,.235,.253,-.017),(.181,.222,.243,-.025),(.25,.178,.20,-.036),(.296,.106,.142,-.04),(.317,.033,.06,-.052)]
 face=loft(head,skin,'KaySkin' if i else 'JaySkin',fitted(fitted(keys)),.8 if i else .89,168,anatomy)
 for s in [-1,1]:
  piece(head,skin,s*.245,-.039,-.006,.047,.082,.043,-1,tilt=s*.17)
  piece(head,shadow,s*.265,-.037,.023,.019,.052,.017,-1)
  piece(head,skin,s*.252,-.041,.037,.014,.028,.011,-1)
  piece(head,'ebdfce',s*.105,.002,.21,.049,.017,.016,-1,tilt=-s*.05)
  piece(head,'36241d',s*.102,.003,.226,.017,.017,.007,-1)
  piece(head,lens,s*.102,.003,.231,.012,.013,.004,-1)
  piece(head,white,s*.102-.006,.008,.235,.005,.005,.002,-1)
  def line(c,pts,r):strand(head,c,'Contour',[(x*s,y,z) for x,y,z in pts],r)
  line('281917',[(.051,0,.225),(.083,.019,.226),(.117,.022,.224),(.156,.006,.207)],[.002,.005,.005,.002])
  line(hair,[(.039,.056,.247),(.084,.055,.247),(.135,.057 if i else .066,.225),(.19,.052,.167)],[.008,.013,.011,.002])
  line(shadow,[(.057,-.021,.227),(.109,-.029,.222),(.16,-.016,.199)],[.001,.005 if i else .002,.001])

 def scalp(x,y,z,a):
  top=.36 if i else .345
  edge=-.068+.275*min(1,max(0,(cos(a)+.06)*1.55)) + (.023*sin(a*2)**2 if i else -.033*sin(a)**2)
  h=edge+(top-edge)*sin(y*pi/2)
  w=sqrt(max(.00001,1-((h-.085)/(top-.085))**2)) if h>.085 else .99
  if h<.045:w*=1-.12*((.045-h)/.115)**2
  if not i:
   w*=1+.011*sin(53*a+sin(y*64))*cos(71*y)
   h+=.0015*sin(79*a+sin(53*y))*cos(45*y)
  else:
   w+=.004*sin(56*a+3*y)*sin((1-y)*pi/2)
  return .25*x*w,h,-.032+.286*z*w
 loft(head,hair,'KaySweep' if i else 'JayCrop',[(j/41,1,1,0) for j in range(42)],.84,176,scalp)
 shades=node(k+'Shades',head,0,.224,.036)
 for s in [-1,1]:
  for c,w,h,z in [(lens,.117,.064,.272),('101826',.106,.054,.277)]:
   rows=[]
   for b in [0,.45,.84,.96,1]:
    row=[]
    for j in range(40):
     a=j*pi/20;u=math.copysign(abs(cos(a))**.69,cos(a))*b;v=math.copysign(abs(sin(a))**.64,sin(a))*b
     x=.124+w*u*(1+.12*v)
     row.append((s*x,h*v+.005*u,z-.92*x*x+.009*(1-b*b)))
    rows.append(row[::s])
   obj=rings(shades,c,'Obsidian' if c!=lens else 'Frame',rows)

  strand(shades,lens,'Temple arm',[(s*.218,.041,.218),(s*.251,.039,.165),(s*.254,.029,-.047),(s*.254,-.008,-.086)],[.014,.012,.01,.008])
  piece(shades,silver,s*.228,.041,.219,.007,.005,.005,-1)
 piece(shades,lens,0,.026,.264,.032,.009,.01,.005)

bpy.context.scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(base,'double-exposure.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(base,'double-exposure.glb'),export_format='GLB',export_yup=True,export_animations=True,export_apply=True)
print('SAVED',len(bpy.data.objects))
