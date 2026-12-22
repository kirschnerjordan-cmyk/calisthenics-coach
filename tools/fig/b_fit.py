import numpy as np,pickle,re
from scipy.spatial import cKDTree
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
import scipy.sparse as sp
M=pickle.load(open('raw.pkl','rb'));mh=pickle.load(open('mh.pkl','rb'))
MV=mh['V'][mh['used']]/10;MJ={k:v/10 for k,v in mh['J'].items()}
tri=[]
for f in mh['F']:
    tri.append(f[:3]); 
    if len(f)==4:tri.append([f[0],f[2],f[3]])
tri=np.array(tri)
def norms(V,F):
    n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N=np.zeros_like(V)
    for i in range(3):np.add.at(N,F[:,i],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
MN=norms(MV,tri)
# adjacency
E=np.vstack([tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]]]);E=np.vstack([E,E[:,::-1]])
A=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(len(MV),)*2).tocsr();A.data[:]=1;A=sp.diags(1/np.asarray(A.sum(1)).ravel())@A
# ---- select
name_low={k:k.lower() for k in M}
drop=re.compile(r'orbicularis|zygomatic|risorius|levator labii|depressor|mentalis|nasalis|procerus|frontalis|temporalis|masseter|corrugator|pterygoid|digitorum brevis|digiti minimi brevis|lumbrical|interosse|abductor digiti|abductor hallucis|pollicis brevis$|flexor retinaculum|abductor pollicis brevis|pectineus|hallucis brevis')
deepkeep=re.compile(r'supraspinatus|rhomboid|iliocostalis lumborum|iliocostalis thoracis|longissimus thoracis|vastus intermedius|scalenus|short head of|gluteus minimus|coracobrachialis|iliacus|psoas|flexor digitorum profundus|flexor hallucis longus|flexor digitorum longus|tibialis posterior|supinator|semispinalis capitis|popliteus')
bonekeep=re.compile(r'(left|right) (clavicle|patella|ulna|radius|tibia|fibula|humerus)|manubrium|body of sternum|sacrum')
sel=[]
for k,m in M.items():
    l=name_low[k]
    if m['layer']=='superficial muscles' and not drop.search(l) and not re.search(r'extensor pollicis brevis$x',l): sel.append(k)
    elif m['layer']=='deep muscles' and deepkeep.search(l) and 'foot' not in l: sel.append(k)
    elif m['layer']=='skeleton' and bonekeep.search(l) and 'phalanx' not in l and 'cartilage' not in l: sel.append(k)
# decimate heavy
def decim(V,F,target):
    if len(F)<=target:return V,F
    me=bpy.data.meshes.new('t');me.from_pydata(V.tolist(),[],F.tolist());o=bpy.data.objects.new('t',me);bpy.context.collection.objects.link(o)
    md=o.modifiers.new('d','DECIMATE');md.ratio=target/len(F)
    dg=bpy.context.evaluated_depsgraph_get();e=o.evaluated_get(dg).to_mesh();e.calc_loop_triangles()
    v=np.array([x.co[:] for x in e.vertices]);f=np.array([t.vertices[:] for t in e.loop_triangles]);bpy.data.objects.remove(o);return v,f
P=[]
for k in sel:
    m=M[k];V,F=m['V'],m['F'];l=name_low[k]
    t=2600
    if re.search('latissimus|rectus abdominis|serratus',l):t=6500
    if 'external oblique' in l:t=12000
    if m['layer']=='skeleton':t=900
    if m['layer']=='deep muscles':t=900
    if re.search('extensor|flexor|palmaris|hyoid|thyroid|pronator|splenius|levator scap',l):t=900
    # external oblique: remove the sheath over the abs
    if 'external oblique' in l:
        c=V[F].mean(1);keep=~((np.abs(c[:,0])<.070)&(c[:,2]>.03));F=F[keep]
        u,i=np.unique(F,return_inverse=True);V=V[u];F=i.reshape(-1,3)
    V,F=decim(V,F,t);P.append([k,V,F,m])
