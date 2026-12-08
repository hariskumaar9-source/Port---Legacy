r"""
Blender 5.3 Python script to generate realistic, upright, Y-up-compatible GLB assets
for Haris-Kumaar-Portfolio.
Blender uses Z-up (X = right, -Y = front/+Z in Three.js, Z = height/+Y in Three.js).
Run with:
  & "G:\Blender\blender.exe" --background --python scripts\generate_blender_assets.py
"""
import os
import math
import random
import bpy

OUT_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "artifacts", "haris-portfolio", "public", "models")
)
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.5, metallic=0.0, emission=None, emission_strength=0.5):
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
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_yup=True, use_selection=False)
    print(f"Exported: {path}")


def build_persian_cat():
    """Upright Fluffy Cream Persian Cat in Blender Z-up, facing -Y (= +Z Three.js)."""
    clear_scene()
    fur = make_mat("PersianFur", (0.98, 0.95, 0.90), roughness=0.72, emission=(0.14, 0.12, 0.10), emission_strength=0.25)
    fluff = make_mat("PersianFluff", (0.94, 0.89, 0.82), roughness=0.78, emission=(0.12, 0.10, 0.08), emission_strength=0.2)
    pink = make_mat("PinkNose", (0.96, 0.58, 0.65), roughness=0.35)
    amber = make_mat("AmberEye", (0.95, 0.62, 0.08), roughness=0.06, emission=(0.35, 0.2, 0.0), emission_strength=0.45)
    pupil = make_mat("Pupil", (0.02, 0.02, 0.03), roughness=0.08)
    glint = make_mat("EyeGlint", (1.0, 1.0, 1.0), roughness=0.05, emission=(1.0, 1.0, 1.0), emission_strength=0.9)

    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.115, location=(0, 0, 0.205))
    torso = bpy.context.active_object
    torso.scale = (0.94, 1.62, 0.90)
    torso.data.materials.append(fur)
    add_subsurf(torso, 2)

    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.132, location=(0, -0.145, 0.235))
    ruff = bpy.context.active_object
    ruff.scale = (1.08, 0.92, 0.86)
    ruff.data.materials.append(fluff)
    add_subsurf(ruff, 2)

    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.122, location=(0, -0.225, 0.305))
    head = bpy.context.active_object
    head.scale = (1.14, 0.92, 0.95)
    head.data.materials.append(fur)
    add_subsurf(head, 2)

    for s in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.05, location=(s * 0.048, -0.285, 0.282))
        cheek = bpy.context.active_object
        cheek.data.materials.append(fluff)
        add_subsurf(cheek, 1)

        bpy.ops.mesh.primitive_cone_add(radius1=0.042, depth=0.072, location=(s * 0.082, -0.205, 0.398))
        ear = bpy.context.active_object
        ear.rotation_euler = (0, s * 0.28, 0)
        ear.data.materials.append(fluff)
        add_subsurf(ear, 1)

        bpy.ops.mesh.primitive_cone_add(radius1=0.022, depth=0.048, location=(s * 0.082, -0.215, 0.392))
        in_ear = bpy.context.active_object
        in_ear.rotation_euler = (0, s * 0.28, 0)
        in_ear.data.materials.append(pink)

        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.019, location=(s * 0.046, -0.322, 0.322))
        bpy.context.active_object.data.materials.append(amber)

        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.010, location=(s * 0.046, -0.337, 0.322))
        bpy.context.active_object.data.materials.append(pupil)

        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.004, location=(s * 0.041, -0.343, 0.328))
        bpy.context.active_object.data.materials.append(glint)

    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.015, location=(0, -0.342, 0.292))
    bpy.context.active_object.data.materials.append(pink)

    # Parentable rig nodes so Three.js animates legs, tail, and head cleanly
    for name, lx, ly in (("CatLegFL", -0.068, -0.125), ("CatLegFR", 0.068, -0.125), ("CatLegBL", -0.068, 0.125), ("CatLegBR", 0.068, 0.125)):
        pivot = bpy.data.objects.new(name, None)
        pivot.location = (lx, ly, 0.145)
        bpy.context.collection.objects.link(pivot)

        bpy.ops.mesh.primitive_cylinder_add(radius=0.032, depth=0.145, location=(lx, ly, 0.082))
        leg = bpy.context.active_object
        leg.data.materials.append(fur)
        add_subsurf(leg, 1)
        leg.parent = pivot
        leg.matrix_parent_inverse = pivot.matrix_world.inverted()

        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.036, location=(lx, ly - 0.012, 0.022))
        paw = bpy.context.active_object
        paw.scale = (1.0, 1.2, 0.65)
        paw.data.materials.append(fluff)
        add_subsurf(paw, 1)
        paw.parent = pivot
        paw.matrix_parent_inverse = pivot.matrix_world.inverted()

    # Smooth continuous multi-segment fluffy tail arching gracefully at +Y
    tail_pivot = bpy.data.objects.new("CatTail", None)
    tail_pivot.location = (0, 0.17, 0.22)
    bpy.context.collection.objects.link(tail_pivot)
    for ty, tz, r in [(0.17, 0.21, 0.042), (0.20, 0.25, 0.045), (0.23, 0.30, 0.046), (0.25, 0.35, 0.044), (0.24, 0.40, 0.040), (0.22, 0.44, 0.032)]:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(0, ty, tz))
        seg = bpy.context.active_object
        seg.data.materials.append(fluff)
        add_subsurf(seg, 1)
        seg.parent = tail_pivot
        seg.matrix_parent_inverse = tail_pivot.matrix_world.inverted()

    # Whisker muzzle pads & brow tufts for realistic Persian face
    for s in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.026, location=(s * 0.022, -0.325, 0.285))
        muz = bpy.context.active_object
        muz.data.materials.append(fur)
        add_subsurf(muz, 1)

    export_glb("persian_cat.glb")


