# Builds src/data/lifts.json, the weights library: every lift, where it is filed, and the figure that shows it.
# Needs Free Exercise DB's dist/exercises.json (The Unlicense) as the first argument. Its photos are not used.
import json,re,sys,os,collections
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=HERE+'/../..'
src=json.load(open(sys.argv[1]));demos=json.load(open(ROOT+'/src/data/demos.json'))['ex'];own=json.load(open(ROOT+'/src/data/ex7.json'))
GROUP={'chest':'chest','lats':'back','middle back':'back','lower back':'back','traps':'back','shoulders':'shoulders','neck':'shoulders','biceps':'arms','triceps':'arms','forearms':'arms',
 'quadriceps':'legs','hamstrings':'legs','glutes':'legs','calves':'legs','adductors':'legs','abductors':'legs','abdominals':'core'}
EQUIP={'barbell':'barbell','e-z curl bar':'barbell','dumbbell':'dumbbell','cable':'cable','machine':'machine','kettlebells':'kettlebell','body only':'body',None:'body','bands':'other','medicine ball':'other','exercise ball':'other','other':'other','foam roll':'other'}
# the lifts with their own figure: id -> (muscle, equipment)
OWN={'g_deadlift':('hamstrings','barbell'),'g_rdl':('hamstrings','barbell'),'g_bb_row':('middle back','barbell'),'g_ohp':('shoulders','barbell'),'g_bb_curl':('biceps','barbell'),'g_upright_row':('shoulders','barbell'),'g_shrug':('traps','barbell'),'g_squat':('quadriceps','barbell'),
 'g_bench_press':('chest','barbell'),'g_close_bench':('triceps','barbell'),'g_db_bench':('chest','dumbbell'),'g_db_fly':('chest','dumbbell'),'g_skull_crusher':('triceps','barbell'),'g_pullover':('lats','dumbbell'),'g_lat_pulldown':('lats','cable'),'g_db_shoulder_press':('shoulders','dumbbell'),
 'g_db_curl':('biceps','dumbbell'),'g_hammer_curl':('biceps','dumbbell'),'g_lateral_raise':('shoulders','dumbbell'),'g_front_raise':('shoulders','dumbbell'),'g_rear_delt_fly':('shoulders','dumbbell'),'g_db_row':('middle back','dumbbell'),'g_kickback':('triceps','dumbbell'),'g_oh_triceps':('triceps','dumbbell'),
 'g_db_squat':('quadriceps','dumbbell'),'g_db_calf_raise':('calves','dumbbell'),'g_db_shrug':('traps','dumbbell'),'g_db_lunge':('quadriceps','dumbbell'),'g_farmer_carry':('forearms','dumbbell'),'g_pushdown':('triceps','cable'),'g_face_pull':('shoulders','cable'),'g_cable_curl':('biceps','cable'),
 'g_cable_fly':('chest','cable'),'g_seated_row':('middle back','cable'),'g_incline_press':('chest','barbell'),'g_incline_db_press':('chest','dumbbell'),'g_leg_extension':('quadriceps','machine'),'g_leg_curl':('hamstrings','machine'),'g_leg_press':('quadriceps','machine'),'g_hip_thrust':('glutes','barbell'),
 'g_front_squat':('quadriceps','barbell'),'g_power_clean':('hamstrings','barbell'),'g_snatch':('hamstrings','barbell'),'g_good_morning':('hamstrings','barbell'),'g_sumo_deadlift':('hamstrings','barbell'),'g_kb_swing':('glutes','kettlebell'),
 # moves the app already had a figure for
 'x_goblet_squat':('quadriceps','dumbbell'),'x_rdl':('hamstrings','dumbbell'),'x_calf_raise':('calves','body'),'weighted_pullup':('lats','other'),'weighted_dip':('triceps','other'),'straight_arm_pulldown':('lats','cable'),'strict_pullup':('lats','body'),'chinup':('biceps','body'),'bar_dip':('triceps','body'),'pushup':('chest','body'),
 'bulgarian_squat':('quadriceps','body'),'x_glute_bridge':('glutes','body'),'hanging_leg_raise':('abdominals','body'),'plank':('abdominals','body'),'crunch':('abdominals','body'),'russian_twist':('abdominals','body'),'ab_wheel_knees':('abdominals','other'),'aussie_row':('middle back','body'),'nordic_curl':('hamstrings','body'),'step_up':('quadriceps','body'),'bench_dip':('triceps','body')}
