"""Mesh contact regression for separated surfaces in the saved Blender takes.

Seams, the wrist/grip and the nock/arrow contact are intentionally not part
of these clearance pairs. The exported GLBs are measured by verify.mjs.
"""
import sys, json, bpy
from pathlib import Path
from mathutils.bvhtree import BVHTree

dest=Path(sys.argv[-1])
assert bpy.app.background
ctx=bpy.context
rig=bpy.data.objects['Archer']
groups={
    'thigh':('Leg.',),'boot':('Boot.','Heel.','Fold.','Stocking.','Sole.'),
    'body':('Shoulder',),'blouse':('Crossed wrap',),'skirt':('Swallow pleats','Batiste'),
    'bow':('Limb.','Wing.','String.High','String.Low'),'hair':('Pony',),
    'sleeve':('Open sleeve','Vermilion return'),'train':('Stream.','Silk turn.'),
    'case':('Case','Seat','Bands'),'belt':('Carry strap','Buckles'),
    'waist':('Obi','Belt','Cinch'),'pendant':('Belt stream','Fobs'),
    'arrow':('Shaft','Middle tube','Inner tube','Arrowhead','Socket','Fletching','Wind'),
    'collar':('Lapel','Collar','Bells','Bell cords'),'bracer':('Wrap.L','Bow bracer','Thread','Wrist ties'),
    'face':('Face','Ear','Temple','Fringe','Magatama','Chime'),'locks':('Temple',),
    'cuffs':('Sleeve petals','Upper tie','Upper bow'),'glove':('Palm.R','Finger.R','Glove.R','Thumb.R')}
clearance={
    'thigh':'skirt train case belt bow','boot':'train sleeve glove bow',
    'skirt':'sleeve pendant glove case belt train body bow arrow',
    'body':'hair bow blouse case arrow locks','bow':'train blouse collar face hair bracer pendant waist cuffs',
    'sleeve':'glove hair train case blouse face waist bow','case':'glove pendant waist',
    'arrow':'collar blouse case waist face hair','hair':'cuffs glove train',
    'glove':'face blouse collar bracer waist cuffs pendant'}
meshes={key:[o for o in rig.children if o['component'].startswith(names)] for key,names in groups.items()}
assert all(meshes.values())
pairs=[(a,b) for a,right in clearance.items() for b in right.split()]
comparisons={(a,b):[(p,q) for p in meshes[a] for q in meshes[b]] for a,b in pairs}
report={'pairs':['/'.join(pair) for pair in pairs],'clips':{}}
for clip,a,b in json.loads(rig['takes']):
    contacts={}
    for frame in range(a,b+1):
        ctx.scene.frame_set(frame)
        graph=ctx.evaluated_depsgraph_get()
        cache={}
        def tree(o):
            if o not in cache:cache[o]=BVHTree.FromObject(o,graph)
            return cache[o]
        for objects in comparisons.values():
            for p,q in objects:
                overlap=tree(p).overlap(tree(q))
                if overlap:
                    key=p['component']+' / '+q['component']
                    if key not in contacts:
                        print('CONTACT',frame,key,'first polygon pair',overlap[0],flush=True)
                    contacts.setdefault(key,[]).append(frame)
    report['clips'][clip]={'frames':1+b-a,'intersections':contacts}
    print('CHECK',clip,1+b-a,{k:[len(v),v[0],v[-1]] for k,v in contacts.items()},flush=True)
(dest/'clearance.json').write_text(json.dumps(report,indent=2)+'\n')
assert not any(t['intersections'] for t in report['clips'].values()),'Review clearance.json'
