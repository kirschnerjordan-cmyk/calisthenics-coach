# Gym lifts: names, positions, captions, muscles and how-to. Writes them into source.json, demos.json and ex7.json.
import json,os
HERE=os.path.dirname(os.path.abspath(__file__))
def L(n,p,ph,how,bad,note=None):return dict(n=n,p=p,ph=ph,i=how,x=bad,note=note)
GYM={}
exec(open(HERE+'/gym_lifts.py').read())
if __name__=='__main__':
    src=json.load(open(HERE+'/source.json'));dem=json.load(open(HERE+'/../../src/data/demos.json'));ex={}
    for k in [k for k in src['ex'] if k.startswith('g_')]:del src['ex'][k]
    for k in [k for k in dem['ex'] if k.startswith('g_')]:del dem['ex'][k]
    for i,e in GYM.items():
        main=sorted({m for q in e['ph'] for m in q['m']},key=lambda m:-max(q['m'].get(m,0) for q in e['ph']))
        assert len(main)<=4,(i,main)
        assert all(m in src['mus'] for m in main),(i,main)
        src['ex'][i]=dict(n=e['n'],p=e['p'],ph=e['ph'],main=main,gk='',**({'note':e['note']} if e['note'] else {}))
        dem['ex'][i]=dict(ph=e['ph'],n=e['n'],**({'note':e['note']} if e['note'] else {}))
        ex[i]=dict(id=i,n=e['n'],t='weight',i=e['i'],x=e['x'])
    json.dump(src,open(HERE+'/source.json','w'),ensure_ascii=False)
    json.dump(dem,open(HERE+'/../../src/data/demos.json','w'),ensure_ascii=False)
    ex.update({k:v for k,v in json.load(open(HERE+'/../../src/data/ex7.json')).items() if k.startswith('w_')}) # library lifts whose steps are kept here
    json.dump(ex,open(HERE+'/../../src/data/ex7.json','w'),ensure_ascii=False)
    print(len(GYM),'gym lifts')
