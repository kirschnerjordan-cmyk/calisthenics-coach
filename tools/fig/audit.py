# Measures the motion of finished moves, frame by frame: python3 audit.py out.json [id,id | from:file.json] ; SHARDS=4 splits the work between browsers
import sys,os,json,subprocess,http.server,threading,functools
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(os.path.dirname(HERE));out=sys.argv[1]
a=sys.argv[2] if len(sys.argv)>2 else '';ids=json.load(open(a[5:])) if a.startswith('from:') else a.split(',') if a else list(json.load(open(HERE+'/source.json'))['ex'])
P=int(os.environ.get('SHARDS','1'))
if P>1 and 'SHARD' not in os.environ:
    ps=[subprocess.Popen([sys.executable,__file__,f'{out}.{k}',','.join(ids[k::P])],env={**os.environ,'SHARD':str(k)}) for k in range(P) if ids[k::P]];R={}
    for k,p in enumerate(ps):p.wait();R.update(json.load(open(f'{out}.{k}')));os.remove(f'{out}.{k}')
    json.dump(R,open(out,'w'));print(len(R),'moves');sys.exit()
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start();R={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/opt/pw-browsers/chromium'),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);g=b.new_page(viewport=dict(width=200,height=150));g.on('pageerror',lambda e:print('ERR',str(e)[:300]))
    g.goto(f'http://127.0.0.1:{srv.server_port}/tools/fig/audit.html');g.wait_for_function('window.READY===true',timeout=60000)
    for i in ids:
        try:R[i]=g.evaluate('i=>audit(i,%s)'%('true' if os.environ.get('TUNE') else 'false'),i)
        except Exception as e:print(i,'FAIL',str(e)[:200])
    b.close()
json.dump(R,open(out,'w'))
