# random music (dense rhythms, chords, ledger lines, accidentals, two voices, tuplets, dots, ties) as MusicXML
def piece(R):
    ns=R.choice([1,1,2,2,2,3,4]); clefs=[R.choice(['G','F','C','G8','G','F']) for _ in range(ns)]
    if ns==2 and R.random()<.8: clefs=['G','F']
    b,bt=R.choice([(4,4),(3,4),(2,4),(6,8),(3,8),(2,2),(5,4),(9,8),(12,8),(4,4)]); ML=48*b*4//bt; fif=R.randint(-6,6); acc=R.choice([.02,.1,.3]); two=R.random()<.4; dens=R.random(); nm=R.randint(10,24); chord=R.choice([0,.2,.6])
    ly=R.random()<.3; part=R.random()<.5
    ti=R.random()<.5
    out=['<score-partwise version="3.1">'+(f'<work><work-title>{R.choice(["Sonate Nr. 3","Choral","Abendlied","Kyrie eleison","Song for Anna","Etude in C","Lobe den Herren"])}</work-title></work><identification><creator type="composer">{R.choice(["J. S. Bach","W. A. Mozart","Trad.","arr. Miller"])}</creator></identification>' if ti else '')+'<part-list>']+[f'<score-part id="P{i}"><part-name>{R.choice(["","Voice","Klavier","Violine","Sopran"])}</part-name></score-part>' for i in (range(1) if part else range(ns))]+['</part-list>']
    TY={192:('whole',0),144:('half',1),96:('half',0),72:('quarter',1),48:('quarter',0),36:('eighth',1),24:('eighth',0),18:('16th',1),12:('16th',0),6:('32nd',0)}
    CLX={'G':('G',2,''),'F':('F',4,''),'C':('C',R.choice([3,4]),''),'G8':('G',2,'<clef-octave-change>-1</clef-octave-change>')}; MID={'G':34,'F':22,'C':28,'G8':27}
    def rhythm():
        o=[];t=0
        while t<ML:
            left=ML-t
            if left>=48 and R.random()<.08: o+= [(16,'eighth',0,3)]*3; t+=48; continue
            if left>=48 and t%48==0 and R.random()<dens*.5: o+= R.choice([[12]*4,[24,12,12],[12,12,24],[36,12],[12,24,12]]) ; t+=48; continue
            if left>=24 and t%24==0 and R.random()<dens*.12: o+=[6]*4; t+=24; continue
            c=[x for x in ([192,144,96,72,48,48,24,24] if t%48==0 else [24,24,48] if t%24==0 else [12]) if x<=left]
            if not c: c=[x for x in (24,12,6) if x<=left]
            x=R.choice(c); o.append(x); t+=x
        return o
    prev={}; fing=R.random()<.2; harm=R.random()<.25; sl=[False]; wd=None; dyr=R.choice([.05,.25,.5]); ar=R.choice([.05,.1,.3]); slr=R.choice([.05,.12,.3]); sv=[None]
    for pi in (range(1) if part else range(ns)):
        out.append(f'<part id="P{pi}">'); sts=range(ns) if part else [pi]
        for m in range(nm):
            out.append(f'<measure number="{m+1}">')
            if m==0:
                sy={(4,4):R.choice([' symbol="common"','']),(2,2):' symbol="cut"'}.get((b,bt),'')
                out.append(f'<attributes><divisions>48</divisions><key><fifths>{fif}</fifths></key><time{sy}><beats>{b}</beats><beat-type>{bt}</beat-type></time>'+(f'<staves>{ns}</staves>' if part and ns>1 else ''))
                for k,s in enumerate(sts): c=CLX[clefs[s]]; out.append(f'<clef number="{k+1}"><sign>{c[0]}</sign><line>{c[1]}</line>{c[2]}</clef>')
                out.append('</attributes>')
            if m and R.random()<.05: out.append('<barline location="left"><bar-style>heavy-light</bar-style><repeat direction="forward"/></barline>')
            if harm: out.append(f'<harmony><root><root-step>{R.choice("CDEFGAB")}</root-step></root><kind text="{R.choice(["","m","7","maj7","sus4","m7"])}">major</kind></harmony>')
            if R.random()<dyr: out.append(f'<direction placement="{R.choice(["below","below","above"])}"><direction-type><dynamics><{R.choice(["p","f","mf","mp","pp","ff","sf","sfz","ppp","fff","fp","fz","p","f"])}/></dynamics></direction-type></direction>')
            if R.random()<.07: out.append(f'<direction placement="above"><direction-type><words>{R.choice(["dolce","rit.","a tempo","cresc.","Allegro","Andante con moto","Solo","legato","1.","2.","A","B"])}</words></direction-type></direction>')
            if wd is None and R.random()<dyr*.8: wd=R.choice(['crescendo','diminuendo']); pl=R.choice(['below','below','above']); wn=R.choice([1,1,2,3]); out.append(f'<direction placement="{pl}"><direction-type><wedge type="{wd}"/></direction-type></direction>')
            first=True
            for k,s in enumerate(sts):
                for v in range(2 if two and R.random()<.6 else 1):
                    if not first: out.append(f'<backup><duration>{ML}</duration></backup>')
                    first=False; p=prev.get((s,v),MID[clefs[s]]+(3 if two and v==0 else -3 if v else 0))
                    if R.random()<.04: out.append(f'<note><rest measure="yes"/><duration>{ML}</duration><voice>{k*2+v+1}</voice><staff>{k+1}</staff></note>'); continue
                    rh=rhythm(); tie=False
                    D=[z[0] if isinstance(z,tuple) else z for z in rh]; RS=[R.random()<.12 and not isinstance(z,tuple) for z in rh]; BM=['']*len(rh); bt_=72 if bt==8 else 48*R.choice([1,1,2]); t_=0; grp=[]; nob=R.random()<.12
                    def close():
                        if len(grp)>1 and not nob:
                            for q_,g_ in enumerate(grp): BM[g_]='begin' if q_==0 else 'end' if q_==len(grp)-1 else 'continue'
                        grp.clear()
                    for i_,z in enumerate(D):
                        if t_%bt_==0 or z>=48 or RS[i_]: close()
                        if z<48 and not RS[i_]: grp.append(i_)
                        t_+=z
                    close()
                    for i,x in enumerate(rh):
                        tup=isinstance(x,tuple); d=x[0] if tup else x; ty,dt=(x[1],0) if tup else TY[d]
                        tm='<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>' if tup else ''
                        ta=('<tuplet type="start"/>' if tup and (i==0 or not isinstance(rh[i-1],tuple) or sum(1 for z in rh[:i] if isinstance(z,tuple))%3==0) else '')
                        if tup and sum(1 for z in rh[:i+1] if isinstance(z,tuple))%3==0: ta='<tuplet type="stop"/>'
                        tl=f'<duration>{d}</duration><voice>{k*2+v+1}</voice><type>{ty}</type>'+'<dot/>'*dt
                        vst=('' if not two else f'<stem>{"down" if v else "up"}</stem>')
                        if RS[i]: out.append(f'<note><rest/>{tl}<staff>{k+1}</staff></note>'); tie=False; continue
                        if not tie: p=max(MID[clefs[s]]-R.choice([6,9]),min(MID[clefs[s]]+R.choice([6,10]),p+R.choice([-4,-2,-1,-1,0,1,1,2,3])))
                        ps=[p]+([p+z for z in R.choice([[2],[2,4],[5],[7],[1],[3,5,7],[1,3]])] if R.random()<chord else [])
                        nt=(not tup) and i+1<len(rh) and R.random()<.08 and not isinstance(rh[i+1],tuple) and not RS[i+1]
                        for q,z in enumerate(ps):
                            al=R.choice([1,-1,0,0,2]) if R.random()<acc else None; st='CDEFGAB'[z%7]
                            order='FCGDAEB'; ka=1 if fif>0 and st in order[:fif] else -1 if fif<0 and st in order[::-1][:-fif] else 0; a=ka if al is None else al
                            no=ta if q==0 else ''
                            if tie: no+='<tied type="stop"/>'
                            if nt: no+='<tied type="start"/>'
                            if q==0 and R.random()<ar: no+=R.choice(['<articulations><staccato/></articulations>','<articulations><accent/></articulations>','<articulations><tenuto/></articulations>','<fermata/>','<ornaments><trill-mark/></ornaments>'])
                            if q==0 and fing and R.random()<.5: no+=f'<technical><fingering>{R.randint(1,5)}</fingering></technical>'
                            if q==0 and v==0 and k==0 and (sv[0] in (None,pi)) and R.random()<slr: sv[0]=pi if not sl[0] else None; no+=f'<slur number="1" type="{"stop" if sl[0] else "start"}"/>'; sl[0]=not sl[0]
                            acx={1:'sharp',-1:'flat',0:'natural',2:'double-sharp'}[a] if al is not None and (al!=ka or R.random()<.3) else ''
                            out.append(f'<note>{"<chord/>" if q else ""}<pitch><step>{st}</step><alter>{a}</alter><octave>{z//7}</octave></pitch>'+tl.replace('</duration>','</duration>'+('<tie type="stop"/>' if tie else '')+('<tie type="start"/>' if nt else ''))+(f'<accidental>{acx}</accidental>' if acx else '')+tm+vst+f'<staff>{k+1}</staff>'+(f'<beam number="1">{BM[i]}</beam>' if BM[i] and q==0 else '')+(f'<notations>{no}</notations>' if no else '')+(f'<lyric><syllabic>single</syllabic><text>{R.choice(["la","und","Herr","glo","ri","a","in","der","Welt","du"])}</text></lyric>' if ly and v==0 and q==0 else '')+'</note>')
                        tie=nt
                    prev[(s,v)]=p
            if wd:
                wn-=1
                if wn<=0 or m==nm-1: out.append('<direction><direction-type><wedge type="stop"/></direction-type></direction>'); wd=None
            if R.random()<.05: out.append('<barline location="right"><bar-style>light-heavy</bar-style><repeat direction="backward"/></barline>')
            out.append('</measure>')
        sl[0]=False; sv[0]=None; wd=None
        out.append('</part>')
    return ''.join(out)+'</score-partwise>'
