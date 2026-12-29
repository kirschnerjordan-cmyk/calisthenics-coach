/* Decides, for every stretch between two positions, whether the arms swing by their joints (way 1) or keep the hands on a line (way 0). Used when baking and by the audit. */
(function(g){g.Tune=st=>{const B=st.body,R=180/Math.PI,V=THREE.Vector3,J=n=>B.p[B.ix[n]],Qt=n=>B.q[B.ix[n]];
// body parts as capsules: joint, joint, radius
const CAP=[['head','head',.085,[0,.09,.01]],['neck','head',.05],['chest','neck',.115],['spine1','chest',.10],['pelvis','spine1',.11]],LIM=[];
for(const s of'LR'){CAP.push(['thigh'+s,'shin'+s,.062],['shin'+s,'foot'+s,.042]);LIM.push(['farm'+s,'hand'+s,.030,s],['hand'+s,'f31'+s,.022,s],['uarm'+s,'farm'+s,.036,s]);}
const seg=(p1,q1,p2,q2)=>{const d1=q1.clone().sub(p1),d2=q2.clone().sub(p2),r=p1.clone().sub(p2),a=d1.dot(d1),e=d2.dot(d2),f=d2.dot(r),c=d1.dot(r),b=d1.dot(d2),cl=v=>Math.min(1,Math.max(0,v));let s,t;const den=a*e-b*b;
 s=a<1e-9?0:den>1e-9?cl((b*f-c*e)/den):0;t=e<1e-9?0:(b*s+f)/e;if(t<0){t=0;s=a<1e-9?0:cl(-c/a);}else if(t>1){t=1;s=a<1e-9?0:cl((b-c)/a);}return p1.clone().addScaledVector(d1,s).distanceTo(p2.clone().addScaledVector(d2,t));};
const ends=c=>{const a=J(c[0]).clone();let b=J(c[1]).clone();if(c[3]&&Array.isArray(c[3]))b=a.clone().add(new V(...c[3]).applyQuaternion(Qt(c[0])));return[a,b];};
// thin bars held in the hands, as segments
const bars=()=>st.pg.children.filter(o=>{const G=o.geometry;return G&&G.type==='CylinderGeometry'&&o.visible&&G.parameters.radiusTop<=.03&&G.parameters.radiusTop>=.008&&o.scale.y>=.5;}).map(o=>{o.updateMatrix();return[new V(0,-.5,0).applyMatrix4(o.matrix),new V(0,.5,0).applyMatrix4(o.matrix),o.geometry.parameters.radiusTop];});
const TWO=/"M"|"(bb|goblet|kb|rp|wheel|ez|lr|lm)"/;
const look=()=>{const o={e:{},w:{},hit:0,q:[],hh:J('handL').distanceTo(J('handR')),rs:Math.max(B.rs.L,B.rs.R)};const C=CAP.map(c=>[c,...ends(c)]);
 for(const s of'LR'){const S=J('uarm'+s),E=J('farm'+s),W=J('hand'+s);o.e[s]=S.clone().sub(E).angleTo(W.clone().sub(E))*R;o.w[s]=W.clone().sub(E).angleTo(J('f31'+s).clone().sub(W))*R;o.q.push(Qt('uarm'+s).clone(),Qt('hand'+s).clone());}
 for(const l of LIM){const[a,z]=ends(l),up=l[0][0]==='u',a1=up?a.clone().lerp(z,.45):a;for(const[c,x,y]of C){if(up&&/chest|neck|spine/.test(c[0]))continue;o.hit=Math.max(o.hit,l[2]+c[2]-seg(a1,z,x,y));}}
 for(const[x,y,r]of bars())for(const[c,a,z]of C)o.hit=Math.max(o.hit,r+c[2]*.92-seg(a,z,x,y));
 o.lo=Math.min(J('handL').y,J('handR').y,J('f31L').y,J('f31R').y);return o;};
const near=(p1,q1,p2,q2)=>{const d1=q1.clone().sub(p1),d2=q2.clone().sub(p2),r=p1.clone().sub(p2),a=d1.dot(d1),e=d2.dot(d2),f=d2.dot(r),c=d1.dot(r),b=d1.dot(d2),cl=v=>Math.min(1,Math.max(0,v));let s=0,t=0;const den=a*e-b*b;s=a<1e-9?0:den>1e-9?cl((b*f-c*e)/den):0;t=e<1e-9?0:(b*s+f)/e;if(t<0){t=0;s=a<1e-9?0:cl(-c/a);}else if(t>1){t=1;s=a<1e-9?0:cl((b-c)/a);}return p1.clone().addScaledVector(d1,s).sub(p2.clone().addScaledVector(d2,t));};
const HELD=/^(sph|cyl|disc|k1)$/,mine=p=>p==='L'||p==='R'||p==='M'?p:Array.isArray(p)&&/^[LRM]$/.test(p[0])?p[0]:0;
const FIXED=/"(bar|para|plet|wall|rings|smith|pole|post|wheel|slider)"/;
// put right what a body cannot do in the positions themselves: hands, bars and held weights inside the body, wrists bent double
const clear=mv=>{if(mv.fixed)return;mv.fixed=1;const K=mv.keys,js=JSON.stringify(mv.props),two=TWO.test(js),still=FIXED.test(js),cp=o=>JSON.parse(JSON.stringify(o)),sg=s=>s==='L'?1:-1;st.props(mv.props);st.mv=mv;const v0=K.map(k=>[k.handL.p.slice(),k.handR.p.slice()]);
 const free=(k,s)=>{const H=k['hand'+s];if(k.arm||H.p[1]<.105)return false;if(still&&K.length>1&&K.every(q=>Math.hypot(...q['hand'+s].p.map((x,c)=>x-H.p[c]))<.012))return false;return true;};
 K.forEach((k,ki)=>{for(let it=0;it<5;it++){st.u=ki;g.settle(B,cp(k));for(const d of st.dyn)d();const C=CAP.map(c=>[c,...ends(c)]),mv2={L:new V(),R:new V()};let any=0;
   const push=(who,v)=>{for(const s of who==='M'?'LR':who){if(!free(k,s))continue;const m=mv2[s];for(const c of'xyz')if(Math.abs(v[c])>Math.abs(m[c]))m[c]=v[c];any=1;}};
   for(const l of LIM){const s=l[3];if(l[0][0]==='u')continue;const[a,z]=ends(l);for(const[c,x,y]of C){const d=near(a,z,x,y),h=d.length(),q=l[2]+c[2]-h;if(q>.022&&h>.004){d.multiplyScalar((q-.012)/h);if(two){if(Math.abs(K[ki].handL.p[0]-K[ki].handR.p[0])<.02&&Math.abs(K[ki].handL.p[1]-K[ki].handR.p[1])<.02){push(s,d);}else{push('L',d);push('R',d);}}else push(s,d);}}}
   for(const[x,y,r]of bars())for(const[c,a,z]of C){if(c[0]==='chest'||c[0]==='neck')continue;const d=near(x,y,a,z),h=d.length(),q=r+c[2]*.95-h;if(q>.02&&h>.004&&two&&!still){d.x=0;const m=d.length();if(m>.3*h){d.multiplyScalar((q-.012)/m);push('M',d);}}}
   for(const p of mv.props){if(!HELD.test(p[0]))continue;const w=p[0]==='k1'?p[1]:mine(p[1]);if(!w||p[5]!==undefined&&p[0]==='sph'&&ki>p[5])continue;const r=p[0]==='k1'?.092:p[2];if(r<.05||r>.3)continue;let o=null;for(const q of st.pg.children)if(q.geometry&&(p[0]==='sph'||p[0]==='k1')&&q.geometry.type==='SphereGeometry'&&Math.abs(q.geometry.parameters.radius-r)<1e-6){const hand=w==='M'?J('handL').clone().add(J('handR')).multiplyScalar(.5):J('hand'+w);if(!o||q.position.distanceTo(hand)<o.position.distanceTo(hand))o=q;}if(!o)continue;for(const[c,a,z]of C){const d=near(o.position,o.position,a,z),h=d.length(),q=r+c[2]*.9-h;if(q>.03&&h>.004)push(w,d.multiplyScalar((q-.02)/h));}}
   if(!any)break;for(const s of'LR'){const m=mv2[s];if(m.length()<.002)continue;const H=k['hand'+s],o=v0[ki][s==='L'?0:1],n=[H.p[0]+m.x*sg(s),H.p[1]+m.y,H.p[2]+m.z],e=n.map((x,c)=>x-o[c]),l=Math.hypot(...e);H.p=l>.13?o.map((x,c)=>x+e[c]*.13/l):n;if(H.fr){delete H.fr;}}}});
 // hands that stayed put before still do
 for(let i=1;i<K.length;i++)[['L',0],['R',1]].forEach(([s,x])=>{for(let j=0;j<i;j++)if(Math.hypot(...v0[i][x].map((q,c)=>q-v0[j][x][c]))<.004){const a=K[i]['hand'+s],b=K[j]['hand'+s],da=Math.hypot(...a.p.map((q,c)=>q-v0[i][x][c])),db=Math.hypot(...b.p.map((q,c)=>q-v0[j][x][c]));if(da>db)b.p=a.p.slice();else a.p=b.p.slice();}});
 // wrists: a grip turns around the handle until the hand lines up with the forearm
 K.forEach(k=>{g.settle(B,cp(k));for(const s of'LR'){const H=k['hand'+s];if(H.free||k.arm||H.p[1]<.12||!H.curl||H.curl[0]<45)continue;const m=q=>[q.x*sg(s),q.y,q.z];
   for(let it=0;it<3;it++){const W=J('hand'+s),fd=W.clone().sub(J('farm'+s)).normalize(),q=Qt('hand'+s),d=B.side[s].d0.clone().applyQuaternion(q),n=B.side[s].n0.clone().applyQuaternion(q),a=fd.angleTo(d)*R;if(a<62)break;const x=d.clone().cross(n),f=fd.clone().addScaledVector(x,-fd.dot(x));if(f.length()<.25)break;f.normalize();let w=Math.atan2(d.clone().cross(f).dot(x),d.dot(f));w-=Math.sign(w)*.6;const palm=W.clone().addScaledVector(d,.075).addScaledVector(n,.03);d.applyAxisAngle(x,w);n.applyAxisAngle(x,w);const W2=palm.addScaledVector(d,-.075).addScaledVector(n,-.03);
    if(H.off===0)H.p=m(W2);H.d=m(d);H.n=m(n);g.settle(B,cp(k));}}});
 // a forearm can only turn so far: the elbow swings around the line from shoulder to hand until the palm is within reach
 K.forEach(k=>{g.settle(B,cp(k));for(const s of'LR'){const j=B.Js[s],H=k['hand'+s];if(!j||Math.abs(j.tw)<122||j.fl<28||H.p[1]<.12)continue;const S=J('uarm'+s).clone(),W=J('hand'+s).clone(),ax=W.clone().sub(S).normalize(),e0=J('farm'+s).clone().sub(S);e0.addScaledVector(ax,-e0.dot(ax));if(e0.length()<.02)continue;e0.normalize();const pole0=H.pole,loc0=H.loc;
   const hit=()=>{let h=0;for(const l of LIM){if(l[3]!==s)continue;const[a,z]=ends(l),a1=l[0][0]==='u'?a.clone().lerp(z,.45):a;for(const c of CAP){if(l[0][0]==='u'&&/chest|neck|spine/.test(c[0]))continue;const[x,y]=ends(c);h=Math.max(h,l[2]+c[2]-seg(a1,z,x,y));}}return h;};
   const h0=hit();let best=null;for(const f of[0,12,-12,24,-24,36,-36,48,-48,60,-60,72,-72]){const v=e0.clone().applyAxisAngle(ax,f/R);H.pole=[v.x*sg(s),v.y,v.z];delete H.loc;g.settle(B,cp(k));const q=Math.max(0,Math.abs(B.Js[s].tw)-100)+.3*Math.abs(f)+Math.max(0,hit()-Math.max(h0,.01))*900;if(!best||q<best[0]-.5)best=[q,f,H.pole];}
   if(best[1])H.pole=best[2];else{H.pole=pole0;if(loc0!==undefined)H.loc=loc0;}g.settle(B,cp(k));}});
};
// one-way moves run on seconds: a stretch that would need superhuman speed gets a little more time
const pace=(mv,ph)=>{const n=mv.keys.length-1,T0=mv.tm,sk=B.skin;st.set(mv,ph);B.skin=()=>{};const T=[T0[0]];for(let i=0;i<n;i++){const h=T0[i+1]-T0[i],m=Math.max(4,Math.round(h*60));let q=null,p=null,w=0,v=0;for(let k=0;k<=m;k++){st.at(i+Math.min(k/m,k===m?.9999:1));const Q=['L','R'].flatMap(s=>['uarm','thigh','shin'].map(j=>Qt(j+s).clone())),r=J('chest'),P=['L','R'].map(s=>J('hand'+s).clone().sub(r));if(q){Q.forEach((x,j)=>w=Math.max(w,2*Math.acos(Math.min(1,Math.abs(x.dot(q[j]))))*R*m/h/1));P.forEach((x,j)=>v=Math.max(v,x.distanceTo(p[j])*m/h));}q=Q;p=P;}
  T.push(+(T[i]+h*Math.min(1.8,Math.max(1,w/780,v/6))).toFixed(3));}
 B.skin=sk;return T;};
const tune=(mv,ph)=>{const K=mv.keys,n=K.length-1,sk=B.skin,two=TWO.test(JSON.stringify(mv.props)),way=[],by=[];delete mv.way;delete mv.by;clear(mv);st.set(mv,ph);B.skin=()=>{};
 for(let i=0;i<n;i++){const a=K[i],b=K[i+1],d=(s)=>Math.hypot(...a['hand'+s].p.map((x,k)=>x-b['hand'+s].p[k])),low=s=>a['hand'+s].p[1]<.105&&b['hand'+s].p[1]<.105;
  if(mv.wy&&mv.wy[i]){way.push(mv.wy[i]);by.push(0);continue;}
  const stay=!mv.tm&&[0,1].every(j=>st.pal[i][j].distanceTo(st.pal[i+1][j])<.012);
  if(stay||a.arm||mv.path||(d('L')<.02&&d('R')<.02&&!a.handL.free)||(low('L')&&low('R'))||(two&&Math.min(d('L'),d('R'))<.02)){way.push(0);by.push(0);continue;}
  const mvs={L:d('L')>.02,R:d('R')>.02};let best=null;const run=(w,o)=>{mv.way=[...way,w&&(low('L')||low('R'))?[low('L')?0:1,low('R')?0:1]:w];mv.by=[...by,o];const L=[];for(let k=0;k<=8;k++){st.at(i+Math.min(k/8,k===8?.9999:1));L.push(look());}
   const A=L[0],Z=L[8];let c=0;for(let k=1;k<8;k++){const l=L[k],f=k/8;c+=Math.max(0,l.hit-Math.max(A.hit,Z.hit,.004))*260;for(const s of'LR'){c+=Math.max(0,Math.min(A.e[s],Z.e[s])-l.e[s]-4,l.e[s]-Math.max(A.e[s],Z.e[s])-4)*.22+Math.max(0,l.w[s]-Math.max(A.w[s],Z.w[s],40))*.22;}
     c+=Math.max(0,l.rs-1.001)*300+Math.max(0,.03-l.lo)*200;if(two)c+=Math.max(0,Math.abs(l.hh-(A.hh+(Z.hh-A.hh)*f))-.012)*260;}
   for(let k=1;k<=8;k++){let m=0;L[k].q.forEach((q,j)=>m=Math.max(m,2*Math.acos(Math.min(1,Math.abs(q.dot(L[k-1].q[j]))))*R));c+=Math.max(0,m-32)*.6;}
   c+=o?.8+Math.hypot(...(o.L||o.R))*14:0;if(w)c-=1.5;if(!best||c<best[0])best=[c,w,o];return c;};
  run(1,0);if(run(0,0)>3&&best[0]>3)for(const[x,y,z]of[[0,0,1],[1,0,0],[0,1,0],[0,0,-1],[.7,0,.7],[0,.7,.7],[.7,.7,0],[.7,0,-.7],[0,.7,-.7],[0,-.7,.7]])for(const m of[.05,.10,.16]){const v=[x*m,y*m,z*m],o={};for(const s of'LR')if(mvs[s])o[s]=v;run(0,o);if(best[0]<1.5)break;}
  way.push(best[1]&&(low('L')||low('R'))?[low('L')?0:1,low('R')?0:1]:best[1]);by.push(best[2]);}
 B.skin=sk;if(way.some(x=>x))mv.way=way;else delete mv.way;if(by.some(x=>x))mv.by=by;else delete mv.by;delete mv.wy;if(mv.tm&&!mv.cyc&&!mv.paced){mv.tm=pace(mv,ph);mv.paced=1;}st.set(mv,ph);return mv;};
// Bars and handles held in the hands, measured against the skin itself. Where one would run through the legs, hips or trunk the hands step
// aside by the shortest way out. Worked out here, eight times between every two positions, so the app only has to add it.
const BODY=B.names.map(k=>/^(pelvis|spine|chest|neck|head|thigh|shin|foot)/.test(k)),SINK=.009,DIRS=24;
const palm=s=>J('f31'+s).clone().lerp(J('hand'+s),.25).addScaledVector(B.side[s].n0.clone().applyQuaternion(Qt('hand'+s)),.03);
const rods=()=>st.pg.children.filter(o=>{const G=o.geometry;return G&&G.type==='CylinderGeometry'&&o.visible&&G.parameters.radiusTop<=.085&&G.parameters.radiusTop!==.015&&o.scale.y>=.04;});
const line=o=>{const y=new V(0,1,0).applyQuaternion(o.quaternion);return{c:o.position.clone(),y,h:o.scale.y/2,r:o.geometry.parameters.radiusTop};};
const grips=(o,s)=>{const l=line(o),v=palm(s).sub(l.c),a=v.dot(l.y);return v.addScaledVector(l.y,-a).length()<.032&&Math.abs(a)<l.h+.16;};
const escape=(l,two)=>{const away=l.c.clone().sub(J('pelvis'));away.x=0;away.normalize();const w=B.cur,A=B.A.ci,e1=new V(1,0,0);if(Math.abs(l.y.x)>.7)e1.set(0,0,1);e1.addScaledVector(l.y,-e1.dot(l.y)).normalize();const e2=l.y.clone().cross(e1),Q=[];
 for(let j=0;j<B.n;j++){if(!BODY[A[j*4]])continue;const x=w[j*3]-l.c.x,y=w[j*3+1]-l.c.y,z=w[j*3+2]-l.c.z,a=x*l.y.x+y*l.y.y+z*l.y.z;if(a>l.h||a<-l.h)continue;const p=x*e1.x+y*e1.y+z*e1.z,q=x*e2.x+y*e2.y+z*e2.z;if(p*p+q*q<.04)Q.push(p,q);}
 let best=null;for(let k=0;k<DIRS;k++){const t=k/DIRS*2*Math.PI,c=Math.cos(t),s=Math.sin(t);let m=-1;for(let j=0;j<Q.length;j+=2){const f=Q[j]*c+Q[j+1]*s;if(f>m&&Math.abs(Q[j+1]*c-Q[j]*s)<l.r+.008)m=f;}const d=m+l.r-SINK;if(d<=0)return null;if(two&&(e1.y*c+e2.y*s)*away.y+(e1.z*c+e2.z*s)*away.z<-.05)continue;if(!best||d<best[0])best=[d,c,s];}
 return best&&best[0]<.16?e1.multiplyScalar(best[1]*best[0]).addScaledVector(e2,best[2]*best[0]):null;};
const guard=(mv,ph)=>{delete mv.sf;st.set(mv,ph);const n=mv.keys.length-1;if(n<1||mv.keys.some(k=>k.arm))return;const R0=rods();if(!R0.length)return;
 const who=new Map(),at0=[];for(const u of[0,n/2,n]){st.at(u);R0.forEach((o,k)=>{const l=line(o),w=['L','R'].filter(s=>grips(o,s)).join('');if(!at0[k])at0[k]={c:l.c,h:l.h,y:l.y,w,mv:0};else{const a=at0[k];if(w.length>a.w.length&&w.includes(a.w)&&a.w)a.w=w;else if(a.w!==w&&!(w&&a.w.includes(w)))a.w='';if(Math.abs(a.h-l.h)>(a.w==='LR'?.15:.004))a.w='';if(a.c.distanceTo(l.c)>.01||a.y.angleTo(l.y)>.02)a.mv=1;}});}
 R0.forEach((o,k)=>{if(at0[k].w&&at0[k].mv)who.set(o,at0[k].w);});if(!who.size)return;const N=n*8,F={L:new Array(N*3+3).fill(0),R:new Array(N*3+3).fill(0)};mv.sf=F;let any=0;
 const run=(j,I)=>{for(let it=0;it<I;it++){st.at(j/8);const m={L:new V(),R:new V()};let g=0;for(const[o,w]of who){const e=escape(line(o),w==='LR'&&line(o).h>.3);if(!e)continue;for(const s of w)if(e.length()>m[s].length()){m[s].copy(e);g=1;}}if(!g)break;any=1;for(const s of'LR')['x','y','z'].forEach((c,k)=>F[s][j*3+k]+=m[s][c]);}};
 st.at(0);const p0=palm('L').add(palm('R')).add(J('head'));st.at(n);const loop=n>1&&p0.distanceTo(palm('L').add(palm('R')).add(J('head')))<.02,at=q=>loop?((q%N)+N)%N:Math.min(N,Math.max(0,q));
 for(let j=0;j<=N;j++)run(j,8);if(!any){delete mv.sf;st.set(mv,ph);return;}
 // a gentle way in and out, and never less than what is needed
 for(const s of'LR'){const a=F[s],len=j=>Math.hypot(a[j*3],a[j*3+1],a[j*3+2]),b=a.slice();for(let j=0;j<=N;j++){let X=[0,0,0],W=0;for(const[d,w]of[[-2,1],[-1,2],[0,3],[1,2],[2,1]]){const q=at(j+d);W+=w;for(let c=0;c<3;c++)X[c]+=w*a[q*3+c];}X=X.map(x=>x/W);const l=Math.hypot(...X),k=len(j);const f=l>.001&&l<k?Math.min(2,k/l):1;for(let c=0;c<3;c++)b[j*3+c]=X[c]*f;}F[s]=b;}
 for(let j=0;j<=N;j++)run(j,2);
 if(![...who.values()].includes('LR'))for(const s of'LR'){const a=F[s].slice();for(let j=0;j<=N;j++)for(let c=0;c<3;c++)F[s][j*3+c]=(a[at(j-1)*3+c]+2*a[j*3+c]+a[at(j+1)*3+c])/4;}
 if(loop)for(const s of'LR')for(let c=0;c<3;c++){const m=(F[s][c]+F[s][N*3+c])/2;F[s][c]=F[s][N*3+c]=m;}
 for(const s of'LR'){F[s]=F[s].map(x=>+x.toFixed(4));if(F[s].every(x=>!x))delete F[s];}st.set(mv,ph);};
return{tune:(mv,ph)=>{tune(mv,ph);guard(mv,ph);return mv;},CAP,LIM,seg,ends,bars};};})(window);
