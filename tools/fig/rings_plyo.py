# Rings and plyometrics: names, positions, captions, muscles and how-to.
# python3 rings_plyo.py writes them into source.json, src/data/demos.json and src/data/ex8.json.
# The plyometric moves themselves are in plyo.js; the ring positions are in poses.js under "rings".
import json,os
HERE=os.path.dirname(os.path.abspath(__file__))
NEW={}
def X(i,n,t,p,ph,how,bad,adv,rings=False,note=None):NEW[i]=dict(n=n,t=t,p=p,ph=[dict(c=c,m=m) for c,m in ph],i=how,x=bad,adv=adv,rings=rings,note=note)
LEGS=dict(quads=1,glutes=.9,calves=.8)
def legs(f,**more):return {**{k:round(v*f,2) for k,v in LEGS.items()},**more}

# ---------------- plyometrics ----------------
X('pogo_hop','Pogo hops','reps',[],[('Stand tall with a slight bend in your knees',{'calves':.3}),('Bounce off the balls of your feet, knees almost straight',{'calves':1,'quads':.4}),('Land on the balls of your feet and go straight into the next hop',{'calves':.9,'quads':.5})],
  ['Stand tall with your feet under your hips.','Hop off the balls of your feet. Your ankles do the work, and your knees stay almost straight.','Spend as little time on the floor as you can.','Stay tall and keep the hops small and quick.'],['Bending the knees a lot','Heels hitting the floor hard'],(3,30))
X('star_jump','Star jumps','reps',[],[('Stand with your feet together',legs(.2)),('Dip into a quarter squat',legs(.5)),('Jump and throw your arms and legs out wide',{**legs(1),'sdelt':.6}),('Bring your feet back together and land softly',legs(.6))],
  ['Stand with your feet together and arms by your sides.','Dip into a quarter squat.','Jump up and spread your arms and legs out wide, like a star.','Bring your feet back together before you land, and land with soft knees.'],['Landing with the feet still wide','Landing on stiff legs'],(3,15))
X('split_jump','Jump lunges','reps',[],[('Start at the bottom of a lunge',legs(.5)),('Drive up off both feet',legs(1)),('Switch your legs in the air',{**legs(.8),'hipflex':.6}),('Land in a lunge on the other side and sink into it',legs(.9))],
  ['Start in a lunge with your front thigh about level and your chest up.','Jump straight up off both feet.','Switch your legs in the air.','Land softly in a lunge on the other side and go straight into the next rep.'],['Front knee falling inward','Back knee hitting the floor','Leaning far forward'],(3,16))
X('broad_jump','Broad jumps','reps',[],[('Stand with your arms up',legs(.2)),('Swing your arms back and sit your hips back',{**legs(.5),'hams':.5}),('Throw your arms forward and jump out as far as you can',{**legs(1),'hams':.7}),('Land on both feet, hips back, and hold the landing',legs(.8))],
  ['Stand with your feet hip-width apart.','Swing your arms back and bend your hips and knees.','Throw your arms forward and jump out as far as you can.','Land on both feet with your knees bent and hold the landing without stepping.','Walk back and reset for each rep.'],['Falling forward or back on the landing','Knees falling inward','Landing on straight legs'],(3,6))
X('box_jump','Box jumps','reps',[],[('Stand an arm’s length from the box',legs(.2)),('Swing your arms back and dip',legs(.5)),('Jump and pull your knees up',{**legs(1),'hipflex':.6}),('Land with your whole foot on the box, then stand tall',legs(.7))],
  ['Use a box that does not slide. Start low: a step or a box below knee height.','Stand an arm’s length away. Swing your arms back and dip into a quarter squat.','Jump and land softly on top with your whole foot on the box.','Stand up tall, then step down one foot at a time. Do not jump down.'],['Landing with the heels off the box','Landing in a very deep squat, which means the box is too high','Jumping back down'],(3,8))
X('depth_jump','Depth jumps','reps',[],[('Stand on a low box',legs(.2)),('Step off. Do not jump off',legs(.3)),('Land on both feet and jump straight back up as fast as you can',{**legs(1)}),('Land softly and hold it',legs(.7))],
  ['Stand on a low box, around 30 cm. Higher is not better.','Step off and drop. Do not jump off.','Land on both feet and jump straight up the moment you touch the floor.','Land softly and reset. Keep the sets short so each jump stays fast.'],['Jumping off the box','Sinking into a deep squat on the floor','Knees falling inward'],(3,5))
