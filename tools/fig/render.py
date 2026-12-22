import os,json,sys,base64,http.server,functools,threading,io
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
def open_page(p,root=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))+'/public'):
    srv=http.server.ThreadingHTTPServer(('localhost',0),functools.partial(Q,directory=root)); threading.Thread(target=srv.serve_forever,daemon=True).start()
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':900,'height':700},device_scale_factor=1)
    pg.on('console',lambda m: print('LOG',m.text[:200]) if m.type in('error','warning') and 'GPU' not in m.text and 'GL Driver' not in m.text else None)
    u=f'http://localhost:{srv.server_address[1]}/'
    pg.route('**/h.html',lambda r:r.fulfill(content_type='text/html',body='<body style="margin:0"><div id=b style="position:relative"></div>'))
    pg.goto(u+'h.html'); pg.add_script_tag(url=u+'fig/fig3d.js')
    print('ready',pg.evaluate("new Promise(r=>Fig3D.ready(r))"))
    pg.evaluate("""async()=>{const t=Date.now();while(!(window.__FIG3D_BODY&&Fig3D._internals().R.human)&&Date.now()-t<60000) await new Promise(r=>setTimeout(r,200));
    window.shot=(frames,idx,view,w,h,q)=>new Promise(res=>{const c=document.createElement('canvas');c.style.cssText=`width:${w}px;height:${h}px;display:block`;b.replaceChildren(c);
      let done=0;const fin=()=>{if(done)return;done=1;requestAnimationFrame(()=>{res(c.toDataURL('image/webp',q));Fig3D.detach(c);});};
      Fig3D.attach(c,{frames,view,still:true,stillIdx:idx,onReady:fin});setTimeout(fin,25000);});}""")
    return b,pg
def shot(pg,frames,idx,view='q',w=360,h=260,q=.82):
    return base64.b64decode(pg.evaluate("a=>shot(...a)",[frames,idx,view,w,h,q]).split(',')[1])
