import bpy, math, pathlib
bpy.ops.wm.read_factory_settings(use_empty=True)
base=pathlib.Path(__file__).parent
def mat(name,hex):
 m=bpy.data.materials.new(name)
 m.diffuse_color=tuple((x/255)**2.2 for x in bytes.fromhex(hex))+(1,)
 return m
ink=mat('Charcoal acoustic felt','19161e');deep=mat('Walnut shadow','211418');wine=mat('Burgundy velvet','441924');fold=mat('Velvet pleat','30131d');teal=mat('Cinema jade','163331');gold=mat('Aged brass','a56a35');lit=mat('Opal sconces','ffdfa3');rim=mat('Amber cove','dd8b41');blue=mat('Midnight','10131f')
def box(n,x,y,z,w,h,d,m):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-z,y))
 o=bpy.context.object;o.name=n;o.dimensions=(w,d,h);o.data.materials.append(m);o.parent=root
def wall(start,end,v,H,side=False):
 def strip(x,y,w,h,d,m,k=0):
  if side:box('Return',v-k,y,x,d,h,w,m)
  else:box('Rear',x,y,v-k,w,h,d,m)
 L=end-start;mid=(start+end)/2
 strip(mid,H/2,L,H,.085,wine if aud else teal)
 strip(mid,.47,L,.94,.12,deep)
 for h in [.1,.92,H-.32,H-.18]:strip(mid,h,L,.027,.16,gold)
 N=round(L/.115)
 for i in range(N):strip(start+(i+.5)*L/N,H/2+.3,.042,H-1.3,.03,fold if aud else ink,.055)
 for i in range((4 if aud else round(L/3.4))):
  x=start+(i+.5)*L/round(L/3.4)
  y=H*.813 if aud else H*.56
  for w,h,d,m in [(.28,1.08,.09,deep),(.17,.92,.16,gold),(.085,.81,.22,lit)]:strip(x,y,w,h,d,m,d/2+.06)
def festive():
 import random
 from mathutils import Vector
 from bmesh import new,ops
 import bmesh
 rng=random.Random(32)
 mats=[mat('Fir','1a2417'),mat('Spruce','2b3619'),mat('Ember','ffab48'),lit,mat('Ribbon','861524'),gold,mat('Velour','3c1519')]
 bm=new()
 def ball(x,y,z,r,c):
  vs=ops.create_icosphere(bm,subdivisions=1,radius=r)['verts']
  for v in vs:
   v.co+=Vector((x,-z,y))
   for f in v.link_faces:f.material_index=c
 for side,L,offset in [(True,15,0),(False,16,2.7)]:
  def dot(x,y,d,r,c):
   if side:ball(W-d,y,x+offset,r,c)
   else:ball(x+offset,y,D-d,r,c)
  for i in range(480):
   u=L*i/480
   h=4.35+.55*math.cos(u*math.pi*8/L)
   dot(u,h+rng.uniform(-.11,.11),.22,.21+rng.random()*.08,i%2)
   if i%3==0:dot(u,h+rng.uniform(-.2,.2),.49,.028+rng.random()*.023,rng.choice([2,3,5]))
   if i%9==0:dot(u,h-.2,.46,.078,4)
  for x in [L/4,L*3/4]:
   for i in range(96):
    a=i*math.pi/48
    dot(x+.58*math.cos(a),5.72+.58*math.sin(a),.22,.145+rng.random()*.08,i%2)
    if i%4==0:dot(x+.58*math.cos(a),5.72+.58*math.sin(a),.42,.04,3)
   for j in range(12):dot(x+(j-6)*.055,5.13,.43,.095+abs(j-6)*.012,4)
 mesh=bpy.data.meshes.new('Festive trim');bm.to_mesh(mesh);bm.free()
 for m in mats:mesh.materials.append(m)
 o=bpy.data.objects.new('Garlands and wreaths',mesh);bpy.context.scene.collection.objects.link(o);o.parent=root