X('skater_jump','Skater jumps','reps',[],[('Balance on one leg, hips back',{'glutes':.6,'quads':.5}),('Push off sideways',{'glutes':1,'quads':.9,'calves':.7,'adductors':.5}),('Fly sideways to the other leg',{'glutes':.6,'quads':.5}),('Land on the other leg and sink into it, the back leg behind you',{'glutes':1,'quads':.9,'adductors':.6})],
  ['Stand on one leg with your knee bent and your hips back.','Jump sideways as far as you can control.','Land on the other leg and let the free leg swing behind you.','Hold your balance for a moment, then jump back.'],['Landing knee falling inward','Landing on a straight leg','Short hops with no sideways push'],(3,16))
X('sl_hop','Single-leg hops','reps',[],[('Stand on one leg',{'calves':.3,'quads':.3}),('Bend the standing leg and swing your arms back',{'quads':.6,'glutes':.5,'calves':.4}),('Hop forward off that leg',{'quads':1,'glutes':.8,'calves':1}),('Land on the same leg and hold your balance',{'quads':.9,'glutes':.8,'calves':.7})],
  ['Stand on one leg.','Bend your knee, swing your arms back and hop forward.','Land on the same leg with a soft knee and hold your balance for a second.','Do all your reps on one leg, then switch.'],['Knee falling inward on landing','Hopping farther than you can land cleanly'],(3,8))
X('jump_180','180 jumps','reps',[],[('Stand with your feet hip-width apart',legs(.2)),('Dip and wind up',{**legs(.5),'obliques':.3}),('Jump straight up and turn half a circle',{**legs(1),'obliques':.6}),('Land facing the other way with soft knees',legs(.7))],
  ['Stand with your feet hip-width apart.','Dip into a quarter squat.','Jump straight up and turn your whole body half a circle.','Land softly facing the other way. Turn back the other direction on the next rep.'],['Turning before you leave the floor','Landing with twisted knees'],(3,10))
X('frog_jump','Frog jumps','reps',[],[('Deep squat, knees wide, hands toward the floor',{**legs(.5),'adductors':.4}),('Jump forward out of the squat',{**legs(1),'adductors':.5}),('Pull your knees up in the air',legs(.6)),('Land back in a deep squat',legs(.9))],
  ['Squat deep with your feet a little wider than your hips and your hands toward the floor.','Jump forward and up out of the squat.','Land softly back in the deep squat.','Go straight into the next jump.'],['Heels lifting in the squat','Knees falling inward','Rounding the back hard'],(3,10))
X('lateral_hop','Side-to-side hops','reps',[],[('Stand next to a line, knees soft',{'calves':.4,'quads':.3}),('Hop sideways over the line with both feet',{'calves':1,'quads':.6,'glutes':.5}),('Land and hop straight back',{'calves':.9,'quads':.6,'glutes':.5})],
  ['Stand next to a line on the floor with your feet together.','Hop sideways over it with both feet.','Hop straight back the moment you land.','Keep the hops low and quick. Count every landing.'],['Feet coming apart','Long pauses on the floor'],(3,20))
X('high_knees','High knees','time',[],[('Drive one knee up to hip height',{'hipflex':1,'quads':.6,'calves':.7,'abs':.5}),('Switch legs fast, staying on the balls of your feet',{'hipflex':.9,'quads':.6,'calves':.8,'abs':.5})],
  ['Run in place and lift each knee to hip height.','Stay on the balls of your feet.','Pump your arms and keep your chest up.','Go as fast as you can keep your knees high.'],['Leaning back','Knees dropping lower as you tire'],(3,40))
X('butt_kicks','Butt kicks','time',[],[('Kick one heel up toward your glutes',{'hams':1,'calves':.7,'quads':.3}),('Switch legs fast, staying on the balls of your feet',{'hams':.9,'calves':.8,'quads':.3})],
  ['Run in place and kick each heel up toward your glutes.','Keep your knees pointing down and your thighs almost still.','Stay on the balls of your feet and pump your arms.'],['Knees lifting forward','Leaning far forward'],(3,40))
