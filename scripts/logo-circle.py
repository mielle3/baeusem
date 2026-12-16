"""
배우셈 로고 원본 만들기 (호규상 지정 그림 2026-11-29, "완벽한 동그라미로 만들어 쓸 것").
손으로 그린 타원 테두리를 고른 두께의 정원 테두리로 바꾸고, 안쪽 그림은 반지름 방향으로 살짝 펴서
얼굴 선이 새 테두리에 끊김 없이 닿게 한다. 바깥은 투명.
  python3 -I scripts/logo-circle.py <받은 그림.png> preview/static/brand/logo-1024.png
그 뒤 npx tsx scripts/build-icons.ts && npx tsx scripts/build-og.ts
"""
from PIL import Image
import numpy as np, math, sys
src=Image.open(sys.argv[1]).convert('RGB')
a=np.asarray(src).astype(np.float32); H,W,_=a.shape
dark=(a.sum(2)<200)
ink=np.median(a[dark],axis=0); print('ink',ink)
cx,cy=1024.5,1044.0
N=3600
iold=np.zeros(N); oold=np.zeros(N)
for k in range(N):
    t=2*math.pi*k/N; o=None
    for rr in range(1000,0,-1):
        x=int(round(cx+rr*math.cos(t))); y=int(round(cy+rr*math.sin(t)))
        if 0<=x<W and 0<=y<H and dark[y,x]:
            if o is None: o=rr
        elif o is not None:
            iold[k]=rr; oold[k]=o; break
w=60
ext=np.concatenate([iold[-w:],iold,iold[:w]])
ip=np.array([np.percentile(ext[i:i+2*w+1],70) for i in range(N)])
ext=np.concatenate([ip[-w:],ip,ip[:w]]); ib_s=np.convolve(ext,np.ones(2*w+1)/(2*w+1),'valid')
R=float(oold.max())+1; T=58.0; rin=R-T; r0=560.0
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
dx=xx-cx; dy=yy-cy; r=np.hypot(dx,dy); ang=np.arctan2(dy,dx)%(2*np.pi); k=(ang/(2*np.pi)*N).astype(int)%N
ib=ib_s[k]-3  # 옛 테두리 안쪽 끝 바로 안
# 안쪽 r0까지는 그대로, r0~rin 구간을 r0~ib로 펴서 얼굴 선이 새 테두리에 그대로 닿게 한다
rs=np.where(r<=r0, r, r0+(r-r0)*(ib-r0)/(rin-r0))
sx=cx+rs*np.cos(ang); sy=cy+rs*np.sin(ang)
# 쌍선형 표본
x0=np.clip(np.floor(sx).astype(int),0,W-2); y0=np.clip(np.floor(sy).astype(int),0,H-2); fx=(sx-x0)[...,None]; fy=(sy-y0)[...,None]
out=(a[y0,x0]*(1-fx)*(1-fy)+a[y0,x0+1]*fx*(1-fy)+a[y0+1,x0]*(1-fx)*fy+a[y0+1,x0+1]*fx*fy)
ring=np.clip(np.minimum(r-rin+0.5, R-r+0.5),0,1)[...,None]
out=out*(1-ring)+ink*ring
alpha=np.clip(R-r+0.5,0,1)
img=np.dstack([out,alpha*255]).clip(0,255).astype(np.uint8)
X0=int(cx-R-2); Y0=int(cy-R-2); s=int(2*R+4)
Image.fromarray(img,'RGBA').crop((X0,Y0,X0+s,Y0+s)).resize((1024,1024),Image.LANCZOS).save(sys.argv[2])
