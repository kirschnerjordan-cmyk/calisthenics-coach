import json,sys,re
# ids of the moves written in one lib file, in order
s=open('lib/%s.js'%sys.argv[1]).read();slug=lambda n:'w_'+re.sub(r'^_|_$','',re.sub(r'[^a-z0-9]+','_',n.lower().replace('&','and')))
D=json.load(open('source.json'))['ex'];names={v['n']:k for k,v in D.items() if k.startswith('w_')}
pos=sorted((s.find("'"+n+"'") if s.find("'"+n+"'")>=0 else s.find('"'+n+'"'),k) for n,k in names.items() if ("'"+n+"'") in s or ('"'+n+'"') in s)
json.dump([k for _,k in pos],open('/tmp/sheets/%s.json'%sys.argv[1],'w'));print(len(pos))
