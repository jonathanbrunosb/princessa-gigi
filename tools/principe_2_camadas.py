import cv2,numpy as np,json,os
from PIL import Image
O='src/assets/prince/';os.makedirs(O,exist_ok=True)
r=cv2.imread('n.png',-1);c=r[...,:3].copy();a=r[...,3];H,W=a.shape;rng=np.random.default_rng(4)
def poly(p,b=1.0):
    m=cv2.fillPoly(np.zeros((H,W),np.uint8),[np.round(np.array(p)*16).astype(np.int32)],255,cv2.LINE_AA,4);return cv2.GaussianBlur(m,(0,0),b) if b else m
HL=[(700,1110),(710,1132),(723,1149),(740,1164),(750,1165),(759,1174),(761,1181),(769,1182),(771,1193),(790,1203),(805,1213),(815,1220),(826,1222),(832,1230),(829,1239),(815,1244),(822,1256),(833,1271),(834,1281),(827,1289),(817,1289),(809,1303),(799,1305),(788,1324),(776,1326),(773,1333),(755,1340),(735,1338),(717,1328),(702,1316),(682,1319),(676,1314),(662,1316),(649,1309),(645,1298),(639,1296),(619,1277),(602,1258),(589,1241),(579,1218),(568,1200),(535,1160),(525,1120)]
HR=[(1078,1104),(1060,1116),(1035,1133),(1012,1150),(991,1163),(972,1160),(962,1167),(960,1176),(952,1179),(952,1184),(930,1188),(905,1192),(885,1194),(877,1201),(879,1211),(892,1219),(884,1233),(861,1248),(854,1257),(855,1267),(865,1272),(881,1267),(881,1281),(887,1291),(898,1294),(899,1304),(907,1314),(917,1318),(921,1326),(935,1334),(950,1334),(975,1326),(990,1314),(1002,1303),(1005,1310),(1020,1321),(1030,1320),(1045,1327),(1056,1319),(1063,1310),(1075,1310),(1095,1298),(1115,1284),(1145,1267),(1160,1246),(1185,1226),(1205,1206),(1225,1176),(1237,1137),(1238,1112)]
UL=[(600,930),(698,930),(694,985),(700,1040),(702,1075),(700,1112),(640,1140),(525,1135),(525,1060)]
UR=[(1084,930),(1200,930),(1202,965),(1216,1010),(1228,1050),(1238,1100),(1238,1135),(1150,1140),(1078,1106),(1073,1060),(1075,1000)]
EL,ER,RR=(622,1128),(1160,1128),77
def circ(p,q=RR):return cv2.GaussianBlur(cv2.circle(np.zeros((H,W),np.uint8),p,q,255,-1,cv2.LINE_AA),(0,0),1)
sl=poly([(520,900),(702,900),(702,1112),(640,1300),(520,1300)]);sr=poly(UR+[(1238,1136),(1225,1176),(1205,1206),(1100,1290),(1060,1200)][:0]) 
fl=np.maximum(poly(HL),cv2.min(circ(EL),cv2.max(poly(HL),poly(UL))));fr=np.maximum(poly(HR),cv2.min(circ(ER),cv2.max(poly(HR),poly(UR))))
ul=np.maximum(poly(UL),cv2.min(circ(EL),fl));ur=np.maximum(poly(UR),cv2.min(circ(ER),fr))
# dragonas: ficam por cima dos braços
hs=cv2.cvtColor(c,cv2.COLOR_BGR2HSV);gold=((hs[...,0]<32)&(hs[...,1]>60)&(hs[...,2]>45)).astype(np.uint8)*255
gold=cv2.morphologyEx(gold,cv2.MORPH_CLOSE,np.ones((9,9)))
ep=cv2.GaussianBlur(cv2.min(gold,cv2.max(poly([(585,840),(700,838),(698,935),(640,945),(610,958),(585,958)],0),poly([(1078,838),(1200,838),(1222,960),(1165,962),(1080,935)],0))),(0,0),.8)
# --- tronco por baixo
arms=np.maximum.reduce([fl,fr,ul,ur]);R=cv2.dilate(arms,np.ones((7,7)));R=cv2.min(R,255-ep)
u=c.astype(np.float32).copy();Y,X=np.mgrid[0:H,0:W].astype(np.float32);A=a.copy()
def put(col,m):
    global u
    m=(m.astype(np.float32)/255.)[...,None];u=u*(1-m)+col*m
