/* Plays every finished move the way the app does, 30 frames a second, and measures what a person would notice. See audit.py. */
(async()=>{const D=await(await fetch('source.json')).json(),st=window.st||await Stage.make(),B=st.body,R=180/Math.PI,V=THREE.Vector3,N=B.names,J=n=>B.p[B.ix[n]],Qt=n=>B.q[B.ix[n]];
window.st=st;const at=st.at.bind(st),skin=B.skin.bind(B);
const{tune,CAP,LIM,seg,ends}=Tune(st);
const PARTS=['chest','head','uarmL','uarmR','farmL','farmR','handL','handR','thighL','thighR','shinL','shinR','footL','footR','pelvis'];
const TR=['handL','handR','farmL','farmR','footL','footR','shinL','shinR','head','pelvis'];
window.audit=(id,re)=>{const mv=(window.MV||MOVES)[id],e=D.ex[id],rep={},hit=(k,v,w,t)=>{if(!rep[k]||v>rep[k][0])rep[k]=[+v.toFixed(3),w,+t.toFixed(2)];};
 if(re)tune(mv,e.ph);st.set(mv,e.ph);const dt=1/30,T=st.total,n=Math.round(T/dt);let q0=null,p0=null,first=null,w0=null,v0=null;B.skin=()=>{};
 const flex=[],us=[];
 for(let f=0;f<=n;f++){const t=f===n?T-1e-4:f*dt,[u,b]=st.where(t);at(u,b);us.push(u);
  const q=PARTS.map(k=>Qt(k).clone()),p=TR.map(k=>J(k).clone());
  if(q0){let mx=0;const w=q.map((x,i)=>2*Math.acos(Math.min(1,Math.abs(x.dot(q0[i]))))*R);
   w.forEach((x,i)=>{hit('turn',x,PARTS[i]+'@'+u.toFixed(2),t);if(w0&&x>(mv.tm?20:7)&&x>2.6*w0[i]+3)hit('pop',x,PARTS[i]+'@'+u.toFixed(2),t);});w0=w;
   const v=p.map((x,i)=>x.distanceTo(p0[i]));v.forEach((x,i)=>{hit('speed',x,TR[i]+'@'+u.toFixed(2),t);if(v0&&x>(mv.tm?.09:.03)&&x>2.6*v0[i]+.015)hit('jerk',x,TR[i]+'@'+u.toFixed(2),t);});v0=v;
   for(const s of'LR'){const i=TR.indexOf('foot'+s),y=Math.min(p[i].y,p0[i].y),h=Math.hypot(p[i].x-p0[i].x,p[i].z-p0[i].z);if(Math.max(p[i].y,p0[i].y)<.084&&!mv.glide)hit('skate',h/dt,s+'@'+u.toFixed(2),t);
    const H=TR.indexOf('hand'+s),g=Math.hypot(p[H].x-p0[H].x,p[H].z-p0[H].z);if(Math.max(p[H].y,p0[H].y)<.06)hit('handskate',g/dt,s+'@'+u.toFixed(2),t);}
  }else first=p;
  q0=q;p0=p;
  const fl={};for(const s of'LR'){const S=J('uarm'+s),E=J('farm'+s),W=J('hand'+s),H=J('thigh'+s),K=J('shin'+s),A=J('foot'+s);
   fl['e'+s]=S.clone().sub(E).angleTo(W.clone().sub(E))*R;fl['k'+s]=H.clone().sub(K).angleTo(A.clone().sub(K))*R;
   if(fl['e'+s]<28)hit('elbowfold',28-fl['e'+s],s+'@'+u.toFixed(2),t);if(fl['k'+s]<24)hit('kneefold',24-fl['k'+s],s+'@'+u.toFixed(2),t);
   const tw=Math.abs(B.Js[s].tw);if(tw>110)hit('twist',tw,s+'@'+u.toFixed(2),t);const F=W.clone().sub(E).normalize(),d=J('f31'+s).clone().sub(W).normalize(),wa=F.angleTo(d)*R;if(wa>75)hit('wrist',wa,s+'@'+u.toFixed(2),t);
   const kn=new V(1,0,0).applyQuaternion(Qt('thigh'+s)),H2=st.P['hand'+s];const r=B.rs[s];if(r>1.002)hit('reach',(r-1)*.52,s+'@'+u.toFixed(2),t);
   const L=st.P['leg'+s];if(L.ankle){const m=new V(L.ankle[0]*(s==='L'?1:-1),L.ankle[1],L.ankle[2]).distanceTo(A);if(m>.004)hit('legreach',m,s+'@'+u.toFixed(2),t);}
   // hip behind the body
   const th=K.clone().sub(H).normalize().applyQuaternion(Qt('pelvis').clone().invert()),ext=Math.atan2(-th.z,-th.y)*R;if(ext>38&&ext<120)hit('hipback',ext,s+'@'+u.toFixed(2),t);
   // knee turned the wrong way: shin must fold behind the thigh, as the pelvis or the thigh sees it
   const la=J('toe'+s).clone().sub(A);la.y=0;const kd=K.clone().sub(H.clone().add(A).multiplyScalar(.5));kd.y=0;if(!mv.tm&&K.y>.3&&Math.abs(J('toe'+s).y-A.y)<.09&&fl['k'+s]<150&&kd.length()>.05&&la.length()>.05&&A.y<.12&&la.angleTo(kd)*R>75)hit('kneetoe',la.angleTo(kd)*R,s+'@'+u.toFixed(2),t);
   const ab=E.clone().sub(S).normalize().applyQuaternion(Qt('chest').clone().invert());if(ab.z<-.80)hit('shoulderback',-ab.z*100,s+'@'+u.toFixed(2),t);
  }
  flex.push(fl);
  // limbs through the body
  if(f%2===0){const C=CAP.map(c=>[c,...ends(c)]);for(const l of LIM){const[a,z]=ends(l),up=l[0][0]==='u',a1=up?a.clone().lerp(z,.45):a;for(const[c,x,y]of C){if(up&&/chest|neck|spine/.test(c[0]))continue;const g=l[2]+c[2]-seg(a1,z,x,y);if(g>.012)hit('body',g,l[1]+'>'+c[0]+'@'+u.toFixed(2),t);}}
   const HL=ends(LIM[1]),HR=ends(LIM[4]),FL=ends(LIM[0]),FR=ends(LIM[3]);const g1=.05-seg(...FL,...FR);if(g1>.012)hit('arms',g1,'arm>arm@'+u.toFixed(2),t);
   const g2=.085-seg(...ends(CAP.find(c=>c[0]==='shinL')),...ends(CAP.find(c=>c[0]==='shinR')));if(g2>.015)hit('legs',g2,'shin>shin@'+u.toFixed(2),t);
   // thin bars through the body
   for(const o of st.pg.children){const G=o.geometry;if(!G||G.type!=='CylinderGeometry'||!o.visible)continue;const r=G.parameters.radiusTop,len=o.scale.y;if(r>.03||r<.008||len<.5)continue;o.updateMatrix();const x=new V(0,-.5,0).applyMatrix4(o.matrix),y=new V(0,.5,0).applyMatrix4(o.matrix);for(const[c,a,z]of C){const g=r+c[2]*.92-seg(a,z,x,y);if(g>.02)hit('bar',g,'bar>'+c[0]+'@'+u.toFixed(2),t);}}
  }
 }
 // the cut back to the start
 let cut=0;const tk=mv.tk?new V(mv.tk[1][0]-mv.tk[0][0],0,mv.tk[1][1]-mv.tk[0][1]):new V();p0.forEach((x,i)=>cut=Math.max(cut,x.clone().sub(tk).distanceTo(first[i])));if(cut>.02&&!st.cut)hit('cut',cut,'loop',T);
 // a joint that bends and straightens again between two positions
 const K=mv.keys.length;for(const k in flex[0]){const seq=[];for(let i=0;i<K-1;i++){const a=[],z=[];us.forEach((u,j)=>{if(u>=i&&u<=i+1)a.push(flex[j][k]);});if(a.length<4)continue;const lo=Math.min(a[0],a[a.length-1]),hi=Math.max(a[0],a[a.length-1]);const ends=[];us.forEach((u,j)=>{if(Math.abs(u-i)<.02||Math.abs(u-i-1)<.02)ends.push(flex[j][k]);});const l=Math.min(lo,...ends),h=Math.max(hi,...ends),o=Math.max(l-Math.min(...a),Math.max(...a)-h);if(o>14)hit('wobble',o,k+'@'+i,0);}}
 // skin: floor and boxes, ten looks between positions
 B.skin=skin;const n2=K-1;for(let i=0;i<=n2*10;i++){const u=i/10;at(u,0);const c=B.cur;st.pg.updateMatrixWorld(true);
  const BX=st.pg.children.filter(o=>o.geometry&&o.visible&&(/Box|Sphere/.test(o.geometry.type)||(o.geometry.type==='CylinderGeometry'&&o.geometry.parameters.radiusTop>=.04))).map(o=>[o,o.matrixWorld.clone().invert(),o.geometry]);
  let lo=9,la='';const w=new V();for(let j=0;j<B.n;j++){const y=c[j*3+1],nm=N[B.A.ci[j*4]];if(y<lo){lo=y;la=nm;}
   if(/^(f\d|hand)/.test(nm))continue;for(const[o,m,G]of BX){w.set(c[j*3],y,c[j*3+2]);const wx=w.x,wy=w.y,wz=w.z,e=m.elements,x=e[0]*wx+e[4]*wy+e[8]*wz+e[12],Y=e[1]*wx+e[5]*wy+e[9]*wz+e[13],z=e[2]*wx+e[6]*wy+e[10]*wz+e[14];let g=0;const P=G.parameters;
     if(G.type==='BoxGeometry')g=Math.min(P.width/2-Math.abs(x),P.height/2-Math.abs(Y),P.depth/2-Math.abs(z));else if(G.type==='SphereGeometry')g=P.radius-Math.hypot(x,Y,z);else g=Math.min(P.radiusTop-Math.hypot(x,z),(.5-Math.abs(Y))*o.scale.y);
     if(g>.02)hit('prop',g,nm+'>'+G.type.slice(0,3)+'@'+u.toFixed(1),0);}}
  if(lo<-.012)hit('floor',-lo,la+'@'+u.toFixed(1),0);}
 rep.way=mv.way||0;return rep;};
window.AUDIT=true;window.READY=true;})();
