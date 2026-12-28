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