# ---- bone distances
def bones(rx):
    r=re.compile(rx);return np.vstack([M[k]['V'][M[k]['F']].mean(1) for k in M if M[k]['layer']=='skeleton' and r.search(name_low[k])])
R={}
R['torso']=cKDTree(bones(r'rib|vertebra|sternum|hip bone|sacrum|scapula|clavicle|manubrium|costal'))
for s in('left','right'):
    R['ua_'+s]=cKDTree(bones(s+r' humerus$'));R['fa_'+s]=cKDTree(bones(s+r' (radius|ulna)$'));R['th_'+s]=cKDTree(bones(s+r' (femur|patella)$'));R['sh_'+s]=cKDTree(bones(s+r' (tibia|fibula)$'))
EJ=dict(sh=[.1646,1.392,-.002],el=[.2092,1.120,-.0113],wr=[.2550,.8932,.0357],hip=[.0745,.8886,-.0005],kn=[.0723,.468,.0017],an=[.0699,.064,-.002])
def mj(k,s):
    v=MJ[k%('L' if s=='left' else 'R')].copy();return v
MJn=dict(sh='upperarm01.%s____head',el='lowerarm01.%s____head',wr='wrist.%s____head',hip='upperleg01.%s____head',kn='lowerleg01.%s____head',an='foot.%s____head')
def frame(a,b,pole):
    y=(b-a)/np.linalg.norm(b-a);x=np.cross(pole,y);x/=np.linalg.norm(x);return np.stack([x,y,np.cross(x,y)],1)
Z=np.array([0,0,1.]);X=np.array([1.,0,0])
TB={};TT=np.linspace(0,1,11)
def seg(V,s,a,b,rad,pole,raw=False):
    sg=1 if s=='left' else -1;ea=np.array(EJ[a])*[sg,1,1];eb=np.array(EJ[b])*[sg,1,1];ma=mj(MJn[a],s);mb=mj(MJn[b],s)
    Fe=frame(ea,eb,pole);Fm=frame(ma,mb,pole);L=(V-ea)@Fe;
    if a=='el':
        ei=np.array([.280,.80,.07])*[sg,1,1];el=np.array([.235,.81,.065])*[sg,1,1];q='L' if s=='left' else 'R'
        ev=(ei-el)@Fe;mv=(MJ['finger2-1.%s____head'%q]-MJ['finger5-1.%s____head'%q])@Fm
        th=np.arctan2(mv[0],mv[2])-np.arctan2(ev[0],ev[2]);th=(th+np.pi)%(2*np.pi)-np.pi
        if s=='left':pass
        u=np.clip(L[:,1]/np.linalg.norm(eb-ea),0,1)*th;L=np.stack([L[:,0]*np.cos(u)+L[:,2]*np.sin(u),L[:,1],-L[:,0]*np.sin(u)+L[:,2]*np.cos(u)],1)
    L=L*[rad,np.linalg.norm(mb-ma)/np.linalg.norm(eb-ea),rad]
    if raw:return L,Fm,ma,np.linalg.norm(mb-ma)
    tb=TB.get((a,s))
    if tb is not None:
        t=np.clip(L[:,1]/np.linalg.norm(mb-ma),0,1)
        for ax,q in((0,0),(2,1)):
            ce=np.interp(t,TT,tb[0][:,q]);cm=np.interp(t,TT,tb[1][:,q]);sc=np.interp(t,TT,tb[2][:,q]);L[:,ax]=cm+(L[:,ax]-ce)*sc
    return ma+L@Fm.T
sy=np.array([[.78,.03],[.8886,.1152],[1.10,.31],[1.30,.50],[1.392,.5815+.02],[1.45,.672],[1.55,.775],[1.75,.96]])
def torso(V):
    y=np.interp(V[:,1],sy[:,0],sy[:,1]);xs=np.interp(V[:,1],[.88,1.1,1.35,1.42,1.5],[1.3,1.15,1.14,1.12,1.1]);z=V[:,2]*1.1+np.interp(V[:,1],[.88,1.1,1.3,1.4,1.55],[.005,.0,.005,.02,.04]);return np.stack([V[:,0]*xs,y,z],1)
