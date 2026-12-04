r"""
Blender 5.3 Python script to generate Subdivision-Surface & Beveled 3D GLB assets
for Haris-Kumaar-Portfolio.
Run with:
  & "G:\Blender\blender.exe" --background --python scripts\generate_blender_assets.py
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


def make_mat(name, color, roughness=0.5, metallic=0.0, emission=None, emission_strength=0.8):
    mat = bpy.data.materials.new(name=name)
    bsdf = mat.node_tree.nodes.get("Principled BSDF") if mat.node_tree else None
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*color, 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if emission and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_subsurf(obj, levels=2):
    mod = obj.modifiers.new(name="Subsurf", type="SUBSURF")
    mod.levels = levels
    mod.render_levels = levels
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.shade_smooth()


def add_bevel(obj, width=0.004, segments=2):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=False)
    print(f"Exported: {path}")


def build_persian_cat():
    clear_scene()
    fur = make_mat("PersianFur", (0.97, 0.94, 0.90), roughness=0.75)
    fluff = make_mat("PersianFluff", (0.93, 0.89, 0.83), roughness=0.80)
    pink = make_mat("PinkNose", (0.95, 0.60, 0.65), roughness=0.4)
    amber = make_mat("AmberEye", (1.0, 0.68, 0.10), roughness=0.08, emission=(0.4, 0.25, 0.0))
    pupil = make_mat("Pupil", (0.03, 0.03, 0.03), roughness=0.1)

    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.115, location=(0, 0.21, 0))
    torso = bpy.context.active_object
    torso.scale = (0.95, 1.65, 0.92)
    torso.data.materials.append(fur)
    add_subsurf(torso, 2)

    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.132, location=(0, 0.24, 0.15))
    ruff = bpy.context.active_object
    ruff.scale = (1.08, 0.85, 0.95)
    ruff.data.materials.append(fluff)
    add_subsurf(ruff, 2)

    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.122, location=(0, 0.30, 0.24))
    head = bpy.context.active_object
    head.scale = (1.14, 0.92, 0.95)
    head.data.materials.append(fur)
    add_subsurf(head, 2)

    for s in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.052, location=(s * 0.052, 0.275, 0.30))
        cheek = bpy.context.active_object
        cheek.data.materials.append(fluff)
        add_subsurf(cheek, 1)

        bpy.ops.mesh.primitive_cone_add(radius1=0.04, depth=0.075, location=(s * 0.082, 0.39, 0.22))
        ear = bpy.context.active_object
        ear.rotation_euler = (0, 0, s * -0.25)
        ear.data.materials.append(fluff)
        add_subsurf(ear, 1)

        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.02, location=(s * 0.048, 0.315, 0.335))
        bpy.context.active_object.data.materials.append(amber)

        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.01, location=(s * 0.048, 0.315, 0.351))
        bpy.context.active_object.data.materials.append(pupil)

    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.016, location=(0, 0.285, 0.355))
    bpy.context.active_object.data.materials.append(pink)

    for lx, lz in ((-0.07, 0.13), (0.07, 0.13), (-0.07, -0.13), (0.07, -0.13)):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.032, depth=0.15, location=(lx, 0.085, lz))
        leg = bpy.context.active_object
        leg.data.materials.append(fur)
        add_subsurf(leg, 1)

        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.036, location=(lx, 0.022, lz + 0.012))
        paw = bpy.context.active_object
        paw.scale = (1.0, 0.65, 1.2)
        paw.data.materials.append(fluff)
        add_subsurf(paw, 1)

    bpy.ops.mesh.primitive_cylinder_add(radius=0.036, depth=0.28, location=(0, 0.32, -0.24))
    tail = bpy.context.active_object
    tail.rotation_euler = (-0.65, 0, 0)
    tail.data.materials.append(fluff)
    add_subsurf(tail, 2)
    export_glb("persian_cat.glb")


def build_white_owl():
    clear_scene()
    white = make_mat("OwlWhite", (0.98, 0.98, 0.99), roughness=0.68)
    shade = make_mat("OwlShade", (0.83, 0.85, 0.90), roughness=0.74)
    amber = make_mat("OwlAmber", (1.0, 0.68, 0.10), roughness=0.08, emission=(0.45, 0.28, 0.0))
    pupil = make_mat("OwlPupil", (0.03, 0.03, 0.03), roughness=0.1)
    beak_mat = make_mat("OwlBeak", (0.20, 0.22, 0.26), roughness=0.35)

    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.145, location=(0, 0.17, 0))
    body = bpy.context.active_object
    body.scale = (0.95, 0.9, 1.25)
    body.data.materials.append(white)
    add_subsurf(body, 2)

    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.105, location=(0, 0.355, 0.01))
    head = bpy.context.active_object
    head.scale = (1.06, 0.96, 0.96)
    head.data.materials.append(white)
    add_subsurf(head, 2)

    for s in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.09, location=(s * 0.125, 0.17, -0.01))
        wing = bpy.context.active_object
        wing.scale = (0.38, 0.75, 1.15)
        wing.data.materials.append(shade)
        add_subsurf(wing, 2)

        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.022, location=(s * 0.042, 0.37, 0.098))
        bpy.context.active_object.data.materials.append(amber)

        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.011, location=(s * 0.042, 0.37, 0.114))
        bpy.context.active_object.data.materials.append(pupil)

        bpy.ops.mesh.primitive_cone_add(radius1=0.024, depth=0.06, location=(s * 0.068, 0.445, 0))
        tuft = bpy.context.active_object
        tuft.rotation_euler = (0, 0, s * -0.4)
        tuft.data.materials.append(shade)
        add_subsurf(tuft, 1)

    bpy.ops.mesh.primitive_cone_add(radius1=0.016, depth=0.044, location=(0, 0.345, 0.112))
    beak = bpy.context.active_object
    beak.rotation_euler = (math.pi / 2 + 0.4, 0, 0)
    beak.data.materials.append(beak_mat)
    export_glb("white_owl.glb")


def build_action_figures():
    # Batman
    clear_scene()
    armor = make_mat("BatArmor", (0.10, 0.11, 0.14), roughness=0.38, metallic=0.35)
    gold = make_mat("BatGold", (0.92, 0.70, 0.10), roughness=0.3, metallic=0.6)
    skin = make_mat("BatSkin", (0.87, 0.71, 0.60), roughness=0.55)
    white_eye = make_mat("BatEye", (0.98, 0.99, 1.0), roughness=0.2, emission=(0.8, 0.9, 1.0))

    bpy.ops.mesh.primitive_cylinder_add(radius=0.088, depth=0.016, location=(0, 0.008, 0))
    bpy.context.active_object.data.materials.append(armor)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.05, depth=0.11, location=(0, 0.195, 0))
    chest = bpy.context.active_object
    chest.scale = (1.05, 0.7, 1.0)
    chest.data.materials.append(armor)
    add_subsurf(chest, 2)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.042, depth=0.018, location=(0, 0.138, 0))
    bpy.context.active_object.data.materials.append(gold)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.038, location=(0, 0.282, 0))
    cowl = bpy.context.active_object
    cowl.data.materials.append(armor)
    add_subsurf(cowl, 2)
    bpy.ops.mesh.primitive_cube_add(size=0.028, location=(0, 0.264, 0.022))
    jaw = bpy.context.active_object
    jaw.scale = (1.2, 0.8, 0.9)
    jaw.data.materials.append(skin)
    for s in (-1, 1):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.018, depth=0.11, location=(s * 0.026, 0.075, 0))
        leg = bpy.context.active_object
        leg.data.materials.append(armor)
        add_subsurf(leg, 1)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.015, depth=0.095, location=(s * 0.064, 0.19, 0.005))
        arm = bpy.context.active_object
        arm.rotation_euler = (0, 0, s * 0.16)
        arm.data.materials.append(armor)
        add_subsurf(arm, 1)
        bpy.ops.mesh.primitive_cone_add(radius1=0.009, depth=0.042, location=(s * 0.025, 0.324, 0))
        bpy.context.active_object.data.materials.append(armor)
        bpy.ops.mesh.primitive_cube_add(size=0.01, location=(s * 0.014, 0.286, 0.035))
        eye = bpy.context.active_object
        eye.scale = (1.2, 0.5, 0.5)
        eye.data.materials.append(white_eye)
    export_glb("batman.glb")

    # Itachi Uchiha
    clear_scene()
    cloak_m = make_mat("AkatsukiCloak", (0.08, 0.08, 0.10), roughness=0.55)
    red_m = make_mat("AkatsukiRed", (0.86, 0.12, 0.15), roughness=0.35, emission=(0.5, 0.05, 0.05))
    skin_m = make_mat("ItachiSkin", (0.92, 0.81, 0.74), roughness=0.55)
    hair_m = make_mat("ItachiHair", (0.05, 0.05, 0.07), roughness=0.65)
    metal_m = make_mat("Headband", (0.65, 0.68, 0.72), roughness=0.25, metallic=0.75)

    bpy.ops.mesh.primitive_cone_add(radius1=0.072, radius2=0.046, depth=0.23, location=(0, 0.125, 0))
    cloak = bpy.context.active_object
    cloak.data.materials.append(cloak_m)
    add_subsurf(cloak, 2)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.052, depth=0.048, location=(0, 0.245, 0))
    collar = bpy.context.active_object
    collar.data.materials.append(cloak_m)
    add_subsurf(collar, 1)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.038, location=(0, 0.278, 0))
    head = bpy.context.active_object
    head.data.materials.append(skin_m)
    add_subsurf(head, 2)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.041, location=(0, 0.288, -0.008))
    hair = bpy.context.active_object
    hair.data.materials.append(hair_m)
    add_subsurf(hair, 1)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.04, depth=0.015, location=(0, 0.292, 0))
    bpy.context.active_object.data.materials.append(metal_m)
    for cx, cy, cz in ((-0.032, 0.11, 0.046), (0.03, 0.165, 0.04), (-0.015, 0.06, 0.054)):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.014, location=(cx, cy, cz))
        cl = bpy.context.active_object
        cl.scale = (1.3, 0.8, 0.5)
        cl.data.materials.append(red_m)
    for s in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0055, location=(s * 0.014, 0.278, 0.036))
        bpy.context.active_object.data.materials.append(red_m)
    export_glb("itachi.glb")

    # Optimus Prime
    clear_scene()
    m_red = make_mat("OptRed", (0.78, 0.12, 0.15), roughness=0.28, metallic=0.45)
    m_blue = make_mat("OptBlue", (0.11, 0.28, 0.62), roughness=0.30, metallic=0.45)
    m_silv = make_mat("OptSilver", (0.85, 0.87, 0.91), roughness=0.20, metallic=0.80)
    m_optic = make_mat("OptBlueEye", (0.22, 0.74, 0.97), roughness=0.1, emission=(0.2, 0.7, 1.0))

    bpy.ops.mesh.primitive_cube_add(size=0.08, location=(0, 0.215, 0))
    chest = bpy.context.active_object
    chest.scale = (1.3, 1.0, 0.8)
    chest.data.materials.append(m_red)
    add_bevel(chest, 0.004)
    bpy.ops.mesh.primitive_cube_add(size=0.05, location=(0, 0.155, 0))
    abs_m = bpy.context.active_object
    abs_m.scale = (1.4, 0.95, 0.9)
    abs_m.data.materials.append(m_silv)
    bpy.ops.mesh.primitive_cube_add(size=0.05, location=(0, 0.292, 0))
    head = bpy.context.active_object
    head.data.materials.append(m_blue)
    add_bevel(head, 0.003)
    bpy.ops.mesh.primitive_cube_add(size=0.03, location=(0, 0.282, 0.022))
    fp = bpy.context.active_object
    fp.scale = (1.1, 0.8, 0.4)
    fp.data.materials.append(m_silv)
    for s in (-1, 1):
        bpy.ops.mesh.primitive_cube_add(size=0.04, location=(s * 0.028, 0.078, 0))
        leg = bpy.context.active_object
        leg.scale = (0.95, 3.0, 1.1)
        leg.data.materials.append(m_blue)
        bpy.ops.mesh.primitive_cube_add(size=0.036, location=(s * 0.072, 0.19, 0.004))
        arm = bpy.context.active_object
        arm.scale = (0.9, 2.5, 1.0)
        arm.data.materials.append(m_red)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.005, depth=0.095, location=(s * 0.088, 0.245, -0.012))
        bpy.context.active_object.data.materials.append(m_silv)
        bpy.ops.mesh.primitive_cube_add(size=0.01, location=(s * 0.012, 0.298, 0.024))
        bpy.context.active_object.data.materials.append(m_optic)
    export_glb("optimus.glb")


def build_rolling_chair():
    clear_scene()
    chrome = make_mat("ChairChrome", (0.83, 0.85, 0.88), roughness=0.18, metallic=0.88)
    leather = make_mat("ChairLeather", (0.11, 0.12, 0.15), roughness=0.45, metallic=0.05)
    wheel_m = make_mat("ChairWheel", (0.07, 0.08, 0.09), roughness=0.6)
    accent = make_mat("ChairAccent", (0.85, 0.93, 0.34), roughness=0.4)

    for i in range(5):
        ang = (i / 5) * math.pi * 2
        bpy.ops.mesh.primitive_cube_add(size=0.03, location=(math.sin(ang) * 0.14, 0.065, math.cos(ang) * 0.14))
        arm = bpy.context.active_object
        arm.scale = (1.1, 0.7, 9.0)
        arm.rotation_euler = (0.08, ang, 0)
        arm.data.materials.append(chrome)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.024, depth=0.022, location=(math.sin(ang) * 0.27, 0.026, math.cos(ang) * 0.27))
        c = bpy.context.active_object
        c.rotation_euler = (0, 0, math.pi / 2)
        c.data.materials.append(wheel_m)

    bpy.ops.mesh.primitive_cylinder_add(radius=0.03, depth=0.36, location=(0, 0.25, 0))
    bpy.context.active_object.data.materials.append(chrome)

    bpy.ops.mesh.primitive_cube_add(size=0.44, location=(0, 0.45, 0))
    seat = bpy.context.active_object
    seat.scale = (1.05, 0.17, 1.02)
    seat.data.materials.append(leather)
    add_bevel(seat, 0.015, 3)

    bpy.ops.mesh.primitive_cube_add(size=0.45, location=(0, 0.42, 0))
    trim = bpy.context.active_object
    trim.scale = (1.05, 0.03, 1.02)
    trim.data.materials.append(accent)

    bpy.ops.mesh.primitive_cube_add(size=0.42, location=(0, 0.78, 0.23))
    back = bpy.context.active_object
    back.scale = (1.0, 1.15, 0.15)
    back.rotation_euler = (-0.12, 0, 0)
    back.data.materials.append(leather)
    add_bevel(back, 0.015, 3)

    bpy.ops.mesh.primitive_cube_add(size=0.22, location=(0, 1.09, 0.255))
    head = bpy.context.active_object
    head.scale = (1.05, 0.55, 0.24)
    head.rotation_euler = (-0.08, 0, 0)
    head.data.materials.append(leather)
    add_bevel(head, 0.012, 2)

    for s in (-1, 1):
        bpy.ops.mesh.primitive_cube_add(size=0.03, location=(s * 0.245, 0.54, 0.02))
        post = bpy.context.active_object
        post.scale = (0.9, 6.2, 0.9)
        post.data.materials.append(chrome)
        bpy.ops.mesh.primitive_cube_add(size=0.055, location=(s * 0.245, 0.64, 0.01))
        pad = bpy.context.active_object
        pad.scale = (1.0, 0.5, 4.5)
        pad.data.materials.append(leather)
        add_bevel(pad, 0.008, 2)

    export_glb("rolling_chair.glb")


def build_lantern_and_sakura():
    # Standing Lantern Lamp
    clear_scene()
    dark_wood = make_mat("LanternWood", (0.17, 0.11, 0.07), roughness=0.55)
    shoji = make_mat("ShojiPaper", (1.0, 0.95, 0.81), roughness=0.45, emission=(1.0, 0.74, 0.35), emission_strength=0.85)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.20, depth=0.05, location=(0, 0.025, 0))
    bpy.context.active_object.data.materials.append(dark_wood)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.03, depth=1.45, location=(0, 0.74, 0))
    bpy.context.active_object.data.materials.append(dark_wood)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.17, depth=0.36, location=(0, 1.55, 0))
    bpy.context.active_object.data.materials.append(shoji)
    bpy.ops.mesh.primitive_cone_add(radius1=0.22, depth=0.08, location=(0, 1.76, 0))
    bpy.context.active_object.data.materials.append(dark_wood)
    export_glb("lantern_lamp.glb")

    # Sakura Cherry Blossom Tree Pot
    clear_scene()
    pot_m = make_mat("SakuraPot", (0.17, 0.19, 0.23), roughness=0.6)
    bark_m = make_mat("SakuraBark", (0.28, 0.17, 0.11), roughness=0.85)
    pink1 = make_mat("SakuraPink1", (1.0, 0.72, 0.84), roughness=0.68)
    pink2 = make_mat("SakuraPink2", (1.0, 0.58, 0.76), roughness=0.68)

    bpy.ops.mesh.primitive_cylinder_add(radius=0.23, depth=0.38, location=(0, 0.19, 0))
    pot = bpy.context.active_object
    pot.data.materials.append(pot_m)
    add_subsurf(pot, 1)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.06, depth=1.05, location=(0, 0.86, 0))
    tr = bpy.context.active_object
    tr.rotation_euler = (0, 0, 0.08)
    tr.data.materials.append(bark_m)
    add_subsurf(tr, 1)
    for bx, by, bz, rz in ((-0.18, 1.32, 0.05, 0.68), (0.20, 1.38, -0.05, -0.62)):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.032, depth=0.56, location=(bx, by, bz))
        br = bpy.context.active_object
        br.rotation_euler = (0, 0, rz)
        br.data.materials.append(bark_m)
    for i, (cx, cy, cz, cr) in enumerate([
        (0, 1.62, 0, 0.25), (-0.32, 1.48, 0.08, 0.21), (0.34, 1.54, -0.06, 0.22),
        (-0.14, 1.72, -0.16, 0.19), (0.16, 1.68, 0.18, 0.18), (0.02, 1.44, 0.22, 0.17),
    ]):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=cr, location=(cx, cy, cz))
        p = bpy.context.active_object
        p.data.materials.append(pink1 if i % 2 == 0 else pink2)
        add_subsurf(p, 1)
    export_glb("sakura_tree.glb")


def build_retro_tech_props():
    specs = [
        ("walkman.glb", (0.13, 0.28, 0.66), (0.14, 0.18, 0.045)),
        ("cd_player.glb", (0.76, 0.78, 0.82), (0.20, 0.035, 0.20)),
        ("game_boy.glb", (0.83, 0.81, 0.75), (0.12, 0.19, 0.04)),
        ("cassette_tape.glb", (0.12, 0.13, 0.15), (0.15, 0.095, 0.024)),
        ("memory_card.glb", (0.15, 0.16, 0.20), (0.09, 0.11, 0.018)),
        ("vcr_tape.glb", (0.09, 0.10, 0.11), (0.22, 0.04, 0.13)),
    ]
    for fname, col, (sx, sy, sz) in specs:
        clear_scene()
        accent = make_mat("RetroAccent", (0.85, 0.93, 0.34), roughness=0.35)
        m = make_mat(fname, col, roughness=0.38, metallic=0.15)
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0))
        obj = bpy.context.active_object
        obj.scale = (sx, sy, sz)
        obj.data.materials.append(m)
        add_bevel(obj, 0.003, 2)
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, sy * 0.1, sz * 0.52))
        det = bpy.context.active_object
        det.scale = (sx * 0.65, sy * 0.45, 0.006)
        det.data.materials.append(accent)
        export_glb(fname)


if __name__ == "__main__":
    build_persian_cat()
    build_white_owl()
    build_action_figures()
    build_rolling_chair()
    build_lantern_and_sakura()
    build_retro_tech_props()
