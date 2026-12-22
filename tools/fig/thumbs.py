import glob,os,numpy as np
from PIL import Image
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))+'/public/fig/'; os.makedirs(R+'thumbs',exist_ok=True); tot=0
for f in glob.glob(R+'stills/*.webp'):
    im=Image.open(f).convert('RGBA'); a=np.asarray(im).astype(int)
    body=(a[...,3]>200)&(a[...,0]>120)&(a[...,0]>=a[...,2])  # skin and worked muscles, not equipment
    ys,xs=np.where(body); x0,x1=np.percentile(xs,[.3,99.7]); y0,y1=np.percentile(ys,[.3,99.7])
    w=(x1-x0)*1.14; h=(y1-y0)*1.14; k=72/52
    if w/h<k: w=h*k
    else: h=w/k
    w=min(max(w,150),360); h=w/k; cx=min(max((x0+x1)/2,w/2),360-w/2); cy=min(max((y0+y1)/2,h/2),260-h/2)
    t=im.crop((round(cx-w/2),round(cy-h/2),round(cx+w/2),round(cy+h/2))).resize((216,156),Image.LANCZOS)
    o=R+'thumbs/'+os.path.basename(f); t.save(o,quality=78,method=6); tot+=os.path.getsize(o)
print(tot)
