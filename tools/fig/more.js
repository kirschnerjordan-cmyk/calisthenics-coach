/* The exercise library's own figures, part 1: the building blocks, then lying, incline and floor presses.
   LIFT(names, {m: muscles, bad: mistakes, p: gear, v: camera, km: which caption goes with which position}, [caption, position], ...)
   Every name in one LIFT is the same movement. A lift that differs in grip, bench, gear or side has its own entry. */
(function(g){
const {GRIP,FLATT}=g.HANDS;g.MORE={};
const N={i:[-1,0,0],o:[1,0,0],b:[0,-.02,-1],f:[0,.05,1],d:[0,-1,0],u:[0,1,0]},nn=n=>typeof n==='string'?N[n]:n;
const G=(p,d,n,pole,o)=>({...GRIP,off:0,p,d,n:nn(n),pole,...o});
// a hand placed from its shoulder: x is an offset, or [x] for a fixed distance from the middle
const at=(x,dy,dz,d,n,pole,o)=>S=>G([Array.isArray(x)?x[0]:S[0]+x,S[1]+dy,S[2]+dz],d,n,pole,o);
const pt=(x,y,z,d,n,pole,o)=>()=>G([x,y,z],d,n,pole,o);
const two=f=>J=>({L:f(J.at('uarm','L'),J,'L'),R:f(J.at('uarm','R'),J,'R')});
const lr=(l,r)=>J=>({L:l(J.at('uarm','L'),J,'L'),R:r(J.at('uarm','R'),J,'R')});
const soft={free:1,off:0,curl:[14,18,12],thumb:[[.75,.2,.6],[.85,.25,.4],[.9,.25,.3]]};
const A={
 dn:(n='i',x=.06,dz=.03,dy=-.485)=>at(x,dy,dz,[0,-1,.02],n,[.5,.2,-1]),
 cu:(n='f',x=.04)=>at(x,n==='b'?-.10:-.07,n==='b'?.22:.20,[0,.9,-.4],n==='f'?[0,-.4,-.9]:n==='b'?[0,.4,.9]:'i',[.25,-1,-.25]),
 cl:(n='f',x=.05)=>at(x,n==='b'?-.48:-.485,n==='b'?.135:.075,[0,-1,.05],n==='i'?'i':[0,.05*(n==='f'?1:-1),n==='f'?1:-1],[.3,-.2,-1]),
 oh:(n=[0,0,1],x=[.21],dz=0,dy=.43)=>at(x,dy,dz,[0,1,0],n,[1,-.2,-.2]),
 sl:(n=[0,0,1],x=.13,dz=.05,dy=0)=>at(x,dy,dz,[0,1,0],n,n==='i'?[.6,-1,.35]:[.9,-1,.1]),
 rk:()=>at(-.02,-.10,.17,[-.12,.95,-.12],'i',[.25,-1,.1]),            // kettlebell at the shoulder
 fr:(n='d',x=0,dy=-.03,dz=.475)=>at(x,dy,dz,[0,0,1],n,[.8,-.4,-.2]),
 la:(dy=-.05)=>at(.455,dy,.06,[1,-.08,.05],'d',[.2,.3,-1]),
 side:()=>S=>({...soft,p:[S[0]+.11,S[1]-.47,S[2]+.03],d:[0,-1,.1],n:N.i,pole:[.6,-.3,-1]}),
 hip:()=>(S,J,s)=>{const p=J.at('pelvis',''),H=J.at('thigh',s),K=J.at('shin',s),l=Math.hypot(K[1]-H[1],K[2]-H[2]),f=(K[2]-H[2])/l;
  // with a bent hip the hand rests on top of the thigh instead
  if(f>.62){const c=(H[1]-K[1])/l,t=.62,w=.088;return{...soft,free:0,p:[H[0]+(K[0]-H[0])*t+.02,H[1]+(K[1]-H[1])*t+f*w,H[2]+(K[2]-H[2])*t+c*w-.06],d:[-.1,-c,f],n:[0,-f,-c],pole:[.9,.1,-.6],curl:[14,18,12]};}
 return{...soft,free:0,p:[.205,p[1]+.075,p[2]+.045],d:[-.55,-.45,.7],n:[-.8,-.3,-.5],pole:[1,.1,-.5],curl:[20,24,16]};},
 flat:(x,y,z,d=[-.05,0,1],pole=[.5,.2,-1])=>()=>({p:[x,y+.052,z],off:0,d,n:N.d,pole,curl:[8,-6,-6],thumb:FLATT}),
 ear:()=>(S,J,s)=>{const q=J.q('head'),sg=s==='L'?1:-1,H=J.at('head',s),l=(x,y,z)=>{const v=new THREE.Vector3(x*sg,y,z).applyQuaternion(q);return[v.x*sg,v.y,v.z];},w=l(.135,.035,.055);return{off:0,p:[H[0]+w[0],H[1]+w[1],H[2]+w[2]],d:l(-.22,.62,-.72),n:l(-1,-.1,.1),pole:l(1,.25,.1),curl:[10,12,8]};},
 floor:()=>S=>({p:[.30,.055,S[2]+.45],off:0,d:[.1,0,1],n:N.d,pole:[.8,-.6,0],curl:[4,4,4],thumb:FLATT}),
};
// bar across the upper back
A.back=(a=.5)=>at([.36],-.035,-.065,[0,a>.6?.6:.85,-a],[0,a,a>.6?.6:.85],[.35,-1,-.45]);
A.rack=()=>at([.25],0,.02,[0,.35,-.95],[0,.95,.35],[.35,-.2,1]);     // bar on the front of the shoulders
const SPH=[-2,-3,-3,-12,-12],SPS=[-2,-4,-4,-10,-12];
const B={
 st:(o)=>({k:'stand',wide:.13,out:8,pitch:0,hip:2,knee:4,...o}),
 lean:(o)=>({k:'stand',wide:.13,out:8,pitch:8,hip:10,knee:8,...o}),
 bent:(o)=>({k:'stand',wide:.13,out:8,pitch:66,hip:82,knee:24,sp:SPH,...o}),
 dl:(o)=>({k:'stand',wide:.13,out:8,pitch:62,hip:128,knee:98,sp:[-2,-3,-3,-14,-16],...o}),
 mid:(o)=>({k:'stand',wide:.13,out:8,pitch:44,hip:74,knee:36,sp:[-2,-3,-3,-10,-12],...o}),
 sq:(o)=>({k:'stand',wide:.19,out:16,pitch:36,hip:112,knee:120,sp:SPS,...o}),
 sq0:(o)=>({k:'stand',wide:.19,out:16,pitch:0,hip:2,knee:4,...o}),
 half:(o)=>({k:'stand',wide:.17,out:12,pitch:26,hip:66,knee:70,sp:[-2,-3,-3,-6,-8],...o}),
 // front foot flat, back foot on its toes
 split:(dn,o)=>({as:dn?'lungeBottom':'lungeTop',...o}),
 seat:(o)=>({k:'raw',root:[0,.565,0],L:{ankle:[.15,.082,.40],pole:[.1,.4,1],foot:0,out:6},...o}),
 lie:(o)=>({k:'raw',pitch:-90,sp:[0,0,0,4,4],floor:'torso',lie:.46,sz:-.52,L:{ankle:[.24,.082,.40],pole:[.2,1,.7],foot:0,out:14},...o}),
 floor:(o)=>({k:'raw',pitch:-90,sp:[0,0,0,4,4],floor:'torso',sz:-.47,L:{ankle:[.13,.085,.50],pole:[0,1,.2],foot:0},...o}),
 inc:(o)=>({k:'raw',root:[0,.56,0],pitch:-52,sp:[0,0,0,10,14],L:{ankle:[.2,.082,.44],pole:[.2,.5,1],foot:0,out:10},...o}),
 dec:(o)=>({k:'raw',root:[0,.70,.10],pitch:-108,sp:[0,0,0,8,8],L:{ankle:[.12,.50,.66],pole:[.1,1,.5],foot:-20},...o}),
 // chest on a sloped pad, head up
 pinc:(o)=>({k:'raw',root:[0,.80,-.12],pitch:48,sp:[-2,-2,-2,-8,-10],L:{ankle:[.17,.16,-.52],pole:[.1,-.2,1],foot:46,toe:-34},...o}),
 // face down on a high flat bench
 prone:(o)=>({k:'raw',pitch:89,sp:[0,0,0,-6,-8],floor:'torso',lie:.80,sz:.42,L:{hip:0,knee:3,add:1,foot:55},...o}),
 kneel:(o)=>({k:'raw',kneel:0,kz:0,pitch:0,L:{hip:0,knee:90,add:3,foot:46},...o}),
 hkneel:(o)=>({k:'raw',root:[0,.50,0],L:{ankle:[.10,.082,.42],pole:[.05,.3,1],foot:0},R:{hip:-4,knee:88,add:1,foot:46},...o}),
 side:(o)=>({k:'raw',roll:-90,L:{hip:22,knee:40,add:-3,foot:10},R:{hip:20,knee:38,add:-15,foot:10},floor:'side',...o}),
};
const P={bench:['bench',.46,-.98,.27,.15],seat:['bench',.46,-.20,.22,.19],seatback:['slab',.44,-.20,1.12,-.27,.17,.06],
 inc:[['bench',.455,-.16,.24,.17],['slab',.44,-.15,.99,-.87,.16,.07],['rod',0,0,-.74,0,.90,-.74,.022]],
 dec:[['slab',.57,.32,.31,-.86,.16,.07],['rod',0,0,.24,0,.55,.24,.024],['rod',0,0,-.70,0,.32,-.70,.024],['rod',0,.55,.26,0,.62,.60,.02],['rod',-.2,.60,.60,.2,.60,.60,.045,0]],
 pinc:[['slab',.62,-.02,1.17,.52,.15,.07],['bench',.60,-.34,-.06,.13],['rod',0,0,.36,0,.98,.36,.024],['rod',-.2,.03,.36,.2,.03,.36,.024,0]],
 prone:[['bench',.79,-.50,.50,.15]],bb:['bb'],ez:['bb',.11,.62,.46,1],db:['db'],gob:['goblet'],kbs:['kbs']};
const mus=(s,k)=>Object.fromEntries(s.split(' ').map(t=>{const m=/^([a-z]+)([.\d]*)$/.exec(t);return[m[1],Math.round((m[2]?+m[2]:1)*k*100)/100];}));
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');
const LIFT=(names,o,...ks)=>{const nm=names.split('|'),id=o.id||'g_'+slug(nm[0]);if(g.MORE[id])throw Error('twice '+id);
 const caps=[],p=[],km=o.km||ks.map((_,i)=>i);
 ks.forEach(([c,q],i)=>{const n=id+'#'+i;p.push(n);if(c)caps.push(c);g.POSE_TABLE[n]={_m:1,view:o.v??1.05,props:o.p||[],...q};});
 const top=o.at??Math.max(...km);
 g.MORE[id]={pic:o.at,n:nm[0],names:nm,p,km,note:o.note,ph:caps.map((c,i)=>({c,m:mus(o.m,o.even?1:i===top||caps.length===1?1:caps.length>2&&i===top-1?.7:.45)})),bad:(o.bad||'').split('|').filter(Boolean)};};
g.K={N,G,at,pt,two,lr,soft,A,B,P,LIFT,FLATT};

// ---------- flat bench ----------
const up=(x,dy=.45,dz=.02,n=[0,0,1],pole=[1,-.3,.3])=>two(at(x,dy,dz,[0,1,0],n,pole));
const BAD='Elbows flaring straight out|Bouncing the weight off the chest|Feet lifting off the floor',CH='chest fdelt.7 triceps.6',TR='triceps chest.6 fdelt.5';
const pair=(names,o,body,top,low,ct='Straight arms, weight over the shoulders',cl='Lower under control to the chest')=>LIFT(names,{m:CH,bad:BAD,v:1.25,...o},[ct,body({hands:top})],[cl,body({hands:low})]);
const lo=(x=[.31],dy=.07,dz=.12,n=[0,0,1],pole=[1,-.75,.3])=>up(x,dy,dz,n,pole);
const BT=up([.30],.44),BL=lo();
pair('Bench Press with Chains',{p:[P.bench,P.bb,['chains',.62]]},B.lie,BT,BL,'Straight arms: most of the chain is off the floor','Chain piles up on the floor as the bar comes down');
pair('Bench Press - With Bands',{p:[P.bench,P.bb,['barband',.02]]},B.lie,BT,BL,'Straight arms, bands stretched tight','Bands loosen as the bar reaches the chest');
pair('Reverse Band Bench Press',{p:[P.bench,P.bb,['barband',2.3]]},B.lie,BT,BL,'Straight arms, bands almost slack','Bands from above help most at the chest');
pair('Barbell Guillotine Bench Press|Neck Press',{p:[P.bench,P.bb],note:'Hard on the shoulders and risky near the throat. Use a light weight and a spotter.',bad:'Going heavy|No spotter or safety pins|Dropping the bar toward the neck'},B.lie,BT,lo([.33],.09,-.01,[0,0,1],[1,-.7,0]),undefined,'Bar comes down high on the chest, elbows wide');
pair('Board Press',{p:[P.bench,P.bb,['brd',0,.745,-.36,.14,.075,.34]],m:TR},B.lie,BT,lo([.31],.155,.12),undefined,'Stop on the board, then press');
pair('Pin Presses',{p:[P.bench,P.bb,['rod',.80,0,-.48,.80,1.3,-.48,.022],['rod',.80,.80,-.62,.80,.80,-.12,.018]],m:TR},B.lie,BT,lo([.31],.20,.10),undefined,'Start from a dead stop on the pins');
pair('Reverse Triceps Bench Press',{p:[P.bench,P.bb],m:TR},B.lie,up([.17],.45,.02,[0,0,-1],[.4,-.4,1]),lo([.18],.08,.15,[0,0,-1],[.35,-1,.6]),'Palms face you, straight arms','Elbows close, bar to the lower chest');
pair('Close-Grip EZ-Bar Press',{p:[P.bench,P.ez],m:TR},B.lie,up([.11],.45),lo([.12],.08,.14,[0,0,1],[.45,-1,.6]),'Hands close, straight arms','Bar to the lower chest, elbows tucked');
pair('Close-Grip Dumbbell Press',{p:[P.bench,P.db],m:TR},B.lie,up([.075],.46,.02,'i',[.9,-.3,.3]),lo([.085],.12,.12,'i',[.8,-1,.5]),'Dumbbells pressed together, palms in','Lower them to the chest, still touching');
pair('Chain Press',{p:[P.bench,['chainh']]},B.lie,up([.20],.45),lo([.33],.06,.06,[0,0,1],[1,-.8,.25]),'Straight arms, chains hanging from the handles','Lower until chain rests on the floor');
LIFT('One Arm Dumbbell Bench Press',{m:'chest triceps.6 fdelt.6 obliques.4',bad:'Body rolling toward the weight|Elbow flaring straight out|Bouncing at the bottom',v:1.25,p:[P.bench,['db','L']]},['One arm straight, other hand on your stomach',B.lie({hands:lr(at([.20],.45,0,[0,1,0],[0,0,1],[1,-.3,.3]),()=>rest)})],['Lower to the side of the chest, body stays flat',B.lie({hands:lr(at([.33],.06,.06,[0,1,0],[0,0,1],[1,-.8,.25]),()=>rest)})]);
var rest={off:0,p:[.06,.735,-.22],d:[-.9,-.1,.2],n:[0,-1,0],pole:[1,.1,.2],curl:[8,8,6],thumb:FLATT};
const fly=(x=.44,dy=.04,dz=.02)=>two(at(x,dy,dz,[1,.25,0],[0,1,0],[.4,-1,.1]));
const FB='Bending the elbows into a press|Dropping the arms too low|Letting the weights bang together';
LIFT('One-Arm Flat Bench Dumbbell Flye',{m:'chest fdelt.6 biceps.3',bad:FB,v:1.25,p:[P.bench,['db','L']]},['Arm up, palm facing in',B.lie({hands:lr(at([.09],.46,0,[0,1,0],'i',[1,-.4,.1]),()=>rest)})],['Open one arm wide, elbow a little bent',B.lie({hands:lr(at(.44,.04,.02,[1,.25,0],'u',[.4,-1,.1]),()=>rest)})]);
LIFT('Flat Bench Cable Flyes',{m:'chest fdelt.6 biceps.3',bad:FB,v:1.0,p:[P.bench,['xcable',.16,1.15,-.50]],at:1},['Arms open wide, chest stretched',B.lie({hands:fly()})],['Bring the hands together over the chest',B.lie({hands:two(at([.075],.46,0,[0,1,0],'i',[1,-.4,.1]))})]);
LIFT('Around The Worlds',{m:'chest fdelt.8',bad:'Going too heavy|Bending the elbows a lot|Rushing the circle',v:.7,p:[P.bench,P.db]},['Arms by your thighs, palms up',B.lie({hands:two(at(.09,.06,.47,[.1,0,1],'u',[1,-.3,0]))})],['Sweep wide, level with the shoulders',B.lie({hands:two(at(.46,.05,.0,[1,.05,0],'u',[.1,-1,.3]))})],['Arms meet over the head',B.lie({hands:two(at([.13],.06,-.46,[-.1,0,-1],'u',[1,-.3,0]))})]);
const LIET='Upper arms moving|Elbows flaring wide|Lowering too fast';
const sk=(names,p,xt,xl,o={},cl='Bend only the elbows')=>LIFT(names,{m:'triceps forearm.3',bad:LIET,v:1.25,p,...o},['Straight arms, elbows point up',B.lie({hands:o.t||two(at(xt,.455,-.06,[0,1,0],o.n||[0,0,1],[.3,-.2,1]))})],[cl,B.lie({hands:o.l||two(at(xl,.13,-.30,[0,-.2,-1],o.n?[-1,0,0]:[0,1,-.2],[.15,1,.15]))})]);
sk('Lying Dumbbell Tricep Extension',[P.bench,P.db],[.16],[.17],{n:'i'},'Bend only the elbows, dumbbells beside the ears');
sk('Dumbbell Tricep Extension -Pronated Grip',[P.bench,P.db],[.16],[.17],{},'Palms forward, bend only the elbows');
sk('Lying Close-Grip Barbell Triceps Extension Behind The Head',[P.bench,P.ez],[.10],[.10],{t:two(at([.10],.44,-.14,[0,1,-.2],[0,.2,1],[.3,-.2,1])),l:two(at([.10],.02,-.42,[0,-.6,-1],[0,1,-.6],[.2,1,-.1]))},'Lower the bar behind the head');
sk('Lying Close-Grip Barbell Triceps Press To Chin',[P.bench,P.ez],[.10],[.10],{t:two(at([.10],.46,-.02,[0,1,0],[0,0,1],[.35,-.3,1])),l:two(at([.10],.17,-.14,[0,.35,-1],[0,1,.35],[.3,.4,1]))},'Bar comes down to the chin, elbows still');
sk('JM Press',[P.bench,P.bb],[.15],[.15],{m:'triceps chest.5 fdelt.4',t:two(at([.15],.45,.02,[0,1,0],[0,0,1],[.5,-.4,1])),l:two(at([.15],.17,.03,[0,.6,-.8],[0,.8,.6],[.45,-.35,1]))},'Bar to the upper chest, elbows forward');
sk('Band Skull Crusher',[P.bench,['band',0,.12,-1.25]],[.10],[.10],{n:'i'},'Hands come back beside the head');
sk('Cable Lying Triceps Extension',[P.bench,['cable',.16,-1.35,.16]],[.11],[.11],{});
sk('Chain Handle Extension',[P.bench,['chainh']],[.15],[.16],{},'Bend only the elbows, chain gathers on the floor');
LIFT('One Arm Pronated Dumbbell Triceps Extension',{m:'triceps forearm.3',bad:LIET,v:1.1,p:[P.bench,['db','L']]},['One arm straight up, palm toward your feet',B.lie({hands:lr(at([.13],.455,0,[0,1,0],[0,0,1],[1,-.2,.2]),()=>rest)})],['Lower it across the chest, elbow still',B.lie({hands:lr(at([-.08],.20,.04,[-1,-.1,.1],[0,.1,1],[1,.8,.0]),()=>rest)})]);
LIFT('One Arm Supinated Dumbbell Triceps Extension',{m:'triceps forearm.3',bad:LIET,v:1.1,p:[P.bench,['db','L']]},['One arm straight up, palm toward your face',B.lie({hands:lr(at([.13],.455,0,[0,1,0],[0,0,-1],[1,-.2,.2]),()=>rest)})],['Lower it across the chest, elbow still',B.lie({hands:lr(at([-.08],.20,.04,[-1,-.1,.1],[0,-.1,-1],[1,.8,.0]),()=>rest)})]);
LIFT('Tate Press',{m:'triceps chest.5',bad:'Elbows drifting in|Going too heavy|Dropping the weights on the chest',v:.8,p:[P.bench,P.db]},['Straight arms, palms toward your feet',B.lie({hands:two(at([.15],.45,.04,[0,1,0],[0,0,1],[1,-.2,0]))})],['Elbows out, dumbbells down to the chest',B.lie({hands:two(at([.075],.13,.10,[-.5,-.85,0],[0,0,1],[1,.6,0]))})]);
const pull=(names,p,o,body,top,low)=>LIFT(names,{m:'lats chest.8 triceps.5',bad:'Bending the elbows a lot|Arching the lower back|Lowering past a comfortable stretch',v:1.25,p,...o},['Weight over the chest, elbows a little bent',body({hands:top})],['Arms reach back behind the head',body({hands:low})]);
pull('Bent-Arm Barbell Pullover',[P.bench,P.bb],{},B.lie,up([.19],.40,.0,[0,0,1],[1,-.1,.4]),two(at([.19],.0,-.40,[0,-.2,-1],[0,1,-.2],[.7,1,.1])));
pull('Wide-Grip Decline Barbell Pullover',[...P.dec,P.bb],{},B.dec,up([.36],.40,.0,[0,0,1],[1,-.1,.4]),two(at([.36],.0,-.40,[0,-.2,-1],[0,1,-.2],[.8,1,.1])));
LIFT('Front Raise And Pullover',{m:'lats chest.8 fdelt.7',bad:'Bending the elbows|Swinging the bar|Arching the lower back',v:1.25,p:[P.bench,P.bb]},['Bar on the thighs, arms long',B.lie({hands:two(at([.18],.09,.47,[0,0,1],'d',[1,.2,.1]))})],['Lift it in an arc over the chest',B.lie({hands:up([.18],.46,.0)})],['Carry on until it is behind the head',B.lie({hands:two(at([.18],.02,-.45,[0,0,-1],[0,1,0],[.8,1,.1]))})]);
LIFT('Lying Supine Dumbbell Curl',{m:'biceps forearm.5',bad:'Elbows lifting|Swinging the weights|Bench too low for straight arms',v:1.2,p:[['bench',.62,-.98,.27,.15],P.db]},['Arms hang straight beside the bench',B.lie({lie:.62,hands:two(at(.12,-.42,.18,[0,-1,.2],[0,.2,1],[.3,-.1,-1]))})],['Curl up, upper arms still',B.lie({lie:.62,hands:two(at(.10,.08,.20,[0,.95,-.3],[0,-.3,-.95],[.4,-1,.0]))})]);
LIFT('Lying Close-Grip Bar Curl On High Pulley',{m:'biceps forearm.5',bad:'Elbows dropping|Pulling with the shoulders|Letting the bar snap back',v:1.2,p:[P.bench,['cable',2.05,-.50,.14,-1.35]]},['Arms straight up to the bar, palms toward you',B.lie({hands:up([.09],.46,.0,[0,0,-1],[1,-.2,.3])})],['Curl it down to the forehead, elbows up',B.lie({hands:two(at([.09],.27,-.20,[0,.3,-1],[0,-1,-.3],[.35,.35,1]))})]);
LIFT('Lying Cable Curl',{m:'biceps forearm.5',bad:'Elbows lifting off the floor|Jerking the weight|Shoulders rolling up',v:1.2,p:[['cable',.12,1.25,.16]]},['Lie flat, straight arms toward the cable',B.floor({L:{ankle:[.12,.07,.80],pole:[0,1,0],foot:-55},hands:two(at([.13],.09,.47,[0,.1,1],[0,1,-.1],[1,-.5,0]))})],['Curl to the chest, elbows on the floor',B.floor({L:{ankle:[.12,.07,.80],pole:[0,1,0],foot:-55},hands:two(at([.13],.22,.12,[0,.75,-.65],[0,-.65,-.75],[.4,-1,.6]))})]);

// ---------- floor press ----------
const fl=(names,o,top,low,body=B.floor)=>pair(names,{bad:'Bouncing the elbows off the floor|Elbows flaring straight out|Wrists bending back',m:'triceps chest.8 fdelt.5',...o},body,top,low,o.ct||'Straight arms',o.cl||'Upper arms rest on the floor, then press');
const FLB=lo([.31],.27,.10),FLD=x=>lo([.34],.24,.05,[0,0,1],[1,-1,.15]);
fl('Floor Press',{p:[P.bb]},BT,FLB);fl('Floor Press with Chains',{p:[P.bb,['chains',.62]]},BT,FLB);
fl('Dumbbell Floor Press',{p:[P.db]},up([.20],.45,0),FLD());
const onef=(o)=>[lr(at([.17],.45,0,[0,1,0],o||[0,0,1],[1,-.3,.3]),A.floor()),lr(at(.17,.24,.06,[0,1,0],o||[0,0,1],[1,-1,.2]),A.floor())];
{const[t,l]=onef();fl('One Arm Floor Press',{p:[['bb1','L']],m:'triceps chest.8 fdelt.5 obliques.4'},t,l);}
{const[t,l]=onef('i');fl('One-Arm Kettlebell Floor Press',{p:[['kbs','L']],m:'triceps chest.8 fdelt.5 obliques.4'},t,l);
 const X=o=>B.floor({R:{ankle:[.14,.07,.80],pole:[0,1,0],foot:-55},L:{ankle:[-.12,.085,.42],pole:[-.4,1,.1],foot:0},tw:-14,...o}),e=(d)=>lr(at([.17],.45,0,[0,1,0],'i',[1,-.3,.3]),A.floor());
 fl('Extended Range One-Arm Kettlebell Floor Press',{p:[['kbs','L']],m:'triceps chest.8 fdelt.5 obliques.4',ct:'Bent knee crosses over, reach the bell high',cl:'Lower until the upper arm touches the floor'},J=>{const h=t(J);h.L.p[1]+=.02;return h;},l,X);
 const Y=o=>B.floor({R:{ankle:[.12,.07,.80],pole:[0,1,0],foot:-55},L:{ankle:[-.20,.10,.72],pole:[0,1,0],foot:-55},...o});
 fl('Leg-Over Floor Press',{p:[['kbs','L']],m:'triceps chest.8 fdelt.5 obliques.4',ct:'Working leg crossed over the other, arm straight'},t,l,Y);
 LIFT('Alternating Floor Press',{m:'triceps chest.8 fdelt.5',bad:'Elbows bouncing off the floor|Wrists bending back|Rushing the switch',v:1.1,p:[P.kbs],km:[0,1,0,1]},['Both arms straight',B.floor({hands:up([.20],.45,0,'i')})],['One bell down, the other stays up',B.floor({hands:lr(at(.17,.24,.06,[0,1,0],'i',[1,-1,.2]),at([.20],.45,0,[0,1,0],'i',[1,-.3,.3]))})],['',B.floor({hands:up([.20],.45,0,'i')})],['',B.floor({hands:lr(at([.20],.45,0,[0,1,0],'i',[1,-.3,.3]),at(.17,.24,.06,[0,1,0],'i',[1,-1,.2]))})]);}

// ---------- incline and decline ----------
const INB='Bench set too steep|Bouncing off the chest|Arching off the pad';
LIFT('Incline Cable Chest Press',{m:'chest fdelt.9 triceps.6',bad:INB,v:.8,p:[...P.inc,['xcable',.45,1.1,-.75]],at:1},['Handles beside the upper chest',B.inc({hands:up([.34],.08,.10,[0,0,1],[1,-.85,-.1])})],['Press up to straight arms',B.inc({hands:up([.12],.46,.06,[0,0,1],[1,-.3,.2])})]);
LIFT('Incline Cable Flye',{m:'chest fdelt.7 biceps.3',bad:FB,v:.8,p:[...P.inc,['xcable',.16,1.15,-.5]],at:1},['Arms open wide, elbows soft',B.inc({hands:two(at(.44,.05,.05,[1,.25,0],'u',[.4,-1,.1]))})],['Hands meet over the upper chest',B.inc({hands:two(at([.075],.46,.05,[0,1,0],'i',[1,-.4,.1]))})]);
LIFT('Incline Dumbbell Flyes - With A Twist',{m:'chest fdelt.7 biceps.3',bad:FB,v:.9,p:[...P.inc,P.db],at:1},['Arms open wide, palms up',B.inc({hands:two(at(.44,.05,.05,[1,.25,0],'u',[.4,-1,.1]))})],['Turn the hands as they meet, little fingers in',B.inc({hands:two(at([.10],.46,.05,[0,1,0],[0,0,-1],[1,-.4,.1]))})]);
const itr=(names,p,body,x,o={})=>LIFT(names,{m:'triceps forearm.3',bad:LIET,v:1.2,p,...o},['Straight arms, elbows point up',body({hands:two(at(x,.455,-.04,[0,1,0],o.n||[0,0,1],[.3,-.2,1]))})],['Bend only the elbows',body({hands:two(at(x,.13,-.29,[0,-.2,-1],o.n?'i':[0,1,-.2],[.15,1,.15]))})]);
itr('Incline Barbell Triceps Extension',[...P.inc,P.ez],B.inc,[.12]);itr('Cable Incline Triceps Extension',[...P.inc,['cable',.16,-1.35,.16]],B.inc,[.12]);
itr('Decline EZ Bar Triceps Extension',[...P.dec,P.ez],B.dec,[.12]);itr('Decline Dumbbell Triceps Extension',[...P.dec,P.db],B.dec,[.15],{n:'i'});
LIFT('Decline Close-Grip Bench To Skull Crusher',{m:'triceps chest.7 fdelt.4',bad:LIET,v:1.2,p:[...P.dec,P.bb],km:[0,1,0,2],at:2},['Straight arms, hands close',B.dec({hands:up([.13],.45,.02)})],['Lower to the lower chest and press up',B.dec({hands:lo([.14],.09,.14,[0,0,1],[.45,-1,.6])})],['',B.dec({hands:up([.13],.45,.02)})],['Then bend only the elbows',B.dec({hands:two(at([.13],.13,-.29,[0,-.2,-1],[0,1,-.2],[.15,1,.15]))})]);
const DB2=n=>[up([.20],.45,.02,n),lo([.33],.07,.10,n,[1,-.85,.2])];
{const[t,l]=DB2();pair('Decline Dumbbell Bench Press',{p:[...P.dec,P.db],v:1.2},B.dec,t,l,undefined,'Dumbbells beside the lower chest');}
pair('Decline Barbell Bench Press',{p:[...P.dec,P.bb],v:1.2},B.dec,up([.30],.44,.03),lo([.31],.08,.13),undefined,'Bar to the lower chest');
pair('Wide-Grip Decline Barbell Bench Press',{p:[...P.dec,P.bb],v:1.0},B.dec,up([.41],.385,.03),lo([.42],.08,.12,[0,0,1],[1,-.6,.2]),'Hands wide, arms straight','Bar to the lower chest');
const SM=z=>['rails',z];
pair('Decline Smith Press|Smith Machine Decline Press',{p:[...P.dec,['bb',.2,.75,.60,1],SM(-.36)],v:1.0},B.dec,two(S=>G([.30,S[1]+.44,-.36],[0,1,0],[0,0,1],[1,-.3,.3])),two(S=>G([.31,S[1]+.08,-.36],[0,1,0],[0,0,1],[1,-.75,.3])),'Straight arms, bar runs on the rails','Bar to the lower chest');
LIFT('Decline Dumbbell Flyes',{m:'chest fdelt.6 biceps.3',bad:FB,v:.9,p:[...P.dec,P.db]},['Arms up, palms facing in',B.dec({hands:two(at([.09],.46,.03,[0,1,0],'i',[1,-.4,.1]))})],['Open wide, elbows a little bent',B.dec({hands:fly(.44,.04,.03)})]);
const sr=(names,p,x,n,body=B.inc,o={})=>LIFT(names,{m:'serratus fdelt.6 chest.4',bad:'Bending the elbows|Lifting the head|Moving the whole back',v:1.2,p,...o},['Straight arms, shoulders on the pad',body({hands:up(x,.445,.05,n,[1,-.3,.2])})],['Push the weight a little higher with the shoulders',body({sh:{el:-4,pro:20},hands:up(x,.475,.10,n,[1,-.3,.2])})]);
sr('Barbell Incline Shoulder Raise',[...P.inc,P.bb],[.27]);sr('Dumbbell Incline Shoulder Raise',[...P.inc,P.db],[.19]);
sr('Smith Incline Shoulder Raise',[...P.inc,['bb',.2,.75,.60,1],SM(-.33)],[.27]);
const ic=(names,p,n,top,o={})=>LIFT(names,{m:'biceps forearm.5',bad:'Elbows swinging forward|Shoulders rolling off the pad|Dropping the weight fast',v:1.1,p,...o},['Lie back, arms hanging straight down',B.inc({hands:two(at(.10,-.48,.0,[0,-1,.02],n==='i'?'i':[0,.02,1],[.3,-.1,-1]))})],['Curl up, upper arms stay back',B.inc({hands:two(top||at(.08,-.02,.21,[0,.95,-.3],n==='i'?'i':[0,-.3,-.95],[.25,-1,-.2]))})]);
ic('Incline Dumbbell Curl|Flexor Incline Dumbbell Curls',[...P.inc,P.db]);ic('Incline Hammer Curls',[...P.inc,P.db],'i');
LIFT('Incline Inner Biceps Curl',{m:'biceps forearm.5',bad:'Elbows swinging forward|Shoulders rolling off the pad|Dropping the weight fast',v:.6,p:[...P.inc,P.db]},['Arms hang down, palms turned out',B.inc({hands:two(at(.13,-.47,.0,[.1,-1,0],[.7,0,.7],[.2,-.1,-1]))})],['Curl outward, forearms beside the shoulders',B.inc({hands:two(at(.24,-.03,.10,[.35,.95,0],[-.95,.35,.1],[-.1,-1,-.3]))})]);
{const L=at(.10,-.48,0,[0,-1,.02],[0,.02,1],[.3,-.1,-1]),H=at(.08,-.02,.21,[0,.95,-.3],[0,-.3,-.95],[.25,-1,-.2]);
LIFT('Alternate Incline Dumbbell Curl',{m:'biceps forearm.5',bad:'Elbows swinging forward|Rushing the switch|Shoulders rolling off the pad',v:.9,p:[...P.inc,P.db],km:[0,1,0,1]},['Both arms hang straight',B.inc({hands:two(L)})],['Curl one arm, then the other',B.inc({hands:lr(H,L)})],['',B.inc({hands:two(L)})],['',B.inc({hands:lr(L,H)})]);}
LIFT('Front Incline Dumbbell Raise',{m:'fdelt chest.4 sdelt.4',bad:'Swinging the weights|Bending the elbows|Going past shoulder height',v:1.2,p:[...P.inc,P.db]},['Lie back, weights just over the thighs',B.inc({hands:two(at([.18],-.20,.42,[0,-.6,.8],[0,-.8,-.6],[1,.1,-.2]))})],['Raise straight arms to eye height',B.inc({hands:two(at([.18],.14,.46,[0,.35,1],[0,-1,.35],[1,-.2,-.2]))})]);
LIFT('Cable Incline Pushdown',{m:'lats triceps.5 chest.3',bad:'Bending the elbows|Shoulders lifting|Letting the bar snap back',v:1.2,p:[...P.inc,['cable',2.05,-1.15,.2]]},['Arms reach up and back, elbows soft',B.inc({hands:two(at([.18],.44,-.14,[0,1,-.2],[0,.2,1],[1,-.2,.2]))})],['Push the bar down to the thighs',B.inc({hands:two(at([.18],-.17,.43,[0,-.5,.85],[0,-.85,-.5],[1,.2,-.2]))})]);
})(window);
