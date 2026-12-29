"""Erzeugt Notenseiten mit bekannter Lösung: Verovio setzt die Noten, aus dem SVG kommt die genaue Lage jedes Zeichens."""
import glob, io, math, multiprocessing as mp, os, random, re, sys, time, xml.etree.ElementTree as ET
import cv2, numpy as np
FONTS=['Leipzig','Bravura','Gootville','Leland','Petaluma']
_tk=None
def tk():
    global _tk
    import verovio
    if _tk is None: verovio.enableLog(verovio.LOG_OFF); _tk=verovio.toolkit()
    return _tk
def opts(R,font=None):
    return dict(font=font or R.choices(FONTS,[4,4,2,5,1])[0],pageWidth=R.choice([1700,2100,2100,2400]),pageHeight=2970,pageMarginLeft=R.randint(60,160),pageMarginRight=R.randint(60,160),pageMarginTop=R.randint(60,200),pageMarginBottom=60,
     scale=R.choice([36,40,44,50,56]) ,staffLineWidth=round(R.uniform(.1,.22),3),stemWidth=round(R.uniform(.12,.28),2),barLineWidth=round(R.uniform(.2,.42),2),beamMaxSlope=R.randint(5,14),spacingStaff=R.randint(8,16),spacingSystem=R.randint(4,14),spacingLinear=round(R.uniform(.2,.34),2),spacingNonLinear=round(R.uniform(.5,.68),2),
     header='none' if R.random()<.5 else 'auto',footer='none',breaks='auto',lyricSize=round(R.uniform(3.6,5),1),thickBarlineThickness=round(R.uniform(.7,1.2),2),svgViewBox=False,adjustPageHeight=True)
def png(svg, scale=1.0):
    import resvg_py
    return cv2.imdecode(np.frombuffer(bytes(resvg_py.svg_to_bytes(svg_string=svg, background='#ffffff', zoom=scale)), np.uint8), 0)