def build_white_owl():
    """Upright Bright Snowy White Owl in Blender Z-up, standing at Z=0, facing -Y (= +Z Three.js)."""
    clear_scene()
    white = make_mat("OwlWhite", (0.99, 0.99, 1.0), roughness=0.62, emission=(0.22, 0.22, 0.24), emission_strength=0.32)
    shade = make_mat("OwlShade", (0.88, 0.90, 0.94), roughness=0.68, emission=(0.14, 0.15, 0.18), emission_strength=0.22)
    amber = make_mat("OwlAmber", (1.0, 0.68, 0.08), roughness=0.08, emission=(0.55, 0.35, 0.0), emission_strength=0.6)
    pupil = make_mat("OwlPupil", (0.02, 0.02, 0.03), roughness=0.08)
    glint = make_mat("OwlGlint", (1.0, 1.0, 1.0), roughness=0.05, emission=(1.0, 1.0, 1.0), emission_strength=0.9)
    beak_mat = make_mat("OwlBeak", (0.20, 0.22, 0.26), roughness=0.35)
    talon_m = make_mat("OwlTalon", (0.30, 0.31, 0.35), roughness=0.45)

    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.142, location=(0, 0, 0.175))
    body = bpy.context.active_object
    body.scale = (0.95, 0.88, 1.25)
    body.data.materials.append(white)
    add_subsurf(body, 2)

    owl_head_pivot = bpy.data.objects.new("OwlHead", None)
    owl_head_pivot.location = (0, -0.01, 0.35)
    bpy.context.collection.objects.link(owl_head_pivot)

    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.105, location=(0, -0.01, 0.355))
    head = bpy.context.active_object
    head.scale = (1.06, 0.96, 0.96)
    head.data.materials.append(white)
    add_subsurf(head, 2)
    head.parent = owl_head_pivot
    head.matrix_parent_inverse = owl_head_pivot.matrix_world.inverted()

    bpy.ops.mesh.primitive_cone_add(radius1=0.065, depth=0.16, location=(0, 0.10, 0.04))
    tail = bpy.context.active_object
    tail.scale = (1.15, 0.35, 1.0)
    tail.rotation_euler = (math.pi - 0.35, 0, 0)
    tail.data.materials.append(shade)
    add_subsurf(tail, 1)

    for s, wname in ((-1, "OwlWingL"), (1, "OwlWingR")):
        # Hinged shoulder wing pivot so Three.js flaps wings realistically
        wing_pivot = bpy.data.objects.new(wname, None)
        wing_pivot.location = (s * 0.105, 0.0, 0.24)
        bpy.context.collection.objects.link(wing_pivot)

        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.095, location=(s * 0.132, 0.01, 0.175))
        wing = bpy.context.active_object
        wing.scale = (0.36, 0.78, 1.22)
        wing.data.materials.append(shade)
        add_subsurf(wing, 2)
        wing.parent = wing_pivot
        wing.matrix_parent_inverse = wing_pivot.matrix_world.inverted()

        bpy.ops.mesh.primitive_cone_add(radius1=0.048, depth=0.14, location=(s * 0.142, 0.035, 0.085))
        wing_tip = bpy.context.active_object
        wing_tip.scale = (0.35, 0.8, 1.0)
        wing_tip.rotation_euler = (math.pi - 0.18, s * -0.15, 0)
        wing_tip.data.materials.append(white)
        add_subsurf(wing_tip, 1)
        wing_tip.parent = wing_pivot
        wing_tip.matrix_parent_inverse = wing_pivot.matrix_world.inverted()

        # Facial feather disc around eye
        bpy.ops.mesh.primitive_cylinder_add(radius=0.040, depth=0.014, location=(s * 0.040, -0.092, 0.368))
        disc = bpy.context.active_object
        disc.rotation_euler = (math.pi / 2, 0, s * -0.18)
        disc.data.materials.append(shade)
        disc.parent = owl_head_pivot
        disc.matrix_parent_inverse = owl_head_pivot.matrix_world.inverted()

        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.022, location=(s * 0.042, -0.098, 0.37))
        e1 = bpy.context.active_object
        e1.data.materials.append(amber)
        e1.parent = owl_head_pivot
        e1.matrix_parent_inverse = owl_head_pivot.matrix_world.inverted()

        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.011, location=(s * 0.042, -0.114, 0.37))
        e2 = bpy.context.active_object
        e2.data.materials.append(pupil)
        e2.parent = owl_head_pivot
        e2.matrix_parent_inverse = owl_head_pivot.matrix_world.inverted()

        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0045, location=(s * 0.037, -0.120, 0.376))
        e3 = bpy.context.active_object
        e3.data.materials.append(glint)
        e3.parent = owl_head_pivot
        e3.matrix_parent_inverse = owl_head_pivot.matrix_world.inverted()

        bpy.ops.mesh.primitive_cone_add(radius1=0.024, depth=0.06, location=(s * 0.068, 0, 0.445))
        tuft = bpy.context.active_object
        tuft.rotation_euler = (0, s * 0.4, 0)
        tuft.data.materials.append(shade)
        add_subsurf(tuft, 1)
        tuft.parent = owl_head_pivot
        tuft.matrix_parent_inverse = owl_head_pivot.matrix_world.inverted()

        # 3-toed talon gripping the perch bar
        for t in (-1, 0, 1):
            bpy.ops.mesh.primitive_cylinder_add(radius=0.007, depth=0.038, location=(s * 0.052 + t * 0.014, -0.018, 0.008))
            toe = bpy.context.active_object
            toe.rotation_euler = (math.pi / 2 + 0.3, 0, t * 0.2)
            toe.data.materials.append(talon_m)

    bpy.ops.mesh.primitive_cone_add(radius1=0.016, depth=0.044, location=(0, -0.112, 0.345))
    beak = bpy.context.active_object
    beak.rotation_euler = (math.pi / 2 + 0.35, 0, 0)
    beak.data.materials.append(beak_mat)
    beak.parent = owl_head_pivot
    beak.matrix_parent_inverse = owl_head_pivot.matrix_world.inverted()
    export_glb("white_owl.glb")