NAME={'x_rdl':'Dumbbell Romanian deadlift','weighted_pullup':'Weighted pull-up','weighted_dip':'Weighted dip','strict_pullup':'Pull-up','chinup':'Chin-up','bar_dip':'Dip','pushup':'Push-up','bulgarian_squat':'Bulgarian split squat','x_glute_bridge':'Glute bridge','hanging_leg_raise':'Hanging leg raise',
 'plank':'Plank','crunch':'Crunch','russian_twist':'Russian twist','ab_wheel_knees':'Ab wheel rollout','aussie_row':'Inverted row','nordic_curl':'Nordic curl','step_up':'Step-up','bench_dip':'Bench dip','straight_arm_pulldown':'Straight-arm pulldown','x_goblet_squat':'Goblet squat','x_calf_raise':'Calf raise'}
# FEDB names that are the same lift as a figure
EXACT={'barbell bench press - medium grip':'g_bench_press','dumbbell bench press':'g_db_bench','incline dumbbell press':'g_incline_db_press','barbell incline bench press - medium grip':'g_incline_press','dumbbell flyes':'g_db_fly','cable crossover':'g_cable_fly',
 'close-grip barbell bench press':'g_close_bench','wide-grip lat pulldown':'g_lat_pulldown','seated cable rows':'g_seated_row','bent over barbell row':'g_bb_row','bent over two-dumbbell row':'g_db_row','face pull':'g_face_pull','barbell shrug':'g_shrug','dumbbell shrug':'g_db_shrug',
 'sumo deadlift':'g_sumo_deadlift','romanian deadlift':'g_rdl','barbell deadlift':'g_deadlift','stiff-legged dumbbell deadlift':'x_rdl','good morning':'g_good_morning','barbell hip thrust':'g_hip_thrust','seated leg curl':'g_leg_curl','leg extensions':'g_leg_extension','leg press':'g_leg_press',
 'barbell squat':'g_squat','barbell full squat':'g_squat','front barbell squat':'g_front_squat','goblet squat':'x_goblet_squat','dumbbell squat':'g_db_squat','dumbbell lunges':'g_db_lunge','bodyweight squat':'bw_squat','standing military press':'g_ohp','barbell shoulder press':'g_ohp',
 'dumbbell shoulder press':'g_db_shoulder_press','seated dumbbell press':'g_db_shoulder_press','side lateral raise':'g_lateral_raise','front dumbbell raise':'g_front_raise','front two-dumbbell raise':'g_front_raise','barbell curl':'g_bb_curl','dumbbell bicep curl':'g_db_curl','hammer curls':'g_hammer_curl',
 'standing biceps cable curl':'g_cable_curl','triceps pushdown':'g_pushdown','ez-bar skullcrusher':'g_skull_crusher','lying triceps press':'g_skull_crusher','tricep dumbbell kickback':'g_kickback','standing dumbbell triceps extension':'g_oh_triceps','upright barbell row':'g_upright_row',
 'pullups':'strict_pullup','chin-up':'chinup','dips - triceps version':'bar_dip','pushups':'pushup','crunches':'crunch','sit-up':'situp','reverse crunch':'reverse_crunch','plank':'plank','mountain climbers':'mountain_climber','flutter kicks':'flutter_kicks','dead bug':'x_dead_bug',
 'scapular pull-up':'scap_pullup','muscle up':'muscle_up','single leg glute bridge':'sl_glute_bridge','standing calf raises':'x_calf_raise','standing dumbbell calf raise':'g_db_calf_raise',"farmer's walk":'g_farmer_carry','handstand push-ups':'whspu','push-ups with feet elevated':'decline_pushup',
 'incline push-up':'incline_pushup','single-arm push-up':'one_arm_pushup','straight-arm dumbbell pullover':'g_pullover','air bike':'bicycle_crunch','power clean':'g_power_clean','snatch':'g_snatch','bench dips':'bench_dip','straight-arm pulldown':'straight_arm_pulldown','russian twist':'russian_twist','ring dips':'ring_dip','parallel bar dip':'bar_dip',
 'butt lift (bridge)':'x_glute_bridge','kettlebell swing':'g_kb_swing','weighted pull ups':'weighted_pullup','inverted row':'aussie_row','ab roller':'ab_wheel_knees','hanging leg raise':'hanging_leg_raise','side bridge':'side_plank','wide-grip rear pull-up':'wide_pullup','decline push-up':'decline_pushup','jump squat':'jump_squat','freehand jump squat':'jump_squat'}
