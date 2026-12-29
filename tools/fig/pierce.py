# How much of every bar, band, cable and handle runs inside the body: python3 pierce.py out.json id,id|all|from:f.json [src|baked] Cuffs that wrap an ankle are left out.
# Each cylinder in the picture is a line; the skin's own triangles say where it goes in and comes out. Hands and forearms are left out, they hold the bar. Metres.
import sys,os,json,subprocess,http.server,threading,functools
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(os.path.dirname(HERE));out,a=sys.argv[1:3];baked='baked' in sys.argv
ids=json.load(open(a[5:])) if a.startswith('from:') else a.split(',') if a!='all' else list(json.load(open(HERE+'/source.json'))['ex'])
P=4
if 'SHARD' not in os.environ:
    ps=[subprocess.Popen([sys.executable,__file__,f'{out}.{k}',','.join(ids[k::P])]+sys.argv[3:],env={**os.environ,'SHARD':str(k)}) for k in range(P) if ids[k::P]];R={}
    for k,p in enumerate(ps):p.wait();R.update(json.load(open(f'{out}.{k}')));os.remove(f'{out}.{k}')
    json.dump(R,open(out,'w'));L=sorted(((v[0],i,v[1]) for i,v in R.items() if v[0]>.02),reverse=True);print(len(L),'of',len(R),'go through the body')
    for l in L[:200]:print(' %.3f %s %s'%l)
    sys.exit()
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT if baked else HERE));threading.Thread(target=srv.serve_forever,daemon=True).start();R={}
JS="""i=>{if(!window.MV||!%s)0;const m=(window.MV||MOVES)[i];const B=st.body,N=B.names,C=B.cur,ix=B.A.ct;st.set(m,D.ex[i].ph);const K=m.keys.length-1,S=Math.max(4,Math.min(16,K*4));let best=[0,''];
 if(!window.TB){window.TB=[];for(let t=0;t<ix.length;t+=3){const n=N[B.A.ci[ix[t]*4]];TB.push(n);}}
 const P=new THREE.Vector3(),X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),O=new THREE.Vector3();
 for(let k=0;k<=S;k++){const u=K*k/S;st.at(u,0);st.sc.updateMatrixWorld(true);
  st.pg.traverse(o=>{if(!o.isMesh||o.userData.wrap||!/Cylinder/.test(o.geometry.type)||o.visible===false)return;const e=o.matrixWorld.elements,L=Math.hypot(e[4],e[5],e[6]);if(L<.03)return;Y.set(e[4],e[5],e[6]).divideScalar(L);O.set(e[12],e[13],e[14]);X.set(1,0,0);if(Math.abs(Y.x)>.7)X.set(0,0,1);X.addScaledVector(Y,-X.dot(Y)).normalize();Z.crossVectors(X,Y);
   const H=[];for(let t=0;t<ix.length;t+=3){const q=[0,1,2].map(j=>{const a=ix[t+j]*3,x=C[a]-O.x,y=C[a+1]-O.y,z=C[a+2]-O.z;return[x*X.x+y*X.y+z*X.z,x*Z.x+y*Z.y+z*Z.z,x*Y.x+y*Y.y+z*Y.z]});const[a,b,c]=q;if(Math.min(a[0],b[0],c[0])>0||Math.max(a[0],b[0],c[0])<0||Math.min(a[1],b[1],c[1])>0||Math.max(a[1],b[1],c[1])<0)continue;
    const d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(d)<1e-12)continue;const f=((b[1]-c[1])*-c[0]+(c[0]-b[0])*-c[1])/d,g=((c[1]-a[1])*-c[0]+(a[0]-c[0])*-c[1])/d,h=1-f-g;if(f<0||g<0||h<0)continue;H.push([f*a[2]+g*b[2]+h*c[2],Math.sign(d),TB[t/3]]);}
   H.sort((a,b)=>a[0]-b[0]);let dep=0,s=0,s0='';for(const h of H){const n=dep+h[1]*(window.SG||1);if(dep<=0&&n>0){s=h[0];s0=h[2];}if(dep>0&&n<=0){const a=Math.max(s,-L/2),b=Math.min(h[0],L/2);if(b-a>best[0]&&!/^(hand|f\\d|farm)/.test(s0)&&!/^(hand|f\\d|farm)/.test(h[2]))best=[+(b-a).toFixed(3),h[2]+'@'+u.toFixed(2)];}dep=n;}});}
 return best}"""%('0' if baked else '1')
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
