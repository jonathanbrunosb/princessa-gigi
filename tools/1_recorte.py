import cv2,numpy as np,onnxruntime as ort
U='/mnt/user-data/uploads/%s-image.jpg'
S={n:ort.InferenceSession(f) for n,f in(('g','g.onnx'),('a','u.onnx'))}
def run(n,i):
    x=cv2.resize(i,(1024,1024),interpolation=cv2.INTER_AREA)[...,::-1].astype(np.float32)/255
    x=(x-.5) if n=='g' else (x-np.array((.485,.456,.406),np.float32)); s=S[n]
    y=s.run(None,{s.get_inputs()[0].name:x.transpose(2,0,1)[None].astype(np.float32)})[0].squeeze(); y=(y-y.min())/(y.max()-y.min()+1e-6)
    return cv2.resize(y,(i.shape[1],i.shape[0]),interpolation=cv2.INTER_CUBIC).clip(0,1)
if __name__!="__main__": K=()
else: K=("azul","amarelo","rosa","verde")
rows=[]
for k in K:
    i=cv2.imread(k+'.png'); h,w=i.shape[:2]; P=int((h-w)/2); ii=cv2.copyMakeBorder(i,0,0,P,P,cv2.BORDER_REPLICATE)
    r=[]
    for n in 'ga':
        m=run(n,ii)[:,P:P+w]; np.save(f'{k}_{n}.npy',m); c=(i*m[...,None]+np.array((255,0,255))*(1-m[...,None])).astype(np.uint8); r.append(cv2.resize(c,(int(w*760/h),760)))
    rows.append(np.hstack(r))
if K:
    L=min(np.hstack(rows[:2]).shape[1],np.hstack(rows[2:]).shape[1]); cv2.imwrite('m.jpg',np.vstack([np.hstack(rows[:2])[:,:L],np.hstack(rows[2:])[:,:L]]))
