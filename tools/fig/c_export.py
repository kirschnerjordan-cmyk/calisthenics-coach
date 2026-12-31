import numpy as np,pickle,re,json,gzip,base64
from scipy.spatial import cKDTree
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
d=pickle.load(open('fit.pkl','rb'));mh=pickle.load(open('mh.pkl','rb'));P=d['P'];MV=d['MV'];tri=d['tri'];SN=d['SN'];ends=np.clip(d['ends'],0,1)
G=['none','skin','bone','fdelt','sdelt','rdelt','chest','serratus','lats','teres','traps','lowtraps','rhomb','lowback','abs','obliques','hipflex','biceps','triceps','forearm','grip','glutes','quads','hams','adductors','calves','tib','neck','cuff']
R=[('clavicular part of .*deltoid','fdelt'),('acromial part','sdelt'),('spinal part','rdelt'),('pectoralis','chest'),('serratus ant','serratus'),('serratus','lowback'),('latissimus','lats'),('teres major','teres'),('ascending part','lowtraps'),('trapezius','traps'),('rhomboid','rhomb'),('thoracolumbar|linea alba|calcaneal|iliotibial','bone'),('iliocostalis|longissimus|spinalis tho','lowback'),('rectus abd','abs'),('oblique','obliques'),('iliacus|psoas|sartorius|tensor fasc','hipflex'),('biceps brachii|brachialis|coracobr','biceps'),('triceps|anconeus','triceps'),('extensor carpi|extensor digitorum$|extensor digitorum( \\(2\\))?$|extensor digiti|brachiorad|extensor poll|abductor poll|extensor ind|supinator','forearm'),('flexor carpi|digitorum superf|digitorum prof|palmaris|pronator','grip'),('glute','glutes'),('vastus|rectus fem','quads'),('semit|semim|biceps fem','hams'),('adductor|gracilis|pectineus','adductors'),('gastroc|soleus|popliteus|plantaris|tibialis post|flexor (hall|dig)','calves'),('tibialis ant|fibularis|extensor (hall|dig)','tib'),('infraspinatus|supraspinatus|teres minor','cuff')]
def grp(k,m):
    l=k.lower()
    if m['layer']=='skeleton':return 'bone'
    for r,g in R:
        if re.search(r,l):return g
    return 'neck'
V=[];F=[];GI=[];o=0;cnt={}
for k,v,f,m in P:
    g=grp(k,m);cnt.setdefault(g,[]).append(k)
    V.append(v);F.append(f+o);GI.append(np.full(len(v),G.index(g)));o+=len(v)
print({k:len(v) for k,v in cnt.items()});print('neck:',[x for x in cnt['neck'] if 'eft' in x])
import trimesh
for s_ in 'LR':
    e_=mh['J'][f'eye.{s_}____head']/10;t_=trimesh.creation.uv_sphere(radius=.0118,count=[16,16]);v_=np.array(t_.vertices)+e_
    V.append(v_);F.append(np.array(t_.faces)+o);GI.append(np.full(len(v_),G.index('bone')));o+=len(v_)
print('eye',mh['J']['eye.L____head'],mh['J']['eye.L____tail'])
V=np.vstack(V);F=np.vstack(F);GI=np.concatenate(GI)
def norms(V,F):
    n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N=np.zeros_like(V)
    for i in range(3):np.add.at(N,F[:,i],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
# drop faces on the midline-inner or buried: ambient occlusion by ray casting
UV=MV-SN*(np.where(ends>.5,0,.014))[:,None]
allV=np.vstack([V,UV]);allF=np.vstack([F,tri+len(V)])
bv=BVHTree.FromPolygons([tuple(x) for x in allV],[tuple(x) for x in allF])
rng=np.random.default_rng(1);i=np.arange(28)+.5;ph=np.arccos(1-i/28*.95);th=np.pi*(1+5**.5)*i;H=np.stack([np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)],1)
def ao(P0,N):
    out=np.zeros(len(P0))
    for a in range(len(P0)):
        n=N[a];t=np.cross(n,[0,1,0] if abs(n[1])<.9 else [1,0,0]);t/=np.linalg.norm(t)+1e-9;D=H@np.stack([t,np.cross(n,t),n]);o=Vector(P0[a]+n*.0008);s=0
        for x in D:
            h=bv.ray_cast(o,Vector(x),.07)
            s+=1 if h[0] is None else .55*h[3]/.07
        out[a]=s/28
    return out