armonly=re.compile(r'biceps brachii|triceps brachii|brachialis|carpi|digitorum|digiti|pollicis|brachioradialis|pronator|palmaris|indicis|anconeus|supinator|radius|ulna|humerus')
legonly=re.compile(r'fibularis|gastroc|soleus|calcaneal|tibialis|hallucis|digitorum longus|vastus|femoris|semi(m|t)|gracilis|adductor|sartorius|patella|tibia$|fibula$|iliotibial|pectineus|popliteus|plantaris')
cross=re.compile(r'pectoralis|deltoid|latissimus|teres|infraspinatus|supraspinatus|coracobrachialis|glute|tensor fasc|iliacus|psoas')
SEGS=dict(ua=('sh','el',1.12,Z),fa=('el','wr',1.05,Z),th=('hip','kn',1.12,Z),sh=('kn','an',1.08,Z))
def wsum(rx):
    w=np.zeros(len(MV))
    for b,l in mh['W'].items():
        if re.search(rx,b):
            for i,x in l:
                if i<len(MV):w[i]+=x
    return w
def prof(L,ln):
    t=L[:,1]/ln;out=[]
    for c in TT:
        c=np.clip(c,lo_,hi_);q=L[np.abs(t-c)<.06][:,[0,2]];a_,b_=np.percentile(q,[1.5,98.5],axis=0);out.append([*(a_+b_)/2,*(b_-a_)])
    return np.array(out)
from scipy.ndimage import gaussian_filter1d
for s in('left','right'):
    for g,rx,mu,lo_,hi_ in(('ua','upperarm','triceps|biceps brachii|brachialis|humerus',.38,.95),('fa','lowerarm','carpi|digitorum superf|extensor digitorum$|brachiorad|pronator|palmaris|ulna|radius',.05,.93),('th','upperleg','vastus|rectus femoris|semi(m|t)|biceps femoris|adductor (l|m)|gracilis|sartorius',.32,.95),('sh','lowerleg','gastroc|soleus|tibialis ant|fibularis|calcaneal|digitorum longus',.05,.93)):
        a,b,rad,pole=SEGS[g];VV=np.vstack([M[k]['V'] for k in M if s in name_low[k] and re.search(mu,name_low[k]) and not (g=='sh' and 'flexor' in name_low[k]) and not(g=='fa' and 'longus' in name_low[k] and 'digit' in name_low[k])])
        L,Fm,ma,ln=seg(VV,s,a,b,rad,pole,True);pe=prof(L,ln);w=wsum('^'+rx+r'0\d\.'+('L' if s=='left' else 'R'));pm=prof((MV[w>.5]-ma)@Fm,ln)
        sc=np.clip(pm[:,2:]/pe[:,2:],.75,1.6)*.97
        if s=='left':print(g,'shift mm',np.round((pm-pe)[::3,:2]*1000),'scale',np.round(sc[::3],2).tolist())
        TB[(a,s)]=[gaussian_filter1d(x,1,axis=0,mode='nearest') for x in(pe[:,:2],pm[:,:2],sc)]
