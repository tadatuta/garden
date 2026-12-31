"""Run with blender -b -t 2 --python blender.py -- transfer.bin pair.blend."""
import bpy
import math
import numpy as np
import os
import struct
import sys
from mathutils import Matrix, Vector, Quaternion

source, output = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.world = bpy.data.worlds.new("Sky")
scene.world.color = (.26,.47,.54)
data = open(source, "rb")
magic, count, fps, give, drop, radius = struct.unpack("<4sIIIIf", data.read(24))
assert magic in (b"HRT1", b"HRT2") and fps == 60 and count == 571
offset = 10 if magic == b"HRT2" else 7
if offset == 10:
    data.read(2*14*4) # local portrait frames for the runtime
scene.render.fps = fps
scene.frame_start, scene.frame_end = 0, count - 1
scene.render.resolution_x,scene.render.resolution_y = 1280, 864
scene.view_settings.view_transform = 'Standard'
for key, frame in [('Transfer',give), ('Release',drop)]:
    scene.timeline_markers.new(key, frame=frame)
rot = Matrix.Rotation(math.pi/2,4,'X')
rot_inv = rot.inverted()
material = bpy.data.materials.new("Garden pigments")
material.use_nodes = True
nodes = material.node_tree.nodes
col = nodes.new('ShaderNodeVertexColor')
col.layer_name = 'Paint'
material.node_tree.links.new(col.outputs['Color'], nodes.get('Principled BSDF').inputs['Base Color'])
names = ['Root','Hips','Torso','Head']+['Face_%02d'%i for i in range(4,13)]+[
    'Arm.L','Forearm.L','Hand.L','Arm.R','Forearm.R','Hand.R',
    'Thigh.L','Shin.L','Foot.L','Thigh.R','Shin.R','Foot.R','Digits.L','Digits.R']
def attach(name, weights, obj):
    arm = bpy.data.armatures.new(name+' rig')
    rig = bpy.data.objects.new(name+' rig',arm)
    scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    # Inverse binds are included in every input joint, so retain identity rest frames.
    for label in names:
        bone = arm.edit_bones.new(label)
        bone.tail = (0,.08,0)
    bpy.ops.object.mode_set(mode='OBJECT')
    groups=[obj.vertex_groups.new(name=label) for label in names]
    for i,(a,b,w,_) in enumerate(weights.tolist()):
        if a==b or w==0:
            groups[a].add([i],1.,'REPLACE')
        else:
            if w<255: groups[a].add([i],1.-w/255.,'REPLACE')
            groups[b].add([i],w/255.,'REPLACE')
    obj.parent=rig
    obj.modifiers.new('Skin', 'ARMATURE').object=rig
    return rig

rigs=[]
for part,name in enumerate(['Floor','Meadow','Fruit','Carrier','Visitor']):
    n, nt = struct.unpack("<II",data.read(8))
    raw=np.frombuffer(data.read(n*32),dtype=np.uint8).reshape((n,32))
    ids=np.frombuffer(data.read(nt*4),dtype='<u4').reshape((-1,3))
    if part==0: continue
    xyz=raw.view('<f4')[:,:3][:,[0,2,1]].copy()
    xyz[:,1]*=-1
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(xyz.tolist(),[],ids.tolist())
    mesh.update()
    mesh.polygons.foreach_set('use_smooth', np.ones(len(mesh.polygons), dtype=bool))
    paint=mesh.color_attributes.new(name='Paint',type='BYTE_COLOR',domain='POINT')
    paint.data.foreach_set('color_srgb',(raw[:,24:28]/255.).astype('f').flatten())
    mesh.materials.append(material)
    obj=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    if part==2:
        fruit=obj
        fruit.rotation_mode='QUATERNION'
    elif part>=3:
        rigs.append(attach(name,raw[:,28:32],obj))
frames=np.frombuffer(data.read(),dtype='<f4').reshape((count,1296+offset))
def animate(obj,i,loc,q,scale=None):
    if i and q.dot(obj.rotation_quaternion)<0: q.negate()
    obj.location=loc
    obj.rotation_quaternion=q
    obj.keyframe_insert('location',frame=i)
    obj.keyframe_insert('rotation_quaternion',frame=i)
    if scale is not None:
        obj.scale=scale
        obj.keyframe_insert('scale',frame=i)
for i,row in enumerate(frames):
    q=Quaternion((row[6],*row[3:6]))
    animate(fruit,i,rot @ Vector(row[:3]),rot.to_quaternion() @ q @ rot_inv.to_quaternion())
    if i%2 and i not in (give,drop-1): continue
    for rig,person in zip(rigs,row[offset:].reshape(2,2,27,3,4)[0]):
        for label,affine in zip(names,person):
            m=Matrix(affine.tolist()+[[0,0,0,1]])
            animate(rig.pose.bones[label],i,*(rot @ m @ rot_inv).decompose())
for act in bpy.data.actions:
    for fc in act.fcurves:
        for k in fc.keyframe_points: k.interpolation='LINEAR'
bpy.ops.object.camera_add(location=(.24,-3.37,2.59))
scene.camera=bpy.context.object
scene.camera.rotation_euler=(Vector((-.15,-.06,2.04))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.camera.data.lens=31.65
bpy.ops.object.light_add(type='SUN',location=(-4,-2,6),rotation=(.53,-.56,0))
bpy.context.object.data.energy=2.4
scene.frame_set(give)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_perspective='CAMERA'
            area.spaces.active.shading.color_type='VERTEX'
            area.spaces.active.overlay.show_overlays=False
assert len(rigs)==2 and abs(fruit.location.z-2.394)<.00001
depsgraph=bpy.context.evaluated_depsgraph_get()
for name in ['Carrier','Visitor']:
    skin=bpy.data.objects[name].evaluated_get(depsgraph)
    gap=min((v.co-fruit.location).length for v in skin.data.vertices)-radius
    print(name,'grip distance (mm)',gap*1000)
    assert abs(gap)<.0001
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(output),compress=True)
