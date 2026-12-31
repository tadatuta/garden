"""Create the vertex-colour material on the first editor start or commandlet."""
import unreal


def make_material():
    folder = "/Game/Study"
    path = folder + "/M_Garden"
    lib = unreal.EditorAssetLibrary
    if lib.does_asset_exist(path):
        return
    material = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
        "M_Garden", folder, unreal.Material, unreal.MaterialFactoryNew()
    )
    material.set_editor_property("two_sided", True)
    material.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_UNLIT)
    edit = unreal.MaterialEditingLibrary
    vertex = edit.create_material_expression(material, unreal.MaterialExpressionVertexColor, -280, 0)
    if not edit.connect_material_property(vertex, "", unreal.MaterialProperty.MP_EMISSIVE_COLOR):
        raise RuntimeError("Vertex colour could not be connected")
    edit.recompile_material(material)
    if not lib.save_loaded_asset(material):
        raise RuntimeError("Cannot save " + path)


make_material()
