import json,struct,numpy as np,re,pickle
from scipy.spatial import cKDTree
b=open('ecorche/model/ecorche.glb','rb').read()
n=struct.unpack('<I',b[12:16])[0];g=json.loads(b[20:20+n]);bin_=b[28+n:]
def acc(i):
    a=g['accessors'][i];v=g['bufferViews'][a['bufferView']]
    dt={5122:'<i2',5123:'<u2',5125:'<u4',5120:'i1',5121:'u1',5126:'<f4'}[a['componentType']]
    nc={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];sz=np.dtype(dt).itemsize*nc
    st=v.get('byteStride',sz);o=v.get('byteOffset',0)+a.get('byteOffset',0)
    raw=np.frombuffer(bin_,np.uint8,count=st*(a['count']-1)+sz,offset=o)
    ix=(np.arange(a['count'])[:,None]*st+np.arange(sz)[None])
    return raw[ix].copy().view(dt).reshape(a['count'],nc)
M={}
for nd in g['nodes']:
    if 'mesh' not in nd: continue
    e=nd['extras'];p=g['meshes'][nd['mesh']]['primitives'][0]
    V=acc(p['attributes']['POSITION']).astype(float)*1e-4;F=acc(p['indices']).reshape(-1,3).astype(int)
    M[e['name']]=dict(V=V,F=F,layer=e['layer'],side=e['side'],tissue=e.get('tissue'))
pickle.dump(M,open('raw.pkl','wb'))
def bb(k):return M[k]['V']
H=bb('Left humerus');top=H[H[:,1]>H[:,1].max()-.045]
print('head hum',(top.min(0)+top.max(0))/2)
lo=H[H[:,1]<H[:,1].min()+.025];print('elbow',(lo.min(0)+lo.max(0))/2)
R=np.vstack([bb('Left radius'),bb('Left ulna')]);lo=R[R[:,1]<R[:,1].min()+.02];print('wrist',(lo.min(0)+lo.max(0))/2)
Fm=bb('Left femur');t=Fm[(Fm[:,0]<.085)&(Fm[:,1]>.84)];print('hip',(t.min(0)+t.max(0))/2,Fm.max(0));lo=Fm[Fm[:,1]<.49];print('knee',(lo.min(0)+lo.max(0))/2)
T=bb('Left talus');print('ankle',(T.min(0)+T.max(0))/2)
for k in ['Left scapula','Left clavicle','Sacrum','Seventh cervical vertebra','Atlas','Left third metacarpal bone','Middle phalanx of left middle finger','Left first metatarsal bone','Mandible']:
    if k in M: print(k,bb(k).min(0),bb(k).max(0))
print(sorted(k for k in M if 'trapezius' in k or 'oblique' in k or 'deltoid' in k))
