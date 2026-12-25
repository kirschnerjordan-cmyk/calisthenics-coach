# Height of each foot at every key of a move: python3 toes.py id[,id]
import sys;from shot import run
js=lambda i:f"(()=>{{make('{i}');const m=MV['{i}'],B=st.body,o=[];for(let u=0;u<m.keys.length;u++){{show('{i}',u);o.push(['toeL','toeR','footL','footR'].map(n=>B.p[B.ix[n]].y.toFixed(3)).join(' '))}}return '{i}\\n'+o.join('\\n')}})()"
run('bake.html',[('/tmp/x.png',js(i)) for i in sys.argv[1].split(',')],200,150)
