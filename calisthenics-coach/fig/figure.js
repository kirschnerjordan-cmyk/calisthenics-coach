/* FlexIQ exercise figure. Skeleton, skin, movement and equipment. Built from tools/fig. */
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
  arm(s,P){
    const o=this.side[s],sg=s==='L'?1:-1,q=this.q,p=this.p,ix=this.ix,H=P['hand'+s]||P.hand,c=ix.chest;
    const mir=a=>V(a[0]*sg,a[1],a[2]);
    const d=mir(H.d).normalize();let n=mir(H.n);n.sub(d.clone().multiplyScalar(n.dot(d))).normalize();
    const hq=Q().setFromRotationMatrix(new (T().Matrix4)().makeBasis(d,n,d.clone().cross(n)).multiply(new (T().Matrix4)().makeBasis(o.d0,o.n0,o.d0.clone().cross(o.n0)).transpose()));
    const W=mir(H.p);if(H.off!==0){W.addScaledVector(d,-o.Lm*(H.along??.96)).addScaledVector(n,-(H.gap??.03));}
    const pole=mir(H.pole||[.3,-1,-.3]).normalize();if(H.loc)pole.applyQuaternion(q[c]);
    const cl=ix['clav'+s];this.place('clav'+s);
    let el=0,pr=0;const sh=P.sh||{};let S,E,ud,bn;
    for(let k=0;k<4;k++){
      // elevation (about front axis) and protraction (about vertical axis) of the collarbone and shoulder blade
      const e=Q().setFromAxisAngle(V(0,0,1),sg*(el+(sh.el||0))*D2R),y=Q().setFromAxisAngle(V(0,1,0),-sg*(pr+(sh.pro||0))*D2R);
      q[cl].copy(q[c]).multiply(y).multiply(e);
      S=o.S.clone().sub(this.rest[cl]).applyQuaternion(q[cl]).add(p[cl]);
      const w=W.clone().sub(S);let L=w.length();const mx=(o.l1+o.l2)*.9985;this.reach=L/(o.l1+o.l2);const LL=Math.min(L,mx);w.divideScalar(L);
      const a=(o.l1*o.l1-o.l2*o.l2+LL*LL)/(2*LL),h=Math.sqrt(Math.max(0,o.l1*o.l1-a*a));
      const po=pole.clone().sub(w.clone().multiplyScalar(pole.dot(w))).normalize();
      E=S.clone().addScaledVector(w,a).addScaledVector(po,h);
      ud=E.clone().sub(S).normalize();bn=po.clone().cross(w).normalize(); // hinge axis
      const lo=ud.clone().applyQuaternion(q[c].clone().invert());
      const ele=Math.acos(clamp(-lo.y,-1,1))/D2R;
      const nel=30*ss(35,175,ele),npr=clamp(lo.z*16,-14,16)*ss(10,60,ele);el+=(nel-el)*.7;pr+=(npr-pr)*.7;
    }
    this.S=S;(this.Ss||(this.Ss={}))[s]=S.clone();(this.Ws||(this.Ws={}))[s]=W.clone();(this.rs||(this.rs={}))[s]=this.reach;
    const wr=W.clone().sub(E);const fd=wr.clone().normalize();if(H.free){const d2=fd,n2=mir(H.n);n2.sub(d2.clone().multiplyScalar(n2.dot(d2))).normalize();hq.setFromRotationMatrix(new (T().Matrix4)().makeBasis(d2,n2,d2.clone().cross(n2)).multiply(new (T().Matrix4)().makeBasis(o.d0,o.n0,o.d0.clone().cross(o.n0)).transpose()));}
    // hinge sign: at rest upper-arm × forearm = o.bend; here ud × fd is parallel to -(po × w)
    const hin=ud.clone().cross(fd);const hinge=hin.length()>.02?hin.normalize():bn.clone().negate();
    const u=ix['uarm'+s],f=ix['farm'+s],ft=ix['farmT'+s],h=ix['hand'+s],sl=ix['shl'+s],ua=ix['uarmA'+s];
    q[u].copy(this.rot(o.E.clone().sub(o.S).normalize(),o.bend,ud,hinge));p[u].copy(S);
    const sw=Q().setFromUnitVectors(o.E.clone().sub(o.S).normalize().applyQuaternion(q[cl]),ud).multiply(q[cl]);
    q[ua].copy(sw).slerp(q[u],.5);p[ua].copy(S);
    this.place('shl'+s);q[sl].copy(q[cl]).slerp(sw,.3);
    q[f].copy(this.rot(o.W.clone().sub(o.E).normalize(),o.bend,fd,hinge));p[f].copy(E);
    q[h].copy(hq);p[h].copy(E).addScaledVector(fd,o.l2);
    // forearm twist follows the hand
    const rel=q[f].clone().invert().multiply(hq),a0=o.W.clone().sub(o.E).normalize(),pj=a0.dot(V(rel.x,rel.y,rel.z));
    const tw=Q().set(a0.x*pj,a0.y*pj,a0.z*pj,rel.w).normalize();if(tw.w<0)tw.set(-tw.x,-tw.y,-tw.z,-tw.w);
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
/* Runtime: finish a pose. Keeps the loaded hand exactly on its grip while the body moves around it. */
(function(g){
const sm=(a,b,t)=>a+(b-a)*t;
g.settle=(body,P)=>{
 if(P.arm){const s=P.arm.side||'L',L=body.side.L.l1+body.side.L.l2;
  for(let i=0;i<7;i++){body.pose(P);const S=body.Ss[s],W=body.Ws[s];const a=P.arm.ang*Math.PI/180;const dx=P.arm.side?0:S.x-W.x;const pl=Math.sqrt(Math.max(.0004,(P.arm.r*L)**2-dx*dx));
   P.root[1]+=W.y+Math.cos(a)*pl-S.y;P.root[2]+=W.z+Math.sin(a)*pl-S.z;if(P.arm.side)P.root[0]+=(W.x+(P.arm.dx||0))-S.x;}}
 if(P.kn&&!P.arm){body.pose(P);const k=body.p[body.ix.shinL];P.root[1]+=P.kn[0]-k.y;P.root[2]+=P.kn[1]-k.z;}
 if(P.ct){body.pose(P);const c=P.ct[0],p=body.p,i=body.ix,a=p[c==='R'?i.toeR:i.toeL],b=p[c==='L'?i.toeL:i.toeR];for(let k=0;k<3;k++)P.root[k]+=P.ct[1][k]-(a.getComponent(k)+b.getComponent(k))/2;}
 body.pose(P);let ex=0;for(const s of'LR'){const H=P['hand'+s];if((H.free||H.xr)&&H.fr){const S=body.Ss[s],W=body.Ws[s],d=W.clone().sub(S),l=d.length(),w=H.fr*(body.side.L.l1+body.side.L.l2);if(l>.05&&Math.abs(l-w)>.004){d.multiplyScalar(w/l).add(S);H.p=[d.x*(s==='L'?1:-1),d.y,d.z];ex=1;}}}
 if(ex)body.pose(P);return P;};
})(window);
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
 at(u,breath=0){const K=this.mv.keys,n=K.length-1;u=clamp(u,0,n);this.u=u;const i=Math.min(Math.max(0,n-1),Math.floor(u)),t=u-i;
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
   if(k==='db')for(const s of a[0]||'LR'){const h=add(cyl(.014,ch)),p=[add(cyl(.045,dk)),add(cyl(.045,dk))];this.dyn.push(()=>{const c=hand(s),q=B.q[B.ix['hand'+s]],x=B.side[s].d0.clone().cross(B.side[s].n0).normalize().applyQuaternion(q);c.addScaledVector(B.side[s].n0.clone().applyQuaternion(q),.03);const e=t=>c.clone().addScaledVector(x,t);span(h,e(-.12),e(.12));span(p[0],e(-.13),e(-.07));span(p[1],e(.07),e(.13));});}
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
   // library gear. ln: a line redrawn every frame between two points
   const P=(n,s)=>B.p[B.ix[n+(s||'')]],ln=(m,r,f)=>{const o=add(cyl(r,m));this.dyn.push(()=>{const[A,Z]=f();span(o,A,Z);});return o;},mid=()=>palm('L').add(palm('R')).multiplyScalar(.5),bnd=()=>std(0xe0528f,.6,0),
    across=()=>{const x=palm('L').sub(palm('R'));x.z=0;if(x.lengthSq()<1e-6)x.set(1,0,0);return x.normalize();};
   if(k==='kbs')for(const s of a[0]||'LR'){const bl=add(new TH.Mesh(new TH.SphereGeometry(.088,22,14),dk)),hd=add(new TH.Mesh(new TH.TorusGeometry(.05,.013,10,24),ch));this.dyn.push(()=>{const c=palm(s),q=B.q[B.ix['hand'+s]],d=B.side[s].d0.clone().applyQuaternion(q),n=B.side[s].n0.clone().applyQuaternion(q),b=n.clone().multiplyScalar(-.8).addScaledVector(d,-.6).normalize(),w=ss(.1,.7,d.y),v=d.clone().multiplyScalar(1-w).addScaledVector(b,w).normalize();
     hd.position.copy(c).addScaledVector(v,.04);hd.quaternion.setFromUnitVectors(V(0,0,1),d.clone().cross(n).cross(v).normalize());bl.position.copy(c).addScaledVector(v,.155+.02*w);});}
   if(k==='bb1'){const[s='L',R=.17,half=.75,gap=.42,off=0]=a,b=add(cyl(.014,ch)),pl=[0,1].map(()=>add(cyl(R,dk)));this.dyn.push(()=>{const c=palm(s),v=B.side[s].d0.clone().cross(B.side[s].n0).normalize().applyQuaternion(B.q[B.ix['hand'+s]]),e=t=>c.clone().addScaledVector(v,t+off);span(b,e(-half),e(half));pl.forEach((o,i)=>{const g2=(i?1:-1);span(o,e(g2*gap),e(g2*(gap+.045)));});});}
   if(k==='cable1'){const[y,z,Z]=a;cy([0,0,Z],[0,y+.1,Z],.04,st);cy([-.35,.02,Z],[.35,.02,Z],.03,st);cy([0,y+.06,Z],[.17,y+.06,z],.03,st);const h=add(cyl(.013,ch));this.dyn.push(()=>{const c=palm('L');span(h,c.clone().add(V(0,0,-.06)),c.clone().add(V(0,0,.06)));});ln(ch,.004,()=>[palm('L'),V(.17,y,z)]);}
   if(k==='bandx'){const[y,x,z]=a,m=bnd();for(const s of'LR'){const i=s==='L'?1:-1;ln(m,.008,()=>[palm(s),V(i*x,y,z)]);cy([i*x,0,z],[i*x,y+.15,z],.03,st,{fade:1,side:i});}}
   if(k==='pinch')for(const s of'LR')for(const e of a[0]?[0]:[-1,1]){const o=add(cyl(.17,dk));this.dyn.push(()=>{const c=P('hand',s).clone().lerp(P('f33',s),.9),i=s==='L'?1:-1;c.x-=i*.02;c.y-=.13;span(o,c.clone().add(V(e*.02-.014,0,0)),c.clone().add(V(e*.02+.014,0,0)));});}
   if(k==='wroll'){const o=add(cyl(.12,dk));const w=()=>1.05-.12*(this.u||0);ln(std(0xd8d2c4,.9,0),.006,()=>{const m=mid();return[m,V(m.x,m.y-w()+.1,m.z)];});this.dyn.push(()=>{const m=mid(),y=m.y-w();span(o,V(-.025,y,m.z),V(.025,y,m.z));});}
   if(k==='cpad'){for(const s of'LR'){const i=s==='L'?1:-1,o=add(new TH.Mesh(new TH.BoxGeometry(.13,.07,.24),pad)),f=()=>P('uarm',s).clone().add(V(-i*.05,.115,0));this.dyn.push(()=>o.position.copy(f()));ln(st,.022,()=>[f(),f().add(V(0,.02,-.38))]);}ln(st,.03,()=>{const y=P('uarm','L').y+.135;return[V(-.25,y,-.38),V(.25,y,-.38)];});cy([0,0,-.42],[0,1.75,-.42],.04,st);}
   if(k==='smith'){const[z]=a;cy([-.75,0,z],[-.75,0,z],.001,st);}
   if(k==='sled2'){const[ny,nz,w=.62]=a,o=add(new TH.Mesh(new TH.BoxGeometry(w,.035,.46),st));this.dyn.push(()=>{const t=P('toe','L'),f=P('foot','L'),n=V(0,ny,nz).normalize(),m=t.clone().add(f).multiplyScalar(.5);o.position.set(0,m.y,m.z).addScaledVector(n,.07);o.quaternion.setFromUnitVectors(up,n);});}
   if(k==='shpad'){const[y,z]=a;for(const s of'LR'){const i=s==='L'?1:-1,o=add(new TH.Mesh(new TH.BoxGeometry(.12,.07,.22),pad)),f=()=>P('uarm',s).clone().add(V(-i*.05,.115,0));this.dyn.push(()=>o.position.copy(f()));ln(st,.022,()=>[f(),f().add(V(0,-.02,-.26))]);}const b=add(new TH.Mesh(new TH.BoxGeometry(.42,.62,.06),pad));this.dyn.push(()=>{const c=P('chest'),p=P('pelvis'),m=c.clone().add(p).multiplyScalar(.5),q=c.clone().sub(p).normalize(),n=V(0,q.z,-q.y);b.position.copy(m).addScaledVector(n,.155).add(V(0,.03,0));b.quaternion.setFromUnitVectors(up,q);});for(const i of[-1,1])cy([i*.36,.04,.42],[i*.36,1.75,-.62],.025,st);}
   if(k==='legpad'){const[al,fr,py,pz,s]=a,o=add(cyl(.05,pad)),sx=s?(s==='L'?1:-1):0;this.dyn.push(()=>{const A=P('foot',s||'L'),K=P('shin',s||'L'),d=A.clone().sub(K);d.x=0;d.normalize();const m=V(0,A.y,A.z).addScaledVector(d,-al).add(V(0,d.z,-d.y).multiplyScalar(fr));o.userData.m=m;s?span(o,V(sx*.02,m.y,m.z),V(sx*.24,m.y,m.z)):span(o,V(-.21,m.y,m.z),V(.21,m.y,m.z));});if(py!==undefined)for(const i of s?[sx]:[-1,1])ln(st,.016,()=>[V(i*.245,o.userData.m.y,o.userData.m.z),V(i*.245,py,pz)]);}
   if(k==='kneepad'){const[side]=a;for(const s of'LR'){const i=s==='L'?1:-1,o=add(new TH.Mesh(new TH.BoxGeometry(.06,.16,.18),pad));this.dyn.push(()=>{const k2=P('shin',s);o.position.set(k2.x+i*side*.10,k2.y+.01,k2.z-.03);});ln(st,.018,()=>[P('shin',s).clone().add(V(i*side*.10,-.05,-.03)),V(i*.20,.32,.05)]);}}
   const bell=(R=.088)=>[add(new TH.Mesh(new TH.SphereGeometry(R,22,14),dk)),add(new TH.Mesh(new TH.TorusGeometry(.05,.013,10,24),ch))],hangB=([b,h],c,v,x=V(1,0,0))=>{h.position.copy(c).addScaledVector(v,.04);h.quaternion.setFromUnitVectors(V(0,0,1),x);b.position.copy(c).addScaledVector(v,.155);},D0=(s,k2)=>B.side[s][k2].clone().applyQuaternion(B.q[B.ix['hand'+s]]);
   const barAt=(f,R=.225,half=1.08,gap=.66)=>{const b=add(cyl(.014,ch)),p=[0,1,2,3].map(i=>add(cyl(i<2?R:R*.82,dk)));this.dyn.push(()=>{const c=f(),e=t=>c.clone().add(V(t,0,0));span(b,e(-half),e(half));p.forEach((o,i)=>{const s=i%2?1:-1,t=gap+.012+(i>>1)*.05;span(o,e(s*t),e(s*(t+.042)));});});};
   if(k==='bbs')barAt(()=>{const L=P('uarm','L'),R=P('uarm','R');return L.clone().add(R).multiplyScalar(.5).add(V(0,a[0],a[1]));});
   if(k==='bbe')barAt(()=>{const L=P('farm','L'),R=P('farm','R');return L.clone().add(R).multiplyScalar(.5).add(V(0,.045,.055));});
   if(k==='bbe1')barAt(()=>{const L=P('farm','L'),R=P('farm','R');return L.clone().add(R).multiplyScalar(.5).add(V(0,.045,.055));},.2,.8,.5);
   if(k==='bbz'){const b=add(cyl(.014,ch)),p=[-1,1].map(()=>add(cyl(.225,dk)));this.dyn.push(()=>{const m=mid(),e=t=>V(m.x,m.y,t);span(b,e(-1.0),e(1.0));p.forEach((o,i)=>{const q=(i?1:-1);span(o,e(q*.66),e(q*.74));});});}
   if(k==='strap1'){const[y,z]=a,m=std(0xe8b23a,.7,0),t=add(new TH.Mesh(new TH.TorusGeometry(.075,.012,8,20),m));ln(m,.011,()=>[P('foot','R').clone(),V(P('foot','R').x,y,z)]);this.dyn.push(()=>t.position.copy(P('foot','R')));}
   if(k==='kbg'){const b=bell();this.dyn.push(()=>{const m=mid();hangB(b,m.clone().add(V(0,.05,0)),V(0,-1,.12).normalize());});}
   if(k==='kbx'){const b=bell(),w=a[0]||'LM';this.dyn.push(()=>{const i=Math.min(w.length-1,Math.floor(this.u)),q=c=>c==='M'?mid():palm(c),A=q(w[i]).lerp(q(w[Math.min(w.length-1,i+1)]),ease(this.u-i));hangB(b,A,V(0,-1,0));});}
   if(k==='kbh'){const b=bell(.08);this.dyn.push(()=>hangB(b,mid(),V(0,1,0)));}
   if(k==='kbo')for(const s of a[0]){const b=bell();this.dyn.push(()=>{const c=palm(s),d=D0(s,'d0'),n=D0(s,'n0'),w=ss(.0,1,-d.y*0+n.y),h=V(0,-1,0).lerp(n,w).normalize();if(w<.5)hangB(b,c,d.clone().lerp(V(0,-1,0),.3).normalize());else{b[0].position.copy(c).addScaledVector(n,.075);b[1].position.copy(c).addScaledVector(n,.07).addScaledVector(d,.10);b[1].quaternion.setFromUnitVectors(V(0,0,1),n);}});}
   if(k==='kbu')for(const s of a[0]){const b=bell();this.dyn.push(()=>hangB(b,palm(s),D0(s,'d0')));}
   if(k==='kbf'){const b=bell(.10);b[0].position.set(.10,.10,.56);b[1].position.set(.10,.205,.56);b[1].rotation.y=Math.PI/2;}
   if(k==='kbig'){const o=add(new TH.Mesh(new TH.BoxGeometry(.34,.26,.26),st)),h=add(cyl(.016,ch));this.dyn.push(()=>{const m=mid();span(h,V(-.16,m.y,m.z),V(.16,m.y,m.z));o.position.set(0,m.y-.17,m.z);});}
   if(k==='bandhip'){const m=bnd();cy([0,0,a[1]],[0,a[0]+.12,a[1]],.03,st);for(const i of[-1,1]){ln(m,.011,()=>[P('pelvis').clone().add(V(i*.165,.04,.02)),V(i*.02,a[0],a[1])]);ln(m,.011,()=>[P('pelvis').clone().add(V(i*.165,.04,.02)),P('pelvis').clone().add(V(i*.07,.04,.12))]);}ln(m,.011,()=>[P('pelvis').clone().add(V(-.07,.04,.12)),P('pelvis').clone().add(V(.07,.04,.12))]);}
   if(k==='bandover'){const m=bnd();for(const i of[-1,1])ln(m,.011,()=>{const p=P('pelvis').clone().add(V(0,.12,.03));return[p.clone().add(V(i*.15,-.01,0)),V(i*.42,.02,p.z)];});ln(m,.011,()=>{const p=P('pelvis').clone().add(V(0,.12,.03));return[p.clone().add(V(-.15,-.01,0)),p.clone().add(V(.15,-.01,0))];});}
   if(k==='ghd'){const f=P('foot','L'),K=P('shin','L');const pd=add(cyl(.11,pad)),rl=add(cyl(.055,pad)),r2=add(cyl(.055,pad)),pl=add(new TH.Mesh(new TH.BoxGeometry(.5,.34,.04),st));this.dyn.push(()=>{const k2=P('shin','L'),f2=P('foot','L');span(pd,V(-.24,k2.y-.13,k2.z+.10),V(.24,k2.y-.13,k2.z+.10));span(rl,V(-.22,f2.y+.09,f2.z+.10),V(.22,f2.y+.09,f2.z+.10));span(r2,V(-.22,f2.y-.09,f2.z+.10),V(.22,f2.y-.09,f2.z+.10));pl.position.set(0,f2.y,f2.z-.10);});ln(st,.03,()=>[V(0,.03,P('foot','L').z-.1),V(0,P('foot','L').y,P('foot','L').z-.1)]);ln(st,.03,()=>[V(0,.03,P('shin','L').z+.10),V(0,P('shin','L').y-.13,P('shin','L').z+.10)]);ln(st,.03,()=>[V(0,.03,P('foot','L').z-.2),V(0,.03,P('shin','L').z+.4)]);}
   if(k==='plat'){const[y,z,X,Z,an]=a,o=box(0,y,z,X,.03,Z,st);o.rotation.x=an*D;}
   if(k==='plat2'){const[z,y]=a;box(0,y+.34,z+.13,.62,.62,.04,st);cy([0,0,z+.17],[0,y+.6,z+.17],.03,st);}
   if(k==='shp2')for(const s of'LR'){const i=s==='L'?1:-1,o=add(new TH.Mesh(new TH.BoxGeometry(.12,.22,.07),pad));this.dyn.push(()=>o.position.copy(P('uarm',s)).add(V(-i*.05,.03,-.115)));}
   if(k==='strapd')for(const s of'LR'){const m=std(0xe8b23a,.7,0);ln(m,.02,()=>{const f=P('foot',s);return[f.clone().add(V(-.07,.055,.06)),f.clone().add(V(.07,.055,.06))];});}
   if(k==='arrow'){const[n,dy,dz]=a,c=add(new TH.Mesh(new TH.ConeGeometry(.035,.08,18),blue));ln(blue,.011,()=>{const f=P(n,'L');return[V(0,f.y+dy,f.z-dz-.14),V(0,f.y+dy,f.z-dz)];});this.dyn.push(()=>{const f=P(n,'L');c.position.set(0,f.y+dy,f.z-dz+.03);c.rotation.x=Math.PI/2;});}
   if(k==='kpad'){const o=add(new TH.Mesh(new TH.BoxGeometry(.46,.07,.16),pad));this.dyn.push(()=>{const c=P('shin','L');o.position.set(0,c.y+.095,c.z-.06);});ln(st,.022,()=>[V(0,P('shin','L').y+.10,P('shin','L').z),V(0,.55,.85)]);cy([0,.02,.85],[0,.60,.85],.03,st);}
   if(k==='axle')ln(st,.026,()=>[mid().addScaledVector(across(),-.62),mid().addScaledVector(across(),.62)]);
   if(k==='car'){const o=add(new TH.Mesh(new TH.BoxGeometry(1.3,.42,.7),std(0x7a2f2f,.5,.3)));this.dyn.push(()=>{const c=mid();o.position.set(0,c.y+.05,c.z-.95);});for(const s of'LR')ln(st,.02,()=>{const c=palm(s);return[c.clone().add(V(0,0,-.3)),c.clone().add(V(0,0,-.65))];});}
   if(k==='mineb'){const z=a[0];ln(st,.02,()=>[mid(),V(0,.05,z)]);}
   if(k==='barrope'){const m=std(0xe8b23a,.7,0);for(const i of[-1,1])ln(m,.010,()=>{const c=mid().add(V(i*.56,0,0));return[c,V(c.x,2.45,.30)];});cy([-.7,2.45,.30],[.7,2.45,.30],.025,st);}
   if(k==='db1'){const[s,R,half]=a,h=add(cyl(.02,ch)),p=[0,1].map(()=>add(cyl(R,dk)));this.dyn.push(()=>{const c=palm(s),x=D0(s,'d0').cross(D0(s,'n0')).normalize(),e=t=>c.clone().addScaledVector(x,t);span(h,e(-half),e(half));p.forEach((o,i)=>{const q=i?1:-1;span(o,e(q*.08),e(q*(.08+half)));});});}
   if(k==='tire2'){const o=add(new TH.Mesh(new TH.TorusGeometry(.42,.15,18,40),std(0x1b1d21,.95,0)));this.dyn.push(()=>{const m=mid(),A=V(0,.02,1.10),an=Math.atan2(Math.max(0,m.y-.12),Math.max(.05,A.z-m.z)),L=.57;o.position.set(0,.15+Math.sin(an)*L,A.z-Math.cos(an)*L);o.rotation.x=Math.PI/2+an;});}
   if(k==='cab2'){const[x,y,z,pz]=a,Z=pz??z;cy([x,0,Z],[x,Math.max(y+.12,.5),Z],.04,st);cy([x-.3,.02,Z],[x+.3,.02,Z],.03,st);if(pz!==undefined)cy([x,y+.06,Z],[x,y+.06,z],.03,st);const h=add(cyl(.016,ch));this.dyn.push(()=>{const m=mid(),d=palm('L').sub(palm('R')),l=Math.max(.12,d.length()/2+.05);if(d.lengthSq()<1e-5)d.set(0,1,0);d.normalize();span(h,m.clone().addScaledVector(d,-l),m.clone().addScaledVector(d,l));});ln(ch,.004,()=>[mid(),V(x,y,z)]);}
   if(k==='bbt'){const[R=.225,half=1.08,gap=.66]=a,b=add(cyl(.014,ch)),p=[0,1,2,3].map(i=>add(cyl(i<2?R:R*.82,dk)));this.dyn.push(()=>{const m=mid(),x=palm('L').sub(palm('R')).normalize(),e=t=>m.clone().addScaledVector(x,t);span(b,e(-half),e(half));p.forEach((o,i)=>{const s=i%2?1:-1,t=gap+.012+(i>>1)*.05;span(o,e(s*t),e(s*(t+.042)));});});}
   if(k==='balls'){const[x,y,z,R=.32,c=0x3d6fb5]=a,o=add(new TH.Mesh(new TH.SphereGeometry(R,36,24),std(c,.55,0)));o.position.set(x,y,z);if(a[5])o.scale.y=a[5];}
   if(k==='orbit'){const o=add(new TH.Mesh(new TH.SphereGeometry(a[0]||.125,26,18),std(0xb5532d,.75,0)));this.dyn.push(()=>{const f=clamp(this.u-(a[1]||0),0,1),A=V(...a[2]),Z=V(...a[3]);o.position.copy(A).lerp(Z,f);});}
   if(k==='wheelp'){const[R=.19]=a,o=add(cyl(R,dk)),h=add(cyl(.03,ch));this.dyn.push(()=>{const L=palm('L'),Rr=palm('R'),m=mid(),x=L.clone().sub(Rr).normalize(),n=V(0,0,1);n.addScaledVector(x,-n.dot(x)).normalize();span(o,m.clone().addScaledVector(n,-.02),m.clone().addScaledVector(n,.02));span(h,m.clone().addScaledVector(n,-.026),m.clone().addScaledVector(n,.026));});}
   if(k==='forepad')for(const s of'LR'){const i=s==='L'?1:-1,E=P('farm',s),W=P('hand',s);const o=add(new TH.Mesh(new TH.BoxGeometry(.12,.05,.34),pad));this.dyn.push(()=>{const e=P('farm',s),w=P('hand',s);o.position.set((e.x+w.x)/2,(e.y+w.y)/2-.075,(e.z+w.z)/2);});ln(st,.022,()=>{const e=P('farm',s);return[V(e.x,.03,e.z-.05),V(e.x,e.y-.09,e.z-.05)];});cy([i*.30,.03,-.6],[i*.30,.03,.4],.025,st);}
   if(k==='vbar'){const o=[0,1].map(()=>add(cyl(.013,ch)));this.dyn.push(()=>{const L=palm('L'),R=palm('R');span(o[0],L.clone().add(V(0,0,-.07)),L.clone().add(V(0,0,.07)));span(o[1],R.clone().add(V(0,0,-.07)),R.clone().add(V(0,0,.07)));});for(const s of'LR')ln(ch,.010,()=>[palm(s),V(0,2.32,0)]);}
   if(k==='bandp')ln(bnd(),.012,()=>{const f=P(a[0]||'shin',a[1]||'R');return[f.clone().add(V(0,-.05,0)),V(0,2.32,0)];});
   if(k==='bandup'){const m=bnd();ln(m,.012,()=>{const l=P('shin','L'),r=P('shin','R');return[V(0,2.32,0),V(l.x,l.y-.06,l.z)];});ln(m,.012,()=>{const l=P('shin','L');return[V(0,2.32,0),V(-l.x,l.y-.06,l.z)];});ln(m,.012,()=>{const l=P('shin','L');return[V(l.x,l.y-.06,l.z),V(-l.x,l.y-.06,l.z)];});}
   if(k==='hneck'){const o=[a[0]||.10,a[1]||.03,a[2]||0];const d=add(cyl(.13,dk));this.dyn.push(()=>{const h=P('head'),q=B.q[B.ix.head],n=V(0,o[1],o[0]).applyQuaternion(q).normalize(),c=h.clone().add(V(0,o[1],o[0]).applyQuaternion(q));span(d,c.clone().addScaledVector(n,-.02),c.clone().addScaledVector(n,.02));});}
   if(k==='harness'){const m=std(0x2a2a2a,.9,0),b=add(new TH.Mesh(new TH.TorusGeometry(.105,.012,8,28),m)),d=add(cyl(.12,dk));const lo=()=>{const h=P('head');return V(0,h.y-.50,h.z+.12);};this.dyn.push(()=>{const q=B.q[B.ix.head];b.position.copy(P('head')).add(V(0,.11,.015).applyQuaternion(q));b.quaternion.copy(q).multiply(new TH.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2));const l=lo();span(d,l.clone().add(V(0,-.02,0)),l.clone().add(V(0,.02,0)));});for(const i of[-1,1])ln(m,.008,()=>[P('head').clone().add(V(i*.10,.10,.03).applyQuaternion(B.q[B.ix.head])),lo()]);}
   if(k==='bboard'){const o=box(0,.10,0,.72,.03,.28,wood),r=add(cyl(.05,dk));span(r,V(0,.05,-.16),V(0,.05,.16));this.dyn.push(()=>{const L=P('foot','L'),R=P('foot','R');o.rotation.z=Math.atan2(L.y-R.y,L.x-R.x);});}
   if(k==='dbfloor'){const[y=.05]=a;cy([-.12,y,0],[.12,y,0],.016,ch);for(const i of[-1,1])cy([i*.13,y,0],[i*.22,y,0],.075,dk);}
   if(k==='towels')for(const s of'LR'){const o=add(new TH.Mesh(new TH.BoxGeometry(.18,.016,.26),std(0xd8d2c4,.9,0)));this.dyn.push(()=>{const p=a[0]?P(a[0],s):palm(s);o.position.set(p.x,.008,p.z+(a[1]||0));});}
   if(k==='vgrip')for(const s of'LR'){const h=add(cyl(.016,pad)),ax=()=>D0(s,'d0').cross(D0(s,'n0')).normalize();this.dyn.push(()=>span(h,palm(s).addScaledVector(ax(),-.06),palm(s).addScaledVector(ax(),.06)));}
   if(k==='hammer3'){const h=add(cyl(.015,wood)),e=add(new TH.Mesh(new TH.BoxGeometry(.09,.09,.22),dk)),K=[V(-.25,.35,-.9),V(0,.75,.65),V(0,-.35,.94)];this.dyn.push(()=>{const i=Math.min(1,Math.floor(this.u)),d=K[i].clone().lerp(K[i+1],clamp(this.u-i,0,1)).normalize(),L=palm('L'),R=palm('R'),q=L.clone().add(R).multiplyScalar(.5);span(h,q.clone().addScaledVector(d,-.14),q.clone().addScaledVector(d,.62));e.position.copy(q).addScaledVector(d,.62);e.quaternion.setFromUnitVectors(up,d);});}
   if(k==='fbar')barAt(()=>{const t=P('toe','L'),f=P('foot','L');return V(0,(t.y+f.y)/2+.075,(t.z+f.z)/2);},.2,.75,.60);
   if(k==='sideinc'){const o=add(new TH.Mesh(new TH.BoxGeometry(.07,.85,.34),pad));o.position.set(.36,.92,.0);o.rotation.z=-.63;cy([.62,0,0],[.62,1.2,0],.025,st);cy([.3,.03,0],[.95,.03,0],.025,st);cy([.62,.03,-.25],[.62,.03,.25],.025,st);}
   if(k==='cab1'){const[s,x,y,z]=a;cy([x,0,z],[x,Math.max(y+.12,.5),z],.04,st);cy([x-.3,.02,z],[x+.3,.02,z],.03,st);const h=add(cyl(.013,ch));const ax=()=>B.side[s].d0.clone().cross(B.side[s].n0).normalize().applyQuaternion(B.q[B.ix['hand'+s]]);this.dyn.push(()=>span(h,palm(s).addScaledVector(ax(),-.06),palm(s).addScaledVector(ax(),.06)));ln(ch,.004,()=>[palm(s),V(x,y,z)]);}
   if(k==='rope'){const[y,z,pz]=a,Z=pz===undefined?z:pz;cy([0,0,Z],[0,y+.1,Z],.04,st);cy([-.35,.02,Z],[.35,.02,Z],.03,st);if(pz!==undefined)cy([0,y+.06,Z],[0,y+.06,z],.03,st);const e=V(0,y,z),j=()=>{const m=mid(),d=e.clone().sub(m),l=d.length();return m.addScaledVector(d,Math.min(.13,l*.4)/(l||1));},w=std(0xd8d2c4,.9,0);for(const s of'LR')ln(w,.012,()=>[palm(s),j()]);ln(ch,.004,()=>[j(),e]);}
   if(k==='band'){const[x,y,z,hs='LR']=a,m=bnd();for(const s of hs)ln(m,.008,()=>[palm(s),V(x,y,z)]);cy([x,0,z],[x,Math.max(.3,y+.1),z],.03,st);}
   if(k==='bandf'){const m=bnd();for(const s of'LR')ln(m,.008,()=>[palm(s),P('foot',s).clone().setY(.02)]);ln(m,.008,()=>[P('foot','L').clone().setY(.02),P('foot','R').clone().setY(.02)]);}
   if(k==='bandh')ln(bnd(),.008,()=>[palm('L'),palm('R')]);
   if(k==='bandn'){const m=bnd();for(const s of'LR')ln(m,.010,()=>[P('foot',s).clone().setY(.02),P('shl',s).clone().add(V(0,.05,-.03))]);}
   if(k==='bandk'){const m=bnd(),[n='shin']=a;ln(m,.018,()=>[P(n,'L').clone().add(V(.05,.0,.05)),P(n,'R').clone().add(V(-.05,.0,.05))]);}
   if(k==='ankle'){const[s,x,y,z,b]=a,m=b?bnd():ch;cy([x,0,z],[x,Math.max(y+.1,.5),z],.035,st);cy([x-.25,.02,z],[x+.25,.02,z],.03,st);const c=add(cyl(.062,pad));this.dyn.push(()=>{const f=P('foot',s),k2=P('shin',s),d=k2.clone().sub(f).normalize();span(c,f.clone().addScaledVector(d,.03),f.clone().addScaledVector(d,.10));});ln(m,b?.008:.004,()=>[P('foot',s).clone().add(V(0,.05,0)),V(x,y,z)]);}
   if(k==='barband'){const[y]=a,m=bnd();for(const i of[-1,1])ln(m,.009,()=>{const c=mid().addScaledVector(across(),i*.60);return[c,V(c.x,y,c.z)];});}
   if(k==='chains'){const[x=.60]=a;for(const i of[-1,1]){ln(st,.014,()=>{const c=mid().addScaledVector(across(),i*x);return[c,V(c.x,Math.min(.03,c.y-.01),c.z)];});const pile=add(new TH.Mesh(new TH.TorusGeometry(.06,.02,8,18),st));this.dyn.push(()=>{const c=mid().addScaledVector(across(),i*x);pile.position.set(c.x,.025,c.z);pile.rotation.x=Math.PI/2;});}}
   if(k==='chainh')for(const s of'LR')ln(st,.016,()=>{const c=palm(s);return[c,V(c.x,.02,c.z)];});
   if(k==='plate'){const[m='d',R=.19]=a,o=add(cyl(R,dk)),h=add(cyl(.03,ch));this.dyn.push(()=>{const c=mid(),q=B.q[B.ix.handL],v=m==='d'?B.side.L.d0.clone().applyQuaternion(q):m==='n'?B.side.L.n0.clone().applyQuaternion(q):V(...m);v.x=m==='d'||m==='n'?(m==='n'?v.x:0):v.x;v.normalize();span(o,c.clone().addScaledVector(v,-.02),c.clone().addScaledVector(v,.02));span(h,c.clone().addScaledVector(v,-.024),c.clone().addScaledVector(v,.024));});}
   if(k==='mb'){const[R=.125,go,vx=0,vy=0,vz=0]=a,o=add(new TH.Mesh(new TH.SphereGeometry(R,26,18),std(0xb5532d,.75,0)));this.dyn.push(()=>{const f=go===undefined?0:Math.max(0,this.u-go);o.position.copy(a[5]?palm(a[5]):mid()).add(V(vx*f,vy*f-.9*f*f*(vy>0?1:.3),vz*f));o.position.y=Math.max(R,o.position.y);});}
   if(k==='ball'){const[y,z,R=.32,n]=a,o=add(new TH.Mesh(new TH.SphereGeometry(R,36,24),std(0x3d6fb5,.55,0)));o.position.set(0,y,z);if(n)this.dyn.push(()=>{const f=P(n,'L');o.position.z=f.z+z;});}
   if(k==='rails'){const[z,h=2.2]=a;for(const s of[-1,1]){const f={fade:1,side:s};cy([s*.56,0,z],[s*.56,h,z],.02,ch,f);cy([s*.56,.02,z-.35],[s*.56,.02,z+.35],.03,st,f);}cy([-.56,h,z],[.56,h,z],.02,ch);}
   if(k==='lever'){const[x,y,z,hs='LR']=a;for(const s of hs){const i=s==='L'?1:-1,h=add(cyl(.016,pad)),ax=()=>B.side[s].d0.clone().cross(B.side[s].n0).normalize().applyQuaternion(B.q[B.ix['hand'+s]]);this.dyn.push(()=>span(h,palm(s).addScaledVector(ax(),-.075),palm(s).addScaledVector(ax(),.075)));const e=()=>palm(s).add(V(i*.10,0,0));ln(st,.016,()=>[palm(s),e()]);ln(st,.022,()=>[e(),V(i*x,y,z)]);const w=add(cyl(.05,st));span(w,V(i*(x-.03),y,z),V(i*(x+.03),y,z));}}
   if(k==='mine'){const[z,x=0,s]=a,b=add(cyl(.014,ch)),p=[add(cyl(.2,dk)),add(cyl(.17,dk))];cy([x,0,z-.04],[x,.10,z-.04],.03,st);this.dyn.push(()=>{const c=s?palm(s):mid(),A=V(x,.05,z),d=c.clone().sub(A),l=d.length();d.normalize();span(b,A,c.clone().addScaledVector(d,.12));const t=l-(a[3]??.2);span(p[0],A.clone().addScaledVector(d,t-.04),A.clone().addScaledVector(d,t));span(p[1],A.clone().addScaledVector(d,t-.09),A.clone().addScaledVector(d,t-.05));});}
   if(k==='strap'){const[y=2.4,z=0,n]=a,m=std(0xe8b23a,.7,0);for(const s of'LR'){const f=()=>n?P(n,s).clone().add(V(0,.03,0)):palm(s);ln(m,.011,()=>[f(),V(0,y,z)]);if(n){const c=add(new TH.Mesh(new TH.TorusGeometry(.075,.012,8,20),m));this.dyn.push(()=>c.position.copy(f()));}}cy([-.5,y,z],[.5,y,z],.025,st);}
   if(k==='orb'){const[R=.2,c=0x7d776d,go]=a,o=add(new TH.Mesh(new TH.SphereGeometry(R,30,20),std(c,.95,0)));this.dyn.push(()=>{const m=mid(),t=B.p[B.ix.chest],d=m.clone().sub(t);d.x=0;o.position.copy(m);o.position.y=Math.max(R,m.y);});}
   if(k==='roll'){const[R=.13,w=.55,m='x',c]=a,o=add(cyl(R,c?std(c,.9,0):std(0x8a6a4a,.8,0)));this.dyn.push(()=>{const p=mid(),v=m==='x'?across():V(0,1,0);span(o,p.clone().addScaledVector(v,-w),p.clone().addScaledVector(v,w));});}
   if(k==='bag'){const o=add(new TH.Mesh(new TH.CapsuleGeometry(.13,.55,8,20),std(0x5c4a35,.95,0)));this.dyn.push(()=>{const p=mid();o.position.copy(p);o.position.y=Math.max(.13,p.y);o.rotation.z=Math.PI/2;});}
   if(k==='frame'){const[h=.5,L=.75,top]=a;for(const s of'LR'){const i=s==='L'?1:-1;ln(st,.02,()=>{const c=palm(s);return[V(c.x,c.y,c.z-L),V(c.x,c.y,c.z+L)];});for(const e of[-1,1]){const p=add(cyl(.2,dk));this.dyn.push(()=>{const c=palm(s);span(p,V(c.x-.05,c.y,c.z+e*(L-.08)),V(c.x+.05,c.y,c.z+e*(L-.08)));});}}for(const e of[-1,1])ln(st,.02,()=>[palm('L').add(V(0,0,e*L)),palm('R').add(V(0,0,e*L))]);}
   if(k==='yoke'){const o=[-1,1];for(const i of o){ln(st,.028,()=>{const c=P('chest'),y=c.y+.18;return[V(i*.62,y-1.32,c.z),V(i*.62,y+.35,c.z)];});ln(st,.028,()=>{const c=P('chest'),y=c.y+.18-1.32;return[V(i*.62,y,c.z-.4),V(i*.62,y,c.z+.4)];});for(const e of o){const p=add(cyl(.18,dk));this.dyn.push(()=>{const c=P('chest'),y=c.y+.18-1.1;span(p,V(i*.62-.05,y,c.z+e*.3),V(i*.62+.05,y,c.z+e*.3));});}}ln(st,.035,()=>{const c=P('chest');return[V(-.62,c.y+.17,c.z-.13),V(.62,c.y+.17,c.z-.13)];});}
   if(k==='push'){const[z=.25]=a;ln(st,.02,()=>[V(.22,.1,palm('L').z),V(.22,1.15,palm('L').z)]);ln(st,.02,()=>[V(-.22,.1,palm('L').z),V(-.22,1.15,palm('L').z)]);const o=box(0,.09,0,.62,.06,.9,st),p=add(cyl(.2,dk));this.dyn.push(()=>{const c=palm('L').z;o.position.z=c+.42;span(p,V(0,.12,c+.45),V(0,.30,c+.45));});}
   if(k==='sledb'){const[z,n]=a,o=box(0,.07,z,.62,.05,.8,st),p=add(cyl(.2,dk));span(p,V(0,.10,z),V(0,.27,z));const m=std(0xe8b23a,.7,0),E=V(0,.12,z<0?z+.4:z-.4);if(n==='belt')for(const i of[-1,1])ln(m,.012,()=>[P('pelvis').clone().add(V(i*.15,.08,0)),E]);else for(const s of'LR')ln(m,.012,()=>[palm(s),E]);}
   if(k==='tire'){const[y,z,t=0]=a,o=add(new TH.Mesh(new TH.TorusGeometry(.42,.15,18,40),std(0x1b1d21,.95,0)));o.position.set(0,y,z);o.rotation.x=Math.PI/2+t;if(a[3])this.dyn.push(()=>{const m=mid(),A=V(0,.12,z+.55),d=m.clone().sub(A),an=Math.atan2(m.y-A.y,A.z-m.z);o.position.set(0,.15+Math.sin(an)*.55,A.z-Math.cos(an)*.55);o.rotation.x=Math.PI/2+an;});}
   if(k==='hammer'){const h=add(cyl(.015,wood)),e=add(new TH.Mesh(new TH.BoxGeometry(.08,.08,.2),dk));this.dyn.push(()=>{const L=palm('L'),R=palm('R'),d=a[0]?V(...a[0]).lerp(V(...a[1]),clamp(this.u/(this.mv.keys.length-1),0,1)).normalize():L.clone().sub(R).normalize(),q=mid();span(h,q.clone().addScaledVector(d,-.12),q.clone().addScaledVector(d,.68));e.position.copy(q).addScaledVector(d,.68);e.quaternion.setFromUnitVectors(V(0,1,0),d);});}
   if(k==='ropes'){const m=std(0x2a2a2a,.95,0);for(const s of'LR'){const i=s==='L'?1:-1,E=V(i*.12,.03,2.3),N=9,pt=t=>{const h=palm(s),q=h.clone().lerp(E,t);q.y=(1-t)**3*h.y+.05+(h.y-.75)*.55*Math.sin(t*Math.PI*3.2+.6)*(1-t);q.y=Math.max(.03,q.y);return q;};for(let j=0;j<N;j++)ln(m,.018,()=>[pt(j/N),pt((j+1)/N)]);}}
   if(k==='climb'){const o=add(cyl(.018,std(0xc9b48a,.95,0)));span(o,V(0,.05,a[0]||0),V(0,2.75,a[0]||0));}
   if(k==='trap'){for(const s of'LR'){const i=s==='L'?1:-1,q=()=>palm(s);ln(ch,.016,()=>[q().add(V(0,0,-.10)),q().add(V(0,0,.10))]);for(const e of[-1,1]){ln(ch,.016,()=>[q().add(V(0,0,e*.10)),q().add(V(i*.10,0,e*.10))]);ln(ch,.016,()=>[q().add(V(i*.10,0,e*.10)),V(q().x*.55,q().y,q().z+e*.36)]);}ln(ch,.016,()=>[q().add(V(i*.10,0,0)),q().add(V(i*.52,0,0))]);ln(ch,.016,()=>[q().add(V(i*.10,0,-.10)),q().add(V(i*.10,0,.10))]);const p=[0,1].map(()=>add(cyl(.225,dk)));this.dyn.push(()=>p.forEach((o,j)=>span(o,q().add(V(i*(.22+j*.05),0,0)),q().add(V(i*(.262+j*.05),0,0)))));}for(const e of[-1,1])ln(ch,.016,()=>[V(palm('L').x*.55,palm('L').y,palm('L').z+e*.36),V(palm('R').x*.55,palm('R').y,palm('R').z+e*.36)]);}
   if(k==='on'){const[n,x,y,z,R=.14,ax='z']=a,o=add(cyl(R,dk));this.dyn.push(()=>{const q=B.q[B.ix[n]],c=P(n).clone().add(V(x,y,z).applyQuaternion(q)),v=V(ax==='x'?1:0,ax==='y'?1:0,ax==='z'?1:0).applyQuaternion(q);span(o,c.clone().addScaledVector(v,-.02),c.clone().addScaledVector(v,.02));});}
   if(k==='line'){const[n,s,x,y,z,b]=a;ln(b?bnd():ch,b?.009:.005,()=>[P(n,s).clone(),V(x,y,z)]);}
   if(k==='towelh')ln(std(0xd8d2c4,.9,0),.016,()=>[palm('L'),a[0]?V(...a[0]):palm('R')]);
   if(k==='disc')cy([a[0],a[1],a[2]],[a[0],a[1]+.04,a[2]],a[3]||.35,dk);
   if(k==='bagh'){const o=cy([0,.55,a[0]],[0,1.65,a[0]],.19,std(0x7a2f2f,.8,0));const c=cy([0,1.65,a[0]],[0,2.6,a[0]],.01,ch);this.dyn.push(()=>{const f=(a[1]||0)*clamp(this.u/(this.mv.keys.length-1),0,1);span(o,V(0,.60,a[0]+f),V(0,1.68,a[0]+f*.6));span(c,V(0,1.68,a[0]+f*.6),V(0,2.7,a[0]));});}
   if(k==='cones')for(const[x,z,h=.18]of a[0]){const o=add(new TH.Mesh(new TH.ConeGeometry(.09,h,20),std(0xe8772e,.7,0)));o.position.set(x,h/2,z);}
   if(k==='hurdles')for(const[z,h]of a[0]){cy([-.35,h,z],[.35,h,z],.018,std(0xe8772e,.7,0));for(const i of[-.35,.35])cy([i,0,z],[i,h,z],.015,st);}
   if(k==='brd')box(...a,wood);
   if(k==='boxes')for(const[x,z,X,Z,h]of a[0])box(x,h/2,z,X,h,Z,pad);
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
/* What the app calls: load once, then attach the figure to a box on the page. */
(function(g){'use strict';
let stage=null,loading=null;const stack=[];let raf=0,last=0;
const top=()=>stack[stack.length-1];
function load(){return loading||(loading=g.Stage.make().then(s=>{stage=s;const c=s.r.domElement;c.style.cssText='display:block;width:100%;height:100%;cursor:grab;touch-action:pan-y';drag(c);
 c.addEventListener('webglcontextlost',e=>e.preventDefault());c.addEventListener('webglcontextrestored',()=>{const h=top();if(h)h.dirty=true;kick();});return true;}).catch(e=>{loading=null;console.warn('[figure]',e);return false;}));}
function drag(c){const P=new Map();let d0=0,z0=1;
 c.addEventListener('pointerdown',e=>{P.set(e.pointerId,[e.clientX,e.clientY]);c.setPointerCapture(e.pointerId);if(P.size===2){const[a,b]=[...P.values()];d0=Math.hypot(a[0]-b[0],a[1]-b[1]);z0=stage.zoom;}});
 c.addEventListener('pointermove',e=>{const p=P.get(e.pointerId),h=top();if(!p||!h)return;if(P.size===1){stage.az-=(e.clientX-p[0])*.01;stage.elv=Math.min(1.2,Math.max(-.25,stage.elv+(e.clientY-p[1])*.006));h.onTurn&&h.onTurn();}P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===2&&d0){const[a,b]=[...P.values()];stage.zoom=Math.min(3.2,Math.max(1,z0*Math.hypot(a[0]-b[0],a[1]-b[1])/d0));}h.dirty=true;kick();});
 const up=e=>{P.delete(e.pointerId);d0=0;};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);}
function kick(){if(!raf)raf=requestAnimationFrame(frame);}
function frame(n){raf=0;const h=top();if(!h)return;const dt=Math.min(.05,Math.max(0,(n-last)/1000));last=n;
 if(!h.paused&&!document.hidden){h.t=(h.t+dt*h.speed)%stage.total;h.dirty=true;}
 if(h.dirty){h.dirty=false;draw(h);}
 if(!h.paused)kick();}
function draw(h){const[u,b]=stage.where(h.t);stage.at(u,b);stage.render();h.onFrame&&h.onFrame(stage.f,stage.m);}
function use(h){h.host.appendChild(stage.r.domElement);stage.set(g.MOVES[h.id],h.ph);if(h.cam){stage.az=h.cam[0];stage.elv=h.cam[1];stage.zoom=h.cam[2];}size(h);h.dirty=true;draw(h);h.dirty=false;kick();}
function size(h){const w=h.host.clientWidth,q=h.host.clientHeight;if(w&&q){stage.resize(w,q);h.dirty=true;}}
g.Figure={load,has:id=>!!(g.MOVES&&g.MOVES[id]),
 attach(host,o){const h={host,t:0,speed:1,paused:false,dirty:true,...o};const prev=top();if(prev)prev.cam=[stage.az,stage.elv,stage.zoom];stack.push(h);
  h.ro=new ResizeObserver(()=>{if(top()===h){size(h);kick();}});h.ro.observe(host);use(h);
  return{detach(){const was=top()===h;h.ro.disconnect();stack.splice(stack.indexOf(h),1);if(was){const n=top();if(n)use(n);else stage.r.domElement.remove();}},
   view(v){const mv=g.MOVES[h.id];stage.az=v==='front'?0:v==='back'?Math.PI:v==='side'?Math.PI/2:mv.az;stage.elv=v==='q'?mv.el??.09:.06;stage.zoom=1;h.dirty=true;kick();},
   pause(p){h.paused=p;kick();},slow(s){h.speed=s;},zoom(f){stage.zoom=Math.min(3.2,Math.max(1,stage.zoom*f));h.dirty=true;kick();}};}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)kick();});
})(window);
