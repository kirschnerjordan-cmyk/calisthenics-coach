/* Flips, rolls and swings. These play one way, in seconds, instead of forward and back.
   A key: t seconds, pi pitch (minus = backward), ro roll, tw twist about the body's own length, sp spine, h/k hip and knee (hR/kR right leg),
   ad leg spread (adR), fa foot angle to the floor, a arms [forward-up angle, out, elbow] or 'tuck' or 'shin' (aR right arm).
   wy [left, right] on a key: 1 swings that arm from the shoulder on the way there, 0 keeps the hand where it is.
   c what carries the body: f both feet, L/R one foot, h hands on the floor, b back or belly, g grip on the bar, hip hips on the bar, nothing = in the air.
   at [x,z] where that contact is. Air keys follow a real jump arc between the last and next contact. */
(function(g){
const D=Math.PI/180,BAR=2.32,FL=()=>g.HANDS.FLATT,V=(x,y,z)=>new THREE.Vector3(x,y,z);
const UPA=[172,10,4],DN=[8,12,14],TK={h:118,k:128,sp:[10,12,12,8,8],a:'tuck'};
const stand=(t,o={})=>({t,c:'f',pi:0,h:0,k:4,a:DN,...o});
const T={
 backflip:{ph:[0,.4,1,1.2,2,2,2.4,3,3,3],pic:4,az:1.35,K:[stand(0,{a:UPA}),{t:.36,c:'f',pi:40,h:92,k:82,a:[-48,10,8]},{t:.62,c:'f',pi:-6,h:-6,k:3,fa:52,sp:[-3,-4,-5,-6,-6],a:[176,6,3]},
  {t:.74,pi:-48,h:45,k:50,a:[160,8,10]},{t:.87,pi:-125,...TK},{t:1.0,pi:-212,...TK},{t:1.13,pi:-288,h:66,k:58,a:[72,26,24]},
  {t:1.26,c:'f',at:[0,-.30],pi:-342,h:42,k:46,fa:12,a:[62,16,14]},{t:1.45,c:'f',pi:-325,h:84,k:84,a:[78,12,8]},stand(1.95,{pi:-360})]},
 frontflip:{ph:[0,.4,1,1.2,2,2,2.4,3,3,3],pic:4,az:1.35,K:[stand(0,{a:UPA}),{t:.30,c:'f',pi:18,h:58,k:62,a:[150,12,20]},{t:.52,c:'f',pi:8,h:0,k:4,fa:50,a:[176,8,4]},
  {t:.64,pi:52,h:64,k:52,sp:[6,8,8,8,8],a:[118,10,20]},{t:.77,pi:135,...TK},{t:.90,pi:222,...TK},{t:1.03,pi:296,h:74,k:62,a:[74,26,24]},
  {t:1.16,c:'f',at:[0,.55],pi:348,h:52,k:56,fa:4,a:[70,18,14]},{t:1.36,c:'f',pi:392,h:96,k:88,a:[80,12,8]},stand(1.9,{pi:360})]},
 layout_backflip:{ph:[0,.4,1,1.3,2,2,2,2.4,3,3,3],pic:4,az:1.35,K:[stand(0,{a:UPA}),{t:.36,c:'f',pi:38,h:86,k:76,a:[-48,10,8]},{t:.62,c:'f',pi:-8,h:-8,k:3,fa:52,sp:[-4,-5,-6,-6,-6],a:[176,6,3]},
  {t:.74,pi:-52,h:-12,k:6,sp:[-5,-7,-8,-8,-8],a:[150,12,4]},{t:.87,pi:-112,h:-14,k:6,sp:[-5,-7,-8,-8,-8],a:[95,16,6]},{t:1.0,pi:-178,h:-12,k:5,sp:[-4,-6,-6,-6,-6],a:[45,16,8]},{t:1.13,pi:-240,h:-4,k:4,sp:[0,0,0,-2,-2],a:[25,18,8]},{t:1.26,pi:-296,h:18,k:8,sp:[4,4,4,2,2],a:[35,20,8]},
  {t:1.38,c:'f',at:[0,-.55],pi:-340,h:32,k:32,fa:12,a:[62,16,14]},{t:1.56,c:'f',pi:-328,h:72,k:72,a:[78,12,8]},stand(2.05,{pi:-360})]},
 full_twist:{ph:[0,.4,1,1.3,2,2,2,2.4,3,3,3],pic:5,az:1.35,K:[stand(0,{a:UPA}),{t:.36,c:'f',pi:38,h:86,k:76,a:[-48,10,8]},{t:.62,c:'f',pi:-8,h:-8,k:3,fa:52,sp:[-4,-5,-6,-6,-6],a:[176,6,3]},
  {t:.74,pi:-50,tw:28,h:-10,k:4,sp:[-4,-6,-6,-4,-4],a:[130,8,40]},{t:.87,pi:-110,tw:112,h:-4,k:3,ad:-4,a:[62,-4,112]},{t:1.0,pi:-175,tw:212,h:-2,k:3,ad:-4,a:[58,-4,116]},{t:1.13,pi:-238,tw:306,h:0,k:3,ad:-4,a:[58,-4,110]},{t:1.26,pi:-294,tw:352,h:18,k:8,a:[45,22,30]},
  {t:1.38,c:'f',at:[0,-.55],pi:-340,tw:360,h:32,k:32,fa:12,a:[62,16,14]},{t:1.56,c:'f',pi:-328,tw:360,h:72,k:72,a:[78,12,8]},stand(2.05,{pi:-360,tw:360})]},
 jump_360:{ph:[0,.4,1,2,2,2,3,3,3],pic:4,az:.9,K:[stand(0),{t:.34,c:'f',pi:34,h:80,k:76,a:[-35,10,8]},{t:.58,c:'f',pi:0,tw:12,h:-2,k:3,fa:52,a:[120,10,40]},
  {t:.70,tw:92,pi:0,h:0,k:4,ad:-4,a:[62,-4,112]},{t:.82,tw:182,pi:0,h:0,k:4,ad:-4,a:[60,-4,114]},{t:.94,tw:274,pi:0,h:4,k:8,ad:-4,a:[60,-4,108]},
  {t:1.06,c:'f',at:[0,0],tw:352,pi:4,h:24,k:32,fa:14,a:[50,24,30]},{t:1.24,c:'f',tw:360,pi:32,h:78,k:76,a:[70,14,10]},stand(1.7,{tw:360})]},
 side_flip:{ph:[0,.4,1,1.3,2,2,2.4,3,3,3],pic:4,az:.35,K:[stand(0,{a:UPA}),{t:.32,c:'f',pi:26,h:70,k:70,a:[150,14,14]},{t:.56,c:'f',ro:7,h:0,k:4,fa:50,a:[172,14,6]},
  {t:.68,ro:58,h:62,k:62,a:[120,12,30]},{t:.81,ro:138,...TK},{t:.94,ro:222,...TK},{t:1.07,ro:300,h:68,k:62,a:[70,26,20]},
  {t:1.20,c:'f',at:[-.42,0],ro:352,pi:4,h:44,k:50,fa:8,a:[66,30,14]},{t:1.38,c:'f',ro:360,pi:30,h:80,k:80,a:[78,14,8]},stand(1.9,{ro:360})]},
 webster:{ph:[0,.5,1,1.3,2,2,2.4,3,3,3],pic:4,az:1.35,K:[{t:0,c:'L',pi:4,h:4,k:8,hR:-18,kR:20,a:[30,14,20]},{t:.26,c:'L',pi:24,h:52,k:48,hR:-14,kR:44,a:[-30,14,20]},{t:.46,c:'L',pi:44,h:28,k:6,fa:46,hR:-48,kR:10,a:[120,14,30]},
  {t:.58,pi:96,h:26,k:14,hR:-34,kR:16,a:[90,18,40]},{t:.71,pi:166,h:58,k:56,hR:2,kR:40,sp:[6,8,8,6,6],a:[70,22,50]},{t:.84,pi:238,h:86,k:84,hR:56,kR:62,sp:[6,8,8,6,6],a:[62,24,50]},{t:.97,pi:300,h:76,k:66,hR:72,kR:62,a:[58,26,30]},
  {t:1.10,c:'f',at:[0,.80],pi:348,h:52,k:56,fa:4,a:[70,22,14]},{t:1.30,c:'f',pi:390,h:94,k:88,a:[80,12,8]},stand(1.85,{pi:360})]},
 gainer:{ph:[0,.5,1,1.3,2,2,2.4,3,3,3],pic:4,az:1.35,K:[{t:0,c:'L',pi:2,h:2,k:6,hR:-18,kR:26,a:[-20,14,14]},{t:.26,c:'L',pi:8,h:40,k:50,hR:-4,kR:72,a:[-46,12,10]},{t:.48,c:'L',pi:-14,h:-10,k:3,fa:48,hR:76,kR:14,a:[165,10,6]},
  {t:.60,pi:-62,h:6,k:26,hR:92,kR:30,a:[140,12,20]},{t:.73,pi:-138,h:92,k:104,hR:112,kR:112,sp:[8,10,10,6,6],a:'tuck'},{t:.86,pi:-218,...TK},{t:.99,pi:-290,h:66,k:58,a:[72,26,24]},
  {t:1.12,c:'f',at:[0,.32],pi:-342,h:42,k:46,fa:12,a:[62,16,14]},{t:1.31,c:'f',pi:-326,h:84,k:84,a:[78,12,8]},stand(1.85,{pi:-360})]},
 wall_flip:{ph:[0,.5,1,1,2,2,2.4,3,3,3],pic:3,az:1.3,wall:.98,K:[{t:0,c:'L',pi:6,h:6,k:10,hR:-20,kR:30,a:[-20,14,20]},{t:.26,c:'L',pi:0,h:-6,k:6,fa:46,hR:84,kR:80,a:[95,14,30]},
  {t:.44,c:'W',at:[-.10,.93,.955],pi:-18,h:24,k:46,hR:92,kR:62,a:[150,12,14]},{t:.60,c:'W',pi:-56,h:88,k:104,hR:74,kR:16,a:[165,10,8]},
  {t:.73,pi:-128,h:106,k:112,hR:96,kR:84,sp:[8,10,10,6,6],a:'tuck'},{t:.86,pi:-216,...TK},{t:.99,pi:-290,h:66,k:58,a:[72,26,24]},
  {t:1.12,c:'f',at:[0,-.42],pi:-342,h:42,k:46,fa:12,a:[62,16,14]},{t:1.31,c:'f',pi:-326,h:84,k:84,a:[78,12,8]},stand(1.85,{pi:-360})]},
 // ---------- along the floor ----------
 fwd_roll:{ph:[0,.5,1,1,2,2,2,2.5,3,3],pic:3,az:1.35,K:[stand(0),{t:.45,c:'f',pi:58,h:122,k:112,fa:18,sp:[8,10,10,4,4],hp:[0,.42]},{t:.75,c:'L2',pi:112,h:112,k:62,fa:56,sp:[14,16,16,22,22],hp:[0,.42]},{t:.98,c:'b',rz:.52,pi:166,h:112,k:74,sp:[16,18,18,30,30],a:[112,20,40]},
  {t:1.14,c:'b',rz:.74,pi:216,h:120,k:100,sp:[16,18,18,26,24],a:[80,16,20]},{t:1.28,c:'b',rz:.93,pi:262,h:124,k:122,sp:[16,18,18,20,18],a:'shin'},{t:1.42,c:'b',rz:1.12,pi:306,h:126,k:130,ft:2,sp:[14,16,16,12,10],a:'shin'},{t:1.52,c:'f',at:[0,1.70],pi:338,h:126,k:123,fa:0,sp:[13,14,14,10,6],a:[88,8,20]},{t:1.68,c:'f',at:[0,1.70],pi:398,h:128,k:126,fa:10,sp:[8,8,8,0,-4],a:[86,8,6]},stand(2.2,{pi:360})]},
 dive_roll:{ph:[0,.5,1,1,1.4,2,2,2,2,2.5,3,3],pic:3,az:1.35,K:[stand(0),{t:.32,c:'f',pi:44,h:92,k:78,a:[-40,10,10]},{t:.54,c:'f',pi:46,h:8,k:4,fa:58,a:[158,8,4]},{t:.72,pi:92,h:22,k:6,a:[172,8,4]},{t:.90,c:'h',hp:[0,1.62],ang:-34,r:.92,pi:134,h:46,k:10,sp:[8,10,10,18,18]},
  {t:1.06,c:'b',rz:1.62,pi:178,h:92,k:48,sp:[16,18,18,30,30],a:[112,20,40]},{t:1.20,c:'b',rz:1.82,pi:220,h:120,k:96,sp:[16,18,18,26,24],a:[80,16,20]},{t:1.33,c:'b',rz:2.00,pi:264,h:124,k:122,sp:[16,18,18,20,18],a:'shin'},{t:1.46,c:'b',rz:2.19,pi:306,h:126,k:130,ft:2,sp:[14,16,16,12,10],a:'shin'},{t:1.56,c:'f',at:[0,2.77],pi:338,h:126,k:123,fa:0,sp:[13,14,14,10,6],a:[88,8,20]},{t:1.72,c:'f',at:[0,2.77],pi:398,h:128,k:126,fa:10,sp:[8,8,8,0,-4],a:[86,8,6]},stand(2.15,{pi:360})]},
 kip_up:{ph:[0,.2,.4,1,1,1.6,2,2,3],pic:5,az:1.35,K:[{t:0,c:'b',rz:0,pi:-90,h:2,k:3,sp:[0,0,0,2,2],a:[20,14,6]},{t:.20,c:'b',rz:-.02,pi:-97,h:46,k:8,sp:[3,3,4,4,4],a:[112,22,70]},{t:.40,c:'b',rz:-.06,pi:-108,h:112,k:14,sp:[8,10,12,10,8],hp:[0,-.66],hb:1},{t:.66,c:'b',rz:-.20,pi:-146,h:118,k:16,sp:[14,16,16,14,10],hp:[0,-.66],hb:1},{t:.82,c:'b',rz:-.16,pi:-138,h:52,k:12,sp:[8,8,10,12,10],hp:[0,-.66],hb:1},
  {t:.98,pi:-92,h:-8,k:78,sp:[-8,-12,-14,-10,-8],a:[150,16,20]},{t:1.12,c:'f',at:[0,.10],pi:-20,h:22,k:112,fa:30,sp:[-4,-6,-6,2,4],a:[130,16,10]},{t:1.32,c:'f',pi:32,h:98,k:98,fa:4,a:[84,10,6]},stand(1.85)]},
 back_handspring:{ph:[0,.4,1,1.2,2,2,2.5,3,3,3],pic:5,az:1.35,K:[stand(0,{a:UPA}),{t:.36,c:'f',pi:14,h:84,k:92,a:[-30,10,8]},{t:.62,c:'f',pi:-40,h:-10,k:8,fa:30,sp:[-6,-8,-8,-10,-10],a:[172,6,3]},
  {t:.76,pi:-98,h:-22,k:12,sp:[-10,-13,-13,-14,-14],a:[176,8,3]},{t:.90,c:'h',hp:[0,-1.45],ang:28,r:.97,pi:-146,h:-20,k:14,sp:[-8,-11,-11,-12,-12]},{t:1.04,c:'h',hp:[0,-1.45],ang:-4,r:.985,pi:-190,h:4,k:6,sp:[0,0,0,-6,-8]},{t:1.17,c:'h',hp:[0,-1.45],ang:-20,r:.97,pi:-228,h:36,k:4,sp:[6,8,8,4,2]},
  {t:1.32,c:'f',at:[0,-2.12],pi:-306,h:62,k:18,fa:26,sp:[4,6,6,2,0],a:[128,10,4]},{t:1.50,c:'f',pi:-338,h:48,k:44,a:[110,10,8]},stand(1.95,{pi:-360,a:UPA})]},
 front_handspring:{ph:[0,.25,.5,1,1.4,2,2,2.5,3,3],pic:5,az:1.35,K:[stand(0,{a:UPA,c:'R',ft:2}),{t:.20,c:'R',pi:12,h:46,k:42,hR:-10,kR:8,fa:26,a:[172,8,3]},{t:.38,c:'L',at:[.1,.62],pi:28,h:72,k:62,hR:-20,kR:26,a:[172,8,3]},{t:.60,c:'L',pi:115,h:117,k:42,fa:20,hR:-26,kR:4,sp:[4,6,6,-6,-8],hp:[0,1.40]},{t:.78,c:'h',hp:[0,1.40],ang:-18,r:.985,pi:142,h:52,k:12,hR:-26,kR:5,sp:[0,0,0,-8,-12]},
  {t:.94,c:'h',hp:[0,1.40],ang:4,r:.985,pi:190,h:4,k:6,hR:-10,kR:5,sp:[-2,-3,-3,-8,-12]},{t:1.10,pi:246,h:-20,k:14,sp:[-8,-10,-10,-10,-12],a:[176,8,3]},{t:1.24,pi:300,h:-24,k:30,sp:[-10,-12,-12,-10,-10],a:[172,10,3]},{t:1.37,c:'f',at:[0,2.42],pi:340,h:-10,k:44,fa:10,sp:[-6,-8,-8,-6,-6],a:[165,12,4]},stand(1.9,{pi:360,a:UPA})]},
 cartwheel:{clean:.045,ph:[0,.12,.25,.5,1,1.2,1.5,2,2.5,2.8,3,3,3],pic:7,az:.12,K:[stand(0,{a:[168,26,4]}),{t:.11,c:'L',ro:0,h:0,k:4,hR:42,kR:74,ftR:4,ad:-2,adR:2,a:[168,26,4]},{t:.2,c:'L',ro:5,h:0,k:6,hR:50,kR:62,ftR:2,ad:4,adR:22,a:[168,26,4]},{t:.40,c:'R',at:[-.62,0],ro:22,ad:34,h:0,k:4,hR:34,kR:44,adR:16,a:[168,26,4]},{t:.66,c:'R',fa2:58,ro:104,ad:62,h:0,k:3,hR:10,kR:12,adR:62,a:[168,26,4],HR:[-1.50,.04]},{t:.75,wy:[1,0],sh:[-1.520,0.78],ro:128.0,ad:62,h:0,k:3,adR:62,a:[168,26,4],HR:[-1.50,.04]},{t:.86,wy:[1,0],sh:[-1.735,.675],ro:160,ad:58,adR:60,HR:[-1.50,.04],HL:[-2.00,.04,.12]},
  {t:1.06,sh:[-1.76,.615],ro:180,ad:60,adR:60,HR:[-1.50,.04],HL:[-2.02,.04]},{t:1.26,sh:[-1.785,.675],ro:200,ad:60,adR:58,HR:[-1.52,.04,.12],HL:[-2.02,.04]},{t:1.37,sh:[-2.000,0.78],ro:232.0,ad:62,h:0,k:3,adR:62,a:[168,26,4],HL:[-2.02,.04]},{t:1.46,c:'L',at:[-2.90,0],ro:256,h:8,k:12,ad:62,hR:0,kR:3,adR:60,HL:[-2.02,.04],aR:[168,26,4]},{t:1.70,c:'L',ro:338,h:24,k:32,ad:16,hR:0,kR:4,adR:34,a:[168,26,4]},{t:2.1,c:'L',ro:360,h:0,k:4,ft:-4,ad:16,adR:16,a:[120,50,4]}]},
 aerial:{clean:.045,ph:[0,.12,.25,.5,1,1.5,2,2.5,3,3,3],pic:6,az:.12,K:[stand(0,{a:[150,30,4]}),{t:.11,c:'L',ro:0,h:0,k:4,hR:42,kR:74,ftR:4,ad:-2,adR:2,a:[130,29,8]},{t:.2,c:'L',ro:5,h:0,k:6,hR:50,kR:62,ftR:2,ad:4,adR:22,a:[110,28,12]},{t:.36,c:'R',at:[-.62,0],ro:20,ad:34,h:0,k:4,hR:44,kR:54,adR:16,a:[60,24,20]},{t:.58,c:'R',fa2:50,ro:64,ad:56,h:0,k:3,hR:4,kR:5,adR:56,fa:0,a:[24,20,30]},{t:.71,ro:112,ad:62,adR:62,a:[30,16,40]},
  {t:.84,ro:166,ad:66,adR:66,a:[34,16,40]},{t:.97,ro:222,ad:64,adR:62,a:[30,20,40]},{t:1.10,c:'L',at:[-1.62,0],ro:290,h:14,k:20,ad:62,hR:0,kR:3,adR:54,a:[28,30,30]},{t:1.32,c:'L',ro:338,h:26,k:34,ad:16,hR:0,kR:4,adR:34,a:[40,44,10]},{t:1.75,c:'L',ro:360,h:0,k:4,ft:-4,ad:16,adR:16,a:[90,70,4]}]},
 roundoff:{clean:.045,ph:[0,.12,.25,.5,1,1.2,1.35,1.5,1.75,2,2.2,2.4,3,3,3],pic:9,az:.2,K:[stand(0,{a:[168,26,4]}),{t:.11,c:'L',ro:0,h:0,k:4,hR:42,kR:74,ftR:4,ad:-2,adR:2,a:[168,26,4]},{t:.2,c:'L',ro:5,h:0,k:6,hR:50,kR:62,ftR:2,ad:4,adR:22,a:[168,26,4]},{t:.36,c:'R',at:[-.62,0],ro:22,ad:34,h:0,k:4,hR:34,kR:44,adR:16,a:[168,26,4]},{t:.60,c:'R',fa2:58,ro:100,ad:62,h:0,k:3,hR:10,kR:12,adR:60,a:[168,26,4],HR:[-1.50,.02]},{t:.67,wy:[1,0],sh:[-1.500,0.77],ro:120.0,tw:6,ad:54,h:0,k:3,adR:54,a:[168,26,4],HR:[-1.50,.02]},{t:.74,wy:[1,0],sh:[-1.65,.71],ro:149,tw:17,ad:45,adR:47,HR:[-1.50,.02],HL:[-1.93,.12,.22]},{t:.78,wy:[1,0],sh:[-1.67,.68],ro:158,tw:22,ad:40,adR:42,HR:[-1.50,.02],HL:[-1.86,.10]},{t:.86,sh:[-1.68,.62],ro:168,tw:54,ad:20,adR:22,h:1,k:3,HR:[-1.50,.02],HL:[-1.86,.10,.11]},
  {t:.94,sh:[-1.70,.575],ro:184,tw:82,ad:4,adR:4,h:2,k:3,HR:[-1.50,.02],HL:[-1.86,.10]},{t:1.0,ro:206,tw:88,h:14,k:3,HR:[-1.47,.05,.21],HL:[-1.80,.06,.21]},{t:1.08,ro:236,tw:90,h:34,k:4,sp:[4,6,6,2,0],a:[165,16,4]},{t:1.24,c:'f',at:[-2.54,0],ro:312,tw:90,h:60,k:22,fa:24,sp:[4,6,6,0,-2],a:[135,12,4]},{t:1.44,c:'f',ro:340,tw:90,h:44,k:42,a:[120,12,6]},stand(1.9,{ro:360,tw:90,a:UPA})]},
 // ---------- on the bar ----------
 bar_pullover:{ph:[0,.5,1,1.3,1.6,2,2,3],pic:3,az:1.1,bar:1,K:[{t:0,c:'g',ang:180,r:.985,pi:0,h:2,k:3},{t:.55,c:'g',ang:212,r:.66,pi:-28,h:88,k:74,sp:[4,6,4,0,0]},{t:1.0,c:'g',ang:222,r:.50,pi:-92,h:112,k:44,sp:[10,12,10,8,8]},{t:1.19,c:'hip',br:[.12,.30],pi:-128,h:104,k:24,sp:[10,12,10,8,8]},{t:1.38,c:'hip',br:[.11,.17],pi:-168,h:88,k:8,sp:[10,12,10,8,8]},{t:1.75,c:'hip',pi:-256,h:52,k:4,sp:[8,8,6,0,-4]},{t:2.1,c:'hip',pi:-328,h:12,k:4,sp:[0,0,0,-4,-6]},{t:2.5,c:'hip',pi:-354,h:0,k:4,sp:[-2,-3,-3,-2,-2]}]},
 hip_circle:{ph:[0,.5,1,1,2,2,2,3],pic:3,az:1.1,bar:1,K:[{t:0,c:'hip',pi:6,h:0,k:3},{t:.42,c:'hipout',pi:52,h:4,k:3,sp:[4,6,6,0,-4]},{t:.80,c:'hip',pi:8,h:16,k:3},{t:1.05,c:'hip',pi:-62,h:44,k:3,sp:[4,6,6,2,0]},{t:1.27,c:'hip',pi:-144,h:50,k:3,sp:[6,8,8,2,0]},{t:1.49,c:'hip',pi:-226,h:46,k:3,sp:[6,8,8,2,0]},{t:1.72,c:'hip',pi:-302,h:24,k:3,sp:[2,4,4,-4,-6]},{t:2.05,c:'hip',pi:-354,h:0,k:3}]},
 giant_swing:{ph:[0,0,0,.5,1,1,1.4,2,2,2,3,3,3],pic:3,az:1.35,bar:1,K:[360,334,302,266,228,192,156,120,86,54,28,6,0].map((a,i)=>({t:[0,.34,.60,.80,.96,1.10,1.24,1.39,1.56,1.78,2.06,2.40,2.75][i],c:'g',ang:a,r:.985,pi:a-180+[0,0,2,3,6,4,-6,-8,-6,-4,-2,0,0][i],h:[0,0,0,-4,-14,-10,18,20,12,6,2,0,0][i],k:3,w:[62,48,30,12,0,0,0,0,8,24,44,58,62][i],sp:[0,0,0,0,0].map((_,j)=>[0,0,0,-2,-4,-3,4,4,3,2,0,0,0][i]*(j<3?1:.3))}))},
 flyaway:{ph:[0,0,.6,1,1,1.4,2,2,2.4,3,3,3],pic:6,az:1.35,bar:1,K:[{t:0,c:'g',ang:180,r:.985,pi:0,h:2,k:3},{t:.42,c:'g',ang:222,r:.985,pi:44,h:-8,k:6,sp:[-3,-4,-4,-4,-4]},{t:.72,c:'g',ang:196,r:.985,pi:22,h:-14,k:6,sp:[-3,-5,-5,-4,-4]},{t:.90,c:'g',ang:166,r:.985,pi:-20,h:14,k:4,sp:[3,4,4,2,2]},{t:1.06,c:'g',ang:126,r:.985,pi:-62,h:16,k:4,sp:[2,2,2,-4,-6]},
  {t:1.19,pi:-104,h:22,k:30,a:[150,10,20]},{t:1.33,pi:-168,...TK},{t:1.47,pi:-236,...TK},{t:1.60,pi:-294,h:66,k:56,a:[72,26,24]},{t:1.76,c:'f',at:[0,2.6],pi:-342,h:44,k:48,fa:10,a:[62,16,14]},{t:1.98,c:'f',pi:-322,h:92,k:90,a:[78,12,8]},stand(2.5,{pi:-360})]},
 clap_pullup:{ph:[0,.5,1,2,2,2.4,3],pic:3,az:.75,bar:1,K:[{t:0,c:'g',ang:180,r:.985,pi:0,h:4,k:10},{t:.30,c:'g',ang:208,r:.74,pi:-6,h:10,k:20,sp:[-3,-4,-5,-5,-5]},{t:.52,c:'g',ang:232,r:.52,pi:-4,h:22,k:34},{t:.70,rt:[2.02,-.30],pi:0,h:28,k:44,CL:[2.50,.02]},{t:.88,c:'g',ang:228,r:.56,pi:-4,h:20,k:34},{t:1.20,c:'g',ang:204,r:.80,pi:-5,h:8,k:18,sp:[-2,-3,-4,-4,-4]},{t:1.60,c:'g',ang:180,r:.985,pi:0,h:4,k:10}]},
 pullup_360:{ph:[0,.5,1,1.4,2,2,2.5,3,3],pic:4,az:.75,bar:1,K:[{t:0,c:'g',ang:180,r:.985,pi:0,h:4,k:10},{t:.30,c:'g',ang:212,r:.74,pi:-6,h:10,k:20,sp:[-3,-4,-5,-5,-5]},{t:.54,c:'g',ang:236,r:.60,pi:-2,h:4,k:16},{t:.68,rt:[1.93,-.42],tw:84,pi:0,h:2,k:12,a:[118,-8,128]},{t:.81,rt:[1.96,-.44],tw:182,pi:0,h:2,k:12,a:[118,-8,128]},{t:.94,rt:[1.92,-.42],tw:278,pi:0,h:2,k:12,a:[124,0,112]},{t:1.10,c:'g',ang:222,r:.78,tw:360,pi:0,h:4,k:14},{t:1.32,c:'g',ang:190,r:.96,tw:360,pi:-3,h:10,k:14},{t:1.7,c:'g',ang:180,r:.985,tw:360,pi:0,h:4,k:10}]},
};
// a backward roll is a forward roll played the other way
{const r=T.fwd_roll,E=2.2;T.back_roll={ph:[0,0,.5,1,1,1,2,2,3,3],pic:5,az:1.35,K:r.K.slice().reverse().map(k=>({...k,t:E-k.t,pi:k.pi-360}))};const q=T.back_roll.K;q[9].a=DN;for(const j of[0,1,2])q[j].at=[0,1.70];for(const j of[7,8,9])q[j].at=[0,0];}
g.TRICKS=T;
/** Seconds are stretched so a phone viewer can follow; the Slow button halves the speed again. */
const SLOW=1.45;
g.buildTrick=(B,id)=>{
 const s=T[id],N=B.names,ty=.082-(B.rest[B.ix.footL].y-B.rest[B.ix.toeL].y),keys=[];
 const low=()=>{B.skin();let m=9;for(let i=0;i<B.n;i++){if(/^(hand|farm|uarm|f\d|shin|foot|toe)/.test(N[B.A.ci[i*4]]))continue;m=Math.min(m,B.cur[i*3+1]);}return m;};
 const com=()=>{const c=V(0,0,0),j=n=>B.p[B.ix[n]],ad=(a,b,t,w)=>c.addScaledVector(j(a).clone().lerp(j(b),t),w);ad('pelvis','spine2',.4,.30);ad('chest','neck',.4,.20);ad('head','head',0,.08);for(const q of'LR'){ad('thigh'+q,'shin'+q,.45,.10);ad('shin'+q,'foot'+q,.45,.045);ad('foot'+q,'toe'+q,.5,.015);ad('uarm'+q,'farm'+q,.45,.028);ad('farm'+q,'hand'+q,.6,.022);}return c;};
 const toe=c=>c==='f'?B.p[B.ix.toeL].clone().add(B.p[B.ix.toeR]).multiplyScalar(.5):B.p[B.ix[(c==='L'||c==='L2')?'toeL':'toeR']].clone();
 const L=B.side.L.l1+B.side.L.l2;
 const free=(P,side,a)=>{ // arm angles are measured from the chest
  const sg=side==='L'?1:-1,S=B.Ss[side],q=B.q[B.ix.chest];let W,pole;
  if(a==='tuck'||a==='shin'){const k=B.p[B.ix['shin'+side]],f=B.p[B.ix['foot'+side]],o=V(.085*sg,.0,.10).applyQuaternion(B.q[B.ix['shin'+side]]);W=k.clone().lerp(f,.22).add(o);pole=V(.9*sg,-.2,-.3).applyQuaternion(q);}
  else{const[f,o,b]=a.map(x=>x*D),d=V(Math.sin(o)*sg,-Math.cos(f)*Math.cos(o),Math.sin(f)*Math.cos(o)).applyQuaternion(q);W=S.clone().addScaledVector(d,L*Math.min(.98,Math.cos(b/2)));pole=V(.45*sg,-Math.sin(f),-Math.cos(f)).applyQuaternion(q);}
  const n=V(-sg,0,0).applyQuaternion(q);
  return{off:0,xr:1,free:1,p:[W.x*sg,W.y,W.z],d:[0,-1,0],n:[n.x*sg,n.y,n.z],pole:[pole.x*sg,pole.y,pole.z],curl:[14,18,12],thumb:[[.75,.2,.6],[.85,.25,.4],[.9,.25,.3]]};};
 const plant=(x,z,sg,hb)=>({off:0,p:[x*sg,.052,z],d:hb?[0,0,1]:[-.05,0,1],n:[0,-1,0],pole:hb?[.3,1,-.2]:[.55,.2,-1],curl:[8,-6,-6],thumb:FL()});
 const grip=(sg,a,w)=>{const t=a*D,u=(w||0)*D,d=V(0,-Math.cos(t),-Math.sin(t)),n=V(0,Math.sin(t),-Math.cos(t));const d2=d.clone().multiplyScalar(Math.cos(u)).addScaledVector(n,-Math.sin(u)),n2=n.clone().multiplyScalar(Math.cos(u)).addScaledVector(d,Math.sin(u));
  return{...g.HANDS.GRIP,p:[.27,BAR,0],d:[0,d2.y,d2.z],n:[0,n2.y,n2.z],pole:[.75,-.55,-.35]};};
 // a big arm swing gets a position halfway, so the hands travel around the shoulder and not through it
 const KS=[],PH=[];let PIC=s.pic;const mid2=(a,b)=>{const o={...a};delete o.at;for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const df=k==='sp'?[0,0,0,0,0]:k==='ad'||k==='adR'?-2:0,x=a[k]??(k==='hR'?a.h:k==='kR'?a.k:k==='adR'?a.ad:undefined)??df,y=b[k]??(k==='hR'?b.h:k==='kR'?b.k:k==='adR'?b.ad:undefined)??df;if(typeof x==='number'&&typeof y==='number')o[k]=(x+y)/2;else if(k==='sp'||k==='a')o[k]=x.map((v,j)=>(v+y[j])/2);}return o;};
 s.K.forEach((k,i)=>{const p=s.K[i-1];if(p&&p.c&&p.c===k.c&&!k.at&&Array.isArray(p.a)&&Array.isArray(k.a)&&Math.abs(p.a[0]-k.a[0])>95){KS.push(mid2(p,k));PH.push((s.ph[i-1]+s.ph[i])/2);if(i<=s.pic)PIC++;if(Math.abs(p.a[0]-k.a[0])>190){const m=KS.pop(),h=(s.ph[i-1]+s.ph[i])/2;PH.pop();KS.push(mid2(p,m),m,mid2(m,k));PH.push(h,h,h);if(i<=s.pic)PIC+=2;}}KS.push(k);PH.push(s.ph[i]);});
 // clean: 1 gives every single-foot contact a take-off and a touch-down straight up and down, so no foot travels while it is on the floor
 if(s.clean){const mix=(a,b,f)=>{const o={...b};for(const k of['at','HL','HR','sh','aR','c'])delete o[k];for(const[k,d]of[['pi',0],['ro',0],['tw',0],['h',0],['k',3],['ad',-2],['ft',36]])o[k]=(a[k]??d)+((b[k]??d)-(a[k]??d))*f;o.fa=b.fa;for(const[k,d]of[['hR','h'],['kR','k'],['adR','ad'],['ftR','ft']]){const x=a[k]??a[d]??(d==='ft'?36:d==='k'?3:d==='ad'?-2:0),y=b[k]??b[d]??(d==='ft'?36:d==='k'?3:d==='ad'?-2:0);o[k]=x+(y-x)*f;}const z=[0,0,0,0,0],p=a.sp||z,q=b.sp||z;o.sp=p.map((v,j)=>v+(q[j]-v)*f);if(Array.isArray(a.a)&&Array.isArray(b.a))o.a=a.a.map((v,j)=>v+(b.a[j]-v)*f);return o;};
  const at={};let spot=null;KS.forEach((k,i)=>{if(/^[LRf]$/.test(k.c||'')){if(k.at)spot=k.at;at[i]=spot;}else spot=null;});
  for(let i=KS.length-1;i>0;i--){const a=KS[i-1],b=KS[i],gap=b.t-a.t,ex=[],on=k=>/^[LRf]$/.test(k.c||'');if(a.c===b.c||a.up||b.up)continue;const f=Math.min(.4,s.clean/gap);
   if(on(a)&&at[i-1]){const m=mix(a,b,f);for(const h of['HL','HR'])if(a[h]&&b[h])m[h]=a[h];if(a.HR&&!m.HR)m.HR=a.HR;ex.push([{...m,t:a.t+gap*f,c:a.c,fa:a.fa2??a.fa,faR:a.fa2??a.faR,at:[at[i-1][0],at[i-1][1],.035]},PH[i-1]+(PH[i]-PH[i-1])*f]);}
   if(on(b)&&b.at){const m=mix(a,b,1-f);for(const h of['HL','HR'])if(a[h]&&b[h])m[h]=b[h];ex.push([{...m,t:b.t-gap*f,c:b.c,fa:b.fa,faR:b.faR,at:[b.at[0],b.at[1],.04]},PH[i]-(PH[i]-PH[i-1])*f]);}
   KS.splice(i,0,...ex.map(e=>e[0]));PH.splice(i,0,...ex.map(e=>e[1]));if(i<=PIC)PIC+=ex.length;}}
 let lock=null,lc='';
 KS.forEach((k,i)=>{
  const pr=keys[i-1],P={pitch:k.pi||0,roll:k.ro||0,twist:k.tw||0,tilt:0,root:pr?pr.root.slice():[0,1,0],spine:(k.sp||[0,0,0,0,0]).slice(),sh:{el:0,pro:0}};
  const w=(h,kn)=>P.pitch-h+kn,on=q=>k.c==='f'||k.c===q||k.c==='L2'||(k.c==='W'&&q==='R');
  const leg=q=>{const h=q==='R'&&k.hR!==undefined?k.hR:k.h||0,kn=q==='R'&&k.kR!==undefined?k.kR:k.k||3,ad=q==='R'&&k.adR!==undefined?k.adR:k.ad??-2;let foot=(q==='R'?k.ftR:undefined)??k.ft??36,toe=k.tt||0;const FA=q==='R'&&k.faR!==undefined?k.faR:(k.fa||0);
   if(on(q)){const fa=k.c==='W'?-90:FA,full=Math.round(P.pitch/360)*360;foot=fa+full-w(h,kn);while(foot>150)foot-=360;while(foot<-150)foot+=360;toe=k.c==='W'?0:-FA;foot=Math.max(-62,Math.min(75,foot));if(k.c!=='W')toe=Math.max(-55,Math.min(10,-(w(h,kn)+foot-full)));}
   return{hip:h,knee:kn,add:ad,foot,toe};};
  P.legL=leg('L');P.legR=leg('R');P.handL=P.handR=plant(.2,0,1);B.pose(P);
  const mv=(x,y,z)=>{P.root[0]+=x;P.root[1]+=y;P.root[2]+=z;B.pose(P);};
  const bar=()=>{for(const q of'LR')P['hand'+q]=grip(1,k.ang??0,k.w);};
  if(/^(f|L|R|L2|W)$/.test(k.c||'')){const c=k.c==='L2'?'f':k.c;const p=toe(c);let tg;
    if(k.c==='W')tg=k.at?V(...k.at):lock;else if(k.at)tg=V(k.at[0],ty+(k.at[2]||0),k.at[1]);else if(lock&&(lc===c||(k.c==='L2')))tg=lock;else tg=V(c==='f'?0:p.x,ty,lock?lock.z:0);
    if(k.c==='W'&&!k.at)tg=lock;lock=tg.clone();lc=c;mv(tg.x-p.x,tg.y-p.y,tg.z-p.z);P.ct=[k.c==='W'?'R':c,[tg.x,tg.y,tg.z]];}
  else{lc='';
   if(k.c==='b'){P.root[2]=k.rz;P.root[0]=0;B.pose(P);for(let q=0;q<3;q++)mv(0,.004-low(),0);}
   if(k.c==='h'||k.c==='g'){if(k.c==='g')bar();else for(const q of'LR')P['hand'+q]=plant(.24,k.hp[1],1);P.root[0]=0;P.arm={ang:k.ang,r:k.r};g.settle(B,P);delete P.arm;}
   if(k.c==='hip'||k.c==='hipout'){const r=V(0,...(k.br||[.09,.15])).applyAxisAngle(V(1,0,0),P.pitch*D);P.root=[0,BAR-r.y,-r.z];if(k.c==='hipout'){const u=V(0,1,0).applyAxisAngle(V(1,0,0),P.pitch*D);P.root[1]+=.02;}B.pose(P);const S=B.Ss.L,a=Math.atan2(S.z,S.y-BAR)/D;k.ang=a;k.w=62;bar();B.pose(P);}
   if(k.rt){P.root=[0,...k.rt];B.pose(P);}
   if(k.sh){const m=B.Ss.L.clone().add(B.Ss.R).multiplyScalar(.5);mv(k.sh[0]-m.x,k.sh[1]-m.y,.04-m.z);const m2=B.Ss.L.clone().add(B.Ss.R).multiplyScalar(.5);mv(k.sh[0]-m2.x,k.sh[1]-m2.y,.04-m2.z);}}
  P._k=k;P._air=!k.c&&!k.sh&&!k.rt;P._S=1;keys.push(P);});
 // hands that are free or on the floor, once the body is in place
 const arms=(P)=>{const k=P._k;if(k.c==='h'||k.c==='g'||k.c==='hip'||k.c==='hipout')return;B.pose(P);
  for(const q of'LR'){const sg=q==='L'?1:-1;if(k.CL)P['hand'+q]={off:0,p:[.028,...k.CL],d:[.1,.9,.35],n:[-1,0,0],pole:[1,-.5,-.2],curl:[6,8,6],thumb:FL()};else if(k.hp)P['hand'+q]=plant(.24,k.hp[1],1,k.hb);else if(k['H'+q])P['hand'+q]={...plant(k['H'+q][0],k['H'+q][1],sg),...(k['H'+q][2]?{p:[k['H'+q][0]*sg,k['H'+q][2],k['H'+q][1]],d:[-.05,-.75,.6],n:[0,-.6,-.75]}:{})};else P['hand'+q]=free(P,q,(q==='R'&&k.aR)||k.a||UPA);}B.pose(P);
  // the shoulder rises with a lifted arm: measure again from where it ended up, or the elbow stays bent
  for(let r=0;r<3;r++){let go=0;for(const q of'LR')if(P['hand'+q].xr){P['hand'+q]=free(P,q,(q==='R'&&k.aR)||k.a||UPA);go=1;}if(!go)break;B.pose(P);}};
 keys.forEach(arms);
 for(let i=0;i<keys.length;i++)if(keys[i]._air){let j=i;while(keys[j]._air)j++;const a=keys[i-1],b=keys[j];B.pose(a);const A=com();B.pose(b);const C=com(),t0=a._k.t,t1=b._k.t,Tt=t1-t0;
  for(let q=i;q<j;q++){const P=keys[q],t=P._k.t-t0,f=t/Tt;for(let z=0;z<2;z++){B.pose(P);const c=com(),y=A.y+(C.y-A.y)*f+.5*9.81*t*(Tt-t);P.root[0]+=A.x+(C.x-A.x)*f-c.x;P.root[1]+=y-c.y;P.root[2]+=A.z+(C.z-A.z)*f-c.z;arms(P);}}
  i=j;}
 // every hand ends up described the same way: wrist position, finger direction and palm
 keys.forEach(P=>{B.pose(P);for(const q of'LR'){const H=P['hand'+q],sg=q==='L'?1:-1,W=B.Ws[q],S=B.Ss[q],E=B.p[B.ix['farm'+q]];
   if(H.free){const d=W.clone().sub(E).normalize();H.d=[d.x*sg,d.y,d.z];delete H.free;}
   H.p=[W.x*sg,W.y,W.z];H.off=0;delete H.along;delete H.gap;delete H.loc;H.fr=Math.min(.985,W.distanceTo(S)/L);}});
 const tm=KS.map(k=>k.t*SLOW),props=[];if(s.bar)props.push(['bar',BAR,.75]);if(s.wall)props.push(['wall',s.wall]);if(s.box)props.push(['box',...s.box]);
 const mid=P=>{B.pose(P);const c=com();return[c.x,c.z];},a=mid(keys[0]),b=mid(keys[keys.length-1]);
 keys.forEach(k=>{for(const q in k)if(q[0]==='_')delete k[q];});
 return{keys,ph:PH,hold:0,props,az:s.az,kind:'raw',tm,pic:PIC,...(KS.some(k=>k.wy)?{wy:KS.slice(1).map(k=>k.wy||null)}:{}),tk:s.bar&&id!=='flyaway'||s.wall?undefined:[a,b]};
};
})(window);