lerp=lambda y,ys,xs:np.interp(y,ys,xs)
new=c.astype(np.float32).copy()
# capa atrás dos braços: forro dourado (amostra abaixo dos braços, esticada para cima) e borda azul
def cape(side):
    global A
    ys=np.arange(H)
    if side<0: out=lerp(ys,[880,950,1200,1330],[640,628,565,530]);inn=lerp(ys,[880,950,1200,1330],[655,646,584,566]);tor=lerp(ys,[880,950,1100,1200,1330],[700,700,694,682,665]);sy,sx0,sx1,bx=1335,566,650,(538,562)
    else: out=lerp(ys,[880,945,1060,1250,1330],[1180,1198,1240,1290,1312]);inn=lerp(ys,[880,945,1060,1250,1330],[1165,1178,1212,1262,1282]);tor=lerp(ys,[880,950,1100,1200,1330],[1084,1084,1090,1102,1130]);sy,sx0,sx1,bx=1345,1160,1280,(1286,1306)
    row=cv2.GaussianBlur(c[sy-10:sy+10],(0,0),2).mean(0)
    img=np.zeros((H,W,3),np.float32);m=np.zeros((H,W),np.uint8)
    for y in range(900,1345):
        lo,hi=sorted((out[y],tor[y]+(8 if side<0 else -8)));xs=np.arange(int(lo),int(hi)+1);k=np.clip((xs-tor[y])/(inn[y]-tor[y]),0,1)
        srcx=(sx1+(sx0-sx1)*k) if side<0 else (sx0+(sx1-sx0)*k);col=row[srcx.astype(int)]
        sh=(.38+.62*np.clip((y-930)/330,0,1))*(.55+.45*np.clip(k*2.2,0,1));col=col*sh[:,None]
        e=(xs<inn[y]) if side<0 else (xs>inn[y]);kb=np.clip(abs(xs-inn[y])/max(1,abs(out[y]-inn[y])),0,1);b=row[(bx[0]+(bx[1]-bx[0])*(1-kb if side<0 else kb)).astype(int)];col=np.where(e[:,None],b*.92,col)
        d=np.abs(xs-inn[y])<1.8;col=np.where(d[:,None],np.array((60,120,165.)),col);img[y,xs]=col;m[y,xs]=255
    return img,m
def nc(ok,sig): # média dos vizinhos visíveis: emenda sem degrau
    k=(ok>0).astype(np.float32);w=cv2.GaussianBlur(k,(0,0),sig);return cv2.GaussianBlur(c.astype(np.float32)*k[...,None],(0,0),sig)/np.maximum(w,1e-5)[...,None],w
free=(cv2.dilate(R,np.ones((9,9)))==0)&(a>250)&(ep<5)
for s in(-1,1):
    im,m=cape(s);out_=(m>0)&free&(X<700 if s<0 else X>1100);v,w=nc(cv2.erode(((free)&(Y>1130)&((X>560)&(X<lerp(Y,[1130,1345],[600,655])) if s<0 else (X>1135)&(X<1285))).astype(np.uint8),np.ones((3,3))),9);w=np.clip(w*2.2,0,1)[...,None];im=im*(1-w)+v*w;m=cv2.GaussianBlur(m,(0,0),1);k=np.minimum(m,R).astype(np.float32)/255;new=new*(1-k[...,None])+im*k[...,None];
    # alfa: fora da capa vira transparente onde havia braço
    if s<0: ZL=m
    else: ZR=m