for p in P:
    k,V,F,m=p;l=name_low[k];s='left' if (m['side']=='left' or 'left' in l) else 'right'
    leg=bool(re.search(r'hallucis|digitorum longus|fibula|tibia|gastroc|soleus|calcaneal|vastus|femoris|semimem|semiten|gracilis|adductor (l|m|b)|sartorius|patella|iliotibial|pectineus|popliteus|glute|tensor fasc|iliacus|psoas',l))
    arm=bool(armonly.search(l)) and not leg
    cr=bool(cross.search(l))
    G=['torso']
    if arm:G=['ua_'+s,'fa_'+s]+(['torso'] if re.search('biceps|long head|humerus',l) else [])
    elif leg:G=(['torso'] if not re.search(r'fibula|tibia|gastroc|soleus|calcaneal|hallucis|digitorum|patella|popliteus|vastus',l) else [])+['th_'+s,'sh_'+s]
    elif cr:G=['torso','ua_'+s]
    if m['layer']=='skeleton':G=['torso'] if re.search('clav|scap|stern|manub|hip|sacrum',l) else [[g] for q,g in(('humerus','ua_'+s),('ulna','fa_'+s),('radius','fa_'+s),('patella','th_'+s),('tibia','sh_'+s),('fibula','sh_'+s)) if q in l][0]
    D=np.stack([R[g].query(V)[0] for g in G],1)+.004
    w=D**-3.
    if arm and 'torso' in G: w[:,G.index('torso')]*=(V[:,1]>1.31)
    w/=w.sum(1,keepdims=True)
    # smooth weights over the mesh
    e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);e=np.vstack([e,e[:,::-1]]);a=sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(V),)*2).tocsr();dg=np.asarray(a.sum(1)).ravel();dg[dg==0]=1;a=sp.diags(1/dg)@a
    for _ in range(12):w=.5*w+.5*(a@w);
    w/=np.maximum(w.sum(1,keepdims=True),1e-9)
    out=np.zeros_like(V)
    if G==['torso'] and 0:pass
    for i,g in enumerate(G):
        q=torso(V) if g=='torso' else seg(V,s,*{'ua':('sh','el',1.12,Z),'fa':('el','wr',1.05,Z),'th':('hip','kn',1.12,Z),'sh':('kn','an',1.08,Z)}[g[:2]])
        out+=w[:,i:i+1]*q
    p[1]=out;p.append(a)
pickle.dump(P,open('fit0.pkl','wb'))
# ---- wrap toward the athletic skin
def bvh(V,F):return BVHTree.FromPolygons([tuple(x) for x in V],[tuple(x) for x in F])
skin=bvh(MV,tri)
# smoothed skin normals
SN=MN.copy()
for _ in range(6):SN=.5*SN+.5*(A@SN)
SN/=np.linalg.norm(SN,axis=1,keepdims=True)
W=mh['W'];ends=np.zeros(len(MV))
for b,l in W.items():
    if re.search(r'^(head|jaw|eye|special|oculi|oris|orbicularis|levator|temporalis|risorius|tongue|wrist|metacarpal|finger|foot|toe)',b):
        for i,w in l:
            if i<len(MV):ends[i]+=w
print('ends',(ends>.5).sum())
def bary(p,t):
    a,b,c=t;v0=b-a;v1=c-a;v2=p-a;d00=v0@v0;d01=v0@v1;d11=v1@v1;d20=v2@v0;d21=v2@v1;de=d00*d11-d01*d01;v=(d11*d20-d01*d21)/de;w=(d00*d21-d01*d20)/de;return np.clip([1-v-w,v,w],0,1)
for it in range(3):
    off=0;VV=[];FF=[]
    for p in P:
        if p[3]['layer']!='skeleton':VV.append(p[1]);FF.append(p[2]+off);off+=len(p[1])
    mus=bvh(np.vstack(VV),np.vstack(FF))
    g=np.full(len(MV),np.nan)
    for i in range(len(MV)):
        if ends[i]>.6:continue
        o=MV[i]+SN[i]*.03;h=mus.ray_cast(Vector(o),Vector(-SN[i]),.09)
        if h[0] is not None and Vector(SN[i]).dot(h[1])>.1:g[i]=.03-h[3]   # + = muscle sticks out
    ok=~np.isnan(g);print(it,'hit',ok.mean(),'gap mm pct',np.nanpercentile(-g*1000,[5,25,50,75,95]))
    val=np.where(ok,g,0);wt=ok.astype(float)
    n=[40,22,12][it]
    for _ in range(n):val=.4*val+.6*(A@val);wt=.4*wt+.6*(A@wt)
    gs=np.where(wt>1e-3,val/np.maximum(wt,1e-3),0)
    for p in P:
        V=p[1];D=np.zeros_like(V)
        for i,v in enumerate(V):
            loc,nr,fi,d=skin.find_nearest(Vector(v))
            t=tri[fi];bw=bary(np.array(loc),MV[t]);bw/=bw.sum()
            nn=bw@SN[t];depth=(np.array(loc)-v)@nn
            gg=-(bw@gs[t])-.0015
            rel=depth+(bw@gs[t]);fall=1 if rel<.012 else max(.45,1-(rel-.012)/.06)
            if p[3]['layer']=='skeleton':fall*=.6
            D[i]=nn*gg*fall
        a=p[4]
        for _ in range(40 if 'glute' in p[0].lower() else 6):D=.4*D+.6*(a@D)
        p[1]=V+D