# never shown: no figure moves anything like these
DROP=r"wrist|finger|neck|throw|slam|toss|\bpass\b|sled|drag|sprint|drill|bound|\bhops?\b|skip|leap|hurdle|cone|carioca|butt kick|windmill|halo|get-up|bottoms|figure 8|pirate|wood ?chop|pallof|landmine|side bend|adduct|abduct|monster|tire|atlas|stone|yoke|keg|sandbag|rope climb|battling|balance|plate pinch|hand squeeze|stairs|car driver|circus|conan|judo|spell|spider crawl|otis|fallout|heel touch|around the world|chest push|bag thrust|isometric|jammer|rack delivery|arm drill|body-up|body tricep|pronation|supination|manual|claw|start technique|long jump|depth jump|box skip|step-up with knee|lunge pass|press sit-up|jerk dip|clock push|suspended|london|scissors"
# first match wins: (pattern on the name, or on "name|equipment" when it has a "|"), the closest figure
R=[
 # legs
 (r'ball leg curl','slider_ham_curl'),(r'leg curl|hamstring curl','g_leg_curl'),(r'leg extension','g_leg_extension'),(r'glute.ham|nordic','nordic_curl'),(r'calf.*shrug','g_shrug'),
 (r'(calf|calves).*\|dumbbell|calf raise on a dumbbell','g_db_calf_raise'),(r'calf|calves','x_calf_raise'),(r'leg press|hack squat|lying machine squat','g_leg_press'),
 (r'hip thrust|barbell glute bridge','g_hip_thrust'),(r'glute bridge|hip bridge','x_glute_bridge'),(r'glute kickback|cable kickback|hip extension','x_bird_dog'),
 (r'one.leg.*deadlift|one-legged deadlift|single.leg.*deadlift','x_sl_rdl'),(r'sumo','g_sumo_deadlift'),(r'(stiff|romanian).*\|(dumbbell|kettlebells)','x_rdl'),(r'stiff|romanian','g_rdl'),
 (r'good morning|hyperextension|pull through','g_good_morning'),(r'front.*squat|zercher|frankenstein|thruster','g_front_squat'),(r'(clean|snatch) deadlift','g_deadlift'),(r'snatch','g_snatch'),(r'clean','g_power_clean'),(r'deadlift|rack pull','g_deadlift'),(r'swing','g_kb_swing'),
 (r'goblet','x_goblet_squat'),(r'pistol|one leg barbell squat','pistol_squat'),(r'sissy','sissy_squat'),
 (r'split squat jump|split jump','split_squat'),(r'step.?ups?','step_up'),(r'(lunge|split squat).*\|(dumbbell|kettlebells)','g_db_lunge'),(r'single-leg split squat|bulgarian','bulgarian_squat'),(r'lunge|split squat','split_squat'),
 (r'jump squat|squat jump|box jump|bench jump|tuck jump|rocket jump|star jump','jump_squat'),(r'squat.*\|dumbbell','g_db_squat'),(r'squat.*\|kettlebells','x_goblet_squat'),(r'squat','g_squat'),
 # arms
 (r'rear delt','g_rear_delt_fly'),(r'incline.*bench.*\|dumbbell','g_incline_db_press'),(r'(bench press|floor press).*\|(dumbbell|kettlebells)','g_db_bench'),(r'push-?ups? - close','diamond_pushup'),
 (r'hammer','g_hammer_curl'),(r'curl.*\|cable','g_cable_curl'),(r'curl.*\|(dumbbell|kettlebells)','g_db_curl'),(r'curl','g_bb_curl'),
 (r'pushdown|push-down|pressdown','g_pushdown'),(r'kickback','g_kickback'),(r'skull|lying.*(tricep|triceps)|decline.*(tricep|triceps)|jm press|tate press|triceps press to chin|behind the head','g_skull_crusher'),
 (r'close-grip ez-bar press|reverse triceps bench','g_close_bench'),(r'tricep','g_oh_triceps'),
 # back
 (r'muscle.up','muscle_up'),(r'\bchins?\b|chin-up','chinup'),(r'wide.*pull-?up','wide_pullup'),(r'pull-?ups?\b','strict_pullup'),(r'straight-arm pulldown','straight_arm_pulldown'),(r'pulldown|pull-down','g_lat_pulldown'),(r'pullover','g_pullover'),
 (r'upright.*row','g_upright_row'),(r'incline bench pull','g_db_row'),(r'inverted row|mid row','aussie_row'),(r'\brows?\b.*\|(cable|machine)|leverage.*row','g_seated_row'),(r'\brows?\b.*\|(dumbbell|kettlebells)','g_db_row'),(r'\brows?\b','g_bb_row'),
 (r'shrug.*\|(dumbbell|kettlebells)','g_db_shrug'),(r'shrug','g_shrug'),(r'carry|walk','g_farmer_carry'),
 # shoulders
 (r'cable iron cross','g_cable_fly'),
 (r'face pull|rear delt|rear lateral|reverse.*fly|back flyes|external rotation|internal rotation|pull apart|bent over low-pulley','g_rear_delt_fly'),
 (r'front.*raise|straight raises|plate raise|scaption|shoulder raise|dumbbell raise|raise over head|iron cross|crucifix','g_front_raise'),(r'lateral|deltoid raise|power partials','g_lateral_raise'),
 (r'handstand','whspu'),(r'(shoulder press|military|jerk|push press|press).*\|(dumbbell|kettlebells)','g_db_shoulder_press'),
 # chest
 (r'plyo.*push|clap','clap_pushup'),(r'incline push','incline_pushup'),(r'decline push|feet on|feet elevated','decline_pushup'),(r'push-?ups? wide|wide.*push-?up','wide_pushup'),(r'close.*push-?up|push-ups - close','diamond_pushup'),(r'side plank','side_plank'),(r'push-?ups?\b','pushup'),
 (r'bench dip','bench_dip'),(r'\bdips?\b','bar_dip'),(r'shoulder press|military','g_ohp'),(r'(fly|flye|crossover|cross over|cable iron cross).*\|cable|cross over - with bands','g_cable_fly'),(r'fly|flye|butterfly','g_db_fly'),
 (r'incline.*\|dumbbell','g_incline_db_press'),(r'incline.*(press|bench)','g_incline_press'),(r'(bench|floor press|chest press).*\|(dumbbell|kettlebells)|floor press.*\|kettlebells','g_db_bench'),
 (r'bench press|chest press|floor press|board press|pin press|chain press|svend|smith.*press$|decline.*press','g_bench_press'),
 (r'shoulder press|military|jerk|push press|bradford|press behind|log lift|anti-gravity','g_ohp'),
 # core
 (r'rollout|ab wheel','ab_wheel_knees'),(r'hanging pike|toes','hanging_leg_raise'),(r'knee.*raise|hip raise','hanging_knee_raise'),(r'twist','russian_twist'),(r'cross-body crunch|elbow to knee|bicycle','bicycle_crunch'),
 (r'butt-ups|cocoons|leg tucks|tuck crunch','tuck_up'),(r'reverse crunch|leg pull-in|pull-in|lying leg raise|jackknife|leg lift','reverse_crunch'),(r'sit-?ups?','situp'),(r'plank','plank'),(r'crunch','crunch'),
]
norm=lambda n:re.sub(r'[^a-z0-9]+',' ',n.lower()).strip()
out=[];seen=set();fell=[]
for i,(mus,eq) in OWN.items():
    n=NAME.get(i) or (own.get(i) or demos[i])['n'];assert i in demos,i
    out.append([n,GROUP[mus],mus,eq,i,1]);seen.add(norm(n))
