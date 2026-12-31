/* FlexIQ exercise figure. Skeleton, skin, movement and equipment. Built from tools/fig. */
/* Reads the body file. Every number in it comes back exactly as it was exported: nothing is rounded away.
   Neighbouring points of the mesh are predicted from each other and from the other side of the body, and only the
   small difference from the prediction is stored. The writer (packbody.mjs) runs this same code with an encoder. */
(function(global){'use strict';
const PU=.7,PZ=-.4,FAR=300,NEAR=40;
const PB=11,TOP=2**24;
/* Adaptive range decoder. bit(c,i): one bit in context i of table c. */
class Dec{
  constructor(u){this.u=u;this.p=5;this.r=0xffffffff;this.c=0;for(let i=1;i<5;i++)this.c=((this.c<<8)|u[i])>>>0;}
  bit(c,i){const q=c[i],b=(this.r>>>PB)*q;let v;if(this.c<b){this.r=b;c[i]=q+((2048-q)>>5);v=0;}else{this.c=(this.c-b)>>>0;this.r=(this.r-b)>>>0;c[i]=q-(q>>5);v=1;}
    if(this.r<TOP){this.r=(this.r<<8)>>>0;this.c=((this.c<<8)|(this.u[this.p++]|0))>>>0;}return v;}
  tree(c,o,n){let m=1;for(let i=0;i<n;i++)m=m*2+this.bit(c,o+m);return m-(1<<n);}
}
const tab=n=>new Uint16Array(n).fill(1024);
/* A signed number: how many bits it has, then those bits, then the sign. */
class Num{
  constructor(k){this.a=tab(k*32);this.m=tab(k*32*16);this.s=tab(k*32);}
  io(d,k,v){const n=d.tree(this.a,k*32,5,v==null?0:v===0?0:32-Math.clz32(Math.abs(v)));if(!n)return 0;
    const x=v==null?0:Math.abs(v);let r=1,t=1;for(let i=n-2;i>=0;i--){const hi=n-2-i<3,b=hi?d.bit(this.m,(k*32+n)*16+t,(x>>i)&1):d.bit(this.m,(k*32+n)*16+8+Math.min(i,7),(x>>i)&1);r=r*2+b;if(hi)t=t*2+b;}
    return d.bit(this.s,k*32+n,v<0?1:0)?-r:r;}
}
const mag=(a,b,c)=>{const m=Math.abs(a)+Math.abs(b)+Math.abs(c);return m===0?0:Math.min(7,32-Math.clz32(m));};

/** Cage first (order kept), then the muscles and bones. `d` is the decoder; `src` is only given when writing. It pauses now and then so the page can draw. */
function* body(d,H,src){
  const o={};for(const k in H.arr){const[n,t]=H.arr[k];o[k]=new({'<i2':Int16Array,'<u2':Uint16Array,'<u4':Uint32Array,u1:Uint8Array})[t](n);}
  const S=k=>src?src[k]:null;
  // ---- cage triangles, in their own order
  const n=o.cv.length/3,{ct,cv}=o,nT=ct.length/3,sct=S('ct');
  {const f=tab(4096),e=new Num(3);let h1=0;for(let i=0;i<nT;i++)for(let k=0;k<3;k++){const at=i*3+k,a=i>1?ct[at-6]+ct[at-3]-(i>2?ct[at-9]:0):0,c=[i?ct[at-3]:0,i?ct[i*3-3+(k+1)%3]:0,i?ct[i*3-3+(k+2)%3]:0,i>1?ct[at-6]+(k?ct[at-1]-ct[at-7]:1):0,k?ct[at-1]+1:0];
    let v=sct?sct[at]:null,j=0;if(sct)while(j<5&&c[j]!==v)j++;j=d.tree(f,((h1&255)*3+k)*8%4096,3,j);h1=(h1*8+j)&0x1ff;v=j<5?c[j]:c[3]+e.io(d,k,sct?v-c[3]:null);ct[at]=v;}}
  // ---- cage points: from the neighbours that come earlier
  const nb=Array.from({length:n},()=>[]);for(let i=0;i<ct.length;i+=3)for(let k=0;k<3;k++){const a=ct[i+k],b=ct[i+(k+1)%3],c=ct[i+(k+2)%3];nb[a].push(b,c);}
  {const e=new Num(24),sv=S('cv'),r=[0,0,0];for(let i=0;i<n;i++){const L=nb[i],p=[0,0,0];let m=0;
      for(let q=0;q<L.length;q+=2){const b=L[q],c=L[q+1];if(b<i&&c<i){const Q=nb[b];for(let z=0;z<Q.length;z+=2){const x=Q[z]===c?Q[z+1]:Q[z+1]===c?Q[z]:-1;if(x>=0&&x<i){for(let k=0;k<3;k++)p[k]+=cv[b*3+k]+cv[c*3+k]-cv[x*3+k];m++;}}}}
      if(!m){for(const b of L)if(b<i){for(let k=0;k<3;k++)p[k]+=cv[b*3+k];m++;}}
      if(!m&&i){for(let k=0;k<3;k++)p[k]=cv[i*3-3+k];m=1;}
      const x=mag(r[0],r[1],r[2]);for(let k=0;k<3;k++){const q=Math.round(p[k]/(m||1));r[k]=e.io(d,x*3+k,sv?sv[i*3+k]-q:null);cv[i*3+k]=q+r[k];}}}
  // ---- cage bytes: from the closest earlier neighbour
  const near=new Int32Array(n);for(let i=0;i<n;i++){let b=-1;for(const j of nb[i])if(j<i&&j>b)b=j;near[i]=b<0?Math.max(0,i-1):b;}
  for(const[k,w]of[['ci',4],['cw',4],['cao',1],['cg',1],['cend',1]]){const a=o[k],s=S(k),e=new Num(w*3);let z=0;for(let i=0;i<n;i++)for(let c=0;c<w;c++){const q=i?a[near[i]*w+c]:0,r=e.io(d,c*3+(c&&z?1:0)+(c>1&&o.ci&&k==='cw'?1:0),s?s[i*w+c]-q:null);if(!c)z=0;if(r)z=1;a[i*w+c]=q+r;}}

  yield;
  // ---- muscles and bones
  const{dv,dt,dg,dao,di,dw}=o,N=dg.length,M=dt.length/3,E=M*3,out=new Int32Array(N).fill(-1),inn=new Int32Array(N).fill(-1),nO=new Int32Array(E),nI=new Int32Array(E),op=new Uint8Array(E),twin=new Int32Array(N).fill(-1);
  const from=i=>dt[i],to=i=>dt[i%3===2?i-2:i+1],opp=i=>dt[i%3===0?i+2:i-1];
  let nv=0,nt=0;const stack=new Int32Array(E);let sp=0;
  const add=(a,b,c)=>{const t=nt++*3;dt[t]=a;dt[t+1]=b;dt[t+2]=c;
    for(let e=t+2;e>=t;e--){const u=from(e),v=to(e);nO[e]=out[u];out[u]=e;nI[e]=inn[v];inn[v]=e;let g=out[v];while(g>=0&&!(op[g]&&to(g)===u))g=nO[g];if(g>=0){op[g]=0;}else{op[e]=1;}}
    for(let e=t+2;e>=t;e--)if(op[e])stack[sp++]=e;};
  // which cage triangle shares each edge
  const across=new Int32Array(nT*3).fill(-1);{const m=new Map();for(let i=0;i<nT*3;i++){const a=ct[i],b=ct[i%3===2?i-2:i+1],k=a*n+b,q=m.get(b*n+a);if(q!=null){across[i]=q;across[q]=i;}else m.set(k,i);}}
  const bary=[0,0,0],on=(t,x,y,z)=>{const a=ct[t*3]*3,b=ct[t*3+1]*3,c=ct[t*3+2]*3,ax=cv[a],ay=cv[a+1],az=cv[a+2],ux=cv[b]-ax,uy=cv[b+1]-ay,uz=cv[b+2]-az,vx=cv[c]-ax,vy=cv[c+1]-ay,vz=cv[c+2]-az,wx=x-ax,wy=y-ay,wz=z-az,uu=ux*ux+uy*uy+uz*uz,uv=ux*vx+uy*vy+uz*vz,vv=vx*vx+vy*vy+vz*vz,wu=wx*ux+wy*uy+wz*uz,wv=wx*vx+wy*vy+wz*vz,D=uu*vv-uv*uv||1;bary[1]=(vv*wu-uv*wv)/D;bary[2]=(uu*wv-uv*wu)/D;bary[0]=1-bary[1]-bary[2];};
  const tri=new Int32Array(N),sTri=src?src.tri:null,sdv=S('dv'),sao=S('dao'),sdw=S('dw');
  const eP=new Num(3*8*3),eA=new Num(8),eT=tab(64),eX=tab(1<<16),eW=new Num(12),lastR=[0,0,0,0,0,0,0,0,0],P=[0,0,0];
  // the unpaired point on the other side closest to the mirror image of X,Y,Z, among the neighbours of the mirrored edge
  const seek=(u,v,X,Y,Z,far)=>{let best=-1;for(const q of[twin[u],twin[v]])if(q>=0)for(let h=out[q];h>=0;h=nO[h])for(const c of[to(h),opp(h)]){if(twin[c]>=0)continue;const D=Math.abs(X+dv[c*3])+Math.abs(Y-dv[c*3+1])+Math.abs(Z-dv[c*3+2]);if(D<far){far=D;best=c;}}return best;};
  const shift=(u,v,s,k)=>{let a=0,m=0;for(const p of[u,v])if(twin[p]>=0){a+=dv[p*3+k]-s*dv[twin[p]*3+k];m++;}return m?Math.round(a/m):0;};
  const point=(w,u,v,z,t,real)=>{ // everything about a new point
    let T=t>=0?1:0;
    if(!T&&u>=0){t=seek(u,v,-0+dv[u*3]*PU+dv[v*3]*PU+dv[z*3]*PZ,dv[u*3+1]*PU+dv[v*3+1]*PU+dv[z*3+1]*PZ,dv[u*3+2]*PU+dv[v*3+2]*PU+dv[z*3+2]*PZ,FAR);if(t>=0)T=2;}
    for(let k=0;k<3;k++){const s=k?1:-1;P[k]=T?s*dv[t*3+k]+(u<0?0:shift(u,v,s,k)):u<0?0:Math.round(dv[u*3+k]*PU+dv[v*3+k]*PU+dv[z*3+k]*PZ);}
    const x=mag(lastR[T*3],lastR[T*3+1],lastR[T*3+2]);for(let k=0;k<3;k++){const r=eP.io(d,(T*8+x)*3+k,sdv?sdv[real*3+k]-P[k]:null);lastR[T*3+k]=r;dv[w*3+k]=P[k]+r;}
    if(u>=0){t=seek(u,v,dv[w*3],dv[w*3+1],dv[w*3+2],NEAR);if(t>=0){twin[w]=t;twin[t]=w;}}
    T=t>=0?1:0;
    const pa=T?dao[t]:u<0?128:Math.round((dao[u]+dao[v])/2);dao[w]=pa+eA.io(d,T,sao?sao[real]-pa:null);
    // the cage triangle: walk from the neighbour's toward the point
    const X=dv[w*3],Y=dv[w*3+1],Z=dv[w*3+2];let g=u<0?0:tri[u],prev=-1;
    if(u>=0)for(let s=0;s<6;s++){on(g,X,Y,Z);let k=bary[0]<bary[1]?0:1;if(bary[2]<bary[k])k=2;if(bary[k]>=0)break;const e=across[g*3+(k+1)%3];if(e<0)break;const h=(e/3)|0;if(h===prev)break;prev=g;g=h;}
    let j=0;const c=u<0?[]:[g,tri[u],tri[v],prev<0?g:prev,...[0,1,2].map(k=>across[g*3+k]<0?g:(across[g*3+k]/3)|0)];
    if(sTri){while(j<c.length&&c[j]!==sTri[real])j++;if(j===c.length)j=7;}
    j=d.tree(eT,0,3,j);g=j<c.length?c[j]:d.tree(eX,0,15,sTri?sTri[real]:0);tri[w]=g;
    on(g,X,Y,Z);let a0=Math.min(1,Math.max(0,bary[0])),a1=Math.min(1,Math.max(0,bary[1])),a2=Math.min(1,Math.max(0,bary[2]));const s=a0+a1+a2,cl=a0+a1+a2>1.0001?4:0;
    const r0=eW.io(d,cl,sdw?sdw[real*3]-Math.round(a0/s*255):null);dw[w*3]=Math.round(a0/s*255)+r0;
    const q1=Math.min(255,Math.max(0,Math.round(a1/s*255-r0/2))),r1=eW.io(d,cl+1,sdw?sdw[real*3+1]-q1:null);dw[w*3+1]=q1+r1;
    const q2=255-dw[w*3]-dw[w*3+1];dw[w*3+2]=q2+eW.io(d,cl+2,sdw?sdw[real*3+2]-q2:null);
    for(let k=0;k<3;k++)di[w*3+k]=ct[g*3+k];
  };
  const eS=tab(8*8*2),eM=tab(64),eG=tab(64),eI=tab(1<<18),eF=tab(4),en=src?src.walk:null;let mh=0,rest=0;
  while(nt<M){
    // a separate piece starts with one triangle, next to its mirror image when that is already here
    const R=en?en.root(o,nv,nt):null,g=d.tree(eG,0,5,R?R.g:0),m=d.bit(eF,0,R?+(R.m[0]>=0):0),id=[nv,nv+1,nv+2],seen=[0,0,0];
    for(let k=0;k<3;k++){const x=R?R.old[k]:-1;seen[k]=d.bit(eF,1,x>=0?1:0);if(seen[k])id[k]=d.tree(eI,0,17,x);}
    let p=-1;for(let k=0,q=nv;k<3;k++){const t=m?d.tree(eI,0,17,R?R.m[k]:0):-1;if(!seen[k]){id[k]=q++;dg[id[k]]=g;point(id[k],-1,-1,-1,t,R?R.v[k]:0);twin[id[k]]=t;if(t>=0)twin[t]=id[k];nv=q;}}
    add(id[0],id[1],id[2]);
    while(sp){
      if(nt-rest>4000){rest=nt;yield;}
      const e=stack[--sp];if(!op[e])continue;
      const u=from(e),v=to(e),z=opp(e);
      // what the other side of the body did here
      let tw=-2;if(twin[u]>=0&&twin[v]>=0){tw=-1;for(let h=out[twin[u]];h>=0;h=nO[h])if(to(h)===twin[v]){tw=opp(h);break;}}
      const guess=tw===-2?-3:tw===-1?-1:twin[tw]>=0?twin[tw]:-2; // -1 nothing, -2 a new point, or a point
      let r=-1,l=-1;for(let h=inn[u];h>=0;h=nI[h])if(op[h]&&from(h)!==v){r=from(h);break;}for(let h=out[v];h>=0;h=nO[h])if(op[h]&&to(h)!==u){l=to(h);break;}
      const A=en?en.next(u,v):null;let w=A?A.w:null; // -1 nothing, -2 new
      let ok=0;if(guess>-3){ok=d.bit(eM,mh,A?+(w===guess):0);mh=(mh*2+1-ok)&15;if(ok)w=guess;}
      if(!ok){let s=0;if(A)s=w===-1?0:w===-2?1:w===r?2:w===l?3:4;s=d.tree(eS,((r>=0?1:0)+(l>=0?2:0)+(r===l?4:0)+(guess>-3?8:0))*8,3,s);w=s===0?-1:s===1?-2:s===2?r:s===3?l:d.tree(eI,0,17,A?w:0);}
      if(w===-1){op[e]=0;if(A)en.used(u,v,-1);continue;}
      if(w===-2){w=nv++;dg[w]=dg[u];const t=tw>=0&&twin[tw]<0?tw:-1;point(w,u,v,z,t,A?A.real:0);if(A)en.name(A.real,w);}
      if(A)en.used(u,v,w);
      add(v,u,w);
    }
  }
  return o;
}
global.BodyCodec={Dec,Num,body,tab};
})(typeof window==='undefined'?globalThis:window);
/* Anatomical figure: a jointed skeleton moves a smooth skin cage, and every muscle is attached to that cage. */
(function(global){'use strict';
const T=()=>global.THREE;
const V=(x,y,z)=>new (T().Vector3)(x,y,z), Q=()=>new (T().Quaternion)();
const clamp=(v,a,b)=>v<a?a:v>b?b:v, ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);}, D2R=Math.PI/180;

