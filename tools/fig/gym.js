/* Gym lifts: barbell, dumbbell, cable and machine positions. Loaded after poses.js when baking. */
(function(g){
const {GRIP}=g.HANDS;
// a closed hand at wrist position p; d: the way the hand points, n: the way the palm faces, pole: where the elbow goes
const G=(p,d,n,pole,o)=>({...GRIP,off:0,p,d,n,pole,...o});
// the same hand on both sides, worked out from each shoulder S
const H2=f=>J=>({L:f(J.at('uarm','L'),J,'L'),R:f(J.at('uarm','R'),J,'R')});
const BB=[['bb']],EZ=[['bb',.11,.62,.46,1]];
const ST={k:'stand',wide:.13,out:8,pitch:0,hip:2,knee:4};
// overhand, arms hanging
const hang=(x,dy,dz,o)=>H2(S=>G([x,S[1]-dy,S[2]+dz],[0,-1,.02],[0,-.02,-1],[.6,.2,-1],o));
// overhand at a fixed point in space
const hold=(x,y,z,o)=>H2(()=>G([x,y,z],[0,-1,.02],[0,-.02,-1],[.6,.2,-1],o));
Object.assign(g.POSE_TABLE,{
 dlTop:{...ST,view:1.0,hands:hang(.30,.485,.10),props:BB},
 dlLow:{...ST,view:1.0,pitch:62,hip:128,knee:98,sp:[-2,-3,-3,-14,-16],hands:hold(.30,.305,.13),props:BB},
 rdlbLow:{...ST,view:1.0,pitch:66,hip:80,knee:16,sp:[-2,-3,-3,-12,-12],hands:hang(.30,.455,.04),props:BB},
 browLow:{...ST,view:1.0,pitch:60,hip:84,knee:28,sp:[-2,-3,-3,-12,-12],hands:hang(.31,.488,.0),props:BB},
 browTop:{...ST,view:1.0,pitch:60,hip:84,knee:28,sp:[-2,-3,-3,-12,-12],sh:{pro:-14},hands:H2(S=>G([.31,S[1]-.21,S[2]-.16],[0,-1,.02],[0,-.02,-1],[.7,.55,-.6])),props:BB},
 ohpLow:{...ST,view:.95,sp:[-2,-2,-2,-2,-2],hands:H2(S=>G([.26,S[1]-.07,S[2]+.115],[0,1,0],[0,0,1],[.55,-1,.25])),props:BB},
 ohpTop:{...ST,view:.95,sh:{el:8},hands:H2(S=>G([.27,S[1]+.415,S[2]+.0],[0,1,0],[0,0,1],[.8,-.2,-.5])),props:BB},
 curlLow:{...ST,view:.95,hands:H2(S=>G([.20,S[1]-.485,S[2]+.075],[0,-1,.05],[0,.05,1],[.3,-.2,-1])),props:EZ},
 curlTop:{...ST,view:.95,hands:H2(S=>G([.20,S[1]-.07,S[2]+.20],[0,.9,-.4],[0,-.4,-.9],[.25,-1,-.25])),props:EZ},
 uprowTop:{...ST,view:.95,sh:{el:6},hands:H2(S=>G([.14,S[1]-.07,S[2]+.12],[0,-1,.02],[0,-.02,-1],[1,.55,-.1])),props:EZ},
 uprowLow:{...ST,view:.95,hands:hang(.14,.48,.135),props:EZ},
 shrugUp:{...ST,view:1.0,sh:{el:16},hands:hang(.27,.44,.10),props:BB},
 sqTop:{...ST,wide:.19,out:16,view:1.0,hands:H2((S,J)=>G([.36,S[1]-.035,S[2]-.065],[0,.85,-.5],[0,.5,.85],[.35,-1,-.45])),props:BB},
 sqLow:{...ST,wide:.19,out:16,view:1.0,pitch:38,hip:112,knee:120,sp:[-2,-4,-4,-10,-12],hands:H2((S,J)=>G([.36,S[1]-.035,S[2]-.065],[0,.6,-.8],[0,.8,.6],[.35,-1,-.45])),props:BB},

 // lying on a flat bench: head toward -z, feet on the floor
 ...(()=>{const LIE={k:'raw',view:1.25,pitch:-90,sp:[0,0,0,4,4],floor:'torso',lie:.46,sz:-.52,L:{ankle:[.24,.082,.40],pole:[.2,1,.7],foot:0,out:14}},BN=['bench',.46,-.98,.27,.15];
  const up=(x,dy,dz,pole=[1,-.3,.3],o)=>H2(S=>G([x,S[1]+dy,S[2]+dz],[0,1,0],[0,0,1],pole,o));
  return{
  bpTop:{...LIE,hands:up(.30,.44,.02),props:[BN,['bb']]},bpLow:{...LIE,hands:up(.31,.07,.12,[1,-.75,.3]),props:[BN,['bb']]},
  cgTop:{...LIE,hands:up(.15,.45,.02),props:[BN,['bb']]},cgLow:{...LIE,hands:up(.15,.08,.14,[.45,-1,.6]),props:[BN,['bb']]},
  dbpTop:{...LIE,hands:up(.20,.45,.0),props:[BN,['db']]},dbpLow:{...LIE,hands:up(.33,.06,.06,[1,-.8,.25]),props:[BN,['db']]},
  flyTop:{...LIE,hands:H2(S=>G([.09,S[1]+.46,S[2]],[0,1,0],[-1,0,0],[1,-.4,.1])),props:[BN,['db']]},
  flyLow:{...LIE,hands:H2(S=>G([S[0]+.44,S[1]+.04,S[2]+.02],[1,.25,0],[0,1,0],[.4,-1,.1])),props:[BN,['db']]},
  skTop:{...LIE,hands:up(.13,.455,-.06,[.3,-.2,1]),props:[BN,EZ[0]]},
  skLow:{...LIE,hands:H2(S=>G([.13,S[1]+.13,S[2]-.30],[0,-.2,-1],[0,1,-.2],[.15,1,.15])),props:[BN,EZ[0]]},
  poTop:{...LIE,hands:H2(S=>G([.055,S[1]+.44,S[2]-.02],[0,1,0],[-1,0,0],[1,-.2,.4])),props:[BN,['goblet']]},
  poLow:{...LIE,hands:H2(S=>G([.055,S[1]+.02,S[2]-.47],[0,0,-1],[-1,0,0],[1,.4,.2])),props:[BN,['goblet']]},
  };})(),
 // sitting upright on a bench or machine seat
 ...(()=>{const SIT={k:'raw',view:1.15,root:[0,.565,0],L:{ankle:[.15,.082,.40],pole:[.1,.4,1],foot:0,out:6}},SEAT=['bench',.46,-.20,.22,.19],BACK=['slab',.44,-.20,1.12,-.27,.17,.06];
  return{
  lpdTop:{...SIT,pitch:-4,sh:{el:14},hands:H2(S=>G([.42,S[1]+.43,S[2]+.10],[-.25,1,0],[0,0,1],[1,-.3,-.2])),props:[SEAT,['cable',2.12,.14,.62,-.55],['slab',.66,.06,.66,.34,.22,.08]]},
  lpdLow:{...SIT,pitch:-12,sp:[-2,-3,-4,2,4],sh:{pro:-12},hands:H2(S=>G([.42,S[1]+.03,S[2]+.19],[-.25,1,0],[0,0,1],[1,-.75,-.35])),props:[SEAT,['cable',2.12,.14,.62,-.55],['slab',.66,.06,.66,.34,.22,.08]]},
  dspLow:{...SIT,sp:[0,0,0,0,0],hands:H2(S=>G([S[0]+.13,S[1]-.0,S[2]+.05],[0,1,0],[0,0,1],[.9,-1,.1])),props:[SEAT,BACK,['db']]},
  dspTop:{...SIT,sh:{el:8},hands:H2(S=>G([.21,S[1]+.43,S[2]+.0],[0,1,0],[0,0,1],[1,-.2,-.2])),props:[SEAT,BACK,['db']]},
  };})(),

 dlMid:{...ST,view:1.0,pitch:44,hip:74,knee:36,sp:[-2,-3,-3,-10,-12],hands:hang(.30,.485,.08),props:BB},
 // standing with dumbbells
 ...(()=>{const DB=[['db']],side=(dx=.06,dz=.03)=>H2(S=>G([S[0]+dx,S[1]-.485,S[2]+dz],[0,-1,0],[-1,0,0],[.5,.2,-1])),BENT={...ST,pitch:66,hip:82,knee:24,sp:[-2,-3,-3,-12,-12]};
  return{
  dcLow:{...ST,view:.95,hands:H2(S=>G([S[0]+.05,S[1]-.485,S[2]+.04],[0,-1,.05],[0,.05,1],[.3,-.2,-1])),props:DB},
  dcTop:{...ST,view:.95,hands:H2(S=>G([S[0]+.04,S[1]-.07,S[2]+.20],[0,.9,-.4],[0,-.4,-.9],[.25,-1,-.25])),props:DB},
  hcLow:{...ST,view:.95,hands:side(.05,.04),props:DB},
  hcTop:{...ST,view:.95,hands:H2(S=>G([S[0]+.04,S[1]-.09,S[2]+.22],[0,.9,-.4],[-1,0,0],[.25,-1,-.25])),props:DB},
  latLow:{...ST,view:.6,hands:side(.07,.03),props:DB},
  latTop:{...ST,view:.6,sh:{el:6},hands:H2(S=>G([S[0]+.455,S[1]-.05,S[2]+.06],[1,-.08,.05],[0,-1,0],[.2,.3,-1])),props:DB},
  frLow:{...ST,view:1.0,hands:H2(S=>G([S[0]+.03,S[1]-.485,S[2]+.09],[0,-1,.02],[0,-.02,-1],[.6,.2,-1])),props:DB},
  frTop:{...ST,view:1.0,hands:H2(S=>G([S[0]+.0,S[1]-.03,S[2]+.475],[0,0,1],[0,-1,0],[.8,-.4,-.2])),props:DB},
  rdfLow:{...BENT,view:.7,hands:H2(S=>G([S[0]-.07,S[1]-.47,S[2]+.02],[0,-1,0],[-1,0,0],[.6,.2,-.6])),props:DB},
  rdfTop:{...BENT,view:.7,sh:{pro:-12},hands:H2(S=>G([S[0]+.43,S[1]-.06,S[2]-.02],[1,-.1,0],[0,-1,0],[.2,.5,-1])),props:DB},
  drLow:{...BENT,view:1.0,hands:H2(S=>G([S[0]+.02,S[1]-.485,S[2]+.0],[0,-1,0],[-1,0,0],[.5,.3,-1])),props:DB},
  drTop:{...BENT,view:1.0,sh:{pro:-14},hands:H2(S=>G([S[0]+.07,S[1]-.19,S[2]-.17],[0,-1,0],[-1,0,0],[.45,.6,-.7])),props:DB},
  kbLow:{...BENT,view:1.0,hands:H2(S=>G([S[0]+.04,S[1]-.25,S[2]-.22],[0,-1,0],[-1,0,0],[.25,.7,-1])),props:DB},
  kbTop:{...BENT,view:1.0,hands:H2(S=>G([S[0]+.05,S[1]+.03,S[2]-.47],[0,.1,-1],[-1,0,0],[.25,1,-.3])),props:DB},
  oteTop:{...ST,view:1.0,hands:H2(S=>G([.055,S[1]+.44,S[2]-.03],[0,1,0],[-1,0,0],[.5,-.2,1])),props:[['goblet']]},
  oteLow:{...ST,view:1.0,hands:H2(S=>G([.055,S[1]+.13,S[2]-.19],[0,-.35,-1],[-1,0,0],[.3,1,.6])),props:[['goblet']]},
  dsqTop:{...ST,wide:.17,out:14,view:1.0,hands:side(.10),props:DB},
  dsqLow:{...ST,wide:.17,out:14,view:1.0,pitch:34,hip:110,knee:120,sp:[-2,-4,-4,-10,-12],hands:side(.16,.02),props:DB},
  dcalf:{k:'stand',heel:1,view:1.0,hands:side(),props:DB},dstand:{...ST,view:1.0,hands:side(),props:DB},
  dshrug:{...ST,view:1.0,sh:{el:16},hands:H2(S=>G([S[0]+.06,S[1]-.44,S[2]+.03],[0,-1,0],[-1,0,0],[.5,.2,-1])),props:DB},
  dlunTop:{as:'lungeTop',view:1.0,hands:side(),props:DB},dlunLow:{as:'lungeBottom',view:1.0,hands:side(),props:DB},
  };})(),
 // cables
 ...(()=>{const PD=[['cable',2.05,.44,.16]],FP=[['cable',1.62,1.3,.1]],CC=[['cable',.14,.66,.16]],XC=[['xcable',1.95,.98,0]],LEAN={...ST,pitch:8,hip:10,knee:8};
  return{
  pdTop:{...LEAN,view:1.05,hands:H2(S=>G([.11,S[1]-.21,S[2]+.25],[0,.35,1],[0,-1,.35],[.3,-.5,-1])),props:PD},
  pdLow:{...LEAN,view:1.05,hands:H2(S=>G([.11,S[1]-.485,S[2]+.10],[0,-1,.15],[0,-.15,-1],[.3,.2,-1])),props:PD},
  fpOut:{...ST,view:1.05,hands:H2(S=>G([.08,S[1]+.10,S[2]+.47],[0,.1,1],[0,-1,.1],[1,-.3,-.2])),props:FP},
  fpIn:{...ST,view:1.05,sh:{pro:-14},hands:H2(S=>G([S[0]+.07,S[1]+.15,S[2]+.10],[0,.35,1],[0,-1,.35],[1,.15,-.6])),props:FP},
  ccLow:{...ST,view:1.05,hands:H2(S=>G([.13,S[1]-.485,S[2]+.075],[0,-1,.05],[0,.05,1],[.3,-.2,-1])),props:CC},
  ccTop:{...ST,view:1.05,hands:H2(S=>G([.13,S[1]-.07,S[2]+.20],[0,.9,-.4],[0,-.4,-.9],[.25,-1,-.25])),props:CC},
  cfOpen:{...LEAN,view:.5,hands:H2(S=>G([S[0]+.42,S[1]+.08,S[2]-.04],[1,.2,.1],[0,-.3,1],[.3,-.5,-1])),props:XC},
  cfShut:{...LEAN,view:.5,hands:H2(S=>G([.055,S[1]-.33,S[2]+.34],[0,-.7,.7],[-1,0,0],[1,.1,-.4])),props:XC},
  };})(),
 // seated cable row
 ...(()=>{const R={k:'raw',view:1.15,root:[0,.565,0],L:{ankle:[.13,.30,.74],pole:[.1,1,.2],foot:-14},props:[['bench',.46,-.22,.20,.19],['slab',.14,.83,.52,.87,.22,.05],['cable',.66,1.42,.12]]};
  return{
  srOut:{...R,pitch:10,sp:[2,2,2,-4,-4],hands:H2(S=>G([.10,S[1]-.26,S[2]+.45],[0,-.05,1],[-1,0,0],[.5,-1,-.2]))},
  srIn:{...R,pitch:-5,sp:[-2,-3,-3,0,0],sh:{pro:-14},hands:H2(S=>G([.14,S[1]-.30,S[2]+.10],[0,-.05,1],[-1,0,0],[.5,-.4,-1]))},
  };})(),
 // incline bench
 ...(()=>{const INC={k:'raw',view:1.2,root:[0,.56,0],pitch:-52,sp:[0,0,0,10,14],L:{ankle:[.2,.082,.44],pole:[.2,.5,1],foot:0,out:10}},PADS=[['bench',.455,-.16,.24,.17],['slab',.44,-.15,.99,-.87,.16,.07],['rod',0,0,-.74,0,.90,-.74,.022]];
  const up=(x,dy,dz,pole)=>H2(S=>G([x,S[1]+dy,S[2]+dz],[0,1,0],[0,0,1],pole));
  return{
  ibTop:{...INC,hands:up(.30,.45,.06,[1,-.3,.2]),props:[...PADS,['bb']]},ibLow:{...INC,hands:up(.31,.10,.14,[1,-.8,-.1]),props:[...PADS,['bb']]},
  idTop:{...INC,hands:up(.20,.46,.05,[1,-.3,.2]),props:[...PADS,['db']]},idLow:{...INC,hands:up(.33,.07,.10,[1,-.85,-.1]),props:[...PADS,['db']]},
  };})(),
 // machines
 ...(()=>{const M={k:'raw',view:1.15,root:[0,.74,0],pitch:-14,sp:[0,0,0,6,8]},SEAT=[['bench',.635,-.22,.30,.2],['slab',.62,-.24,1.30,-.42,.18,.06],['rod',0,.60,.30,0,.60,.38,.03]];
  const grip=H2(S=>G([.27,S[1]-.40,S[2]+.23],[0,-.6,.8],[-1,0,0],[.6,-.3,-1]));
  const PRESS={k:'raw',view:1.1,root:[0,.40,0],pitch:-48,sp:[0,0,0,14,18]},PP=[['slab',.16,.10,.80,-.62,.2,.08],['bench',.30,-.12,.16,.2],['sled',.71,.71],['rod',.33,.17,-.10,.33,1.35,1.08,.022]];
  const HT=['bench',.42,-.98,-.34,.3];
  return{
  lxDown:{...M,L:{hip:76,knee:96,add:2,foot:10},hands:grip,props:[...SEAT,['roller',.13,.08,.58,.36]]},
  lxUp:{...M,L:{hip:76,knee:6,add:2,foot:10},hands:grip,props:[...SEAT,['roller',.13,.08,.58,.36]]},
  lcOut:{...M,L:{hip:76,knee:8,add:2,foot:0},hands:grip,props:[...SEAT,['roller',.05,-.085,.58,.36]]},
  lcIn:{...M,L:{hip:76,knee:104,add:2,foot:0},hands:grip,props:[...SEAT,['roller',.05,-.085,.58,.36]]},
  lpOut:{...PRESS,L:{ankle:[.15,.93,.66],pole:[.2,1,.3],foot:-125},hands:H2(S=>G([.27,S[1]-.30,S[2]+.30],[0,-.6,.8],[-1,0,0],[.6,-.3,-1])),props:PP},
  lpIn:{...PRESS,L:{ankle:[.15,.74,.47],pole:[.3,1,.3],foot:-125},hands:H2(S=>G([.27,S[1]-.30,S[2]+.30],[0,-.6,.8],[-1,0,0],[.6,-.3,-1])),props:PP},
  htLow:{k:'raw',view:1.2,root:[0,.27,-.02],pitch:-56,sp:[0,0,0,12,14],L:{ankle:[.17,.082,.42],pole:[.1,1,.4],foot:0,out:8},hands:H2((S,J)=>{const p=J.at('pelvis','L');return G([.31,p[1]+.085,p[2]+.05],[0,-.3,1],[0,-1,-.3],[1,-.2,-.3]);}),props:[HT,['bb']]},
  htTop:{k:'raw',view:1.2,root:[0,.51,.0],pitch:-90,sp:[0,0,0,14,16],L:{ankle:[.17,.082,.42],pole:[.1,1,.4],foot:0,out:8},hands:H2((S,J)=>{const p=J.at('pelvis','L');return G([.31,p[1]+.105,p[2]-.0],[0,-.1,1],[0,-1,-.1],[1,-.2,-.3]);}),props:[HT,['bb']]},
  };})(),
 // more barbell and kettlebell
 fsTop:{...ST,wide:.19,out:16,view:1.0,hands:H2(S=>G([.25,S[1]+.0,S[2]+.02],[0,.35,-.95],[0,.95,.35],[.35,-.2,1])),props:BB},
 fsLow:{...ST,wide:.19,out:16,view:1.0,pitch:26,hip:106,knee:126,sp:[-2,-4,-6,-6,-8],hands:H2(S=>G([.25,S[1]+.0,S[2]+.02],[0,.35,-.95],[0,.95,.35],[.35,-.2,1])),props:BB},
 gmLow:{...ST,wide:.16,out:10,view:1.0,pitch:64,hip:78,knee:16,sp:[-2,-3,-3,-12,-12],hands:H2(S=>G([.36,S[1]+.05,S[2]-.02],[0,.2,-1],[0,1,.2],[.35,-.6,-.9])),props:BB},
 gmTop:{...ST,wide:.16,out:10,view:1.0,hands:H2(S=>G([.36,S[1]-.035,S[2]-.065],[0,.85,-.5],[0,.5,.85],[.35,-1,-.45])),props:BB},
 sumoLow:{...ST,wide:.36,out:34,view:.8,pitch:54,hip:126,knee:104,sp:[-2,-3,-3,-12,-14],hands:hold(.15,.305,.10),props:BB},
 sumoTop:{...ST,wide:.36,out:34,view:.8,hands:hang(.15,.48,.135),props:BB},
 swLow:{...ST,wide:.2,out:14,view:1.0,pitch:58,hip:84,knee:30,sp:[-2,-3,-3,-12,-12],hands:H2((S,J)=>{const p=J.at('pelvis','L');return G([.045,p[1]-.10,p[2]+.08],[0,-.8,-.6],[-1,0,0],[.7,.3,-.3]);}),props:[['kb']]},
 swTop:{...ST,wide:.2,out:14,view:1.0,hands:H2(S=>G([.045,S[1]-.04,S[2]+.47],[0,0,1],[-1,0,0],[.8,-.5,-.2])),props:[['kb']]},
 cleanRack:{...ST,view:1.0,knee:14,hip:10,hands:H2(S=>G([.25,S[1]+.0,S[2]+.02],[0,.35,-.95],[0,.95,.35],[.35,-.2,1])),props:BB},
 snLow:{...ST,view:.9,pitch:68,hip:138,knee:106,sp:[-2,-3,-3,-14,-16],hands:hold(.46,.305,.13),props:BB},
 snMid:{...ST,view:.9,pitch:30,hip:44,knee:20,sh:{el:10},hands:H2(S=>G([.46,S[1]-.30,S[2]+.16],[-.2,-1,.02],[0,-.02,-1],[1,.4,-.2])),props:BB},
 snTop:{...ST,view:.9,wide:.17,sh:{el:8},hands:H2(S=>G([.46,S[1]+.36,S[2]-.02],[.35,1,0],[0,0,1],[.8,-.2,-.5])),props:BB},
 // rings: dips and the muscle-up
 ringDipLow:{k:'ring',x:.27,up:1,h:.10,bent:1,pitch:16,sz:-.06,sp:[2,2,2,-6,-10],pole:[.25,.2,-1]},
 rmuHang:{k:'ring',H:2.32,x:.2,h:-.5,d:[0,1,0],n:[-1,0,0],pole:[.3,0,-1]},
 rmuPull:{k:'ring',H:2.32,x:.19,h:-.04,bent:1,sz:-.10,pitch:8,d:[0,1,0],n:[-1,0,0],pole:[.5,-1,-.4]},
 rmuDip:{k:'ring',H:2.32,x:.27,up:1,h:.10,bent:1,pitch:18,sz:-.06,sp:[2,2,2,-6,-10],pole:[.25,.2,-1]},
 rmuTop:{k:'ring',H:2.32,x:.25,up:1},
 // the same lifts with another grip, stance, bench or weight. Each one is its own position, never a near match.
 ...(()=>{
  const DB=[['db']],side=(dx=.07,dz=.03)=>H2(S=>G([S[0]+dx,S[1]-.485,S[2]+dz],[0,-1,0],[-1,0,0],[.5,.2,-1]));
  // bar on the upper back, hands beside the shoulders; a: how far the forearms lean back
  const back=(a=.5)=>H2(S=>G([.36,S[1]-.035,S[2]-.065],[0,a>.6?.6:.85,-a],[0,a,a>.6?.6:.85],[.35,-1,-.45]));
  const press=(x,dy,dz,n,pole)=>H2(S=>G([x==null?S[0]+.13:x,S[1]+dy,S[2]+dz],[0,1,0],n,pole));
  // a curl: straight arms, then hands at the shoulders. up: 1 palms up, -1 palms down, 0 thumbs up
  const cl=(x,up)=>H2(S=>G([x==null?S[0]+.05:x,S[1]-(up<0?.48:.485),S[2]+(up<0?.135:.075)],[0,-1,.05],up?[0,.05*up,up]:[-1,0,0],[.3,-.2,-1])),
   ct=(x,up)=>H2(S=>G([x==null?S[0]+.04:x,S[1]-(up<0?.10:.07),S[2]+(up<0?.22:.20)],[0,.9,-.4],up?[0,-.4*up,-.9*up]:[-1,0,0],[.25,-1,-.25]));
  const SIT={k:'raw',view:1.15,root:[0,.565,0],L:{ankle:[.15,.082,.40],pole:[.1,.4,1],foot:0,out:6}},SEAT=['bench',.46,-.20,.22,.19],BACK=['slab',.44,-.20,1.12,-.27,.17,.06];
  const LIE={k:'raw',view:1.25,pitch:-90,sp:[0,0,0,4,4],floor:'torso',lie:.46,sz:-.52,L:{ankle:[.24,.082,.40],pole:[.2,1,.7],foot:0,out:14}},BN=['bench',.46,-.98,.27,.15];
  const INC={k:'raw',view:1.2,root:[0,.56,0],pitch:-52,sp:[0,0,0,10,14],L:{ankle:[.2,.082,.44],pole:[.2,.5,1],foot:0,out:10}},PADS=[['bench',.455,-.16,.24,.17],['slab',.44,-.15,.99,-.87,.16,.07],['rod',0,0,-.74,0,.90,-.74,.022]];
  const PD=[['cable',2.05,.44,.16]],CC=[['cable',.14,.66,.16]],LEAN={...ST,pitch:8,hip:10,knee:8},LP=[SEAT,['cable',2.12,.14,.62,-.55],['slab',.66,.06,.66,.34,.22,.08]];
  const sq=(wide,out)=>({top:{...ST,wide,out,view:.9,hands:back(),props:BB},low:{...ST,wide,out,view:.9,pitch:36,hip:112,knee:120,sp:[-2,-4,-4,-10,-12],hands:back(.8),props:BB}});
  const nar=sq(.10,6),wid=sq(.32,30);
  return{
  blunTop:{as:'lungeTop',view:1.0,hands:back(),props:BB},blunLow:{as:'lungeBottom',view:1.0,hands:back(),props:BB},
  bstA:{as:'stepA',view:1.0,hands:back(),props:BB},bstB:{as:'stepB',view:1.0,hands:back(),props:BB},bstC:{as:'stepC',view:1.0,hands:back(),props:BB},
  dstA:{as:'stepA',view:1.0,hands:side(.09),props:DB},dstB:{as:'stepB',view:1.0,hands:side(.09),props:DB},dstC:{as:'stepC',view:1.0,hands:side(.09),props:DB},
  dbuTop:{as:'bulgTop',hands:side(.09),props:DB},dbuLow:{as:'bulgLow',hands:side(.12),props:DB},
  bcalf:{k:'stand',heel:1,view:1.0,hands:back(),props:BB},bstand:{...ST,view:1.0,hands:back(),props:BB},
  nsqTop:nar.top,nsqLow:nar.low,wsqTop:wid.top,wsqLow:wid.low,
  osqTop:{...ST,wide:.19,out:16,view:.9,sh:{el:8},hands:H2(S=>G([.46,S[1]+.36,S[2]-.02],[.35,1,0],[0,0,1],[.8,-.2,-.5])),props:BB},
  osqLow:{...ST,wide:.19,out:18,view:.9,pitch:28,hip:110,knee:124,sp:[-2,-4,-6,-8,-10],sh:{el:8},hands:H2(S=>G([.46,S[1]+.355,S[2]-.06],[.35,1,-.1],[0,.1,1],[.8,-.2,-.5])),props:BB},
  pliTop:{...ST,wide:.32,out:36,view:.7,hands:H2(S=>G([.055,S[1]-.46,S[2]+.10],[0,-1,0],[-1,0,0],[.8,.2,-.5])),props:[['goblet']]},
  pliLow:{...ST,wide:.32,out:36,view:.7,pitch:14,hip:84,knee:86,sp:[-1,-2,-2,-4,-5],hands:H2(S=>G([.055,S[1]-.46,S[2]+.10],[0,-1,0],[-1,0,0],[.8,.2,-.5])),props:[['goblet']]},
  sldLow:{...ST,wide:.11,view:1.0,pitch:82,hip:92,knee:8,sp:[-2,-3,-3,-12,-12],hands:hang(.30,.485,.05),props:BB},
  sldMid:{...ST,wide:.11,view:1.0,pitch:44,hip:50,knee:7,sp:[-2,-3,-3,-10,-10],hands:hang(.30,.485,.075),props:BB},rdlbMid:{...ST,view:1.0,pitch:36,hip:44,knee:11,sp:[-2,-3,-3,-8,-8],hands:hang(.30,.48,.075),props:BB},
  // presses
  ppDip:{...ST,view:.95,knee:42,hip:22,sp:[-2,-2,-2,-2,-2],hands:H2(S=>G([.26,S[1]-.07,S[2]+.115],[0,1,0],[0,0,1],[.55,-1,.25])),props:BB},
  sdpLow:{...ST,view:.95,hands:press(null,0,.05,[0,0,1],[.9,-1,.1]),props:DB},sdpTop:{...ST,view:.95,sh:{el:8},hands:press(.21,.43,0,[0,0,1],[1,-.2,-.2]),props:DB},
  pdpLow:{...ST,view:.95,hands:press(null,0,.10,[-1,0,0],[.6,-1,.35]),props:DB},pdpTop:{...ST,view:.95,sh:{el:8},hands:press(.20,.43,.02,[-1,0,0],[1,-.2,.2]),props:DB},
  arnLow:{...SIT,hands:H2(S=>G([S[0]+.0,S[1]-.02,S[2]+.19],[0,1,0],[0,0,-1],[.25,-1,.1])),props:[SEAT,BACK,['db']]},
  sbpLow:{...SIT,hands:press(.27,-.03,.13,[0,0,1],[.8,-1,.15]),props:[SEAT,BACK,['bb']]},sbpTop:{...SIT,sh:{el:8},hands:press(.28,.415,.02,[0,0,1],[1,-.2,-.3]),props:[SEAT,BACK,['bb']]},
  wbpTop:{...LIE,hands:press(.41,.38,.02,[0,0,1],[1,-.3,.3]),props:[BN,['bb']]},wbpLow:{...LIE,hands:press(.42,.07,.10,[0,0,1],[1,-.6,.2]),props:[BN,['bb']]},
  nbpTop:{...LIE,hands:press(.20,.45,0,[-1,0,0],[1,-.3,.4]),props:[BN,['db']]},nbpLow:{...LIE,hands:press(.27,.06,.12,[-1,0,0],[.5,-1,.6]),props:[BN,['db']]},
  nibTop:{...INC,hands:press(.20,.46,.05,[-1,0,0],[1,-.3,.3]),props:[...PADS,['db']]},nibLow:{...INC,hands:press(.27,.07,.13,[-1,0,0],[.5,-1,.2]),props:[...PADS,['db']]},
  ifTop:{...INC,hands:H2(S=>G([.09,S[1]+.46,S[2]+.05],[0,1,0],[-1,0,0],[1,-.4,.1])),props:[...PADS,['db']]},
  ifLow:{...INC,hands:H2(S=>G([S[0]+.44,S[1]+.05,S[2]+.05],[1,.25,0],[0,1,0],[.4,-1,.1])),props:[...PADS,['db']]},
  // curls and rows
  rcLow:{...ST,view:.95,hands:cl(.20,-1),props:EZ},rcTop:{...ST,view:.95,hands:ct(.20,-1),props:EZ},
  drcLow:{...ST,view:.95,hands:cl(null,-1),props:DB},drcTop:{...ST,view:.95,hands:ct(null,-1),props:DB},
  ncLow:{...ST,view:.7,hands:cl(.09,1),props:EZ},ncTop:{...ST,view:.7,hands:ct(.09,1),props:EZ},
  wcLow:{...ST,view:.7,hands:H2(S=>G([.33,S[1]-.46,S[2]+.075],[.2,-1,.05],[0,.05,1],[.3,-.2,-1])),props:BB},wcTop:{...ST,view:.7,hands:H2(S=>G([.33,S[1]-.06,S[2]+.18],[.2,.9,-.35],[0,-.4,-.9],[.1,-1,-.25])),props:BB},
  scLow:{...SIT,hands:H2(S=>G([S[0]+.10,S[1]-.475,S[2]+.02],[0,-1,.05],[0,.05,1],[.3,-.2,-1])),props:[SEAT,BACK,['db']]},scTop:{...SIT,hands:H2(S=>G([S[0]+.07,S[1]-.07,S[2]+.20],[0,.9,-.4],[0,-.4,-.9],[.25,-1,-.25])),props:[SEAT,BACK,['db']]},
  rbrLow:{...ST,view:1.0,pitch:60,hip:84,knee:28,sp:[-2,-3,-3,-12,-12],hands:H2(S=>G([.22,S[1]-.485,S[2]+.0],[0,-1,.02],[0,.02,1],[.5,.2,-1])),props:BB},
  rbrTop:{...ST,view:1.0,pitch:60,hip:84,knee:28,sp:[-2,-3,-3,-12,-12],sh:{pro:-14},hands:H2(S=>G([.23,S[1]-.22,S[2]-.17],[0,-1,.02],[0,.02,1],[.4,.6,-.8])),props:BB},
  rccLow:{...ST,view:1.05,hands:cl(.13,-1),props:CC},rccTop:{...ST,view:1.05,hands:ct(.13,-1),props:CC},
  rhcLow:{...ST,view:1.05,hands:cl(.07,0),props:CC},rhcTop:{...ST,view:1.05,hands:ct(.07,0),props:CC},
  rpdTop:{...LEAN,view:1.05,hands:H2(S=>G([.11,S[1]-.21,S[2]+.25],[0,.35,1],[0,1,-.35],[.3,-.5,-1])),props:PD},rpdLow:{...LEAN,view:1.05,hands:H2(S=>G([.11,S[1]-.485,S[2]+.10],[0,-1,.15],[0,.15,1],[.3,.2,-1])),props:PD},
  // raises and shrugs
  slLow:{...SIT,view:.6,hands:H2(S=>G([S[0]+.10,S[1]-.475,S[2]+.02],[0,-1,0],[-1,0,0],[.5,.2,-1])),props:[SEAT,DB[0]]},slTop:{...SIT,view:.6,sh:{el:6},hands:H2(S=>G([S[0]+.455,S[1]-.05,S[2]+.06],[1,-.08,.05],[0,-1,0],[.2,.3,-1])),props:[SEAT,DB[0]]},
  scpTop:{...ST,view:.8,sh:{el:6},hands:H2(S=>G([S[0]+.24,S[1]-.03,S[2]+.41],[.5,-.05,.86],[-.86,0,.5],[.7,-.5,-.5])),props:DB},
  dupLow:{...ST,view:.95,hands:hang(.19,.48,.135),props:DB},dupTop:{...ST,view:.95,sh:{el:6},hands:H2(S=>G([.19,S[1]-.07,S[2]+.12],[0,-1,.02],[0,-.02,-1],[1,.55,-.1])),props:DB},
  bbsLow:{...ST,view:2.4,hands:H2(S=>G([.26,S[1]-.47,S[2]-.17],[0,-1,-.02],[0,.02,-1],[.6,.2,-1])),props:BB},bbsTop:{...ST,view:2.4,sh:{el:16},hands:H2(S=>G([.26,S[1]-.43,S[2]-.17],[0,-1,-.02],[0,.02,-1],[.6,.2,-1])),props:BB},
  // pulldowns and seated triceps
  cpdTop:{...SIT,pitch:-4,sh:{el:14},hands:H2(S=>G([.12,S[1]+.46,S[2]+.12],[0,1,0],[0,0,1],[1,-.3,.2])),props:LP},cpdLow:{...SIT,pitch:-14,sp:[-2,-3,-4,2,4],sh:{pro:-12},hands:H2(S=>G([.12,S[1]-.02,S[2]+.22],[0,1,0],[0,0,1],[.6,-1,-.3])),props:LP},
  updTop:{...SIT,pitch:-4,sh:{el:14},hands:H2(S=>G([.19,S[1]+.46,S[2]+.11],[0,1,0],[0,0,-1],[.4,-.3,1])),props:LP},updLow:{...SIT,pitch:-14,sp:[-2,-3,-4,2,4],sh:{pro:-12},hands:H2(S=>G([.19,S[1]-.03,S[2]+.21],[0,1,0],[0,0,-1],[.2,-1,-.2])),props:LP},
  stpTop:{...SIT,hands:H2(S=>G([.055,S[1]+.44,S[2]-.03],[0,1,0],[-1,0,0],[.5,-.2,1])),props:[SEAT,['goblet']]},stpLow:{...SIT,hands:H2(S=>G([.055,S[1]+.13,S[2]-.19],[0,-.35,-1],[-1,0,0],[.3,1,.6])),props:[SEAT,['goblet']]},
  };})(),
});
})(window);