X('power_skip','Power skips','reps',[],[('Step onto one leg',{'quads':.4,'glutes':.4,'calves':.4}),('Drive the other knee and the opposite arm up hard',{'calves':1,'glutes':.9,'quads':.8,'hipflex':.8}),('Hang in the air: go for height',{'hipflex':.6,'calves':.4}),('Land on the same leg, then step to the other side',{'quads':.7,'glutes':.6,'calves':.6})],
  ['Skip forward, and on each skip drive one knee and the opposite arm up as hard as you can.','Go for height, not distance.','Land on the leg you jumped from, step forward and skip off the other leg.'],['Low, shuffling skips','Arms staying still'],(3,12))
X('bounding','Bounding','reps',[],[('Push off one leg',{'glutes':.7,'quads':.6,'calves':.6}),('Drive the back leg through and extend fully',{'glutes':1,'quads':.8,'calves':.9,'hams':.7}),('Float: front knee up, back leg long',{'glutes':.4,'quads':.3}),('Land on the other foot and push straight off again',{'glutes':.9,'quads':.9,'calves':.8,'hams':.6})],
  ['Run with long, exaggerated strides, jumping from one foot to the other.','Push off hard and drive the front knee up.','Hang in the air for a moment on each stride.','Land on the middle of your foot and go straight into the next bound.'],['Reaching far out in front with the foot','Short quick steps with no air time'],(3,10))
X('jumping_jack','Jumping jacks','reps',[],[('Stand with your feet together, arms down',{'calves':.3}),('Jump your feet apart and swing your arms out',{'calves':.8,'sdelt':.7,'adductors':.4}),('Feet wide, hands overhead',{'calves':.6,'sdelt':.8,'glutes':.4}),('Jump your feet back together and bring your arms down',{'calves':.8,'adductors':.6,'sdelt':.4})],
  ['Stand with your feet together and arms by your sides.','Jump your feet out wide and bring your hands up overhead.','Jump your feet back together and bring your arms down.','Stay on the balls of your feet and keep a steady rhythm.'],['Landing flat-footed and heavy','Arms only going halfway up'],(3,30))
X('burpee','Burpees','reps',[],[('Stand tall',{'quads':.2}),('Squat and put your hands on the floor',{'quads':.6}),('Jump your feet back to a plank and lower your chest',{'chest':1,'triceps':.8,'abs':.7}),('Push up and jump your feet back to your hands',{'chest':.7,'abs':.8,'quads':.6}),('Jump up with your arms overhead',{'quads':1,'abs':.4})],
  ['Squat down and put your hands on the floor.','Jump your feet back into a plank.','Lower your chest to the floor and push back up.','Jump your feet up to your hands.','Jump straight up with your arms overhead, land softly and go again.'],['Hips sagging in the plank','Landing the jump on stiff legs','Feet landing far behind the hands'],(3,12))

# ---------------- rings ----------------
PULL=[('Hang from the rings with straight arms',{'lats':.55,'forearm':.4}),('Pull until the rings are at your chest, elbows down and back',{'lats':1,'biceps':1,'rhomb':.7,'forearm':.6})]
X('ring_pullup','Ring pull-ups','reps',['hang','pullTop'],PULL,
  ['Hang from the rings with straight arms.','Pull your shoulders down, then pull until the rings reach your chest.','Let the rings turn as you pull. Most people finish with palms facing in.','Lower all the way to straight arms.'],['Half reps','Swinging','Shrugging toward the ears'],(3,10),True)
X('ring_row','Ring rows','reps',['rowLow','rowTop'],[('Hang under the rings, body straight, heels on the floor',{'rhomb':.45,'lats':.4,'biceps':.35,'rdelt':.35}),('Pull the rings to your ribs and squeeze your shoulder blades together',{'rhomb':1,'lats':.9,'biceps':.8,'rdelt':.8})],
  ['Set the rings at about waist height. Hold them and walk your feet forward until you lean back.','Keep your body straight from heels to head.','Pull the rings to the sides of your ribs.','Lower until your arms are straight. Walk your feet farther forward to make it harder.'],['Hips sagging','Shrugging toward the ears','Elbows flaring far out'],(3,12),True)