def build_action_figures():
    """Collector-grade upright action figures in Blender Z-up, standing on Z=0, facing -Y (+Z Three.js)."""
    # 1. BATMAN (Collector-Grade Armor, Belt Pouches, Gauntlet Fins, Cape & Cowl)
    clear_scene()
    armor = make_mat("BatArmor", (0.17, 0.19, 0.24), roughness=0.34, metallic=0.40)
    undersuit = make_mat("BatUndersuit", (0.11, 0.12, 0.15), roughness=0.55)
    cape_m = make_mat("BatCape", (0.06, 0.07, 0.09), roughness=0.68)
    gold = make_mat("BatGold", (0.96, 0.75, 0.12), roughness=0.22, metallic=0.70)
    skin = make_mat("BatSkin", (0.88, 0.72, 0.61), roughness=0.52)
    white_eye = make_mat("BatEye", (0.98, 0.99, 1.0), roughness=0.15, emission=(0.9, 0.95, 1.0), emission_strength=0.9)

    bpy.ops.mesh.primitive_cylinder_add(radius=0.092, depth=0.016, location=(0, 0, 0.008))
    bpy.context.active_object.data.materials.append(armor)

    # Torso + sculpted pecs + ab plates
    bpy.ops.mesh.primitive_cylinder_add(radius=0.050, depth=0.115, location=(0, 0, 0.195))
    chest = bpy.context.active_object
    chest.scale = (1.12, 0.70, 1.0)
    chest.data.materials.append(undersuit)
    add_subsurf(chest, 2)

    for s in (-1, 1):
        bpy.ops.mesh.primitive_cube_add(size=0.036, location=(s * 0.024, -0.028, 0.215))
        pec = bpy.context.active_object
        pec.scale = (1.1, 0.45, 0.85)
        pec.data.materials.append(armor)
        add_bevel(pec, 0.003, 2)

    for row in range(3):
        bpy.ops.mesh.primitive_cube_add(size=0.022, location=(0, -0.030, 0.152 + row * 0.018))
        ab = bpy.context.active_object
        ab.scale = (1.9, 0.45, 0.65)
        ab.data.materials.append(armor)

    # Utility belt + 5 pouches + gold bat emblem
    bpy.ops.mesh.primitive_cylinder_add(radius=0.044, depth=0.018, location=(0, 0, 0.136))
    bpy.context.active_object.data.materials.append(gold)
    for p_ang in (-0.9, -0.45, 0, 0.45, 0.9):
        bpy.ops.mesh.primitive_cube_add(size=0.014, location=(math.sin(p_ang) * 0.045, -math.cos(p_ang) * 0.034, 0.136))
        pouch = bpy.context.active_object
        pouch.scale = (1.0, 0.7, 1.2)
        pouch.rotation_euler = (0, 0, p_ang)
        pouch.data.materials.append(gold)
    bpy.ops.mesh.primitive_cube_add(size=0.012, location=(0, -0.038, 0.214))
    emblem = bpy.context.active_object
    emblem.scale = (3.4, 0.4, 1.3)
    emblem.data.materials.append(gold)

    # Draped cape + shoulder mantle
    bpy.ops.mesh.primitive_cube_add(size=0.032, location=(0, 0.036, 0.142))
    cape = bpy.context.active_object
    cape.scale = (3.9, 0.30, 6.5)
    cape.rotation_euler = (-0.13, 0, 0)
    cape.data.materials.append(cape_m)
    add_bevel(cape, 0.004, 2)

    # Cowl, sharp bat ears, glowing eyes, sculpted jaw
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.039, location=(0, 0, 0.282))
    cowl = bpy.context.active_object
    cowl.data.materials.append(armor)
    add_subsurf(cowl, 2)
    bpy.ops.mesh.primitive_cube_add(size=0.028, location=(0, -0.022, 0.264))
    jaw = bpy.context.active_object
    jaw.scale = (1.2, 0.9, 0.8)
    jaw.data.materials.append(skin)

    for s in (-1, 1):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.019, depth=0.115, location=(s * 0.027, 0, 0.075))
        leg = bpy.context.active_object
        leg.data.materials.append(armor)
        add_subsurf(leg, 1)
        bpy.ops.mesh.primitive_cube_add(size=0.022, location=(s * 0.027, -0.019, 0.082))
        knee = bpy.context.active_object
        knee.scale = (1.0, 0.6, 1.1)
        knee.data.materials.append(armor)
        bpy.ops.mesh.primitive_cube_add(size=0.028, location=(s * 0.027, -0.010, 0.022))
        boot = bpy.context.active_object
        boot.scale = (1.05, 1.5, 0.6)
        boot.data.materials.append(cape_m)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.016, depth=0.098, location=(s * 0.065, -0.005, 0.19))
        arm = bpy.context.active_object
        arm.rotation_euler = (0, s * -0.16, 0)
        arm.data.materials.append(armor)
        add_subsurf(arm, 1)
        for f_i in range(3):
            bpy.ops.mesh.primitive_cone_add(radius1=0.004, depth=0.018, location=(s * 0.082, 0.008, 0.155 + f_i * 0.014))
            fin = bpy.context.active_object
            fin.rotation_euler = (0, s * 1.1, 0)
            fin.data.materials.append(armor)
        bpy.ops.mesh.primitive_cone_add(radius1=0.009, depth=0.046, location=(s * 0.025, 0, 0.326))
        bpy.context.active_object.data.materials.append(armor)
        bpy.ops.mesh.primitive_cube_add(size=0.01, location=(s * 0.014, -0.035, 0.286))
        eye = bpy.context.active_object
        eye.scale = (1.2, 0.5, 0.5)
        eye.data.materials.append(white_eye)
    export_glb("batman.glb")

    # 2. ITACHI UCHIHA (Open-Front Akatsuki Cloak, Multi-Lobe Red Clouds, Sling Arm, Hair & Sharingan)
    clear_scene()
    cloak_m = make_mat("AkatsukiCloak", (0.09, 0.09, 0.11), roughness=0.48)
    red_m = make_mat("AkatsukiRed", (0.92, 0.12, 0.15), roughness=0.30, emission=(0.65, 0.06, 0.06), emission_strength=0.6)
    lining_m = make_mat("AkatsukiLining", (0.58, 0.08, 0.10), roughness=0.52)
    skin_m = make_mat("ItachiSkin", (0.93, 0.82, 0.74), roughness=0.50)
    hair_m = make_mat("ItachiHair", (0.04, 0.04, 0.06), roughness=0.58)
    metal_m = make_mat("Headband", (0.78, 0.82, 0.88), roughness=0.18, metallic=0.88)
    cloth_m = make_mat("HeadbandCloth", (0.10, 0.14, 0.24), roughness=0.62)
    white_wrap = make_mat("AnkleWrap", (0.90, 0.90, 0.92), roughness=0.65)

    bpy.ops.mesh.primitive_cylinder_add(radius=0.092, depth=0.016, location=(0, 0, 0.008))
    bpy.context.active_object.data.materials.append(cloak_m)

    for s in (-1, 1):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.015, depth=0.095, location=(s * 0.022, 0, 0.068))
        bpy.context.active_object.data.materials.append(cloth_m)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.016, depth=0.025, location=(s * 0.022, 0, 0.036))
        bpy.context.active_object.data.materials.append(white_wrap)
        bpy.ops.mesh.primitive_cube_add(size=0.026, location=(s * 0.022, -0.008, 0.020))
        sandal = bpy.context.active_object
        sandal.scale = (1.0, 1.45, 0.45)
        sandal.data.materials.append(cloak_m)

    # Inner dark tunic + mesh collar
    bpy.ops.mesh.primitive_cylinder_add(radius=0.034, depth=0.14, location=(0, 0, 0.175))
    tunic = bpy.context.active_object
    tunic.scale = (1.0, 0.72, 1.0)
    tunic.data.materials.append(hair_m)

    # Akatsuki Coat (open front + 2 beveled lapels + wide flared sleeves + high red-lined collar)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.056, depth=0.19, location=(0, 0.014, 0.145))
    back_coat = bpy.context.active_object
    back_coat.scale = (1.06, 0.65, 1.0)
    back_coat.data.materials.append(cloak_m)
    add_subsurf(back_coat, 1)

    for s in (-1, 1):
        bpy.ops.mesh.primitive_cube_add(size=0.042, location=(s * 0.026, -0.024, 0.148))
        lapel = bpy.context.active_object
        lapel.scale = (0.95, 0.30, 4.1)
        lapel.rotation_euler = (0, s * -0.06, 0)
        lapel.data.materials.append(cloak_m)
        add_bevel(lapel, 0.003, 2)

        # Wide flared Akatsuki sleeves (left arm tucked forward across chest)
        bpy.ops.mesh.primitive_cone_add(radius1=0.028, radius2=0.019, depth=0.095, location=(s * 0.056, -0.014 if s > 0 else -0.024, 0.185))
        sleeve = bpy.context.active_object
        sleeve.rotation_euler = (0.45 if s < 0 else 0.25, s * -0.32, 0)
        sleeve.data.materials.append(cloak_m)
        add_subsurf(sleeve, 1)

    # Multi-lobe red Akatsuki clouds (each cloud has 3 overlapping lobes!)
    for cx, cy, cz in ((-0.028, -0.031, 0.115), (0.028, -0.031, 0.165), (-0.024, -0.031, 0.195), (0.042, 0.018, 0.11)):
        for ox, oz, r in ((0, 0, 0.009), (-0.008, -0.003, 0.0065), (0.008, -0.002, 0.0065)):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(cx + ox, cy, cz + oz))
            cl = bpy.context.active_object
            cl.scale = (1.2, 0.3, 0.85)
            cl.data.materials.append(red_m)

    bpy.ops.mesh.primitive_cylinder_add(radius=0.050, depth=0.046, location=(0, 0.004, 0.252))
    collar = bpy.context.active_object
    collar.data.materials.append(cloak_m)
    add_subsurf(collar, 1)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.046, depth=0.044, location=(0, 0.004, 0.253))
    bpy.context.active_object.data.materials.append(lining_m)

    # Sculpted Head, Konoha Headband Plate, Ponytail, Framing Hair & Sharingan
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.037, location=(0, -0.004, 0.285))
    head = bpy.context.active_object
    head.data.materials.append(skin_m)
    add_subsurf(head, 2)

    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.040, location=(0, 0.006, 0.296))
    hair = bpy.context.active_object
    hair.data.materials.append(hair_m)
    add_subsurf(hair, 1)

    bpy.ops.mesh.primitive_cone_add(radius1=0.022, radius2=0.006, depth=0.088, location=(0, 0.038, 0.265))
    ponytail = bpy.context.active_object
    ponytail.rotation_euler = (-0.55, 0, 0)
    ponytail.data.materials.append(hair_m)
    add_subsurf(ponytail, 1)

    bpy.ops.mesh.primitive_cylinder_add(radius=0.039, depth=0.015, location=(0, -0.002, 0.300))
    bpy.context.active_object.data.materials.append(cloth_m)
    bpy.ops.mesh.primitive_cube_add(size=0.016, location=(0, -0.040, 0.300))
    plate = bpy.context.active_object
    plate.scale = (2.1, 0.3, 0.85)
    plate.data.materials.append(metal_m)

    for s in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0052, location=(s * 0.013, -0.039, 0.285))
        bpy.context.active_object.data.materials.append(red_m)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.0065, depth=0.056, location=(s * 0.026, -0.024, 0.266))
        bpy.context.active_object.data.materials.append(hair_m)
    export_glb("itachi.glb")

    # 3. OPTIMUS PRIME (Prime-Grade Chest Windshields, Grille Abs, Knee Guards, Smokestacks & Helmet)
    clear_scene()
    m_red = make_mat("OptRed", (0.84, 0.12, 0.16), roughness=0.25, metallic=0.48)
    m_blue = make_mat("OptBlue", (0.12, 0.30, 0.70), roughness=0.28, metallic=0.48)
    m_silv = make_mat("OptSilver", (0.88, 0.90, 0.94), roughness=0.18, metallic=0.85)
    m_gold = make_mat("OptGold", (0.95, 0.76, 0.18), roughness=0.3, metallic=0.65)
    m_optic = make_mat("OptBlueEye", (0.28, 0.82, 1.0), roughness=0.08, emission=(0.25, 0.78, 1.0), emission_strength=0.95)

    bpy.ops.mesh.primitive_cylinder_add(radius=0.092, depth=0.016, location=(0, 0, 0.008))
    bpy.context.active_object.data.materials.append(m_blue)

    bpy.ops.mesh.primitive_cube_add(size=0.082, location=(0, 0, 0.216))
    chest = bpy.context.active_object
    chest.scale = (1.32, 0.82, 1.0)
    chest.data.materials.append(m_red)
    add_bevel(chest, 0.004, 2)

    # Silver truck grille abs + horizontal bars + waist bumper
    bpy.ops.mesh.primitive_cube_add(size=0.05, location=(0, 0, 0.155))
    abs_m = bpy.context.active_object
    abs_m.scale = (1.35, 0.90, 0.95)
    abs_m.data.materials.append(m_silv)
    bpy.ops.mesh.primitive_cube_add(size=0.036, location=(0, -0.005, 0.124))
    pelvis = bpy.context.active_object
    pelvis.scale = (2.1, 1.2, 0.55)
    pelvis.data.materials.append(m_red)
    bpy.ops.mesh.primitive_cube_add(size=0.014, location=(0, -0.028, 0.124))
    bpy.context.active_object.data.materials.append(m_gold)

    # Helmet, crest fin, ear antennae, glowing optics & silver faceplate
    bpy.ops.mesh.primitive_cube_add(size=0.052, location=(0, 0, 0.294))
    head = bpy.context.active_object
    head.data.materials.append(m_blue)
    add_bevel(head, 0.004, 2)
    bpy.ops.mesh.primitive_cube_add(size=0.014, location=(0, -0.004, 0.324))
    crest = bpy.context.active_object
    crest.scale = (0.7, 2.2, 0.9)
    crest.data.materials.append(m_silv)
    bpy.ops.mesh.primitive_cube_add(size=0.032, location=(0, -0.023, 0.283))
    fp = bpy.context.active_object
    fp.scale = (1.1, 0.4, 0.8)
    fp.data.materials.append(m_silv)

    for s in (-1, 1):
        bpy.ops.mesh.primitive_cube_add(size=0.04, location=(s * 0.029, 0, 0.072))
        leg = bpy.context.active_object
        leg.scale = (0.95, 1.15, 2.7)
        leg.data.materials.append(m_blue)
        bpy.ops.mesh.primitive_cube_add(size=0.022, location=(s * 0.029, -0.024, 0.095))
        knee = bpy.context.active_object
        knee.scale = (1.1, 0.45, 1.1)
        knee.data.materials.append(m_silv)
        bpy.ops.mesh.primitive_cube_add(size=0.03, location=(s * 0.029, -0.012, 0.020))
        foot = bpy.context.active_object
        foot.scale = (1.25, 1.65, 0.55)
        foot.data.materials.append(m_blue)
        bpy.ops.mesh.primitive_cube_add(size=0.036, location=(s * 0.074, -0.004, 0.195))
        arm = bpy.context.active_object
        arm.scale = (0.95, 1.0, 2.5)
        arm.data.materials.append(m_red)
        bpy.ops.mesh.primitive_cube_add(size=0.036, location=(s * 0.025, -0.034, 0.224))
        pane = bpy.context.active_object
        pane.scale = (1.15, 0.22, 0.92)
        pane.data.materials.append(m_optic)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.0055, depth=0.105, location=(s * 0.092, 0.012, 0.248))
        bpy.context.active_object.data.materials.append(m_silv)
        bpy.ops.mesh.primitive_cone_add(radius1=0.005, depth=0.038, location=(s * 0.028, 0, 0.312))
        bpy.context.active_object.data.materials.append(m_blue)
        bpy.ops.mesh.primitive_cube_add(size=0.011, location=(s * 0.012, -0.025, 0.300))
        bpy.context.active_object.data.materials.append(m_optic)
    export_glb("optimus.glb")


