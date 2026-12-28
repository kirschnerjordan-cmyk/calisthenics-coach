import json,sys,os,io,base64;from playwright.sync_api import sync_playwright;import http.server,threading,functools
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__));OUT=sys.argv[1];only=sys.argv[2].split(',') if len(sys.argv)>2 else None
D=json.load(open(HERE+'/source.json'));ids=list(D['ex'])
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=HERE));threading.Thread(target=srv.serve_forever,daemon=True).start()
for d in('stills','thumbs','maps'):os.makedirs(f'{OUT}/{d}',exist_ok=True)
JS="""()=>{const S=st,B=S.body;S.sc.background=null;
window.cap=(w,h)=>{S.resize(w,h);S.render();return S.r.domElement.toDataURL('image/png').split(',')[1]};
const free=(x,y,z)=>({free:1,off:0,d:[0,-1,0],n:[-.35,0,1],curl:[14,18,12],pole:[.6,-.4,-.7],p:[x,y,z],fr:.975});
const L={hip:0,knee:3,add:0,foot:-3,toe:0};
const P={pitch:0,roll:0,tilt:0,root:[0,.93,0],spine:[0,0,0,0,0],sh:{el:0,pro:0},legL:L,legR:{...L},handL:free(.35,.93,.02),handR:free(.35,.93,.02)};
window.stand=(m,az)=>{S.mv={keys:[P],ph:[0],props:[],az};S.plan(S.mv);S.ph=[{m}];S.props([]);S.dyn=[];B.oneSide('');S.at(0);S.floor.visible=false;S.bb=[[-.47,.0,-.2],[.47,1.80,.2]];S.az=az;S.elv=.02;S.zoom=1.10;const r=cap(300,620);S.floor.visible=true;return r;};}"""
im=lambda b:Image.open(io.BytesIO(base64.b64decode(b))).convert('RGBA')
# with a list of ids only those are built; the rest keep the moves they have
old={}
if only and os.path.exists(HERE+'/../../public/fig/moves.js'):
    F=HERE+'/../../public/fig/';old={**json.loads(open(F+'moves.js').read()[len('window.MOVES='):-1]),**json.loads(open(F+'moves2.js').read()[len('Object.assign(window.MOVES,'):-2])}
moves={};LIB=json.load(open(HERE+'/../../src/data/libfigs.json'))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=b.new_page(viewport=dict(width=400,height=300));pg.on('pageerror',lambda e:print('ERR',str(e)[:300]))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/bake.html');pg.wait_for_function('window.READY===true',timeout=120000);pg.evaluate('('+JS+')()')
    seen={}
    for i in ids:
        if only and i not in only:
            if i in old:moves[i]=old[i]
            continue
        mv=json.loads(pg.evaluate("i=>{make(i);const m={...MV[i],keys:MV[i].keys.map(k=>{const q=finish(k);delete q.name;return q})};m.bb=finish(m.bb);m.props=finish(m.props);return JSON.stringify(m)}",i));mv['bb']=[[round(x,2) for x in q] for q in mv['bb']];moves[i]=mv
        s=im(pg.evaluate("i=>{const e=D.ex[i];st.set(MV[i],e.ph);st.at(MV[i].pic??MV[i].keys.length-1);return cap(720,520)}",i));s.save(f'{OUT}/stills/{i}.webp',quality=80,method=6)
        q=im(pg.evaluate("()=>{st.pg.visible=st.floor.visible=false;const r=cap(720,520);st.pg.visible=st.floor.visible=true;return r}"));a=q.getchannel('A').getbbox() or (0,0,720,520);w=(a[2]-a[0])*1.1;h=(a[3]-a[1])*1.1;k=72/52;w,h=(max(w,h*k),max(h,w/k));cx,cy=(a[0]+a[2])/2,(a[1]+a[3])/2
        s.crop((round(cx-w/2),round(cy-h/2),round(cx+w/2),round(cy+h/2))).resize((216,156),Image.LANCZOS).save(f'{OUT}/thumbs/{i}.webp',quality=78,method=6)
        pk={}
        for q in D['ex'][i]['ph']:
            for m,v in q['m'].items():pk[m]=max(pk.get(m,0),v)
        if LIB.get(i,{}).get('map'):continue # shares another lift's muscle picture
        key=json.dumps(pk,sort_keys=True)
        if key not in seen:seen[key]=[im(pg.evaluate("([m,a])=>stand(m,a)",[pk,x])) for x in(0,3.14159265)]
        box=tuple(round(v*300/210) for v in (12, 37, 198, 416));g=Image.new('RGBA',(376, 379));[g.paste(q.crop(box).resize((186,379),Image.LANCZOS),(n*190,0)) for n,q in enumerate(seen[key])];g.save(f'{OUT}/maps/{i}.webp',quality=72,method=6,alpha_quality=75)
    b.close()
# the lifts of the weights library go in a second file, fetched when one is opened
core={k:v for k,v in moves.items() if not D['ex'][k].get('more')};more={k:v for k,v in moves.items() if k not in core}
open(OUT+'/moves.js','w').write('window.MOVES='+json.dumps(core,separators=(',',':'))+';')
open(OUT+'/moves2.js','w').write('Object.assign(window.MOVES,'+json.dumps(more,separators=(',',':'))+');')
print(len(moves),'moves',os.path.getsize(OUT+'/moves.js')//1024,'KB;',len(seen),'maps;',{d:sum(os.path.getsize(f'{OUT}/{d}/{f}') for f in os.listdir(f'{OUT}/{d}'))//1024 for d in('stills','thumbs','maps')})