PUSH=[('Top: arms locked, rings by your chest, body in a straight line',{'chest':.5,'fdelt':.5,'triceps':.7,'abs':.5}),('Bottom: chest between the rings, elbows close',{'chest':1,'fdelt':1,'triceps':.8,'abs':.7})]
X('ring_pushup','Ring push-ups','reps',['ringPU','ringPUBottom'],PUSH,
  ['Set the rings a little above the floor.','Hold them in a push-up position with your arms straight and your body in one line.','Lower your chest between the rings and keep them close to your sides.','Push back up and keep the rings from drifting apart.'],['Rings drifting out wide','Hips sagging','Rings shaking because they are set too low for now'],(3,12),True)
X('ring_plank','Ring plank','time',['ringPU'],[('Arms locked, rings still, body in a straight line',{'abs':1,'chest':.6,'fdelt':.6,'triceps':.6})],
  ['Set the rings a little above the floor.','Hold them in a push-up position with your arms locked.','Squeeze your glutes and abs and keep the rings still.'],['Hips sagging','Bent elbows'],(3,45),True)
X('ring_fly','Ring flyes','reps',['ringFlyTop','ringFlyBottom'],[('Top: arms straight under your shoulders',{'chest':.5,'fdelt':.4,'abs':.5}),('Open your arms out wide with a slight bend in the elbows, then squeeze back in',{'chest':1,'fdelt':.8,'biceps':.6,'abs':.7})],
  ['Start in a push-up position on low rings. Start from your knees or with the rings higher to make it easier.','Open your arms out to the sides with a slight bend in your elbows.','Go only as low as you can control.','Squeeze your arms back together under your chest.'],['Going lower than you can control','Elbows bending until it becomes a push-up','Hips sagging'],(3,8),True)
X('ring_rollout','Ring rollouts','reps',['abWheel','abWheelOut'],[('Kneel with your hands in the rings under your shoulders',{'abs':.5,'lats':.4}),('Reach forward until your body is long, then pull back with your abs',{'abs':1,'lats':.8,'serratus':.6,'triceps':.4})],
  ['Set the rings just above the floor and kneel behind them.','Hold the rings with straight arms and tuck your hips under.','Let your arms slide forward until your body is long.','Pull back with your abs. Do not let your lower back sag.'],['Lower back sagging','Hips staying back over the knees','Bending the arms to pull back'],(3,10),True)
X('ring_dip','Ring dips','reps',['ringSup','ringDipBottom'],[('Top: arms locked, rings close to your sides',{'chest':.5,'fdelt':.5,'triceps':.8,'lowtraps':.5}),('Bottom: shoulders just below elbows, rings still close',{'chest':1,'fdelt':1,'triceps':.9})],None,None,None,True)
X('ring_tuck_sit','Ring tuck sit','time',['ringTuckSup'],[('Arms locked, knees pulled up to your chest',{'abs':1,'hipflex':.9,'triceps':.7,'lowtraps':.5})],
  ['Hold a support on the rings with your arms locked.','Pull your knees up toward your chest.','Keep the rings close to your sides and your shoulders down.'],['Bent elbows','Shoulders shrugging up','Rings drifting out'],(3,20),True)
X('ring_lsit','Ring L-sit','time',['ringL'],[('Arms locked, legs straight out in front, rings close',{'hipflex':1,'abs':.9,'triceps':.7,'quads':.6})],
  ['Hold a support on the rings with your arms locked.','Lift your straight legs until they are level with the floor.','Push your shoulders down and keep the rings close to your sides.'],['Legs dropping below level','Bent knees','Leaning far back'],(3,20),True)
X('rto_support','Rings-turned-out support','time',['ringOut'],[('Arms locked, rings turned out so your palms face forward',{'triceps':1,'biceps':.8,'chest':.7,'fdelt':.6})],
  ['Hold a support on the rings with your arms locked.','Turn the rings out until your palms face forward.','Keep your elbows locked and your shoulders down.'],['Elbows bending','Rings turning back in as you tire','Shoulders shrugging up'],(3,30),True)
