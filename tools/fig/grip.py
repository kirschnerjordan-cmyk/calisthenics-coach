# How far each closed hand is from the bar or handle it should be holding: python3 grip.py out.json id,id|all|from:f.json [src|baked]
# The middle of the grip is compared with the middle line of the nearest bar, handle or rope. Over 3 cm and under 16 cm is a hand that misses its bar. Metres.
import sys,os,json,subprocess,http.server,threading,functools
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(os.path.dirname(HERE));out,a=sys.argv[1:3];baked='baked' in sys.argv
ids=json.load(open(a[5:])) if a.startswith('from:') else a.split(',') if a!='all' else list(json.load(open(HERE+'/source.json'))['ex'])
P=4
if 'SHARD' not in os.environ:
    ps=[subprocess.Popen([sys.executable,__file__,f'{out}.{k}',','.join(ids[k::P])]+sys.argv[3:],env={**os.environ,'SHARD':str(k)}) for k in range(P) if ids[k::P]];R={}
    for k,p in enumerate(ps):p.wait();R.update(json.load(open(f'{out}.{k}')));os.remove(f'{out}.{k}')
    json.dump(R,open(out,'w'));L=sorted(((v[0],i,v[1]) for i,v in R.items() if v[0]>.03),reverse=True);print(len(L),'of',len(R),'miss their bar')
    for l in L[:200]:print(' %.3f %s %s'%l)
    sys.exit()
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT if baked else HERE));threading.Thread(target=srv.serve_forever,daemon=True).start();R={}
JS="""i=>{const m=(window.MV||MOVES)[i],B=st.body;st.set(m,D.ex[i].ph);const K=m.keys.length-1,S=Math.max(2,Math.min(16,K*4));let best=[0,''];const V=THREE.Vector3;
 const shut=(P)=>s=>{const h=P&&P['hand'+s];return!h||!h.curl||h.curl[0]>30;};
 for(let k=0;k<=S;k++){const u=K*k/S;st.at(u,0);st.sc.updateMatrixWorld(true);const Q=m.keys[Math.round(u)];
  for(const s of'LR'){const p3=B.p[B.ix['f31'+s]],w=B.p[B.ix['hand'+s]],e3=B.p[B.ix['f33'+s]]||p3;const c=p3.clone().lerp(w,.25).addScaledVector(B.side[s].n0.clone().applyQuaternion(B.q[B.ix['hand'+s]]),.03);
   if(e3!==p3&&e3.distanceTo(w)>.115)continue; // an open hand
   let d=9;st.pg.traverse(o=>{if(!o.isMesh||o.visible===false||!/Cylinder|Capsule/.test(o.geometry.type))return;const e=o.matrixWorld.elements,L=Math.hypot(e[4],e[5],e[6]),r=(o.geometry.parameters.radiusTop||0)*Math.hypot(e[0],e[1],e[2]);if(r>.05||L<.03)return;const y=new V(e[4],e[5],e[6]).divideScalar(L),v=c.clone().sub(new V(e[12],e[13],e[14])),t=Math.max(-L/2,Math.min(L/2,v.dot(y)));d=Math.min(d,v.addScaledVector(y,-t).length());});
   if(d>.03&&d<.16&&d>best[0])best=[+d.toFixed(3),s+'@'+u.toFixed(2)];}}
 return best}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/opt/pw-browsers/chromium'),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);g=b.new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:300]))
    g.goto(f'http://127.0.0.1:{srv.server_port}/'+('tools/fig/audit.html' if baked else 'bake.html'));g.wait_for_function('window.READY===true',timeout=120000)
    if baked:g.evaluate("async()=>{window.D=await(await fetch('source.json')).json()}")
    for i in ids:
        try:
            if not baked:g.evaluate('i=>{make(i)}',i)
            R[i]=g.evaluate(JS,i)
        except Exception as e:print(i,'FAIL',str(e)[:300])
    b.close()
json.dump(R,open(out,'w'))
