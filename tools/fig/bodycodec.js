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
