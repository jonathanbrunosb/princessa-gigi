import cv2,numpy as np,json,os
from PIL import Image
O='/home/claude/princesa/src/assets/princess/'; [os.remove(O+f) for f in os.listdir(O)]
W,H=900,1024
D=dict(
 azul=dict(arm=[(585,427),(551,468),(570,502),(640,502),(730,400),(730,300),(620,300),(625,395),(600,437)],piv=(562,447),
  back=[(326,934),(374,936),(384,952),(384,962),(370,978),(330,978),(316,962),(314,950)],front=[(484,944),(592,944),(592,1012),(484,1012)],ank=(352,526),eyes=[(428,239),(519,236)],mouth=(480,304)),
 amarelo=dict(arm=[(548,421),(504,449),(514,502),(600,562),(712,575),(712,500),(620,498),(578,450)],piv=(524,432),
  back=[(300,934),(340,940),(352,956),(352,980),(286,980),(286,950)],front=[(452,948),(552,946),(552,1010),(506,1004),(490,996),(452,995)],ank=(320,482),eyes=[(405,226),(486,223)],mouth=(451,289)),
 rosa=dict(arm=[(592,411),(558,449),(575,480),(650,480),(735,390),(735,300),(640,300),(640,378),(606,424)],piv=(572,427),
  back=[(278,914),(318,922),(328,938),(328,968),(262,968),(264,928)],front=[(456,938),(552,934),(552,1012),(456,1012)],ank=(298,488),eyes=[(437,229),(523,222)],mouth=(486,290)),
 verde=dict(arm=[(575,444),(534,472),(545,502),(590,540),(700,552),(745,545),(745,475),(650,488),(608,470)],piv=(553,456),
  back=[(276,930),(322,940),(332,956),(332,1003),(262,1003),(264,944)],front=[(482,948),(592,944),(592,1012),(482,1012)],ank=(300,512),eyes=[(447,238),(532,235)],mouth=(494,303)))
poly=lambda p:cv2.GaussianBlur(cv2.fillPoly(np.zeros((H,W),np.uint8),[np.array(p,np.int32)],255,cv2.LINE_AA),(3,3),0)
def save(n,r,q=92):
    h=cv2.cvtColor(r[...,:3],cv2.COLOR_BGR2HSV).astype(np.float32); h[...,1]=np.minimum(255,h[...,1]*1.07); r=np.dstack([cv2.cvtColor(h.astype(np.uint8),cv2.COLOR_HSV2BGR),r[...,3:]])
    Image.fromarray(cv2.cvtColor(r,cv2.COLOR_BGRA2RGBA if r.shape[2]==4 else cv2.COLOR_BGR2RGB)).save(O+n+'.webp',quality=q,method=6,exact=True)
def lash(img,pts,w0,col=(30,24,42)):
    p=np.array(pts,float);t=np.linspace(0,1,50)[:,None];c=(1-t)**2*p[0]+2*t*(1-t)*p[1]+t*t*p[2];s=4;b=cv2.resize(img,None,fx=s,fy=s,interpolation=cv2.INTER_CUBIC)
    for i in range(49): cv2.line(b,tuple((c[i]*s).astype(int)),tuple((c[i+1]*s).astype(int)),col,max(2,int(s*(1+(w0-1)*np.sin(np.pi*(i+.5)/49)))),cv2.LINE_AA)
    return cv2.resize(b,(img.shape[1],img.shape[0]),interpolation=cv2.INTER_AREA)
def inp(img,c,ax,skin,mix):
    k=cv2.ellipse(np.zeros(img.shape[:2],np.uint8),c,ax,0,0,360,255,-1); s=cv2.GaussianBlur(cv2.inpaint(img,k,7,cv2.INPAINT_TELEA),(0,0),5)*(1-mix)+skin*mix; a=cv2.GaussianBlur(k,(0,0),2.5)[...,None]/255.; return (img*(1-a)+s*a).astype(np.uint8)