tr=cKDTree(MV)
for p in P:
    V,F=p[1],p[2];d,i=tr.query(V,k=3);e=ends[i].mean(1);l=p[0].lower()
    lim=.93
    n0=SN[i].mean(1);dep=((MV[i].mean(1)-V)*n0).sum(1);r=np.clip((e-.03)/.4,0,1);r=r*r*(3-2*r)
    want=-.004+r*.010;push=np.where(e>.03,np.maximum(0,want-dep),0)*np.minimum(1,r*4);V=p[1]=V-n0*push[:,None]
    keep=(e[F]<lim).all(1);F=F[keep]
    if len(F)==0:p[2]=F;continue
    u,j=np.unique(F,return_inverse=True);p[1]=V[u];p[2]=j.reshape(-1,3)
P=[p for p in P if len(p[2])>20]
for p in P:
    if not re.search('trapezius',p[0].lower()):continue
    V,F=p[1],p[2];d,i=tr.query(V,k=4);nn=SN[i].mean(1);nn/=np.linalg.norm(nn,axis=1,keepdims=True);dep=((MV[i].mean(1)-V)*nn).sum(1);D=nn*(-np.clip(.0005-dep,0,.03))[:,None]
    e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);e=np.vstack([e,e[:,::-1]]);q=sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(V),)*2).tocsr();q=sp.diags(1/np.maximum(np.asarray(q.sum(1)).ravel(),1))@q
    for _ in range(4):D=.5*D+.5*(q@D)
    p[1]=V+D
armw=wsum(r'^(upperarm|lowerarm|wrist|finger|metacarpal)');tix=np.where((armw[tri]<.62).all(1))[0];skT=bvh(MV,tri[tix])
for p in P:
    l=p[0].lower()
    if not re.search('latissimus|teres major|serratus anterior',l):continue
    V,F=p[1],p[2];D=np.zeros_like(V)
    for a,v in enumerate(V):
        loc,_,fi,d=skT.find_nearest(Vector(v));loc=np.array(loc);t=tri[tix[fi]];nn=SN[t].mean(0);dep=(loc-v)@nn
        side=np.linalg.norm((v-loc)+nn*dep)   # off the edge of the torso patch
        if dep<.0005 or side>.004 or ('serratus' in l and v[2]>-.03):D[a]=loc-nn*((.0002 if 'serratus' in l and v[2]>-.03 else .0015)+min(.006,max(0,dep)*(.05 if 'serratus' in l else .2)))-v
    e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);e=np.vstack([e,e[:,::-1]]);q=sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(V),)*2).tocsr();q=sp.diags(1/np.maximum(np.asarray(q.sum(1)).ravel(),1))@q
    for _ in range(14):D=.5*D+.5*(q@D)
    p[1]=V+D
    if 'serratus' in l:
        d_,i_=tr.query(p[1]);c=p[1][F].mean(1);nz=SN[i_][F].mean(1);k=(nz[:,2]>-.35)&(c[:,1]<.50)&(np.abs(c[:,0])>.09);F=F[k];u,j=np.unique(F,return_inverse=True);p[1]=p[1][u];p[2]=j.reshape(-1,3)
pickle.dump(dict(P=[p[:4] for p in P],MV=MV,tri=tri,ends=ends,SN=SN),open('fit.pkl','wb'))
print(len(P),sum(len(p[1]) for p in P),sum(len(p[2]) for p in P))
