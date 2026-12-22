import numpy as np,json,pickle
D='makehuman/'
V=[];F=[];FG=[];grp=''
for l in open(D+'base.obj'):
    if l[:2]=='v ':V.append([float(x) for x in l.split()[1:4]])
    elif l[:2]=='g ':grp=l[2:].strip()
    elif l[:2]=='f ':
        F.append([int(t.split('/')[0])-1 for t in l.split()[1:]]);FG.append(grp)
V=np.array(V);print(V.shape,len(F),set(x for x in FG if 'joint' not in x and 'helper' not in x))
def tgt(f,w):
    for l in open(D+f):
        if l[0]=='#' or not l.strip():continue
        a=l.split();V[int(a[0])]+=w*np.array([float(x) for x in a[1:4]])
tgt('caucasian-male-young.target',1);tgt('universal-male-young-maxmuscle-averageweight.target',1)
sk=json.load(open(D+'default.mhskel'));J={k:V[v].mean(0) for k,v in sk['joints'].items()}
bF=[f for f,g in zip(F,FG) if g=='body'];used=sorted(set(i for f in bF for i in f));print(len(used),used[-1],len(bF))
W=json.load(open(D+'default_weights.mhw'))['weights']
par={k:v['parent'] for k,v in sk['bones'].items()}
B=V[used];lo=B.min(0);hi=B.max(0);print('bbox',lo,hi)
pickle.dump(dict(V=V,F=bF,used=used,J=J,W=W,par=par,bones=sk['bones']),open('mh.pkl','wb'))
for k in ['root____head','spine05____head','spine04____head','spine03____head','spine02____head','spine01____head','neck01____head','head____head','clavicle.L____head','shoulder01.L____head','upperarm01.L____head','lowerarm01.L____head','wrist.L____head','finger3-1.L____head','finger3-3.L____tail','upperleg01.L____head','lowerleg01.L____head','foot.L____head','foot.L____tail']: print(k,J[k])
