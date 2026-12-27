# Contact sheets of the library figures, first and top position, with their names and check results: python3 look.py out.png id,id [cols]
import sys,json,io,base64,os,threading,functools,http.server
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
ids=sys.argv[2].split(',');cols=int(sys.argv[3]) if len(sys.argv)>3 else 5;W,H=230,210
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def translate_path(s,p):
        if 'source.json' in p and os.path.exists('/tmp/w/src_test.json'):return '/tmp/w/src_test.json'
        return super().translate_path(p)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=os.path.dirname(os.path.abspath(__file__))));threading.Thread(target=srv.serve_forever,daemon=True).start()
im=lambda b:Image.open(io.BytesIO(base64.b64decode(b.split(',')[1]))).convert('RGB')
S=None
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=b.new_page(viewport=dict(width=W,height=H));pg.on('pageerror',lambda e:print('ERR',str(e)[:400]))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/bake.html');pg.wait_for_function('window.READY===true',timeout=120000);pg.evaluate("st.sc.background=new THREE.Color(0x23262b)")
    cells=[]
    for i in ids:
        try:r=pg.evaluate("i=>make(i)",i)
        except Exception as e:print(i,'FAIL',str(e)[:300]);continue
        w=[]
        if r['floor']<-.02:w.append(f"floor {r['floor']:.2f}@{r['at']}")
        if r['off']>.012:w.append(f"hand {r['off']:.2f}@{r['offAt']}")
        if r['slide']>.03:w.append(f"slide {r['slide']:.2f}")
        if r['box']>.03:w.append(f"box {r['box']:.2f}@{r.get('boxAt')}")
        if w:print(i,' ; '.join(w))
        n=pg.evaluate("i=>MV[i].keys.length",i);ks=[0,n-1] if n<3 else [0,1,n-1] if n==3 else [0,1,2,n-1] if n<=4 else [0,n//3,2*n//3,n-1]
        cells+=[(i if j==0 else '',im(pg.evaluate("([i,u])=>{show(i,u);return st.r.domElement.toDataURL('image/jpeg',.85)}",[i,k]))) for j,k in enumerate(ks)]
    b.close()
cols*=2;rows=-(-len(cells)//cols);S=Image.new('RGB',(cols*W,rows*H));d=ImageDraw.Draw(S)
for k,(t,m) in enumerate(cells):
    x,y=(k%cols)*W,(k//cols)*H;S.paste(m,(x,y))
    if t:d.rectangle((x,y,x+W-1,y+12),fill=(60,20,60));d.text((x+3,y),t[2:40],fill=(255,255,120))
S.save(sys.argv[1],quality=85)