def build_rolling_chair():
    """Sleek upright 5-star ergonomic studio chair in Blender Z-up, facing -Y (= +Z Three.js)."""
    clear_scene()
    chrome = make_mat("ChairChrome", (0.83, 0.85, 0.88), roughness=0.18, metallic=0.88)
    leather = make_mat("ChairLeather", (0.14, 0.15, 0.18), roughness=0.45, metallic=0.05)
    wheel_m = make_mat("ChairWheel", (0.07, 0.08, 0.09), roughness=0.6)

    for i in range(5):
        ang = (i / 5) * math.pi * 2
        bpy.ops.mesh.primitive_cube_add(size=0.03, location=(math.sin(ang) * 0.14, math.cos(ang) * 0.14, 0.065))
        arm = bpy.context.active_object
        arm.scale = (1.1, 9.0, 0.7)
        arm.rotation_euler = (-0.08, 0, -ang)
        arm.data.materials.append(chrome)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.024, depth=0.022, location=(math.sin(ang) * 0.27, math.cos(ang) * 0.27, 0.026))
        c = bpy.context.active_object
        c.rotation_euler = (0, math.pi / 2, 0)
        c.data.materials.append(wheel_m)

    bpy.ops.mesh.primitive_cylinder_add(radius=0.03, depth=0.36, location=(0, 0, 0.25))
    bpy.context.active_object.data.materials.append(chrome)

    bpy.ops.mesh.primitive_cube_add(size=0.44, location=(0, 0, 0.45))
    seat = bpy.context.active_object
    seat.scale = (1.05, 1.02, 0.17)
    seat.data.materials.append(leather)
    add_bevel(seat, 0.015, 3)

    # Spine & Neck stem
    bpy.ops.mesh.primitive_cube_add(size=0.05, location=(0, 0.23, 0.72))
    stem = bpy.context.active_object
    stem.scale = (1.2, 0.5, 11.5)
    stem.rotation_euler = (-0.1, 0, 0)
    stem.data.materials.append(chrome)

    bpy.ops.mesh.primitive_cube_add(size=0.42, location=(0, 0.21, 0.78))
    back = bpy.context.active_object
    back.scale = (1.0, 0.15, 1.15)
    back.rotation_euler = (-0.12, 0, 0)
    back.data.materials.append(leather)
    add_bevel(back, 0.015, 3)

    bpy.ops.mesh.primitive_cube_add(size=0.22, location=(0, 0.245, 1.10))
    head = bpy.context.active_object
    head.scale = (1.05, 0.24, 0.52)
    head.rotation_euler = (-0.08, 0, 0)
    head.data.materials.append(leather)
    add_bevel(head, 0.012, 2)

    for s in (-1, 1):
        bpy.ops.mesh.primitive_cube_add(size=0.03, location=(s * 0.245, -0.02, 0.54))
        post = bpy.context.active_object
        post.scale = (0.9, 0.9, 6.2)
        post.data.materials.append(chrome)
        bpy.ops.mesh.primitive_cube_add(size=0.055, location=(s * 0.245, -0.01, 0.64))
        pad = bpy.context.active_object
        pad.scale = (1.0, 4.5, 0.5)
        pad.data.materials.append(leather)
        add_bevel(pad, 0.008, 2)

    export_glb("rolling_chair.glb")


