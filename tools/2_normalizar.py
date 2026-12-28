import cv2,numpy as np
from importlib import import_module; run,U=(lambda m:(m.run,m.U))(import_module("1_recorte")) # run,U
# --- meio perfil (jogo) e frente (abertura e descanso)
W,H=900,1024
BELT={'azul':(382,497),'amarelo':(396,453),'rosa':(384,464),'verde':(330,396)}
def clean(i,m,holes_from,k,spur=False):
    m=np.clip((m-.2)/.7,0,1); b=(m>.5).astype(np.uint8)
    n,l,s,_=cv2.connectedComponentsWithStats(b); b=np.isin(l,[j for j in range(1,n) if s[j,4]>500]).astype(np.uint8)
    f=np.zeros_like(b); c,_=cv2.findContours(b,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); cv2.drawContours(f,c,-1,1,-1); hy,hx=holes_from; f[:hy]=0; f[hy:hy+int(i.shape[0]*.105),:hx]=0
    keep=cv2.dilate(b,np.ones((7,7))); m=np.maximum(m*keep,cv2.erode(f,np.ones((3,3))).astype(np.float32))
    if spur: z=int(i.shape[0]*.93); q=cv2.morphologyEx(m[z:],cv2.MORPH_OPEN,np.ones((21,21))); m[z:]=np.minimum(m[z:],cv2.dilate(q,np.ones((5,5))))
    core=(cv2.erode((m>.97).astype(np.uint8),np.ones((3,3)))>0).astype(np.uint8)
    _,lb=cv2.distanceTransformWithLabels(1-core,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); ys,xs=np.where(core>0); lut=np.zeros((lb.max()+1,3),np.uint8); lut[lb[ys,xs]]=i[ys,xs]
    near=lut[lb]; near=cv2.GaussianBlur(near,(0,0),1.2); t=np.clip((m-.55)/.45,0,1)[...,None]**1.5
    return (i*t+near*(1-t)).astype(np.uint8),m
def place(i,m,cx,top,sole):
    s=970/(sole-top); M=np.float32([[s,0,W/2-cx*s],[0,s,1006-sole*s]]); sm=lambda x,b:cv2.warpAffine(x,M,(W,H),flags=cv2.INTER_AREA if s<1 else cv2.INTER_LANCZOS4,borderMode=b)
    if s<.75: q=1/s*.42; i=cv2.GaussianBlur(i,(0,0),q); m=cv2.GaussianBlur(m,(0,0),q)
    return np.dstack([sm(i,cv2.BORDER_REPLICATE),np.clip(sm(m,cv2.BORDER_CONSTANT)*255,0,255).astype(np.uint8)])
def hair(r):
    c,a=r[...,:3].copy(),r[...,3]; Y,X=np.mgrid[0:H,0:W]; z=((X<318)&(Y>90)&(Y<505))|((X>535)&(Y>90)&(Y<356)); f=c.astype(int); L=f.sum(2)
    dist=cv2.distanceTransform((a>60).astype(np.uint8),cv2.DIST_L2,5); bad=z&((f[...,0]>f[...,2]-12)|(f[...,1]>f[...,2]-4))&(dist<16); bad=cv2.dilate(bad.astype(np.uint8),np.ones((3,3)))>0; bad&=z
    good=((a>240)&~bad&(L<330)).astype(np.uint8); _,lb=cv2.distanceTransformWithLabels(1-good,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); ys,xs=np.where(good>0); lut=np.zeros((lb.max()+1,3),np.uint8); lut[lb[ys,xs]]=c[ys,xs]
    n=cv2.GaussianBlur(lut[lb],(0,0),1.5); t=cv2.GaussianBlur(bad.astype(np.float32),(0,0),1)[...,None]; lum=np.clip(L/ (n.astype(int).sum(2)+1),.7,1.5)[...,None]
    return np.dstack([np.clip(c*(1-t)+n*lum*t,0,255).astype(np.uint8),a])
if __name__=='__main__':
    out=[]
    for k in BELT:
        i=cv2.imread(k+'.png'); g=np.load(k+'_g.npy').copy(); h=i.shape[0]
        if k=='azul': a=np.load(k+'_a.npy'); g[:125]=np.maximum(g[:125],a[:125]); g[978:]=0; g[960:,:330]=0
        if k=='rosa': g[:100]=np.clip(g[:100]*1.5,0,1)
        c,m=clean(i,g,(BELT[k][1],BELT[k][0]-int(i.shape[0]*.07)),k); ys=np.where((m>.5).sum(1)>2)[0]; r=hair(place(c,m,BELT[k][0],ys[0],ys[-1])); cv2.imwrite(f'n_{k}.png',r); print(k,ys[0],ys[-1])
        v=(r[...,:3]*(r[...,3:]/255.)+np.array((90,90,90))*(1-r[...,3:]/255.)).astype(np.uint8)
        for q in range(0,1024,100): cv2.line(v,(0,q),(W,q),(130,130,130),1); cv2.putText(v,str(q),(2,q+14),0,.45,(0,255,255),1)
        for q in range(0,900,100): cv2.line(v,(q,0),(q,H),(130,130,130),1); cv2.putText(v,str(q),(q+2,1018),0,.45,(0,255,255),1)
        out.append(v)
    cv2.imwrite('grid.jpg',np.vstack([np.hstack(out[:2]),np.hstack(out[2:])]))
    for k,f in {'azul':'f08e8867','amarelo':'a5427868','rosa':'ecc09e71','verde':'99bd57e8'}.items():
        i=cv2.imread(U%f)[150:2540,60:1400]; P=int((i.shape[0]-i.shape[1])/2); g=run('g',cv2.copyMakeBorder(i,0,0,P,P,cv2.BORDER_REPLICATE))[:,P:P+i.shape[1]]; np.save(f'f_{k}.npy',g)
        c,m=clean(i,g,(1160,1),k,True); ys=np.where((m>.5).sum(1)>2)[0]; print('f',k,ys[0],ys[-1]); r=place(c,m,725-60,ys[0],ys[-1]); cv2.imwrite(f'nf_{k}.png',r)
    cv2.imwrite('fr.jpg',np.hstack([(lambda r:(r[...,:3]*(r[...,3:]/255.)+np.array((200,60,200))*(1-r[...,3:]/255.)).astype(np.uint8)[:,130:770])(cv2.imread(f'nf_{k}.png',-1)) for k in BELT]))
