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
