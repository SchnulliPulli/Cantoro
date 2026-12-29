"""Trainingsausschnitte: schneidet zufällige Stücke aus den Seiten und verfremdet sie wie Fotos und Scans."""
import numpy as np,cv2,random,math,glob,os
from torch.utils.data import IterableDataset,get_worker_info
NC=61; LI=[41,42,43,44,59,60]; PI=[i for i in range(NC) if i not in LI]; Z=320; H=Z//2
cv2.setNumThreads(1)
import pickle; GL,WD=pickle.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'schrift.pkl'),'rb')); LET=dict(p=45,f=46,m=47,s=48,z=49,r=50)
def paste(img,g,x,y): # darker wins
    h,w=g.shape; X,Y=int(round(x)),int(round(y)); a0,b0=max(0,X),max(0,Y); a1,b1=min(img.shape[1],X+w),min(img.shape[0],Y+h)
    if a1-a0<2 or b1-b0<2: return False
    np.minimum(img[b0:b1,a0:a1],g[b0-Y:b1-Y,a0-X:a1-X],out=img[b0:b1,a0:a1]); return True
def stick(d,R):
    # signs of old prints near the staves: italic text type p/f, tiny hairpin pairs, words and specks that are none
    img,pts,lines,S=d['img'].copy(),d['pts'].tolist(),d['lines'].tolist(),float(d['s']); tops=[l for l in lines if int(l[0])==41]; new=[]
    if not tops: return d,None
    l=R.choice(tops); y0=l[2]
    if l[3]-l[1]<S*12: return d,None
    F=R.choice(GL); k0=S*R.uniform(1.9,3.0)/100; x=l[1]+S*R.uniform(4,10); foc=None
    while x<l[3]-S*4 and len(new)<10:
        u=R.random(); y=y0-S*R.uniform(.2,4.5) if R.random()<.75 else y0+S*R.uniform(6,10)
        if u<.5:
            w=R.choice(['f','f','f','p','p','pp','ff','mf','mp','sf','fp','ppp','fff','sfz']); cx=x; new_=[]
            for c in w:
                g,b=F[c]; g=cv2.resize(g,None,fx=k0,fy=k0,interpolation=cv2.INTER_AREA); 
                if paste(img,g,cx,y-b*k0): new_.append([LET[c],cx+g.shape[1]/2,y-.5*S])
                cx+=g.shape[1]*.86
            new+=new_; foc=foc or (new_ and new_[0]); x=cx
        elif u<.7:
            n=S*R.uniform(1.8,5.5); o=S*R.uniform(.4,.85); th=max(1,int(round(S*R.uniform(.09,.18)))); yy=y-S*.6
            def hp(a,b): # a point, b open end
                for sg in(-1,1): cv2.line(img,(int(a*16),int(yy*16)),(int(b*16),int((yy+sg*o)*16)),0,th,cv2.LINE_AA,4); lines.append([60,a,yy,b,yy+sg*o])
                new.append([57,a,yy]); new.append([58,b,yy])
            if R.random()<.6: hp(x,x+n); g2=S*R.uniform(.2,1.2); hp(x+2*n+g2,x+n+g2); x+=2*n+g2
            elif R.random()<.5: hp(x,x+n); x+=n
            else: hp(x+n,x); x+=n
            foc=foc or new[-1]
        elif u<.88:
            g=R.choice(WD); k=S*R.uniform(1.4,2.4)/100; g=cv2.resize(g,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); paste(img,g,x,y-g.shape[0]); x+=g.shape[1]
        else:
            for _ in range(R.randint(1,6)): cv2.circle(img,(int((x+S*R.uniform(-1,4))*16),int((y0+S*R.uniform(-4,9))*16)),int(S*R.uniform(.05,.16)*16),0,-1,cv2.LINE_AA,4)
        x+=S*R.uniform(2,12)
    e=dict(d); e['img']=img; e['pts']=np.float32(pts+new); e['lines']=np.float32(lines); return e,foc
