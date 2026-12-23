"""Check the final triangulated GLBs, including the viewer's walk/run blend."""
import bpy,sys,json
from pathlib import Path
import numpy as np
from mathutils.bvhtree import BVHTree

assert bpy.app.background
dest,temp=map(Path,sys.argv[-2:])
path=dest/'clearance.json'
report=json.loads(path.read_text())
measured=json.loads((dest/'measurements.json').read_text())
pairs=[('shell','lining')]+[(a,b) for a in ('shell','lining','trim')
                           for b in ('arm','hand','hair','chest','quiver')]
report['sleevePairs']=['/'.join(pair) for pair in pairs]
report['exports']={}
for tier,stats in measured.items():
    data=json.loads((temp/(tier+'.json')).read_text())
    frames=data['frames']
    vertices=np.memmap(temp/(tier+'.bin'),mode='r',dtype='float32').reshape(len(frames),-1,3)
    corners=[set(f) for f in data['groups']['shell'][2]]
    hits={}
    for label,row in zip(frames,vertices):
        tree={k:BVHTree.FromPolygons(row[a:b].tolist(),faces,all_triangles=True)
              for k,(a,b,faces) in data['groups'].items()}
        outer=tree['shell']
        if any(corners[a].isdisjoint(corners[b]) for a,b in outer.overlap(outer)):
            hits.setdefault('shell/self',[]).append(label)
        for a,b in pairs:
            if tree[a].overlap(tree[b]):hits.setdefault(a+'/'+b,[]).append(label)
    report['exports'][tier]=dict(sha256=stats['sha256'],samples=len(frames),intersections=hits)
    print('CHECK sleeve',tier,len(frames),{k:len(v) for k,v in hits.items()},flush=True)
path.write_text(json.dumps(report,indent=2)+'\n')
assert all(not r['intersections'] for r in report['exports'].values()),'Review clearance.json'
