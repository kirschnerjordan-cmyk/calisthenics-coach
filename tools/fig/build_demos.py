"""Writes src/data/demos.json and the pictures in public/fig/stills. Add --bake after adding a new moving exercise.
Then run thumbs.py, and raise VER in src/ui/Demo.tsx."""
import sys,json,os,re; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from render import *; import newposes; from newposes import P,F,B
NEW=newposes.NEW
NEW.update({
 'catUp':P([32,61],[37,50],[36,60],[36,71],[62,57],[62,70],[75,71]),
 'cowDown':P([28,42],[37,52],[36,61],[36,71],[62,57],[62,70],[75,71]),
 'deepSquat':P([64,35],[61,43],[69,52],[74,44],[54,63],[66,58],[61,71]),
 'doorB':P([98,16],[96,24],[88,31],[87,21],[88,46],[84,58],[79,71],['floor','post']),
 'lungeTop':P([60,16],[59,24],[60,36],[61,46],[58,47],[66,58],[70,71],F,[[58,47,51,58],[51,58,42,70]]),
 'lungeBottom':P([59,25],[58,33],[59,45],[60,55],[57,56],[70,57],[70,71],F,[[57,56,51,67],[51,67,40,70]]),
})
old=json.load(open(HERE+'/source.json'))
poses=dict(old['poses']); poses.update(NEW)
ex={}
for k,v in old['ex'].items():
    if v['generic']: continue
    ex[k]={'p':v['ps'],'ph':[{'c':q['cap'],'m':q['m']} for q in v['ph']],**({'note':v['note']} if v['note'] else {}),**({'gk':old['grip'][k]} if k in old['grip'] else {})}
