# Frames along a move, side by side, for checking by eye: python3 strip.py out.png id[,id] [frames] [az]
import sys;from shot import run;from PIL import Image
ids=sys.argv[2].split(',');n=int(sys.argv[3]) if len(sys.argv)>3 else 6;az=sys.argv[4] if len(sys.argv)>4 else 'undefined';outs=[]
for i in ids:
    for f in range(n):
        js=f"(()=>{{try{{{'const r=make(%r);'%i if f==0 else ''}const m=MV['{i}'],u=(m.keys.length-1)*{f}/{n-1};show('{i}',u,{az});{'return %r+\" \"+JSON.stringify(r,(k,v)=>typeof v===\"number\"?+v.toFixed(3):v)'%i if f==0 else ''}}}catch(e){{return '{i} FAIL '+e.stack.slice(0,500)}}}})()"
        outs.append((f'/tmp/sheets/{i}_{f}.png',js))
import os;os.makedirs('/tmp/sheets',exist_ok=True)
import os as _o;SZ=int(_o.environ.get('SZ','300'));run('bake.html',outs,SZ,SZ)
S=Image.new('RGB',(n*SZ,len(ids)*SZ))
for r,i in enumerate(ids):
    for f in range(n):S.paste(Image.open(f'/tmp/sheets/{i}_{f}.png'),(f*SZ,r*SZ))
S.save(sys.argv[1])
