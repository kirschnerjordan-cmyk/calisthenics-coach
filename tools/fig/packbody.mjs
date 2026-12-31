// Packs body.js: node packbody.mjs raw.js body.js. `raw.js` is what c_export.py writes. Stops if a single number would come back different.
import fs from 'fs';import zlib from 'zlib';import './bodycodec.js';
const {body,Dec}=globalThis.BodyCodec,run=(...a)=>{const g=body(...a);let r;do r=g.next();while(!r.done);return r.value;};
const [,,inp,outp]=process.argv;
const s=fs.readFileSync(inp,'utf8'),B=JSON.parse(s.slice(s.indexOf('{'),s.lastIndexOf('}')+1));
const z=zlib.gunzipSync(Buffer.from(B.gz,'base64')),ab=z.buffer.slice(z.byteOffset,z.byteOffset+z.length),K={'<i2':Int16Array,'<u2':Uint16Array,'<u4':Uint32Array,u1:Uint8Array},A={};
for(const k in B.arr){const a=B.arr[k];A[k]=new K[a[2]](ab,a[0],a[1]);}
class Enc{constructor(){this.o=[];this.lo=0;this.r=0xffffffff;this.cache=0;this.n=1;}
  shift(){if(this.lo<0xff000000||this.lo>=2**32){const c=this.lo>=2**32?1:0;let t=this.cache;do{this.o.push((t+c)&255);t=255;}while(--this.n);this.cache=Math.floor(this.lo/2**24)&255;}this.n++;this.lo=(this.lo%2**24)*256;}
  bit(c,i,v){const q=c[i],b=(this.r>>>11)*q;c.bits=(c.bits||0)-Math.log2(v?1-q/2048:q/2048);if(!v){this.r=b;c[i]=q+((2048-q)>>5);}else{this.lo+=b;this.r=(this.r-b)>>>0;c[i]=q-(q>>5);}while(this.r<2**24){this.r=(this.r<<8)>>>0;this.shift();}return v;}
  tree(c,o,n,v){let m=1;for(let i=n-1;i>=0;i--)m=m*2+this.bit(c,o+m,(v>>i)&1);return v;}
  end(){for(let i=0;i<5;i++)this.shift();return Uint8Array.from(this.o);}}
