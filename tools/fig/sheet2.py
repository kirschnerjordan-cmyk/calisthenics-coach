# Contact sheet with names for many moves in one go: python3 sheet2.py out_prefix id,id|prefix:file [frames] ; prints problems found on the way
import sys,os,io,json,base64,http.server,threading,functools
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
HERE=os.path.dirname(os.path.abspath(__file__));out=sys.argv[1];F=int(sys.argv[3]) if len(sys.argv)>3 else 0
D=json.load(open(HERE+'/source.json'))['ex'];a=sys.argv[2];ids=[i for i in a.split(',')] if not a.startswith('from:') else [i for i in json.load(open(a[5:]))]
P=int(os.environ.get('SHARDS','1'))
if P>1 and 'SHARD' not in os.environ: # split the work between a few browsers
    import subprocess
    n=len(ids);cut=[ids[n*k//P:n*(k+1)//P] for k in range(P)];ps=[subprocess.Popen([sys.executable,__file__,f'{out}_{k}',','.join(c)]+sys.argv[3:],env={**os.environ,'SHARD':str(k)},stdout=subprocess.PIPE,text=True) for k,c in enumerate(cut) if c]
    for q in ps:print(q.communicate()[0],end='')
    sys.exit()
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=HERE));threading.Thread(target=srv.serve_forever,daemon=True).start()
W,HH=300,270;per=int(os.environ.get('PER','24'));cells=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=b.new_page(viewport=dict(width=W,height=HH));pg.on('pageerror',lambda e:print('ERR',str(e)[:300]))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/bake.html');pg.wait_for_function('window.READY===true',timeout=120000)
    pg.evaluate("()=>{st.sc.background=new THREE.Color(0x23262b);window.cap=()=>{st.render();return st.r.domElement.toDataURL('image/jpeg',.85).split(',')[1]}}")
    for i in ids:
        r=pg.evaluate("i=>{try{const r=make(i);r.n=MV[i].keys.length;return r}catch(e){return{err:e.stack.slice(0,400)}}}",i)
        if 'err' in r:print(i,'FAIL',r['err'][:160]);continue
        m=[]
        if r['floor']<-.03:m.append(f"floor {r['floor']:.2f}@{r['at']}")
        if r['off']>.02:m.append(f"handoff {r['off']:.2f}@{r['offAt']}")
        if r['jump']>.3:m.append(f"jump {r['jump']:.2f}@{r['jAt']}")
        if r['box']>.05:m.append(f"box {r['box']:.2f}@{r.get('boxAt')}")
        if m:print(i,' ; '.join(m))
        n=F or min(4,max(2,r['n']));us=[(r['n']-1)*k/(n-1) for k in range(n)]
        if not F and r['n']>4:us=[round(u) for u in us]
        fr=[Image.open(io.BytesIO(base64.b64decode(pg.evaluate("([i,u])=>{const e=D.ex[i];st.set(MV[i],e.ph);st.at(u);return cap()}",[i,u])))) for u in us]
        c=Image.new('RGB',(W*len(fr),HH));[c.paste(f,(k*W,0)) for k,f in enumerate(fr)];ImageDraw.Draw(c).text((6,4),i[2:]+' '+str([round(u,1) for u in us][1:-1] or ''),fill='#ff0');ImageDraw.Draw(c).rectangle((0,0,c.width-1,HH-1),outline='#555');cells.append(c)
    b.close()
# flow the cells into rows of 6 frames
rows=[];cur=[];w=0
for c in cells:
    if w+c.width>W*6:rows.append(cur);cur=[];w=0
    cur.append(c);w+=c.width
if cur:rows.append(cur)
R=7
for k in range(0,len(rows),R):
    S=Image.new('RGB',(W*6,HH*len(rows[k:k+R])))
    for y,r in enumerate(rows[k:k+R]):
        x=0
        for c in r:S.paste(c,(x,y*HH));x+=c.width
    S.save(f'{out}_{k//R}.jpg',quality=88)
print('sheets',(len(rows)+R-1)//R)
