"""Disposable three-weight skin, one shape key and a bone-mounted grip."""
import sys

import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.object.armature_add()
rig = bpy.context.object
rig.name = "Carrier"
bpy.ops.object.mode_set(mode="EDIT")
root = rig.data.edit_bones[0]
root.name = "Root"
for name in ["Wrist", "Finger"]:
    bone = rig.data.edit_bones.new(name)
    bone.head = (0, 0, 1)
    bone.tail = (0, 0, 1.3)
    bone.parent = root
bpy.ops.object.mode_set(mode="OBJECT")

bpy.ops.mesh.primitive_cube_add(size=0.1, location=(0, 0, 1))
skin = bpy.context.object
skin.name = "TestSkin"
skin.parent = rig
skin.modifiers.new("Rig", "ARMATURE").object = rig
for name, weight in [("Root", 0.2), ("Wrist", 0.5), ("Finger", 0.3)]:
    group = skin.vertex_groups.new(name=name)
    group.add(list(range(len(skin.data.vertices))), weight, "REPLACE")
skin.shape_key_add(name="Basis")
flex = skin.shape_key_add(name="Flex")
flex.data[0].co.x += 0.02

bpy.ops.object.empty_add(type="PLAIN_AXES")
anchor = bpy.context.object
anchor.parent = rig
anchor.parent_type = "BONE"
anchor.parent_bone = "Wrist"
anchor.name = "Grip"
anchor["slot"] = "fruit"
anchor.location = (0.12, 0, 0)
bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(
    filepath=sys.argv[sys.argv.index("--") + 1],
    export_format="GLB",
    export_extras=True,
    export_animations=False,
)