P=['w','h','q','e','s','t','grace','dot','up','down','trip','tie','sharp','flat','nat','dsharp','ksharp','kflat','G','F','C','G8','Rw','Rh','Rq','Re','Rs','Rt','d1','d2','d3','d4','d5','d6','d7','d8','d9','tC','tcut','repS','repE']
Ls=['top','bot','bar','sys']
P2=['dp','df','dm','ds','dz','dr','stac','acc','ten','ferm','slL','slR','hA','hO']; L2=['slur','hair']
CH={n:i for i,n in enumerate(P+Ls+P2+L2)}
DY={'E520':'p','E521':'m','E522':'f','E523':'r','E524':'s','E525':'z','E529':'pppp','E52A':'ppp','E52B':'pp','E52C':'mp','E52D':'mf','E52E':'pf','E52F':'ff','E530':'fff','E531':'ffff','E534':'fp','E535':'fz','E536':'sf','E537':'sfp','E538':'sfpp','E539':'sfz','E53A':'sfzp','E53B':'sffz','E53C':'rf','E53D':'rfz'}
DW=dict(p=1.2,m=1.75,f=1.15,r=.9,s=.7,z=.85)
ART={'E4A0':'acc','E4A1':'acc','E4A2':'stac','E4A3':'stac','E4A4':'ten','E4A5':'ten','E4C0':'ferm','E4C1':'ferm'}
def bez(a,b,c,d,n=17):
    t=np.linspace(0,1,n)[:,None]; return (1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d
DUR={'breve':'w','long':'w','1':'w','2':'h','4':'q','8':'e','16':'s','32':'t','64':'t','128':'t'}
AC={'E260':'flat','E261':'nat','E262':'sharp','E263':'dsharp'}
CL={'E050':'G','E052':'G8','E053':'G','E054':'G','E062':'F','E063':'F','E064':'F','E05C':'C'}
RE={'E4E1':'Rw','E4E2':'Rw','E4E3':'Rw','E4F4':'Rw','E4F5':'Rh','E4E4':'Rh','E4E5':'Rq','E4E6':'Re','E4E7':'Rs','E4E8':'Rt','E4E9':'Rt','E4EA':'Rt'}
X='{http://www.w3.org/1999/xlink}href'
def tag(e): return e.tag.split('}')[-1]
def nums(s): return list(map(float,re.findall(r'-?\d+\.?\d*',s)))
def bbox(d):
    # rough box of a glyph path (absolute commands M L Q C Z)
    n=nums(d); return min(n[0::2]),max(n[0::2]),min(n[1::2]),max(n[1::2])
def label(svg,t):
    root=ET.fromstring(svg); W=float(root.get('width').replace('px','')); gl={}
    for p in root.iter():
        if tag(p)=='path' and p.get('id','').startswith('E'): gl[p.get('id').split('-')[0]]=bbox(p.get('d'))
    inner=[e for e in root.iter() if tag(e)=='svg' and 'definition-scale' in e.get('class','')][0]; vb=nums(inner.get('viewBox')); k=W/vb[2]
    pts=[];lines=[];noteat={};cache={}
    def attr(i):
        if i not in cache:
            try: cache[i]=t.getElementAttr(i) or {}
            except Exception: cache[i]={}
        return cache[i]
    sp=[]
    def use(e,ox,oy):
        m=nums(e.get('transform')); c=e.get(X)[1:].split('-')[0]; b=gl.get(c,(0,0,0,0)); s=m[2]
        return c,ox+m[0],oy+m[1],ox+m[0]+s*(b[0]+b[1])/2,oy+m[1]-s*(b[2]+b[3])/2
    def walk(e,ox,oy,ctx):
        c=(e.get('class') or '').split(' ')[0]; i=e.get('id'); tr=e.get('transform')
        if tag(e)=='g' and tr and 'translate' in tr: m=nums(tr); ox+=m[0]; oy+=m[1]
        ctx=dict(ctx)
        if c in('note','chord','rest','mRest','multiRest'):
            a=dict(attr(i)); ctx[c]=a
            if c=='chord': ctx['cst']=stem(e)
            if c=='note': ctx['nst']=stem(e) or ctx.get('cst'); ctx['nid']=i
        if c=='tuplet': ctx['tup']=attr(i).get('num')
        if c in('accid','keyAccid','clef','meterSig','staff','barLine','system','grpSym','notehead'): ctx['in']=c
        if c in('text','ornam','trill','mordent','harm','fb','lyric','verse','syl','label','labelAbbr','tempo','dir','mNum','reh','pgHead','fing'): return
        if c in('slur','tie'):
            for q in e.iter():
                if tag(q)!='path': continue
                n=nums(q.get('d'))
                if len(n)<14: continue
                p=np.array(n[:14]).reshape(7,2)+[ox,oy]; o=bez(*p[:4]); i2=bez(*p[3:7])[::-1]; m=(o+i2)/2
                for u,v in zip(m[:-1],m[1:]): lines.append(('slur',u[0],u[1],v[0],v[1]))
                l,r=(m[0],m[-1]) if m[0][0]<m[-1][0] else (m[-1],m[0]); pts.append(('slL',l[0],l[1])); pts.append(('slR',r[0],r[1]))
            return
        if c=='hairpin':
            for q in e.iter():
                if tag(q) not in('polyline','polygon'): continue
                n=np.array(nums(q.get('points'))).reshape(-1,2)+[ox,oy]
                for u,v in zip(n[:-1],n[1:]): lines.append(('hair',u[0],u[1],v[0],v[1]))
                if len(n)==3 and n[1][1]!=n[0][1]: pts.append(('hA',n[1][0],n[1][1])); pts.append(('hO',n[0][0],(n[0][1]+n[2][1])/2))
            return
        if c in('dynam','artic','fermata'):
            for q in e.iter():
                if tag(q)!='use': continue
                g=q.get(X)[1:].split('-')[0]; g,x,y,cx,cy=use(q,ox,oy)
                if g in ART: pts.append((ART[g],cx,cy))
                elif g in DY:
                    b=gl.get(g,(0,0,0,0)); s2=nums(q.get('transform'))[2]; x0=x+s2*b[0]; w2=s2*(b[1]-b[0]); tot=sum(DW[z] for z in DY[g]); at=0
                    yp=y-s2*110
                    for z in DY[g]: pts.append(('d'+z,x0+w2*(at+DW[z]/2)/tot,yp)); at+=DW[z]
            return
        if c=='staff':
            ps=[q for q in e if tag(q)=='path']
            if len(ps)==5:
                n=[nums(q.get('d')) for q in ps]; ys=sorted((q[1],q) for q in n)
                x0=ox+n[0][0]; x1=ox+n[0][2]; sp.append((ys[4][0]-ys[0][0])/4)
                if ys[4][0]-ys[0][0]>400: lines.append(('top',x0,oy+ys[0][0],x1,oy+ys[0][0])); lines.append(('bot',x0,oy+ys[4][0],x1,oy+ys[4][0]))
        if c=='barLine':
            us=[]
            for q in e:
                if tag(q)=='path': n=nums(q.get('d')); lines.append(('bar',ox+n[0],oy+n[1],ox+n[2],oy+n[3])); us.append(ox+n[0])
            dots=[use(q,ox,oy) for q in e.iter() if tag(q)=='use']; el=[ (ox+nums(q.get('d'))[0]) for q in e.iter() if tag(q)=='path']
            els=[q for q in e.iter() if tag(q)=='ellipse']; dx=[(d[3],d[4]) for d in dots]+[(ox+float(q.get('cx')),oy+float(q.get('cy'))) for q in els]
            if dx and us:
                mid=(min(us)+max(us))/2; dx.sort(key=lambda q:q[1])
                for a in range(0,len(dx)):
                    for b in range(a+1,len(dx)):
                        if abs(dx[a][0]-dx[b][0])<30 and 100<abs(dx[a][1]-dx[b][1])<260: pts.append(('repS' if dx[a][0]>mid else 'repE',dx[a][0],(dx[a][1]+dx[b][1])/2))
            return
        for q in e:
            tg=tag(q)
            if tg in('g','svg'): walk(q,ox,oy,ctx)
            elif tg=='path' and c=='system':
                n=nums(q.get('d'))
                if len(n)>=4 and n[0]==n[2]: lines.append(('sys',ox+n[0],oy+n[1],ox+n[2],oy+n[3]))
            elif tg=='use':
                g,x,y,cx,cy=use(q,ox,oy); w=ctx.get('in')
                if c=='notehead' and 'note' in ctx:
                    a={**ctx.get('chord',{}),**{k2:v for k2,v in ctx['note'].items() if v}}; d=DUR.get(a.get('dur','4'),'q')
                    if a.get('grace'): pts.append(('grace',cx,y)); continue
                    if d not in('w','h') and g in('E0A2','E0A3'): continue
                    pts.append((d,cx,y)); st=ctx.get('nst')
                    if a.get('dots') not in(None,'','0'): pts.append(('dot',cx,y))
                    if st: pts.append(('up' if (st[0]+st[1])/2+oy<y or st[1]<0 else 'down',cx,y)) if False else pts.append((stdir(st,y-oy),cx,y))
                    if ctx.get('tup') in('3','6'): pts.append(('trip',cx,y))
                    noteat[ctx['nid']]=(cx,y)
                elif w=='accid' and g in AC: pts.append((AC[g],cx,y))
                elif w=='keyAccid' and g in AC and AC[g]!='nat': pts.append(('k'+AC[g],cx,y))
                elif w=='clef' and g in CL: pts.append((CL[g],cx,y))
                elif w=='meterSig':
                    if g=='E08A': pts.append(('tC',cx,cy))
                    elif g=='E08B': pts.append(('tcut',cx,cy))
                    elif 'E081'<=g<='E089': pts.append(('d'+g[-1],cx,cy))
                elif g in RE and ('rest' in ctx or 'mRest' in ctx):
                    pts.append((RE[g],cx,cy)); a=ctx.get('rest',{})
                    if a.get('dots') not in(None,'','0'): pts.append(('dot',cx,cy))
    def stem(e):
        for q in e:
            if (q.get('class') or '')=='stem':
                for z in q.iter():
                    if tag(z)=='path': n=nums(z.get('d')); return sorted((n[1],n[3]))
        return None
    def stdir(st,y): return 'up' if y-st[0]>st[1]-y else 'down'
    walk(inner,0,0,{})
    for e in root.iter():
        if e.get('class')=='tie' and e.get('id'):
            a=attr(e.get('id')); s=(a.get('startid') or '').lstrip('#')
            if s in noteat: pts.append(('tie',)+noteat[s])
    spc=float(np.median(sp))*k if sp else 0
    return [(CH[c],x*k,y*k) for c,x,y in pts],[(CH[l[0]],)+tuple(v*k for v in l[1:]) for l in lines],spc

W=dict(palestrina=1.5,bach=4,monteverdi=2,beethoven=4,mozart=3,haydn=2,schumann_robert=2,schumann_clara=2)
# Stücke der Testseiten: dürfen im Training nicht vorkommen
BAD=re.compile(r'bwv(26\.6|40\.8|281|101\.7)\b|k155.movement2|opus17.movement3|dichterliebe_no2|lindenbaum|opus1no1.movement2|opus18no1.movement1|prayer_of|maple_leaf|opus41no1.movement3|k545|fosterBrown|laDonna|trecento|ciconia|luca|theoryEx|demos|license',re.I)
def stuecke():
    try: import music21; c=os.path.join(os.path.dirname(music21.__file__),'corpus')
    except Exception: c=None
    o={}; e=glob.glob(os.path.join(EIGENE,'*.musicxml'))
    if e: o['']=e
    if not c: return o
    for f in glob.glob(os.path.join(c,'**','*.*'),recursive=True):
        r=os.path.relpath(f,c).replace('\\','/')
        if f.endswith(('.mxl','.xml','.musicxml','.krn','.mei')) and not BAD.search(r): o.setdefault(r.split('/')[0],[]).append(f)
    return o
EIGENE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'arbeit','noten')   # eigene Stücke als MusicXML, siehe echt.mjs xml
def seite(R,t,files,gross=False):
    # Quellen: eigene Stücke, freie Werke, zufälliger Chorsatz, Zufallsmusik
    eigene=files.get(''); frei={k:v for k,v in files.items() if k}; q=R.choices(('eigen','frei','chor','zufall'),(25 if eigene else 0,25 if frei else 0,30,20))[0]
    f=R.choice(eigene) if q=='eigen' else R.choice(frei[R.choices(list(frei),[W.get(k,1.2) for k in frei])[0]]) if q=='frei' else None
    o=opts(R); o['pageHeight']=R.choice([2000,2970,2970]); o['adjustPageHeight']=False; o['condense']='none'
    if f and R.random()<.55: o['transpose']=R.choice(['m2','-m2','M2','-M2','m3','-m3','M3','P4','-P4','a4'])
    t.resetOptions(); t.setOptions(o)
    if f and f.endswith('.musicxml'): ok=t.loadData(open(f,encoding='utf-8').read())   # loadFile kann keine Umlaute im Dateinamen
    elif f: ok=t.loadFile(f)
    elif q=='chor': import chorsatz; ok=t.loadData(chorsatz.satz(R))
    else: import zufall; ok=t.loadData(zufall.piece(R))
    n=t.getPageCount() if ok else 0
    for pg in R.sample(range(1,n+1),min(n,2 if f else 1)):
        svg=t.renderToSVG(pg); pts,lines,sp=label(svg,t)
        if len(pts)<30 or sp<=0: continue
        S=R.uniform(16,22) if gross else R.uniform(9,13); im=png(svg,S/sp); q=S/sp   # gross: für das zweite Netz (nachlesen.py)
        if im.shape[0]*im.shape[1]>(2e7 if gross else 9e6): continue
        yield dict(img=im,pts=np.float32([[a,x*q,y*q] for a,x,y in pts]),lines=np.float32([[l[0]]+[v*q for v in l[1:]] for l in lines]).reshape(-1,5),s=S)
