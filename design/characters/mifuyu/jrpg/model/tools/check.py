"""Reopen a saved project and render the real meshes without the character shaders.

Nothing in this inspection is saved back into the source file. The wireframe
modifier is applied to the original control edges, before any subdivision.
"""
from pathlib import Path
import bpy, sys, json, hashlib
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).parent))
from look import shoot
file=Path(bpy.data.filepath)
dest=Path(sys.argv[-1])
assert bpy.app.background and file.is_file()
scene=bpy.context.scene
rig=bpy.data.objects['Archer']
meshes=list(rig.children)
assert all(o.type=='MESH' and o.find_armature()==rig for o in meshes)
packed=[im.name for im in bpy.data.images if im.source=='FILE' and im.users and im.packed_file]
record=dict(file=file.name,sha256=hashlib.sha256(file.read_bytes()).hexdigest(),blender=bpy.app.version_string,
            background=bpy.app.background,engine=scene.render.engine,bones=len(rig.data.bones),maps=packed,
            meshes=len(meshes),vertices=sum(len(o.data.vertices) for o in meshes),
            polygons=sum(len(o.data.polygons) for o in meshes),
            quads=sum(len(f.vertices)==4 for o in meshes for f in o.data.polygons))
print('INSPECT',record,flush=True)
(dest/'inspection.json').write_text(json.dumps(record,indent=2)+'\n')
def paint(name,color):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    bs=mat.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*color,1)
    bs.inputs['Roughness'].default_value=.77
    bs.inputs['Specular IOR Level'].default_value=.26
    return mat
clay=paint('Stone',(.49,.52,.56))
slate=paint('Strands',(.19,.24,.29))
wire=paint('Control edges',(.006,.029,.047))
gold=paint('Ornaments',(.45,.29,.14))
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.32
scene.render.film_transparent=True
scene.cycles.use_denoising=True
scene.cycles.max_bounces=2
for obj in bpy.data.objects:
    if obj.type=='LIGHT':
        obj.data.energy=3.12
        obj.data.angle=.31
for ob in meshes:
    cat=ob['group']
    ob.data.materials[0]=slate if cat=='hair' else gold if cat=='jewels' else clay
shoot(dest,'clay,40,484,173,18,352,804,840,1,6 profile,90,490,173,18,352,804,840,1,6')
for ob in meshes:
    if ob['component'] not in {'Face','Ear','Shoulder','Crown','Fringe','Temple','Crossed wrap','Eyelids','Pony','Belt'}:continue
    for mod in ob.modifiers:
        if mod.type=='SUBSURF':mod.show_render=False
    ob.data.materials.append(wire)
    mod=ob.modifiers.new('Control edges','WIREFRAME')
    mod.thickness=.00045 if ob['component']=='Face' else .00066
    mod.offset=1
    mod.use_even_offset=False
    mod.use_replace=False
    mod.use_boundary=True
    mod.material_offset=1
shoot(dest,'wire,-29,490,173,18,352,804,840,1,6')
print('VERIFIED',file.name)
