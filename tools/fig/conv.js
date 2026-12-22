/* Turns the app's side-view stick poses into full 3D poses. */
(function(g){
const A=(z,y)=>Math.atan2(z,y)*180/Math.PI,wrap=(a,lo)=>{while(a<lo)a+=360;while(a>=lo+360)a-=360;return a;};
const GRIP={along:.78,gap:.029,curl:[70,88,52],thumb:[[.62,.55,.55],[.45,.85,-.1],[.35,.35,-.85]]};
const FLATT=[[.6,.02,.8],[.8,-.05,.6],[.85,-.05,.5]];
const over=(H,x=.27)=>({...GRIP,p:[x,H,0],d:[0,1,.12],n:[0,-.12,1]});
const under=(H,x=.2)=>({...GRIP,p:[x,H,0],d:[0,1,-.1],n:[0,-.1,-1]});
const top=(H,x=.27)=>({...GRIP,p:[x,H,0],d:[0,.12,1],n:[0,-1,.12]});           // pressing down on a straight bar
const para=(H,x=.27,z=0)=>({...GRIP,p:[x,H,z],d:[-.12,-.55,.83],n:[-.75,-.55,-.36]});
const flat=(x=.2,z=0,y=.052,d=[-.05,0,1])=>({p:[x,y,z],off:0,d,n:[0,-1,0],curl:[8,-6,-6],thumb:FLATT});
g.HANDS={over,under,top,para,flat,FLAT:flat,GRIP,FLATT};
g.conv=(name,p,C)=>{ // C: {c:kind, s:facing, ...}
 const s=C.s||1;if(!p)p={j:{w:[60,71],e:[60,64],s:[60,56],h:[60,62],p:[60,33],k:[60,20],f:[60,8]},pr:[]};const j=p.j,v=(a,b)=>[s*(b[0]-a[0]),-(b[1]-a[1])];
 const t=v(j.p,j.s),phi=C.pitch??wrap(A(t[0],t[1]),C.wrap??-150);
 const leg=(P,K,F)=>{const a=v(P,K),b=v(K,F),at=A(a[0],-a[1]),as=A(b[0],-b[1]);return {hip:wrap(phi+at,-70),knee:Math.max(0,wrap(at-as,-60)),foot:36,add:4,_at:at,_as:as};};
 const x=p.x||[],lx=x.filter(q=>q.length===4),ax=x.filter(q=>q.length===5);
 const out={pitch:phi,root:[0,1,0],spine:[0,0,0,0,0],leg:leg(j.p,j.k,j.f)};
 if(lx.length)out.legR=lx.length===2?leg([lx[0][0],lx[0][1]],[lx[0][2],lx[0][3]],[lx[1][2],lx[1][3]]):null;
 const nk=v(j.s,j.h);out.spine[3]=out.spine[4]=0;
 const sw=v(j.w,j.s),we=v(j.w,j.e),es=v(j.e,j.s);const R=Math.hypot(...sw)/(Math.hypot(...we)+Math.hypot(...es));
 out._ang=A(sw[0],sw[1]);out._r=Math.min(.985,R>.985?.985:R);
 // elbow direction in the side plane
 const m=[(we[0]-sw[0]/2),(we[1]-sw[1]/2)],ml=Math.hypot(...m);out._el=ml>1?[m[0]/ml,m[1]/ml]:null;
 out._d=[-sw[0]/Math.hypot(...sw),-sw[1]/Math.hypot(...sw)]; // shoulder to hand
 if(ax.length){const q=[[ax[0][0],ax[0][1]],[ax[0][2],ax[0][3]],[ax[1][2],ax[1][3]]],a=v(q[0],q[2]);out._d2=[a[0]/Math.hypot(...a),a[1]/Math.hypot(...a)];}
 return out;};
})(window);