torso=poly([(696,900),(702,940),(700,1100),(686,1200),(668,1300),(655,1345),(1140,1345),(1128,1300),(1106,1200),(1092,1100),(1084,940),(1086,900)],1.2)
hem=np.minimum(cv2.max(cv2.max(ZL,ZR),torso),255);A=np.where(R>0,np.minimum(255,(A*(1-arms/255.)+np.minimum(hem,255)*(arms/255.))),A)
outer=(R>0)&(arms<250)&(hem<20);A=np.where(outer,0,A).astype(np.float32)
# veludo
base=np.array((88,42,18.));edge=np.clip(np.minimum(X-lerp(Y,[900,1200,1345],[700,684,655]),lerp(Y,[900,1200,1345],[1085,1106,1140])-X)/75,0,1)
n=cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),1.1)*3.2+cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),14)*70
fold=.86+.22*np.sin(X/37+Y/120)*np.clip(edge,0,1);vel=base*((.45+.55*edge)*fold*(1-.28*np.clip((Y-1290)/40,0,1)))[...,None]*1.06+n[...,None]*np.array((.9,.55,.35))
navy=free&(torso>250)&(hs[...,0]>98)&(hs[...,0]<128)&(hs[...,1]>90)&(c[...,0]>c[...,2].astype(int)+14);navy=cv2.erode(navy.astype(np.uint8),np.ones((5,5)))
v1,w1=nc(navy,16);v2,w2=nc(navy,60);t1=np.clip(w1*4,0,1)[...,None];vel=(v1*t1+v2*(1-t1))*(.72+.28*np.clip(edge*1.6,0,1))[...,None]+n[...,None]*np.array((.7,.45,.3))
k=(cv2.min(torso,R)/255.)[...,None];new=new*(1-k)+vel*k
# faixa: continua até o quadril
S=np.float32([(790,1040),(893,1020),(1012,1124),(935,1172)]);D=np.float32([(925,1168),(1002,1112),(1146,1262),(1100,1300)])
P=cv2.getPerspectiveTransform(S,D);sash=cv2.warpPerspective(c,P,(W,H),flags=cv2.INTER_AREA).astype(np.float32);
ls=poly([(930,1172),(1014,1124),(1080,1190),(1140,1284),(1138,1318),(1092,1300),(1020,1245)]);k=(cv2.min(cv2.min(ls,R),torso)/255.)[...,None];sh=(1-.35*np.clip((X-1040)/90,0,1))[...,None];new=new*(1-k)+sash*sh*k
for off,(p,q,p3) in enumerate((((950,1183),(1030,1250),(1100,1300)),((1020,1143),(1085,1210),(1138,1290)))):
    m=cv2.polylines(np.zeros((H,W),np.uint8),[np.int32([p,q,p3])],False,255,7,cv2.LINE_AA);k=(cv2.min(m,R)/255.)[...,None];g=np.array((62,130,178.))*(.8+.25*np.sin((X+Y)*.9))[...,None];new=new*(1-k)+g*sh*k
# cinto e fivela
yt=1216+((X-895)/215)**2*-10;yb=1290+((X-895)/215)**2*-12;tb=np.clip((Y-yt)/(yb-yt),0,1);bm=(np.clip(Y-yt+.5,0,1)*np.clip(yb-Y+.5,0,1)*255).astype(np.uint8)
br=np.array((26,38,72.))*(.72+.5*np.sin(np.pi*tb))[...,None]*(.5+.5*edge)[...,None]+n[...,None]*.5;gl=((np.abs(Y-yt-5)<2.2)|(np.abs(yb-Y-5)<2.2));br=np.where(gl[...,None],np.array((58,118,165.))*(.5+.5*edge)[...,None],br)
k=(cv2.min(cv2.min(bm,R),torso)/255.)[...,None];new=new*(1-k)+br*k
def rr(x0,y0,x1,y1,q):
    m=np.zeros((H,W),np.uint8);cv2.rectangle(m,(x0+q,y0),(x1-q,y1),255,-1);cv2.rectangle(m,(x0,y0+q),(x1,y1-q),255,-1)
    for p in((x0+q,y0+q),(x1-q,y0+q),(x0+q,y1-q),(x1-q,y1-q)):cv2.circle(m,p,q,255,-1,cv2.LINE_AA)
    return cv2.GaussianBlur(m,(0,0),.8)
