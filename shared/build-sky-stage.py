import bpy,math
from mathutils import Vector,Matrix
from math import sin,cos,pi
parts={}
def mesh(v,f,c):
 a,b,d=parts.setdefault(name,([],[],[]))
 k=len(a);a.extend([(x,-z,y) for x,y,z in v])
 for face in f:b.append([k+i for i in face]);d.append(c)
def box(x,y,z,w,h,l,c,rot=0):
 v=[Vector((x,y,z))+Matrix.Rotation(rot,3,'Z')@Vector((w*(i%2-.5),h*((i//2)%2-.5),l*(i//4-.5))) for i in range(8)]
 mesh(v,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],c)
def rod(a,b,r,c,n=10):
 a,b=Vector(a),Vector(b);axis=(b-a).normalized();u=axis.orthogonal().normalized()*r;v=axis.cross(u)
 mesh([p+cos(i*2*pi/n)*u+sin(i*2*pi/n)*v for p in (a,b) for i in range(n)],[list(reversed(range(n))),list(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],c)

import random
rng=random.Random(39)
ink=0x090e1b;rubber=0x131925;iron=0x37455d;metal=0x8595ac;silver=0xdce1e3
red=0xff2639;gold=0xf8ae49;cyan=0x6edffa;hot=0xffedc5;green=0x68ffb6
def wire(pts,r=.012,c=ink,n=6):
 for a,b in zip(pts,pts[1:]):rod(a,b,r,c,n)
def ring(x,y,z,r,d,c,n=28):
 wire([(x+r*cos(i*2*pi/n),y+r*sin(i*2*pi/n),z) for i in range(n+1)],d,c)
def barrel(x,y,z,r,l,c,n=32):
 rod((x,y,z),(x,y,z+l),r,c,n)
# Shotgun mic pointing downstage, telescoping carbon fibre, shock suspension and XLR lead
name='Shotgun'
for a,b,r,c in [(0,1.31,.023,iron),(1.31,2.63,.031,rubber),(2.63,4.6,.041,iron)]:
 rod((a,.29+a*.39,0),(b,.29+b*.39,0),r,c)
 for j in range(4):
  u=b-.10+.024*j
  rod((u,.29+u*.39,0),(u+.02,.29+(u+.02)*.39,0),r+.011,metal if j==1 else ink)
rod((0,.16,0),(0,.31,0),.038,ink)
barrel(0,.282,-.06,.065,.12,rubber);barrel(0,.282,.06,.031,.012,silver)
rod((0,.17,-.15),(0,.17,.15),.018,metal)
for z in [-.14,.14]:
 ring(0,0,z,.164,.012,iron)
 for s in [-1,1]:
  wire([(s*.14,.082,z),(-s*.064,-.063,z),(s*.085,-.135,z)],.007,0xb52b34)
for a,b,r,c in [(-.48,-.31,.042,iron),(-.31,.02,.062,rubber),(-.28,-.26,.065,silver),(-.22,-.19,.067,red),(-.08,.38,.094,0x242a35),(.38,.42,.087,0x323946),(.42,.445,.068,0x394151),(.445,.46,.043,0x444c59)]:
 barrel(0,0,a,r,b-a,c)
for i in range(15):ring(0,0,-.056+i*.03,.094,.0025,0x161c27,20)
wire([(0,0,-.48),(-.08,.04,-.56),(-.13,.21,-.51),(-.06,.34,-.28),(.18,.36,0)]+[(.18+.034*i,.36+.034*i*.39+.05*sin(i*.52),.05*cos(i*.52)) for i in range(64)],.011,ink)
# Recessed camera cutaway, shot in the guest's local seat coordinates
name='SeatFrame'
box(0,-.61,0,12,.10,10,0x331726)
box(0,1,-2.2,13,5,.13,0x331728)
for k in range(21):
 box(-5+k*.5,1,-2.11,.026,4,.04,0x632038)
box(0,.39,-2,12,.037,.08,gold)
for x in [-1,1]:
 box(x*1.05,-.18,0,.145,.74,.96,0x161422)
 box(x*1.05,-.525,0,.27,.062,1.17,iron)
 for z in [.27,.45]:barrel(x*1.05,-.23,z,.038,.08,metal)
box(0,1.04,-.72,2.53,1.76,.21,0x621530)
box(0,1.07,-.60,2.32,1.53,.08,0x93203a)
for x in [-1,1]:
 box(1.23*x,.59,0,.19,.17,1.47,0x311421)
 box(1.23*x,.68,0,.2,.059,1.48,0x872236)
for i in range(16):box(-1.09+i*.145,1.08,-.55,.01,1.48,.01,0x661427)
# Under-seat insert, upholstery, mounting plate, lens and iris
name='Spy'
box(0,.38,0,2.6,.32,1.42,0x741931)
box(0,.212,0,2.48,.075,1.32,0x310f20)
for i in range(47):box(-1.18+i*.052,.252,.717,.026,.006,.007,0xe9ab7c)
for j in [-1,1]:
 box(j*.48,.14,0,.105,.092,1.16,iron)
 box(j*.31,.025,0,.046,.31,.34,iron)
 barrel(j*.31,.123,.175,.023,.02,silver)
 wire([(j*.18,0,-.12),(j*.44,-.12,-.21),(j*.64,-.17,-.2),(j*.82,.12,-.12),(j*1.3,.14,0)],.026,0x9d3743 if j==1 else metal)
box(0,0,0,.59,.338,.34,rubber)
box(0,0,.17,.556,.312,.02,iron)
for j in [-1,1]:
 for k in [-1,1]:
  barrel(j*.251,k*.126,.181,.014,.012,metal,12)
  box(j*.251,k*.126,.195,.018,.004,.003,ink,.5)
for z,r,d,c in [(.18,.15,.04,ink),(.22,.134,.024,metal),(.244,.129,.062,ink),(.306,.136,.034,iron),(.34,.119,.012,ink),(.352,.101,.004,0x203752),(.356,.082,.004,0x285579),(.36,.064,.004,0x142343),(.364,.049,.004,0x030a1a)]:
 barrel(0,0,z,r,d,c,48)
for i in range(36):
 a=i*pi/18;barrel(.129*cos(a),.129*sin(a),.254,.006,.046,iron,6)
barrel(-.049,.052,.37,.019,.002,cyan);barrel(-.025,.032,.37,.006,.002,silver)
barrel(.201,.069,.185,.027,.01,ink);barrel(.201,.069,.196,.018,.01,red)
for i in range(6):box(-.211+i*.012,-.028,.186,.006,.072,.009,ink)
# Front of the breakaway flat, hinge at left
name='Leaf'
box(.91,1.73,0,1.82,3.46,.1,0x501929)
for i in range(22):box(.045+i*.082,1.73,.054,.008,3.45,.01,0x391529)
for y in [.085,.23,2.72,3.39]:box(.91,y,.067,1.82,.049,.041,0xad7344)
for x in [.05,1.76]:box(x,1.73,.074,.046,3.46,.046,0x93523a)
box(1.54,1.27,.1,.135,.38,.04,0x351929)
barrel(1.54,1.3,.105,.04,.13,gold);box(1.42,1.3,.221,.3,.053,.061,gold)
name='Mask'
for s in [-1,1]:
 box(s*3.94,2,0,6,4,.11,0x471622)
 for i in range(50):box(s*(.976+i*.085),2,.062,.015,4,.018,0x321019)
 for y in [.085,.23,2.72,3.39]:box(s*3.94,y,.072,6,.049,.041,0x996044)
box(0,3.77,0,2,.54,.1,0x431623)
box(0,-.07,3.5,14,.14,7,0x311520)


name='Gallery'
box(0,-.105,-.5,24,.2,15,ink)
for x in range(-9,12):
 for z in range(-6,7):box(x,-.023,z,.993,.046,.993,rng.choice([0x212838,0x252c3d,0x202938]))
for i in range(80):
 box(-8+i*.25,4,-5.52,.245,8,.32,0x101828 if i%2 else 0x161b2c)
for x in [-7.6,10.6]:box(x,4,0,.2,8,14,0x191f31)
for i in range(20):
 box(-7+i,7.8,0,.98,.1,14,rubber)
for z in [-4,-1.65,8.2]:
 for x in [-6.7,9.9]:
  for j in [-1,1]:
   rod((x+.16*j,0,z),(x+.16*j,7.5,z),.045,metal)
   for i in range(17):rod((x+.16*j,i*.44,z),(x-.16*j,(i+1)*.44,z),.02,iron)
 for y in [6.93,7.38]:rod((-7,y,z),(10,y,z),.047,metal)
 for i in range(34):rod((-7+i*.5,6.93+.45*(i%2),z),(-6.5+i*.5,7.38-.45*(i%2),z),.025,iron)
 for x in range(-6,10,3):
  rod((x,7,z),(x,6.42,z),.03,metal)
  rod((x,6.62,z),(x+.27,6.14,z),.29,rubber,24)
  rod((x+.28,6.13,z),(x+.3,6.09,z),.246,hot if x%2 else cyan,24)
  for s in [-1,1]:box(x+.25+s*.295,6.12,z,.04,.42,.55,ink,.48+s*.21)
  wire([(x+i*.1,6.94-.73*sin(pi*i/30),z+.17) for i in range(31)],.021)
# Multiview wall. Screens supplied by a single animated texture
box(-1,2.96,-4.53,7.81,3.88,.36,ink)
for y in [1.18,4.69]:box(-1,y,-4.31,7.73,.043,.08,metal)
for x in [-4.6,2.6]:box(x,.62,-4.54,.155,1.24,.21,iron)
for s in [-1,1]:
 x=-1+s*4.48
 box(x,2.3,-4.38,1.04,4.6,.83,rubber)
 for j in range(19):
  y=.24+j*.226
  box(x,y,-3.947,.96,.209,.06,iron if j%4==0 else 0x222c3c)
  for k in range(10):box(x-.403+.042*k,y,-3.91,.022,.107,.02,ink)
  for k in range(5):box(x+.075+.073*k,y,-3.91,.047,.024,.02,rng.choice([red,green,cyan,ink,gold]))
 box(x,4.69,-4.36,.68,.128,.64,red)
# Vision mixer and faders
box(-1,1.02,-2.72,6.73,.18,1.28,iron)
box(-1,1.13,-2.73,6.59,.052,1.2,rubber)
for x in [-4.18,-1,2.18]:
 box(x,.5,-2.7,.16,1,.98,iron)
 box(x,1.138,-2.71,.05,.08,1.26,metal)
for k in range(16):
 x=-3.96+k*.164
 box(x,1.16,-2.57,.027,.02,.59,ink)
 box(x,1.19,-2.55+rng.uniform(-.25,.25),.107,.049,.08,silver)
 for j in range(3):rod((x,1.16,-3.17+j*.125),(x,1.23,-3.17+j*.125),.042,[cyan,metal,red][j],8)
for k in range(19):
 for j in range(6):
  box(-.82+.147*k,1.185,-3.14+.16*j,.114,.05,.12,rng.choice([iron,iron,metal,green if j<3 else red,gold,cyan]))
# Broadcast camera on wheeled pedestal
def tvcam(x,z):
 for j in range(3):
  a=j*2*pi/3;b=x+.73*cos(a);d=z+.73*sin(a)
  for s in [-1,1]:rod((x+s*.086,1.69,z),(b+s*.042,.16,d),.043,metal)
  barrel(b,.13,d-.08,.129,.16,ink,16)
  rod((b,.21,d),(x,.63,z),.028,iron)
 rod((x,1.5,z),(x,1.97,z),.13,iron)
 box(x,2.16,z,.82,.65,1.03,iron)
 box(x,2.16,z+.534,.77,.59,.06,rubber)
 for r,off,c in [(.282,.56,ink),(.258,.71,metal),(.251,.79,rubber),(.32,.94,ink),(.24,1.09,0x294a6c),(.15,1.11,0x0c1a2f)]:
  barrel(x,2.16,z+off,r,.15 if off<1 else .024,c)
 box(x,2.58,z,.26,.106,.26,red)
 box(x,2.71,z-.38,.51,.324,.182,ink)
 box(x,2.71,z-.275,.418,.246,.02,0x46627e)
 for j in range(9):box(x+.413,2.19,z-.35+j*.059,.015,.31,.026,ink)
 wire([(x+.41,2.08,z),(x+.49,1.46,z),(x+.34,.42,z),(x+.57,.033,z+.3),(x+2,.03,z+.8)],.024)
tvcam(-3.72,-.26);tvcam(5.7,-2.65)
# Patch looms, cable coils, gaffer tape, travel cases
for k in range(12):
 x=-5.54 if k<6 else 3.39
 s=-1 if k<6 else 1
 col=[ink,0x354863,0xb85131,ink,0x162034,0x254f62][k%6]
 pts=[(x+.065*(k%6),.92,-3.96)]
 for j in range(46):
  a=j/45
  pts.append((x+.065*(k%6)+s*(a*2+.28*sin(11*a+k*.15)),.032+.4*max(0,1-a*18)**2,-3.86+7*a))
 wire(pts,.026,col)
for x,z in [(-2,1.2),(3,-1.36),(-4.65,2.7)]:
 wire([(x+(.56+.0007*i)*cos(i*.22),.039+i*.00038,z+.42*sin(i*.22)) for i in range(135)],.023,rubber)
for j in range(5):
 wire([(-4+i*.172,.039,-1.25+.053*j+.31*sin(i*.17+j*.06)) for i in range(52)],.024,[ink,0x80322c,iron,ink,ink][j])
for i in range(9):box(i*.43-1.45,.009,.63,.28,.012,.041,gold)
for x,y,z in [(-5,.52,1.6),(-5,1.56,1.6),(6.9,.52,-2.5),(7.7,.52,-1.17)]:
 box(x,y,z,1.44,.99,.96,0x29354a)
 for j in [-1,1]:
  box(x+j*.69,y,z,.058,1,.994,metal)
  box(x+j*.48,y+.22,z+.52,.126,.17,.071,silver)
 for h in [-.46,.22,.47]:box(x,y+h,z,1.46,.046,1,metal)
 box(x,y-.12,z+.49,.35,.13,.05,ink)
# Suspended loom on the side wall, tie wraps and hanging patch leads
for k in range(8):
 x=-6.63+.11*k
 wire([(x,6.87-i*.101,-1.7-.17*sin(i*.24+k*.4)) for i in range(51)],.033,iron if k%3 else 0x994630)
 wire([(x+.38*cos(i*.16),1.95+.73*sin(i*.16),-1.7+k*.041) for i in range(42)],.027,ink)
for k in range(4):
 wire([(-6+i*.15,6.88-(.95+.137*k)*sin(pi*i/60),-3.53+k*.06) for i in range(61)],.024,ink if k%2 else iron)
# Gear staging along the perimeter. Keep the central walk and lens corridor clear.
def case(x,y,z,w,h,col):
 box(x,y+h/2,z,w,h,.79,col)
 for s in [-1,1]:
  box(x+s*(w/2-.032),y+h/2,z,.058,h,.83,metal)
  box(x+s*w*.32,y+h*.71,z+.425,.094,.146,.04,silver)
  box(x+s*w*.32,y+h*.71,z+.452,.046,.067,.02,ink)
  barrel(x+s*w*.29,y+.058,z+.42,.055,.018,iron,10)
 for u in [.026,h*.71,h-.026]:box(x,y+u,z,w,.043,.831,metal)
 box(x,y+h*.38,z+.408,w*.34,.122,.03,ink)
 box(x,y+h*.38,z+.432,w*.26,.03,.03,metal)
 box(x-w*.34,y+h*.41,z+.41,.15,.062,.028,gold)
for x,z,w,count in [(-5.19,2.62,1.48,2),(-3.81,2.62,1.12,1),(-2.55,-2.06,1.33,1),(4.67,-1.34,1.2,2),(6.29,1.65,1.44,2),(7.87,1.65,1.46,3),(9.31,1.65,1.22,2),(-5.47,-2.54,1.38,2)]:
 for j in range(count):case(x,j*.602,z,w,.59,[0x253953,0x412936,0x142739][j])
# Patch cart with jacks and a jumble of colour coded leads
for x,z in [(-2.44,.65),(5.02,1.65),(8.96,-2.65)]:
 case(x,0,z,1.06,1.19,ink)
 for i in range(7):
  y=.18+i*.137
  box(x,y,z+.46,.97,.115,.04,iron)
  for j in range(7):
   barrel(x-.407+.093*j,y,z+.49,.032,.02,ink,8)
  for j in range(3):box(x+.25+j*.068,y,z+.489,.044,.028,.03,[cyan,green,red][(i+j)%3])
 for i,col in enumerate([0xcc5033,0x3d8fa3,gold,rubber]):
  wire([(x-.41+.093*i+.275*j/16,.99-.82*sin(pi*j/16)-.27*j/16,z+.51+.16*sin(pi*j/16)) for j in range(17)],.016,col)
# Spools and trailing cable bundles
for x,z in [(-3.55,1.48),(5.97,2.71),(8.64,2.67)]:
 for i in [-.18,.18]:barrel(x,.405,z+i,.4,.041,0x995533,24)
 barrel(x,.405,z-.16,.333,.34,ink,24)
 barrel(x,.405,z+.23,.194,.02,iron)
 barrel(x,.405,z+.26,.081,.02,ink)
 for i in range(7):ring(x,.405,z-.14+.045*i,.33,.017,rubber,16)
 for i in range(3):
  wire([(x-(.25+.82*j/28)+.41*sin(.21*j),.038+i*.009,z+.28+j*.045+.16*sin(.33*j+.34*i)) for j in range(29)],.021,[ink,0x384860,0x933226][i])
for i in range(6):
 wire([(-2.45+i*.064-.45*sin(j*.19),.042+.018*max(0,5-j),1.17+.077*j+.12*sin(j*.34)) for j in range(35)],.025,[ink,iron,0xa84027][i%3])
for x in [4.83,7.17,9.46]:
 for k in range(4):
  wire([(x+.073*k+.05*sin(j*.38),6.91-j*.184,-1.92+.13*sin(j*.29+k*.18)) for j in range(38)],.025,[ink,iron,0x91413b,ink][k])
  wire([(x+.39*cos(j*.26),3.53+.75*sin(j*.26),-1.66+.056*k) for j in range(26)],.022,ink)
# Open steel stairs, hazard edges and handrails
for i in range(21):
 x=2.15+i*.34;y=.242*(i+1)
 box(x,y-.062,0,.35,.124,1.97,iron)
 box(x-.145,y,0,.047,.016,1.96,gold)
 for s in [-1,1]:
  if s<0 and not i%4:rod((x,y,s*.952),(x,y+1.03,s*.952),.033,metal)
  box(x,y-.18,s*.918,.44,.166,.085,rubber,.618)
for s in [-1]:
 for h in [.56,1.03]:rod((2.15,h+.242,s*.952),(8.95,h+5.082,s*.952),.036,gold)
box(9.58,5.01,0,1.28,.144,2,iron)
box(10.06,6.29,0,.08,2.43,1.93,hot)
for s in [-1,1]:box(10,6.3,s*1.014,.2,2.53,.116,metal)


# Export only this collection. Preserve user's scene and selection.
def export():
 import pathlib
 dest=pathlib.Path(__file__).with_name('sky-stage.glb')
 selected=list(bpy.context.selected_objects)
 col=bpy.data.collections.new('Sky Exit • Studio B')
 bpy.context.scene.collection.children.link(col)
 try:
  for o in selected:o.select_set(False)
  for label,(vs,fs,cs) in parts.items():
   m=bpy.data.meshes.new(label);m.from_pydata(vs,[],fs);m.update()
   ob=bpy.data.objects.new(label,m);col.objects.link(ob);ob.select_set(True)
   attr=m.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='CORNER')
   for p,c in zip(m.polygons,cs):
    x,z,y=p.center;z=-z
    f=.47+.62*max(0,p.normal.dot(Vector((-.51,-.52,.69))))
    rgb=[f,f,f]
    if label=='Gallery':
     blue=2.6/(1+((x+1)*.34)**2+(z+3.88)**2+(y-2.65)**2)
     amber=5/(1+(x-9.4)**2+z*z+(y-5.44)**2)
     rgb=[f*(.81+amber+.18*blue),f*(.91+.58*amber+.66*blue),f*(1.12+.23*amber+blue)]
    if c in (red,green,cyan,hot):rgb=[1.18]*3
    color=tuple(rgb[i]*((c>>s&255)/255)**2.2 for i,s in enumerate([16,8,0]))+(1,)
    for i in p.loop_indices:attr.data[i].color=color
  bpy.ops.export_scene.gltf(filepath=str(dest),use_selection=True,export_vertex_color='ACTIVE',export_all_vertex_colors=True)
  # Only save the editable .blend from a dedicated factory-startup process.
  if not bpy.app.background or '--sky-source' not in __import__('sys').argv:return
  mat=bpy.data.materials.new("Studio • baked colour")
  try:
   mat.use_nodes=True
   nodes=mat.node_tree.nodes
   v=nodes.new('ShaderNodeVertexColor');v.layer_name='Col'
   e=nodes.new('ShaderNodeEmission')
   links=mat.node_tree.links
   links.new(v.outputs[0],e.inputs[0])
   links.new(e.outputs[0],nodes.get('Material Output').inputs[0])
   for ob in list(col.objects):
    ob.data.materials.append(mat)
    label=ob.name.split('.')[0]
    ob.location={'Spy':(-3,-9,1.1),'Shotgun':(-4,-9,2.1),'Mask':(5,-10,0),'Leaf':(4.085,-10,0)}.get(label,(0,0,0))
    if label=='Leaf':ob.rotation_euler.z=-.405
   bpy.ops.wm.save_as_mainfile(filepath=str(dest.with_suffix('.blend')),compress=True,copy=True)
  finally:
   bpy.data.materials.remove(mat,do_unlink=True)
  print(dest.stat().st_size)
 finally:
  for o in list(col.objects):
   m=o.data;bpy.data.objects.remove(o,do_unlink=True);bpy.data.meshes.remove(m)
  bpy.data.collections.remove(col)
  for o in selected:o.select_set(True)
if bpy.app.background and '--sky-source' in __import__('sys').argv:
 bpy.ops.wm.read_factory_settings(use_empty=True)
export()
