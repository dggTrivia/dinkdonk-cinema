"""Run with blender -b --factory-startup -P shared/build-dig.py"""
import bpy,os,math
assert not bpy.data.filepath and bpy.app.background
base=os.path.dirname(os.path.abspath(__file__))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
colors={'k':'434047','g':'bfc2ca','w':'fafafa','b':'513b21','a':'a77737','d':'302417'}
def block(name,x,y,z,w,h,d,m):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-z,y))
 o=bpy.context.object;o.name=name;o.dimensions=w,d,h
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.data.materials.append(m)
 return o
parts=[]
for key,hue in colors.items():
 material=bpy.data.materials.new('forged_'+key)
 material.diffuse_color=tuple((v/255)**2.2 for v in bytes.fromhex(hue))+(1,)
 material.use_nodes=True
 material.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=material.diffuse_color
 pattern=[
 '    kkkkk',
 '   kwgggwkba',
 '    kkkkggad',
 '        bwgk',
 '       badkgk',
 '      bad kgk',
 '     bad  kgk',
 '    bad   kgk',
 '   bad    kwk',
 '  bad      k',
 ' bad',
 'bad',
 'dd']
 for r,row in enumerate(pattern):
  for col,ch in enumerate(row):
   if ch==key:parts.append(block('Iron',.062*(col-1),.062*(11-r),0,.062,.062,.091 if ch in 'wg' else .08,material))
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active=parts[0]
bpy.ops.object.join()
obj=bpy.context.object
obj.name='Iron pick'
bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
obj.rotation_euler.y=-math.pi/4
mod=obj.modifiers.new('Edge','BEVEL');mod.width=.0005;mod.segments=1
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(base,'shaft-tool.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(base,'shaft-tool.glb'),export_format='GLB',export_apply=True)
