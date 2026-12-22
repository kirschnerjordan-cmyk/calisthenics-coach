import json,sys,os,http.server,threading,functools
from playwright.sync_api import sync_playwright
import os
HERE=os.path.dirname(os.path.abspath(__file__))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=HERE));threading.Thread(target=srv.serve_forever,daemon=True).start()
JS=r"""()=>{const B=st.body,N=B.names,nv=B.n;const prim=new Int16Array(nv);for(let i=0;i<nv;i++)prim[i]=B.A.ci[i*4];
const isHand=k=>/^(hand|f[1-5])/.test(k);
const segs=[];for(const s of'LR'){segs.push(['thigh'+s,'thigh'+s,'shin'+s],['shin'+s,'shin'+s,'foot'+s],['uarm'+s,'uarm'+s,'farm'+s],['farm'+s,'farm'+s,'hand'+s]);}
window.probe=(id)=>{make(id);const mv=MV[id],n=mv.keys.length-1;let worst={d:0},merged=9;
 for(let q=0;q<=n*8;q++){const u=q/8;st.at(u);const c=B.cur;
  const hv={L:[],R:[]};for(let i=0;i<nv;i++){const k=N[prim[i]];if(isHand(k))hv[k.slice(-1)].push(i);}
  const cen=s=>{let x=0,y=0,z=0;for(const i of hv[s]){x+=c[i*3];y+=c[i*3+1];z+=c[i*3+2];}const m=hv[s].length;return[x/m,y/m,z/m];};
  const a=cen('L'),b=cen('R');merged=Math.min(merged,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]));
  for(const[name,j0,j1]of segs){const p0=B.p[B.ix[j0]],p1=B.p[B.ix[j1]];const ax=[p1.x-p0.x,p1.y-p0.y,p1.z-p0.z],L=Math.hypot(...ax);if(L<.05)continue;ax[0]/=L;ax[1]/=L;ax[2]/=L;
   // radius of this limb along its length, from its own skin
   const bins=Array.from({length:8},()=>[]);const bi=B.ix[j0];
   for(let i=0;i<nv;i++){if(prim[i]!==bi)continue;const v=[c[i*3]-p0.x,c[i*3+1]-p0.y,c[i*3+2]-p0.z],t=v[0]*ax[0]+v[1]*ax[1]+v[2]*ax[2];if(t<.03||t>L-.03)continue;const r=Math.hypot(v[0]-t*ax[0],v[1]-t*ax[1],v[2]-t*ax[2]);bins[Math.min(7,Math.floor(t/L*8))].push(r);}
   const rad=bins.map(a=>{if(a.length<6)return 0;a.sort((x,y)=>x-y);return a[Math.floor(a.length*.25)];});
   for(const s of'LR'){if(name==='uarm'+s||name==='farm'+s)continue;for(const i of hv[s]){const v=[c[i*3]-p0.x,c[i*3+1]-p0.y,c[i*3+2]-p0.z],t=v[0]*ax[0]+v[1]*ax[1]+v[2]*ax[2];if(t<.03||t>L-.03)continue;const r=rad[Math.min(7,Math.floor(t/L*8))];if(!r)continue;const d=r-Math.hypot(v[0]-t*ax[0],v[1]-t*ax[1],v[2]-t*ax[2]);if(d>worst.d)worst={d:+d.toFixed(3),u:+u.toFixed(2),hand:s,limb:name};}}}}
 return JSON.stringify({id,...worst,merged:+merged.toFixed(3)});};}"""
ids=sys.argv[1].split(',') if len(sys.argv)>1 else list(json.load(open(HERE+'/source.json'))['ex'])
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=b.new_page(viewport=dict(width=300,height=200))
    pg.on('pageerror',lambda e:print('ERR',str(e)[:300]))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/bake.html');pg.wait_for_function('window.READY===true',timeout=120000);pg.evaluate('('+JS+')()')
    out=[]
    for i in ids:
        try: out.append(json.loads(pg.evaluate('i=>probe(i)',i)))
        except Exception as e: print('FAIL',i,str(e)[:200])
    b.close()
bad=sorted([o for o in out if o.get('d',0)>0.012],key=lambda o:-o['d'])
print(len(out),'moves;',len(bad),'with a hand inside a limb > 1.2 cm')
for o in bad: print(o)
print('hands merged (<4cm):',[(o['id'],o['merged']) for o in out if o['merged']<.04])