X('ring_inverted_hang','Inverted hang on rings','time',['invHang'],[('Upside down, body straight, arms straight by your sides',{'lats':.8,'abs':.8,'forearm':.7,'biceps':.5})],
  ['Hang from the rings and tuck your knees to your chest.','Roll back until you are upside down.','Straighten your body toward the ceiling, with the straps beside your legs.','Squeeze your glutes and look straight ahead. Come down slowly through the tuck.'],['Arching the back','Bent arms','Dropping out fast'],(3,20),True)
X('ring_german_hang','German hang on rings','time',['germanHang'],[('Hang behind the rings: front of the shoulders and biceps opened up',{'fdelt':.7,'chest':.6,'biceps':.6})],
  ['From an inverted hang, keep rolling back and let your feet drop behind you.','Lower slowly until your shoulders are stretched. Bend your knees to make it easier.','Hold, then pull back through the tuck.'],['Dropping into the stretch fast','Bent arms'],(3,20),True)
X('ring_skin_the_cat','Skin the cat on rings','reps',['germanHang'],[('Roll through between your arms into the German hang, then roll back',{'fdelt':.7,'chest':.6,'biceps':.6,'abs':.8})],
  ['Hang from the rings with straight arms.','Tuck your knees and roll your hips up between your arms.','Keep going and lower your feet behind you into a German hang.','Pull your hips back up and through to the start. That is one rep.'],['Dropping into the bottom fast','Bending the arms','Kicking to get over'],(3,5),True)
X('ring_back_lever','Back lever on rings','time',['bl'],[('Face down, body level and straight, arms straight',{'biceps':1,'fdelt':1,'chest':.9,'lowback':.6})],
  ['Go to an inverted hang on the rings.','Lower your body behind you, face down, until it is level with the floor.','Keep your arms straight and squeeze your glutes.','Raise back to the inverted hang to finish.'],['Hips piking','Arching hard','Bent arms'],(3,10),True)
X('ring_front_lever','Front lever on rings','time',['fl'],[('Face up, body level and straight, arms straight',{'lats':1,'abs':1,'rdelt':.7})],
  ['Hang from the rings with straight arms.','Pull your shoulders down and raise your whole body until it is level with the floor.','Keep your arms straight and your hips from dropping.'],['Hips sagging','Bent arms','Chin poking forward'],(3,8),True)

if __name__=='__main__':
    src=json.load(open(HERE+'/source.json'));dem=json.load(open(HERE+'/../../src/data/demos.json'));ex={}
    for i,e in NEW.items():
        main=sorted({m for q in e['ph'] for m in q['m']},key=lambda m:-max(q['m'].get(m,0) for q in e['ph']))
        assert len(main)<=4,(i,main)
        assert all(m in src['mus'] for m in main),(i,main)
        s=dict(p=e['p'],ph=e['ph'],main=main)
        if e['rings']:s['rings']=1
        if e['note']:s['note']=e['note']
        src['ex'][i]=s
        dem['ex'][i]=dict(ph=e['ph'],**({'note':e['note']} if e['note'] else {}))
        if e['i']:ex[i]=dict(id=i,n=e['n'],t=e['t'],i=e['i'],x=e['x'],adv=dict(sets=e['adv'][0],val=e['adv'][1]),step=5 if e['t']=='time' else 1)
    # the ring muscle-up plays on rings too
    src['ex']['ring_muscle_up']['rings']=1
    for d in(src,dem):
        d['ex']['ring_muscle_up'].pop('note',None)
        d['ex']['ring_muscle_up']['ph'][0]['c']='Hang from the rings with a false grip, arms straight'
        d['ex']['ring_muscle_up']['ph'][1]['c']='Pull high, rings to your chest'
        d['ex']['ring_muscle_up']['ph'][2]['c']='Turn over the rings and press to locked arms'
    json.dump(src,open(HERE+'/source.json','w'),ensure_ascii=False)
    json.dump(dem,open(HERE+'/../../src/data/demos.json','w'),ensure_ascii=False)
    json.dump(ex,open(HERE+'/../../src/data/ex8.json','w'),ensure_ascii=False)
    print(len(NEW),'moves;',len(ex),'new exercises')