alias=collections.defaultdict(list)
for x in src:
    if x['category'] in('stretching','cardio'):continue
    n=x['name'];low=n.lower()
    if norm(n) in seen:continue
    mus=x['primaryMuscles'][0];grp=GROUP[mus];eq=EQUIP[x['equipment']];key=low+'|'+(x['equipment'] or 'body only')
    fig=EXACT.get(low);exact=1 if fig else 0
    if fig and fig in OWN:alias[fig].append(n);seen.add(norm(n));continue
    if not fig and re.search(DROP,low):fell.append(n);continue
    if not fig:
        for pat,f in R:
            if re.search(pat,key if '\\|' in pat else low):fig=f;break
    if not fig:fell.append(n);continue
    assert fig in demos,fig
    seen.add(norm(n));out.append([n,grp,mus,eq,fig,exact])
for r in out:
    if r[5] and alias.get(r[4]):r.append(sorted(set(alias[r[4]])))
out.sort(key=lambda r:r[0].lower())
json.dump(out,open(ROOT+'/src/data/lifts.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(out),'lifts;',sum(r[5] for r in out),'exact;',len(fell),'left out');print(collections.Counter(r[1] for r in out),collections.Counter(r[3] for r in out))
if '-v' in sys.argv:
    for r in out:print(('= ' if r[5] else '~ ')+r[4].ljust(22),r[0],'|',r[3])
if '-f' in sys.argv:print(fell)
if '-g' in sys.argv:
    by=collections.defaultdict(list)
    for r in out:
        if not r[5]:by[r[4]].append(r[0]+('' if r[3] in('barbell','body') else ' ['+r[3][:2]+']'))
    for k,v in by.items():print('\n## '+k+': '+'; '.join(v))
