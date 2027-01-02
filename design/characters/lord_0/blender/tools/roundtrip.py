"""Import the exported pair with Blender's own glTF plug-in in a factory-only process."""
import bpy,sys,json
from pathlib import Path
assert bpy.app.background and bpy.app.version==(5,2,2)
assert not bpy.data.filepath and not bpy.data.is_dirty and len(bpy.context.scene.objects)==3
directory=Path(sys.argv[-1]).resolve()
assert directory.is_relative_to(Path.cwd())
role=json.loads((Path(__file__).parent/'role.mjs').read_text().split('=',1)[1])
assert role['id']==Path.cwd().parent.name
stats=json.loads((directory/'budget.json').read_text())
result={}
for name,m in stats.items():
    file=(directory/m['file']).resolve()
    assert file.parent==directory and file.stem.removesuffix('-Field')==role['name']
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps=60
    assert 'FINISHED' in bpy.ops.import_scene.gltf(filepath=str(file),import_pack_images=True)
    S=bpy.context.scene
    arm,=[o for o in S.objects if o.type=='ARMATURE']
    objects=[o for o in S.objects if o.type=='MESH' and any(mod.type=='ARMATURE' and mod.object==arm for mod in o.modifiers)]
    triangles=sum(len(o.data.polygons) for o in objects)
    assert (len(objects),triangles,len(arm.data.bones))==(m['primitives'],m['triangles'],m['bones']),(len(objects),triangles,len(arm.data.bones),m)
    tracks=[n.name for n in arm.animation_data.nla_tracks]
    actions=[a.name for a in bpy.data.actions]
    images=[im for im in bpy.data.images if im.source=='FILE' and im.users]
    assert len(images)>=m['maps'] and all(im.packed_file for im in images)
    assert len(actions)>=m['clips'] and len(tracks)==m['clips']
    print(file.name,len(actions),'actions',tracks[:5],len(tracks),'tracks',len(arm.data.bones),'joints',triangles,'tris',len(images),'images')
    result[name]=dict(file=file.name,bones=len(arm.data.bones),tris=triangles,maps=len(images),tracks=tracks,actions=actions)
assert result['portrait']['tracks']==result['field']['tracks']
(directory/'review').mkdir(exist_ok=True)
(directory/'review'/'roundtrip.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