def notizen(f,R,s):
    """Eintragungen von Hand, wie sie in benutzten Chornoten stehen: Kringel, Haken, Striche, Marker. s: Linienabstand. Sie sind keine Zeichen."""
    z=len(f); ort=lambda: (R.uniform(0,z),R.uniform(0,z)); strich=lambda P,w,t: cv2.polylines(g,[np.int32(np.array(P)*16)],False,w,t,cv2.LINE_AA,4)
    if R.random()<.35: # Marker oder Graustufen-Streifen über einer Zeile
        y=R.uniform(0,z); h=s*R.uniform(3,7); a,b=int(max(0,y-h/2)),int(min(z,y+h/2)); x0=0 if R.random()<.6 else R.randrange(z//2); f[a:b,x0:]*=R.uniform(.72,.95)
    for _ in range(R.choice([0,1,1,2,3])):
        g=np.ones_like(f); w=R.uniform(0,.65); t=max(1,round(s*R.uniform(.08,.22))); x,y=ort(); u=R.random()
        if u<.35: # Kringel um eine Note
            a=np.linspace(R.uniform(0,6),R.uniform(6.2,7.5),26)+R.uniform(0,6); r=s*R.uniform(.8,2.2); q=R.uniform(.7,1.3); strich([(x+r*q*np.cos(k)*(1+.06*np.sin(3*k)),y+r*np.sin(k)*(1+.05*np.cos(2*k))) for k in a],w,t)
        elif u<.55: h=s*R.uniform(1,3); strich([(x,y),(x+h*.35,y+h*.6),(x+h*R.uniform(.9,1.4),y-h)],w,t) # Haken, Atemzeichen
        elif u<.7: h=s*R.uniform(1,4); strich([(x,y),(x+h*R.uniform(-.4,.4),y+h)],w,t)
        else: # Gekritzel
            P=[(x,y)]
            for _ in range(R.randint(5,16)): P.append((P[-1][0]+s*R.uniform(-.2,.8),y+s*R.uniform(-.7,.7)))
            strich(P,w,t)
        f=np.minimum(f,cv2.GaussianBlur(g,(0,0),R.uniform(.3,.8)))
    return f
def crop(d,R,nr,hard=1.0,z=Z):
    img,pts,lines,S=d['img'],d['pts'],d['lines'],float(d['s']); h,w=img.shape
    # aim at a random symbol or staff piece
    nw=pts[(pts[:,0]>=45)] if R.random()<.45 else pts; nw=nw if len(nw) else pts; t=nw[R.randrange(len(nw))]
    if 'hand' in d and R.random()<.3: # Schlüssel, Vorzeichen und Taktart: wenige je Seite, von Schreiber zu Schreiber ganz verschieden
        q=pts[(pts[:,0]>=16)&(pts[:,0]<=38)&((pts[:,0]<=21)|(pts[:,0]>=28))]; t=q[R.randrange(len(q))] if len(q) else t
    scan='maske' in d # gelesener Scan: Linien und gültiger Bereich als Karten statt als Zeichnung
    if not scan and 'hand' not in d and R.random()<.35: # gedruckte Zeichen gehören nicht in Handschriften
        d,foc=stick(d,R); img,pts,lines=d['img'],d['pts'],d['lines']; t=foc or t
    cx=t[1]+R.uniform(-.4,.4)*z; cy=t[2]+R.uniform(-.4,.4)*z
    easy=R.random()<.3; lv=0 if easy else hard
    sc=R.uniform(7.8,14.)/S; an=0.85+.3*R.random() if R.random()<.3 else 1; rot=math.radians(R.uniform(-.3,.3) if easy else R.gauss(0,1.6))
    A=np.array([[math.cos(rot)/sc,-math.sin(rot)/sc*an],[math.sin(rot)/sc,math.cos(rot)/sc*an]]); sh=R.gauss(0,.012)*lv; A=A@np.array([[1,sh],[R.gauss(0,.012)*lv,1]])
    g=np.array([R.gauss(0,.00010),R.gauss(0,.00010)])*lv
    a1,a2=R.uniform(0,5)*lv,R.uniform(0,3)*lv; k1,k2=R.uniform(.004,.016),R.uniform(.004,.014); p1,p2=R.uniform(0,6.3),R.uniform(0,6.3)
    disp=lambda x,y:(a2*np.sin(k2*y+p2),a1*np.sin(k1*x+p1))
    c=z/2; xx,yy=np.meshgrid(np.arange(z,dtype=np.float32),np.arange(z,dtype=np.float32))
    def fwd(x,y): # crop -> page
        dx,dy=disp(x,y); u,v=x+dx-c,y+dy-c; q=1+g[0]*u+g[1]*v
        return cx+(A[0,0]*u+A[0,1]*v)/q, cy+(A[1,0]*u+A[1,1]*v)/q
    Mi=np.linalg.inv(np.array([[A[0,0],A[0,1],0],[A[1,0],A[1,1],0],[g[0],g[1],1]]))
    def inv(X,Y):
        q=Mi@np.stack([X-cx,Y-cy,np.ones_like(X)]); u,v=q[0]/q[2]+c,q[1]/q[2]+c; x,y=u.copy(),v.copy()
        for _ in range(4): dx,dy=disp(x,y); x,y=u-dx,v-dy
        return x,y
    f=img.astype(np.float32)/255
    mx,my=fwd(xx,yy); x0,x1=int(max(0,mx.min()-6)),int(min(w,mx.max()+6)); y0,y1=int(max(0,my.min()-6)),int(min(h,my.max()+6))
    if x1-x0<20 or y1-y0<20: return None
    f=f[y0:y1,x0:x1]
    if R.random()<.35: # heavier or thinner print, resolution loss
        k=R.uniform(.3,.9); m=cv2.erode(f,np.ones((2,2))) if R.random()<.6 else cv2.dilate(f,np.ones((2,2))); f=f*(1-k)+m*k
    if sc<1: f=cv2.GaussianBlur(f,(0,0),max(.01,.4*(1/sc-.8)))
    f=cv2.remap(f,(mx-x0).astype(np.float32),(my-y0).astype(np.float32),cv2.INTER_LINEAR,borderValue=1. if R.random()<.6 else R.uniform(0,1))
    if R.random()<.3 and not easy: # other low resolution first
        k=R.uniform(.55,.95); f=cv2.resize(cv2.resize(f,None,fx=k,fy=k,interpolation=cv2.INTER_AREA),(z,z),interpolation=cv2.INTER_LINEAR)
    if not easy:
        f=cv2.GaussianBlur(f,(0,0),R.uniform(.15,1.35))
        if R.random()<.2: n=R.choice([3,4,5]); K=np.zeros((n,n),np.float32); (K.__setitem__((n//2,slice(None)),1/n) if R.random()<.5 else K.__setitem__((slice(None),n//2),1/n)); f=cv2.filter2D(f,-1,K)
        if R.random()<.2: f=notizen(f,R,S*sc)
        ink=R.uniform(0,.45); pap=R.uniform(max(.55,ink+.22),1); f=ink+(pap-ink)*f
        a=R.uniform(0,6.3); gr=1-R.uniform(0,.5)*np.clip(((xx-c)*math.cos(a)+(yy-c)*math.sin(a))/z+.5,0,1); f=f*gr
        if R.random()<.3: a=R.uniform(0,6.3); e=R.uniform(1,40); s=1/(1+np.exp(np.clip(((xx-c)*math.cos(a)+(yy-c)*math.sin(a)-R.uniform(-.4,.4)*z)/e,-30,30))); f=f*(1-R.uniform(.1,.45)*s)
        if R.random()<.4: n=R.randint(4,24); f=f+cv2.resize(nr.normal(0,1,(z//n+2,z//n+2)).astype(np.float32),(z,z),interpolation=cv2.INTER_CUBIC)*R.uniform(0,.045)
        if R.random()<.2: # print from the back side
            j=np.roll(f[:,::-1],R.randint(0,z),0); f=f-(j.max()-j)*R.uniform(.03,.15)
        f=f+nr.normal(0,R.uniform(0,.055),f.shape).astype(np.float32)
        if R.random()<.12: f=np.where(f<f.min()+(f.max()-f.min())*R.uniform(.35,.65),0.,1.).astype(np.float32)
        elif R.random()<.5: f=cv2.imdecode(cv2.imencode('.jpg',(np.clip(f,0,1)*255).astype(np.uint8),[1,R.randint(25,90)])[1],0).astype(np.float32)/255
        if R.random()<.12:
            for _ in range(R.randint(1,3)): cv2.line(f,(R.randint(0,z),R.randint(0,z)),(R.randint(0,z),R.randint(0,z)),float(R.uniform(0,1)),R.randint(1,2),cv2.LINE_AA)
    f=np.clip(f,0,1)
    n=z//2; T=np.zeros((NC,n,n),np.float32); x,y=inv(pts[:,1].astype(np.float64),pts[:,2].astype(np.float64))
    for a,u,v in zip(pts[:,0].astype(int),x/2-.25,y/2-.25):
        if u<-3 or v<-3 or u>n+3 or v>n+3: continue
        a0,a1_,b0,b1=max(0,int(u)-3),min(n,int(u)+5),max(0,int(v)-3),min(n,int(v)+5)
        if a0>=a1_ or b0>=b1: continue
        G=np.exp(-((np.arange(a0,a1_)[None]-u)**2+(np.arange(b0,b1)[:,None]-v)**2)/2.6); np.maximum(T[a,b0:b1,a0:a1_],G,out=T[a,b0:b1,a0:a1_])
        iu,iv=int(round(u)),int(round(v)) # der nächste Bildpunkt gilt immer als Treffer, auch wenn die Mitte dazwischen liegt
        if 0<=iu<n and 0<=iv<n: T[a,iv,iu]=1
    V=np.ones((1,n,n),np.float32)
    if scan:
        qx,qy=(mx[::2,::2]/2-.25).astype(np.float32),(my[::2,::2]/2-.25).astype(np.float32); V[0]=cv2.remap(d['maske'],qx,qy,cv2.INTER_NEAREST,borderValue=0)>0
        if V.mean()<.15: return None
        for a,K in zip(LI,d['karten']): T[a]=cv2.remap(K,qx,qy,cv2.INTER_LINEAR,borderValue=0)/255.
    for l in ([] if scan else lines):
        m=max(2,int(math.hypot(l[3]-l[1],l[4]-l[2])/12)); X,Y=inv(np.linspace(l[1],l[3],m),np.linspace(l[2],l[4],m)); 
        if X.max()<-9 or Y.max()<-9 or X.min()>z+9 or Y.min()>z+9: continue
        P=np.round(np.stack([X/2-.25,Y/2-.25],-1)*16).clip(-9000,99999).astype(np.int32); L=np.zeros((n,n),np.uint8); cv2.polylines(L,[P],False,255,1,cv2.LINE_AA,4); np.maximum(T[int(l[0])],L/255.,out=T[int(l[0])],casting='unsafe')
    if not scan:
     for a in LI: T[a]=np.minimum(1,cv2.GaussianBlur(T[a],(0,0),.8)*1.9)
    lo,hi=np.percentile(f,2),np.percentile(f,85)
    return ((hi-f)/max(.12,hi-lo)).clip(-.5,1.5).astype(np.float32)[None],T,V
class DS(IterableDataset):
    """dirs: [(Ordner, Anteil)]"""
    def __init__(s,dirs,seed=0): s.dirs=dirs; s.seed=seed
    def __iter__(s):
        cv2.setNumThreads(1); wi=get_worker_info(); k=(wi.id if wi else 0)+s.seed*101; R=random.Random(k); nr=np.random.RandomState(k)
        fs=[[f for f in sorted(glob.glob(os.path.join(d,'*.npz'))) if '.tmp' not in f] for d,_ in s.dirs]; g=[w if f else 0 for f,(_,w) in zip(fs,s.dirs)]
        if not sum(g): raise RuntimeError('Keine Trainingsseiten gefunden')
        # Entpacken kostet mehr als Ausschneiden: ein Vorrat an Seiten je Quelle, aus jeder kommen im Mittel 8 Ausschnitte
        c=[[] for _ in fs]; voll=[max(4,round(28*w/sum(g))) for w in g]
        while True:
            q=R.choices(range(len(fs)),g)[0]; L=c[q]
            try:
                if len(L)<voll[q] or R.random()<.125:
                    d=dict(np.load(R.choice(fs[q])))
                    if len(L)>=voll[q]: L[R.randrange(len(L))]=d
                    else: L.append(d)
                d=R.choice(L); r=crop(d,R,nr,hard=.6 if 'maske' in d else 1.0)
            except Exception: continue
            # als ganze Zahlen 0 bis 255: ein Viertel des Speichers, lernen.py rechnet auf der Karte zurück
            if r is not None: yield r[0],np.round(r[1]*255).astype(np.uint8),r[2].astype(np.uint8)
