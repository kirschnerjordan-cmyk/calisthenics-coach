# Builds src/data/lifts.json, the exercise library: every lift, where it is filed, and its figure if it has one.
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
 'scapular pull-up':'scap_pullup','single leg glute bridge':'sl_glute_bridge','standing calf raises':'x_calf_raise','standing dumbbell calf raise':'g_db_calf_raise',"farmer's walk":'g_farmer_carry','handstand push-ups':'whspu','push-ups with feet elevated':'decline_pushup',
 'incline push-up':'incline_pushup','single-arm push-up':'one_arm_pushup','straight-arm dumbbell pullover':'g_pullover','air bike':'bicycle_crunch','power clean':'g_power_clean','power snatch':'g_snatch','bent-arm dumbbell pullover':'g_pullover','triceps pushdown - v-bar attachment':'g_pushdown','triceps pushdown - rope attachment':'g_pushdown','full range-of-motion lat pulldown':'g_lat_pulldown','reverse flyes':'g_rear_delt_fly','ring dips':'ring_dip','muscle up':'muscle_up','bench dips':'bench_dip','straight-arm pulldown':'straight_arm_pulldown','russian twist':'russian_twist','parallel bar dip':'bar_dip',
 'butt lift (bridge)':'x_glute_bridge','kettlebell swing':'g_kb_swing','weighted pull ups':'weighted_pullup','inverted row':'aussie_row','ab roller':'ab_wheel_knees','hanging leg raise':'hanging_leg_raise','side bridge':'side_plank','wide-grip rear pull-up':'wide_pullup','decline push-up':'decline_pushup','jump squat':'jump_squat','freehand jump squat':'jump_squat',
 # 27 December 2026: 36 new figures, and names that turned out to be a move the app already shows
 'barbell lunge':'g_bb_lunge','barbell step ups':'g_bb_stepup','dumbbell step ups':'g_db_stepup','split squat with dumbbells':'g_db_bulgarian','standing barbell calf raise':'g_bb_calf_raise','narrow stance squats':'g_narrow_squat','wide stance barbell squat':'g_wide_squat','overhead squat':'g_oh_squat','plie dumbbell squat':'g_plie_squat','stiff-legged barbell deadlift':'g_stiff_deadlift','push press':'g_push_press','clean and press':'g_clean_press','standing dumbbell press':'g_db_stand_press','standing palms-in dumbbell press':'g_palms_in_press','arnold dumbbell press':'g_arnold_press','seated barbell military press':'g_seated_bb_press','wide-grip barbell bench press':'g_wide_bench','dumbbell bench press with neutral grip':'g_neutral_bench','incline dumbbell bench with palms facing in':'g_neutral_incline','hammer grip incline db bench press':'g_neutral_incline','incline dumbbell flyes':'g_incline_fly','reverse barbell curl':'g_reverse_curl','standing dumbbell reverse curl':'g_db_reverse_curl','close-grip standing barbell curl':'g_close_curl','wide-grip standing barbell curl':'g_wide_curl','seated dumbbell curl':'g_seated_db_curl','reverse grip bent-over rows':'g_reverse_row','reverse cable curl':'g_reverse_cable_curl','cable hammer curls - rope attachment':'g_rope_hammer_curl','reverse grip triceps pushdown':'g_reverse_pushdown','seated side lateral raise':'g_seated_lateral','dumbbell scaption':'g_scaption','standing dumbbell upright row':'g_db_upright_row','barbell shrug behind the back':'g_behind_shrug','close-grip front lat pulldown':'g_close_pulldown','underhand cable pulldowns':'g_underhand_pulldown','seated triceps press':'g_seated_triceps',
 'push-up wide':'wide_pushup','knee tuck jump':'tuck_jump','standing long jump':'broad_jump','front box jump':'box_jump','star jump':'star_jump','scissors jump':'split_jump','alternating split squat jumps':'split_jump','natural glute ham raise':'nordic_curl','floor glute-ham raise':'nordic_curl','incline push-up medium':'incline_pushup','body-up':'tiger_pushup','jackknife sit-up':'v_up','front squat (clean grip)':'g_front_squat'}
norm=lambda n:re.sub(r'[^a-z0-9]+',' ',n.lower()).strip()
out=[];seen=set();fell=[]
for i,(mus,eq) in OWN.items():
    n=NAME.get(i) or (own.get(i) or demos[i])['n'];assert i in demos,i
    out.append([n,GROUP[mus],mus,eq,i,1]);seen.add(norm(n))
TYPE={'strength':'strength','powerlifting':'strength','olympic weightlifting':'olympic','strongman':'strongman','plyometrics':'plyo'}
GEARS={'medicine ball':'medball','bands':'bands','exercise ball':'ball'}
out=[[r[0],r[1],r[2],r[3],r[4],'olympic' if r[4] in('g_power_clean','g_snatch') else 'strength'] for r in out]
alias=collections.defaultdict(list)
for x in src:
    if x['category'] in('stretching','cardio'):continue
    n=x['name'];low=n.lower()
    if norm(n) in seen:continue
    mus=x['primaryMuscles'][0];eq=GEARS.get(x['equipment']) or EQUIP[x['equipment']]
    fig=EXACT.get(low) or ''
    if fig and fig in OWN:alias[fig].append(n);seen.add(norm(n));continue
    assert not fig or fig in demos,fig
    # a lift with no figure of its own is listed with no picture: a near match is never shown in its place
    seen.add(norm(n));out.append([n,GROUP[mus],mus,eq,fig,TYPE[x['category']]])
for r in out:
    if r[4] and alias.get(r[4]):r.append(sorted(set(alias[r[4]])))
out.sort(key=lambda r:r[0].lower())
json.dump(out,open(ROOT+'/src/data/lifts.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(out),'lifts;',sum(1 for r in out if r[4]),'with a figure');print(collections.Counter(r[1] for r in out),collections.Counter(r[3] for r in out),collections.Counter(r[5] for r in out))
