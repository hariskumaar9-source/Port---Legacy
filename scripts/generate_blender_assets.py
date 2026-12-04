"""
Blender Python script to generate Subdivision-Surface 3D GLB assets for Haris-Kumaar-Portfolio.
Run after installing Blender 5.3.0:
  & "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python scripts\generate_blender_assets.py
"""
import os
import math
import bpy

OUT_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "artifacts", "haris-portfolio", "public", "models")
)
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.5, metallic=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*color, 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
    return mat


def add_subsurf(obj, levels=2):
    mod = obj.modifiers.new(name="Subsurf", type="SUBSURF")
    mod.levels = levels
    mod.render_levels = levels
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.shade_smooth()


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=False)
    print(f"Exported: {path}")


def build_persian_cat():
    clear_scene()
    fur = make_mat("PersianFur", (0.97, 0.94, 0.90), roughness=0.78)
    fluff = make_mat("PersianFluff", (0.93, 0.89, 0.83), roughness=0.82)
    pink = make_mat("PinkNose", (0.95, 0.60, 0.65), roughness=0.4)
    amber = make_mat("AmberEye", (1.0, 0.68, 0.10), roughness=0.1)

    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.12, location=(0, 0.21, 0))
    torso = bpy.context.active_object
    torso.scale = (0.95, 1.65, 0.9)
    torso.data.materials.append(fur)
    add_subsurf(torso, 2)

    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.13, location=(0, 0.24, 0.15))
    ruff = bpy.context.active_object
    ruff.scale = (1.05, 0.85, 0.95)
    ruff.data.materials.append(fluff)
    add_subsurf(ruff, 2)

    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.12, location=(0, 0.30, 0.24))
    head = bpy.context.active_object
    head.scale = (1.12, 0.92, 0.96)
    head.data.materials.append(fur)
    add_subsurf(head, 2)

    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.016, location=(0, 0.285, 0.355))
    nose = bpy.context.active_object
    nose.data.materials.append(pink)

    for s in (-1, 1):
        bpy.ops.mesh.primitive_cone_add(radius1=0.04, depth=0.075, location=(s * 0.08, 0.39, 0.22))
        ear = bpy.context.active_object
        ear.rotation_euler = (0, 0, s * -0.25)
        ear.data.materials.append(fluff)
        add_subsurf(ear, 1)

        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.02, location=(s * 0.048, 0.315, 0.335))
        eye = bpy.context.active_object
        eye.data.materials.append(amber)

    for lx, lz in ((-0.07, 0.13), (0.07, 0.13), (-0.07, -0.13), (0.07, -0.13)):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.032, depth=0.16, location=(lx, 0.08, lz))
        leg = bpy.context.active_object
        leg.data.materials.append(fur)
        add_subsurf(leg, 1)

    bpy.ops.mesh.primitive_cylinder_add(radius=0.036, depth=0.28, location=(0, 0.31, -0.24))
    tail = bpy.context.active_object
    tail.rotation_euler = (-0.65, 0, 0)
    tail.data.materials.append(fluff)
    add_subsurf(tail, 2)

    export_glb("persian_cat.glb")


def build_white_owl():
    clear_scene()
    white = make_mat("OwlWhite", (0.98, 0.98, 0.99), roughness=0.7)
    shade = make_mat("OwlShade", (0.84, 0.86, 0.90), roughness=0.75)
    amber = make_mat("OwlAmber", (1.0, 0.68, 0.10), roughness=0.1)
    beak_mat = make_mat("OwlBeak", (0.20, 0.22, 0.26), roughness=0.35)

    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.145, location=(0, 0.17, 0))
    body = bpy.context.active_object
    body.scale = (0.95, 0.9, 1.25)
    body.data.materials.append(white)
    add_subsurf(body, 2)

    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.105, location=(0, 0.355, 0.01))
    head = bpy.context.active_object
    head.scale = (1.05, 0.96, 0.96)
    head.data.materials.append(white)
    add_subsurf(head, 2)

    for s in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.09, location=(s * 0.125, 0.17, -0.01))
        wing = bpy.context.active_object
        wing.scale = (0.38, 0.75, 1.15)
        wing.data.materials.append(shade)
        add_subsurf(wing, 2)

        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.022, location=(s * 0.042, 0.37, 0.098))
        eye = bpy.context.active_object
        eye.data.materials.append(amber)

        bpy.ops.mesh.primitive_cone_add(radius1=0.024, depth=0.06, location=(s * 0.068, 0.445, 0))
        tuft = bpy.context.active_object
        tuft.rotation_euler = (0, 0, s * -0.4)
        tuft.data.materials.append(shade)

    bpy.ops.mesh.primitive_cone_add(radius1=0.016, depth=0.044, location=(0, 0.345, 0.112))
    beak = bpy.context.active_object
    beak.rotation_euler = (math.pi / 2 + 0.4, 0, 0)
    beak.data.materials.append(beak_mat)

    export_glb("white_owl.glb")


if __name__ == "__main__":
    build_persian_cat()
    build_white_owl()
