import sys,asyncio
from playwright.sync_api import sync_playwright
# usage: shot.py page.html out.png W H js
import http.server,threading,functools,os
def run(page,outs,w=1200,h=800):
    H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=os.getcwd())
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(s,*a):pass
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=os.getcwd()));threading.Thread(target=srv.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=b.new_page(viewport=dict(width=w,height=h))
        pg.on('console',lambda m:print('>',m.text[:400]));pg.on('pageerror',lambda e:print('ERR',str(e)[:800]))
        pg.goto(f'http://127.0.0.1:{srv.server_port}/{page}');pg.wait_for_function('window.READY===true',timeout=120000)
        for o,js in outs:
            if js:
                r=pg.evaluate(js)
                if r is not None:print(r)
            pg.screenshot(path=o)
        b.close()
if __name__=='__main__':
    a=sys.argv;run(a[1],[(a[2],a[5] if len(a)>5 else None)],int(a[3]),int(a[4]))