for aud in [False,True]:
 name='POV_Auditorium' if aud else 'POV_Lobby'
 root=bpy.data.objects.new(name,None);bpy.context.scene.collection.objects.link(root)
 W,D,H=(18.85,15.1,6.85) if aud else (13.26,9.08,3.53)
 box('Acoustic ceiling',W/2,H+.05,D/2,W+.4,.1,D+.3,ink)
 for i in range(1,10):
  box('Recess',W/2,H-.02,i*D/10,W,.05,.13,deep)
  box('Brass seam',W/2,H-.049,i*D/10,W,.006,.009,gold)
 for x in [.35,W-.35]:
  box('Cove',x,H-.09,D/2,.28,.18,D,deep)
  box('Cove glow',x,H-.19,D/2,.045,.03,D,rim)
 wall(0,D,W,H,True)
 if aud:
  festive()
  for i in range(11):
   y=1.55+i*.205
   box('Stepped wainscot',W-.11,y/2,.7+i*1.38,.06,y,1.39,wine)
   box('Dado',W-.16,y,.7+i*1.38,.046,.033,1.39,gold)
  wall(2.7,W,D,H)
  box('Portal lintel',1.35,4.83,D,2.7,4.5,.1,wine)
  box('Upper return',.045,4.83,D/2,.09,4.5,D,wine)
  box('Projection booth',9.4,5,D-.16,2.25,.82,.22,deep)
  box('Glass',9.4,5,D-.29,1.96,.61,.04,blue)
  box('Projector',9.4,5,D-.33,.15,.15,.06,lit)
 else:
  box('Vestibule lintel',W/2,2.76,D,W,1.5,.11,teal)
  box('Foyer trim',W/2,2.07,D-.07,W,.05,.08,gold)
  for x in [2,5,8,11]:
   for z in [2,5,8]:
    box('Downlight trim',x,H-.06,z,.36,.11,.36,gold)
    box('Downlight',x,H-.12,z,.24,.025,.24,lit)
 bpy.ops.object.select_all(action='DESELECT')
 for o in root.children:o.select_set(True)
 bpy.context.view_layer.objects.active=root.children[0]
 bpy.ops.object.join()
 bpy.context.object.name=name+'_panels'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'follow-interiors.blend'))
import bpy, math, pathlib
from mathutils import Vector
base=pathlib.Path(bpy.data.filepath)
assert base.name=='follow-interiors.blend'
bpy.context.preferences.filepaths.save_version=0
def build_glows():
 verts=[];faces=[];colors=[]
 for side in [True,False]:
  for i in range(4):
   start=(i+.5)*(15.1 if side else 16.15)/4+(0 if side else 2.7)
   for k in range(17):
    for j in range(32):
     a=math.tau*j/32
     x=start+math.cos(a)*k*.087;y=5.57+math.sin(a)*k*.076
     v=len(verts)
     verts.append((18.72,-x,y) if side else (x,-14.97,y))
     colors.append((1,.44,.145,.57*(1-k/16)**2))
     if k:
      u=v+1 if j!=31 else v-31
      faces.append((v-32,u-32,u,v))
 mesh=bpy.data.meshes.new('Sconce pools')
 mesh.from_pydata(verts,[],faces)
 col=mesh.color_attributes.new(name='COLOR_0',type='FLOAT_COLOR',domain='POINT')
 for c,v in zip(col.data,colors): c.color=v
 m=bpy.data.materials.new('Amber falloff');m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF')
 a=m.node_tree.nodes.new('ShaderNodeVertexColor');a.layer_name='COLOR_0'
 for op,ip in [('Color','Base Color'),('Alpha','Alpha')]:m.node_tree.links.new(a.outputs[op],bs.inputs[ip])
 mesh.materials.append(m)
 o=bpy.data.objects.new('Amber falloff',mesh);bpy.context.scene.collection.objects.link(o);o.parent=bpy.data.objects['POV_Auditorium']
build_glows()
import bpy,pathlib
base=pathlib.Path(bpy.data.filepath)
assert base.name=='follow-interiors.blend'
for m in bpy.data.materials:
 if m.name=='Amber falloff': continue
 color=tuple(m.diffuse_color)
 m.use_nodes=True
 m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=color
bpy.ops.wm.save_as_mainfile(filepath=str(base))
bpy.ops.export_scene.gltf(filepath=str(base.with_suffix('.glb')),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE')