def build_lantern_and_sakura():
    """Upright Standing Lantern Lamp + Luminous Pink Sakura Tree in Blender Z-up."""
    clear_scene()
    dark_wood = make_mat("LanternWood", (0.17, 0.11, 0.07), roughness=0.55)
    shoji = make_mat("ShojiPaper", (1.0, 0.95, 0.81), roughness=0.4, emission=(1.0, 0.74, 0.35), emission_strength=1.1)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.20, depth=0.05, location=(0, 0, 0.025))
    bpy.context.active_object.data.materials.append(dark_wood)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.03, depth=1.45, location=(0, 0, 0.74))
    bpy.context.active_object.data.materials.append(dark_wood)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.17, depth=0.36, location=(0, 0, 1.55))
    bpy.context.active_object.data.materials.append(shoji)
    bpy.ops.mesh.primitive_cone_add(radius1=0.22, depth=0.08, location=(0, 0, 1.76))
    bpy.context.active_object.data.materials.append(dark_wood)
    export_glb("lantern_lamp.glb")

    clear_scene()
    random.seed(42)
    pot_m = make_mat("SakuraPot", (0.22, 0.24, 0.30), roughness=0.5)
    soil_m = make_mat("SakuraSoil", (0.16, 0.11, 0.08), roughness=0.92)
    bark_m = make_mat("SakuraBark", (0.28, 0.16, 0.10), roughness=0.82)
    blossom_mats = [
        make_mat("SakuraBlossomLight", (1.0, 0.82, 0.91), roughness=0.55, emission=(0.45, 0.22, 0.32), emission_strength=0.35),
        make_mat("SakuraBlossomMid", (1.0, 0.68, 0.83), roughness=0.55, emission=(0.42, 0.16, 0.28), emission_strength=0.35),
        make_mat("SakuraBlossomDeep", (0.99, 0.54, 0.74), roughness=0.58, emission=(0.38, 0.12, 0.24), emission_strength=0.32),
        make_mat("SakuraBlossomWhite", (1.0, 0.92, 0.96), roughness=0.52, emission=(0.48, 0.30, 0.38), emission_strength=0.35),
    ]

    bpy.ops.mesh.primitive_cone_add(radius1=0.17, radius2=0.24, depth=0.36, location=(0, 0, 0.18))
    pot = bpy.context.active_object
    pot.data.materials.append(pot_m)
    add_subsurf(pot, 1)

    bpy.ops.mesh.primitive_cylinder_add(radius=0.22, depth=0.03, location=(0, 0, 0.35))
    bpy.context.active_object.data.materials.append(soil_m)

    bpy.ops.mesh.primitive_cone_add(radius1=0.068, radius2=0.036, depth=0.95, location=(0, 0, 0.82))
    tr = bpy.context.active_object
    tr.rotation_euler = (0.04, 0.08, 0)
    tr.data.materials.append(bark_m)
    add_subsurf(tr, 1)

    branch_specs = [
        ((-0.18, -0.05, 1.30), (0.18, -0.58, 0), 0.56, 0.028),
        ((0.20, 0.06, 1.36), (-0.15, 0.55, 0), 0.54, 0.026),
        ((-0.05, 0.20, 1.40), (-0.52, -0.15, 0), 0.48, 0.022),
        ((0.08, -0.18, 1.42), (0.48, 0.22, 0), 0.46, 0.022),
    ]
    canopy_centers = [(0.0, 0.0, 1.62), (-0.32, -0.10, 1.50), (0.34, 0.12, 1.56), (-0.10, 0.32, 1.58), (0.14, -0.30, 1.58)]
    for loc, rot, length, rad in branch_specs:
        bpy.ops.mesh.primitive_cone_add(radius1=rad, radius2=rad * 0.45, depth=length, location=loc)
        br = bpy.context.active_object
        br.rotation_euler = rot
        br.data.materials.append(bark_m)

    for idx in range(64):
        cx, cy, cz = canopy_centers[idx % len(canopy_centers)]
        ox = cx + random.uniform(-0.24, 0.24)
        oy = cy + random.uniform(-0.24, 0.24)
        oz = cz + random.uniform(-0.14, 0.20)
        r = random.uniform(0.042, 0.085)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r, location=(ox, oy, oz))
        p = bpy.context.active_object
        p.scale = (random.uniform(0.85, 1.25), random.uniform(0.85, 1.25), random.uniform(0.65, 1.0))
        p.data.materials.append(blossom_mats[idx % len(blossom_mats)])
        add_subsurf(p, 1)

    export_glb("sakura_tree.glb")


