# Library figures: writes the lifts in more*.js and plyo2.js into source.json, src/data/libfigs.json (loaded only when a lift is opened) and src/data/lifts.json.
# Steps come from the written how-to in src/data/catalog.json (tools/lifts/howto.py).   python3 more.py [--test]
import json,os,subprocess,sys
HERE=os.path.dirname(os.path.abspath(__file__));SRC=HERE+'/../../src/data/'
M=json.loads(subprocess.check_output(['node',HERE+'/more_dump.cjs']))
src=json.load(open(HERE+'/source.json'));src['ex']={k:v for k,v in src['ex'].items() if not v.get('more')};lifts=json.load(open(SRC+'lifts.json'));cat={r[0].lower():r[3] for r in json.load(open(SRC+'catalog.json'))}
names={l[0]:l for l in lifts};bad=[]
# a name that is exactly a move the app already shows
SAME={'Bench Press - Powerlifting':'g_bench_press','Bent Over Two-Dumbbell Row With Palms In':'g_db_row','Standing Bent-Over Two-Arm Dumbbell Triceps Extension':'g_kickback','Spider Crawl':'spiderman_pushup','Box Jump (Multiple Response)':'box_jump'}
for n,i in SAME.items():
    assert i in src['ex'],i
    names[n][4]=i
if '--test' not in sys.argv:
    lib={}
maps={}  # figures that light the same muscles share one muscle picture
for i,e in M.items():
    if i in src['ex']:bad.append((i,'this id belongs to an older figure'))
    pk={}
    for q in e['ph']:
        for m,v in q['m'].items():pk[m]=max(pk.get(m,0),v)
    main=sorted(pk,key=lambda m:-pk[m])
    if len(main)>4:bad.append((i,'more than 4 muscles'))
    if any(m not in src['mus'] for m in main):bad.append((i,'muscle',main))
    if len(e['bad'])<2:bad.append((i,'mistakes'))
    if len(e['p'])<2:e['km']=None
    elif max(e['km'])!=len(e['ph'])-1:bad.append((i,'captions',e['km'],len(e['ph'])))
    note={'note':e['note']} if e.get('note') else {}
    src['ex'][i]=dict(n=e['n'],p=e['p'],ph=e['ph'],main=main,gk='',more=1,**({'km':e['km']} if e['km'] else {}),**note)
    for n in e['names']:
        if n not in names:bad.append((i,'no such lift',n));continue
        if names[n][4] not in('',i) and names[n][4] not in M:bad.append((i,'already has a figure',n,names[n][4]))
    how=cat.get(e['n'].lower()) or []
    if len(how)<3:bad.append((i,'steps',how))
    if '--test' in sys.argv:continue
    key=json.dumps(pk,sort_keys=True);shown=maps.setdefault(key,i)
    lib[i]=dict(ph=e['ph'],x=e['bad'],**note,**({'map':shown} if shown!=i else {}))
    for n in e['names']:names[n][4]=i
for b in bad:print('!!',b)
print(len(M),'figures for',sum(len(e['names']) for e in M.values()),'lifts;',sum(1 for l in lifts if not l[4] and l[0] not in {n for e in M.values() for n in e['names']}),'left')
if '--left' in sys.argv:print('; '.join(l[0] for l in lifts if not l[4] and l[0] not in {n for e in M.values() for n in e['names']}))
json.dump(src,open(HERE+'/source.json' if '--test' not in sys.argv else '/tmp/w/src_test.json','w'),ensure_ascii=False)
if '--test' not in sys.argv:
    json.dump(lib,open(SRC+'libfigs.json','w'),ensure_ascii=False,separators=(',',':'))
    json.dump(lifts,open(SRC+'lifts.json','w'),ensure_ascii=False,separators=(',',':'))
