/* Offline: turns the app's exercises into finished moves for the figure. */
(function(g){
const R3=v=>typeof v==='number'?Math.round(v*1e4)/1e4:Array.isArray(v)?v.map(R3):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).filter(([k])=>k[0]!=='_').map(([k,x])=>[k,R3(x)])):v;
const ENTRY={active_hang:'hang',assisted_tuck_fl:'hang',tuck_fl:'hang',adv_tuck_fl:'tuckFL',one_leg_fl:'tuckFL',straddle_fl:'advTuckFL',full_fl:'advTuckFL',tuck_bl:'germanHang',adv_tuck_bl:'germanHang',straddle_bl:'tuckBL',full_bl:'tuckBL',tuck_hollow:'vUpLow',hollow_hold:'vUpLow',tuck_lsit:'tuckLfeet',single_leg_lsit:'tuckL',full_lsit:'tuckL',v_sit:'lsit',high_lsit:'lsit',high_vsit:'vsit',straddle_manna:'mannaTuck',manna:'mannaTuck',planche_lean:'pushup',tuck_planche:'crow',adv_tuck_planche:'tuckPl',straddle_planche:'advTuckPl',full_planche:'advTuckPl',hs_balance:'pressMid',freestanding_hs:'pressMid',straddle_hs:'pressMid',wall_hs:'pressMid',straddle_flag:'tuckFlag',human_flag:'tuckFlag',pb_support:'pdipShrug',pike_compression:'stand',bent_tuck_planche:'tuckPl',bent_planche:'planche',stretch_squat:'stand',ring_lsit:'ringTuckSup',ring_tuck_sit:'dipTop',rto_support:'ringTurn',ring_inverted_hang:'tuckFL',ring_back_lever:'tuckBL',ring_front_lever:'advTuckFL'};
const RINGS={ring_pullup:['rHang','rPullMid','rPullTop'],ring_dip:['dipTop','dipLow'],ring_muscle_up:['rHangFG','rPullMid','rHigh','rTurn','rDipLow','rTop'],ring_inverted_hang:['rInv']};
const HEADBACK={hang:1,obliq:0,wHang:1,apmHang:1,legRaise:1};
const VIEW={rr:.75,split:1.0,ring:.35,bar:1.1,para:.8,plet:.95,plank:.95,pike:1.15,hands:1.1,stand:.9,flag:.12,side:.2,lie:1.15,sit:.95,bridge:1.15,benchL:1.15,benchD:1.15,benchB:.95,cat:1.05,wheelK:1.1,wheelS:1.1,kneel:1.0,forearm:1.0,benchSit:.8,bar1:.55,sbar:.9,benchH:.95,air:.95};
g.buildMove=(B,D,id,over)=>{
 if(!over&&g.TRICKS[id])return g.buildTrick(B,id);
 const e=over||D.ex[id],gk=e.gk||'',m={x:0};
 const M={free_legs:/^(spiderman|mountain)/.test(id),straddle:/straddle/.test(gk)||/^straddle_/.test(id),diamond:/diamond/.test(gk),x:/wide/.test(gk)?.45:/diamond/.test(gk)?.06:/close/.test(gk)?.12:undefined,one:/oneArm/.test(gk),archer:/archer/.test(gk),under:id==='chinup',assist:id==='assisted_oap',tuck:id==='tuck_comp_lift'||id==='dragon_flag_tuck_neg',single:id==='compression_single'};
 if(M.x===undefined)delete M.x;
 let names=(RINGS[id]||e.p).slice(),ph=names.map((_,i)=>i),hold=0;
 if(id==='muscle_up'){names=['hang','@back','highTopM','sbDipBottom','sbDip'];ph=[0,.5,1,1.6,2];}
 else if(id==='mu_transition'){names=['highTopM','sbDipBottom','sbDip'];ph=[0,.6,1];}
 else if(id==='ring_pullup')ph=[0,.5,1];
 else if(id==='ring_muscle_up')ph=[0,.5,1,1.5,2,3];
 else if(/skin_the_cat/.test(id)){names=['hang','kneeRaise','tuckFL','@inv','@past','germanHang'];ph=[-1,-.8,-.6,-.4,-.2,0];}
 else if(id==='negative_90'||id==='ninety_pushup'){names=['hs','@ninety','bentPlanche'];ph=[0,.5,1];}
 else if(id==='typewriter_pullup'){names=['archerHang','@tback','@tL','@tR'];ph=[0,.5,1,1];}
 else if(id==='typewriter_pushup'){names=['pushup','@pL','@pR'];ph=[0,1,1];}
 else if(id==='x_crow_press'||id==='crow_press'){names=['crow','tuckHs','hs'];ph=[0,1,2];}
 else if(id==='tuck_up'){names=['vUpLow','@vup','tuckUp'];ph=[0,.5,1];}
 else if(id==='v_up'){names=['vUpLow','@vup','vUpTop'];ph=[0,.5,1];}
 else if(id==='g_power_clean'){names=['dlLow','dlMid','dlHip','clHigh','clTurn','cleanRack'];ph=[0,1,1.3,1.6,1.8,2];}
 else if(id==='russian_twist'){names=['twistL','@tw','twistR'];ph=[0,.5,1];}
 else if(e.lib){if(names.length===1){hold=1;names=[names[0],names[0]];ph=[0,0];}else if(e.phx)ph=e.phx.slice();}
 else if(names.length===1){hold=1;const n0=ENTRY[id];names=n0?[n0,names[0]]:['~'+names[0],names[0]];ph=[-1,0];}
 else if(names.length===2){const [a,b]=names;if(HEADBACK[a]&&/pullTop|c2bTop|wTop|apmTop|lPullTop/i.test(b)){names=[a,'@back',b];ph=[0,.5,1];}else if(HEADBACK[b]&&/pullTop/.test(a)){names=[a,'@back',b];ph=[0,.5,1];}
  else if(/pistolBottom|boxPistol|pistolHold|shrimp|dragonSquat/.test(b)){names=[a,'@single',b];ph=[0,.5,1];if(/dragonSquat/.test(b)){names=[a,'@dr0','@dr1','@dr2',b];ph=[0,.35,.6,.82,1];}}else if(a==='hangM'){names=[a,'@back',b];ph=[0,.45,1];}else if(a==='archerHang'){names=[a,'@aback',b];ph=[0,.5,1];}else if(a==='oneHang'){names=[a,'@oback',b];ph=[0,.5,1];}else if(b==='oneHang'){names=[a,'@oback',b];ph=[0,.5,1];}}
 // solve, sharing the planted feet and knees between keys
 const oneLeg=names.some(n=>/pistolBottom|boxPistol|pistolHold|shrimp|dragonSquat/.test(n));if(oneLeg)M.oneLeg=/shrimp/.test(id)?'back':1;
 const keys=[];const sv=(n,x)=>g.solvePose(B,D,n,{...M,...x});
 let ref={};
 const firstReal=names.find(n=>n[0]!=='@').replace('~','');
 if(names.includes('pushBottom')&&(names.includes('clapAir')||names[0]==='hindu')){const p=sv('pushup');ref.az=p._ankle[2];}
 names.forEach((n0,i)=>{let n=n0.replace('~',''),P;
  if(n[0]==='@'){keys.push(n);return;}
  P=sv(n,ref);if(n0[0]==='~'){P=JSON.parse(JSON.stringify(P));P.sh.el+=1.6;P.spine[2]-=1.2;}
  if(P._ankle&&ref.az===undefined&&/plank|wheelS/.test(P._kind))ref.az=P._ankle[2];if(P._az!==undefined&&ref.az===undefined)ref.az=P._az;if(P._kz!==undefined&&ref.kz===undefined)ref.kz=P._kz;
  P.name=n;keys.push(P);});
 // in-between keys
 const cl=o=>JSON.parse(JSON.stringify(o)),mix=(a,b,t)=>typeof a==='number'?a+(b-a)*t:Array.isArray(a)?a.map((x,i)=>mix(x,b[i],t)):a&&typeof a==='object'?Object.fromEntries(Object.keys(a).map(k=>[k,b[k]===undefined?a[k]:mix(a[k],b[k],t)])):a;
 for(let i=0;i<keys.length;i++)if(typeof keys[i]==='string'){const k=keys[i],a=keys[i-1],b=keys.slice(i+1).find(x=>typeof x!=='string')||a;let P;
  if(k==='@back'||k==='@aback'||k==='@oback'){P=mix(a,b,.5);P.arm.ang=k==='@oback'?206:200;P.arm.r=.76;P.pitch=mix(a,b,.4).pitch+(Math.abs(a.pitch)<20&&Math.abs(b.pitch)<20?2:0);P.spine=[-3,-5,-6,-6,-6].map((v,j)=>v+(/legRaise/.test(a.name+b.name)?6-j:0));P.sh={el:-4,pro:-6};for(const s of'LR')if(!P['hand'+s].free){P['hand'+s].loc=0;P['hand'+s].pole=[.75,-.75,-.1];}for(const q of[a,b])for(const s of'LR')if(q['hand'+s].loc){q['hand'+s].loc=0;q['hand'+s].pole=[.6,-.6,-.4];}
   if(k==='@aback')for(const s of'LR')P['hand'+s].pole=[.7,-.8,-.1];}
  else if(k==='@single'){P=mix(a,b,.5);if(/shrimp/.test(b.name)){P.legR.hip=0;P.legR.knee=128;P.root[1]+=.05;}else{if(/dragon/.test(b.name)){P.legR.hip+=60;P.legR.knee=66;}else P.legR.hip+=26;P.root[1]+=.02;}}
  // the free leg folds up behind the standing leg, then passes across and reaches out, always clear of the floor
  else if(/^@dr/.test(k)){const z=sv('dragonSquat',ref),q=+k[3],[f,h,kn,ad,ft]=[[.22,2,84,-6,20],[.50,8,92,-38,20],[.78,12,62,-76,16]][q];P=mix(q?keys[0]:a,z,f);P.legR={...z.legR,hip:P.pitch+h,knee:kn,add:ad,foot:ft};}
  else if(k==='@pL'||k==='@pR'){P=sv('pushBottom',ref);if(k==='@pR'){P.root[0]*=-1;[P.handL,P.handR]=[P.handR,P.handL];delete P.arm;}}
  else if(k==='@tw'){P=mix(a,b,.5);for(const s of'LR'){P['hand'+s].p=[.05,P.root[1]+.42,P.root[2]+.10];P['hand'+s].fr=.72;}}
  else if(k==='@vup'){P=mix(a,b,.5);B.pose(P);const S=B.Ss.L;for(const s of'LR')P['hand'+s].p=[.18,S.y+.49,S.z+.06];}
  else if(k==='@inv'){P=cl(a);P.pitch=-172;P.spine=[10,8,6,6,6];P.legL.hip=P.legR.hip=132;P.legL.knee=P.legR.knee=140;P.spine=[14,12,10,8,8];}
  else if(k==='@past'){P=cl(a);P.pitch=-262;P.spine=[10,8,6,4,4];P.legL.hip=P.legR.hip=112;P.legL.knee=P.legR.knee=120;P.arm.ang=176;}
  else if(k==='@ninety'){P=mix(a,b,.5);P.pitch=132;P.arm.ang=30;P.arm.r=.74;}
  else if(k==='@tback'){P=mix(a,sv('archerTop'),.5);P.root[0]=0;P.arm={ang:200,r:.78};P.spine=[-3,-5,-6,-6,-6];P.sh={el:-4,pro:-6};for(const s of'LR'){P['hand'+s].loc=0;P['hand'+s].pole=[.7,-.8,-.1];}for(const s of'LR')if(a['hand'+s].loc){a['hand'+s].loc=0;a['hand'+s].pole=[.6,-.6,-.4];}}
  else if(k==='@tL'||k==='@tR'){P=sv('archerTop');if(k==='@tR'){P.root[0]*=-1;[P.handL,P.handR]=[P.handR,P.handL];P.arm.side='R';}else P.arm.side='L';}
  if(/^@(back|aback|oback|tback)$/.test(k))g.balance(B,P,'pitch',-.05);if(k==='@inv'||k==='@past')g.balance(B,P,'ang');P.name=k;keys[i]=P;}
 if(/skin_the_cat/.test(id)){keys[5].pitch-=360;keys[5].arm.ang=keys[4].arm.ang-8;g.balance(B,keys[5],'ang');keys.forEach(k=>{for(const s of'LR'){k['hand'+s].loc=1;k['hand'+s].pole=[.6,-.5,-.5];}});}
 if(id==='mu_transition'||id==='muscle_up'){keys.forEach(k=>{if(/sbDip/.test(k.name))k.arm.ang+=360;for(const s of'LR')k['hand'+s].loc=0;if(k.name==='highTopM')for(const s of'LR')k['hand'+s].pole=[.7,-.4,-.8];});keys[0].handL.pole=keys[0].handL.pole;}
 if(id==='archer_pullup'){keys[1].root[0]=.085;}
 if(id==='x_dragon_squat')keys[0].legR={...keys[0].legR,hip:2,knee:62,foot:12};
 // one way of describing legs and arms for the whole move
 const allArm=keys.every(k=>k.arm);if(!allArm)keys.forEach(k=>{if(k.arm){B.pose(k);delete k.arm;}});
 if(id==='ring_fly')keys.forEach(k=>{if(k.arm){B.pose(k);delete k.arm;}});
 const sides=new Set(keys.map(k=>k.arm&&k.arm.side));if(allArm&&sides.size>1)keys.forEach(k=>{B.pose(k);delete k.arm;});
 if(keys.every(k=>k._ankle)&&!keys.some(k=>k._kind==='pike'&&keys.length>1&&keys.some(q=>q._kind==='hands'))){const a0=keys[0]._ankle;keys.forEach(k=>{const a=/^(scap_|push|tiger|extended|hindu|typewriter_push|plank_tap|incline_push|diam|wide|decl|incl|arch|one_arm|plank|pseudo|clap|planche_lean|ab_|pike|fe_|partial|ring_pushup|ring_fly|ring_plank)/.test(id)?a0:k._ankle;for(const s of'LR')k['leg'+s]={ankle:a.slice(),pole:[0,k._kind==='pike'?0:-1,k._kind==='pike'?1:0],foot:k._foot,toe:k._toe};});}
 if(M.free_legs){const a=keys[0]._anch,pl=()=>({ankle:a.slice(),pole:[0,-1,.2],foot:58,toe:-46});keys.forEach((k,i)=>{k.legL=pl();k.legR=pl();
   if(/^spider/.test(id)){if(i)k.legL={ankle:[.44,.19,-.58],pole:[1,-.1,.6],foot:62,toe:0};}
   else k[i?'legL':'legR']={ankle:[.10,.20,-.44],pole:[0,-.2,1],foot:62,toe:-30};});}
 if(/^split_squat/.test(id)){B.pose(keys[1]);const f=B.p[B.ix.footR],a=[Math.abs(f.x),f.y,f.z];keys.forEach(k=>k.legR={ankle:a.slice(),pole:[0,-.25,1],foot:52,toe:-42});}
 if(id==='sl_glute_bridge'||id==='slider_ham_curl'){const c=keys[1]._bank;keys.forEach(k=>{const a=id==='sl_glute_bridge'?c:[c[0],c[1],k._bank[2]];const L={ankle:a.slice(),pole:[0,1,.25],foot:k._bfoot,toe:0};k.legL=L;if(id!=='sl_glute_bridge')k.legR={...L};});}
 if(id==='foot_assisted_pullup')keys.forEach((k,i)=>{const L={ankle:[.10,.76+.082+[0,.05,.17][i],.24+[0,-.03,-.10][i]],pole:[.25,.2,1],foot:[0,16,44][i],toe:[0,-14,0][i]};k.legL={...L};k.legR={...L};});
 // a leg must be planted in all keys or in none
 for(const s of'LR'){const n='leg'+s;if(!keys.every(k=>k[n].ankle)&&keys.some(k=>k[n].ankle))keys.forEach(k=>{if(k[n].ankle)k[n]=/jump/.test(id)&&k._fk?{hip:k._fk.hip,knee:k._fk.knee,add:11,foot:-(k.pitch-k._fk.hip+k._fk.knee),toe:0,out:14}:{hip:(k._fk||{hip:2}).hip+(k._fk?0:0),knee:(k._fk||{knee:4}).knee,add:-2,foot:0,toe:0};});}
 for(const s of'LR'){const n='hand'+s,loc=new Set(keys.map(k=>k[n].loc?1:0));if(loc.size>1)keys.forEach(k=>{k[n].loc=0;if(k[n].pole[1]===-.6&&k[n].pole[0]===.6)k[n].pole=[.6,-.5,-.5];});}
 // grips described the same way in every key
 for(const s of'LR'){const n='hand'+s;const off=keys.map(k=>k[n].off===0);if(off.some(x=>x)&&off.some(x=>!x))keys.forEach(k=>{B.pose(k);if(k[n].off!==0){const w=B.Ws[s];k[n].p=[w.x*(s==='L'?1:-1),w.y,w.z];k[n].off=0;}});
  if(new Set(keys.map(k=>!!k[n].free)).size>1)keys.forEach(k=>{if(k[n].free)delete k[n].free;});const th=keys.find(k=>k[n].thumb);if(th)keys.forEach(k=>{if(!k[n].thumb)k[n].thumb=[[.75,.2,.6],[.85,.25,.4],[.9,.25,.3]];});}
 if(id==='oael_assisted')keys.forEach(k=>{for(const s of'LR'){const h=k['hand'+s];if(h.free){delete h.free;Object.assign(h,{p:[.52,.165,.50],off:0,d:[.35,-.86,.36],n:[-.1,-.4,-.9],curl:[14,10,6],pole:[.5,.6,-.6]});}}});
 keys.forEach(k=>{k.roll=k.roll||0;k.tilt=k.tilt||0;});
 // walking the hands to the wall: one hand after the other, the feet climb as the body comes up
 if(id==='x_wall_walk'){const A=keys[0],C=keys[1],N=6,W=k=>{g.settle(B,k);const o={f:(B.p[B.ix.toeL].z+B.p[B.ix.toeR].z)/2,L:B.Ws.L.z,R:B.Ws.R.z};return o;},a=W(cl(A)),c=W(cl(C)),ks=[],nat=[];
  for(let i=0;i<=N;i++){const t=i/N,k=mix(A,C,t);k.name=i===0?'walkA':i<N?'walk'+i:C.name;let w=W(k);delete k.arm;const d=-1.09-w.f;k.root[2]+=d;nat.push([w.L+d,w.R+d]);ks.push(k);}
  ks.forEach((k,i)=>[['L',i===5?6:i%2?i:Math.max(0,i===6?6:i-1)],['R',i%2?i-1:i]].forEach(([s,j],x)=>{k['hand'+s].p=[...k['hand'+s].p.slice(0,2),nat[j][x]];k['hand'+s].off=0;delete k['hand'+s].free;}));
  keys.splice(0,2,...ks);ph=ks.map((_,i)=>i/N);}
 // measure: extents, contacts, props
 const N=B.names,mm=(f)=>{let a=[9,9,9],b=[-9,-9,-9];for(let i=0;i<B.n;i++)if(!f||f(N[B.A.ci[i*4]]))for(let k=0;k<3;k++){const v=B.cur[i*3+k];a[k]=Math.min(a[k],v);b[k]=Math.max(b[k],v);}return[a,b];};
 const last=keys[keys.length-1];const pr=new Set(e.p.flatMap(n=>(D.poses[n]||{pr:[]}).pr)),props=[];const ks=k=>k._kind;
 const sh=k=>{g.settle(B,k);B.skin();};
 const kinds=new Set(keys.map(ks));
 if(kinds.has('row'))props.push(['bar',last._barH,.62]);if(last._pbox)props.push(['box',...last._pbox]);
 if(kinds.has('bar')||kinds.has('bar1')||kinds.has('sbar')){const low=!kinds.has('bar')&&!kinds.has('bar1');props.push(['bar',2.32,/archer|typewriter/.test(id)?.95:.75]);}
 if(kinds.has('para'))props.push(['para',1.25,.27]);if(kinds.has('plet'))props.push(['plet',.38,.23]);
 if(kinds.has('flag'))props.push(['pole']);
 const K=n=>keys.find(k=>k.name===n)||last;
 if(last._props)props.push(...last._props);
 if(last._gob)props.push(['goblet']);if(last._dbs)props.push(['db']);if(last._wall)props.push(['wall',last._wall]);
 if(pr.has('wall')){sh(K('wallHs'));props.push(['wall',mm(n=>/foot|toe|shin/.test(n))[1][2]+.004]);}
 if(pr.has('benchR')||pr.has('declineBox')||pr.has('pbox')){const k=pr.has('pbox')?keys[0]:last;sh(k);const q=mm(n=>/foot|toe/.test(n));props.push(['box',Math.max(.08,q[0][1]-.002),q[0][2]-.20,q[1][2]+.02,.34]);}
 if(id==='foot_assisted_pullup')props.push(['box',.757,.02,.50,.30]);
 if(id==='x_cross_easy')props.push(['rbd']);
 if(kinds.has('ring')||kinds.has('rr'))props.push(['rings']);if(last._blocks)props.push(['blocks',last._blocks]);if(keys[0].name==='walkA')props.push(['wall',-1.05-.13]);
 if(pr.has('stepH'))props.push(['box',.375,-.14,.30,.40]);
 if(pr.has('benchR2')&&kinds.has('benchH'))props.push(['bench',.72,.40,1.25,.32]);
 const bk=keys.find(k=>k._bench);if(bk)props.push(['bench',bk._bench.y,bk._bench.z0,bk._bench.z1,bk._bench.hw||(bk._bench.wide?.42:.22)]);
 if(pr.has('box')){const k=K('boxPistol');sh(k);const q=mm(n=>/pelvis|thigh/.test(n));let mn=9;for(let i=0;i<B.n;i++)if(N[B.A.ci[i*4]]==='pelvis')mn=Math.min(mn,B.cur[i*3+1]);props.push(['box',mn-.002,q[0][2]-.22,q[0][2]+.13,.26]);}
 if(pr.has('post')&&last._post)props.push(['post',0,last._post]);if(last._door)props.push(['post',last._door[0]+.02,last._door[1]]);
 if(pr.has('wheelA')||pr.has('wheelB'))props.push(['wheel']);if(pr.has('dbs'))props.push(['db']);if(pr.has('belt'))props.push(['belt']);if(pr.has('cable'))props.push(['cable',2.15,1.15]);
 if(pr.has('apm')||pr.has('apd'))props.push(['pad']);if(pr.has('slider'))props.push(['slider']);if(pr.has('anchor')&&id!=='reverse_nordic')props.push(['anchor']);if(id==='assisted_oap')props.push(['towel']);
 if(e.rings){for(let i=props.length-1;i>=0;i--)if(/^(bar|para|plet|wheel)$/.test(props[i][0]))props.splice(i,1);if(!props.some(p=>p[0]==='rings'))props.push(['rings']);}
 let bb=[[9,9,9],[-9,-9,-9]],rep={id,min:9,bar:9,reach:0,slide:0};let prevA=null;
 const lift=[];
 const pull=/pullup|wide_pull|chinup|oap$|muscle_up|fl_row|scap_pull|active_hang|dead_hang/.test(id)&&!/^(tuck_fl|fl_)/.test(id);const flatR=/victorian/.test(id);if(e.lib){const seen=new Set();for(const n of e.p)for(const q of(g.POSE_TABLE[n]||{}).props||[]){const j=JSON.stringify(q);if(!seen.has(j)&&!props.some(z=>JSON.stringify(z)===j)){seen.add(j);props.push(q.slice());}}
  for(const n of['handL','handR'])if(!keys.every(k=>k[n].xr))keys.forEach(k=>{delete k[n].xr;});
  for(const p of props)if(p[0]==='sph'&&p[5]!==undefined){const k=keys[p[5]];g.settle(B,k);const w=s=>B.p[B.ix['f31'+s]].clone().lerp(B.p[B.ix['hand'+s]],.25).addScaledVector(B.side[s].n0.clone().applyQuaternion(B.q[B.ix['hand'+s]]),.03);const q=p[1].h?p[1].h[p[5]]:p[1],m=q==='M'?w('L').add(w('R')).multiplyScalar(.5):w(q);p[7]=[m.x+p[4][0],m.y+p[4][1],m.z+p[4][2]];}
  const o={keys,ph,hold,props,az:last._view??VIEW[last._kind]??1.05,kind:last._kind};if(e.tm)o.tm=e.tm;if(e.cyc)o.cyc=o.glide=1;if(e.pic!==undefined)o.pic=e.pic;return o;}
 return{keys,ph,hold,props,el:flatR?.35:undefined,az:flatR?.95:last._view!==undefined?last._view:pull?(kinds.has('bar1')?2.75:2.3):VIEW[last._kind]??1.1,kind:last._kind};
};
g.finish=R3;
})(window);