fo,fi=rr(811,1206,913,1299,12),rr(824,1220,900,1286,5);fm=cv2.subtract(fo,fi);bev=cv2.GaussianBlur(fm.astype(np.float32),(0,0),3);bev=(np.roll(bev,2,0)-np.roll(bev,-2,0))/255
gold3=np.array((72,140,188.))*(.82+.9*-bev+.1*np.sin((X*.8+Y*1.1)))[...,None]
# a fivela inteira: usa a parte original visível e completa o resto
k=(cv2.min(cv2.dilate(fo,np.ones((5,5))),R)/255.)[...,None];new=new*(1-k*.35)
R0=R;R=cv2.max(R,fo)
k=(cv2.min(fi,R)/255.)[...,None];new=new*(1-k)+(np.array((28,40,74.))*(1.05-.35*tb)[...,None]+n[...,None]*.4)*k
k=(cv2.min(fm,R)/255.)[...,None];new=new*(1-k)+gold3*k
ph=cv2.line(np.zeros((H,W),np.uint8),(816,1252),(850,1252),255,9,cv2.LINE_AA);k=(cv2.min(ph,R)/255.)[...,None];new=new*(1-k)+np.array((90,165,208.))*k
q=(cv2.GaussianBlur(R,(0,0),1.2)/255.)[...,None];body=c*(1-q)+new*q
body=np.dstack([body,A]).clip(0,255).astype(np.uint8)
# --- olhos fechados de alegria
eyes=[(806,566),(986,566)]
f=body[...,:3].copy();sk=np.array(f[640:655,752:768].reshape(-1,3).mean(0))
em=np.zeros((H,W),np.uint8)
for e in eyes:cv2.ellipse(em,(e[0],e[1]-2),(66,55),0,0,360,255,-1)
z=(slice(470,680),slice(700,1100));fill=cv2.GaussianBlur(cv2.inpaint(f[z],em[z],9,cv2.INPAINT_TELEA),(0,0),9);k=(cv2.GaussianBlur(em[z],(0,0),5)/255.)[...,None];f[z]=(f[z]*(1-k)+(fill*.55+sk*.45)*k).astype(np.uint8)
def lash(img,p,w0,col):
    p=np.array(p,float);t=np.linspace(0,1,70)[:,None];q=(1-t)**2*p[0]+2*t*(1-t)*p[1]+t*t*p[2];m=np.zeros((H,W),np.uint8)
    for i in range(69):cv2.line(m,*[tuple(int(v*16) for v in q[j]) for j in(i,i+1)],255,max(1,int(1+w0*np.sin(np.pi*(i+.5)/69))),cv2.LINE_AA,4)
    m=(cv2.GaussianBlur(m,(0,0),.9)/255.)[...,None];return (img*(1-m)+np.array(col)*m).astype(np.uint8)
for j,e in enumerate(eyes):
    s=-1 if j==0 else 1;w=50;y=e[1]+14
    f=lash(f,[(e[0]-w+4,y-3),(e[0],y-60),(e[0]+w-4,y-3)],6,sk*.78);f=lash(f,[(e[0]-w,y+12),(e[0],y-42),(e[0]+w,y+12)],11,(26,30,48))
    f=lash(f,[(e[0]-34,y+30),(e[0],y+42),(e[0]+34,y+30)],4,sk*.82)
    for q,l in((1,14),(.82,13)):x=e[0]+s*w*q;yy=y+(12 if q==1 else 0);f=lash(f,[(x,yy),(x+s*7,yy-1),(x+s*l,yy-8)],5,(26,30,48))
