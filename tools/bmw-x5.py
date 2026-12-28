"""Puts BMW's official X5 (G05) parts together into one car.

    blender --background --python tools/bmw-x5.py -- <folder with O_G05_*.gltf> <out.glb>

Parts: https://github.com/bmwcarit/digital-car-3d (CC BY 4.0). Doors, half the hood
and the seats come for one side only, and one wheel stands in for all four.
"""
import sys

import bpy
from mathutils import Matrix

SRC, OUT = sys.argv[-2:]
bpy.ops.wm.read_factory_settings(use_empty=True)
def imp(n):
    a=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f'{SRC}/O_G05_{n}.gltf');bpy.context.view_layer.update()
    return [o for o in bpy.data.objects if o not in a and o.type=='MESH']
def place(objs,m):
    for o in objs:
        d=o.data.copy();n=bpy.data.objects.new(o.name+'_c',d);bpy.context.scene.collection.objects.link(n);d.transform(m@o.matrix_world)
        if m.determinant()<0:d.flip_normals()
M=Matrix.Diagonal((1,-1,1,1))
for p in ['Exterior_Paint','Exterior_non-Paint','Tailgate','Taillights','Headlights','Interior_Color','Interior_non-Color','SteeringWheel']: imp(p)
for p in ['Doors_F','Doors_B','Hood','Seats']:
    o=imp(p)
    if p=='Hood': o=[x for x in o if 'paint' in x.name]
    if p=='Seats': o=[x for x in o if x.name.startswith('003') or x.name.startswith('001')]
    place(o,M)
w=imp('Wheels')
for x in (0,297.5):
    place(w,Matrix.Translation((x,-87,0)));place(w,M@Matrix.Translation((x,-87,0)))
for o in w: bpy.data.objects.remove(o)
for o in [x for x in bpy.data.objects if x.type=='MESH']:
    if o.type!='MESH' or not o.data.materials or 'none' in (o.data.materials[0].name if o.data.materials[0] else 'none'): bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB')