def build_retro_tech_props():
    """Upright retro tech props in Blender Z-up, facing -Y (= +Z Three.js)."""
    specs = [
        ("walkman.glb", (0.13, 0.28, 0.66), (0.14, 0.045, 0.18)),
        ("cd_player.glb", (0.76, 0.78, 0.82), (0.20, 0.20, 0.035)),
        ("game_boy.glb", (0.83, 0.81, 0.75), (0.12, 0.04, 0.19)),
        ("cassette_tape.glb", (0.12, 0.13, 0.15), (0.15, 0.024, 0.095)),
        ("memory_card.glb", (0.15, 0.16, 0.20), (0.09, 0.018, 0.11)),
        ("vcr_tape.glb", (0.09, 0.10, 0.11), (0.22, 0.13, 0.04)),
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
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -sy * 0.52, sz * 0.1))
        det = bpy.context.active_object
        det.scale = (sx * 0.65, 0.006, sy * 0.45 if sy > sz else sz * 0.45)
        det.data.materials.append(accent)
        export_glb(fname)


def build_cushion_sofa():
    """Plush 3D Cushion Sofa with throw pillows in Blender Z-up, facing -Y (= +Z Three.js)."""
    clear_scene()
    wood = make_mat("SofaWood", (0.24, 0.14, 0.08), roughness=0.52)
    fabric = make_mat("SofaFabric", (0.18, 0.21, 0.26), roughness=0.82)
    cushion_m = make_mat("SofaCushion", (0.22, 0.25, 0.31), roughness=0.78)
    pillow1 = make_mat("PillowMustard", (0.85, 0.90, 0.32), roughness=0.72)
    pillow2 = make_mat("PillowTerracotta", (0.84, 0.40, 0.25), roughness=0.72)

    # 4 tapered wooden legs
    for lx in (-0.82, 0.82):
        for ly in (-0.34, 0.34):
            bpy.ops.mesh.primitive_cone_add(radius1=0.022, radius2=0.032, depth=0.14, location=(lx, ly, 0.07))
            leg = bpy.context.active_object
            leg.data.materials.append(wood)

    # Wooden plinth base
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0.17))
    plinth = bpy.context.active_object
    plinth.scale = (1.82, 0.84, 0.07)
    plinth.data.materials.append(wood)
    add_bevel(plinth, 0.008, 2)

    # Main backrest frame
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0.34, 0.48))
    back_frame = bpy.context.active_object
    back_frame.scale = (1.82, 0.18, 0.56)
    back_frame.data.materials.append(fabric)
    add_bevel(back_frame, 0.025, 3)

    # Left & Right plush rounded armrests
    for s in (-1, 1):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(s * 0.84, -0.02, 0.40))
        arm = bpy.context.active_object
        arm.scale = (0.16, 0.82, 0.40)
        arm.data.materials.append(fabric)
        add_bevel(arm, 0.035, 3)

    # 2 Plush Seat Cushions + 2 Plush Back Cushions
    for s in (-1, 1):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(s * 0.37, -0.04, 0.28))
        seat_c = bpy.context.active_object
        seat_c.scale = (0.72, 0.72, 0.15)
        seat_c.data.materials.append(cushion_m)
        add_bevel(seat_c, 0.032, 3)
        add_subsurf(seat_c, 1)

        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(s * 0.37, 0.22, 0.50))
        back_c = bpy.context.active_object
        back_c.scale = (0.72, 0.16, 0.38)
        back_c.rotation_euler = (0.16, 0, 0)
        back_c.data.materials.append(cushion_m)
        add_bevel(back_c, 0.030, 3)
        add_subsurf(back_c, 1)

    # 2 Cozy Throw Pillows
    for loc, rot, mat in (
        ((-0.58, 0.12, 0.44), (0.28, -0.25, 0.35), pillow1),
        ((0.58, 0.12, 0.44), (0.28, 0.25, -0.35), pillow2),
    ):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.14, location=loc)
        pil = bpy.context.active_object
        pil.scale = (1.1, 0.45, 1.1)
        pil.rotation_euler = rot
        pil.data.materials.append(mat)
        add_subsurf(pil, 2)

    export_glb("cushion_sofa.glb")