def arbeiter(out,seed,puls,stop,gross=False):
    try: import signal; signal.signal(signal.SIGINT,signal.SIG_IGN)
    except Exception: pass
    R=random.Random(seed); t=tk(); files=stuecke(); k=0
    while not stop.value:
        puls.value=time.time()
        try:
            for d in seite(R,t,files,gross):
                f=os.path.join(out,f'{seed}_{k:05d}'); np.savez_compressed(f+'.tmp.npz',**d); os.replace(f+'.tmp.npz',f+'.npz'); k+=1
        except Exception: pass   # einzelne Stücke, die Verovio nicht setzen kann
def erzeugen(out,n,prozesse,seed=None,gross=False,wer=arbeiter):
    os.makedirs(out,exist_ok=True); zahl=lambda: sum(1 for f in os.listdir(out) if f.endswith('.npz') and '.tmp' not in f)
    a=zahl()
    if a>=n: return a
    print(f'Seiten erzeugen: {a} sind da, Ziel {n}, {prozesse} Prozesse (Strg+C unterbricht, später geht es weiter)',flush=True)
    seed=seed or int(time.time())%10**7*100; stop=mp.Value('i',0); W_=[]; t0=time.time(); last=0; tot=0
    def neu():
        nonlocal seed,tot
        seed+=1; puls=mp.Value('d',time.time()); q=mp.Process(target=wer,args=(out,seed,puls,stop,gross),daemon=True); q.start(); return [q,puls]
    try:
        W_=[neu() for _ in range(prozesse)]
        while (z:=zahl())<n:
            time.sleep(1)
            for i,(q,puls) in enumerate(W_): # hängt an einem Stück oder ist abgestürzt: neu starten
                if not q.is_alive():
                    tot+=1
                    if tot>3*prozesse and z==a: raise RuntimeError('Die Seiten lassen sich nicht erzeugen, siehe Meldung oben.')
                if not q.is_alive() or time.time()-puls.value>45: q.kill(); q.join(); W_[i]=neu()
            if time.time()-last>10: last=time.time(); v=(z-a)/max(1,last-t0); print(f'  {z}/{n} Seiten'+(f', noch etwa {(n-z)/v/60:.0f} min' if z-a>20 else ''),flush=True)
    finally:
        stop.value=1
        for q,_ in W_: q.join(5); q.is_alive() and q.kill()
    return zahl()