def like(src,**o): return {**json.loads(json.dumps(ex[src])),**o}
def N(id,ps,note=None): ex[id]={'p':[q[0] for q in ps],'ph':[{'c':q[1],'m':q[2]} for q in ps],**({'note':note} if note else {})}
ex['hanging_leg_raise'].pop('note',None)
ex['chinup']=like('strict_pullup',note='Same path as a pull-up, with your palms facing you.')
ex['typewriter_pullup']=like('archer_pullup',note='Pull up, then slide side to side with your chin over the bar.')
ex['ring_dip']=like('bar_dip',note='Shown on bars. On rings, keep the rings close to your sides and turn them out at the top.')
ex['ring_muscle_up']=like('muscle_up',note='Shown on a bar. On rings, use a false grip and keep the rings close through the turn.')
hang=ex['strict_pullup']['ph'][0]
N('lsit_pullup',[('legRaise','Start: arms straight, legs held out level',{'abs':1,'hipflex':.9,'forearm':.8,'lats':.5}),('lPullTop','Top: chin over the bar, legs still level',{'lats':1,'biceps':1,'abs':1,'hipflex':1,'rdelt':.7,'forearm':.8})])
N('tuck_fl_row',[('tuckFL','Start: tuck front lever, arms straight',{'lats':1,'rdelt':.7,'abs':.8,'lowtraps':.6}),('flTuckTop','Top: pull your hips and chest up to the bar, back stays level',{'lats':1,'biceps':.9,'rhomb':1,'rdelt':.9,'abs':.8})])
N('fl_pullup',[('fl','Start: full front lever, arms straight',{'lats':1,'rdelt':.8,'abs':1,'glutes':.6,'lowtraps':.7}),('flTop','Top: bar to your ribs, body still level',{'lats':1,'biceps':.9,'rhomb':1,'rdelt':1,'abs':1,'glutes':.6})])
N('fl_raise',[('hang','Start: dead hang, shoulders pulled down',{'forearm':.8,'lats':.5,'lowtraps':.5}),('fl','Top: body level, arms never bend',{'lats':1,'rdelt':.8,'abs':1,'glutes':.6,'lowtraps':.7})])
ex['skin_the_cat']=like('german_hang',note='Shown at the end position. Start in a dead hang, tuck, roll your hips up between your arms, lower to here, then roll back the same way.')
legs={'quads':1,'glutes':.9,'hams':.4}
N('bw_squat',[('armsFront','Top: stand tall, arms out for balance',{'quads':.3,'glutes':.3}),('squat','Bottom: heels down, knees over toes',legs)])
N('split_squat',[('lungeTop','Top: long stance, chest up',{'quads':.4,'glutes':.4}),('lungeBottom','Bottom: back knee just above the floor',legs)],'Do both legs.')
N('shrimp_squat',[('armsFront','Top: stand tall, then lift one foot behind you',{'quads':.4,'glutes':.4}),('shrimp','Bottom: back knee lightly touches the floor',{'quads':1,'glutes':1,'hams':.5,'abs':.5})],'Do both legs.')
N('sissy_squat',[('armsFront','Top: stand tall and squeeze your glutes',{'quads':.4,'glutes':.4}),('sissy','Bottom: knees forward, hips open, one straight line from knee to shoulder',{'quads':1,'abs':.6,'hipflex':.5})])
N('v_up',[('vUpLow','Low: arms and legs just off the floor',{'abs':.7,'hipflex':.5}),('vUpTop','Top: reach for your toes, legs straight',{'abs':1,'hipflex':1,'quads':.5})])
N('ab_wheel_standing',[('abStandIn','Start: wheel by your feet, legs as straight as you can',{'abs':.5,'lats':.4,'hams':.4}),('abStandOut','Out: long line from hands to heels, no sag in the lower back',{'abs':1,'lats':.9,'obliques':.7,'serratus':.6,'triceps':.5})])
S='stretch_'
N(S+'neck',[('neckA','Ear to shoulder',{'traps':.6}),('neckB','Roll the chin forward and across',{'traps':.7})])
N(S+'arms',[('armsDown','Start low',{'fdelt':.3}),('armsFront','Reach forward',{'fdelt':.6}),('armsUp','Sweep all the way up, then back down',{'fdelt':.7,'traps':.5,'lats':.4})])
N(S+'wrists',[('wristRockA','Hands flat, fingers toward your knees',{'forearm':.4}),('wristRockB','Lean back until your forearms stretch',{'forearm':.9})])
N(S+'chest',[('doorB','Forearm on the frame, step through until the chest opens',{'chest':.9,'fdelt':.7})])
N(S+'cross',[('cross','Pull the arm across, shoulder down',{'rdelt':.9,'sdelt':.5})])
N(S+'catcow',[('catUp','Cat: round your back up, chin to chest',{'lowback':.6,'rhomb':.6}),('cowDown','Cow: let the belly sink, look up',{'abs':.6,'lowback':.4})])
N(S+'child',[('child','Hips to heels, reach long',{'lats':.8,'lowback':.5})])
N(S+'hipflex',[('hipA','Half kneel, squeeze the back glute',{'hipflex':.4,'glutes':.4}),('hipB','Shift forward until the front of the hip stretches',{'hipflex':.9,'quads':.5})])
N(S+'pike',[('stand','Stand tall, knees soft',{'hams':.2}),('standPike','Fold from the hips, let your head hang',{'hams':.9,'calves':.5,'lowback':.4})])
N(S+'squat',[('deepSquat','Heels down, elbows push the knees out',{'glutes':.6,'quads':.4,'calves':.5})])
for q in ['bl','tuckBL']: poses[q]={**poses[q],'j':{a:[c[0],round(c[1]-(poses[q]['j']['w'][1]-10),1)] for a,c in poses[q]['j'].items()}}
ex['assisted_oap']['note']='Hold a towel or band with your free hand. The lower you hold it, the harder it gets.'
# one-arm and straddle moves get their own arms and legs
def pose2(new,src,x): poses[new]={**poses[src],'x':x}
dn=[[60,27,61,39,'a'],[61,39,63,49,'f']]; up=[[58,16,59,28,'a'],[59,28,62,38,'f']]
pose2('oneHang','oneHang',dn); pose2('oapTop','oapTop',up)
pose2('oahs','oahs',[[60,56,60,51,'a'],[60,51,60,48,'f']]); pose2('oahsStraddle','oahsStraddle',[[60,56,60,51,'a'],[60,51,60,48,'f']])
pose2('oneLever','elbowLever',[[poses['elbowLever']['j']['s'][0],poses['elbowLever']['j']['s'][1],poses['elbowLever']['j']['s'][0]-11,poses['elbowLever']['j']['s'][1]-1,'a'],[poses['elbowLever']['j']['s'][0]-11,poses['elbowLever']['j']['s'][1]-1,poses['elbowLever']['j']['s'][0]-21,poses['elbowLever']['j']['s'][1]-2,'f']])
poses['sidePlank']={'j':dict(h=[27,54],s=[34,60],e=[34,71],w=[25,72],p=[56,64],k=[76,68],f=[95,71]),'pr':['floor'],'x':[[34,60,34,48,'a'],[34,48,34,38,'f']]}
for k in ['oa_active_hang','assisted_oap','negative_oap','one_arm_pullup']: ex[k]['gk']='free'
ex['oahs']['gk']='freeOut'; ex['straddle_oahs']['gk']='freeOut straddle'; ex['one_arm_elbow_lever'].update(gk='free',p=['oneLever']); ex['oael_straddle'].update(gk='free straddle',p=['oneLever'])
for k in ['straddle_hs','straddle_fl','straddle_bl','straddle_planche','straddle_planche_pushup','straddle_manna','straddle_compression','straddle_press','elevated_press','negative_press']: ex[k]['gk']='straddle'; ex[k].pop('note',None)
ex['side_plank'].pop('note',None); ex['oael_straddle'].pop('note',None)
used={p for e in ex.values() for p in e['p']}
R=lambda d:{k:({a:round(b,2) for a,b in v.items()} if k=='m' else v) for k,v in d.items()}
for e in ex.values(): e['ph']=[R(q) for q in e['ph']]
out={'poses':{k:v for k,v in poses.items() if k in used},'mus':old['mname'],'ex':ex}
root=os.path.dirname(os.path.dirname(HERE))
def frames(id):
    e=ex[id]; return [{'name':p,'j':poses[p]['j'],'pr':poses[p]['pr'],**({'x':poses[p]['x']} if 'x' in poses[p] else {}),'m':q['m'],**({'gk':e['gk']} if 'gk' in e else {})} for p,q in zip(e['p'],e['ph'])]
