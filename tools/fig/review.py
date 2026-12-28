# Builds moves from source, measures them (audit.js) and draws a filmstrip of each: python3 review.py out_prefix id,id|from:file.json [frames] ; writes out_prefix.json and out_prefix_N.jpg ; SHARDS=4 splits the work
import sys,os,io,json,base64,subprocess,http.server,threading,functools
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
HERE=os.path.dirname(os.path.abspath(__file__));out,a=sys.argv[1:3];F=int(sys.argv[3]) if len(sys.argv)>3 else 8
ids=json.load(open(a[5:])) if a.startswith('from:') else a.split(',') if a!='all' else list(json.load(open(HERE+'/source.json'))['ex'])
P=int(os.environ.get('SHARDS','4'));W,H=200,185;ROWS=16
if 'SHARD' not in os.environ:
    ps=[subprocess.Popen([sys.executable,__file__,f'{out}.s{k}',','.join(ids[k::P]),str(F)],env={**os.environ,'SHARD':str(k)}) for k in range(P) if ids[k::P]];R={}
    for k,p in enumerate(ps):p.wait();R.update(json.load(open(f'{out}.s{k}.json')));os.remove(f'{out}.s{k}.json')
    json.dump({i:R[i] for i in ids if i in R},open(out+'.json','w'))
    if F:
        for n in range(0,len(ids),ROWS*2):
            c=[i for i in ids[n:n+ROWS*2] if os.path.exists(f'{out}.{i}.jpg')];h=(len(c)+1)//2;S=Image.new('RGB',(W*F*2+8,H*h))
            for q,i in enumerate(c):S.paste(Image.open(f'{out}.{i}.jpg'),((q//h)*(W*F+8),(q%h)*H));os.remove(f'{out}.{i}.jpg')
            S.save(f'{out}_{n//(ROWS*2)}.jpg',quality=85)
    print(len(R),'moves');sys.exit()
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=HERE));threading.Thread(target=srv.serve_forever,daemon=True).start();R={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/opt/pw-browsers/chromium'),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);g=b.new_page(viewport=dict(width=W,height=H));g.on('pageerror',lambda e:print('ERR',str(e)[:300]))
    g.goto(f'http://127.0.0.1:{srv.server_port}/bake.html');g.wait_for_function('window.READY===true',timeout=120000)
    g.evaluate("()=>new Promise(r=>{window.AUDIT=0;const s=document.createElement('script');s.src='audit.js';document.body.append(s);const f=()=>window.AUDIT?r():setTimeout(f,50);f();})")
    g.evaluate("""()=>{st.sc.background=new THREE.Color(0x23262b);window.film=(i,F)=>{const c=document.createElement('canvas');c.width=%d*F;c.height=%d;const x=c.getContext('2d'),m=MV[i];st.set(m,D.ex[i].ph);st.zoom=1.22;
      for(let k=0;k<F;k++){let u,q=0;if(m.tm)[u,q]=st.where(.45+(st.total-.9)*k/(F-1));else u=(m.keys.length-1)*k/(F-1);st.at(u,q);st.render();x.drawImage(st.r.domElement,k*%d,0,%d,%d);x.fillStyle='#8f8';x.font='10px sans-serif';x.fillText(u.toFixed(2),k*%d+4,%d);}
      return c.toDataURL('image/jpeg',.85).split(',')[1]}}"""%(W,H,W,W,H,W,H-5))
    for i in ids:
        try:
            r=g.evaluate("i=>{const r=make(i),q=audit(i,false);q.bake={floor:r.floor,off:r.off,box:r.box,boxAt:r.boxAt};q.n=MV[i].keys.length;return q}",i);R[i]=r
            if F:
                m=Image.open(io.BytesIO(base64.b64decode(g.evaluate('([i,F])=>film(i,F)',[i,F]))));d=ImageDraw.Draw(m);d.text((5,3),i,fill='#ff0');d.rectangle((0,0,m.width-1,H-1),outline='#555');m.save(f"{out.rsplit('.s',1)[0]}.{i}.jpg",quality=88)
        except Exception as e:print(i,'FAIL',str(e)[:300])
    b.close()
json.dump(R,open(out+'.json','w'))