// the walk over the real mesh
const N=A.dg.length,F=A.dt,M=F.length/3,he=new Map(),used=new Uint8Array(M),name=new Int32Array(N).fill(-1),real=new Int32Array(N);
for(let t=0;t<M;t++)for(let k=0;k<3;k++){const key=F[t*3+k]*N+F[t*3+(k+1)%3],q=he.get(key);if(q)q.push(t);else he.set(key,[t]);}
const ctm=new Map();for(let i=0;i<A.ct.length;i+=3){const k=`${A.ct[i]},${A.ct[i+1]},${A.ct[i+2]}`;ctm.set(k,i/3);}
A.tri=new Int32Array(N);for(let i=0;i<N;i++)A.tri[i]=ctm.get(`${A.di[i*3]},${A.di[i*3+1]},${A.di[i*3+2]}`);
// pieces, and the mirror image of each
const comp=new Int32Array(N);for(let i=0;i<N;i++)comp[i]=i;const find=a=>{while(comp[a]!==a)a=comp[a]=comp[comp[a]];return a;};for(let t=0;t<M;t++){for(let k=1;k<3;k++){const a=find(F[t*3]),b=find(F[t*3+k]);if(a!==b)comp[a]=b;}}
const byC=new Map();for(let t=0;t<M;t++){const c=find(F[t*3]);(byC.get(c)||byC.set(c,[]).get(c)).push(t);}
const G=24,cell=new Map(),ck=(x,y,z)=>`${Math.round(x/G)},${Math.round(y/G)},${Math.round(z/G)}`;const V=A.dv;
for(let t=0;t<M;t++){const a=F[t*3];const k=ck(V[a*3],V[a*3+1],V[a*3+2]);(cell.get(k)||cell.set(k,[]).get(k)).push(t);}
const image=(t,ok)=>{let best=null;for(let r=0;r<3;r++){const a=F[t*3+r],b=F[t*3+(r+1)%3],c=F[t*3+(r+2)%3],X=-V[a*3],Y=V[a*3+1],Z=V[a*3+2];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++)for(const q of cell.get(ck(X+i*G,Y+j*G,Z+k*G))||[]){if(!ok(q)||A.dg[a]!==A.dg[F[q*3]])continue;const p=[F[q*3],F[q*3+2],F[q*3+1]];let D=0;[a,b,c].forEach((v,n)=>{D+=Math.abs(-V[v*3]-V[p[n]*3])+Math.abs(V[v*3+1]-V[p[n]*3+1])+Math.abs(V[v*3+2]-V[p[n]*3+2]);});if(D<90&&(!best||D<best.D))best={D,v:[a,b,c],m:p};}}return best;};
const order=[...byC.values()].sort((a,b)=>b.length-a.length);let left=order.slice();
const walk={
  root(o,nv){
    // finish pieces already begun, then a piece whose mirror image is in, then the biggest one left
    let T=-1,im=null;left=left.filter(l=>l.some(t=>!used[t]));
    const part=left.find(l=>l.some(t=>used[t]));
    if(part)T=part.find(t=>!used[t]);
    else{for(const l of left){let b=null;const st=Math.max(1,(l.length/60)|0);for(let i=0;i<l.length;i+=st){const x=image(l[i],q=>used[q]);if(x&&(!b||x.D<b.D)){b={...x,t:l[i]};if(b.D<6)break;}}if(b){im=b;T=b.t;break;}}if(T<0)T=left[0][0];}
    used[T]=1;const v=im?im.v:[F[T*3],F[T*3+1],F[T*3+2]],old=v.map(x=>name[x]);let q=nv;v.forEach(x=>{if(name[x]<0){real[q]=x;name[x]=q++;}});
    return{g:A.dg[v[0]],v,old,m:im?im.m.map(x=>name[x]):[-1,-1,-1]};},
  next(u,v){const L=he.get(real[v]*N+real[u])||[],t=L.find(t=>!used[t]);if(t==null){this.t=-1;return{w:-1};}this.t=t;const a=F[t*3]===real[v]&&F[t*3+1]===real[u]?F[t*3+2]:F[t*3+1]===real[v]&&F[t*3+2]===real[u]?F[t*3]:F[t*3+1];return{w:name[a]<0?-2:name[a],real:a};},
  name(r,w){name[r]=w;real[w]=r;},used(){if(this.t>=0)used[this.t]=1;}};
A.walk=walk;
const H={names:B.names,par:B.par,pos:B.pos,groups:B.groups,S:B.S,arr:Object.fromEntries(Object.entries(B.arr).map(([k,a])=>[k,[a[1],a[2]]]))};
const e=new Enc();run(e,H,A);const bytes=e.end();
console.log('bytes',bytes.length);
const t0=performance.now();const d=run(new Dec(bytes),H,null);console.log('decode ms',performance.now()-t0);
// proof: the cage is byte for byte the same, and the muscles are the same points and triangles in another order
for(const k of['cv','ct','ci','cw','cao','cg','cend'])if(Buffer.compare(Buffer.from(d[k].buffer),Buffer.from(A[k].slice().buffer)))throw Error('cage '+k);
for(let i=0;i<N;i++){const r=real[i];for(const[k,w]of[['dv',3],['dg',1],['dao',1],['di',3],['dw',3]])for(let c=0;c<w;c++)if(d[k][i*w+c]!==A[k][r*w+c])throw Error('point '+k+i);}
const key=(a,b,c)=>{const m=Math.min(a,b,c);return m===a?`${a},${b},${c}`:m===b?`${b},${c},${a}`:`${c},${a},${b}`;},cnt=new Map();for(let t=0;t<M;t++){const k=key(F[t*3],F[t*3+1],F[t*3+2]);cnt.set(k,(cnt.get(k)||0)+1);}for(let t=0;t<M;t++){const k=key(real[d.dt[t*3]],real[d.dt[t*3+1]],real[d.dt[t*3+2]]);const c=cnt.get(k);if(!c)throw Error('triangle');cnt.set(k,c-1);}
console.log('identical:',N,'points',M,'triangles');
fs.writeFileSync(outp,'window.BODY='+JSON.stringify(H).slice(0,-1)+',"z":"'+Buffer.from(bytes).toString('base64')+'"};');