def faces(rgb,eyes,mouth,rx):
    X0,Y0=min(e[0] for e in eyes)-rx-12,min(e[1] for e in eyes)-44; X1,Y1=max(e[0] for e in eyes)+rx+8,mouth[1]+30
    f=rgb[Y0:Y1,X0:X1].copy(); E=[(e[0]-X0,e[1]-Y0) for e in eyes]; M=(mouth[0]-X0,mouth[1]-Y0); mid=((E[0][0]+E[1][0])//2,(E[0][1]+E[1][1])//2-18); skin=f[mid[1]-6:mid[1]+6,mid[0]-6:mid[0]+6].reshape(-1,3).mean(0)*np.array((.93,.95,.98))
    b=f
    for e in E: b=inp(b,(e[0],e[1]+1),(rx,30),skin,.75)
    def shut(img,up):
        for j,e in enumerate(E):
            s=-1 if j==0 else 1; w=rx-7; y=e[1]+6
            c=[(e[0]-w,y+(7 if up else -3)),(e[0],y+(-21 if up else 17)),(e[0]+w,y+(7 if up else -3))]
            img=lash(img,[(q[0],q[1]-6) for q in c],2.2,tuple(int(v*.78) for v in skin)); img=lash(img,c,4.6)
            for a,bk in ((.0,0),(.14,4)): x=e[0]+s*(w-a*w*1.6); yy=y+((7 if up else -3) if a==0 else (-1 if up else 3)); img=lash(img,[(x,yy),(x+s*5,yy+1),(x+s*9,yy-(4 if up else -3))],2.2)
        return img
    blink=shut(b,False); joy=shut(b,True); o=inp(joy,M,(46,21),skin*np.array((.86,.9,.97)),.35)
    s=4; big=cv2.resize(o,None,fx=s,fy=s,interpolation=cv2.INTER_CUBIC); cv2.ellipse(big,(M[0]*s,(M[1]+1)*s),(13*s,11*s),0,0,360,(104,106,204),-1,cv2.LINE_AA); cv2.ellipse(big,(M[0]*s,(M[1]+1)*s),(9*s,7*s),0,0,360,(48,32,108),-1,cv2.LINE_AA); o=cv2.resize(big,(o.shape[1],o.shape[0]),interpolation=cv2.INTER_AREA)
    return np.vstack([blink,joy,o]),[X0,Y0,X1-X0,Y1-Y0]
meta={}
def match(f,ref,k=.8): # iguala a luz da pose de frente com a do meio perfil
    o=f.copy(); q=np.linspace(0,100,60)
    for c in range(3): a=np.percentile(f[...,c][f[...,3]>200],q); b=np.percentile(ref[...,c][ref[...,3]>200],q); a=a+np.arange(60)*1e-3; l=np.interp(np.arange(256),a,b)*k+np.arange(256)*(1-k); o[...,c]=cv2.GaussianBlur(l[None].astype(np.float32),(15,1),3)[0].clip(0,255).astype(np.uint8)[f[...,c]]
    return o
for k,d in D.items():
    r=cv2.imread(f'n_{k}.png',-1); c,a=r[...,:3],r[...,3]; f=c.astype(int); skin=c[mask] if False else c[d['eyes'][0][1]+45,d['eyes'][0][0]].astype(float)
    # braço direito
    m=poly(d['arm']); sk=((f[...,2]>f[...,0]+18)&(f[...,2]>105)).astype(np.uint8)*255; sk=cv2.morphologyEx(sk,cv2.MORPH_CLOSE,np.ones((7,7))); m=cv2.min(m,cv2.dilate(sk,np.ones((3,3))))
    arm=np.dstack([c,cv2.min(a,m)]); px,py=d['piv']; tone=c[py+26:py+34,px+26:px+34].reshape(-1,3).mean(0)
    base=cv2.circle(np.zeros((H,W),np.uint8),(px+4,py+2),20,255,-1,cv2.LINE_AA); aa=arm[...,3:]/255.; ba=base[...,None]/255.; col=arm[...,:3]*aa+tone*(1-aa); arm=np.dstack([col,np.maximum(arm[...,3],base)]).astype(np.uint8)
    body=a.astype(int)-m.astype(int)
    out={}
    for n,ax in zip(('back','front'),d['ank']):
        p=d[n]; q=poly(p); body-=q; fa=cv2.min(a,q); top=int(max(p[0][1],p[1][1]))+4; t2=np.array((116,145,206.))
        g=np.zeros((H,W,3),float); g[:]=t2; Y=np.arange(H)[:,None]; w=19+np.clip((top-Y)*.07,0,9); X=np.arange(W)[None]; e=np.clip((w-np.abs(X-ax))+.5,0,1)*(Y<top+9)*(Y>top-150); sh=1-.22*np.clip(np.abs(X-ax-4)/w,0,1)**2; al=fa[...,None]/255.; e=e[...,None]
        A=np.maximum(al,e); C=c*al+g*sh[...,None]*(1-al); x0,x1,y0=min(z[0] for z in p)-26,max(z[0] for z in p)+26,top-155; ft=np.dstack([C,A[...,0]*255]).clip(0,255).astype(np.uint8)[y0:1016,x0:x1]; save(f'foot{n}_{k}',ft); out[n]=dict(r=[x0,y0,x1-x0,1016-y0],p=[int(ax),top-40],sole=int(np.where((fa>120).any(1))[0][-1]))
    body=np.clip(body,0,255).astype(np.uint8); nn,ll,ss,_=cv2.connectedComponentsWithStats((body>20).astype(np.uint8)); body[np.isin(ll,[j for j in range(1,nn) if ss[j,4]<900])]=0
    b=np.dstack([c,np.clip(body,0,255).astype(np.uint8)]); save(f'body_{k}',b); ax0,ay0,ax1,ay1=490,290,746,590; save(f'arm_{k}',arm[ay0:ay1,ax0:ax1])
    fc,rc=faces(c,d['eyes'],d['mouth'],36); save(f'face_{k}',fc)
    ff=cv2.imread(f'nf_{k}.png',-1); ff=match(ff,cv2.imread(f'n_{k}.png',-1)); save(f'pose_{k}',ff); fc2,rc2=faces(ff[...,:3],FE:=[(406,219),(492,219)],(449,279),33); save(f'facef_{k}',fc2)
    meta[k]=dict(arm=dict(r=[ax0,ay0,ax1-ax0,ay1-ay0],p=list(d['piv'])),back=out['back'],front=out['front'],face=rc,facef=rc2)
    G=np.full((H,W,3),110,np.uint8)
    def comp(im,x,y):
        q=im[...,3:]/255.; G[y:y+im.shape[0],x:x+im.shape[1]]=(im[...,:3]*q+G[y:y+im.shape[0],x:x+im.shape[1]]*(1-q)).astype(np.uint8)
    R=lambda n:cv2.imread(O+f'foot{n}_{k}.webp',-1)
    v=[]
    comp(b,0,0)
    s=G[:,40:760].copy(); G[:]=110; comp(arm[ay0:ay1,ax0:ax1],0,0); comp(R('back'),0,320); comp(R('front'),150,320); G[560:560+fc.shape[0],0:fc.shape[1]]=fc[:460]; G[560:560+min(460,fc2.shape[0]),220:220+fc2.shape[1]]=fc2[:460]; meta[k]['_v']=np.hstack([s,G[:,:420]])
cv2.imwrite('lay.jpg',np.vstack([np.hstack([meta['azul'].pop('_v'),meta['amarelo'].pop('_v')]),np.hstack([meta['rosa'].pop('_v'),meta['verde'].pop('_v')])]))
json.dump(meta,open(O+'rig.json','w'),indent=1); print(json.dumps(meta['azul'])); os.system('du -sh '+O)
