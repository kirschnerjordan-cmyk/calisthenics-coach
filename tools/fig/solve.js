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
