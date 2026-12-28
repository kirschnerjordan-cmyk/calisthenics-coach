/* Anatomical figure: a jointed skeleton moves a smooth skin cage, and every muscle is attached to that cage. */
(function(global){'use strict';
const T=()=>global.THREE;
const V=(x,y,z)=>new (T().Vector3)(x,y,z), Q=()=>new (T().Quaternion)();
const clamp=(v,a,b)=>v<a?a:v>b?b:v, ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);}, D2R=Math.PI/180;

async function unpack(B){
  const bin=atob(B.gz),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  const buf=await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const K={'<i2':Int16Array,'<u2':Uint16Array,'<u4':Uint32Array,u1:Uint8Array},o={};
  for(const k in B.arr){const a=B.arr[k];o[k]=new K[a[2]](buf,a[0],a[1]);}
  return o;
}

class Body{
  static async load(data){const b=new Body();await b.init(data);return b;}
  async init(B){
    const A=await unpack(B);this.A=A;this.names=B.names;this.par=B.par;this.ix={};B.names.forEach((n,i)=>this.ix[n]=i);
    this.groups=B.groups;this.rest=B.pos.map(p=>V(...p));this.nb=B.names.length;
    this.q=B.names.map(()=>Q());this.p=this.rest.map(v=>v.clone());
    const n=A.cv.length/3;this.n=n;const r=this.r=new Float32Array(n*3);for(let i=0;i<n*3;i++)r[i]=A.cv[i]/B.S;
    // neighbours
    const nb=Array.from({length:n},()=>new Set());for(let i=0;i<A.ct.length;i+=3){const a=A.ct[i],b=A.ct[i+1],c=A.ct[i+2];nb[a].add(b).add(c);nb[b].add(a).add(c);nb[c].add(a).add(b);}
    this.mush=new Float32Array(n);for(let i=0;i<n;i++)this.mush[i]=1-clamp((A.cend[i]/255-.05)/.6,0,1);
    const act=[];for(let i=0;i<n;i++)if(this.mush[i]>0)act.push(i);this.act=Uint32Array.from(act);
    const st=[0],li=[];for(const i of act){for(const j of nb[i])li.push(j);st.push(li.length);}this.st=Uint32Array.from(st);this.li=Uint32Array.from(li);
    this.cur=new Float32Array(n*3);this.tmp=new Float32Array(n*3);this.nor=new Float32Array(n*3);this.bq=new Float32Array(n*4);
    this.rn=new Float32Array(n*3);this.normals(r,this.rn);
    // rest-pose detail lost by smoothing, kept in local frames
    const s=Float32Array.from(r);this.smooth(s,14);this.sn=new Float32Array(n*3);this.normals(s,this.sn);this.dl=new Float32Array(n*3);for(let i=0;i<n*3;i++)this.dl[i]=r[i]-s[i];
    this.side={};
    for(const s of 'LR'){
      const g=k=>this.rest[this.ix[k+s]].clone();const o={S:g('uarm'),E:g('farm'),W:g('hand'),H:g('thigh'),K:g('shin'),A:g('foot'),T:g('toe')};
      o.l1=o.S.distanceTo(o.E);o.l2=o.E.distanceTo(o.W);o.t1=o.H.distanceTo(o.K);o.t2=o.K.distanceTo(o.A);
      const i1=g('f21'),l1=g('f51'),m1=g('f31');o.d0=m1.clone().sub(o.W).normalize();o.Lm=m1.distanceTo(o.W);
      let sd=i1.clone().sub(l1).normalize();let nn=o.d0.clone().cross(sd).normalize();
      const f1=g('f32').sub(m1).normalize(),f3=g('f33').sub(g('f32')).normalize();if(nn.dot(f3.sub(f1))<0)nn.negate();
      o.n0=nn;o.s0=sd;
      // elbow and knee hinge axes from the natural bend at rest
      o.bend=o.E.clone().sub(o.S).cross(o.W.clone().sub(o.E)).normalize();
      o.knee=V(1,0,0);
      this.side[s]=o;
    }
    this.buildMesh(B);
    return this;
  }
  smooth(a,it){const {act,st,li,tmp}=this;for(let k=0;k<it;k++){for(let e=0;e<act.length;e++){let x=0,y=0,z=0;const s=st[e],t=st[e+1];for(let j=s;j<t;j++){const q=li[j]*3;x+=a[q];y+=a[q+1];z+=a[q+2];}const m=1/(t-s),i=act[e]*3;tmp[i]=.4*a[i]+.6*x*m;tmp[i+1]=.4*a[i+1]+.6*y*m;tmp[i+2]=.4*a[i+2]+.6*z*m;}
      for(let e=0;e<act.length;e++){const i=act[e]*3;a[i]=tmp[i];a[i+1]=tmp[i+1];a[i+2]=tmp[i+2];}}}
  normals(p,n){n.fill(0);const f=this.A.ct;for(let i=0;i<f.length;i+=3){const a=f[i]*3,b=f[i+1]*3,c=f[i+2]*3;const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const k of [a,b,c]){n[k]+=x;n[k+1]+=y;n[k+2]+=z;}}
    for(let i=0;i<n.length;i+=3){const l=1/(Math.hypot(n[i],n[i+1],n[i+2])||1);n[i]*=l;n[i+1]*=l;n[i+2]*=l;}}
  // ---- skeleton
  frame(y,z){const X=y.clone().cross(z).normalize(),Z=X.clone().cross(y).normalize();return new (T().Matrix4)().makeBasis(X,y.clone().normalize(),Z);}
  rot(y0,z0,y1,z1){const a=this.frame(y0,z0),b=this.frame(y1,z1);return Q().setFromRotationMatrix(b.multiply(a.transpose()));}
  place(k){const i=this.ix[k],p=this.par[i];this.p[i].copy(this.rest[i]).sub(this.rest[p]).applyQuaternion(this.q[p]).add(this.p[p]);return i;}
  pose(P){
    const q=this.q,p=this.p,ix=this.ix,ax=V(1,0,0),rx=a=>Q().setFromAxisAngle(ax,a*D2R);
    q[0].copy(rx(P.pitch||0));if(P.twist)q[0].multiply(Q().setFromAxisAngle(V(0,1,0),P.twist*D2R));if(P.roll)q[0].premultiply(Q().setFromAxisAngle(V(0,0,1),P.roll*D2R));if(P.yaw)q[0].premultiply(Q().setFromAxisAngle(V(0,1,0),P.yaw*D2R));p[0].set(...P.root);
    const sp=P.spine||[0,0,0,0,0];['spine1','spine2','chest','neck','head'].forEach((k,j)=>{const i=this.place(k);q[i].copy(q[this.par[i]]).multiply(rx(sp[j]));if(P.spine_tw&&j<3)q[i].multiply(Q().setFromAxisAngle(V(0,1,0),P.spine_tw/3*D2R));if(P.spine_side&&j<3)q[i].multiply(Q().setFromAxisAngle(V(0,0,1),P.spine_side/3*D2R));if(P.tilt&&j>2)q[i].multiply(Q().setFromAxisAngle(V(0,0,1),-P.tilt*.5*D2R));});
    for(const s of 'LR'){this.arm(s,P);this.leg(s,P);}
  }
  // how far a hand (as seen from its forearm) is turned about the length of the forearm, in degrees
  twist1(s,r){const o=this.side[s],a=o.W.clone().sub(o.E).normalize();let v=a.x*r[0]+a.y*r[1]+a.z*r[2],w=r[3];if(w<0){v=-v;w=-w;}return 2*Math.atan2(v,w)/D2R;}
  arm(s,P){
    const o=this.side[s],sg=s==='L'?1:-1,q=this.q,p=this.p,ix=this.ix,H=P['hand'+s]||P.hand,c=ix.chest;
    const mir=a=>V(a[0]*sg,a[1],a[2]);
    const d=mir(H.d).normalize();let n=mir(H.n);n.sub(d.clone().multiplyScalar(n.dot(d))).normalize();
    const hq=Q().setFromRotationMatrix(new (T().Matrix4)().makeBasis(d,n,d.clone().cross(n)).multiply(new (T().Matrix4)().makeBasis(o.d0,o.n0,o.d0.clone().cross(o.n0)).transpose()));
    if(H.J)hq.set(...H.J.hq).normalize();
    const W=mir(H.p);if(H.off!==0){W.addScaledVector(d,-o.Lm*(H.along??.96)).addScaledVector(n,-(H.gap??.03));}
    const pole=mir(H.pole||[.3,-1,-.3]).normalize();if(H.loc)pole.applyQuaternion(q[c]);
    const cl=ix['clav'+s];this.place('clav'+s);
    let el=0,pr=0;const sh=P.sh||{},W0=W.clone();let S,E,ud,bn;
    // J: this arm as joint angles (upper arm seen from the chest, elbow bend, hand seen from the forearm). way 1 swings the arm by its joints, way 0 keeps the hand on its path and only takes the elbow plane.
    const J=H.J,jq=J&&q[c].clone().multiply(Q().set(...J.ua).normalize()),jh=J&&o.bend.clone().applyQuaternion(jq),jd=J&&o.E.clone().sub(o.S).normalize().applyQuaternion(jq);
    for(let k=0;k<4;k++){
      // elevation (about front axis) and protraction (about vertical axis) of the collarbone and shoulder blade
      const e=Q().setFromAxisAngle(V(0,0,1),sg*(el+(sh.el||0))*D2R),y=Q().setFromAxisAngle(V(0,1,0),-sg*(pr+(sh.pro||0))*D2R);
      q[cl].copy(q[c]).multiply(y).multiply(e);
      S=o.S.clone().sub(this.rest[cl]).applyQuaternion(q[cl]).add(p[cl]);
      W.copy(W0);if(J&&J.way){const fd=jd.clone().applyAxisAngle(jh,J.fl*D2R),F=S.clone().addScaledVector(jd,o.l1).addScaledVector(fd,o.l2);W.lerpVectors(W0,F,J.way);}
      if(H.sf)W.add(V(...H.sf)); // steps aside so what the hand holds rests on the body
      const w=W.clone().sub(S);let L=w.length();const mx=(o.l1+o.l2)*.9985;this.reach=L/(o.l1+o.l2);const LL=Math.min(L,mx);w.divideScalar(L);
      const a=(o.l1*o.l1-o.l2*o.l2+LL*LL)/(2*LL),h=Math.sqrt(Math.max(0,o.l1*o.l1-a*a));
      const po=(J?w.clone().cross(jh):pole.clone().sub(w.clone().multiplyScalar(pole.dot(w)))).normalize();
      E=S.clone().addScaledVector(w,a).addScaledVector(po,h);
      ud=E.clone().sub(S).normalize();bn=po.clone().cross(w).normalize(); // hinge axis
      const lo=ud.clone().applyQuaternion(q[c].clone().invert());
      const ele=Math.acos(clamp(-lo.y,-1,1))/D2R;
      const nel=30*ss(35,175,ele),npr=clamp(lo.z*16,-14,16)*ss(10,60,ele);el+=(nel-el)*.7;pr+=(npr-pr)*.7;
    }
    this.S=S;(this.Ss||(this.Ss={}))[s]=S.clone();(this.Ws||(this.Ws={}))[s]=W.clone();(this.rs||(this.rs={}))[s]=this.reach;
    const wr=W.clone().sub(E);const fd=wr.clone().normalize();if(H.free&&!J){const d2=fd,n2=mir(H.n);n2.sub(d2.clone().multiplyScalar(n2.dot(d2))).normalize();hq.setFromRotationMatrix(new (T().Matrix4)().makeBasis(d2,n2,d2.clone().cross(n2)).multiply(new (T().Matrix4)().makeBasis(o.d0,o.n0,o.d0.clone().cross(o.n0)).transpose()));}
    // the elbow hinges about the line through both sides of it; upper arm × forearm points along it
    const hinge=bn.clone();
    const u=ix['uarm'+s],f=ix['farm'+s],ft=ix['farmT'+s],h=ix['hand'+s],sl=ix['shl'+s],ua=ix['uarmA'+s];
    q[u].copy(this.rot(o.E.clone().sub(o.S).normalize(),o.bend,ud,hinge));p[u].copy(S);
    const sw=Q().setFromUnitVectors(o.E.clone().sub(o.S).normalize().applyQuaternion(q[cl]),ud).multiply(q[cl]);
    q[ua].copy(sw).slerp(q[u],.5);p[ua].copy(S);
    this.place('shl'+s);q[sl].copy(q[cl]).slerp(sw,.3);
    q[f].copy(this.rot(o.W.clone().sub(o.E).normalize(),o.bend,fd,hinge));p[f].copy(E);
    if(J&&J.way){const F=q[f].clone().multiply(Q().set(...J.hr).normalize());hq.slerp(F,J.way);}
    (this.Js||(this.Js={}))[s]={ua:q[c].clone().invert().multiply(q[u]).toArray(),fl:ud.angleTo(fd)/D2R,hr:q[f].clone().invert().multiply(hq).toArray(),hq:hq.toArray()};
    q[h].copy(hq);p[h].copy(E).addScaledVector(fd,o.l2);
    // forearm twist follows the hand
    const rel=q[f].clone().invert().multiply(hq),a0=o.W.clone().sub(o.E).normalize(),pj=a0.dot(V(rel.x,rel.y,rel.z));
    const tw=Q().set(a0.x*pj,a0.y*pj,a0.z*pj,rel.w).normalize();if(tw.w<0)tw.set(-tw.x,-tw.y,-tw.z,-tw.w);
    const ta=2*Math.atan2(a0.x*tw.x+a0.y*tw.y+a0.z*tw.z,tw.w)/D2R;this.Js[s].tw=ta;{const k=ta*(1-ss(140,180,Math.abs(ta)))*D2R/2;tw.set(a0.x*Math.sin(k),a0.y*Math.sin(k),a0.z*Math.sin(k),Math.cos(k));} // never flips over at half a turn
    q[ft].copy(q[f]).multiply(Q().slerp(tw,.62));p[ft].copy(E);
    const base=Q().slerp(tw,.3);q[f].multiply(base);
    this.twist=2*Math.acos(clamp(tw.w,-1,1))/D2R;
    // fingers
    const cu=H.curl||[0,0,0],sp=H.spread||0;
    const axis=o.d0.clone().cross(o.n0).normalize();
    for(let g=2;g<=5;g++)for(let j=1;j<=3;j++){const k='f'+g+j+s,i=this.place(k);q[i].copy(q[this.par[i]]).multiply(Q().setFromAxisAngle(axis,cu[j-1]*D2R*(g===5&&j===1?1.03:1)));}
    // thumb: aimed directly, in hand axes (fingers, palm, index side)
    const tb=H.thumb;let sx=o.d0.clone().cross(o.n0).normalize();if(sx.dot(o.s0)<0)sx.negate();
    for(let j=1;j<=3;j++){const k='f1'+j+s,i=this.place(k);if(!tb){q[i].copy(q[this.par[i]]);continue;}
      const a=this.rest[i],b=j<3?this.rest[i+1]:a.clone().multiplyScalar(2).sub(this.rest[i-1]);const r0=b.clone().sub(a).normalize(),t=tb[j-1],r1=o.d0.clone().multiplyScalar(t[0]).addScaledVector(o.n0,t[1]).addScaledVector(sx,t[2]).normalize();
      q[i].copy(hq).multiply(Q().setFromUnitVectors(r0,r1));}
  }
  leg(s,P){
    const o=this.side[s],sg=s==='L'?1:-1,q=this.q,p=this.p,ix=this.ix,L=(P['leg'+s]||P.leg);
    const t=ix['thigh'+s],k=ix['shin'+s],f=ix['foot'+s],e=ix['toe'+s];this.place('thigh'+s);
    const rx=a=>Q().setFromAxisAngle(V(1,0,0),a*D2R);
    if(L.ankle){ // planted foot: solve hip and knee
      const A=V(L.ankle[0]*sg,L.ankle[1],L.ankle[2]),w=A.clone().sub(p[t]);const D=Math.min(w.length(),(o.t1+o.t2)*.9985);w.normalize();
      const a=(o.t1*o.t1-o.t2*o.t2+D*D)/(2*D),h=Math.sqrt(Math.max(0,o.t1*o.t1-a*a));const pole=V((L.pole?L.pole[0]:.25)*sg,L.pole?L.pole[1]:0,L.pole?L.pole[2]:1);
      const po=pole.sub(w.clone().multiplyScalar(pole.dot(w))).normalize();const K=p[t].clone().addScaledVector(w,a).addScaledVector(po,h);
      const td=K.clone().sub(p[t]).normalize(),sd=A.clone().sub(K).normalize();const hx=po.clone().cross(w).negate().normalize(); // lateral axis (+x)
      const hz=v=>v;const r0=o.K.clone().sub(o.H).normalize(),r1=o.A.clone().sub(o.K).normalize();
      if(hx.dot(V(1,0,0).applyQuaternion(q[0]))<0)hx.negate();
      q[t].copy(this.rot(r0,V(1,0,0),td,hx));q[k].copy(this.rot(r1,V(1,0,0),sd,hx));p[k].copy(K);p[f].copy(K).addScaledVector(sd,o.t2);
      q[f].copy(rx(L.foot||0));if(P.roll||P.yaw){q[f].premultiply(Q().setFromAxisAngle(V(0,0,1),(L.froll||0)*D2R)).premultiply(Q().setFromAxisAngle(V(0,1,0),(P.yaw||0)*D2R));}if(L.out)q[f].premultiply(Q().setFromAxisAngle(V(0,1,0),sg*L.out*D2R));
    }else{
      const ad=Q().setFromAxisAngle(V(0,0,1),sg*(L.add??-4)*D2R);
      q[t].copy(q[0]).multiply(rx(-L.hip)).multiply(ad);if(L.turn){ // opens the knee while the foot stays where it is (clamshell)
        const u=o.K.clone().sub(o.H).applyQuaternion(q[t]).add(o.A.clone().sub(o.K).applyQuaternion(q[t].clone().multiply(rx(L.knee)))).normalize();q[t].premultiply(Q().setFromAxisAngle(u,-sg*L.turn*D2R));}
      this.place('shin'+s);q[k].copy(q[t]).multiply(rx(L.knee));this.place('foot'+s);q[f].copy(q[k]).multiply(rx(L.foot||0));
    }
    this.place('toe'+s);q[e].copy(q[f]).multiply(rx(L.toe||0));
  }
  // ---- deform
  skin(){
    const {A,r,cur,bq,nor,n,mush,tmp}=this,q=this.q,p=this.p,R=this.rest;
    const mats=q.map((Qx,i)=>{const x=Qx.x,y=Qx.y,z=Qx.z,w=Qx.w;const m=[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)];const a=R[i],b=p[i];m.push(b.x-(m[0]*a.x+m[1]*a.y+m[2]*a.z),b.y-(m[3]*a.x+m[4]*a.y+m[5]*a.z),b.z-(m[6]*a.x+m[7]*a.y+m[8]*a.z));return m;});
    const ci=A.ci,cw=A.cw;
    for(let i=0;i<n;i++){const x=r[i*3],y=r[i*3+1],z=r[i*3+2];let X=0,Y=0,Z=0,W=0,qx=0,qy=0,qz=0,qw=0;const q0=q[ci[i*4]];
      for(let k=0;k<4;k++){const w=cw[i*4+k];if(!w)continue;const b=ci[i*4+k],m=mats[b],g=q[b];W+=w;X+=w*(m[0]*x+m[1]*y+m[2]*z+m[9]);Y+=w*(m[3]*x+m[4]*y+m[5]*z+m[10]);Z+=w*(m[6]*x+m[7]*y+m[8]*z+m[11]);const s=(g.x*q0.x+g.y*q0.y+g.z*q0.z+g.w*q0.w)<0?-w:w;qx+=s*g.x;qy+=s*g.y;qz+=s*g.z;qw+=s*g.w;}
      cur[i*3]=X/W;cur[i*3+1]=Y/W;cur[i*3+2]=Z/W;const l=1/Math.hypot(qx,qy,qz,qw);bq[i*4]=qx*l;bq[i*4+1]=qy*l;bq[i*4+2]=qz*l;bq[i*4+3]=qw*l;}
    // smooth the joints, then put the shape detail back
    const lbs=this.lbs||(this.lbs=new Float32Array(n*3));lbs.set(cur);this.smooth(cur,14);this.normals(cur,nor);
    this.align(this.sn,nor);const dl=this.dl,o=[0,0,0];
    for(const i of this.act){this.qr(i,dl[i*3],dl[i*3+1],dl[i*3+2],o);const m=mush[i];for(let k=0;k<3;k++)cur[i*3+k]=lbs[i*3+k]*(1-m)+(cur[i*3+k]+o[k])*m;}
    this.normals(cur,nor);this.align(this.rn,nor);
    const t=this.texd;for(let i=0;i<n;i++){t[i*8]=cur[i*3];t[i*8+1]=cur[i*3+1];t[i*8+2]=cur[i*3+2];t[i*8+4]=bq[i*4];t[i*8+5]=bq[i*4+1];t[i*8+6]=bq[i*4+2];t[i*8+7]=bq[i*4+3];}
    this.tex.needsUpdate=true;
  }
  qr(i,x,y,z,o){const q=this.bq,a=q[i*4],b=q[i*4+1],c=q[i*4+2],w=q[i*4+3];const tx=2*(b*z-c*y),ty=2*(c*x-a*z),tz=2*(a*y-b*x);o[0]=x+w*tx+b*tz-c*ty;o[1]=y+w*ty+c*tx-a*tz;o[2]=z+w*tz+a*ty-b*tx;}
  align(n0,n1){const q=this.bq,o=[0,0,0];for(let i=0;i<this.n;i++){this.qr(i,n0[i*3],n0[i*3+1],n0[i*3+2],o);const x=n1[i*3],y=n1[i*3+1],z=n1[i*3+2];let w=1+o[0]*x+o[1]*y+o[2]*z;if(w<.05)continue;let a=o[1]*z-o[2]*y,b=o[2]*x-o[0]*z,c=o[0]*y-o[1]*x;const l=1/Math.hypot(a,b,c,w);a*=l;b*=l;c*=l;w*=l;const k=i*4,A=q[k],B=q[k+1],C=q[k+2],W=q[k+3];q[k]=w*A+a*W+b*C-c*B;q[k+1]=w*B-a*C+b*W+c*A;q[k+2]=w*C+a*B-b*A+c*W;q[k+3]=w*W-a*A-b*B-c*C;}}
  // ---- mesh
  buildMesh(B){
    const TH=T(),A=this.A,n=this.n,S=B.S;const tw=256,th=Math.ceil(n*2/tw);this.texd=new Float32Array(tw*th*4);this.tex=new TH.DataTexture(this.texd,tw,th,TH.RGBAFormat,TH.FloatType);
    const nd=A.dv.length/3,N=nd+n;const pos=new Float32Array(N*3),idx=new Float32Array(N*3),wt=new Float32Array(N*3),g=new Float32Array(N),ao=new Float32Array(N);
    const o1=[],r=this.r,ix=new Uint32Array(A.dt.length+A.ct.length);
    for(let i=0;i<nd;i++){let s=0;for(let k=0;k<3;k++){pos[i*3+k]=A.dv[i*3+k]/S;idx[i*3+k]=A.di[i*3+k];wt[i*3+k]=A.dw[i*3+k];s+=wt[i*3+k];}for(let k=0;k<3;k++)wt[i*3+k]/=s;g[i]=A.dg[i];ao[i]=A.dao[i]/255;}
    const sk=B.groups.indexOf('skin');
    for(let i=0;i<n;i++){const j=nd+i,e=ss(.35,.75,A.cend[i]/255);for(let k=0;k<3;k++)pos[j*3+k]=r[i*3+k]-this.rn[i*3+k]*.014*(1-e);idx[j*3]=idx[j*3+1]=idx[j*3+2]=i;wt[j*3]=1;g[j]=e>.5?sk:A.cg[i];ao[j]=e>.5?A.cao[i]/255:.45;}
    ix.set(A.dt);for(let i=0;i<A.ct.length;i++)ix[A.dt.length+i]=A.ct[i]+nd;
    const G=new TH.BufferGeometry();G.setAttribute('position',new TH.BufferAttribute(pos,3));G.setIndex(new TH.BufferAttribute(ix,1));G.computeVertexNormals();
    G.setAttribute('aI',new TH.BufferAttribute(idx,3));G.setAttribute('aW',new TH.BufferAttribute(wt,3));G.setAttribute('aG',new TH.BufferAttribute(g,1));G.setAttribute('aO',new TH.BufferAttribute(ao,1));
    this.rtex=new TH.DataTexture(new Float32Array(tw*th*4),tw,th,TH.RGBAFormat,TH.FloatType);for(let i=0;i<n;i++)for(let k=0;k<3;k++)this.rtex.image.data[i*4+k]=r[i*3+k];this.rtex.needsUpdate=true;
    const ng=B.groups.length;this.U={uT:{value:this.tex},uR:{value:this.rtex},uAct:{value:new Float32Array(ng)},uCol:{value:B.groups.map(k=>new TH.Color(COL[k]||COL.muscle))},uPlain:{value:0},uOff:{value:new Float32Array(ng)},uBulge:{value:new Float32Array(ng)}};
    const head=`attribute vec3 aI;attribute vec3 aW;attribute float aG;attribute float aO;uniform sampler2D uT;uniform sampler2D uR;uniform float uBulge[${ng}];varying float vO;flat varying int vG;varying float vX;
vec3 qr(vec4 q,vec3 v){vec3 t=2.*cross(q.xyz,v);return v+q.w*t+cross(q.xyz,t);}
vec4 tx(sampler2D s,int i){return texelFetch(s,ivec2(i%256,i/256),0);}
void bodyPose(in vec3 P,in vec3 N,out vec3 p,out vec3 n){p=vec3(0.);n=vec3(0.);P+=N*uBulge[int(aG+.5)]*aO;for(int k=0;k<3;k++){float w=aW[k];if(w<=0.)continue;int i=int(aI[k]+.5);vec3 c=tx(uT,i*2).xyz;vec4 q=tx(uT,i*2+1);vec3 r=tx(uR,i).xyz;p+=w*(c+qr(q,P-r));n+=w*qr(q,N);}}
`;
    const patch=(sh,lit)=>{Object.assign(sh.uniforms,this.U);sh.vertexShader=head+sh.vertexShader.replace('#include <beginnormal_vertex>','vec3 bP,bN;bodyPose(position,normal,bP,bN);vec3 objectNormal=bN;vO=aO;vG=int(aG+.5);vX=position.x;').replace('#include <begin_vertex>',lit?'vec3 transformed=bP;':'vec3 bP,bN;bodyPose(position,normal,bP,bN);vec3 transformed=bP;vO=aO;vG=0;');
      if(lit)sh.fragmentShader=`uniform float uAct[${ng}];uniform vec3 uCol[${ng}];uniform float uPlain;uniform float uOff[${ng}];varying float vO;flat varying int vG;varying float vX;\n`+sh.fragmentShader.replace('#include <color_fragment>',`
 float act=uAct[vG]*(1.-uOff[vG]*step(vX,0.));float isM=vG>2?1.:0.;vec3 base=uCol[vG];
 vec3 hot=mix(vec3(1.,.42,.20),mix(vec3(.90,.07,.03),vec3(.36,.0,.012),smoothstep(.72,1.,act)),smoothstep(.28,.74,act));float hm=smoothstep(.05,.22,act)*isM;base=mix(base,hot,hm);
 float cav=mix(.30,1.,smoothstep(.12,.72,vO));diffuseColor.rgb=base*cav;`).replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=hot*hm*.16*cav;`);};
    const m=new TH.MeshPhysicalMaterial({roughness:.5,metalness:0,clearcoat:.18,clearcoatRoughness:.45});m.onBeforeCompile=s=>patch(s,true);
    const dm=new TH.MeshDepthMaterial({depthPacking:TH.RGBADepthPacking});dm.onBeforeCompile=s=>patch(s,false);
    this.mesh=new TH.Mesh(G,m);this.mesh.customDepthMaterial=dm;this.mesh.frustumCulled=false;this.mesh.castShadow=this.mesh.receiveShadow=true;
  }
  /** which half works: 'arm' or 'leg' switches the resting right side off */
  oneSide(k){const A=/^(fdelt|sdelt|rdelt|chest|serratus|lats|teres|biceps|triceps|forearm|grip|cuff)$/,L=/^(glutes|quads|hams|adductors|calves|tib)$/,o=this.U.uOff.value;this.groups.forEach((g,i)=>o[i]=(k==='arm'&&A.test(g))||(k==='leg'&&L.test(g))?1:0);}
  activate(m){const u=this.U.uAct.value;this.groups.forEach((g,i)=>{const k=FEED[g]||g;u[i]=m[k]||0;if(g==='lowtraps')u[i]=Math.max(u[i],m.rhomb||0);});}
}
/* colours follow the anatomical reference: each muscle group has its own soft tint */
const COL={none:'#8f8a84',skin:'#b9b3ab',bone:'#d6d0c5',muscle:'#a39c94'};
const FEED={teres:'lats',grip:'forearm'};
global.Anatomy={Body,COL,clamp,ss};
})(window);
