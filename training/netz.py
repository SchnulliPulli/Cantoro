import torch,torch.nn as nn,torch.nn.functional as F
class CB(nn.Sequential):
    def __init__(s,i,o,k=3,st=1,act=True): super().__init__(nn.Conv2d(i,o,k,st,k//2 if st==1 else 0,bias=False),nn.BatchNorm2d(o),*([nn.ReLU()] if act else [])); s.st=st
    def forward(s,x): return super().forward(F.pad(x,(0,1,0,1)) if s.st==2 else x)   # same as tf 'same' for even sizes
class Res(nn.Module):
    def __init__(s,c): super().__init__(); s.a=CB(c,c); s.b=CB(c,c,act=False)
    def forward(s,x): return F.relu(x+s.b(s.a(x)))
class Net(nn.Module):
    def __init__(s,nc,w=(24,48,80,128,160),dep=(0,2,2,3,2)):
        super().__init__(); s.stem=nn.ModuleList([CB(1,w[0],3,2),CB(w[0],w[0])]); s.down=nn.ModuleList(); s.lat=nn.ModuleList(); s.up=nn.ModuleList()
        for i in range(1,5): s.down.append(nn.ModuleList([CB(w[i-1],w[i],3,2)]+[Res(w[i]) for _ in range(dep[i])]))
        u=(32,48,64,96)
        for i in (3,2,1,0): s.lat.append(CB(w[i],u[i],1)); s.up.append(CB((w[4] if i==3 else u[i+1])+u[i],u[i]))
        s.fin=CB(32,40); s.out=nn.Conv2d(40,nc,1)
    def forward(s,x):
        for m in s.stem: x=m(x)
        sk=[x]
        for d in s.down:
            for m in d: x=m(x)
            sk.append(x)
        for k,i in enumerate((3,2,1,0)): x=s.up[k](torch.cat([F.interpolate(x,scale_factor=2.,mode='nearest'),s.lat[k](sk[i])],1))
        return s.out(s.fin(x))