async function unpack(B){
  const bin=atob(B.z),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  const g=global.BodyCodec.body(new global.BodyCodec.Dec(u),B,null);let r;while(!(r=g.next()).done)await new Promise(ok=>setTimeout(ok));
  return r.value;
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
/* Runtime: finish a pose. Keeps the loaded hand exactly on its grip while the body moves around it. */
(function(g){
const sm=(a,b,t)=>a+(b-a)*t;
g.settle=(body,P)=>{
 if(P.arm){const s=P.arm.side||'L',L=body.side.L.l1+body.side.L.l2;
  const place=()=>{for(let i=0;i<7;i++){body.pose(P);const S=body.Ss[s],W=body.Ws[s];const a=P.arm.ang*Math.PI/180;const dx=P.arm.side?0:S.x-W.x;const pl=Math.sqrt(Math.max(.0004,(P.arm.r*L)**2-dx*dx));
   P.root[1]+=W.y+Math.cos(a)*pl-S.y;P.root[2]+=W.z+Math.sin(a)*pl-S.z;if(P.arm.side)P.root[0]+=(W.x+(P.arm.dx||0))-S.x;}};place();
  // planted feet: lean from the hands and tip the body until the feet are where they belong
  for(let i=0;i<6;i++){const L=P.legL||P.leg,R=P.legR||P.leg;if(!L||!L.ankle||!R||!R.ankle)break;const f=body.p[body.ix.footL],h=body.p[body.ix.footR],my=((L.ankle[1]-f.y)+(R.ankle[1]-h.y))/2,mz=((L.ankle[2]-f.z)+(R.ankle[2]-h.z))/2,S=body.Ss[s],dz=f.z-S.z,c=Math.cos(P.arm.ang*Math.PI/180)*P.arm.r*(body.side.L.l1+body.side.L.l2);if(Math.hypot(my,mz)<.003||Math.hypot(my,mz)>.2||Math.abs(dz)<.4||Math.abs(c)<.15)break;P.arm.ang+=mz/c*180/Math.PI*.9;P.pitch-=my/dz*180/Math.PI*.9;place();}
 }
 if(P.kn&&!P.arm){body.pose(P);const k=body.p[body.ix.shinL];P.root[1]+=P.kn[0]-k.y;P.root[2]+=P.kn[1]-k.z;}
 if(P.ct){body.pose(P);const c=P.ct[0],p=body.p,i=body.ix,a=p[c==='R'?i.toeR:i.toeL],b=p[c==='L'?i.toeL:i.toeR];for(let k=0;k<3;k++)P.root[k]+=P.ct[1][k]-(a.getComponent(k)+b.getComponent(k))/2;}
 body.pose(P);
 // a stretched leg or a planted arm that cannot quite reach pulls the hips along instead of slipping
 if(!P.arm&&!P.kn&&!P.ct)for(let i=0;i<8;i++){let n=0,x=0,y=0,z=0;for(const s of'LR'){const L=P['leg'+s]||P.leg,sg=s==='L'?1:-1;
   if(L&&L.ankle){const f=body.p[body.ix['foot'+s]],a=L.ankle[0]*sg-f.x,b=L.ankle[1]-f.y,c=L.ankle[2]-f.z,m=Math.hypot(a,b,c);if(m>.002&&m<.2){x+=a;y+=b;z+=c;n++;}}
   const H=P['hand'+s];if(H&&!P.fast&&!H.free&&!H.xr&&!(H.J&&H.J.way)&&body.rs[s]>1.002&&body.rs[s]<1.35){const S=body.Ss[s],W=body.Ws[s],k=1-1/body.rs[s];x+=(W.x-S.x)*k;y+=(W.y-S.y)*k;z+=(W.z-S.z)*k;n++;}}
  if(!n)break;P.root[0]+=x/n;P.root[1]+=y/n;P.root[2]+=z/n;body.pose(P);}
 let ex=0;for(const s of'LR'){const H=P['hand'+s];if((H.free||H.xr)&&H.fr&&!(H.J&&H.J.way)){const S=body.Ss[s],W=body.Ws[s],d=W.clone().sub(S),l=d.length(),w=H.fr*(body.side.L.l1+body.side.L.l2);if(l>.05&&Math.abs(l-w)>.004){d.multiplyScalar(w/l).add(S);H.p=[d.x*(s==='L'?1:-1),d.y,d.z];ex=1;}}}
 if(ex)body.pose(P);return P;};
})(window);
/* The figure on screen: plays a move, lights the main muscles, draws the equipment. One 3D view is shared by the whole app. */
(function(g){'use strict';
const D=Math.PI/180,clamp=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);},ease=x=>x*x*x*(x*(6*x-15)+10);
// Moves run on seconds: smooth through every position, and never past one, so a planted foot stays planted.
const mono=(p,q,r,s,t,h0,h,h2)=>{const d=(r-q)/h,d0=(q-p)/h0,d1=(s-r)/h2,sl=(a,b,x,y)=>a*b<=0?0:(x+y)/(x/a+y/b),m0=h*sl(d0,d,h0,h),m1=h*sl(d,d1,h,h2),t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*q+(t3-2*t2+t)*m0+(-2*t3+3*t2)*r+(t3-t2)*m1;};
const cam=(a,b,c,d,t,h)=>typeof b==='number'?mono(a??b,b,c??b,d??c??b,t,...h):Array.isArray(b)?b.map((v,j)=>cam(a?.[j],v,c?.[j],d?.[j],t,h)):b&&typeof b==='object'?Object.fromEntries(Object.keys(b).map(k=>[k,cam(a?.[k],b[k],c?.[k],d?.[k],t,h)])):b;
// starts and stops softly, steady in between
const glide=x=>{const a=.16,v=1/(1-a);return x<a?v*x*x/(2*a):x>1-a?1-v*(1-x)*(1-x)/(2*a):v*(x-a/2);};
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
 set(mv,phases){this.mv=mv;this.ph=phases;this.az=mv.az;this.elv=mv.el??.09;this.zoom=1;this.bb=mv.bb;this.t=0;this.body.oneSide(mv.one);this.plan(mv);this.props(mv.props);}
 /** Work out once how the move flows: each arm as joint angles, how long each stretch takes, which feet and hands step. */
 plan(mv){const B=this.body,K=mv.keys,n=K.length-1,cp=o=>JSON.parse(JSON.stringify(o)),JT=['uarm','farm','hand','thigh','shin','foot'].flatMap(k=>[k+'L',k+'R']).concat('head','pelvis');
  const A=this.J=[],at=[];this.pal=[];for(const k of K){const P=cp(k);P.fast=!!mv.tm;g.settle(B,P);
   // a nearly straight arm turns from the shoulder, so the forearm never has to twist further than it can
   for(let r=0;r<2;r++){let go=0;for(const s of'LR'){const j=B.Js[s];if(j.fl<28&&Math.abs(j.tw)>75){const x=B.Ws[s].clone().sub(B.Ss[s]).normalize().applyQuaternion(B.q[B.ix.chest].clone().invert()),q=new g.THREE.Quaternion().setFromAxisAngle(x,(j.tw-Math.sign(j.tw)*65)*D);P['hand'+s].J={ua:q.multiply(new g.THREE.Quaternion(...j.ua)).toArray(),hq:j.hq,way:0};go=1;}}if(!go)break;B.pose(P);}
   A.push(cp(B.Js));(this.pal=this.pal||[]).push(['L','R'].map(s=>B.p[B.ix['f31'+s]].clone().lerp(B.p[B.ix['hand'+s]],.25).addScaledVector(B.side[s].n0.clone().applyQuaternion(B.q[B.ix['hand'+s]]),.03)));at.push(JT.map(j=>B.p[B.ix[j]].clone()));}
  // a straight arm starts out turned the way the bent arm next to it needs, so a palm-up grip stays palm-up on the way
  for(let i=0;i<=n;i++)for(const s of'LR'){const j=A[i][s];if(j.fl>=55)continue;for(const x of[i+1,i-1]){const q=A[x]&&A[x][s];if(!q||q.fl<j.fl+15||Math.abs(q.tw)<60||Math.sign(q.tw)===Math.sign(j.tw)||Math.abs(q.tw-j.tw)<150)continue;
    const P=cp(K[i]);P.fast=!!mv.tm;g.settle(B,P);const v=B.Ws[s].clone().sub(B.Ss[s]).normalize().applyQuaternion(B.q[B.ix.chest].clone().invert()),r=new g.THREE.Quaternion().setFromAxisAngle(v,(j.tw-Math.sign(q.tw)*80)*D);
    for(const o of'LR')P['hand'+o].J={ua:A[i][o].ua,hq:A[i][o].hq,way:0};P['hand'+s].J.ua=r.multiply(new g.THREE.Quaternion(...j.ua)).toArray();B.pose(P);const J=cp(B.Js[s]);if(Math.abs(J.tw-q.tw)<Math.abs(j.tw-q.tw))A[i][s]=J;break;}}
  // a rotation and its opposite sign are the same: keep neighbours on the same side so nothing takes the long way round. A palm turns over through thumb-up, never past the end of what a forearm can do
  for(let i=1;i<=n;i++)for(const s of'LR'){const p=A[i-1][s],q=A[i][s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3],mid=e=>Math.abs(B.twist1(s,p.hr.map((x,c)=>x+e*q.hr[c]))),turn=p.tw*q.tw<0&&Math.abs(p.tw-q.tw)>140&&Math.abs(dot(p.hq,q.hq))<.8;
   if(dot(p.ua,q.ua)<0)q.ua=q.ua.map(x=>-x);if(turn?mid(-1)<mid(1):dot(p.hr,q.hr)<0)q.hr=q.hr.map(x=>-x);
   // the hand in the room turns the same way as the hand on its forearm, unless it holds on to something that stays put
   const Qn=x=>new g.THREE.Quaternion(...x),d=dot(p.hq,q.hq),F=x=>Qn(x.hq).multiply(Qn(x.hr).invert()).toArray();if(Math.abs(d)>.8?d<0:dot(F(p),F(q))<0)q.hq=q.hq.map(x=>-x);}
  const far=(a,b)=>a.reduce((m,p,i)=>Math.max(m,p.distanceTo(b[i])),0),dist=this.dist=[];for(let i=0;i<n;i++)dist.push(far(at[i],at[i+1]));
  if(mv.tm)this.T=mv.tm;else{const T=this.T=[0];for(let i=0;i<n;i++)T.push(T[i]+clamp(.42+.85*dist[i],.45,1.6));}
  // feet and hands that change place on the floor are picked up and put down, one after the other
  const y0=.105,st=this.step=[];for(let i=0;i<n;i++){const o={},a=K[i],b=K[i+1];for(const s of'LR'){const p=a['leg'+s].ankle,q=b['leg'+s].ankle;if(p&&q&&Math.max(p[1],q[1])<.17){const d=Math.hypot(p[0]-q[0],p[2]-q[2]);if(d>.035)o['f'+s]=Math.min(.10,.025+.2*d);}
    const h=a['hand'+s],k=b['hand'+s];if(!a.arm&&Math.max(h.p[1],k.p[1])<y0){const d=Math.hypot(h.p[0]-k.p[0],h.p[2]-k.p[2]);if(d>.035)o['h'+s]=Math.min(.09,.03+.2*d);}
    // a hand leaving the floor is lifted before it travels, and comes down onto its spot
    else if(!a.arm&&!mv.tm&&!mv.glide&&Math.min(h.p[1],k.p[1])<y0&&Math.abs(h.p[1]-k.p[1])>.06&&Math.hypot(h.p[0]-k.p[0],h.p[2]-k.p[2])>.05)o['u'+s]=h.p[1]<k.p[1]?1:-1;
    if(mv.tm&&!mv.glide){if(p&&q&&Math.min(p[1],q[1])<.095&&Math.abs(p[1]-q[1])>.03)o['v'+s]=p[1]<q[1]?1:-1;if(!a.arm&&!b.arm&&Math.min(h.p[1],k.p[1])<.062&&Math.abs(h.p[1]-k.p[1])>.05)o['x'+s]=h.p[1]<k.p[1]?1:-1;}}
   // a leg swinging free of the floor bends a little on the way so the foot clears it
   for(const s of'LR'){const p=a['leg'+s],q=b['leg'+s];if(p.ankle||q.ankle||mv.tm)continue;const j=JT.indexOf('foot'+s),A=at[i][j],Z=at[i+1][j];if(Math.min(A.y,Z.y)<.13&&Math.hypot(A.x-Z.x,A.z-Z.z)>.12)o['k'+s]=20;}
   o.two=!!(o.fL&&o.fR);o.twoh=!!(o.hL&&o.hR);st.push(mv.glide?{}:o);}
  // a one-way move that ends somewhere else fades back to its start
  this.cut=false;if(mv.tm&&n){const a=at[0],b=at[n],r=b[b.length-1].clone().sub(a[a.length-1]);if(mv.tk){r.x=mv.tk[1][0]-mv.tk[0][0];r.z=mv.tk[1][1]-mv.tk[0][1];r.y=0;}else r.set(0,0,0);this.cut=a.some((p,i)=>p.clone().add(r).distanceTo(b[i])>.02)||(mv.tk&&mv.props.length>0&&r.length()>.02)||mv.props.some(p=>p[0]==='sph'&&p[5]!==undefined);}
 }
 /** u runs along the key positions, 0 to n-1 */
 at(u,breath=0){const K=this.mv.keys,n=K.length-1;u=clamp(u,0,n);this.u=u;const i=Math.min(Math.max(0,n-1),Math.floor(u)),t=u-i;
  const T=this.mv.tm,TT=this.T,h=(j,k)=>Math.max(.05,TT[Math.min(n,k)]-TT[Math.max(0,j)]),e=K[Math.min(n,i+1)],hs=[h(i-1,i),h(i,i+1),h(i+1,i+2)],cy=this.mv.cyc,nb=X=>[X[i?i-1:cy?n-1:0],X[i],X[Math.min(n,i+1)],X[i+2<=n?i+2:cy?i+2-n:n]];if(cy){if(!i)hs[0]=T[n]-T[n-1];if(i===n-1)hs[2]=T[1]-T[0];}
  const P=n?cam(...nb(K),t,hs):JSON.parse(JSON.stringify(K[0]));
  const way=this.mv.way;for(const s of'LR'){const j=n?cam(...nb(this.J.map(x=>x[s])),t,hs):{...this.J[0][s]};const w=way&&way[i];j.way=(Array.isArray(w)?w[s==='L'?0:1]:w)?1:0;P['hand'+s].J=j;}
  // a detour that carries the hands around the body between two positions
  const by=this.mv.by&&this.mv.by[i];if(by&&!this.raw){const w=16*t*t*(1-t)*(1-t);for(const s of'LR')if(by[s])for(let c=0;c<3;c++)P['hand'+s].p[c]+=by[s][c]*w;}
  if(this.mv.sf&&!this.raw){const f=this.mv.sf,x=Math.min(u*8,n*8),j=Math.min(Math.floor(x),n*8-1),w=x-j;for(const s of'LR')if(f[s])P['hand'+s].sf=[0,1,2].map(c=>f[s][j*3+c]*(1-w)+f[s][j*3+3+c]*w);}
  if(P.arm){const a=K[i].arm,b=e.arm;P.arm.r=Math.min(.995,Math.max(Math.min(a.r,b.r),Math.min(Math.max(a.r,b.r),P.arm.r)));}
  if(T){this.s=(T[i]+(T[Math.min(n,i+1)]-T[i])*t)/T[n];if(!e.ct||!K[i].ct||e.ct[0]!==K[i].ct[0])delete P.ct;for(const s of['handL','handR'])if(!K[i][s].xr||!e[s].xr)delete P[s].xr;}
  const S=this.step[i];if(S&&!this.raw){const go=(key,s,h,two,tm)=>{const a=K[i][key+s],b=e[key+s],k=key==='leg'?'ankle':'p',first=s==='L',w=two&&!tm?ease(clamp(first?t/.52:(t-.48)/.52,0,1)):ease(t),x=two&&!tm?clamp(first?t/.52:(t-.48)/.52,0,1):t,q=P[key+s][k],l=4*x*(1-x);
    for(const c of[0,2])q[c]=a[k][c]+(b[k][c]-a[k][c])*w;q[1]=a[k][1]+(b[k][1]-a[k][1])*w+h*l*l*(2-l);};
   for(const s of'LR'){if(S['k'+s]){const l=4*t*(1-t),L=P['leg'+s];L.hip+=S['k'+s]*l;L.knee+=2*S['k'+s]*l;}if(S['f'+s])go('leg',s,S['f'+s],S.two,T);if(S['h'+s])go('hand',s,S['h'+s],S.twoh,T);
    const U=S['u'+s];if(U){const a=K[i]['hand'+s].p,b=e['hand'+s].p,x=U>0?t:1-t,lo=U>0?a:b,hi=U>0?b:a,q=P['hand'+s].p,J=P['hand'+s].J,w=ease(clamp((x-.12)/.88,0,1)),v=Math.max(ease(x),Math.min(1,.06/Math.abs(hi[1]-lo[1]))*ease(clamp(x/.22,0,1)));for(const c of[0,2])q[c]=lo[c]+(hi[c]-lo[c])*w;q[1]=lo[1]+(hi[1]-lo[1])*v;if(J.way)J.way=ease(clamp((x-.06)/.34,0,1));}
    // at speed: a foot or hand coming down stands still from the moment it lands, and one leaving does not drag
    for(const[k,n,key]of[['v','leg','ankle'],['x','hand','p']]){const U=S[k+s];if(!U)continue;const lo=(U>0?K[i]:e)[n+s][key],w=ease(clamp((U>0?t:1-t)/.4,0,1)),q=P[n+s][key];for(const c of[0,2])q[c]=lo[c]+(q[c]-lo[c])*w;if(n==='hand'&&P[n+s].J.way)P[n+s].J.way=w;}}}
  P.fast=!!T;
  if(breath){P.spine[2]-=breath*.9;if(P.sh)P.sh.el+=breath*.9;}
  g.settle(this.body,P);
  // a grip that turns around its bar between two positions stays on the bar: the wrist gives way, not the palm
  if(n&&!P.arm&&!this.raw&&t>0&&t<1){const B=this.body;let go=0;[0,1].forEach(j=>{const s='LR'[j],a=this.pal[i][j],b=this.pal[Math.min(n,i+1)][j],H=P['hand'+s];if(a.distanceTo(b)>.012||a.y<.12||H.J&&H.J.way||H.free)return;
    const h=B.p[B.ix['f31'+s]].clone().lerp(B.p[B.ix['hand'+s]],.25).addScaledVector(B.side[s].n0.clone().applyQuaternion(B.q[B.ix['hand'+s]]),.03),f=H.sf||[0,0,0],c=a.clone().lerp(b,t).sub(h);c.x+=f[0];c.y+=f[1];c.z+=f[2];if(c.length()<.006)return;H.sf=[f[0]+c.x,f[1]+c.y,f[2]+c.z];go=1;});
   if(go)g.settle(B,P);}
  this.body.skin();this.P=P;
  const F=this.mv.ph,f=F[i]+((F[i+1]??F[i])-F[i])*t,N=this.ph.length;this.f=f;const lo=clamp(Math.floor(f),0,N-1),hi=clamp(lo+1,0,N-1),w=clamp(f-lo,0,1),a=this.ph[lo].m,b=this.ph[hi].m,m={};
  const pre=f<0?1+.75*f:1;for(const k of new Set([...Object.keys(a),...Object.keys(b)]))m[k]=((a[k]||0)*(1-w)+(b[k]||0)*w)*pre;
  this.m=m;this.body.activate(m);const B=this.body.U.uBulge.value;this.body.groups.forEach((gr,j)=>B[j]=j>2?.0045*(m[gr]||0):0);
  for(const d of this.dyn)d();}
 /** seconds up and back down: a move with several positions takes as long as its distances need */
 get span(){const n=this.mv.keys.length-1,s=Math.max(1,Math.min(n,3)*.72);return n>1?Math.max(s,this.T[n]/1.15):s;}
 /** seconds for a full cycle, and where the move is at second t */
 get total(){if(this.mv.cyc)return this.mv.tm[this.mv.keys.length-1];if(this.mv.tm)return .5+this.mv.tm[this.mv.keys.length-1]+.9;const s=this.span;return this.mv.hold?(this.mv.still?4:1.2*s+3.4+1.1*s+.5):.4+1.15*s+.45+1.7*s;}
 /** x from 0 to 1 along the move, by time instead of by position */
 along(x){const T=this.T,n=T.length-1,v=(n>1?glide(x):ease(x))*T[n];if(v>=T[n])return n;let i=0;while(i<n-1&&T[i+1]<=v)i++;return i+(v-T[i])/(T[i+1]-T[i]);}
 where(t){const n=this.mv.keys.length-1,s=this.span;t=((t%this.total)+this.total)%this.total;
  if(this.mv.tm){const T=this.mv.tm;if(!this.mv.cyc)t-=.5;if(t<=0)return[0,0];if(t>=T[n])return[n,0];let i=0;while(T[i+1]<=t)i++;return[i+(t-T[i])/(T[i+1]-T[i]),0];}
  if(this.mv.still)return[n*(.5-.5*Math.cos(t/4*Math.PI*2)),0];
  if(this.mv.hold){if(t<.5)return[0,0];t-=.5;if(t<1.2*s)return[this.along(t/(1.2*s)),0];t-=1.2*s;if(t<3.4)return[n,Math.sin(t/3.4*Math.PI*2)];t-=3.4;return[this.along(1-clamp(t/(1.1*s),0,1)),0];}
  const up=this.mv.slow?1.9*s:1.15*s,dn=this.mv.slow?1.0*s:1.7*s;if(t<.4)return[0,0];t-=.4;if(t<up)return[this.along(t/up),0];t-=up;if(t<.45)return[n,0];t-=.45;return[this.along(1-clamp(t/dn,0,1)),0];}
 /** how visible the figure is at second t: a one-way move fades out and in where it starts over */
 fade(t){return this.cut?ss(0,.28,t)*ss(0,.32,this.total-.04-t):1;}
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
   if(k==='belt'){const c=[-1,1].map(()=>add(cyl(.006,ch))),pl=add(cyl(.13,dk)),hb=add(cyl(.02,ch));this.dyn.push(()=>{const p=B.p[0],q=B.q[0],w=(x,y,z)=>V(x,y,z).applyQuaternion(q).add(p);const lo=w(0,-.05,.15);lo.y-=.36;lo.z+=.03;c.forEach((o,i)=>span(o,w((i?1:-1)*.06,.0,.15),lo));const m=lo.clone();m.y-=.11;span(pl,m.clone().add(V(-.02,0,0)),m.clone().add(V(.02,0,0)));span(hb,m.clone().add(V(-.03,0,0)),m.clone().add(V(.03,0,0)));});}
   if(k==='cable'){const[y,z,hw=.32,pz]=a,Z=pz===undefined?z:pz;cy([0,0,Z],[0,y+.1,Z],.04,st);cy([-.35,.02,Z],[.35,.02,Z],.03,st);if(pz!==undefined)cy([0,y+.06,Z],[0,y+.06,z-.1],.03,st);const pu=add(cyl(.05,dk));span(pu,V(-.02,y,z-.06),V(.02,y,z-.06));const l=add(cyl(.004,ch)),b=add(cyl(.014,ch));this.dyn.push(()=>{const L=hand('L'),R=hand('R'),m=L.clone().add(R).multiplyScalar(.5);const q=B.q[B.ix.handL],n=B.side.L.n0.clone().applyQuaternion(q);n.x=0;m.addScaledVector(n,.03);const w=Math.max(hw,Math.abs(L.x-R.x)/2+.09);span(b,V(-w,m.y,m.z),V(w,m.y,m.z));span(l,m,V(0,y,z-.06));});}
   // gym equipment
   const palm=s=>{const c=hand(s),q=B.q[B.ix['hand'+s]];return c.addScaledVector(B.side[s].n0.clone().applyQuaternion(q),.03);};
   if(k==='bb'){const[R=.225,half=1.08,gap=.66,np=2]=a,b=add(cyl(.014,ch)),sl=[0,1].map(()=>add(cyl(.024,ch))),pl=[];for(let i=0;i<np*2;i++)pl.push(add(cyl(i<2?R:R*.82,dk)));
    this.dyn.push(()=>{const L=palm('L'),Rr=palm('R'),m=L.clone().add(Rr).multiplyScalar(.5),ax=L.clone().sub(Rr);ax.z*=.0;if(ax.lengthSq()<1e-6)ax.set(1,0,0);ax.normalize();const e=t=>m.clone().addScaledVector(ax,t);span(b,e(-half),e(half));sl.forEach((o,i)=>{const s=i?1:-1;span(o,e(s*gap),e(s*half));});pl.forEach((o,i)=>{const s=i%2?1:-1,n=i>>1,t0=gap+.012+n*.05;span(o,e(s*t0),e(s*(t0+.042)));});});}
   if(k==='kb'){const bl=add(new TH.Mesh(new TH.SphereGeometry(.095,24,16),dk)),hd=add(new TH.Mesh(new TH.TorusGeometry(.055,.014,12,28),ch));this.dyn.push(()=>{const m=palm('L').add(palm('R')).multiplyScalar(.5),q=B.q[B.ix.handL],d=B.side.L.d0.clone().applyQuaternion(q);d.x=0;d.normalize();hd.position.copy(m).addScaledVector(d,.045);hd.quaternion.setFromUnitVectors(V(0,0,1),V(1,0,0));hd.rotateOnWorldAxis(V(1,0,0),Math.atan2(d.z,-d.y));bl.position.copy(m).addScaledVector(d,.17);});}
   if(k==='slab'){const[y0,z0,y1,z1,hw=.2,th=.07]=a,len=Math.hypot(y1-y0,z1-z0),o=new TH.Mesh(new TH.BoxGeometry(hw*2,th,len),pad);o.position.set(0,(y0+y1)/2,(z0+z1)/2);o.rotation.x=-Math.atan2(y1-y0,z1-z0);add(o);}
   if(k==='rod'){const[x0,y0,z0,x1,y1,z1,r=.02,both=1]=a;cy([x0,y0,z0],[x1,y1,z1],r,st);if(both&&(x0||x1))cy([-x0,y0,z0],[-x1,y1,z1],r,st);}
   if(k==='roller'){const[al,fr,py,pz]=a,o=add(cyl(.055,pad)),arm=py===undefined?null:[0,1].map(()=>add(cyl(.016,st)));this.dyn.push(()=>{const A=B.p[B.ix.footL],K=B.p[B.ix.shinL],d=A.clone().sub(K);d.x=0;d.normalize();const m=V(0,A.y,A.z).addScaledVector(d,-al).add(V(0,d.z,-d.y).multiplyScalar(fr));span(o,V(-.24,m.y,m.z),V(.24,m.y,m.z));if(arm)arm.forEach((c,i)=>{const x=(i?1:-1)*.262;span(c,V(x,m.y,m.z),V(x,py,pz));});});}
   if(k==='sled'){const[ny,nz]=a,o=add(new TH.Mesh(new TH.BoxGeometry(.62,.035,.46),st));this.dyn.push(()=>{const t=B.p[B.ix.toeL],f=B.p[B.ix.footL],n=V(0,ny,nz).normalize(),m=a[2]?t:t.clone().add(f).multiplyScalar(.5);o.position.set(0,m.y,m.z).addScaledVector(n,a[2]||.07);o.quaternion.setFromUnitVectors(up,n);});}
   if(k==='xcable'){const[y,x,z=0]=a;for(const s of'LR'){const sg=s==='L'?1:-1;cy([sg*x,0,z],[sg*x,Math.max(y,.3)+.1,z],.04,st,{fade:1,side:sg});cy([sg*x,.02,z-.3],[sg*x,.02,z+.3],.03,st,{fade:1,side:sg});const pu=add(cyl(.045,dk));span(pu,V(sg*x-.02*sg,y,z-.02),V(sg*x-.02*sg,y,z+.02));const l=add(cyl(.004,ch)),hd=add(cyl(.013,ch));this.dyn.push(()=>{const c=palm(s),q=B.q[B.ix['hand'+s]],axd=B.side[s].d0.clone().cross(B.side[s].n0).normalize().applyQuaternion(q);span(hd,c.clone().addScaledVector(axd,-.06),c.clone().addScaledVector(axd,.06));span(l,c,V(sg*(x-.05),y,z));});}}
   if(k==='pad'){const p=box(0,0,0,.5,.07,.42,pad),c=add(cyl(.03,st)),ar=add(new TH.Mesh(new TH.ConeGeometry(.035,.08,20),blue)),as=add(cyl(.011,blue));this.dyn.push(()=>{const l=B.p[B.ix.shinL],r=B.p[B.ix.shinR],y=Math.min(l.y,r.y)-.095,z=(l.z+r.z)/2-.06;p.position.set(0,y,z);span(c,V(0,0,z),V(0,y-.03,z));ar.position.set(.36,y+.16,z);span(as,V(.36,y-.06,z),V(.36,y+.12,z));});}
   if(k==='slider'){const o=['L','R'].map(()=>add(cyl(.09,dk)));this.dyn.push(()=>['L','R'].forEach((s,i)=>{const f=B.p[B.ix['foot'+s]];span(o[i],V(f.x,.002,f.z-.03),V(f.x,.016,f.z-.03));}));}
   if(k==='anchor'){const o=box(0,0,0,.52,.09,.12,pad);this.dyn.push(()=>{const f=B.p[B.ix.footL];o.position.set(0,f.y+.10,f.z+.07);});}
   if(k==='rings')for(const s of'LR'){const z0=()=>this.mv?this.mv.keys[0].handL.p[2]:0;const o=add(new TH.Mesh(new TH.TorusGeometry(.105,.014,14,40),wood)),l=add(cyl(.006,pad));this.dyn.push(()=>{const c=hand(s),q=B.q[B.ix['hand'+s]],x=B.side[s].d0.clone().cross(B.side[s].n0).normalize().applyQuaternion(q),n=B.side[s].n0.clone().applyQuaternion(q);c.addScaledVector(n,.03);const f=V(x.x,0,x.z).normalize();o.position.set(c.x,c.y+.105,c.z);o.quaternion.setFromRotationMatrix(new TH.Matrix4().makeBasis(f,up,f.clone().cross(up)));span(l,V(c.x,c.y+.21,c.z),V((s==='L'?1:-1)*.36,4.3,z0()));});}
   // ---- the library's equipment. A point is a palm (L, R), their middle (M), a joint name, a fixed [x,y,z], or [any of those, dx, dy, dz]
   const pt=a=>{if(a[0]==='D'){const d=B.side.L.d0.clone().applyQuaternion(B.q[B.ix.handL]);d.x=0;return pt('M').addScaledVector(d.normalize(),a[1]);}if(a[0]==='F'){const v=pt(a[1]);v.y=.015;return v;}if(a.h){const n=a.h.length-1,u=Math.min(this.u||0,n),i=Math.min(Math.floor(u),Math.max(0,n-1)),k=a.h[i],q=a.h[Math.min(i+1,n)];return pt(k).lerp(pt(q),u-i);}if(typeof a==='string')return a==='L'||a==='R'?palm(a):a==='M'?palm('L').add(palm('R')).multiplyScalar(.5):a==='A'?B.p[B.ix.footL].clone().add(B.p[B.ix.footR]).multiplyScalar(.5):B.p[B.ix[a]].clone();return typeof a[0]==='string'?pt(a[0]).add(V(a[1],a[2],a[3])):V(...a);},live=f=>{this.dyn.push(f);};
   const tan=()=>std(0xb99a6b,.9,0),grey=()=>std(0x6c7078,.95,0),red=()=>std(0xc8553d,.7,0),MAT={ch,dk,st,pad,wood,blue,get tan(){return tan();},get grey(){return grey();},get red(){return red();}};
   const axis=(ax,s)=>{if(Array.isArray(ax))return V(...ax).normalize();if(ax==='x')return V(1,0,0);if(ax==='y')return up.clone();if(ax==='z')return V(0,0,1);if(ax==='lr')return palm('L').sub(palm('R')).normalize();const h=s==='R'?'R':'L',q=B.q[B.ix['hand'+h]],o=B.side[h];return(ax==='d'?o.d0.clone():ax==='n'?o.n0.clone():o.d0.clone().cross(o.n0).normalize()).applyQuaternion(q);};
   if(k==='ln'){const[p,q,w=0]=a,o=add(cyl([.004,.009,.015,.009,.011,.022,.03][w],w===1?blue:w===2?tan():w===3?std(0xd9a441,.8,0):w===5||w===6?st:ch));live(()=>span(o,pt(p),pt(q)));}
   if(k==='tw'){const[x,z,y]=a;cy([x,0,z],[x,Math.max(y+.1,.3),z],.035,st);const dx=Math.abs(x)>.3?0:.3,dz=dx?0:.3;cy([x-dx,.02,z-dz],[x+dx,.02,z+dz],.028,st);const pu=add(cyl(.045,dk));span(pu,V(x-.025,y,z),V(x+.025,y,z));}
   if(k==='hd'){const s=a[0],o=add(cyl(.014,ch));live(()=>{const c=palm(s),x=axis('g',s);span(o,c.clone().addScaledVector(x,-.065),c.clone().addScaledVector(x,.065));});}
   if(k==='rp'){const o=['L','R'].map(()=>add(cyl(.012,dk))),e=['L','R'].map(()=>add(cyl(.024,dk))),l=add(cyl(.004,ch));live(()=>{const f=pt(a[0]),L=palm('L'),R=palm('R'),m=L.clone().add(R).multiplyScalar(.5),j=m.clone().add(f.clone().sub(m).normalize().multiplyScalar(a[1]??.17));span(l,f,j);[L,R].forEach((c,i)=>{const u=c.clone().sub(j).normalize();span(o[i],j,c);span(e[i],c.clone().addScaledVector(u,.03),c.clone().addScaledVector(u,.085));});});}
   if(k==='d1'){const s=a[0],h=add(cyl(.014,ch)),p=[add(cyl(a[1]||.045,dk)),add(cyl(a[1]||.045,dk))],w=a[2]||0;live(()=>{const c=palm(s),x=axis('g',s),e=t=>c.clone().addScaledVector(x,t);span(h,e(-.12-w),e(.12+w));span(p[0],e(-.13-w*1.6),e(-.07-w));span(p[1],e(.07+w),e(.13+w*1.6));});if(a[3])p[s==='L'?1:0].visible=false;}
   /* A held ball, bag or bell rests on the skin and never sinks into it. c: its middle, R: how thick, o.x and o.half: a bag's long axis, o.piv: a bell turns about its handle. The hands are left out. */
   const rest=(c,R,o={})=>{const w=B.cur,A=B.A.ci,Nm=B.restNo||(B.restNo=B.names.map(n=>/^(f\d|hand)/.test(n))),l=o.piv?c.distanceTo(o.piv):0,q=(o.half||0)+R,t=V(),n=V();
    for(let it=0;it<6;it++){let g=0;t.set(0,0,0);for(let j=0;j<B.n;j++){const x=c.x-w[j*3],y=c.y-w[j*3+1],z=c.z-w[j*3+2];if(x>q||x<-q||y>q||y<-q||z>q||z<-q||Nm[A[j*4]])continue;n.set(x,y,z);if(o.x){const a=n.dot(o.x);if(Math.abs(a)>o.half)continue;n.addScaledVector(o.x,-a);}
      const d=R-n.length();if(d>0){t.addScaledVector(n.normalize(),d*d);if(d>g)g=d;}}
     if(g<.006||t.lengthSq()<1e-12)break;c.addScaledVector(t.normalize(),g-.004);if(o.piv)c.sub(o.piv).setLength(l).add(o.piv);}
    return c;};
   if(k==='k1'){const[s,bu]=a,bl=add(new TH.Mesh(new TH.SphereGeometry(.092,24,16),dk)),hd=add(new TH.Mesh(new TH.TorusGeometry(.052,.014,12,28),ch));live(()=>{const two=s==='M',h=two?'L':s,c=pt(s),d=axis('d',h),n=axis('n',h),x=two?V(1,0,0):axis('g',h);if(two){d.x=0;n.x=0;}const w=bu===3?0:bu===4?ss(-.2,.6,d.y):bu?0:ss(-.25,.45,d.y),sg4=bu===4?-1:1,v=d.clone().multiplyScalar(bu===2?-1:1).multiplyScalar(1-w).addScaledVector(n,-w*.92*sg4).addScaledVector(up,-w*.45*(bu===4?-.2:1));if(!bu&&d.y<.2&&!two)v.lerp(V(0,-1,0),.35);v.addScaledVector(x,-v.dot(x)).normalize();hd.position.copy(c).addScaledVector(v,.035);hd.quaternion.setFromRotationMatrix(new TH.Matrix4().makeBasis(x,v,x.clone().cross(v)));rest(bl.position.copy(c).addScaledVector(v,.155),.092,{piv:c});v.subVectors(bl.position,c).normalize();x.addScaledVector(v,-x.dot(v)).normalize();hd.position.copy(c).addScaledVector(v,.035);hd.quaternion.setFromRotationMatrix(new TH.Matrix4().makeBasis(x,v,x.clone().cross(v)));});}
   if(k==='kp'){/* a kettlebell passed from hand to hand: who holds it at each position */const p={h:a[0]},bl=add(new TH.Mesh(new TH.SphereGeometry(.092,24,16),dk)),hd=add(new TH.Mesh(new TH.TorusGeometry(.052,.014,12,28),ch)),v=V(...(a[1]||[0,-1,0]));live(()=>{const c=pt(p);rest(bl.position.copy(c).addScaledVector(v,.155),.092,{piv:c});hd.position.copy(c).lerp(bl.position,.226);});}
   if(k==='kf'){const[x,z]=a,bl=add(new TH.Mesh(new TH.SphereGeometry(.10,24,16),dk)),hd=add(new TH.Mesh(new TH.TorusGeometry(.058,.015,12,28),ch));bl.position.set(x,.095,z);hd.position.set(x,.215,z);hd.rotation.y=a[2]||0;}
   if(k==='b1'){const[p,ax='g',R=.2,half=1.0,gap=.6]=a,b=add(cyl(.014,ch)),pl=[0,1,2,3].map(()=>add(cyl(R,dk)));live(()=>{const m=pt(p),x=axis(ax,p),e=t=>m.clone().addScaledVector(x,t);span(b,e(-half),e(half));pl.forEach((o,i)=>{const s=i%2?1:-1,t=gap+(i>>1)*.05;span(o,e(s*t),e(s*(t+.042)));});});}
   if(k==='lm'){const[px,py,pz,ext=.12,R=.19]=a,b=add(cyl(.016,ch)),e=add(cyl(.026,ch)),pl=[0,1].map(()=>add(cyl(R,dk)));cy([px,0,pz],[px,py+.03,pz],.05,st);live(()=>{const o=V(px,py,pz),m=pt(a[5]||'M'),u=m.clone().sub(o),l=u.length();u.normalize();const q=t=>o.clone().addScaledVector(u,t),p0=a[6]?-a[6]:.13;span(b,o,q(l+ext));span(e,q(l+ext-.02),q(l+ext+.3));pl.forEach((z,i)=>span(z,q(l+p0+ext+i*.05),q(l+p0+ext+.042+i*.05)));});}
   if(k==='disc'){const[p,ax,R=.17,th=.04,mat='dk',off=0]=a,o=add(cyl(R,MAT[mat])),c=add(cyl(R*.16,ch));live(()=>{const m=pt(p),x=axis(ax,typeof p==='string'?p:p[0]);if(off)m.addScaledVector(x,off);span(o,m.clone().addScaledVector(x,-th/2),m.clone().addScaledVector(x,th/2));span(c,m.clone().addScaledVector(x,-th/2-.004),m.clone().addScaledVector(x,th/2+.004));});}
   if(k==='sph'){const[p,r,mat='red',off=[0,0,0],rel,v,p0]=a,o=add(new TH.Mesh(new TH.SphereGeometry(r,28,20),MAT[mat]));if(rel!==undefined)o.userData.nobb=1;live(()=>{if(rel!==undefined&&this.u>rel){const T=this.mv.tm,i=Math.floor(Math.min(this.u,this.mv.keys.length-1.001)),t=T?(T[i]+(T[i+1]-T[i])*(this.u-i)-T[rel])/1.3:(this.u-rel)*.5;o.position.set(p0[0]+v[0]*t,Math.max(r,p0[1]+v[1]*t-4.9*t*t),p0[2]+v[2]*t);}else rest(o.position.copy(pt(p)).add(V(...off)),r);});}
   if(k==='cyl'){const[p,r,half,ax='x',mat='dk']=a,o=add(cyl(r,MAT[mat]));const hug=r>=.1&&mat!=='wood'&&(p==='M'||p[0]==='M');live(()=>{const m=pt(p),x=axis(ax,p);if(hug)rest(m,r,{x,half});span(o,m.clone().addScaledVector(x,-half),m.clone().addScaledVector(x,half));});}
   if(k==='bx'){const[x0,x1,y0,y1,z0,z1,mat='pad']=a;box((x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,MAT[mat]);}
   if(k==='cone'){const[x,z,h=.3]=a,o=add(new TH.Mesh(new TH.ConeGeometry(h*.32,h,24),std(0xff7a2f,.7,0)));o.position.set(x,h/2,z);box(x,.01,z,h*.8,.02,h*.8,std(0xff7a2f,.7,0));}
   if(k==='hur'){const[x,z,h,ax='x']=a,w=.42,q=t=>ax==='x'?[x+t,z]:[x,z+t];for(const s of[-w,w]){const[c,e]=q(s);cy([c,0,e],[c,h,e],.013,st);if(ax==='x')cy([c,.012,e-.14],[c,.012,e+.14],.012,st);else cy([c-.14,.012,e],[c+.14,.012,e],.012,st);}const A=q(-w),Z=q(w);cy([A[0],h,A[1]],[Z[0],h,Z[1]],.016,std(0xffe03d,.6,0));}
   if(k==='smith'){const z=a[0];for(const s of[-1,1]){const f={fade:1,side:s};cy([s*.60,0,z],[s*.60,2.15,z],.02,ch,f);cy([s*.60,.02,z-.35],[s*.60,.02,z+.35],.03,st,f);}cy([-.60,2.15,z],[.60,2.15,z],.024,st);}
   if(k==='rack'){const[z,y,w=.55]=a;for(const s of[-1,1]){const f={fade:1,side:s};cy([s*w,0,z],[s*w,2.1,z],.028,st,f);if(y)cy([s*w,y,z-.08],[s*w,y,z+.34],.018,ch,f);cy([s*w,.02,z-.35],[s*w,.02,z+.35],.03,st,f);}}
   if(k==='lev'){const[px,py,pz,s0='LR',mid,zb=-.68]=a;const lo=py<.5||pz>.2&&a[5]===undefined,zf=lo?pz:zb;for(const sg of[-1,1]){if(!lo)cy([sg*px,py,pz],[sg*px,py,zb],.022,st);cy([sg*px,0,zf],[sg*px,py,zf],.028,st);cy([sg*px,.02,zf-.22],[sg*px,.02,zf+.22],.024,st);}if(!lo)cy([-px,py,zb],[px,py,zb],.024,st);for(const s of s0){const sg=s==='L'?1:-1,o=add(cyl(.02,st)),h=add(cyl(.017,dk)),j=mid?add(cyl(.02,st)):0;const pv=add(cyl(.04,dk));span(pv,V(sg*px-.03,py,pz),V(sg*px+.03,py,pz));live(()=>{const c=palm(s),x=axis('g',s),e=c.clone().addScaledVector(x,Math.sign(x.x*sg||1)*.09);span(h,c.clone().addScaledVector(x,-.09),c.clone().addScaledVector(x,.09));if(mid){const m=e.clone().add(V(...mid).multiply(V(sg,1,1)));span(o,V(sg*px,py,pz),m);span(j,m,e);}else span(o,V(sg*px,py,pz),e);});}}
   if(k==='rodp'){const[p,q,r=.02,mat='st',ext=0]=a,o=add(cyl(r,MAT[mat]));live(()=>{const A=pt(p),Z=pt(q);if(ext)Z.addScaledVector(Z.clone().sub(A).normalize(),ext);span(o,A,Z);});}
   // a cuff around one ankle and the band, strap or cable that pulls on it: side, far end, 1 band / 3 strap / 0 cable
   if(k==='cuf'){const[s,q,w=0,up=.05,r=.049]=a,o=add(cyl(r,w===1?blue:w===3?std(0xd9a441,.8,0):dk)),l=add(cyl([.004,.009,.015,.009][w],w===1?blue:w===3?std(0xd9a441,.8,0):ch));live(()=>{o.userData.wrap=1;const A=B.p[B.ix['foot'+s]],d=A.clone().sub(B.p[B.ix['shin'+s]]).normalize(),c=A.clone().addScaledVector(d,-up),z=pt(q),v=z.clone().sub(c);v.addScaledVector(d,-v.dot(d)).normalize();span(o,c.clone().addScaledVector(d,-.024),c.clone().addScaledVector(d,.024));span(l,c.addScaledVector(v,r-.001),z);});}
   // a loop of band from each ring down under the feet
   if(k==='rbd')for(const s of'LR'){const o=add(cyl(.009,blue));live(()=>{const f=B.p[B.ix['toe'+s]].clone().lerp(B.p[B.ix['foot'+s]],.35);f.y-=.045;span(o,palm(s),f);});}
   if(k==='chn')for(const s of[-1,1]){const o=add(cyl(.018,std(0x9aa3ae,.4,.8))),h=add(cyl(.05,std(0x9aa3ae,.5,.8)));live(()=>{const L=palm('L'),R=palm('R'),m=L.clone().add(R).multiplyScalar(.5),x=L.sub(R).normalize(),e=m.addScaledVector(x,s*(a[0]||.93));span(o,e,V(e.x,.02,e.z));span(h,V(e.x,.0,e.z),V(e.x,.035,e.z));});}
   if(k==='bnd'){const[y,z,x=.93,x2]=a;for(const s of[-1,1]){const o=add(cyl(.011,blue));live(()=>{const L=palm('L'),R=palm('R'),m=L.clone().add(R).multiplyScalar(.5),q=L.sub(R).normalize();span(o,m.addScaledVector(q,s*x),V(s*(x2??x),y,z??m.z));});if(!a[4]){const w=box(s*(x2??x),y>1?y+.03:.05,z??0,.12,y>1?.06:.1,.2,st);if(z===undefined||z===null)live(()=>{w.position.z=pt('M').z;});}}}
   if(k==='trap'){const o=[...Array(6)].map(()=>add(cyl(.016,ch))),h=[0,1].map(()=>add(cyl(.016,ch))),sl=[0,1].map(()=>add(cyl(.024,ch))),pl=[0,1,2,3].map(()=>add(cyl(.225,dk)));live(()=>{const L=palm('L'),R=palm('R'),y=(L.y+R.y)/2,z=(L.z+R.z)/2,x=Math.max(.3,(L.x-R.x)/2),C=[[x,.30],[x+.32,0],[x,-.30],[-x,-.30],[-x-.32,0],[-x,.30]].map(([a,b])=>V(a,y,z+b));o.forEach((c,i)=>span(c,C[i],C[(i+1)%6]));h.forEach((c,i)=>span(c,V(i?x:-x,y,z-.30),V(i?x:-x,y,z+.30)));sl.forEach((c,i)=>{const s=i?1:-1;span(c,V(s*(x+.32),y,z),V(s*(x+.68),y,z));});pl.forEach((c,i)=>{const s=i%2?1:-1,t=x+.38+(i>>1)*.05;span(c,V(s*t,y,z),V(s*(t+.042),y,z));});});}
   if(k==='frame'){const o=[...Array(4)].map(()=>add(cyl(.02,st))),pl=[...Array(4)].map(()=>add(cyl(.2,dk))),f=a[0]||.55,bk=a[1]||.55;live(()=>{const L=palm('L'),R=palm('R'),e=(c,t)=>V(c.x,c.y,c.z+t);span(o[0],e(L,-bk),e(L,f));span(o[1],e(R,-bk),e(R,f));span(o[2],e(L,-bk),e(R,-bk));if(a[2])span(o[3],e(L,f),e(R,f));else span(o[3],e(L,-bk),e(R,-bk));pl.forEach((p,i)=>{const c=i%2?L:R,t=i<2?-bk+.12:f-.14;span(p,V(c.x+(i%2?.06:-.06),c.y,c.z+t),V(c.x+(i%2?.12:-.12),c.y,c.z+t));});});}
   if(k==='yoke'){const o=[...Array(7)].map(()=>add(cyl(.028,st))),pl=[0,1,2,3].map(()=>add(cyl(.2,dk)));live(()=>{const c=B.p[B.ix.chest],y=pt('M').y,z=c.z-.10,x=.62,b=.05+Math.max(0,B.p[B.ix.footL].y*0+.04);span(o[0],V(-x,y+.02,z),V(x,y+.02,z));[-x,x].forEach((s,i)=>{span(o[1+i],V(s,b,z),V(s,y+.35,z));span(o[3+i],V(s,b,z-.42),V(s,b,z+.42));});span(o[5],V(-x,y+.35,z),V(x,y+.35,z));span(o[6],V(-x,y+.02,z),V(x,y+.02,z));pl.forEach((p,i)=>{const s=i%2?1:-1;span(p,V(s*(x+.05),b+.18,z+(i<2?-.24:.24)),V(s*(x+.10),b+.18,z+(i<2?-.24:.24)));});});}
   if(k==='sl2'){const[dz,posts]=a,g0=new TH.Group();const bb=(x,y,z,X,Y,Z,m)=>{const o=new TH.Mesh(new TH.BoxGeometry(X,Y,Z),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g0.add(o);},cc=(A,Z,r,m)=>{const o=cyl(r,m);span(o,V(...A),V(...Z));o.castShadow=true;g0.add(o);};for(const s of[-1,1]){bb(s*.28,.03,0,.07,.06,.95,st);if(posts)cc([s*.28,.05,-.38],[s*.28,1.05,-.38],.022,ch);}bb(0,.08,0,.56,.04,.5,st);cc([0,.10,.05],[0,.42,.05],.024,ch);cc([0,.10,.05],[0,.145,.05],.22,dk);cc([0,.15,.05],[0,.195,.05],.22,dk);cc([0,.20,.05],[0,.245,.05],.22,dk);G.add(g0);live(()=>{g0.position.set(0,0,(typeof a[2]==='string'?pt(a[2]).z:a[2]||0)+dz);});}
   if(k==='water'){const o=new TH.Mesh(new TH.BoxGeometry(1.5,.02,2.9),new TH.MeshStandardMaterial({color:0x2f8fd0,roughness:.25,transparent:true,opacity:.38,depthWrite:false}));o.position.set(0,a[0],.15);add(o);o.castShadow=false;}
   if(k==='jr'){const n=40,o=[...Array(n)].map(()=>add(cyl(.007,blue)));live(()=>{const L=palm('L'),R=palm('R'),w=(this.u||0)/(this.mv.keys.length-1)*Math.PI*2*a[0],P=i=>{const f=i/n,b=Math.pow(Math.sin(Math.PI*f),.42),c=Math.cos(w);return V(L.x+(R.x-L.x)*f,L.y+(R.y-L.y)*f+b*c*(c<0?L.y-.018:1.12),L.z+(R.z-L.z)*f+b*Math.sin(w)*.95);};o.forEach((z,i)=>span(z,P(i),P(i+1)));});}
   if(k==='bro'){const n=16,o=['L','R'].map(()=>[...Array(n)].map(()=>add(cyl(.02,tan()))));const an=cy([-.1,.05,a[0]],[.1,.05,a[0]],.05,st);live(()=>{['L','R'].forEach((s,j)=>{const c=palm(s),sg=j?-1:1,P=i=>{const f=i/n,w=Math.sin(f*17-(this.u||0)*Math.PI*1.0+(a[1]?j*Math.PI:0))*.16*Math.sin(Math.PI*Math.min(1,f*1.15))*(1-f);return V(c.x*(1-f)+sg*.05*f,Math.max(.03,c.y*Math.pow(1-f,2.2)+.03+w),c.z+(a[0]-c.z)*f);};o[j].forEach((z,i)=>span(z,P(i),P(i+1)));});});}
   if(k==='tire'){const[R,th,hz]=a,o=add(new TH.Mesh(new TH.TorusGeometry(R-.13,.13,18,48),std(0x1b1d21,.95,0)));o.scale.z=th/.26;live(()=>{const h=pt('M'),t=Math.max(0,Math.min(Math.PI/2,Math.atan2(h.y-.10,hz-h.z)));o.position.set(0,R*Math.sin(t)+th/2*Math.cos(t),hz-R*Math.cos(t)+th/2*Math.sin(t));o.rotation.x=Math.PI/2+t;});}
   if(k==='gb'){const[y,z,r,x=0]=a,o=add(new TH.Mesh(new TH.SphereGeometry(r,36,26),std(0x5f7fae,.45,.05)));if(typeof z==='string')live(()=>{const m=pt(z);o.position.set(x,r,m.z+(a[4]||0));});else o.position.set(x,y??r,z);}
   if(k==='bosu'){const[z,r=.3]=a,o=add(new TH.Mesh(new TH.SphereGeometry(r,36,18,0,Math.PI*2,0,Math.PI/2),std(0x5f7fae,.45,.05)));o.scale.y=.75;o.position.set(0,.05,z);cy([0,.01,z],[0,.05,z],r*1.02,dk);}
   if(k==='sledge'){const o=add(cyl(.016,wood)),h=add(cyl(.05,dk));live(()=>{const L=palm('L'),R=palm('R'),u=L.clone().sub(R).normalize(),e=R.clone().addScaledVector(u,.80),x=V(1,0,0).cross(u).normalize();span(o,R.clone().addScaledVector(u,-.08),e);span(h,e.clone().addScaledVector(x,-.09),e.clone().addScaledVector(x,.09));});}
   if(k==='pvt'){const[p,r=.03]=a;const o=add(cyl(r,dk));live(()=>{const m=pt(p);span(o,m.clone().add(V(-.04,0,0)),m.clone().add(V(.04,0,0)));});}
   if(k==='blocks')for(const s of'LR'){const o=box(0,a[0]/2,0,.12,a[0],.2,wood);this.dyn.push(()=>{const c=hand(s);o.position.set(c.x,a[0]/2,c.z-.04);});}
   if(k==='towel'){const o=add(cyl(.013,std(0xd8d2c4,.9,0)));this.dyn.push(()=>{const h=palm('R');span(o,V(h.x,2.32,0),V(h.x,h.y-.12,h.z));});}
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
function draw(h){const[u,b]=stage.where(h.t);stage.at(u,b);stage.render();const o=h.paused?1:stage.fade(h.t);if(o!==h.o)stage.r.domElement.style.opacity=h.o=o;h.onFrame&&h.onFrame(stage.f,stage.m);}
function use(h){h.o=-1;h.host.appendChild(stage.r.domElement);stage.set(g.MOVES[h.id],h.ph);if(h.cam){stage.az=h.cam[0];stage.elv=h.cam[1];stage.zoom=h.cam[2];}size(h);h.dirty=true;draw(h);h.dirty=false;kick();}
function size(h){const w=h.host.clientWidth,q=h.host.clientHeight;if(w&&q){stage.resize(w,q);h.dirty=true;}}
g.Figure={load,has:id=>!!(g.MOVES&&g.MOVES[id]),
 attach(host,o){const h={host,t:0,speed:1,paused:false,dirty:true,...o};const prev=top();if(prev)prev.cam=[stage.az,stage.elv,stage.zoom];stack.push(h);
  h.ro=new ResizeObserver(()=>{if(top()===h){size(h);kick();}});h.ro.observe(host);use(h);
  return{detach(){const was=top()===h;h.ro.disconnect();stack.splice(stack.indexOf(h),1);if(was){const n=top();if(n)use(n);else stage.r.domElement.remove();}},
   view(v){const mv=g.MOVES[h.id];stage.az=v==='front'?0:v==='back'?Math.PI:v==='side'?Math.PI/2:mv.az;stage.elv=v==='q'?mv.el??.09:.06;stage.zoom=1;h.dirty=true;kick();},
   pause(p){h.paused=p;kick();},slow(s){h.speed=s;},zoom(f){stage.zoom=Math.min(3.2,Math.max(1,stage.zoom*f));h.dirty=true;kick();}};}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)kick();});
})(window);
