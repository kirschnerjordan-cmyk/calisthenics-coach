/* Every position in the app: how it touches the ground or the bar, and which way it faces. */
(function(g){
const {over,under,top,para,flat,GRIP,FLATT}=g.HANDS,BAR=2.32,PB=1.25,LB=1.32,PL=.38;
const free=(o={})=>({free:1,off:0,d:[0,-.7,.7],n:[-1,0,0],curl:[14,18,12],pole:[.6,-1,-.35],...o});
const S=-1; // body faces the left of the old drawing
const hand=(p,o={})=>({free:1,off:0,p,d:[0,-.7,.7],n:[-1,0,0],curl:[14,18,12],pole:[.6,-1,-.35],...o});
// shared by the rehab moves
const PLANT=()=>({ankle:[.11,.085,.50],pole:[0,1,.2],foot:0});
const SIDES=J=>{const h=s=>({...flat(.27,J.at('uarm',s)[2]+.47,.05),pole:[.8,-.6,0]});return{L:h('L'),R:h('R')};};
// a flat hand on each side of the raised thigh, fingers along it and just reaching round the back
const BEHIND=(J,drop=[.15,.21])=>{const H=J.at('thigh','L'),K=J.at('shin','L'),on=y=>{const t=(y-H[1])/(K[1]-H[1]);return[H[0]+(K[0]-H[0])*t,H[2]+(K[2]-H[2])*t];},
 h=(sg,dy)=>{const y=K[1]-dy,[x,z]=on(y);return hand([sg>0?x+.12:-(x-.105),y,z-.03],{d:[.12,.25,1],n:[-1,0,0],pole:[.25,-.3,-1],curl:[6,12,10]});};return{L:h(1,drop[0]),R:h(-1,drop[1])};};
const THIGH=J=>BEHIND(J);
const ONE={ankle:[.02,.082,0],pole:[.1,0,1],foot:0,out:3};
const reach=(c,f)=>J=>{const h=(s,x)=>{const S=J.at('uarm',s),dx=x-S[0];return hand([x,S[1]-Math.sqrt(.485**2-dx*dx-f*f),S[2]+f],{n:[-1,0,0],pole:[.6,.2,-1]});};return{L:h('L',c+.12),R:h('R',.12-c)};};
const DBS=f=>J=>{const h=s=>{const S=J.at('uarm',s);return{...GRIP,off:0,p:[S[0]+.03,S[1]-.45,S[2]+f],d:[0,-1,.05],n:[0,-.05,-1],pole:[.6,.2,-1]};};return{L:h('L'),R:h('R')};};
const UP=(J,s)=>hand([.17,J.at('uarm',s)[1]+.49,J.at('uarm',s)[2]+.02],{pole:[1,-.3,.2],curl:[8,8,6]});
const LYING=J=>{const L=J.at('uarm','L'),R=J.at('uarm','R');return{L:{p:[L[0]+.03,.075,L[2]+.46],off:0,d:[.1,0,1],n:[0,1,0],pole:[.4,.6,0],curl:[14,18,12]},R:{p:[R[0]+.12,.055,L[2]+.27],off:0,d:[0,0,1],n:[0,-1,0],pole:[-.2,1,.4],curl:[4,4,4],thumb:FLATT}};};
// shared by the floor and leg moves
const AFWD=(J,up)=>{const h=s=>{const S=J.at('uarm',s);return{off:0,p:[.19,Math.max(.055,S[1]+up),S[2]+.485],d:[0,.05,1],n:[0,-1,0],pole:[.8,.3,0],curl:[4,4,4]};};return{L:h('L'),R:h('R')};};
const EARS=J=>{const q=J.q('head'),h=s=>{const sg=s==='L'?1:-1,H=J.at('head',s),loc=(x,y,z)=>{const v=new THREE.Vector3(x*sg,y,z).applyQuaternion(q);return[v.x*sg,v.y,v.z];},w=loc(.135,.035,.055);return{off:0,p:[H[0]+w[0],H[1]+w[1],H[2]+w[2]],d:loc(-.22,.62,-.72),n:loc(-1,-.1,.1),pole:loc(1,.25,.1),curl:[10,12,8]};};return{L:h('L'),R:h('R')};};
const TWH=(J,sd)=>{const h=s=>{const sg=s==='L'?1:-1;return hand([sd*.27*sg+.045,.27,J.at('pelvis','')[2]+.20],{d:[-.35,-.45,.8],n:[-1,-.1,-.3],pole:[.7,-.9,-.3],curl:[50,60,40]});};return{L:h('L'),R:h('R')};};
const CLASP=J=>{const h=s=>hand([.052,J.at('uarm',s)[1]-.13,J.at('uarm',s)[2]+.30],{pole:[1,-1,-.1],curl:[40,50,30]});return{L:h('L'),R:h('R')};};
const BBH=J=>{const h=s=>({p:[.2,.052,-.66],off:0,d:[0,0,1],n:[0,-1,0],pole:[.3,.6,-1],curl:[4,4,4],thumb:g.HANDS.FLATT});return{L:h('L'),R:h('R')};};
const ARMS=J=>{const h=s=>hand([.27,J.at('uarm',s)[1]-.485,J.at('uarm',s)[2]+.04]);return{L:h('L'),R:h('R')};};
const T=g.POSE_TABLE={
 // held stretches, described joint by joint (kind 'raw')
 st_quad:{k:'raw',view:-1.3,L:{hip:2,knee:3},R:{hip:-6,knee:150,foot:50,add:-4},
  hands:J=>({R:hand(J.at('foot','R',[0,.02,-.02]),{n:[0,0,1],pole:[.6,0,-1],curl:[50,60,40]}),L:hand(J.at('uarm','L',[.3,-.42,.12]),{n:[0,-1,0]})})},
 st_triceps:{k:'raw',view:.55,L:{hip:2,knee:3},
  hands:J=>({L:hand(J.at('neck','L',[.03,-.08,-.14]),{n:[0,0,1],pole:[.15,1,.25]}),R:hand(J.at('uarm','L',[.02,.29,-.06]),{n:[0,0,1],pole:[.7,.4,.5],curl:[40,50,30]})})},
 st_side:{k:'raw',view:.12,tilt:1,bend:24,L:{hip:2,knee:3,add:2},
  hands:J=>({R:hand(J.at('uarm','R',[.19,-.53,.04]),{n:[-1,0,0]}),L:hand(J.at('head','R',[.16,.32,.05]),{n:[0,-1,0],pole:[1,.3,-.2]})})},
 st_calf:{k:'raw',view:1.5708,pitch:22,sp:[0,0,0,-6,-8],L:{ankle:[.11,.085,.20],pole:[0,0,1],foot:0},R:{ankle:[.11,.085,-.44],pole:[0,0,1],foot:0},root:[0,.88,-.04],wall:.66,
  hands:J=>{const h=(s)=>({p:[.19,J.at('uarm',s)[1]-.02,.61],off:0,d:[0,1,0],n:[0,0,1],pole:[.5,-1,-.2],curl:[2,2,2]});return{L:h('L'),R:h('R')};}},
 st_behind:{k:'raw',view:1.35,sp:[-3,-6,-9,-2,-2],sh:{el:-2,pro:-20},L:{hip:2,knee:3},
  hands:J=>{const h=(s)=>hand([.025,J.at('uarm',s)[1]-.50,J.at('uarm',s)[2]-.27],{n:[-1,0,0],pole:[.7,0,-.6],curl:[55,65,40]});return{L:h('L'),R:h('R')};}},
 st_upperback:{k:'raw',view:1.35,sp:[2,6,20,18,14],sh:{pro:22},L:{hip:4,knee:8},
  hands:J=>{const h=(s)=>hand([.02,J.at('uarm',s)[1]-.06,J.at('uarm',s)[2]+.50],{n:[-1,0,0],pole:[1,-.2,0],curl:[45,55,35]});return{L:h('L'),R:h('R')};}},
 st_seatfold:{k:'raw',view:1.3,pitch:30,sp:[9,9,9,0,-4],L:{ankle:[.10,.075,.87],pole:[0,1,0],foot:-60},root:[0,.12,0],
  hands:J=>{const h=(s)=>hand(J.at('foot',s,[.03,.05,-.02]),{n:[0,-1,0],pole:[1,.3,0],curl:[30,40,30]});return{L:h('L'),R:h('R')};}},
 st_butterfly:{k:'raw',view:.45,pitch:12,sp:[2,3,4,0,0],L:{ankle:[.045,.07,.34],pole:[1,.05,.15],foot:0},root:[0,.12,0],
  hands:J=>{const h=(s)=>hand(J.at('foot',s,[-.005,.03,.05]),{n:[-.6,-.6,0],pole:[1,0,-.4],curl:[50,60,40]});return{L:h('L'),R:h('R')};}},
 st_kneeschest:{k:'raw',view:1.5708,pitch:-90,sp:[6,8,6,10,6],L:{hip:128,knee:140,add:-3},floor:'torso',
  hands:J=>{const h=(s)=>hand(J.at('shin',s,[-.07,.03,.09]),{n:[-1,0,0],pole:[1,-.2,0],curl:[45,55,35]});return{L:h('L'),R:h('R')};}},
 st_figure4:{k:'raw',view:1.2,pitch:-90,sp:[4,5,4,10,8],L:{hip:105,knee:100,add:-2},floor:'torso',
  R:J=>({ankle:[-J.at('shin','L')[0],J.at('shin','L')[1]-.03,J.at('shin','L')[2]+.07],pole:[1,.1,.3],foot:0}),
  hands:J=>{const h=(s,dx)=>hand([dx,J.at('thigh','L')[1]+.19,J.at('thigh','L')[2]+.05],{n:[-1,0,0],pole:[1,-.2,0],curl:[45,55,35]});return{L:h('L',.14),R:h('R',-.03)};}},
 st_lyingham:{k:'raw',view:1.5708,pitch:-90,sp:[0,0,2,6,4],L:{hip:92,knee:4,add:-3,foot:-8},R:{hip:2,knee:4,add:-3,foot:30},floor:'torso',
  hands:J=>BEHIND(J,[.17,.23])},
 st_cobra:{k:'raw',view:1.45,pitch:80,sp:[-16,-18,-16,-12,-10],L:{hip:-8,knee:2,add:-4,foot:62},floor:'legs',
  hands:J=>{const h=(s)=>({...g.HANDS.FLAT(.22,J.at('uarm',s)[2]+.04),pole:[.3,0,-1]});return{L:h('L'),R:h('R')};}},
 st_puppy:{k:'raw',view:1.45,pitch:108,sp:[-6,-8,-10,-12,-12],L:{ankle:[.11,.07,-.46],pole:[0,-1,.6],foot:168},root:[0,.47,-.06],
  hands:J=>{const h=(s)=>({...g.HANDS.FLAT(.17,J.at('uarm',s)[2]+.43),pole:[.6,.8,0]});return{L:h('L'),R:h('R')};}},
 st_frog:{k:'raw',view:.55,pitch:80,sp:[0,0,-2,-8,-8],L:{ankle:[.46,.07,-.34],pole:[1,-.45,.25],foot:168},root:[0,.30,0],
  hands:J=>{const h=(s)=>({p:[.11,.052,J.at('uarm',s)[2]+.20],off:0,d:[0,0,1],n:[0,-1,0],pole:[.6,.2,-1],curl:[8,6,6],thumb:g.HANDS.FLATT});return{L:h('L'),R:h('R')};}},
 st_pigeon:{k:'raw',view:1.15,pitch:38,sp:[-2,-4,-6,-4,-4],L:{ankle:[-.16,.08,.14],pole:[.8,-.2,1],foot:4},R:{ankle:[.12,.085,-.91],pole:[0,-1,0],foot:190},root:[0,.20,-.08],
  hands:J=>{const h=(s)=>({...g.HANDS.FLAT(.27,J.at('uarm',s)[2]+.08),pole:[.3,0,-1]});return{L:h('L'),R:h('R')};}},
 st_prayer:{k:'raw',view:.4,L:{hip:2,knee:3},
  hands:J=>{const h=(s)=>({p:[.028,J.at('uarm',s)[1]-.24,J.at('uarm',s)[2]+.24],off:0,d:[0,1,.05],n:[-1,0,0],pole:[1,-.6,.1],curl:[2,2,2]});return{L:h('L'),R:h('R')};}},
 // rehab and gym moves, also joint by joint
 slrLow:{k:'raw',view:1.35,pitch:-90,sp:[0,0,0,4,4],L:{hip:5,knee:2,add:-3,foot:-6},R:PLANT,floor:'torso',hands:SIDES},
 slrHigh:{k:'raw',view:1.35,pitch:-90,sp:[0,0,0,4,4],L:{hip:48,knee:2,add:-3,foot:-6},R:PLANT,floor:'torso',hands:SIDES},
 nerveBent:{k:'raw',view:1.35,pitch:-90,sp:[0,2,6,10,6],L:{hip:98,knee:92,add:-3,foot:0},R:PLANT,floor:'torso',hands:THIGH},
 nerveOut:{k:'raw',view:1.35,pitch:-90,sp:[0,2,6,5,2],L:{hip:98,knee:14,add:-3,foot:-6},R:PLANT,floor:'torso',hands:THIGH},
 bridge2Down:{k:'raw',view:1.35,pitch:-90,sp:[0,0,0,5,5],L:PLANT(),floor:'torso',sz:-.47,hands:SIDES},bridge2Up:{k:'raw',view:1.35,pitch:-116,sp:[0,0,12,16,12],L:PLANT(),floor:'chest',sz:-.47,hands:SIDES},
 dogDown:{k:'raw',view:1.35,pitch:86,sp:[0,0,0,-6,-8],L:{hip:86,knee:90,add:0,foot:70},R:{ankle:[.10,.07,-.43],pole:[0,-1,.6],foot:168},root:[0,.51,0],
  hands:J=>{const h=s=>({...g.HANDS.FLAT(.17,J.at('uarm',s)[2]+.03),pole:[.5,.2,-1]});return{L:h('L'),R:h('R')};}},
 dogOut:{k:'raw',view:1.35,pitch:86,sp:[0,0,0,-6,-8],L:{hip:-2,knee:3,add:-2,foot:14},R:{ankle:[.10,.07,-.43],pole:[0,-1,.6],foot:168},root:[0,.51,0],
  hands:J=>({L:{...g.HANDS.FLAT(.17,J.at('uarm','L')[2]+.03),pole:[.5,.2,-1]},R:{p:[.15,J.at('uarm','R')[1]+.05,J.at('uarm','R')[2]+.49],off:0,d:[0,0,1],n:[-1,0,0],pole:[.6,-1,-.2],curl:[4,4,4]}})},
 slStand:{k:'raw',view:.95,pitch:4,L:ONE,R:{hip:20,knee:48,add:-2,foot:8},root:[-.05,.915,-.01],hands:reach(0,.10)},
 slMid:{k:'raw',view:.95,pitch:80,sp:[-2,-3,-3,-8,-8],L:ONE,R:{hip:0,knee:8,add:-3,foot:8},root:[-.05,.87,-.13],hands:reach(0,.03)},
 slOut:{k:'raw',view:.95,pitch:80,sp:[-2,-3,-3,-8,-8],L:ONE,R:{hip:0,knee:8,add:-3,foot:8},root:[-.05,.87,-.13],hands:reach(.24,.03)},
 slIn:{k:'raw',view:.95,pitch:80,sp:[-2,-3,-3,-8,-8],L:ONE,R:{hip:0,knee:8,add:-3,foot:8},root:[-.05,.87,-.13],hands:reach(-.24,.03)},
 rdlTop:{k:'raw',view:1.05,db:1,L:{ankle:[.11,.082,0],pole:[.1,0,1],out:5},root:[0,.925,-.01],hands:DBS(.10)},
 rdlLow:{k:'raw',view:1.05,db:1,pitch:72,sp:[-3,-4,-4,-10,-10],L:{ankle:[.11,.082,0],pole:[.1,0,1],out:5},root:[0,.86,-.20],hands:DBS(.0)},
 gobTop:{k:'stand',wide:.17,out:18,gob:1},gobLow:{k:'stand',pitch:28,hip:118,knee:128,wide:.17,out:18,gob:1,sp:[0,-2,-4,-8,-8]},
 calfUp:{k:'stand',heel:1},
 wallSit:{k:'raw',view:1.05,L:{ankle:[.12,.082,0],pole:[.05,.2,1],out:4},root:[0,.50,-.43],wall:-.63,hands:J=>{const h=s=>hand([.15,J.at('shin',s)[1]+.125,J.at('shin',s)[2]-.14],{n:[0,-1,0],pole:[1,-.2,-.6]});return{L:h('L'),R:h('R')};}},
 bugIn:{k:'raw',view:1.3,pitch:-90,sp:[2,2,2,5,5],L:{hip:90,knee:90,add:-2,foot:0},floor:'torso',hands:J=>({L:UP(J,'L'),R:UP(J,'R')})},
 bugOut:{k:'raw',view:1.3,pitch:-90,sp:[2,2,2,5,5],L:{hip:12,knee:4,add:-2,foot:8},R:{hip:90,knee:90,add:-2,foot:0},floor:'torso',hands:J=>({L:UP(J,'L'),R:hand([.17,J.at('uarm','R')[1]+.14,J.at('uarm','R')[2]-.47],{pole:[.6,.4,.6]})})},
 sideLow:{k:'raw',view:2.6,roll:-90,L:{hip:22,knee:40,add:-3,foot:10},R:{hip:-2,knee:2,add:-15,foot:0},floor:'side',hands:LYING},
 sideHigh:{k:'raw',view:2.6,roll:-90,L:{hip:22,knee:40,add:-3,foot:10},R:{hip:-4,knee:2,add:30,foot:0},floor:'side',hands:LYING},
 clamShut:{k:'raw',view:.75,roll:-90,L:{hip:48,knee:92,add:-2,foot:10},R:{hip:48,knee:92,add:-19,foot:10,turn:0},floor:'side',hands:LYING},
 clamOpen:{k:'raw',view:.75,roll:-90,L:{hip:48,knee:92,add:-2,foot:10},R:{hip:48,knee:92,add:-19,foot:10,turn:48},floor:'side',hands:LYING},
 // hanging
 hang:{k:'bar'},scapUp:{k:'bar',r:.97,sh:{el:-9},sp:[0,-1,-2,0,2]},
 pullTop:{k:'bar',P:{pitch:9,spine:[-4,-6,-8,-4,-3],sh:{el:-6,pro:-10},leg:{hip:10,knee:20,foot:38,add:-5}},ang:217,r:.49,pole:[.55,-.9,-.05],bal:'pitch',to:-.05},
 c2bTop:{k:'bar',P:{pitch:20,spine:[-6,-8,-10,-6,-4],sh:{el:-8,pro:-14},leg:{hip:12,knee:24,foot:38,add:-5}},ang:242,r:.52,pole:[.6,-.8,-.35],bal:'pitch',to:-.05},
 kneeRaise:{k:'bar',P:{pitch:-24,spine:[12,10,6,4,4]},hip:86,knee:100,bal:'ang'},legRaise:{k:'bar',P:{pitch:-32,spine:[15,12,8,4,6]},hip:74,knee:5,bal:'ang'},
 toesBar:{k:'bar',P:{pitch:-62,spine:[14,12,8,8,8]},hip:103,knee:8,ang:192,bal:'ang'},
 tuckFL:{k:'bar',r:.994,P:{pitch:-84,spine:[14,12,8,4,4]},hip:112,knee:125,bal:'ang'},advTuckFL:{k:'bar',r:.994,P:{pitch:-88,spine:[3,2,1,4,4]},hip:92,knee:95,bal:'ang'},
 fl:{k:'bar',r:.994,P:{pitch:-90,spine:[1,1,1,4,4]},hip:2,knee:2,bal:'ang'},oneLegFL:{k:'bar',r:.994,P:{pitch:-90,spine:[1,1,1,4,4]},hip:2,knee:2,bal:'ang',R:{hip:100,knee:115}},
 bl:{k:'bar',r:.994,P:{pitch:88,spine:[-2,-2,-2,-6,-10]},hip:-2,knee:2,ang:150,bal:'ang'},tuckBL:{k:'bar',r:.994,P:{pitch:84,spine:[10,8,6,-6,-10]},hip:108,knee:115,ang:160,bal:'ang'},
 germanHang:{k:'bar',r:.994,P:{pitch:26,spine:[6,6,4,8,8]},hip:34,knee:34,ang:174,bal:'ang'},
 lPullTop:{k:'bar',P:{pitch:6,spine:[-2,-5,-7,-4,-3],sh:{el:-6,pro:-10}},hip:88,knee:4,ang:217,r:.49,pole:[.55,-.9,-.05],bal:'pitch',to:-.03},
 flTop:{k:'bar',P:{pitch:-90,spine:[0,-2,-4,4,4],sh:{el:-4,pro:-12}},hip:2,knee:2,r:.70,ang:244,pole:[.85,-.5,.1],bal:'reach'},
 flTuckTop:{k:'bar',P:{pitch:-86,spine:[8,6,2,4,4],sh:{el:-4,pro:-12}},hip:106,knee:125,r:.62,ang:212,pole:[.85,-.5,.1],bal:'reach',to:.07},
 wHang:{as:'hang'},wTop:{as:'pullTop'},apmHang:{as:'hang',hip:0,knee:90,foot:50},apmTop:{as:'pullTop',hip:9,knee:90,foot:50},
 hangM:{as:'hang',hip:-2,knee:52},highTopM:{k:'bar',P:{pitch:14,spine:[-2,-4,-6,-4,-4],sh:{el:-8,pro:-10},leg:{hip:20,knee:44,foot:38,add:-5}},ang:300,r:.56,pole:[.62,-.5,-.85],bal:'pitch',to:-.13},
 oneHang:{k:'bar1',ang:180},oapTop:{k:'bar1',P:{pitch:8,spine:[-3,-5,-6,-4,-3],leg:{hip:10,knee:20,foot:38,add:-5}},ang:210,r:.52,pole:[.5,-.9,.1],bal:'pitch',to:-.05},
 archerHang:{as:'hang',x:.47},archerTop:{as:'pullTop',archer:1},
 sbDip:{k:'sbar',bal:'ang',to:-.02,P:{pitch:12,spine:[1,1,1,-4,-5],sh:{el:-5}},hip:14,knee:6,ang:-3,r:.985},sbDipBottom:{k:'sbar',bal:'pitch',to:-.04,P:{pitch:34,spine:[2,3,4,-10,-16]},hip:26,knee:16,ang:8,r:.44,pole:[.35,.1,-1]},
 // parallel bars
 pdip:{k:'para',P:{pitch:5,spine:[1,1,1,-2,-3],sh:{el:-5,pro:2}},hip:14,knee:88,ang:-4,r:.985,add:-4,bal:'ang',to:-.01},
 pdipBottom:{k:'para',P:{pitch:22,spine:[2,2,2,-6,-14],sh:{el:4}},hip:20,knee:88,ang:20,r:.54,add:-4,pole:[.25,.1,-1],bal:'ang',to:-.02},
 pdipShrug:{as:'pdip',sh:{el:14}},wdip:{as:'pdip'},wdipBottom:{as:'pdipBottom'},adip:{as:'pdip',hip:4,knee:90},adipBottom:{as:'pdipBottom',hip:22,knee:92},
 // low parallettes
 lsit:{k:'plet',hip:88,knee:3,pitch:-3},highL:{k:'plet',hip:104,knee:2,pitch:-8},tuckL:{k:'plet',hip:122,knee:126,pitch:4},singleL:{k:'plet',hip:88,knee:3,R:{hip:122,knee:126},pitch:-1},
 tuckLfeet:{k:'plet',hip:104,knee:106,pitch:4,toes:1},vsit:{k:'plet',hip:118,knee:2,pitch:-20,ang:-14},highV:{k:'plet',hip:138,knee:2,pitch:-28,ang:-20},
 mannaTuck:{k:'plet',hip:104,knee:88,pitch:-62,ang:-30,back:1},mannaStraddle:{k:'plet',hip:98,knee:2,pitch:-66,ang:-32,back:1},mannaFull:{k:'plet',hip:112,knee:2,pitch:-72,ang:-34,back:1},
 // hands and feet on the floor
 pushup:{k:'plank',s:S,r:.985,ang:0},pushSag:{k:'plank',s:S,r:.96,ang:0,sh:{pro:-16},sp:[0,0,3,-4,-8]},pushBottom:{k:'plank',s:S,r:.40,ang:8,pole:[.72,.45,-.72]},
 lean:{k:'plank',s:S,r:.985,ang:22},leanBottom:{k:'plank',s:S,r:.64,ang:48,pole:[.4,.5,-.8]},plank:{k:'forearm',s:S},
 declinePU:{k:'plank',s:S,r:.985,ang:2,fy:.50},declinePUBottom:{k:'plank',s:S,r:.42,ang:10,fy:.50,pole:[.72,.45,-.72]},
 inclinePU:{k:'plank',s:S,r:.985,ang:2,hy:.38},inclinePUBottom:{k:'plank',s:S,r:.42,ang:10,hy:.38,pole:[.5,.45,-.8]},
 clapAir:{k:'air',s:S},ftTuckPl:{k:'pike',s:S,ang:20,pitch:74,knee:42,sp:[6,6,6,-10,-14]},
 pike:{k:'pike',s:S,pitch:132,ang:-14,knee:4,r:.985,wide:.24},pikeBottom:{k:'pike',s:S,pitch:128,ang:14,knee:4,r:.52,wide:.24,pole:[.7,.5,-.7]},
 fePike:{k:'pike',s:S,pitch:148,ang:-4,knee:3,r:.985,wide:.24,fy:.52},fePikeBottom:{k:'pike',s:S,pitch:142,ang:12,knee:3,r:.52,wide:.24,fy:.52,pole:[.7,.5,-.7]},
 pressStart:{k:'pike',s:S,pitch:128,ang:12,knee:3,fy:.40,add:30},pressFloor:{k:'pike',s:S,pitch:114,ang:14,knee:3,add:32},
 abWheel:{k:'wheelK',s:S,pitch:62,ang:-6,hip:26},abWheelOut:{k:'wheelK',s:S,pitch:80,ang:-62,hip:0},
 abStandIn:{k:'wheelS',s:S,pitch:128,ang:-8,knee:12},abStandOut:{k:'wheelS',s:S,pitch:80,ang:-62,knee:2},
 catUp:{k:'cat',s:S,pitch:80,sp:[8,10,10,16,14]},cowDown:{k:'cat',s:S,pitch:92,sp:[-8,-12,-12,-14,-14]},
 wristRockA:{k:'cat',s:S,pitch:84,ang:6,sp:[0,0,0,-6,-8]},wristRockB:{k:'cat',s:S,pitch:80,ang:-22,sp:[0,0,0,-2,-4]},
 // balancing on the hands
 tuckPl:{k:'hands',bal:'ang',to:.01,s:S,pitch:86,ang:24,hip:128,knee:132,sp:[8,8,8,-14,-20]},advTuckPl:{k:'hands',bal:'ang',to:.04,s:S,pitch:90,ang:28,hip:92,knee:98,sp:[1,1,2,-12,-18]},planche:{k:'hands',bal:'ang',to:-.03,s:S,pitch:91,ang:32,hip:-1,knee:2,sp:[0,0,1,-10,-16]},
 bentTuck:{k:'hands',bal:'reach',to:.04,s:S,pitch:86,ang:44,r:0.66,hip:136,knee:142,sp:[8,8,6,-12,-18],pole:[.25,.75,-.8]},bentPlanche:{k:'hands',bal:'reach',to:-.03,s:S,pitch:89,ang:50,r:0.68,hip:0,knee:2,sp:[0,0,0,-10,-16],pole:[.25,.75,-.8]},
 plancheBottom:{k:'hands',bal:'reach',to:-.03,s:S,pitch:88,ang:50,r:0.64,hip:0,knee:2,sp:[0,0,0,-10,-16],pole:[.3,.75,-.8]},tuckPlBottom:{k:'hands',bal:'reach',to:.04,s:S,pitch:84,ang:44,r:0.66,hip:136,knee:142,sp:[8,8,6,-12,-18],pole:[.3,.75,-.8]},advTuckPlBottom:{k:'hands',bal:'reach',to:.04,s:S,pitch:87,ang:46,r:0.68,hip:134,knee:140,sp:[3,3,3,-12,-18],pole:[.3,.75,-.8]},
 crow:{k:'hands',s:S,pitch:112,ang:26,r:.80,hip:122,knee:128,add:24,sp:[8,8,8,-22,-26],pole:[.45,.3,-.9]},
 elbowLever:{k:'hands',bal:'reach',to:-.04,s:S,pitch:90,ang:50,r:.66,hip:-3,knee:2,wide:.13,sp:[-1,-1,-1,-8,-12],pole:[-.1,.6,-.9]},elbowLeverFwd:{k:'hands',bal:'reach',to:-.04,s:S,pitch:92,ang:50,r:.66,hip:-3,knee:2,wide:.13,sp:[-1,-1,-1,-8,-12],pole:[-.1,.6,-.9]},
 oneLever:{k:'hands',bal:'reach',to:-.04,s:S,pitch:90,ang:50,r:.66,hip:-3,knee:2,wide:.05,one:'out',sp:[-1,-1,-1,-8,-12],pole:[-.1,.6,-.9],free2:[-.35,.0,1]},
 hs:{k:'hands',pitch:180,ang:0,hip:0,knee:2,sp:[0,0,0,-6,-12]},wallHs:{k:'hands',pitch:184,ang:0,hip:2,knee:2,sp:[0,0,0,-6,-12]},
 wallHsPartial:{k:'hands',pitch:185,ang:2,r:.72,hip:2,knee:2,sp:[0,0,0,-10,-18],pole:[.6,.3,-.8]},wallHsBottom:{k:'hands',pitch:187,ang:6,r:.53,hip:2,knee:2,sp:[0,0,0,-14,-22],pole:[.6,.35,-.8]},hsBottom:{k:'hands',pitch:174,ang:14,r:.53,hip:2,knee:2,sp:[0,0,0,-14,-22],pole:[.6,.35,-.8]},
 straddleHs:{as:'hs',add:40},pressMid:{k:'hands',pitch:168,ang:8,hip:78,knee:2,add:40,sp:[4,4,2,-6,-10]},
 wallHsShiftL:{as:'wallHs',roll:5,rx:-.05},wallHsShiftR:{as:'wallHs',roll:-5,rx:.05},hsShiftL:{as:'hs',roll:5,rx:-.05},hsShiftR:{as:'hs',roll:-5,rx:.05},wallHsTap:{as:'wallHs',tap:1},hsWalkA:{as:'hs',walk:1},hsWalkB:{as:'hs',walk:-1},
 oahsFinger:{as:'hs',one:'finger'},oahsStraddle:{as:'hs',one:'side',add:42},oahs:{as:'hs',one:'side'},
 // standing
 stand:{k:'stand'},armsDown:{k:'stand'},armsFront:{k:'stand',hx:.17,n:[-.2,-1,0]},armsUp:{k:'stand',hx:.16},neckA:{k:'stand',tilt:28},neckB:{k:'stand',nk:[22,26]},overhead:{k:'stand',db:1,hx:.15},
 squat:{k:'stand',pitch:36,hip:112,knee:118,wide:.17,out:14,hx:.17,n:[-.2,-1,0],sp:[-2,-4,-4,-10,-12],up:1},deepSquat:{k:'stand',pitch:26,hip:122,knee:134,wide:.21,out:26,pray:1,sp:[4,0,-4,-6,-6]},
 standBox:{k:'stand',hx:.17,n:[-.2,-1,0]},boxPistol:{k:'stand',pitch:34,hip:104,knee:100,wide:.07,hx:.15,n:[-.2,-1,0],R:{hip:98,knee:3},up:1,sp:[2,0,-4,-8,-10]},pistolBottom:{k:'stand',pitch:40,hip:126,knee:134,wide:.06,hx:.15,n:[-.2,-1,0],R:{hip:112,knee:3},up:1,sp:[6,4,0,-10,-14]},
 standHold:{k:'stand',post:1.18},pistolHold:{k:'stand',pitch:30,hip:120,knee:132,wide:.06,R:{hip:104,knee:3},post:1.0,sp:[4,2,0,-8,-10]},
 shrimp:{k:'stand',pitch:44,hip:112,knee:108,wide:.06,hx:.16,n:[-.2,-1,0],R:{hip:22,knee:112},up:1,sp:[0,-2,-4,-12,-14]},sissy:{k:'stand',pitch:-36,hip:0,knee:100,heel:1,hx:.16,n:[-.2,-1,0],up:1,sp:[0,0,0,10,10]},
 lungeTop:{k:'stand',pitch:3,hip:36,knee:34,wide:.09,R:{hip:-30,knee:22,toe:1}},lungeBottom:{k:'stand',pitch:6,hip:88,knee:92,wide:.09,R:{hip:-8,knee:92,toe:1}},
 standPike:{k:'stand',pitch:142,hip:142,knee:3,sp:[6,8,8,12,14],toFloor:1},cross:{k:'stand',cross:1},doorB:{k:'stand',pitch:8,hip:18,knee:14,R:{hip:-16,knee:10,toe:1},door:1},
 hipA:{k:'stand',pitch:0,hip:84,knee:84,wide:.09,R:{hip:0,knee:92,kn:1},onKnee:1},hipB:{k:'stand',pitch:2,hip:96,knee:108,wide:.09,R:{hip:-24,knee:66,kn:1},onKnee:1,sp:[-3,-3,-3,0,0]},
 cablePull:{k:'stand',pitch:22,hip:28,knee:16,cable:[17,12]},cablePull2:{k:'stand',pitch:22,hip:28,knee:16,cable:[2,-21]},
 wrist:{k:'benchH',pitch:24,ang:-28,hip:24,knee:3},wrist2:{k:'benchH',pitch:34,ang:4,hip:26,knee:10},
 // seated and lying
 seatComp:{k:'sit',pitch:6,hip:88,knee:2,hz:.46},seatComp2:{k:'sit',pitch:6,hip:103,knee:2,hz:.46},support:{k:'benchSit',pitch:3,hip:82,knee:78},
 hollow:{k:'lie',pitch:-86,hip:18,knee:2,sp:[4,5,7,9,8],arms:'up'},hollow2:{k:'lie',pitch:-73,hip:18,knee:2,sp:[4,5,7,9,8],arms:'up'},hollowTuck:{k:'lie',pitch:-85,hip:100,knee:100,sp:[4,5,7,9,8],arms:'up'},
 vUpLow:{k:'lie',pitch:-88,hip:6,knee:2,sp:[2,2,2,4,4],arms:'up'},vUpTop:{k:'lie',pitch:-42,hip:86,knee:2,sp:[8,8,8,6,4],arms:'toes'},
 dragonFlat:{k:'benchL',pitch:-90,hip:2,knee:2},dragonLow:{k:'benchL',pitch:-88,hip:62,knee:3,sp:[4,3,0,2,2]},dragon:{k:'benchD',pitch:-142,hip:0,knee:2},dragonDown:{k:'benchD',pitch:-106,hip:0,knee:2},
 bridgeDown:{k:'bridge',pitch:-90,hip:48,knee:104,R:{hip:48,knee:6}},bridgeUp:{k:'bridge',pitch:-114,hip:0,knee:86,R:{hip:0,knee:4}},sliderOut:{k:'bridge',pitch:-102,hip:-2,knee:22,heel:1},sliderIn:{k:'bridge',pitch:-116,hip:0,knee:100,heel:1},
 benchDip:{k:'benchB',pitch:2,hip:62,knee:4,r:.985},benchDipBottom:{k:'benchB',pitch:4,hip:88,knee:4,r:.62,pole:[.2,.2,-1]},
 child:{k:'kneel',s:S,pitch:95,hip:142,knee:150,reach:1,sp:[3,5,3,-5,-6]},nordicTop:{k:'kneel',s:S,pitch:0,hip:0,knee:90,hx:.2,nord:0},nordicMid:{k:'kneel',s:S,pitch:44,hip:0,knee:46,hx:.22,nord:1},nordicLow:{k:'kneel',s:S,pitch:70,hip:0,knee:20,hx:.27,nord:2},
 sidePlank:{k:'side'},
 wiperL:{k:'bar',bal:'ang',P:{pitch:-70,spine:[12,10,6,6,6]},hip:92,knee:4,ang:190,w:52},wiperR:{k:'bar',bal:'ang',P:{pitch:-70,spine:[12,10,6,6,6]},hip:92,knee:4,ang:190,w:-52},wiperKL:{k:'bar',bal:'ang',P:{pitch:-60,spine:[12,10,6,6,6]},hip:92,knee:92,ang:190,w:48},wiperKR:{k:'bar',bal:'ang',P:{pitch:-60,spine:[12,10,6,6,6]},hip:92,knee:92,ang:190,w:-48},
 headTuck:{as:'hsBottom',hip:122,knee:126},headStand:{as:'hsBottom'},
 walkA:{k:'hands',pitch:103,ang:4,hip:0,knee:2,sp:[0,0,0,-8,-14],wz:1},walkB:{k:'hands',pitch:138,ang:2,hip:0,knee:2,sp:[0,0,0,-8,-14],wz:1},walkC:{k:'hands',pitch:174,ang:0,hip:0,knee:2,sp:[0,0,0,-6,-12],wz:1},
 dragonSquat:{k:'stand',pitch:46,hip:124,knee:132,wide:.06,hx:.16,n:[-.2,-1,0],R:{hip:66,knee:8,add:-84},up:1,sp:[4,2,0,-10,-14]},
 superman:{k:'air',s:S,sup:1},split:{k:'split',f:87,b:-80},splitBlock:{k:'split',f:72,b:-64,blocks:.2},halfSplit:{k:'stand',pitch:34,hip:104,knee:4,wide:.09,R:{hip:-0,knee:92,kn:1},onKnee:1,half:1,sp:[2,2,2,4,4]},
 ringSup:{k:'ring',x:.25,up:1},ringHalf:{k:'ring',x:.60,h:.30},ringCross:{k:'ring',x:.68,h:.02},victorian:{k:'ring',x:.52,h:.09,flat:1,sz:-.36},ringTuckFL:{k:'ring',x:.50,h:.20,flat:1,tuck:1,sz:-.24},
 // ---- rings ----
 ringL:{k:'rr',H:1.62,x:.29,up:1,view:.95,ang:350,r:.985,pole:[.3,0,-1],P:{pitch:-8,spine:[3,2,1,0,2]},hip:84,knee:3,bal:'ang'},ringTuckSup:{k:'rr',H:1.62,x:.29,up:1,view:.85,ang:355,r:.985,pole:[.3,0,-1],P:{pitch:6,spine:[8,7,5,-2,-6]},hip:122,knee:124,bal:'ang'},
 ringTurn:{k:'ring',h:.499,x:.28,up:1,d:[0,-.5,.86],n:[-1,0,0],pole:[.2,-.3,-1]},
 ringOut:{k:'ring',h:.486,x:.33,up:1,d:[-.86,-.5,.1],n:[-.1,-.55,.83],pole:[.2,-.3,-1]},
 // rings held neutral, the body placed under or over them by its weight
 rHang:{k:'rr',H:2.32,x:.22,ang:180,r:.99,pole:[.8,-.3,-.5],P:{pitch:0},hip:2,knee:3},
 rPullMid:{k:'rr',H:2.32,x:.21,ang:200,r:.76,pole:[.7,-.8,.25],P:{pitch:-6,spine:[-2,-3,-4,-4,-4],sh:{el:-4,pro:-5}},hip:8,knee:8,bal:'pitch',to:-.04},
 rPullTop:{k:'rr',H:2.32,x:.20,ang:226,r:.44,pole:[.42,-1,-.12],P:{pitch:-12,spine:[-3,-5,-7,-3,-3],sh:{el:-6,pro:-10}},hip:12,knee:12,bal:'pitch',to:-.04},
 rHigh:{k:'rr',H:2.32,x:.18,ang:268,r:.42,pole:[.35,-1,-.5],P:{pitch:-20,spine:[-1,-3,-5,2,2],sh:{el:-6,pro:-6}},hip:24,knee:10,bal:'pitch',to:-.05},
 rTurn:{k:'rr',H:2.32,x:.18,ang:318,r:.40,up:.5,pole:[.35,-.35,-1],P:{pitch:12,spine:[4,5,6,2,-2]},hip:34,knee:12,bal:'pitch',to:-.05},
 rDipLow:{k:'rr',H:2.32,x:.24,up:1,ang:380,r:.52,pole:[.25,.2,-1],P:{pitch:22,spine:[2,3,3,-8,-12],sh:{el:4}},hip:30,knee:12,bal:'ang'},
 rTop:{k:'rr',H:2.32,x:.26,up:1,ang:360,r:.985,pole:[.3,0,-1],P:{pitch:2},hip:4,knee:3,bal:'ang'},
 dipTop:{as:'rTop',H:1.62,view:.55},dipLow:{as:'rDipLow',H:1.62,view:.55},
 rHangFG:{as:'rHang',x:.2},rInv:{k:'rr',H:2.32,x:.235,ang:180,r:.985,P:{pitch:-180,spine:[0,0,0,4,4]},hip:2,knee:2,pole:[.8,.3,.5],bal:'ang'},
 ringPU:{k:'plank',s:S,r:.985,ang:2,hy:.24,rg:1,x:.27,pole:[.3,.2,-1]},ringPUBottom:{k:'plank',s:S,r:.55,ang:30,hy:.24,rg:1,x:.27,pole:[.22,.5,-1]},
 ringFlyTop:{k:'plank',s:S,r:.985,ang:2,hy:.34,rg:1,x:.27,pole:[.3,.2,-1]},ringFlyBottom:{k:'plank',s:S,r:.93,ang:4,hy:.34,rg:1,x:.58,pole:[.3,.3,-1]},
 invHang:{k:'bar',r:.994,P:{pitch:-180,spine:[0,0,0,4,4]},hip:2,knee:2,ang:180},
 vflag:{k:'flag',roll:172,lx:0},tuckFlag:{k:'flag',hip:112,knee:120},straddleFlag:{k:'flag',add:38},fullFlag:{k:'flag'},
 // ---- moves added with the big skill library ----
 rowLow:{k:'row',H:1.02,r:.985,ang:228},rowTop:{k:'row',H:1.02,r:.42,ang:220,pole:[.75,-.6,-.3]},
 widePullTop:{as:'pullTop',ang:238,r:.68,to:-.06},inclLow:{k:'plank',s:S,r:.57,ang:32,hy:.38,pole:[.72,.45,-.72]},
 oneFL:{k:'bar1',bal:'ang',P:{pitch:-90,spine:[1,1,1,4,4]},hip:2,knee:2,ang:200,fd:[1,.12]},
 obliqL:{k:'bar',P:{pitch:-26,spine:[12,10,6,4,4]},hip:92,knee:100,w:30,ang:184,r:.985},obliqR:{k:'bar',P:{pitch:-26,spine:[12,10,6,4,4]},hip:92,knee:100,w:-30,ang:184,r:.985},
 lDip:{as:'pdip',hip:88,knee:3},lDipBottom:{as:'pdipBottom',hip:96,knee:4,P:{pitch:12}},
 kneePU:{k:'kneeP',r:.985,ang:0},kneePUBottom:{k:'kneeP',r:.42,ang:8,pole:[.72,.45,-.72]},
 hindu:{k:'pike',s:S,fit:1,pitch:118,ang:-26,knee:3,r:.985,wide:.24},upDog:{k:'plank',s:S,r:.985,ang:0,sp:[-14,-17,-16,-10,-12]},
 tigerLow:{k:'plank',s:S,r:.735,ang:-42,pole:[.12,-1,-.2]},longPlank:{k:'plank',s:S,r:.985,ang:-40},
 spiderBottom:{k:'plank',s:S,r:.44,ang:8,pole:[.72,.45,-.72]},climb:{k:'plank',s:S,r:.985,ang:0},climbL:{k:'plank',s:S,r:.985,ang:0},
 plankTap:{k:'plank',s:S,r:.985,ang:0,tapP:1},
 maltese:{k:'hands',bal:'ang',to:-.03,s:S,pitch:91,ang:20,hip:-1,knee:2,wide:.44,sp:[0,0,1,-10,-16]},
 tuckHs:{k:'hands',pitch:172,ang:2,hip:118,knee:126,sp:[6,6,4,-8,-14]},forearmHs:{k:'hands',pitch:181,ang:-43,r:.72,hip:0,knee:2,pole:[.1,-1,-.2],sp:[0,-2,-6,-12,-18]},
 sideDip:{k:'side',sag:-15},sideStar:{k:'side',star:1},
 straddleL:{k:'plet',hip:94,knee:2,add:36,pitch:-5},
 slCalf:{k:'stand',hx:.37,pitch:0,hip:2,knee:4,wide:.06,R:{hip:26,knee:84}},slCalfUp:{k:'stand',hx:.37,pitch:0,hip:2,knee:4,wide:.06,heel:1,R:{hip:26,knee:84}},
 revTop:{k:'kneel',s:S,pitch:0,hip:0,knee:90,nord:3},revNordic:{k:'kneel',s:S,pitch:-44,hip:0,knee:134,nord:3,sp:[0,0,0,4,4]},
 arch0:{k:'raw',view:1.35,pitch:90,sp:[0,0,0,-4,-4],L:{hip:0,knee:2,add:-1,foot:62},floor:'torso',hands:J=>AFWD(J,.02)},
 archUp:{k:'raw',view:1.35,pitch:90,sp:[-9,-12,-12,-6,-8],L:{hip:-17,knee:3,add:-1,foot:46},floor:'torso',hands:J=>AFWD(J,.10)},
 crunch0:{k:'raw',view:1.35,pitch:-90,sp:[0,0,0,6,6],L:PLANT(),floor:'torso',hands:J=>EARS(J)},
 crunchUp:{k:'raw',view:1.35,pitch:-90,sp:[10,16,18,10,8],L:PLANT(),floor:'torso',hands:J=>EARS(J)},
 sitTop:{k:'raw',view:1.35,pitch:-14,sp:[8,8,8,6,4],L:PLANT(),floor:'torso',hands:J=>EARS(J)},
 bikeL:{k:'raw',view:1.2,pitch:-90,sp:[8,14,16,10,8],tw:30,L:{hip:24,knee:8,add:-3,foot:30},R:{hip:100,knee:104,add:-3,foot:20},floor:'torso',hands:J=>EARS(J)},
 bikeR:{k:'raw',view:1.2,pitch:-90,sp:[8,14,16,10,8],tw:-30,R:{hip:24,knee:8,add:-3,foot:30},L:{hip:100,knee:104,add:-3,foot:20},floor:'torso',hands:J=>EARS(J)},
 twistL:{k:'raw',view:.7,pitch:-38,sp:[6,8,8,2,2],tw:40,L:{hip:78,knee:50,add:-4,foot:10},floor:'torso',hands:J=>TWH(J,1)},
 twistR:{k:'raw',view:.7,pitch:-38,sp:[6,8,8,2,2],tw:-40,L:{hip:78,knee:50,add:-4,foot:10},floor:'torso',hands:J=>TWH(J,-1)},
 flutL:{k:'raw',view:1.35,pitch:-90,sp:[2,3,6,10,8],L:{hip:36,knee:2,add:-3,foot:40},R:{hip:10,knee:2,add:-3,foot:40},floor:'torso',hands:SIDES},
 flutR:{k:'raw',view:1.35,pitch:-90,sp:[2,3,6,10,8],R:{hip:36,knee:2,add:-3,foot:40},L:{hip:10,knee:2,add:-3,foot:40},floor:'torso',hands:SIDES},
 revC0:{k:'raw',view:1.35,pitch:-90,sp:[0,0,0,4,4],L:{hip:88,knee:92,add:-3,foot:10},floor:'torso',sz:-.47,hands:SIDES},
 revC1:{k:'raw',view:1.35,pitch:-122,sp:[14,12,8,6,4],L:{hip:128,knee:100,add:-3,foot:10},floor:'chest',sz:-.47,hands:SIDES},
 tuckUp:{k:'lie',pitch:-40,hip:130,knee:126,sp:[8,8,8,6,4],arms:'toes',ax:.25},
 revPlank:{k:'raw',view:1.2,pitch:-68,sp:[0,0,0,4,6],L:{ankle:[.09,.07,.80],pole:[0,1,0],foot:-48},root:[0,.39,0],hands:J=>{const h=s=>({...g.HANDS.FLAT(.2,J.at('uarm',s)[2]-.02),pole:[.3,0,-1]});return{L:h('L'),R:h('R')};}},
 jumpAir:{k:'raw',view:.9,root:[0,1.22,0],L:{hip:4,knee:8,add:-1,foot:52},hands:J=>{const h=s=>hand([.30,J.at('uarm',s)[1]-.47,J.at('uarm',s)[2]-.10],{pole:[.7,0,-1]});return{L:h('L'),R:h('R')};}},
 tuckAir:{k:'raw',view:.9,pitch:14,sp:[4,4,2,0,0],root:[0,1.22,0],L:{hip:112,knee:104,add:-1,foot:30},hands:J=>{const h=s=>hand([.215,J.at('shin',s)[1]-.02,J.at('shin',s)[2]+.03],{pole:[1,0,-.6]});return{L:h('L'),R:h('R')};}},
 bulgTop:{k:'raw',view:1.15,pitch:6,L:{ankle:[.09,.082,.34],pole:[.05,0,1],foot:0,out:4},R:{ankle:[.09,.47,-.50],pole:[0,-.6,1],foot:150},root:[0,.88,.02],bench:[.405,-.86,-.44,.32],hands:J=>CLASP(J)},
 bulgLow:{k:'raw',view:1.15,pitch:16,L:{ankle:[.09,.082,.34],pole:[.05,0,1],foot:0,out:4},R:{ankle:[.09,.47,-.50],pole:[0,-.6,1],foot:150},root:[0,.52,-.05],bench:[.405,-.86,-.44,.32],hands:J=>CLASP(J)},
 cosTop:{k:'raw',view:.45,L:{ankle:[.52,.082,0],pole:[.35,0,1],foot:0,out:22},root:[0,.78,-.03],hands:J=>CLASP(J)},
 cosLow:{k:'raw',view:.45,pitch:30,sp:[2,0,-4,-8,-8],L:{ankle:[.52,.082,0],pole:[.55,0,1],foot:0,out:28},R:{ankle:[.52,.082,0],pole:[.1,.2,1],foot:0,out:14},root:[.33,.34,-.16],hands:J=>CLASP(J)},
 stepA:{k:'raw',view:1.15,pitch:10,L:{ankle:[.10,.482,.32],pole:[.05,0,1],foot:0},R:{ankle:[.10,.082,-.06],pole:[.05,0,1],foot:0},root:[0,.90,-.02],pbox:[.40,.19,.62,.34],hands:J=>ARMS(J)},
 stepB:{k:'raw',view:1.15,pitch:10,L:{ankle:[.10,.482,.32],pole:[.05,0,1],foot:0},R:{ankle:[.10,.56,-.08],pole:[.05,0,1],foot:34},root:[0,1.13,.16],pbox:[.40,.19,.62,.34],hands:J=>ARMS(J)},
 stepC:{k:'raw',view:1.15,pitch:0,L:{ankle:[.10,.482,.32],pole:[.05,0,1],foot:0},R:{ankle:[.10,.482,.32],pole:[.05,0,1],foot:0},root:[0,1.325,.31],pbox:[.40,.19,.62,.34],hands:J=>ARMS(J)},
 horse:{k:'raw',view:.4,pitch:6,L:{ankle:[.46,.082,0],pole:[1,0,.4],foot:0,out:38},root:[0,.50,-.10],hands:J=>{const h=s=>hand([.17,J.at('uarm',s)[1]-.02,J.at('uarm',s)[2]+.49],{n:[-.2,-1,0],pole:[.6,-1,-.35]});return{L:h('L'),R:h('R')};}},
 slWall:{k:'raw',view:1.05,L:{ankle:[.10,.082,0],pole:[.05,.2,1],out:4},R:{hip:86,knee:3,add:-3,foot:8},root:[0,.50,-.43],wall:-.63,hands:J=>CLASP(J)},
 bb0:{k:'raw',view:1.35,pitch:-90,sp:[0,0,0,2,2],L:{ankle:[.14,.085,.44],pole:[0,1,.2],foot:0},floor:'torso',hands:J=>BBH(J)},
 bbMid:{k:'raw',view:1.35,pitch:-98,sp:[-8,-10,-12,-3,-5],L:{ankle:[.14,.085,.44],pole:[0,1,.2],foot:0},root:[0,.52,-.02],hands:J=>BBH(J)},
 bbUp:{k:'raw',view:1.35,pitch:-82,sp:[-20,-24,-24,-14,-16],L:{ankle:[.14,.085,.44],pole:[0,1,.2],foot:0},root:[0,.72,-.02],hands:J=>BBH(J)},
 midSplit:{k:'raw',view:.35,pitch:22,sp:[2,2,2,-4,-6],L:{ankle:[.93,.075,.06],pole:[0,1,.4],foot:-30},root:[0,.115,0],hands:J=>{const h=s=>({...g.HANDS.FLAT(.18,J.at('uarm',s)[2]+.22),pole:[.6,.2,-1]});return{L:h('L'),R:h('R')};}},
 pancake0:{k:'raw',view:.7,pitch:32,sp:[4,4,4,-4,-6],L:{ankle:[.66,.075,.60],pole:[.1,1,0],foot:-60},root:[0,.12,0],hands:J=>{const h=s=>({...g.HANDS.FLAT(.16,J.at('uarm',s)[2]+.10),pole:[.6,.2,-1]});return{L:h('L'),R:h('R')};}},
 pancake:{k:'raw',view:.7,pitch:62,sp:[7,7,7,-6,-10],L:{ankle:[.66,.075,.60],pole:[.1,1,0],foot:-60},root:[0,.12,0],hands:J=>{const h=s=>({...g.HANDS.FLAT(.18,J.at('uarm',s)[2]+.33),pole:[.8,.6,0]});return{L:h('L'),R:h('R')};}},
};
const CV=new Set(['bar']);
const res=(n)=>{const t=T[n];if(!t)throw Error('no pose '+n);if(!t.as)return{...t};const b=res(t.as);return{...b,...t,P:{...(b.P||{}),...(t.P||{})}};};
g.resPose=res;
/** Where the weight of the body sits, from the usual share of each part. */
g.com=B=>{const p=n=>B.p[B.ix[n]],V=THREE.Vector3,m=(a,b,k)=>a.clone().lerp(b,k),s=new V();let W=0;const add=(v,w)=>{s.addScaledVector(v,w);W+=w;},hip=m(p('thighL'),p('thighR'),.5),sh=m(p('uarmL'),p('uarmR'),.5);
 add(p('head').clone().add(new V(0,.08,0).applyQuaternion(B.q[B.ix.head])),8.1);add(m(sh,hip,.52),49.7);
 for(const k of'LR'){add(m(p('uarm'+k),p('farm'+k),.44),2.8);add(m(p('farm'+k),p('hand'+k),.43),1.6);add(p('hand'+k),.6);add(m(p('thigh'+k),p('shin'+k),.43),10);add(m(p('shin'+k),p('foot'+k),.43),4.65);add(p('foot'+k),1.45);}
 return s.multiplyScalar(1/W);};
/** A body held by the hands alone hangs under them or stands over them. how: 'ang' swings the arms, 'pitch' leans the body, 'reach' slides the hands along the floor at the same height (bent arms). to: how far in front of the hands the weight may stay. */
g.balance=(B,P,how='ang',to=0)=>{if(!P.arm)return;const s=P.arm.side,L=B.side.L.l1+B.side.L.l2;for(let i=0;i<40;i++){g.settle(B,P);const e=g.com(B).z-(s?B.Ws[s].z:(B.Ws.L.z+B.Ws.R.z)/2)-to;if(Math.abs(e)<.003)break;
  if(how==='reach'){const a=P.arm.ang*Math.PI/180,v=Math.cos(a)*P.arm.r*L,h=Math.sin(a)*P.arm.r*L-Math.max(-.05,Math.min(.05,e*.9));P.arm.ang=(Math.atan2(h,v)*180/Math.PI+(v<0?360:0))%360;P.arm.r=Math.min(.99,Math.hypot(h,v)/L);}
  else if(how==='pitch')P.pitch+=Math.max(-5,Math.min(5,e*90));else{let c=Math.cos(P.arm.ang*Math.PI/180)*P.arm.r*L;if(Math.abs(c)<.14)c=.14*Math.sign(c||1);P.arm.ang-=Math.max(-7,Math.min(7,e/c*38));}}g.settle(B,P);};
/** Solve one position. m: {straddle,wide,oneArm,archer,...}, B: body */
g.solvePose=(B,D,name,m={})=>{
 const t=res(name),dj=D.poses[name],c=g.conv(name,dj,{s:t.s||1});
 const pr=t.P||{},P={pitch:t.pitch??pr.pitch??c.pitch,root:[0,1.2,0],spine:(t.sp||pr.spine||[0,0,0,0,0]).slice(),sh:{el:0,pro:0,...(pr.sh||{}),...(t.sh||{})}};
 if(t.nk){P.spine[3]=t.nk[0];P.spine[4]=t.nk[1];}
 const cl=c.leg,L=pr.leg?{...pr.leg}:{hip:cl.hip,knee:cl.knee,foot:36,add:/^(hands|bar|plank|forearm|lie|plet)$/.test(t.k)?-5:-3};for(const k of['hip','knee','foot','add'])if(t[k]!==undefined)L[k]=t[k];
 if(m.straddle)L.add=Math.max(L.add,t.k==='pike'?0:38);if(name==='straddleFlag')L.add=36;
 P.legL={...L};P.legR=t.R?{...L,...t.R}:{...L};
 const r=t.r??pr.r??c._r,ang=t.ang??c._ang,Ls=B.side.L.l1+B.side.L.l2;
 const pole=t.pole||[.6,-.6,-.45],loc=!t.pole;
 const fkA=s=>B.p[B.ix['foot'+s]],kn=s=>B.p[B.ix['shin'+s]];
 const both=h=>{P.handL={...h};P.handR={...h};};
 const settle=()=>g.settle(B,P);
 const freeArm=(s,dir,len,x,o={})=>{P['hand'+s]=free({p:[x,1,0],...o});const sg=s==='L'?1:-1;for(let i=0;i<5;i++){B.pose(P);const S=B.Ss[s];const dx=x-S.x*sg;const pl=Math.sqrt(Math.max(0,(len*Ls)**2-dx*dx));const n=Math.hypot(dir[0],dir[1])||1;P['hand'+s].p=[x,S.y+dir[1]/n*pl,S.z+dir[0]/n*pl];}};
 const dropTo=(y=.004,flt)=>{for(let i=0;i<3;i++){B.pose(P);B.skin();let mn=9;const N=B.names;for(let i=0;i<B.n;i++){if(flt&&!flt(N[B.A.ci[i*4]]))continue;mn=Math.min(mn,B.cur[i*3+1]);}P.root[1]+=y-mn;}B.pose(P);};
 const notHand=n=>!/^(hand|farm|uarm|f[1-5])/.test(n);
 const x0=t.wide??(m.x||.21);
 if(m.oneLeg&&!t.R){t.R={hip:58,knee:24};t.wide=.06;if(m.oneLeg==='back')t.R={hip:-6,knee:100};P.legR={...L,...t.R};}P._kind=t.k;P._H=0;if(t.w){P.legL.add=t.w;P.legR.add=-t.w;}
 const J={at:(bone,s,off=[0,0,0])=>{const v=B.p[B.ix[bone+(B.ix[bone+s]!==undefined?s:'')]],sg=s==='L'?1:-1;return[v.x*sg+off[0],v.y+off[1],v.z+off[2]];},q:bone=>B.q[B.ix[bone]]};
 if(t.props)P._props=t.props;
 switch(t.k){
 case 'bar':case 'sbar':{const H=BAR;P._H=H;const X=t.x||m.x||.27;both(t.k==='sbar'?top(H,X):m.under?under(H,.19):over(H,X));
  for(const s of'LR'){P['hand'+s].pole=m.under&&!loc?[.25,-1,.25]:pole.slice();P['hand'+s].loc=loc?1:0;}
  P.arm={ang:((ang%360)+360)%360,r};if(t.k==='sbar'){P.arm.ang=ang;P.handL.pole=P.handR.pole=t.pole||[.3,0,-1];P.handL.loc=P.handR.loc=0;}
  if(t.archer){P.handL.p=[.47,H,0];P.handR.p=[.47,H,0];P.handR.pole=[.4,-1,.0];P.root[0]=.17;P.arm={ang:222,r:.60};P._ax=.17;P.handL.pole=[.7,-.9,-.05];}
  settle();break;}
 case 'bar1':{const H=BAR;P._H=H;P.handL={...over(H,.0),pole:loc?[.6,-.5,-.4]:pole.slice(),loc:loc?1:0};P.arm={ang,r,side:'L',dx:0};P.root[0]=-.17;P.handR=free({p:[.25,1.5,0]});settle();
  freeArm('R',t.fd||[.12,-1],.95,t.fd?.29:.275);settle();if(m.assist){P.handR=free({p:[.36,name==='oneHang'?1.86:1.80,.04],off:0,pole:[.7,-.8,-.2],curl:[70,88,52],thumb:GRIP.thumb,n:[-.3,0,1]});P._towel=1;}B.pose(P);break;}
 case 'para':{const H=PB;P._H=H;both(para(H));for(const s of'LR')P['hand'+s].pole=t.pole||[.25,.1,-1];P.arm={ang,r};settle();break;}
 case 'plet':{const H=PL;P._H=H;both(para(H,.255));if(t.back)for(const s of'LR'){P['hand'+s].d=[-.12,-.55,-.83];P['hand'+s].n=[-.75,-.55,.36];}for(const s of'LR')P['hand'+s].pole=[.3,0,-1];P.arm={ang:t.ang??-4,r:t.r??.985};
  if(t.toes){for(let i=0;i<6;i++){settle();const e=fkA('L').y-.17;P.legL.knee+=e*90;P.legR.knee=P.legL.knee;}}settle();break;}
 case 'plank':{const X=t.x||m.x||.29,hy=t.hy||0;const r=(m.x>.4&&t.r<.5)?.66:(m.one&&t.r<.5)?.50:(t.r??c._r);both(t.rg?para(.052+hy,X):flat(X,0,.052+hy));P._hy=hy;for(const s of'LR')P['hand'+s].pole=(t.pole||[.5,.2,-1]).slice();
  if(m.diamond)for(const s of'LR'){P['hand'+s].d=[-.62,0,.8];if(t.pole)P['hand'+s].pole=[.45,.4,-.9];}
  P.arm={ang,r};if(m.one){P.handL=flat(.07,0,.052+hy);P.handL.pole=[.5,.5,-.9];P.arm.side='L';P.arm.dx=.10;P.legL.add=P.legR.add=20;P.legL.hip=P.legR.hip=0;}
  if(m.archer){P.handL=flat(.42,0,.052,[.4,0,.9]);P.handL.pole=[.7,.45,-.7];P.handR=flat(.42,0,.052,[.4,0,.9]);P.handR.pole=[.4,.3,-1];if(name==='pushBottom'){P.root[0]=.17;P.arm.r=.60;}}
  P.pitch=t.pitch??80;P.legL.hip=P.legR.hip=0;P.legL.knee=P.legR.knee=2;P.spine=t.sp?t.sp.slice():[0,0,0,-5,-11];const fy=t.fy||.182;
  if(m.one)P.handR=free({p:[.12,.6,-.4]});
  for(let i=0;i<45;i++){settle();const a=fkA('L');P.pitch+=(fy-a.y)*42;if(m.az!==undefined){P.arm.ang+=(m.az-a.z)*40/Math.max(.45,P.arm.r);}
   if(m.one){const pv=B.p[0],q=B.q[0];const u=new THREE.Vector3(-.10,.17,-.13).applyQuaternion(q).add(pv);P.handR=free({p:[-u.x,u.y,u.z],pole:[1,.2,-.4],n:[0,1,0]});}}
  settle();const a=fkA('L');P._ankle=[Math.abs(a.x),a.y,a.z];P._foot=t.fy?88:58;P._toe=t.fy?0:-46;P.legL.foot=P.legR.foot=(t.fy?88:58)-(P.pitch-P.legL.hip+P.legL.knee);P.legL.toe=P.legR.toe=P._toe;P._fy=t.fy;
  if(m.free_legs){P._az=P._ankle[2];P._anch=P._ankle;delete P._ankle;}
  if(t.tapP){P.arm={ang:0,r:.985,side:'L',dx:-.06};settle();const S=B.Ss.L;P.handR=free({p:[-S.x+.05,S.y-.12,S.z+.03],n:[0,1,0],pole:[1,-.6,-.2]});settle();}break;}
 case 'kneeP':{both(flat(.27,0));for(const s of'LR')P['hand'+s].pole=(t.pole||[.5,.2,-1]).slice();P.arm={ang,r};P.pitch=66;P.spine=[0,0,0,-5,-11];P.legL.hip=P.legR.hip=0;
  for(let i=0;i<45;i++){P.legL.knee=P.legR.knee=100-P.pitch;settle();const k=kn('L');P.pitch-=(k.y-.062)*60;if(m.kz!==undefined)P.arm.ang+=(m.kz-k.z)*40/Math.max(.45,P.arm.r);}
  settle();P._kz=kn('L').z;P.legL.foot=P.legR.foot=52;P.legL.toe=P.legR.toe=0;break;}
 case 'row':{const H=t.H;P._H=H;P._barH=H;both(over(H,.27));for(const s of'LR'){P['hand'+s].pole=(t.pole||[.6,-.6,-.4]).slice();}P.arm={ang:t.ang,r};P.pitch=-68;P.spine=[0,0,0,4,4];P.legL.hip=P.legR.hip=0;P.legL.knee=P.legR.knee=2;P.legL.foot=P.legR.foot=8;
  for(let i=0;i<60;i++){settle();const a=fkA('L');P.pitch+=(a.y-.082)*40;if(m.az!==undefined)P.arm.ang-=(m.az-a.z)*30;}
  settle();P._az=fkA('L').z;break;}
 case 'air':{m={az:-.95,...m};both(flat(.13,.02,.34));for(const s of'LR'){P['hand'+s].n=[-1,0,0];P['hand'+s].pole=[.9,.1,-.4];P['hand'+s].d=[-.2,-.5,.85];}P.pitch=68;P.legL.hip=P.legR.hip=0;P.legL.knee=P.legR.knee=2;P.spine=[0,0,0,-5,-11];P.root=[0,.52,m.az+.862*Math.sin(68*Math.PI/180)];P.root[1]=.182+.862*Math.cos(68*Math.PI/180);P.legL.foot=P.legR.foot=-8;P.legL.toe=P.legR.toe=-46;if(t.sup){P.pitch=88;P.root=[0,.46,m.az+.60];P.legL.foot=P.legR.foot=34;P.legL.toe=P.legR.toe=0;P.spine=[-3,-4,-4,-8,-12];for(const s of'LR')P['hand'+s]={off:0,p:[.2,.52,P.root[2]+.98],d:[0,.05,1],n:[0,-1,0],pole:[.7,.2,-.5],curl:[4,4,4]};B.pose(P);break;}P._ankle=[.10,.182,m.az];P._foot=58;P._toe=-46;B.pose(P);break;}
 case 'pike':{both(flat(t.wide||.2,0));for(const s of'LR')P['hand'+s].pole=(t.pole||[.5,.2,-1]).slice();P.arm={ang,r:t.r||.985};if(!t.sp)P.spine=[2,2,0,-6,-10];P.legL.knee=P.legR.knee=t.knee;let h=P.pitch-20;const fy=t.fy||(t.add?.13:.15);
  for(let i=0;i<(t.fit?90:30);i++){P.legL.hip=P.legR.hip=h;settle();if(t.fit&&m.az!==undefined)P.pitch-=(fkA('L').z-m.az)*30;const e=fkA('L').y-fy;h+=e*50;}settle();const w=P.pitch-P.legL.hip+P.legL.knee,ft=t.fy?84:38,tw=t.fy?0:-34;P.legL.foot=P.legR.foot=ft-w;P.legL.toe=P.legR.toe=tw;const a=fkA('L');P._ankle=[Math.abs(a.x),a.y,a.z];P._foot=ft;P._toe=tw;P._fy=t.fy;break;}
 case 'hands':{both(flat(x0,0));const q=t.pole||[.5,.2,-1];for(const s of'LR')P['hand'+s].pole=q.slice();if(P.pitch>150)for(const s of'LR')if(!t.pole)P['hand'+s].pole=[.7,.1,-.7];
  P.arm={ang,r:t.r||.985};if(t.one){P.arm.side='L';P.handL=flat(.0,0);P.handL.pole=q.slice();P.arm.dx=0;}
  if(t.roll){P.roll=t.roll;P.root[0]=t.rx;}settle();
  if(t.one==='out'){P.arm.dx=.16;settle();const S=B.Ss.R;P.handR=free({p:[-S.x+.12,S.y+.02,S.z+.48],n:[0,-1,0],pole:[1,.2,0]});}
  if(t.one==='finger')P.handR={...flat(.44,.02,.17),d:[-.1,-.75,.6],n:[-.2,-.6,-.7],pole:[.8,.2,-.4],curl:[-8,6,4]};
  if(t.one==='side'){const S=B.Ss.R;P.handR=free({p:[-S.x+.40,S.y+.20,S.z],n:[0,0,1],pole:[.2,-1,-.2]});P.roll=5;}
  if(t.tap){P.arm={ang:0,r:.985,side:'L',dx:-.10};P.handL=flat(.12,0);P.handL.pole=[.7,.1,-.7];settle();const S=B.Ss.L;P.handR=free({p:[-S.x+.06,S.y-.02,S.z-.13],n:[0,-.3,1],pole:[.8,-.7,-.5]});}
  if(t.walk){const L1=t.walk>0;P.handL=flat(.2,L1?.17:-.17,.052);P.handR=flat(.2,L1?-.17:.17,L1?.11:.052);if(!L1)P.handL.p[1]=.11;for(const s of'LR')P['hand'+s].pole=[.7,.1,-.7];P.arm={ang:L1?-19:19,r:.97};}
  settle();if(t.wz){for(let i=0;i<3;i++){const d=-1.05-(fkA('L').z);for(const s of'LR')P['hand'+s].p[2]+=d;P.root[2]+=d;settle();}}break;}
 case 'split':{P.pitch=0;P.root=[0,.1,0];P.legL={hip:t.f,knee:2,add:-6,foot:20};P.legR={hip:t.b,knee:4,add:-6,foot:70};both(flat(.27,.06,.052+(t.blocks||0)));for(const s of'LR'){P['hand'+s].pole=[.6,.3,-1];}for(let i=0;i<3;i++)dropTo(.004,n=>/thigh|shin|foot|toe|pelvis/.test(n));
  for(let i=0;i<25;i++){B.pose(P);P.legL.hip-=(fkA('L').y-.075)*50;P.legR.hip+=(fkA('R').y-.075)*50;}B.pose(P);const S=B.Ss.L;const hb=t.blocks?S.y-.50:.0;for(const s of'LR'){P['hand'+s].p=[.27,t.blocks?hb:Math.max(.2,S.y-.505),S.z+.03];if(!t.blocks){P['hand'+s].d=[0,-1,.25];P['hand'+s].n=[-.6,0,-.8];P['hand'+s].curl=[-6,4,4];}}P._blocks=t.blocks?hb-.052:0;B.pose(P);break;}
 case 'rr':{const H=t.H,u=t.up||0,mx=(a,b)=>{const v=a.map((x,i)=>x+(b[i]-x)*u),l=Math.hypot(...v);return v.map(x=>x/l);};P._H=H;P._ring=1;both({...GRIP,p:[t.x,H,0],d:t.d||(u===.5?[-.1,.35,.9]:mx([0,1,.05],[-.1,-.5,.86])),n:t.n||(u===.5?[-1,-.1,0]:mx([-1,0,0],[-.75,-.55,-.36])),pole:pole.slice()});P.arm={ang,r};if(t.view!==undefined)P._view=t.view;settle();break;}
 case 'ring':{const H=t.H||1.62;P._H=H;P._ring=1;P.pitch=t.flat?-86:0;P.spine=t.flat?[1,1,1,4,4]:[0,0,0,0,0];for(const s of'LR')P['leg'+s]=t.tuck?{hip:112,knee:122,add:-3,foot:36}:{hip:t.flat?2:3,knee:3,add:-5,foot:36,...(t.leg||{})};P.root=[0,1.3,0];if(t.pitch)P.pitch=t.pitch;if(t.sp)P.spine=t.sp;if(t.view!==undefined)P._view=t.view;
  both({...GRIP,p:[t.x,H,t.hz||0],d:t.d||(t.up?[-.1,-.5,.86]:[.86,-.5,.1]),n:t.n||(t.up?[-.75,-.55,-.36]:[-.5,-.86,0]),pole:t.pole||(t.up?[.3,0,-1]:[.1,.5,-1])});
  for(let i=0;i<30;i++){B.pose(P);const S=B.Ss.L,W=B.Ws.L;P.root[1]+=W.y+(t.h!==undefined?t.h:.505)-S.y;P.root[2]+=W.z+(t.sz??(t.flat?-.18:0))-S.z;}
  if(!t.bent)for(let i=0;i<30;i++){B.pose(P);const e=B.rs.L-.975;for(const s of'LR')P['hand'+s].p[0]-=e*.3;}B.pose(P);break;}
 case 'forearm':{const eh=.045;P.pitch=80;P.legL.hip=P.legR.hip=0;P.legL.knee=P.legR.knee=2;P.spine=[0,0,0,-4,-8];const l2=B.side.L.l2;both({p:[.17,.052,l2],off:0,d:[-.1,0,1],n:[0,-1,0],pole:[.05,-1,-.4],curl:[8,6,6],thumb:FLATT});
  for(let i=0;i<40;i++){B.pose(P);const S=B.Ss.L;P.root[2]-=S.z-.0;P.root[1]+=(eh+B.side.L.l1*.985)-S.y;P.pitch+=(.182-fkA('L').y)*42;}
  B.pose(P);const a=fkA('L');P.legL.foot=P.legR.foot=58-P.pitch-2;P.legL.toe=P.legR.toe=-46;P._foot=58;break;}
 case 'cat':{both(flat(.19,0,.052,t.k==='cat'&&/wrist/.test(name)?[0,0,1]:[-.05,0,1]));if(/wrist/.test(name))for(const s of'LR'){P['hand'+s].d=[.1,0,-1];}for(const s of'LR')P['hand'+s].pole=[.5,.2,/wrist/.test(name)?-.4:-1];P.arm={ang:t.ang??0,r:.975};P.legL.knee=P.legR.knee=90;let h=P.pitch;
  for(let i=0;i<30;i++){P.legL.hip=P.legR.hip=h;P.legL.knee=P.legR.knee=90-(P.pitch-h);settle();const k=kn('L');if(m.kz!==undefined){h-=(m.kz-k.z)*-60;}P.pitch-=Math.max(-3,Math.min(3,(k.y-.062)*16));}
  P.legL.knee=P.legR.knee=90-(P.pitch-h);settle();P._kz=kn('L').z;P.legL.foot=P.legR.foot=52;break;}
 case 'wheelK':{const H=.115;both({...GRIP,p:[.17,H,0],d:[-.25,-.35,.9],n:[0,-.93,-.35],pole:[.5,-.2,-1]});P.arm={ang,r:.97};P.legL.hip=P.legR.hip=t.hip;P._wheel=1;
  for(let i=0;i<30;i++){P.legL.knee=P.legR.knee=90-(P.pitch-t.hip);settle();const k=kn('L');P.pitch-=(k.y-.062)*30;if(m.kz!==undefined){const d=m.kz-k.z;for(const s of'LR')P['hand'+s].p[2]+=d*.7;}}
  settle();P._kz=kn('L').z;P.legL.foot=P.legR.foot=52;break;}
 case 'wheelS':{const H=.115;both({...GRIP,p:[.17,H,0],d:[-.25,-.35,.9],n:[0,-.93,-.35],pole:[.5,-.2,-1]});P.arm={ang,r:.97};P._wheel=1;P.legL.knee=P.legR.knee=t.knee;if(name==='abStandOut'){P.legL.hip=P.legR.hip=2;P.spine=[1,1,1,-4,-6];}else P.spine=[4,4,2,0,0];
  let h=P.pitch-20;for(let i=0;i<40;i++){if(name==='abStandOut'){settle();P.pitch+=(.182-fkA('L').y)*42;}else{P.legL.hip=P.legR.hip=h;settle();h+=(fkA('L').y-.15)*50;}if(m.az!==undefined){const d=m.az-fkA('L').z;for(const s of'LR')P['hand'+s].p[2]+=d*.7;}}
  settle();const w=P.pitch-P.legL.hip+P.legL.knee,ft=name==='abStandOut'?58:36;P.legL.foot=P.legR.foot=ft-w;P.legL.toe=P.legR.toe=name==='abStandOut'?-46:-32;const a=fkA('L');P._az=a.z;P._ankle=[Math.abs(a.x),a.y,a.z];P._foot=ft;P._toe=P.legL.toe;break;}
 case 'stand':case 'benchH':{both(free({p:[.3,1,0]}));if(t.hip===undefined&&!t.P){P.pitch=0;P.legL.hip=P.legR.hip=2;P.legL.knee=P.legR.knee=4;}else if(t.pitch===undefined)P.pitch=c.pitch;
  const w=t.wide||.115,H=B.side.L.H;P.legL.add=P.legR.add=2;B.pose(P);const heel=t.heel?.055:0;
  for(let i=0;i<4;i++){B.pose(P);const a=fkA('L');P.root[1]+=.082+heel-a.y;P.root[2]+=0-a.z;P.root[0]=(t.R&&!t.R.kn&&!t.R.toe)?w-.0-.13:0;}
  if(t.hip>95&&!t.R){P.root[1]+=.0;}
  P.legL={...P.legL,ankle:[w,.082+heel,0],foot:heel?26:0,toe:heel?-24:0,out:t.out||6,pole:[t.out?.55:.12,0,1]};P._fk={...L};
  if(!t.R)P.legR={...P.legL};else if(t.R.toe){let k=P.legR;for(let i=0;i<30;i++){B.pose(P);const e=fkA('R').y-.17;k.knee=Math.max(2,Math.min(130,k.knee-e*70));}k.foot=52-(P.pitch-k.hip+k.knee);k.toe=-42;k.add=1;}
  else if(t.R.kn){const k=P.legR;k.add=1;for(let i=0;i<30;i++){B.pose(P);const e=kn('R').y-.062;P.root[1]-=e*.5;}k.knee=90-(P.pitch-k.hip);k.foot=52;}
  else{P.legR.add=t.R.add||2;P.legR.foot=12;}
  if(P.root[0])P.legL.ankle[0]=w+P.root[0]*0;
  if(t.R&&!t.R.kn&&!t.R.toe){P.root[0]=-.05;P.legL.ankle[0]=.02;P.legL.pole=[.1,0,1];}
  // arms
  if(t.k==='benchH'){both(flat(.2,.50,.72+.052));for(const s of'LR')P['hand'+s].pole=[.4,-.2,-1];P._benchZ=.5;for(let i=0;i<30;i++){B.pose(P);const S=B.Ss.L,W=B.Ws.L,d=Math.hypot(S.x-W.x,S.y-W.y,S.z-W.z)/Ls;const want=.96;const cz=S.z-W.z;for(const s of'LR')P['hand'+s].p[2]=.50;P.pitch+=(d-want)*40;P.legL.ankle[2]=P.legR.ankle[2]=0;const h=B.p[0];}B.pose(P);break;}
  if(t.post){const y=t.post;for(const s of'LR')P['hand'+s]={...GRIP,p:[.0,y+(s==='L'?.05:-.06),.47],d:[-.9,.1,.42],n:[-.42,0,-.9],pole:[.8,-1,-.2]};P._post=.47;}
  else if(t.cable){B.pose(P);for(let q=0;q<5;q++){B.pose(P);const S=B.Ss.L,n=Math.hypot(...t.cable),cz=S.z+t.cable[0]/n*.95*Ls,cy=S.y+t.cable[1]/n*.95*Ls;for(const s of'LR')P['hand'+s]={...GRIP,off:0,p:[.2,cy,cz],d:t.cable[1]>0?[-.05,.1,1]:[-.05,-.9,.45],n:t.cable[1]>0?[0,-1,.1]:[0,-.45,-.9],pole:[.8,-.7,-.3]};}P._cable=1;}
  else if(t.pray){for(const s of'LR')P['hand'+s]={off:0,p:[.035,.0,.0],d:[0,1,.12],n:[-1,0,0],pole:[1,-.8,.2],curl:[2,2,2]};B.pose(P);const S=B.Ss.L;for(const s of'LR')P['hand'+s].p=[.035,S.y-.22,S.z+.24];}
  else if(t.cross){B.pose(P);const S=B.Ss.L;P.handR=free({p:[-.22,S.y-.03,S.z+.33],n:[0,0,-1],pole:[.4,.1,1]});P.handL=free({p:[-.04,S.y+.06,S.z+.36],n:[0,-.4,-1],pole:[.8,-1,.2]});}
  else if(t.door){B.pose(P);const S=B.Ss.L;P.handL={off:0,p:[S.x+.27,S.y+.25,S.z-.07],d:[0,1,0],n:[0,0,1],pole:[1,-1,-.5],curl:[4,4,4]};P._door=[S.x+.27,S.z+.02];freeArm('R',[.1,-1],.96,.27);}
  else if(t.toFloor){for(let i=0;i<4;i++){B.pose(P);const S=B.Ss.L;for(const s of'LR')P['hand'+s]=free({p:[.17,Math.max(.15,S.y-.5),S.z+.04],n:[-.3,0,-1],pole:[.6,.2,-1]});}}
  else if(t.half){for(let i=0;i<3;i++){B.pose(P);const S=B.Ss.L;for(const s of'LR')P['hand'+s]=free({p:[.24,Math.max(.12,S.y-.5),S.z+.06],n:[-1,0,0],pole:[.6,.2,-1]});}}
  else if(t.onKnee){B.pose(P);const K=kn('L');for(const s of'LR')P['hand'+s]=free({p:[s==='L'?.13:-.03,K.y+.105,K.z-.09],n:[0,-1,0],pole:[1,.1,-.6]});}
  else{const x=t.hx??.27,d=t.up?[1,.05]:/^(armsFront|standBox)$/.test(name)?[1,.0]:/armsUp|overhead/.test(name)?[.02,1]:[.05,-1];
   for(const s of'LR')freeArm(s,d,/armsUp|overhead/.test(name)?.975:.965,x,{n:t.n||[-1,0,0],pole:/armsUp|overhead/.test(name)?[.6,-.2,-.6]:[.6,-1,-.35]});}
  if(t.gob){P._gob=1;for(let i=0;i<3;i++){B.pose(P);const S=B.Ss.L;for(const s of'LR')P['hand'+s]={off:0,p:[.062,S.y-.13,S.z+.22],d:[0,.95,.3],n:[-1,0,0],pole:[.55,-1,-.1],curl:[14,14,10]};}}
  if(t.db){P._db=1;for(const s of'LR'){const p=P['hand'+s].p;P['hand'+s]={...GRIP,p:[.2,p[1]+.06,p[2]+.03],d:[0,1,.05],n:[0,-.05,1],pole:[.7,-.2,-.5]};}}
  if(t.hands){for(let i=0;i<2;i++){B.pose(P);const h=t.hands(J);P.handL=h.L;P.handR=h.R;}if(t.view!==undefined)P._view=t.view;}
  if(t.tilt)P.tilt=t.tilt;B.pose(P);break;}
 case 'sit':{both(flat(.27,0));P.root=[0,.3,0];P.legL.add=P.legR.add=m.straddle?34:-4;P.legL.hip=P.legR.hip=t.hip;if(m.tuck){P.legL.knee=P.legR.knee=62;P.legL.hip=P.legR.hip=name==='seatComp'?120:132;}
  if(m.single&&name==='seatComp2')P.legR.hip=88;P.spine=[3,4,6,2,0];dropTo(.004,n=>/pelvis|spine1/.test(n));if(name==='seatComp')for(let i=0;i<25;i++){B.pose(P);const e=fkA('L').y-.062;P.legL.hip-=e*40;P.legR.hip=P.legL.hip;}else if(m.single){for(let i=0;i<25;i++){B.pose(P);P.legR.hip-=(fkA('R').y-.062)*40;}}B.pose(P);const S=B.Ss.L;for(const s of'LR'){P['hand'+s]=flat(m.straddle?.13:.24,P.root[2]+(m.straddle?.42:t.hz-.12),.055);P['hand'+s].pole=[1,.1,-.4];}
  B.pose(P);break;}
 case 'benchSit':{P._bench={y:.46,z0:-.75,z1:.16};P.root=[0,.62,0];P.legL.add=P.legR.add=4;both(flat(.25,0,.46+.052));for(const s of'LR')P['hand'+s].pole=[.35,0,-1];P.arm={ang:-3,r:.985};settle();const kk=P.legL;for(let i=0;i<20;i++){settle();kk.knee+=(fkA('L').y-.085)*70;kk.hip+=(fkA('L').y-.085)*-20;P.legR.knee=kk.knee;P.legR.hip=kk.hip;}kk.foot=P.legR.foot=-(P.pitch-kk.hip+kk.knee);settle();break;}
 case 'lie':{both(free({p:[.2,1,0]}));P.root=[0,.5,0];P.legL.add=P.legR.add=-5;P.legL.foot=P.legR.foot=40;
  for(let k=0;k<2;k++){const q=B;if(t.arms==='up')for(const s of'LR'){B.pose(P);const cq=B.q[B.ix.chest],d=new THREE.Vector3(0,1,.16).applyQuaternion(cq);freeArm(s,[d.z,d.y],.965,.2,{n:[-1,0,0],pole:[.6,-.3,.2]});}else for(const s of'LR'){B.pose(P);const f=fkA('L'),S0=B.Ss.L;freeArm(s,[f.z-.1-S0.z,f.y-S0.y],.965,t.ax||.17,{n:[-1,0,0]});}
   dropTo(.004,notHand);}
  for(const s of'LR'){B.pose(P);const cq=B.q[B.ix.chest];if(t.arms==='up'){const d=new THREE.Vector3(0,1,.16).applyQuaternion(cq);freeArm(s,[d.z,d.y],.965,.2,{n:[-1,0,0],pole:[.6,-.3,.2]});}else{const f=fkA('L'),S0=B.Ss.L;freeArm(s,[f.z-.1-S0.z,f.y-S0.y],.965,t.ax||.17,{n:[-1,0,0]});}}
  B.pose(P);break;}
 case 'benchL':case 'benchD':{const by=.46;P._bench={y:by,z0:-.62,z1:.62,hw:.145};P.root=[0,.8,0];P.legL.add=P.legR.add=-5;P.legL.foot=P.legR.foot=40;if(!t.sp)P.spine=t.k==='benchD'?[0,0,0,14,22]:[0,0,0,4,4];if(m.tuck&&t.k==='benchD'){P.legL.hip=P.legR.hip=95;P.legL.knee=P.legR.knee=115;}
  if(t.k==='benchD'){P.spine[2]=Math.max(0,(-90-P.pitch)*.38);P.spine[3]=10+(-90-P.pitch)*.34;P.spine[4]=8+(-90-P.pitch)*.2;}
  both({...GRIP,p:[.1,by+.05,-.6],off:0,d:[0,-.3,1],n:[0,-1,-.3],pole:[.9,.8,-.2]});
  for(let i=0;i<4;i++){dropTo(by+.004,n=>/chest|spine|shl|pelvis|clav/.test(n));B.pose(P);const S=B.Ss.L;P.root[2]+=-.30-S.z;}
  B.pose(P);{const h=B.p[B.ix.head];for(const s of'LR')P['hand'+s]={...GRIP,along:.78,off:1,p:[.17,by-.02,-.50],d:[-.1,-.85,-.5],n:[-1,.05,.1],pole:[.6,1,-.2]};}B.pose(P);break;}
 case 'bridge':{both(flat(.27,0));P.root=[0,.3,0];for(const s of'LR')P['leg'+s].add=3;P.legL.hip=t.hip;P.legL.knee=t.knee;if(!t.R)P.legR={...P.legL};else P.legR.foot=10;P.spine=[0,0,(-90-P.pitch)*.45,(-90-P.pitch)*.33+6,(-90-P.pitch)*.2+6];
  for(let i=0;i<14;i++){dropTo(.004,n=>/chest|shl|clav|uarm/.test(n));const S=B.Ss.L;P.root[2]+=-.45-S.z;B.pose(P);const e=fkA('L').y-(t.heel?.10:.082);P.legL.knee+=e*50;if(!t.R)P.legR.knee=P.legL.knee;}
  {const S=B.Ss.L;for(const s of'LR'){P['hand'+s]=flat(.27,S.z+.47,.05);P['hand'+s].pole=[.8,-.6,0];}}const w=P.pitch-P.legL.hip+P.legL.knee;P.legL.foot=(t.heel?-28:0)-w;if(!t.R)P.legR.foot=P.legL.foot;B.pose(P);P._bank=[Math.abs(fkA('L').x),fkA('L').y,fkA('L').z];P._bfoot=t.heel?-28:0;P._slider=t.heel?1:0;break;}
 case 'benchB':{const by=.46;P._bench={y:by,z0:-.52,z1:.0,wide:1};both(flat(.24,-.06,by+.052));for(const s of'LR')P['hand'+s].pole=(t.pole||[.2,0,-1]).slice();P.arm={ang:name==='benchDip'?24:28,r};let h=t.hip;const ft=-30;
  for(let i=0;i<30;i++){P.legL.hip=P.legR.hip=h;settle();h+=(.095-fkA('L').y)*50;if(m.az!==undefined)P.arm.ang+=(m.az-fkA('L').z)*60;}
  settle();P.legL.foot=P.legR.foot=ft-(P.pitch-P.legL.hip+P.legL.knee);P._az=fkA('L').z;break;}
 case 'kneel':{both(free({p:[.3,1,0]}));for(const s of'LR'){P['leg'+s].add=3;P['leg'+s].foot=46;}for(let i=0;i<4;i++){B.pose(P);const k=kn('L');P.root[1]+=.062-k.y;P.root[2]+=0-k.z;}
  if(t.reach){for(let i=0;i<3;i++){B.pose(P);const S=B.Ss.L;for(const s of'LR')P['hand'+s]=flat(.19,S.z+Math.sqrt(Math.max(.05,(.96*Ls)**2-(S.y-.052)**2)),.052);for(const s of'LR')P['hand'+s].pole=[.8,.6,0];}}
  else{B.pose(P);const S=B.Ss.L;const q=[[.10,-.42,.24],[.26,-.36,.24],[.10,-.36,.27],[.18,-.26,.33]][t.nord];if(t.nord===2)for(const s of'LR'){P['hand'+s]=flat(.27,S.z+.02,.052);P['hand'+s].pole=[.7,.3,-.8];}else for(const s of'LR')P['hand'+s]=free({p:[q[2],S.y+q[1]+.02,S.z+q[0]+.10],n:[0,-1,.2],pole:[.6,-.2,-1]});}
  P._anchor=1;P.kn=[.062,0];B.pose(P);break;}
 case 'side':{P.pitch=0;P.roll=-72;P.spine=[0,0,0,0,0];for(const s of'LR')P['leg'+s]={hip:0,knee:2,add:-5,foot:0};P.root=[0,.5,0];P.spine_side=t.sag?-t.sag*.6:0;if(t.sag){P.legL.add+=t.sag;P.legR.add-=t.sag;}if(t.star)P.legR.add=36;
  // supporting forearm (left) straight under the shoulder, pointing forward
  P.handL={off:0,p:[0,.052,.26],d:[0,0,1],n:[0,-1,0],pole:[0,-1,-.3],curl:[8,6,6],thumb:FLATT};P.handR=free({p:[0,1,0]});
  for(let i=0;i<40;i++){B.pose(P);const S=B.Ss.L;P.root[1]+=(.045+B.side.L.l1*.985)-S.y;P.handL.p=[S.x,.052,S.z+B.side.L.l2];const f=fkA('L');P.roll+=(f.y-.075)*30;}
  B.pose(P);const S=B.Ss.R;P.handR=free({p:[-S.x+.0,S.y+.50,S.z],n:[0,0,1],pole:[.3,-1,-.4]});B.pose(P);break;}
 case 'raw':{P.pitch=t.pitch||0;P.spine=(t.sp||[0,0,0,0,0]).slice();P.sh={el:0,pro:0,...(t.sh||{})};P.root=(t.root||[0,1,0]).slice();P._view=t.view;if(t.roll)P.roll=t.roll;P._dbs=t.db;
  const leg=o=>o.ankle?{toe:0,foot:0,...o,ankle:o.ankle.slice(),pole:o.pole.slice()}:{hip:2,knee:3,add:-3,foot:0,toe:0,...o};
  P.legL=leg(t.L);P.legR=leg(typeof t.R==='function'?t.L:(t.R||t.L));both(free({p:[.3,.6,0]}));if(t.bend){P.spine_side=t.bend;}if(t.tw)P.spine_tw=t.tw;if(t.bench)P._bench={y:t.bench[0],z0:t.bench[1],z1:t.bench[2],wide:1};if(t.pbox)P._pbox=t.pbox;
  if(typeof t.R==='function'){B.pose(P);P.legR=leg(t.R(J));}
  if(t.floor){dropTo((t.lie||0)+.004,t.floor==='torso'?n=>/chest|spine|pelvis/.test(n):t.floor==='chest'?n=>/chest|shl|clav/.test(n):t.floor==='side'?n=>/chest|spine|pelvis|thighL|shinL|shl|uarmL/.test(n):n=>/thigh|shin|pelvis/.test(n));if(typeof t.R==='function'){P.legR=leg(t.R(J));B.pose(P);}}
  if(t.sz)for(let i=0;i<3;i++){B.pose(P);P.root[2]+=t.sz-B.Ss.L.z;dropTo((t.lie||0)+.004,t.floor==='chest'?n=>/chest|shl|clav/.test(n):n=>/chest|spine|pelvis/.test(n));}
  if(!t.floor&&!t.root&&!t.lib){for(let i=0;i<3;i++){B.pose(P);const a=fkA('L');P.root[1]+=.082-a.y;}}
  if(!t.floor&&!t.root&&!t.lib){B.pose(P);const a=fkA('L'),x=Math.abs(a.x);P.legL={ankle:[x,.082,a.z],pole:[.12,0,1],foot:0,toe:0,out:5};P.legR=t.R?P.legR:{...P.legL};}
  if(t.lib){g.libSolve(B,t,P,dropTo);if(t.wall)P._wall=t.wall;break;}
  B.pose(P);const h=t.hands(J);P.handL=h.L;P.handR=h.R;B.pose(P);if(t.floor==='side')for(let i=0;i<2;i++){dropTo(.004,n=>!/^(hand|farm|f\d)/.test(n));const h=t.hands(J);P.handL=h.L;P.handR=h.R;B.pose(P);}if(t.wall)P._wall=t.wall;break;}
 case 'flag':{const v=name==='vflag';P.pitch=0;P.roll=v?166:90;for(const s of'LR')P['leg'+s]={...L,hip:t.hip||0,knee:t.knee||2,add:t.add||-5,foot:36};P.root=[v?.62:1.0,v?1.75:1.4,0];
  const lo=v?.62:.88,hi=v?1.30:1.92;P.handL={...GRIP,p:[0,hi,0],d:[-.75,0,.65],n:[-.65,0,-.75],pole:[.3,-.3,-1]};P.handR={...GRIP,p:[0,lo,0],d:[.75,0,.65],n:[.65,0,-.75],pole:[.3,-.3,-1]};
  const tl=v?.70:.975,tr=v?.90:.97;const er=()=>{B.pose(P);return (B.rs.L-tl)**2+(B.rs.R-tr)**2;};let h=.08;for(let i=0;i<160;i++){let e=er(),ok=0;for(const[k,q]of[[0,h],[0,-h],[1,h],[1,-h]]){P.root[k]+=q;const e2=er();if(e2<e){e=e2;ok=1;}else P.root[k]-=q;}if(!ok)h*=.5;}B.pose(P);break;}
 }
 if(!t.lib&&t.arms&&typeof t.arms==='object'){B.pose(P);for(let i=0;i<3;i++){const h=g.libArms(B,t,P);const w=t.only||'LR';for(const s of w)P['hand'+s]=h[s];B.pose(P);}}
 P._reach=[B.rs.L,B.rs.R];for(const s of'LR')if(P['hand'+s].free)P['hand'+s].fr=Math.min(.985,B.rs[s]);
 if(t.bal!==undefined&&!m.assist){g.balance(B,P,t.bal,t.to||0);}return P;};
})(window);
