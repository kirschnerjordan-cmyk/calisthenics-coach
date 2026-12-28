/* The cardio activities. Each one is a full stride, stroke or turn of the pedals that runs round without a pause (cyc). */
(function(g){const{m,X}=g;const{open,sa}=X,V0=.95,PI2=Math.PI*2,lp=(a,b,f)=>a+(b-a)*f,la=(a,b,f)=>a.map((v,i)=>lp(v,b[i],f));
/** a table of rows, read at any phase 0-1 */
const tab=(T,f)=>{const n=T.length,x=((f%1+1)%1)*n,i=Math.floor(x+1e-6)%n;return la(T[i],T[(i+1)%n],Math.max(0,x-Math.floor(x+1e-6)));};
const cyc=(N,f)=>[...Array(N+1)].map((_,i)=>f((i%N)/N)),tms=(N,s)=>[...Array(N+1)].map((_,i)=>i*s/N);
const DK=.16; // the belt of the treadmill
const mix=(a,b,f)=>({x:lp(a.x,b.x,f),dy:lp(a.dy,b.dy,f),dz:lp(a.dz,b.dz,f),d:la(a.d,b.d,f),n:la(a.n,b.n,f),po:la(a.po,b.po,f)});
const swing=(B,M,F)=>v=>open(v<0?mix(M,B,-v):mix(M,F,v));
const runA=swing({x:.25,dy:-.33,dz:-.13,d:[0,-.2,.98],n:[-1,0,0],po:[.35,-.2,-1]},{x:.23,dy:-.26,dz:.07,d:[-.08,.15,1],n:[-1,0,0],po:[.35,-.5,-1]},{x:.17,dy:-.10,dz:.26,d:[-.2,.75,.62],n:[-1,0,-.1],po:[.3,-1,-.3]});
const walkA=swing({x:.24,dy:-.48,dz:-.20,d:[0,-.92,-.25],n:[-1,0,0],po:[.4,.1,-1]},{x:.25,dy:-.53,dz:.02,d:[0,-1,.1],n:[-1,0,0],po:[.4,.1,-1]},{x:.21,dy:-.45,dz:.24,d:[0,-.8,.6],n:[-1,0,0],po:[.4,-.1,-1]});
// ankle z, ankle y, heel up, toes, one row per twelfth of the stride, from the moment the foot lands
const RUN=[[.25,.095,-6,0],[.12,.082,0,0],[-.02,.082,0,0],[-.16,.10,12,-12],[-.30,.18,44,-32],[-.42,.33,72,-10],[-.40,.47,86,0],[-.20,.50,66,0],[.06,.43,36,0],[.26,.32,12,0],[.36,.21,-4,0],[.33,.135,-8,0]];
const WALK=[[.32,.105,-16,0],[.21,.084,-2,0],[.10,.082,0,0],[-.01,.082,0,0],[-.12,.082,0,0],[-.23,.092,8,-8],[-.33,.14,30,-28],[-.36,.21,50,-24],[-.20,.23,44,0],[.05,.18,18,0],[.25,.15,-4,0],[.34,.135,-14,0]];
const TREAD=[['bx',-.36,.36,.05,DK,-.86,.86,'dk'],['bx',-.42,-.36,.02,DK+.03,-.90,.90,'grey'],['bx',.36,.42,.02,DK+.03,-.90,.90,'grey'],['rodp',[.39,.10,.80],[.39,1.18,.94],.024],['rodp',[-.39,.10,.80],[-.39,1.18,.94],.024],['rodp',[-.39,1.18,.94],[.39,1.18,.94],.03],['bx',-.24,.24,1.18,1.36,.93,.98,'dk'],['rodp',[.39,1.04,.92],[.39,1.04,.52],.02],['rodp',[-.39,1.04,.92],[-.39,1.04,.52],.02]];
const gait=(T,o)=>f=>{const lift=z=>DK+(o.slope||0)*z,leg=q=>{const[z,y,h,t]=tab(T,q);return{ankle:[o.w,y+lift(z)+(o.up||0)*Math.max(0,y-.10),z],pole:[.06,.1,1],foot:h-(o.tip||0),toe:t};},c=Math.cos(PI2*(f-.87))*(o.arm||1);
 return{k:'raw',lib:1,view:o.view||1.2,root:[0,o.y+DK+o.bob*Math.cos(PI2*2*(f-o.hi)),o.z||0],pitch:o.p,tw:-c*(o.tw||6),L:leg(f),R:leg(f+.5),arms:[o.a(-c),o.a(c)],props:o.props};};
const O=(id,o)=>({id,cyc:1,cardio:1,e:[1],...o});
m('Run',cyc(12,gait(RUN,{w:.075,y:.885,bob:.022,hi:.45,p:7,a:runA,tw:8,props:TREAD})),'Land under your hips, push the ground away behind you','quads glutes.8 calves.9 hams.7',O('c_run',{tm:tms(12,.78),pic:4}));
m('Walk',cyc(12,gait(WALK,{w:.08,y:.90,bob:.010,hi:.28,p:2,a:walkA,tw:5,props:TREAD})),'Heel lands first, roll over the foot, push off the toes','glutes.7 quads.6 calves.8 hams.5',O('c_walk',{tm:tms(12,1.16),pic:7}));
const S=Math.tan(11*Math.PI/180),HILL=[['slab',DK-.036-1.0*S,-1.0,DK-.036+1.0*S,1.0,.55,.07],['bx',-.50,.50,0,DK-.07+.9*S,.88,.95,'wood'],['bx',-.50,.50,0,DK-.07+.4*S,.38,.43,'wood'],['rodp',['chest',-.03,.12,-.165],['chest',-.03,-.20,-.175],.095,'pad'],['rodp',['chest',.03,.12,-.165],['chest',.03,-.20,-.175],.095,'pad'],['rodp',['chest',0,-.10,-.27],['chest',0,-.20,-.27],.06,'dk']];
m('Hike',cyc(12,gait(WALK,{w:.09,y:.875,bob:.012,hi:.30,p:15,a:walkA,tw:5,slope:S,tip:11,up:.5,props:HILL,view:1.25})),'Short steps, whole foot down, push up through the back leg','glutes quads.9 calves.8 hams.6',O('c_hike',{tm:tms(12,1.35),pic:0}));
// ---------- bike
const CY=.37,CZ=.04,CR=.165,bike=f=>{const leg=q=>{const a=PI2*q;return{ankle:[.10,CY+CR*Math.cos(a)+.088,CZ+CR*Math.sin(a)-.085],pole:[.05,.3,1],foot:9+8*Math.cos(PI2*(q-.72))};},x=[['L',1],['R',-1]];
 return{k:'raw',lib:1,view:1.2,root:[0,1.055,-.30],pitch:40,sp:[3,3,3,-12,-14],L:leg(f),R:leg(f+.5),arms:{at:[.20,1.12,.52],grip:1,d:[-.15,-.25,1],n:[0,-1,-.2],po:[.7,-.6,-.4]},
 props:[['bx',-.075,.075,.905,.95,-.44,-.20,'pad'],['bx',-.03,.03,.905,.945,-.22,-.05,'pad'],['rodp',[0,.905,-.30],[0,CY,CZ],.024],['rodp',[0,CY,CZ],[0,.98,.44],.026],['rodp',[0,.98,.44],[0,1.10,.50],.02],['rodp',[-.26,1.10,.50],[.26,1.10,.50],.015,'dk'],['rodp',[0,.80,-.255],[0,.86,.35],.022],['disc',[0,.34,.64],'x',.27,.035,'dk'],['rodp',[0,.86,.35],[0,.34,.64],.022],['rodp',[0,.34,.64],[0,.04,.70],.022],['rodp',[0,CY,CZ],[0,.04,-.52],.022],['rodp',[-.26,.03,.70],[.26,.03,.70],.025,'dk'],['rodp',[-.26,.03,-.52],[.26,.03,-.52],.025,'dk'],['disc',[0,CY,CZ],'x',.085,.02,'grey'],
  ...x.flatMap(([s,k])=>[['rodp',[k*.045,CY,CZ],['foot'+s,-k*.055,-.104,.085],.012,'ch'],['rodp',['foot'+s,-k*.055,-.104,.085],['foot'+s,k*.045,-.104,.085],.013,'dk']])]};};
m('Cycle',cyc(12,bike),'Push down and back through the ball of the foot, hips still','quads glutes.8 calves.6 hams.6',O('c_bike',{tm:tms(12,.86),pic:3}));
// ---------- pool: front crawl
const ARM=[[.0,-.02,1,.97, .7,.4,-.3],[.06,-.42,.88,.92, .9,.5,.1],[.04,-.96,.30,.74, 1,.3,.2],[.0,-.82,-.55,.76, 1,.3,-.2],[.12,-.16,-1,.93, .8,.6,0],[.50,.34,-.62,.72, .5,1,.1],[.62,.30,.22,.62, .4,1,-.1],[.22,.16,.95,.82, .6,.8,-.2]];
const DIRS=[[0,0,1],[0,-.7,.7],[0,-1,0],[0,-1,-.1],[0,-.4,-1],[.1,-.9,-.1],[0,-.8,.6],[0,-.3,1]],NRM=[[0,-1,0],[0,-.7,-.7],[0,0,-1],[0,0,-1],[0,.3,-1],[-.6,.1,-1],[0,-.6,-.8],[0,-1,-.3]];
const WY=.60,swim=f=>{const arm=q=>{const[x,y,z,l,a,b,c]=tab(ARM,q);return open({dir:[x,y,z],len:l,d:tab(DIRS,q),n:tab(NRM,q),po:[a,b,c],curl:[4,5,4]});},k=q=>{const s=Math.sin(PI2*2*q);return{hip:2+6*s,knee:11-8*Math.sin(PI2*2*q+.9),add:-2,foot:62};};
 return{k:'raw',lib:1,view:1.05,root:[0,WY-.035,0],pitch:88,twist:24*Math.sin(PI2*(f+.06)),sp:[0,0,0,-3,-6],L:k(f),R:k(f+.25),arms:[arm(f),arm(f+.5)],props:[['water',WY]]};};
m('Swim',cyc(16,swim),'Reach long, press the water back past the hip, elbow high on the way over','lats sdelt.7 triceps.7 abs.5',O('c_swim',{tm:tms(16,1.7),pic:4}));
// ---------- rowing machine
const RAIL=[['bx',-.035,.035,.24,.30,-.80,.78,'grey'],['rodp',[-.24,.03,-.78],[.24,.03,-.78],.025,'dk'],['rodp',[0,.03,-.78],[0,.25,-.78],.03],['bx',-.05,.05,.02,.62,.80,.90,'dk'],['disc',[0,.50,1.02],'x',.26,.09,'dk'],['rodp',['pelvis',0,-.108,-.10],['pelvis',0,-.108,.14],.05,'pad'],['rodp',['pelvis',-.10,-.108,.02],['pelvis',.10,-.108,.02],.05,'pad'],['ln',[0,.66,.86],'M',4],['cyl','M',.015,.24,'x','dk'],['rodp',['footL',0,-.10,-.02],['footL',0,.0,.155],.02,'dk'],['rodp',['footR',0,-.10,-.02],['footR',0,.0,.155],.02,'dk']];
const erg=(z,p,arms,hl)=>({k:'raw',lib:1,view:1.35,root:[0,.475,z],pitch:p,sp:p>10?[4,5,5,-4,-6]:[1,1,1,0,0],L:{ankle:[.10,.33,.56],pole:[.12,1,.1],foot:hl},arms,props:RAIL});
const str=(y,z)=>({at:[.13,y,z],grip:1,d:[-.05,-.05,1],n:[0,-1,-.05],po:[.6,-.7,-.4]}),pull={at:[.13,.80,-.09],grip:1,d:[-.12,.05,1],n:[0,-1,.05],po:[.7,-.5,-1]};
m('Row',[erg(.17,30,str(.72,.64),-24),erg(-.02,26,str(.79,.44),-40),erg(-.22,8,str(.80,.12),-46),erg(-.22,-16,pull,-46),erg(-.22,8,str(.80,.12),-46),erg(-.02,26,str(.79,.44),-40),erg(.17,30,str(.72,.64),-24)],'Push with the legs, lean back, pull to the ribs, then the same in reverse','quads lats.9 glutes.7 rhomb.7',O('c_row',{tm:[0,.34,.62,.90,1.28,1.72,2.25],pic:3}));
// ---------- elliptical and stair machine
const ped=(s,k)=>[['rodp',['foot'+s,0,-.115,-.10],['foot'+s,0,-.115,.17],.032,'dk']];
const ell=f=>{const leg=q=>{const a=PI2*q;return{ankle:[.115,.37+.10*Math.sin(a),-.02+.24*Math.cos(a)],pole:[.05,.1,1],foot:8-14*Math.cos(a+.3)};},c=Math.cos(PI2*f);
 return{k:'raw',lib:1,view:1.2,root:[0,1.145,-.06],pitch:7,tw:c*7,L:leg(f),R:leg(f+.5),arms:[-c,c].map(v=>({at:[.23,1.42,.38+.15*v],grip:1,d:[-.3,.25,1],n:[-1,0,-.2],po:[.5,-1,-.4]})),
 props:[...[['L',1],['R',-1]].flatMap(([s,k])=>[...ped(s,k),['rodp',['foot'+s,0,-.115,.17],[k*.115,.20,.84],.018],['rodp',[k*.23,.62,.60],[s,0,.16,-.0],.017,'dk']]),['disc',[0,.33,.88],'x',.29,.10,'dk'],['rodp',[-.27,.62,.60],[.27,.62,.60],.022],['rodp',[0,.33,.88],[0,1.30,.66],.03],['bx',-.12,.12,1.28,1.46,.64,.69,'dk'],['rodp',[-.30,.03,-.70],[.30,.03,-.70],.025,'dk'],['rodp',[0,.03,-.70],[0,.05,1.15],.028],['rodp',[-.30,.03,1.15],[.30,.03,1.15],.025,'dk']]};};
m('Elliptical',cyc(12,ell),'Push down and back with one leg while the arms push and pull','quads glutes.8 hams.6 calves.5',O('c_elliptical',{tm:tms(12,1.15),pic:0}));
const stair=f=>{const leg=q=>({ankle:[.12,.42+.13*Math.cos(PI2*q),.13],pole:[.06,.1,1],foot:6+6*Math.cos(PI2*q)});
 return{k:'raw',lib:1,view:1.2,root:[0,1.125,-.02],pitch:15,sp:[0,0,0,-5,-6],side:3*Math.cos(PI2*f),L:leg(f),R:leg(f+.5),arms:{at:[.31,1.16,.33],grip:1,d:[-.05,-.35,1],n:[-.2,-1,-.3],po:[.6,-.3,-1]},
 props:[...[['L',1],['R',-1]].flatMap(([s,k])=>[...ped(s,k),['rodp',['foot'+s,k*.05,-.115,.0],['foot'+s,-k*.05,-.115,.0],.032,'dk'],['rodp',['foot'+s,0,-.115,.17],[k*.10,.32,.78],.024]]),['bx',-.17,.17,.03,.52,.72,.98,'dk'],['rodp',[0,.50,.84],[0,1.34,.74],.03],['bx',-.14,.14,1.32,1.52,.72,.77,'dk'],...[1,-1].flatMap(k=>[['rodp',[k*.31,1.16,.70],[k*.31,1.16,.12],.018,'dk'],['rodp',[k*.31,1.16,.70],[0,1.22,.76],.018,'dk'],['rodp',[k*.31,1.16,.12],[k*.31,.04,.02],.02]]),['rodp',[-.36,.03,-.30],[.36,.03,-.30],.025,'dk'],['rodp',[.31,.03,-.30],[.31,.03,.98],.025],['rodp',[-.31,.03,-.30],[-.31,.03,.98],.025]]};};
m('Stairs',cyc(12,stair),'Push through the whole foot and stand tall, light hands on the rails','glutes quads.9 calves.6 hams.5',O('c_stairs',{tm:tms(12,1.25),pic:6}));
// ---------- jump rope
const jr=f=>{const h=Math.max(0,Math.sin(PI2*(f-.25))),d=Math.max(0,-Math.sin(PI2*(f-.25))),w=PI2*f;return{k:'raw',lib:1,view:.62,root:[0,.925+.075*h-.03*d,0],pitch:3,L:{ankle:[.065,.105+.085*h+.012*(1-d),.0],pole:[.08,0,1],foot:12+26*h,toe:-12*(1-h)},arms:open({x:.37,dy:-.40+.02*Math.cos(w),dz:.10+.02*Math.sin(w),d:[.75,-.25,.55],n:[-.4,-.3,-.8],po:[.2,-.3,-1],curl:[60,75,45]}),props:[['jr',1]]};};
m('Jump rope',cyc(12,jr),'Small hops on the balls of the feet, turn the rope from the wrists','calves quads.6 forearm.6 sdelt.4',O('c_rope',{tm:tms(12,.62),pic:6}));
})(typeof window!=='undefined'?window:globalThis);