FR=[362,236,170,100] # px 1x
def half(x):
    al=x[...,3:].astype(np.float32)/255;p=cv2.resize(x[...,:3]*al,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA);b=cv2.resize(al,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)[...,None];fb=cv2.resize(x[...,:3],None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)
    return np.dstack([np.where(b>.02,p/np.maximum(b,.02),fb),b*255]).clip(0,255).astype(np.uint8)
def save(n,x,q=92):Image.fromarray(cv2.cvtColor(x,cv2.COLOR_BGRA2RGBA if x.shape[2]==4 else cv2.COLOR_BGR2RGB)).save(O+n+'.webp',quality=q,method=6,exact=True)
meta={};L={'body':half(body)};save('body',L['body'])
def bleed(m,e_=False): # cor do tecido sob a borda do recorte
    core=((m>250)&(cv2.dilate(ep,np.ones((9,9)))<3 if not e_ else True)).astype(np.uint8);_,lb=cv2.distanceTransformWithLabels(1-core,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);ys,xs=np.where(core>0);lut=np.zeros((lb.max()+1,3),np.uint8);lut[lb[ys,xs]]=c[ys,xs];t=((m/255.)**2*(1 if e_ else 1-np.clip(cv2.dilate(ep,np.ones((9,9)))/255.*3,0,1)))[...,None];return np.dstack([(c*t+lut[lb]*(1-t)).astype(np.uint8),m])
for n,m,p in(('upperL',ul,(655,962)),('upperR',ur,(1135,962)),('foreL',fl,EL),('foreR',fr,ER),('epaul',ep,(900,900))):
    h=half(bleed(cv2.min(m,a),n=='epaul'));ys,xs=np.where(h[...,3]>4);x0,y0,x1,y1=xs.min()-2,ys.min()-2,xs.max()+3,ys.max()+3;L[n]=h;save(n,h[y0:y1,x0:x1]);meta[n]=dict(r=[int(x0),int(y0),int(x1-x0),int(y1-y0)],p=[p[0]/2,p[1]/2])
ff=cv2.resize(f,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA);x,y,w,h=FR;save('joy',ff[y:y+h,x:x+w]);meta['face']=FR
json.dump(meta,open(O+'rig.json','w'),indent=1)
# prévia
def over(g,h,M=None):
    if M is not None:h=np.dstack([cv2.warpAffine(h[...,:3],M,(900,1024),borderMode=cv2.BORDER_REPLICATE),cv2.warpAffine(h[...,3],M,(900,1024))])
    al=h[...,3:]/255.;return (g*(1-al)+h[...,:3]*al).astype(np.uint8)
def rot(p,d):M=cv2.getRotationMatrix2D(p,d,1);return np.vstack([M,[0,0,1]])
g=np.full((1024,900,3),(190,150,200),np.uint8);g0=over(g,L['body'])
b2=L['body'].copy();b2[y:y+h,x:x+w,:3]=ff[y:y+h,x:x+w];g1=over(g,b2)
for s,uu,fo_,e in((-1,'upperL','foreL',EL),(1,'upperR','foreR',ER)):
    U=rot(tuple(meta[uu]['p']),s*62);F=U@rot((e[0]/2,e[1]/2),-s*190);g1=over(g1,L[uu],U[:2]);g1=over(g1,L[fo_],F[:2])
g1=over(g1,L['epaul']);cv2.imwrite('prev.jpg',np.hstack([g0[:,180:720],g1[:,130:770]]));cv2.imwrite('zoom.jpg',cv2.resize(body[880:1400,520:1300,:3],None,fx=1.4,fy=1.4))
