# Steps through a move one frame at a time (30 a second, as the app plays it): python3 frames.py out_prefix id,id [src|baked] [film]
# Prints, for each frame, the lowest skin of each foot, how fast that foot slides while it touches (m/s), and both elbow angles. "film" also draws every second frame.
import sys,os,io,json,base64,http.server,threading,functools
from playwright.sync_api import sync_playwright
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(os.path.dirname(HERE));out,ids=sys.argv[1],sys.argv[2].split(',');baked='baked' in sys.argv;film='film' in sys.argv
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT if baked else HERE));threading.Thread(target=srv.serve_forever,daemon=True).start();R={}
JS="""i=>{const m=(window.MV||MOVES)[i],e=D.ex[i],B=st.body,N=B.names;st.set(m,e.ph);const T=st.total,F=[],feet={L:[],R:[]};for(let j=0;j<B.n;j++){const n=N[B.A.ci[j*4]];if(/^(foot|toe)[LR]$/.test(n))feet[n.slice(-1)].push(j);}
 let pr=null;const tk=u=>m.tk?[0,1].map(k=>m.tk[0][k]+(m.tk[1][k]-m.tk[0][k])*st.s):[0,0];
 for(let t=0;t<T;t+=1/30){const[u,b]=st.where(t);st.at(u,b);const c=B.cur.slice(),o={t:+t.toFixed(2),u:+u.toFixed(2)};
  for(const s of'LR'){let y=9;for(const j of feet[s])y=Math.min(y,c[j*3+1]);let v=0;if(pr)for(const j of feet[s])if(c[j*3+1]<.012&&pr[j*3+1]<.012)v=Math.max(v,Math.hypot(c[j*3]-pr[j*3],c[j*3+2]-pr[j*3+2])*30);
   const S=B.p[B.ix['uarm'+s]],E=B.p[B.ix['farm'+s]],W=B.p[B.ix['hand'+s]];o['y'+s]=+y.toFixed(3);o['v'+s]=+v.toFixed(2);o['e'+s]=Math.round(S.clone().sub(E).angleTo(W.clone().sub(E))*180/Math.PI);o['h'+s]=+W.y.toFixed(2);}
  pr=c;F.push(o);}return F}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/opt/pw-browsers/chromium'),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);g=b.new_page(viewport=dict(width=300,height=280));g.on('pageerror',lambda e:print('ERR',str(e)[:300]))
    g.goto(f'http://127.0.0.1:{srv.server_port}/'+('tools/fig/audit.html' if baked else 'bake.html'));g.wait_for_function('window.READY===true',timeout=120000)
    if baked:g.evaluate("async()=>{window.D=await(await fetch('source.json')).json()}")
    for i in ids:
        if not baked:g.evaluate('i=>{make(i)}',i)
        F=R[i]=g.evaluate(JS,i);print(i,'max slide L %.2f R %.2f m/s; lowest %.3f'%(max(f['vL'] for f in F),max(f['vR'] for f in F),min(min(f['yL'],f['yR']) for f in F)))
        if film:
            W,H=300,280;c=10;fr=F[::2];S=Image.new('RGB',(W*c,H*((len(fr)+c-1)//c)))
            for k,f in enumerate(fr):
                d=g.evaluate("([i,t])=>{const m=(window.MV||MOVES)[i];if(st.mv!==m)st.set(m,D.ex[i].ph);st.sc.background=new THREE.Color(0x23262b);st.resize(300,280);st.zoom=1.25;const[u,b]=st.where(t);st.at(u,b);st.render();const c=document.createElement('canvas');c.width=300;c.height=280;const x=c.getContext('2d');x.drawImage(st.r.domElement,0,0,300,280);x.fillStyle='#8f8';x.fillText(t.toFixed(2)+' u'+u.toFixed(2),4,274);return c.toDataURL('image/jpeg',.88).split(',')[1]}",[i,f['t']])
                S.paste(Image.open(io.BytesIO(base64.b64decode(d))),(k%c*W,k//c*H))
            S.save(f'{out}_{i}.jpg',quality=88)
    b.close()
json.dump(R,open(out+'.json','w'))
