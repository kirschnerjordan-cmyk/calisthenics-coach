import sys,json;from shot import run
D=json.load(open('source.json'));ids=sys.argv[1].split(',') if len(sys.argv)>1 else list(D['ex'])
import io,contextlib
f=io.StringIO()
with contextlib.redirect_stdout(f):run('bake.html',[('/tmp/x.png',f"(()=>{{try{{return '{i} '+JSON.stringify(make('{i}'),(k,v)=>typeof v==='number'?+v.toFixed(3):v)}}catch(e){{return '{i} FAIL '+e.stack.slice(0,300)}}}})()") for i in ids],200,150)
for l in f.getvalue().splitlines():
    if 'FAIL' in l:print(l);continue
    if '{' not in l:continue
    i,j=l.split(' ',1);r=json.loads(j);b=[]
    if r['floor']<-.02:b.append(f"floor {r['floor']}@{r['at']}")
    if r['bar']<.012:b.append(f"bar {r['bar']}@{r['barAt']}")
    if r['off']>.012:b.append(f"handoff {r['off']}@{r['offAt']}")
    if r['slide']>.03:b.append(f"slide {r['slide']}")
    if r['jump']>.22:b.append(f"jump {r['jump']}@{r['jAt']}")
    if r['box']>.03:b.append(f"box {r['box']}@{r.get('boxAt')}")
    if b:print(i,r['kind'],'|',' ; '.join(b))