import time;t0=time.time()
N=norms(V,F);AO=ao(V,N);print('ao',time.time()-t0)
vis=AO>.10
keep=vis[F].any(1);F=F[keep];u,inv=np.unique(F,return_inverse=True);V=V[u];GI=GI[u];AO=AO[u];F=inv.reshape(-1,3);print('visible',len(V),len(F))
AOu=ao(UV,norms(UV,tri))
# ---- rig
MJ={k:v/10 for k,v in mh['J'].items()}
B=['pelvis','spine1','spine2','chest','neck','head'];par=[-1,0,1,2,3,4];pos=[MJ['spine05____head'],MJ['spine04____head'],MJ['spine03____head'],MJ['spine02____head'],MJ['neck01____head'],MJ['head____head']]
def add(n,p,x):B.append(n);par.append(B.index(p));pos.append(x)
for s in 'LR':
    j=lambda n,e='head':MJ[f'{n}.{s}____{e}']
    add('clav'+s,'chest',j('clavicle'));add('shl'+s,'clav'+s,j('shoulder01'));add('uarmA'+s,'shl'+s,j('upperarm01'));add('uarm'+s,'uarmA'+s,j('upperarm01'));add('farm'+s,'uarm'+s,j('lowerarm01'));add('farmT'+s,'farm'+s,j('lowerarm01'));add('hand'+s,'farmT'+s,j('wrist'))
    for f in range(1,6):
        for q in range(1,4):add(f'f{f}{q}{s}','hand'+s if q==1 else f'f{f}{q-1}{s}',j(f'finger{f}-{q}'))
    add('thigh'+s,'pelvis',j('upperleg01'));add('shin'+s,'thigh'+s,j('lowerleg01'));add('foot'+s,'shin'+s,j('foot'));add('toe'+s,'foot'+s,j('toe1-1') if f'toe1-1.{s}____head' in MJ else j('foot','tail'))
def mp(b):
    s=b[-1] if b[-2:] in('.L','.R') else ''
    if b in('root','spine05') or b.startswith('pelvis'):return 'pelvis'
    if b=='spine04':return 'spine1'
    if b=='spine03':return 'spine2'
    if b in('spine02','spine01') or b.startswith('breast'):return 'chest'
    if b in('neck01','neck02'):return 'neck'
    for a,c in(('clavicle','clav'),('shoulder01','shl'),('upperarm01','uarmA'),('upperarm02','uarm'),('lowerarm01','farm'),('lowerarm02','farmT'),('wrist','hand'),('metacarpal','hand'),('upperleg','thigh'),('lowerleg','shin'),('foot','foot'),('toe','toe')):
        if b.startswith(a):return c+s
    m=re.match(r'finger(\d)-(\d)',b)
    if m:return f'f{m[1]}{m[2]}{s}'
    return 'head'
nU=len(MV);WW=np.zeros((nU,len(B)))
for b,l in mh['W'].items():
    c=B.index(mp(b))
    for i,w in l:
        if i<nU:WW[i,c]+=w
top=np.argsort(-WW,1)[:,:4];tw=np.take_along_axis(WW,top,1);tw/=tw.sum(1,keepdims=True)
# ---- bind muscles to the skin cage; keep left/right limbs on their own cage
skin=BVHTree.FromPolygons([tuple(x) for x in MV],[tuple(x) for x in tri]);SI=np.zeros((len(V),3),int);SW=np.zeros((len(V),3))
arm=WW[:,[k for k,b in enumerate(B) if re.match('uarm|farm|hand|f[1-5]',b)]].sum(1);tors=(arm[tri]<.62).all(1);tix=np.where(tors)[0];skinT=BVHTree.FromPolygons([tuple(x) for x in MV],[tuple(x) for x in tri[tix]])
LT={G.index('lats'),G.index('teres'),G.index('serratus')}
for a,v in enumerate(V):
    if GI[a] in LT:
        loc,_,fi,_=skinT.find_nearest(Vector(v));fi=tix[fi]
    else:loc,_,fi,_=skin.find_nearest(Vector(v))
    t=tri[fi];A,Bb,C=MV[t];p=np.array(loc);v0=Bb-A;v1=C-A;v2=p-A;d00=v0@v0;d01=v0@v1;d11=v1@v1;d20=v2@v0;d21=v2@v1;de=d00*d11-d01*d01+1e-18;y=(d11*d20-d01*d21)/de;z=(d00*d21-d01*d20)/de;w=np.clip([1-y-z,y,z],0,1);SI[a]=t;SW[a]=w/w.sum()
mk=np.where(GI>2)[0];dd,jj=cKDTree(V[mk]).query(MV);cg=np.where(dd<.05,GI[mk][jj],0);cg[ends>.5]=1
q=lambda a,s:np.round(a*s)
S=20000
out=dict(names=B,par=par,pos=np.round(pos,5).tolist(),groups=G,S=S,arr={})
blob=b''
def put(n,a,t):
    global blob
    a=np.ascontiguousarray(a).astype(t);blob+=b'\0'*((-len(blob))%4);out['arr'][n]=[len(blob),a.size,t];blob+=a.tobytes()
put('cv',q(MV,S),'<i2');put('ct',tri,'<u2');put('ci',top,'u1');put('cw',q(tw,255),'u1');put('cao',q(AOu,255),'u1');put('cg',cg,'u1');put('cend',q(ends,255),'u1')
put('dv',q(V,S),'<i2');put('dt',F,'<u4');put('dg',GI,'u1');put('dao',q(AO,255),'u1');put('di',SI,'<u2');put('dw',q(SW,255),'u1')
z=gzip.compress(blob,9);open('raw.js','w').write('window.BODY='+json.dumps(out,separators=(',',':'))[:-1]+',"gz":"'+base64.b64encode(z).decode()+'"};')
print(len(B),'bones',len(blob)//1024,'KB raw',len(z)//1024,'KB gz')
# next: node packbody.mjs raw.js ../../public/fig/body.js
