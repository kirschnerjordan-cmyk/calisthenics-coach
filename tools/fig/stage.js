/* The figure on screen: plays a move, lights the main muscles, draws the equipment. One 3D view is shared by the whole app. */
(function(g){'use strict';
const D=Math.PI/180,clamp=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);},ease=x=>x*x*x*(x*(6*x-15)+10);
const cubic=(p,q,r,s,t)=>{const m0=(r-p)/2,m1=(s-q)/2,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*q+(t3-2*t2+t)*m0+(-2*t3+3*t2)*r+(t3-t2)*m1;};
const cat=(a,b,c,d,t)=>typeof b==='number'?cubic(a??b,b,c??b,d??c??b,t):Array.isArray(b)?b.map((v,j)=>cat(a?.[j],v,c?.[j],d?.[j],t)):b&&typeof b==='object'?Object.fromEntries(Object.keys(b).map(k=>[k,cat(a?.[k],b[k],c?.[k],d?.[k],t)])):b;
// One-way moves (flips) run on seconds: smooth through every position, and never past one, so a planted foot stays planted.
const mono=(p,q,r,s,t,h0,h,h2)=>{const d=(r-q)/h,d0=(q-p)/h0,d1=(s-r)/h2,sl=(a,b,x,y)=>a*b<=0?0:(x+y)/(x/a+y/b),m0=h*sl(d0,d,h0,h),m1=h*sl(d,d1,h,h2),t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*q+(t3-2*t2+t)*m0+(-2*t3+3*t2)*r+(t3-t2)*m1;};
const cam=(a,b,c,d,t,h)=>typeof b==='number'?mono(a??b,b,c??b,d??c??b,t,...h):Array.isArray(b)?b.map((v,j)=>cam(a?.[j],v,c?.[j],d?.[j],t,h)):b&&typeof b==='object'?Object.fromEntries(Object.keys(b).map(k=>[k,cam(a?.[k],b[k],c?.[k],d?.[k],t,h)])):b;
class Stage{
 static async make(){const s=new Stage();const TH=g.THREE;
  s.r=new TH.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:!!g.SHOT});s.r.setPixelRatio(Math.min(2,g.devicePixelRatio||1));s.r.shadowMap.enabled=true;s.r.shadowMap.type=TH.PCFSoftShadowMap;s.r.toneMapping=TH.ACESFilmicToneMapping;s.r.toneMappingExposure=1.1;
  s.sc=new TH.Scene();s.cam=new TH.PerspectiveCamera(27,1,.1,60);
  s.sc.add(new TH.HemisphereLight(0xe8ecff,0x4a4350,1.25));
  const k=s.key=new TH.DirectionalLight(0xfff1e2,2.9);k.castShadow=true;k.shadow.mapSize.set(1536,1536);k.shadow.bias=-.0006;k.shadow.normalBias=.012;k.shadow.radius=4;s.sc.add(k,k.target);
  s.rim=new TH.DirectionalLight(0x9fc4ff,2.0);s.sc.add(s.rim,s.rim.target);s.fill=new TH.DirectionalLight(0xffffff,.8);s.sc.add(s.fill,s.fill.target);
  s.body=await g.Anatomy.Body.load(g.BODY);s.sc.add(s.body.mesh);
  const f=s.floor=new TH.Mesh(new TH.CircleGeometry(2.4,64),new TH.ShadowMaterial({opacity:.36}));f.rotation.x=-Math.PI/2;f.receiveShadow=true;s.sc.add(f);
  s.az=1;s.elv=.1;s.zoom=1;s.bb=[[-.5,0,-.5],[.5,1.8,.5]];s.pg=new TH.Group();s.dyn=[];s.sc.add(s.pg);return s;}
 resize(w,h){this.r.setSize(w,h,false);this.cam.aspect=w/h;this.cam.updateProjectionMatrix();}
 /** mv: a finished move. m: muscle effort per phase, main muscles only. */
 set(mv,phases){this.mv=mv;this.ph=phases;this.az=mv.az;this.elv=mv.el??.09;this.zoom=1;this.bb=mv.bb;this.t=0;this.body.oneSide(mv.one);this.props(mv.props);}
 /** u runs along the key positions, 0 to n-1 */
 at(u,breath=0){const K=this.mv.keys,n=K.length-1;u=clamp(u,0,n);const i=Math.min(Math.max(0,n-1),Math.floor(u)),t=u-i;
  const T=this.mv.tm,h=(j,k)=>Math.max(.05,T[Math.min(n,k)]-T[Math.max(0,j)]),e=K[Math.min(n,i+1)];
  const P=T?cam(K[Math.max(0,i-1)],K[i],e,K[Math.min(n,i+2)],t,[h(i-1,i),h(i,i+1),h(i+1,i+2)]):n?cat(K[Math.max(0,i-1)],K[i],K[i+1],K[Math.min(n,i+2)],t):JSON.parse(JSON.stringify(K[0]));
  if(P.arm){const a=K[i].arm,b=K[Math.min(n,i+1)].arm;P.arm.r=Math.min(.985,Math.max(Math.min(a.r,b.r),Math.min(Math.max(a.r,b.r),P.arm.r)));}
  if(T){this.s=(T[i]+(T[Math.min(n,i+1)]-T[i])*t)/T[n];if(!e.ct||!K[i].ct||e.ct[0]!==K[i].ct[0])delete P.ct;for(const s of['handL','handR'])if(!K[i][s].xr||!e[s].xr)delete P[s].xr;}
  if(breath){P.spine[2]-=breath*.9;if(P.sh)P.sh.el+=breath*.9;}
  g.settle(this.body,P);this.body.skin();this.P=P;
  const F=this.mv.ph,f=F[i]+((F[i+1]??F[i])-F[i])*t,N=this.ph.length;this.f=f;const lo=clamp(Math.floor(f),0,N-1),hi=clamp(lo+1,0,N-1),w=clamp(f-lo,0,1),a=this.ph[lo].m,b=this.ph[hi].m,m={};
  const pre=f<0?1+.75*f:1;for(const k of new Set([...Object.keys(a),...Object.keys(b)]))m[k]=((a[k]||0)*(1-w)+(b[k]||0)*w)*pre;
  this.m=m;this.body.activate(m);const B=this.body.U.uBulge.value;this.body.groups.forEach((gr,j)=>B[j]=j>2?.0045*(m[gr]||0):0);
  for(const d of this.dyn)d();}
 /** seconds for a full cycle, and where the move is at second t */
 get total(){if(this.mv.tm)return .5+this.mv.tm[this.mv.keys.length-1]+.9;const n=this.mv.keys.length-1,s=Math.max(1,Math.min(n,3)*.72);return this.mv.hold?(this.mv.still?4:1.2*s+3.4+1.1*s+.5):.4+1.15*s+.45+1.7*s;}
 where(t){const n=this.mv.keys.length-1,s=Math.max(1,Math.min(n,3)*.72);t=((t%this.total)+this.total)%this.total;
  if(this.mv.tm){const T=this.mv.tm;t-=.5;if(t<=0)return[0,0];if(t>=T[n])return[n,0];let i=0;while(T[i+1]<=t)i++;return[i+(t-T[i])/(T[i+1]-T[i]),0];}
  if(this.mv.still)return[n*(.5-.5*Math.cos(t/4*Math.PI*2)),0];
  if(this.mv.hold){if(t<.5)return[0,0];t-=.5;if(t<1.2*s)return[ease(t/(1.2*s))*n,0];t-=1.2*s;if(t<3.4)return[n,Math.sin(t/3.4*Math.PI*2)];t-=3.4;return[(1-ease(clamp(t/(1.1*s),0,1)))*n,0];}
  const up=this.mv.slow?1.9*s:1.15*s,dn=this.mv.slow?1.0*s:1.7*s;if(t<.4)return[0,0];t-=.4;if(t<up)return[ease(t/up)*n,0];t-=up;if(t<.45)return[n,0];t-=.45;return[(1-ease(clamp(t/dn,0,1)))*n,0];}
 render(){const c=this.cam,[a,b]=this.bb,tk=this.mv&&this.mv.tk,mx=k=>tk?tk[0][k]+(tk[1][k]-tk[0][k])*(this.s||0):0,cx=(a[0]+b[0])/2+mx(0),cy=(a[1]+b[1])/2,cz=(a[2]+b[2])/2+mx(1),sn=Math.sin(this.az),cs=Math.cos(this.az),ce=Math.cos(this.elv),se=Math.sin(this.elv);
  const X=(b[0]-a[0])/2,Y=(b[1]-a[1])/2,Z=(b[2]-a[2])/2;const hw=Math.abs(cs)*X+Math.abs(sn)*Z,dp=Math.abs(sn)*X+Math.abs(cs)*Z,hh=Y*ce+dp*Math.abs(se);
  const tn=Math.tan(13.5*D);const d=(Math.max(hh/tn,hw/(tn*c.aspect))*1.13+dp*.8)/this.zoom;
  c.position.set(cx+sn*ce*d,cy+se*d,cz+cs*ce*d);c.lookAt(cx,cy,cz);
  this.floor.position.set(tk?cx:0,0,tk?cz:0);const R=Math.max(1.2,X,Y,Z)*1.35,sc=this.key.shadow.camera;sc.left=sc.bottom=-R;sc.right=sc.top=R;sc.near=.5;sc.far=12;sc.updateProjectionMatrix();
  const p=(l,q,h,r)=>{l.position.set(cx+Math.sin(this.az+q)*r,cy+h,cz+Math.cos(this.az+q)*r);l.target.position.set(cx,cy,cz);};p(this.key,-.75,3,3.4);p(this.rim,2.7,1.8,3);p(this.fill,.9,.3,3);
  for(const o of this.pg.children)if(o.userData.fade){const v=o.userData.fade===2?ss(.0,.5,-o.position.z*0+Math.cos(this.az)*Math.sign(o.position.z-cz||1)):ss(.5,.9,o.userData.side*sn);o.material.opacity=(o.userData.base||1)*(1-.92*v);o.material.transparent=true;o.castShadow=v<.5;}
  this.r.render(this.sc,c);}
 props(list){const TH=g.THREE;this.sc.remove(this.pg);this.pg.traverse(o=>{if(o.geometry)o.geometry.dispose();});const G=this.pg=new TH.Group();this.sc.add(G);this.dyn=[];const B=this.body;
  const std=(c,r,m,o)=>new TH.MeshStandardMaterial({color:c,roughness:r,metalness:m,...o});const st=std(0x4a5260,.38,.7),ch=std(0xb4bcc7,.25,.85),dk=std(0x23272e,.8,.1),pad=std(0x2c313a,.7,.05),wood=std(0x8a6a4a,.7,0),blue=std(0x3da0ff,.5,.1);
  const add=(o,f)=>{o.castShadow=o.receiveShadow=true;if(f){o.material=o.material.clone();Object.assign(o.userData,f);}G.add(o);return o;};
  const up=new TH.Vector3(0,1,0),cyl=(r,m)=>new TH.Mesh(new TH.CylinderGeometry(r,r,1,22),m),span=(o,A,Z)=>{o.position.copy(A).add(Z).multiplyScalar(.5);const d=Z.clone().sub(A),l=d.length();o.scale.set(1,l,1);o.quaternion.setFromUnitVectors(up,d.divideScalar(l||1));};
  const V=(x,y,z)=>new TH.Vector3(x,y,z),cy=(a,b,r,m,f)=>{const o=cyl(r,m);span(o,V(...a),V(...b));return add(o,f);},box=(x,y,z,X,Y,Z,m,f)=>{const o=new TH.Mesh(new TH.BoxGeometry(X,Y,Z),m);o.position.set(x,y,z);return add(o,f);};
  const hand=s=>{const p=B.p[B.ix['f31'+s]],w=B.p[B.ix['hand'+s]];return p.clone().lerp(w,.25);};
  for(const [k,...a] of list||[]){
   if(k==='bar'){const[y,w]=a;cy([-w,y,0],[w,y,0],.015,ch);for(const s of[-1,1]){const f={fade:1,side:s};cy([s*w,0,0],[s*w,y+.08,0],.026,st,f);cy([s*w,.02,-.42],[s*w,.02,.42],.026,st,f);}}
   if(k==='para'){const[y,x]=a;for(const s of[-1,1]){const f={fade:1,side:s};cy([s*x,y,-.42],[s*x,y,.42],.019,ch);for(const z of[-.38,.38])cy([s*x,0,z],[s*x,y,z],.022,st,f);cy([s*x,.02,-.48],[s*x,.02,.48],.022,st,f);}}
   if(k==='plet'){const[y,x]=a;for(const s of[-1,1]){cy([s*x,y,-.17],[s*x,y,.17],.018,wood);for(const z of[-.14,.14]){cy([s*x,.02,z],[s*x,y,z],.013,st);cy([s*x-.09,.012,z],[s*x+.09,.012,z],.012,st);}}}
   if(k==='pole')cy([0,0,0],[0,2.5,0],.028,ch);
   if(k==='post')cy([a[0],0,a[1]],[a[0],2.1,a[1]],.026,st);
   if(k==='wall')box(0,1.25,a[0]+.03,1.7,2.5,.06,std(0x5a6270,.95,0,{opacity:.55,transparent:true}),{fade:2,base:.55});
   if(k==='box')box(0,a[0]/2,(a[1]+a[2])/2,a[3]*2,a[0],a[2]-a[1],pad);
   if(k==='bench'){const[y,z0,z1,hw]=a;box(0,y-.035,(z0+z1)/2,hw*2,.07,z1-z0,pad);for(const z of[z0+.12,z1-.12])for(const s of[-1,1])cy([s*hw*.7,0,z],[s*hw*.7,y-.07,z],.018,st);}
   if(k==='wheel'){const w=cyl(.115,dk);const h=cyl(.014,ch);add(w);add(h);this.dyn.push(()=>{const l=hand('L'),r=hand('R'),m=l.clone().add(r).multiplyScalar(.5);m.y=.115;span(h,V(-.25,m.y,m.z),V(.25,m.y,m.z));span(w,V(-.03,m.y,m.z),V(.03,m.y,m.z));});}
   if(k==='db')for(const s of'LR'){const h=add(cyl(.014,ch)),p=[add(cyl(.045,dk)),add(cyl(.045,dk))];this.dyn.push(()=>{const c=hand(s),q=B.q[B.ix['hand'+s]],x=B.side[s].d0.clone().cross(B.side[s].n0).normalize().applyQuaternion(q);c.addScaledVector(B.side[s].n0.clone().applyQuaternion(q),.03);const e=t=>c.clone().addScaledVector(x,t);span(h,e(-.12),e(.12));span(p[0],e(-.13),e(-.07));span(p[1],e(.07),e(.13));});}
   if(k==='goblet'){const h=add(cyl(.016,ch)),p=[add(cyl(.055,dk)),add(cyl(.055,dk))];this.dyn.push(()=>{const m=hand('L').add(hand('R')).multiplyScalar(.5),e=y=>V(m.x,m.y+y,m.z);span(p[0],e(-.045),e(.03));span(h,e(-.17),e(-.045));span(p[1],e(-.245),e(-.17));});}
   if(k==='belt'){const c=[-1,1].map(()=>add(cyl(.006,ch))),pl=add(cyl(.13,dk)),hb=add(cyl(.02,ch));this.dyn.push(()=>{const p=B.p[0],q=B.q[0],w=(x,y,z)=>V(x,y,z).applyQuaternion(q).add(p);const lo=w(0,-.05,.12);lo.y-=.36;lo.z+=.03;c.forEach((o,i)=>span(o,w((i?1:-1)*.13,.02,.10),lo));const m=lo.clone();m.y-=.11;span(pl,m.clone().add(V(-.02,0,0)),m.clone().add(V(.02,0,0)));span(hb,m.clone().add(V(-.03,0,0)),m.clone().add(V(.03,0,0)));});}
   if(k==='cable'){const[y,z,hw=.32,pz]=a,Z=pz===undefined?z:pz;cy([0,0,Z],[0,y+.1,Z],.04,st);cy([-.35,.02,Z],[.35,.02,Z],.03,st);if(pz!==undefined)cy([0,y+.06,Z],[0,y+.06,z-.1],.03,st);const pu=add(cyl(.05,dk));span(pu,V(-.02,y,z-.06),V(.02,y,z-.06));const l=add(cyl(.004,ch)),b=add(cyl(.014,ch));this.dyn.push(()=>{const L=hand('L'),R=hand('R'),m=L.clone().add(R).multiplyScalar(.5);const q=B.q[B.ix.handL],n=B.side.L.n0.clone().applyQuaternion(q);n.x=0;m.addScaledVector(n,.03);const w=Math.max(hw,Math.abs(L.x-R.x)/2+.09);span(b,V(-w,m.y,m.z),V(w,m.y,m.z));span(l,m,V(0,y,z-.06));});}
   // gym equipment
   const palm=s=>{const c=hand(s),q=B.q[B.ix['hand'+s]];return c.addScaledVector(B.side[s].n0.clone().applyQuaternion(q),.03);};
   if(k==='bb'){const[R=.225,half=1.08,gap=.66,np=2]=a,b=add(cyl(.014,ch)),sl=[0,1].map(()=>add(cyl(.024,ch))),pl=[];for(let i=0;i<np*2;i++)pl.push(add(cyl(i<2?R:R*.82,dk)));
    this.dyn.push(()=>{const L=palm('L'),Rr=palm('R'),m=L.clone().add(Rr).multiplyScalar(.5),ax=L.clone().sub(Rr);ax.z*=.0;if(ax.lengthSq()<1e-6)ax.set(1,0,0);ax.normalize();const e=t=>m.clone().addScaledVector(ax,t);span(b,e(-half),e(half));sl.forEach((o,i)=>{const s=i?1:-1;span(o,e(s*gap),e(s*half));});pl.forEach((o,i)=>{const s=i%2?1:-1,n=i>>1,t0=gap+.012+n*.05;span(o,e(s*t0),e(s*(t0+.042)));});});}
   if(k==='kb'){const bl=add(new TH.Mesh(new TH.SphereGeometry(.095,24,16),dk)),hd=add(new TH.Mesh(new TH.TorusGeometry(.055,.014,12,28),ch));this.dyn.push(()=>{const m=palm('L').add(palm('R')).multiplyScalar(.5),q=B.q[B.ix.handL],d=B.side.L.d0.clone().applyQuaternion(q);d.x=0;d.normalize();hd.position.copy(m).addScaledVector(d,.045);hd.quaternion.setFromUnitVectors(V(0,0,1),V(1,0,0));hd.rotateOnWorldAxis(V(1,0,0),Math.atan2(d.z,-d.y));bl.position.copy(m).addScaledVector(d,.17);});}
   if(k==='slab'){const[y0,z0,y1,z1,hw=.2,th=.07]=a,len=Math.hypot(y1-y0,z1-z0),o=new TH.Mesh(new TH.BoxGeometry(hw*2,th,len),pad);o.position.set(0,(y0+y1)/2,(z0+z1)/2);o.rotation.x=-Math.atan2(y1-y0,z1-z0);add(o);}
   if(k==='rod'){const[x0,y0,z0,x1,y1,z1,r=.02,both=1]=a;cy([x0,y0,z0],[x1,y1,z1],r,st);if(both&&(x0||x1))cy([-x0,y0,z0],[-x1,y1,z1],r,st);}
   if(k==='roller'){const[al,fr,py,pz]=a,o=add(cyl(.055,pad)),arm=py===undefined?null:[0,1].map(()=>add(cyl(.016,st)));this.dyn.push(()=>{const A=B.p[B.ix.footL],K=B.p[B.ix.shinL],d=A.clone().sub(K);d.x=0;d.normalize();const m=V(0,A.y,A.z).addScaledVector(d,-al).add(V(0,d.z,-d.y).multiplyScalar(fr));span(o,V(-.21,m.y,m.z),V(.21,m.y,m.z));if(arm)arm.forEach((c,i)=>{const x=(i?1:-1)*.235;span(c,V(x,m.y,m.z),V(x,py,pz));});});}
   if(k==='sled'){const[ny,nz]=a,o=add(new TH.Mesh(new TH.BoxGeometry(.62,.035,.46),st));this.dyn.push(()=>{const t=B.p[B.ix.toeL],f=B.p[B.ix.footL],n=V(0,ny,nz).normalize(),m=t.clone().add(f).multiplyScalar(.5);o.position.set(0,m.y,m.z).addScaledVector(n,.07);o.quaternion.setFromUnitVectors(up,n);});}
   if(k==='xcable'){const[y,x,z=0]=a;for(const s of'LR'){const sg=s==='L'?1:-1;cy([sg*x,0,z],[sg*x,Math.max(y,.3)+.1,z],.04,st,{fade:1,side:sg});cy([sg*x,.02,z-.3],[sg*x,.02,z+.3],.03,st,{fade:1,side:sg});const pu=add(cyl(.045,dk));span(pu,V(sg*x-.02*sg,y,z-.02),V(sg*x-.02*sg,y,z+.02));const l=add(cyl(.004,ch)),hd=add(cyl(.013,ch));this.dyn.push(()=>{const c=palm(s),q=B.q[B.ix['hand'+s]],axd=B.side[s].d0.clone().cross(B.side[s].n0).normalize().applyQuaternion(q);span(hd,c.clone().addScaledVector(axd,-.06),c.clone().addScaledVector(axd,.06));span(l,c,V(sg*(x-.05),y,z));});}}
   if(k==='pad'){const p=box(0,0,0,.5,.07,.42,pad),c=add(cyl(.03,st)),ar=add(new TH.Mesh(new TH.ConeGeometry(.035,.08,20),blue)),as=add(cyl(.011,blue));this.dyn.push(()=>{const l=B.p[B.ix.shinL],r=B.p[B.ix.shinR],y=Math.min(l.y,r.y)-.095,z=(l.z+r.z)/2-.06;p.position.set(0,y,z);span(c,V(0,0,z),V(0,y-.03,z));ar.position.set(.36,y+.16,z);span(as,V(.36,y-.06,z),V(.36,y+.12,z));});}
   if(k==='slider'){const o=['L','R'].map(()=>add(cyl(.09,dk)));this.dyn.push(()=>['L','R'].forEach((s,i)=>{const f=B.p[B.ix['foot'+s]];span(o[i],V(f.x,.002,f.z-.03),V(f.x,.016,f.z-.03));}));}
   if(k==='anchor'){const o=box(0,0,0,.52,.09,.12,pad);this.dyn.push(()=>{const f=B.p[B.ix.footL];o.position.set(0,f.y+.10,f.z+.07);});}
   if(k==='rings')for(const s of'LR'){const o=add(new TH.Mesh(new TH.TorusGeometry(.105,.014,14,40),wood)),l=add(cyl(.006,pad));this.dyn.push(()=>{const c=hand(s),q=B.q[B.ix['hand'+s]],x=B.side[s].d0.clone().cross(B.side[s].n0).normalize().applyQuaternion(q),n=B.side[s].n0.clone().applyQuaternion(q);c.addScaledVector(n,.03);const f=V(x.x,0,x.z).normalize();o.position.set(c.x,c.y+.105,c.z);o.quaternion.setFromRotationMatrix(new TH.Matrix4().makeBasis(f,up,f.clone().cross(up)));span(l,V(c.x,c.y+.21,c.z),V(c.x*.85+(c.x>0?.02:-.02),2.75,c.z));});}
   if(k==='blocks')for(const s of'LR'){const o=box(0,a[0]/2,0,.12,a[0],.2,wood);this.dyn.push(()=>{const c=hand(s);o.position.set(c.x,a[0]/2,c.z-.04);});}
   if(k==='towel'){const o=add(cyl(.013,std(0xd8d2c4,.9,0)));this.dyn.push(()=>{const h=hand('R');span(o,V(h.x,2.32,0),V(h.x,h.y-.12,h.z));});}
  }}
}
g.Stage=Stage;g.moveEase=ease;
})(window);