def build_studio_bed():
    """Cozy 3D Studio Bed with headboard, mattress, duvet, throw & pillows in Blender Z-up, facing -Y (+Z Three.js)."""
    clear_scene()
    wood = make_mat("BedWood", (0.28, 0.16, 0.09), roughness=0.50)
    mattress_m = make_mat("BedMattress", (0.95, 0.93, 0.89), roughness=0.78)
    duvet_m = make_mat("BedDuvet", (0.17, 0.21, 0.27), roughness=0.82)
    throw_m = make_mat("BedThrow", (0.85, 0.90, 0.34), roughness=0.74)
    pillow_m = make_mat("BedPillow", (0.98, 0.97, 0.94), roughness=0.75)

    # 4 wooden legs
    for lx in (-0.62, 0.62):
        for ly in (-0.90, 0.90):
            bpy.ops.mesh.primitive_cylinder_add(radius=0.032, depth=0.18, location=(lx, ly, 0.09))
            bpy.context.active_object.data.materials.append(wood)

    # Wooden bed frame + headboard at +Y (against wall)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0.22))
    frame = bpy.context.active_object
    frame.scale = (1.36, 1.94, 0.10)
    frame.data.materials.append(wood)
    add_bevel(frame, 0.008, 2)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0.93, 0.54))
    headboard = bpy.context.active_object
    headboard.scale = (1.38, 0.08, 0.72)
    headboard.data.materials.append(wood)
    add_bevel(headboard, 0.010, 2)

    # Plush mattress
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.02, 0.36))
    mattress = bpy.context.active_object
    mattress.scale = (1.28, 1.82, 0.20)
    mattress.data.materials.append(mattress_m)
    add_bevel(mattress, 0.028, 3)

    # Cozy duvet covering lower 2/3 of bed + mustard throw blanket
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.30, 0.42))
    duvet = bpy.context.active_object
    duvet.scale = (1.32, 1.24, 0.14)
    duvet.data.materials.append(duvet_m)
    add_bevel(duvet, 0.032, 3)
    add_subsurf(duvet, 1)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.68, 0.45))
    throw_b = bpy.context.active_object
    throw_b.scale = (1.34, 0.42, 0.10)
    throw_b.data.materials.append(throw_m)
    add_bevel(throw_b, 0.024, 2)

    # 2 fluffy pillows
    for sx in (-0.30, 0.30):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.18, location=(sx, 0.68, 0.52))
        pil = bpy.context.active_object
        pil.scale = (1.45, 0.85, 0.42)
        pil.rotation_euler = (-0.25, 0, 0)
        pil.data.materials.append(pillow_m)
        add_subsurf(pil, 2)

    export_glb("studio_bed.glb")


if __name__ == "__main__":
    build_persian_cat()
    build_white_owl()
    build_action_figures()
    build_rolling_chair()
    build_lantern_and_sakura()
    build_retro_tech_props()
    build_cushion_sofa()
    build_studio_bed()