json.dump(out,open(root+'/src/data/demos.json','w'),separators=(',',':'))
figp=root+'/public/fig/fig3d.js'; src=open(figp).read()
idx=json.loads(re.search(r'var CLIP_INDEX = (\{.*?\});',src)[1])
with sync_playwright() as p:
    b,pg=open_page(p); made=[]
    if '--bake' in sys.argv:
        seen={}
        for id in ex:
            fr=frames(id)
            if len(fr)<2: continue
            h=pg.evaluate("f=>{const I=Fig3D._internals();return I.clipHash(I.clipKey(f))}",fr)
            if h in idx or h in seen: continue
            c=pg.evaluate("f=>{const c=Fig3D._internals().bakeClip(f);const r=c.report;delete c.report;return [JSON.stringify(c),JSON.stringify(r)]}",fr)
            open(f'{root}/public/fig/clips/{h}.js','w').write(f'__fig3dClip("{h}",{c[0]});'); seen[h]=1; made.append((id,h,c[1][:140]))
        for m in made: print(*m)
        idx.update(seen); src=re.sub(r'var CLIP_INDEX = \{.*?\};',lambda m:'var CLIP_INDEX = '+json.dumps(idx,separators=(',',':'))+';',src,count=1); open(figp,'w').write(src)
        b.close(); b,pg=open_page(p)
    os.makedirs(root+'/public/fig/stills',exist_ok=True); tot=0
    for id in ex:
        fr=frames(id); d=shot(pg,fr,len(fr)-1); open(f'{root}/public/fig/stills/{id}.webp','wb').write(d); tot+=len(d)
    print(len(ex),'stills',tot); b.close()
