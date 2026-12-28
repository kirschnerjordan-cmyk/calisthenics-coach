/* The exercise library's own moves: shared stances, arm positions and equipment. The moves are in the other files of this folder.
   An arm target: x (from the middle) or dx (out from the shoulder), dy, dz from the shoulder, or dir + len along a line, or at (a fixed point).
   d: the way the hand points, n: the way the palm faces, po: where the elbow goes. c:1 measures all of it from the chest, not the room. */
(function(g){
const H=g.HANDS||{},GRIP=H.GRIP||{},FLATT=H.FLATT;
const M=g.LIB={},SAME=g.LIB_SAME={},T=g.POSE_TABLE=g.POSE_TABLE||{};
const slug=n=>'w_'+n.toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');
/** m(name, positions, 'caption|caption', 'main muscles, e.g. chest triceps.7', options). e: effort per caption, ph: caption shown at each position, tm: seconds (plays one way), cyc: runs round and round without a pause (first and last position are the same). */
g.m=(n,ps,caps,mus,o={})=>{const id=o.id||slug(n);if(M[id])throw Error('twice '+n);const c=caps.split('|'),mm=mus.trim().split(/\s+/).map(q=>{const r=/^([a-z]+)([\d.]*)$/.exec(q);return[r[1],r[2]?+r[2]:1];});
 const eff=o.e||c.map((_,i)=>c.length===1?1:i===0?.4:i===c.length-1||c.length>2?1:.7);
 const ph=c.map((t,i)=>({c:t,m:Object.fromEntries(mm.map(([k,v])=>[k,Math.max(.1,Math.round(v*eff[i]*100)/100)]))}));
 const p=ps?ps.map((q,i)=>{if(typeof q==='string')return q;T[id+'#'+i]=q;return id+'#'+i;}):[];
 M[id]={n,p,ph,gk:'',lib:1,...(o.ph?{phx:o.ph}:o.cyc?{phx:ps.map(()=>0)}:ps&&ps.length!==c.length&&c.length>1?{phx:ps.map((_,i)=>i*(c.length-1)/(ps.length-1))}:{}),...(o.tm?{tm:o.tm}:{}),...(o.note?{note:o.note}:{}),...(o.one?{one:o.one}:{}),...(o.pic!==undefined?{pic:o.pic}:{}),...(o.gk?{gk:o.gk}:{}),...(o.rings?{rings:1}:{}),...(o.cyc?{cyc:1}:{}),...(o.cardio?{cardio:1}:{})};return id;};
/** the same movement as a figure the app already has */
g.same=(n,id)=>{SAME[n]=id;};
const merge=(a,b)=>({...a,...b,...(a.L&&b&&b.L?{L:{...a.L,...b.L}}:{}),...(b&&b.props?{props:b.props}:{})});
const X=g.X={};
// ---- arms
X.sa=(dir,n,o)=>({dir,len:.97,d:dir,n,po:[.5,.1,-1],...o});                         // straight arm
X.hang=(palm='i',o)=>({dir:[.12,-1,.06],len:.97,d:[0,-1,.03],n:palm==='b'?[0,-.02,-1]:palm==='f'?[0,.05,1]:[-1,0,0],po:palm==='f'?[.3,-.2,-1]:[.6,.2,-1],...o});
X.hangBar=(x=.29,palm='b',o)=>({x,dir:[0,-1,.2],len:.97,d:[0,-1,.02],n:palm==='b'?[0,-.02,-1]:[0,.05,1],po:palm==='b'?[.6,.2,-1]:[.3,-.2,-1],...o});
X.curl=(palm='f',o)=>({dx:.03,dy:-.07,dz:.21,d:[0,.9,-.4],n:palm==='i'?[-1,0,0]:palm==='b'?[0,.4,.9]:[0,-.4,-.9],po:[.25,-1,-.25],...o});
X.rack=(o)=>({dx:.09,dy:-.05,dz:.12,d:[0,1,0],n:[0,0,1],po:[.55,-1,.25],...o});         // bar at the collarbones, elbows under
X.side=(o)=>({dx:.13,dy:.0,dz:.05,d:[0,1,0],n:[0,0,1],po:[.9,-1,.1],...o});             // dumbbells at the shoulders
X.up=(o)=>({dx:.05,dy:.43,dz:.0,d:[0,1,0],n:[0,0,1],po:[.9,-.2,-.4],...o});              // overhead
X.back=(o)=>({x:.36,dy:-.035,dz:-.065,d:[0,.85,-.5],n:[0,.5,.85],po:[.35,-1,-.45],...o}); // bar on the back
X.front=(o)=>({x:.25,dy:.03,dz:.15,d:[0,.35,-.95],n:[0,.95,.35],po:[.35,-.2,1],...o});    // front rack
X.bpT=(o)=>({x:.30,dy:.44,dz:.02,d:[0,1,0],n:[0,0,1],po:[1,-.3,.3],...o});X.bpL=(o)=>({x:.31,dy:.07,dz:.12,d:[0,1,0],n:[0,0,1],po:[1,-.75,.3],...o});
X.row=(o)=>({dx:.06,dy:-.20,dz:-.15,d:[0,-1,0],n:[-1,0,0],po:[.45,.6,-.7],...o});        // elbow pulled back, torso over
const open=(o)=>({curl:[14,18,12],thumb:undefined,open:1,...o});
X.open=open;
X.hips=s=>open({J:'pelvis',off:[.17,.10,.02],d:[-.5,-.3,.8],n:[-1,0,0],po:[1,.1,-.6],curl:[20,25,20],fix:1});
X.loose=open({dir:[.18,-1,.12],len:.94,d:[0,-1,.05],n:[-1,0,0],po:[.6,0,-1]});
X.fwd=open({dir:[-.05,0,1],len:.95,d:[0,0,1],n:[0,-1,0],po:[.6,-1,-.3],curl:[4,4,4]});
X.outT=open({dir:[1,0,.1],len:.95,d:[1,0,0],n:[0,-1,0],po:[0,-.3,-1],curl:[6,6,6]});
X.chest=open({x:-.05,dy:-.12,dz:.17,d:[-.8,.35,0],n:[0,0,-1],po:[1,-.8,.1],c:1});
X.flat=(x,z,y=.052,o)=>({at:[x,y,z],flat:1,d:[-.05,0,1],n:[0,-1,0],po:[.5,.2,-1],...o});
X.seat=(x=.22,y=.5,z=-.02,o)=>({at:[x,y,z],d:[-.1,-.5,.85],n:[-1,0,0],po:[.6,.2,-1],...o});
X.EARS='ears';
X.knee=open({J:'shin',off:[.03,.10,-.10],d:[0,-.35,.95],n:[0,-1,0],po:[.8,.2,-.7],curl:[14,16,12]});
// ---- stances
X.stand=(o={})=>{const w=o.w??.13,out=o.out??8,{L,...r}=o;return{k:'raw',lib:1,view:.95,pitch:0,knee:4,bal:.045,L:{ankle:[w,.082,o.fz||0],pole:[out>14?.4:.13,0,1],foot:0,out,...L},...r};};
X.hinge=(o)=>X.stand({pitch:64,knee:26,sp:[-2,-3,-3,-12,-12],view:1.0,...o});
X.squat=(o)=>X.stand({pitch:34,knee:112,w:.19,out:16,sp:[-2,-4,-4,-10,-12],view:1.0,...o});
X.split=(o={})=>{const{f=.33,b=-.45,w=.09,low,...r}=o;return{k:'raw',lib:1,view:1.1,pitch:4,root:[0,low?.52:.86,-.04],bal:.0,L:{ankle:[w,.082,f],pole:[.05,0,1],foot:0,out:3},R:{ankle:[w,.17,b],pole:[0,-.2,1],foot:52,toe:-42},...r};};
X.kneel=(o={})=>({k:'raw',lib:1,view:1.05,pitch:0,root:[0,.495,0],L:{ankle:[.12,.07,-.43],pole:[0,-1,.6],foot:168},...o});
X.half=(o={})=>({k:'raw',lib:1,view:1.05,pitch:0,root:[0,.505,-.02],L:{ankle:[.11,.082,.40],pole:[.1,.2,1],foot:0},R:{ankle:[.10,.07,-.46],pole:[0,-1,.6],foot:168},...o});
X.sit=(o={})=>({k:'raw',lib:1,view:1.1,pitch:0,root:[0,.565,0],L:{ankle:[.15,.082,.40],pole:[.1,.4,1],foot:0,out:6},...o,props:[X.SEAT,...(o.back?[X.BACK]:[]),...(o.props||[])]});
X.SEAT=['bench',.46,-.20,.22,.19];X.BACK=['slab',.44,-.20,1.12,-.27,.17,.06];
X.lie=(o={})=>({k:'raw',lib:1,view:1.25,pitch:-90,sp:[0,0,0,4,4],floor:'torso',lie:.46,sz:-.52,L:{ankle:[.24,.082,.40],pole:[.2,1,.7],foot:0,out:14},...o,props:[...(o.nob?[]:[['bench',.46,-.98,.27,.15]]),...(o.props||[])]});
X.floor=(o={})=>({k:'raw',lib:1,view:1.25,pitch:-90,sp:[0,0,0,5,5],floor:'torso',L:{ankle:[.13,.085,.50],pole:[0,1,.2],foot:0},...o});
X.flatLegs={hip:3,knee:3,add:-2,foot:20};
X.PADS=[['bench',.455,-.16,.24,.17],['slab',.44,-.15,.99,-.87,.16,.07],['rod',0,0,-.74,0,.90,-.74,.022]];
X.inc=(o={})=>({k:'raw',lib:1,view:1.2,root:[0,.56,0],pitch:-52,sp:[0,0,0,10,14],L:{ankle:[.2,.082,.44],pole:[.2,.5,1],foot:0,out:10},...o,props:[...X.PADS,...(o.props||[])]});
X.dec=(o={})=>({k:'raw',lib:1,view:1.25,root:[0,.66,.10],pitch:-108,sp:[0,0,0,2,2],L:{ankle:[.12,.45,.66],pole:[0,1,.1],foot:20},...o,props:[['slab',.62,.32,.25,-.86,.15,.07],['rod',0,0,.22,0,.58,.22,.03],['rod',0,0,-.72,0,.28,-.72,.03],['rod',0,.02,-.80,0,.02,.70,.025],['rod',0,0,.43,0,.66,.43,.025],['rod',0,.22,.43,0,.50,.745,.02],['cyl',[0,.505,.745],.045,.24,'x','pad'],['cyl',[0,.67,.43],.045,.24,'x','pad'],...(o.props||[])]});
X.prone=(o={})=>({k:'raw',lib:1,view:1.25,pitch:90,sp:[0,0,0,-6,-10],floor:'torso',lie:.46,L:{hip:0,knee:3,add:-2,foot:60},...o,props:[...(o.nob?[]:[['bench',.46,-.72,.52,.15]]),...(o.props||[])]});
X.pinc=(o={})=>({k:'raw',lib:1,view:1.15,root:[0,.70,-.12],pitch:48,sp:[0,0,0,-6,-8],L:{ankle:[.21,.165,-.64],pole:[.3,-.3,1],foot:42,toe:-36},...o,props:[['slab',.42,-.18,1.02,.48,.15,.07],['bench',.40,-.40,-.16,.09],['rod',0,0,.42,0,.90,.42,.022],['rod',0,.02,-.38,0,.02,.44,.022],...(o.props||[])]});
X.quad=(o={})=>({k:'raw',lib:1,view:1.35,pitch:86,sp:[0,0,0,-6,-8],root:[0,.51,0],L:{ankle:[.10,.07,-.43],pole:[0,-1,.6],foot:168},arms:X.flat(.17,.52),...o});
X.sideB=(o={})=>({k:'raw',lib:1,view:.75,roll:-90,floor:'side',L:{hip:30,knee:50,add:-3,foot:10},R:{hip:20,knee:40,add:-12,foot:10},...o});
X.pull=(o={})=>({k:'bar',...o});
X.at=(p,o)=>merge(p,o);
const mirror=g.mirror=p=>{const q={...p};if(Array.isArray(p.arms))q.arms=[p.arms[1],p.arms[0]];if(p.R){q.L=p.R;q.R=p.L;}for(const k of['tw','side','bend','roll','yaw','twist'])if(p[k])q[k]=-p[k];if(p.root)q.root=[-p.root[0],p.root[1],p.root[2]];return q;};
// ---- cable stations and machines
X.high=(z=.44,y=2.05)=>['cable',y,z,.16];X.low=(z=.66)=>['cable',.14,z,.16];
X.tower=(x,z,y)=>['tw',x,z,y];
X.one=(s,x,z,y)=>[['tw',x,z,y],['ln',[x,y,z],s,0],['hd',s]];
X.rope=(z,y)=>[['tw',0,z,y],['rp',[0,y,z]]];
X.smith=z=>[['smith',z],['bb']];

// ---- the solver's side: turn an arm target into a hand
g.libArms=(B,t,P)=>{const A=t.arms,q=B.q[B.ix.chest],sL=B.Ss.L,sR=B.Ss.R,mid=sL.clone().add(sR).multiplyScalar(.5),inv=q.clone().invert(),V=(a)=>new THREE.Vector3(...a),Ls=B.side.L.l1+B.side.L.l2,out={};
 for(const s of'LR'){let a=Array.isArray(A)?A[s==='L'?0:1]:A;if(typeof a==='function')a=a(s);const sg=s==='L'?1:-1,S=B.Ss[s];
  if(a==='ears'){const qh=B.q[B.ix.head],h=B.p[B.ix.head],loc=(x,y,z)=>{const v=V([x*sg,y,z]).applyQuaternion(qh);return[v.x*sg,v.y,v.z];},w=loc(.135,.035,.055);out[s]={off:0,p:[h.x*sg+w[0],h.y+w[1],h.z+w[2]],d:loc(-.22,.62,-.72),n:loc(-1,-.1,.1),pole:loc(1,.25,.1),curl:[10,12,8],thumb:FLATT};continue;}
  const rv=v=>{if(!a.c&&!a.h)return v;const w=V([v[0]*sg,v[1],v[2]]).applyQuaternion(a.h?B.q[B.ix.head]:q);return[w.x*sg,w.y,w.z];};
  let W,rel=1;const flip=(v)=>a.rx?[v[0]*sg,v[1],v[2]]:v; // rx: x is the same side of the room for both hands
  if(a.at){const z=flip(a.at);W=V([z[0]*sg,z[1],z[2]]);rel=0;if(a.grip){const f=V(flip(a.d)).normalize(),n=V(flip(a.n)).normalize(),l=.75*B.p[B.ix['f31'+s]].distanceTo(B.p[B.ix['hand'+s]]),y=f.multiplyScalar(l).addScaledVector(n,.03);W.sub(y.set(y.x*sg,y.y,y.z));}}
  else if(a.J){const o=s==='L'||!a.offR?a.off:a.offR,i=B.ix[a.J+s]??B.ix[a.J];const p=B.p[i];W=V([p.x+o[0]*sg,p.y+o[1],p.z+o[2]]);if(a.cq)W=V([o[0]*sg,o[1],o[2]]).applyQuaternion(B.q[i]).add(p);if(a.xs)W.x=a.xs*sg;rel=0;}
  else{const base=a.c?S.clone().sub(mid).applyQuaternion(inv):S.clone();let v;
   const bx=base.x*sg;if(a.dir){const d=a.dir,l=a.len*Ls;let u;if(a.x!==undefined){const xx=(a.rx?a.x*sg:a.x)-bx,r=Math.sqrt(Math.max(.0004,l*l-xx*xx)),k=Math.hypot(d[1],d[2])||1;u=[xx,d[1]/k*r,d[2]/k*r];}else{const k=Math.hypot(...d);u=d.map(y=>y/k*l);}v=[bx+u[0],base.y+u[1],base.z+u[2]];}
   else v=[a.x!==undefined?(a.rx?a.x*sg:a.x):bx+(a.dx||0),base.y+(a.dy||0),base.z+(a.dz||0)];
   W=V([v[0]*sg,v[1],v[2]]);if(a.c)W.applyQuaternion(q).add(mid);if(a.y!==undefined)W.y=a.y;if(a.z!==undefined)W.z=a.z;}
  const r=W.clone().sub(S),l=r.length(),mx=Ls*.985;if(l>mx&&!a.far)W=S.clone().addScaledVector(r,mx/l);
  const st=a.flat?{curl:[8,-6,-6],thumb:FLATT}:a.open?{curl:a.curl,thumb:[[.75,.2,.6],[.85,.25,.4],[.9,.25,.3]]}:{...GRIP,...(a.curl?{curl:a.curl}:{})};
  out[s]={...st,off:0,p:[W.x*sg,W.y,W.z],d:rv(flip(a.d)),n:rv(flip(a.n)),pole:rv(flip(a.po||[.5,-.4,-1])),...(rel&&!a.nox?{xr:1}:{})};}
 return out;};
g.libCom=B=>{const c=new THREE.Vector3(),j=n=>B.p[B.ix[n]],ad=(a,b,t,w)=>c.addScaledVector(j(a).clone().lerp(j(b),t),w);ad('pelvis','spine2',.4,.30);ad('chest','neck',.4,.20);ad('head','head',0,.08);for(const q of'LR'){ad('thigh'+q,'shin'+q,.45,.10);ad('shin'+q,'foot'+q,.45,.045);ad('foot'+q,'toe'+q,.5,.015);ad('uarm'+q,'farm'+q,.45,.028);ad('farm'+q,'hand'+q,.6,.022);}return c;};
/** Finish a library position: planted feet keep the weight over them, then the hands go to their targets. */
g.libSolve=(B,t,P,dropTo)=>{
 P.yaw=t.yaw||0;P.twist=t.twist||0;P.roll=t.roll||0;P.spine_side=t.side||t.bend||0;P.spine_tw=t.tw||0;P.tilt=t.tilt||0;
 const o=B.side.L,arms=()=>{const h=g.libArms(B,t,P);P.handL=h.L;P.handR=h.R;B.pose(P);},foot=P.legL.ankle;
 const stand=()=>{if(t.knee!==undefined&&foot){const k=t.knee*Math.PI/180,D=Math.sqrt(o.t1*o.t1+o.t2*o.t2+2*o.t1*o.t2*Math.cos(k));
   for(let i=0;i<14;i++){B.pose(P);const c=g.libCom(B),h=B.p[B.ix.thighL],a=foot;if(t.bal!==undefined)P.root[2]+=((t.fz||0)+t.bal-c.z)*.9;B.pose(P);const h2=B.p[B.ix.thighL],dx=h2.x-a[0],dz=h2.z-a[2];P.root[1]+=a[1]+Math.sqrt(Math.max(.01,D*D-dx*dx-dz*dz))-h2.y;}}
  else if(t.bal!==undefined&&foot)for(let i=0;i<10;i++){B.pose(P);P.root[2]+=((t.fz||0)+t.bal-g.libCom(B).z)*.8;}};
 for(let i=0;i<4;i++){stand();B.pose(P);arms();}
 if(t.floor==='side')for(let i=0;i<2;i++){dropTo((t.lie||0)+.004,n=>/chest|spine|pelvis|thighL|shl|uarmL/.test(n)&&!(t.lie&&/thigh/.test(n)));arms();}
 if(t.air){const y=t.air;P.root[1]+=y;for(const s of'LR'){const L=P['leg'+s];if(L.ankle){L.ankle=[L.ankle[0],L.ankle[1]+y,L.ankle[2]];}}B.pose(P);arms();}
 for(const s of'LR'){const H=P['hand'+s];if(H.xr)H.fr=Math.min(.985,B.rs[s]);}
};
})(typeof window!=='undefined'?window:globalThis);
