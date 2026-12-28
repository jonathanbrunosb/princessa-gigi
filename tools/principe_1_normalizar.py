# src.jpg: ilustração original; m.npy: máscara do isnet-general-use (ver 1_recorte.py)
import cv2,numpy as np
i=cv2.imread('src.jpg');m=np.load('m.npy');m=np.clip((m-.15)/.7,0,1)
b=(m>.5).astype(np.uint8);n,l,s,_=cv2.connectedComponentsWithStats(b);b=(l==1+s[1:,4].argmax()).astype(np.uint8)
g=cv2.rectangle(b.copy(),(int(410/.6),int(1130/.6)),(int(462/.6),int(1224/.6)),1,-1)
f=np.zeros_like(b);c,_=cv2.findContours(g,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);cv2.drawContours(f,c,-1,1,-1)
m=np.maximum(m*cv2.dilate(b,np.ones((7,7))),cv2.erode(f,np.ones((3,3))).astype(np.float32))
# coroa: os vãos entre as pontas são externos, ok. cores da borda sem o fundo
core=cv2.erode((m>.97).astype(np.uint8),np.ones((5,5)))
_,lb=cv2.distanceTransformWithLabels(1-core,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);ys,xs=np.where(core>0);lut=np.zeros((lb.max()+1,3),np.uint8);lut[lb[ys,xs]]=i[ys,xs]
near=cv2.GaussianBlur(lut[lb],(0,0),1.2);t=np.clip((m-.55)/.45,0,1)[...,None]**1.5;c=(i*t+near*(1-t)).astype(np.uint8)
ys=np.where((m>.5).sum(1)>2)[0];top,sole=ys[0],ys[-1];s=2*970/(sole-top);W,H=1800,2048
M=np.float32([[s,0,W/2-725*s],[0,s,2012-sole*s]]);w=lambda x,bd:cv2.warpAffine(x,M,(W,H),flags=cv2.INTER_AREA,borderMode=bd)
r=np.dstack([w(c,cv2.BORDER_REPLICATE),np.clip(w(m,cv2.BORDER_CONSTANT)*255,0,255).astype(np.uint8)]);cv2.imwrite('n.png',r)
def grid(r,x0,y0,x1,y1,k,fn,st=50):
    a=r[...,3:]/255.;v=(r[...,:3]*a+np.array((200,90,200))*(1-a)).astype(np.uint8)[y0:y1,x0:x1];v=cv2.resize(v,None,fx=k,fy=k)
    for q in range((x0//st+1)*st,x1,st):cv2.line(v,(int((q-x0)*k),0),(int((q-x0)*k),v.shape[0]),(255,255,255) if q%100==0 else (150,150,150),1);cv2.putText(v,str(q),(int((q-x0)*k)+2,12),0,.42,(0,255,255),1)
    for q in range((y0//st+1)*st,y1,st):cv2.line(v,(0,int((q-y0)*k)),(v.shape[1],int((q-y0)*k)),(255,255,255) if q%100==0 else (150,150,150),1);cv2.putText(v,str(q),(2,int((q-y0)*k)-2),0,.42,(0,255,255),1)
    cv2.imwrite(fn,v)
if __name__=='__main__':
    print(s,top,sole)
    grid(r,400,760,1400,1560,1.5,'g1.jpg');grid(r,600,40,1200,900,1.4,'g2.jpg')
