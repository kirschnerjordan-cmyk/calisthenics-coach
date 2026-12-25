# Contact sheet for checking moves by eye: python3 sheet.py out.png id[,id] [az]
import sys,io,json;from shot import run;from PIL import Image
ids=sys.argv[2].split(',');az=sys.argv[3] if len(sys.argv)>3 else 'undefined';outs=[]
for i in ids:
    outs.append((f'/tmp/sheets/{i}_0.png',f"(()=>{{try{{const r=make('{i}');show('{i}',0,{az});return '{i} '+JSON.stringify(r,(k,v)=>typeof v==='number'?+v.toFixed(3):v)}}catch(e){{return '{i} FAIL '+e.stack.slice(0,400)}}}})()"))
    outs.append((f'/tmp/sheets/{i}_1.png',f"(()=>{{try{{show('{i}',MV['{i}'].keys.length-1,{az})}}catch(e){{}}}})()"))
run('bake.html',outs,330,300)
W=min(4,len(ids))*660;rows=(len(ids)+3)//4;S=Image.new('RGB',(W,rows*300))
for n,i in enumerate(ids):
    for k in(0,1):S.paste(Image.open(f'/tmp/sheets/{i}_{k}.png'),((n%4)*660+k*330,(n//4)*300))
S.save(sys.argv[1])
