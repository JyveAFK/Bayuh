import cairo, math, random
import numpy as np
C=dict(terra='#a34c36',russet='#7c3324',teal='#44706a',sage='#8c9668',olive='#676b38',gold='#c79a43',buff='#dcb877',
       blue='#40607f',navy='#253347',ink='#2b2a30',linen='#ddd0b1',grey='#8d8b7e',cream='#e6d9b8')
def rgb(c):
    c=C.get(c,c); return tuple(int(c[i:i+2],16)/255 for i in (1,3,5))
def jit(c,r,a=.07):
    d=r.uniform(-a,a); return tuple(min(1,max(0,v*(1+d)+d*.12)) for v in c)
def smooth(p,closed=False,n=8):
    p=[tuple(map(float,q)) for q in p]
    if len(p)<3: return p
    P=[p[-1]]+p+[p[0],p[1]] if closed else [p[0]]+p+[p[-1]]
    out=[]
    for i in range(1,len(P)-2):
        a,b,c,d=P[i-1:i+3]
        for k in range(n):
            t=k/n
            out.append(tuple(.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t**3) for j in (0,1)))
    if not closed: out.append(p[-1])
    return out
class Cloth:
    def __init__(s,W,H=1000,scale=1.6,seed=7):
        s.W,s.H,s.k=W,H,scale; s.r=random.Random(seed)
        w,h=int(W*scale),int(H*scale); s.w,s.h=w,h
        rn=np.random.default_rng(seed)
        def low(n):
            a=rn.random((max(3,h//n),max(3,w//n))).astype('f4')
            from PIL import Image
            return np.asarray(Image.fromarray(a).resize((w,h),Image.BICUBIC))
        y,x=np.mgrid[0:h,0:w].astype('f4')
        wv=.5+.25*np.sin(x*2*np.pi/4.1+low(60)*2)*np.where((y//3)%2,1,-1)+.2*np.sin(y*2*np.pi/3.9+low(60)*2)
        thr=np.repeat(rn.normal(0,1,(h//3+1,1)),3,0)[:h]*.35+np.repeat(rn.normal(0,1,(1,w//3+1)),3,1)[:,:w]*.35
        v=.9+.075*(wv-.5)+.012*thr+.03*(low(700)-.5)+.03*(low(130)-.5)
        base=np.array(rgb('linen'))[::-1]
        img=np.zeros((h,w,4),'u1')
        warm=(low(500)-.5)*.015
        for i in range(3): img[...,i]=np.clip(255*base[i]*1.08*(v+warm*(i-1)),0,255)
        img[...,3]=255
        s.buf=img; s.sf=cairo.ImageSurface.create_for_data(img,cairo.FORMAT_ARGB32,w,h)
        s.c=cairo.Context(s.sf); s.c.scale(scale,scale); s.c.set_line_cap(cairo.LINE_CAP_ROUND); s.c.set_line_join(cairo.LINE_JOIN_ROUND)
    def path(s,p,closed=True):
        s.c.new_path(); s.c.move_to(*p[0])
        for q in p[1:]: s.c.line_to(*q)
        if closed: s.c.close_path()
    def laid(s,p,col,ang=90,sp=2.5,couch=13):
        """laid-and-couched wool filling"""
        c,r=s.c,s.r; base=rgb(col); c.save(); s.path(p); c.clip()
        c.set_source_rgb(*[v*.74 for v in base]); c.paint()
        xs=[q[0] for q in p]; ys=[q[1] for q in p]; cx,cy=(min(xs)+max(xs))/2,(min(ys)+max(ys))/2
        R=math.hypot(max(xs)-min(xs),max(ys)-min(ys))/2+4
        c.translate(cx,cy); c.rotate(math.radians(ang))
        o=-R; run=0
        while o<R:
            if run<=0: run=r.randint(4,14); band=jit(base,r,.09)
            run-=1
            c.set_source_rgb(*jit(band,r,.07)); c.set_line_width(sp*.92)
            c.move_to(-R,o+r.uniform(-.5,.5)); c.curve_to(-R/3,o+r.uniform(-.8,.8),R/3,o+r.uniform(-.8,.8),R,o+r.uniform(-.5,.5)); c.stroke()
            o+=sp
        o=-R+r.uniform(0,couch)
        while o<R:
            c.set_source_rgba(*[v*.66 for v in base],.5); c.set_line_width(2.6); c.move_to(o+1,-R); c.line_to(o+1+r.uniform(-1,1),R); c.stroke()
            c.set_source_rgb(*jit([min(1,v*1.07) for v in base],r)); c.set_line_width(1.7); c.move_to(o,-R); c.line_to(o+r.uniform(-1,1),R); c.stroke()
            o+=couch+r.uniform(-1.5,1.5)
        c.restore()
    def stem(s,p,col='ink',w=3,closed=False,sl=.2,ln=2.9,inset=0):
        """stem-stitch line"""
        if closed: p=list(p)+[p[0]]
        c,r=s.c,s.r; base=rgb(col); L=w*ln; step=w*1.55
        d=[0]
        for a,b in zip(p,p[1:]): d.append(d[-1]+math.hypot(b[0]-a[0],b[1]-a[1]))
        T=d[-1]; 
        if T<.5: return
        n=max(1,round(T/step)); i=0
        c.set_line_width(w*1.25); c.set_source_rgba(.25,.2,.13,.22)
        s.path([(q[0]+.9,q[1]+1.3) for q in p],False); c.stroke()
        for k in range(n+1):
            t=min(max(T*k/n,inset),max(inset,T-inset))
            while i<len(d)-2 and d[i+1]<t: i+=1
            seg=max(1e-6,d[i+1]-d[i]); u=(t-d[i])/seg
            x=p[i][0]+(p[i+1][0]-p[i][0])*u; y=p[i][1]+(p[i+1][1]-p[i][1])*u
            a=math.atan2(p[i+1][1]-p[i][1],p[i+1][0]-p[i][0])+sl+r.uniform(-.05,.05)
            l=min(L,T+w)/2
            c.set_source_rgb(*jit(base,r,.16)); c.set_line_width(w*.8)
            c.move_to(x-l*math.cos(a),y-l*math.sin(a)); c.line_to(x+l*math.cos(a),y+l*math.sin(a)); c.stroke()
    def shape(s,p,col=None,ang=90,line='ink',w=3,smoothed=True,couch=13):
        if smoothed: p=smooth(p,True)
        if col: s.laid(p,col,ang,couch=couch)
        elif col is None: 
            pass
        if line: s.stem(p,line,w,True)
    def bare(s,p):
        "linen-coloured knock-out so nearer things hide farther ones"
        s.c.save(); s.path(p); s.c.set_source_rgb(*[v*.985 for v in rgb('linen')]); s.c.fill(); s.c.restore()
    def line(s,p,col='ink',w=3,sm=True): s.stem(smooth(p) if sm else p,col,w)
    def dot(s,x,y,rad,col,line='ink',w=2): 
        p=[(x+rad*math.cos(t*math.pi/8),y+rad*math.sin(t*math.pi/8)) for t in range(16)]
        if col: s.laid(p,col,s.r.choice([20,70,90]),couch=9)
        else: s.bare(p)
        if line: s.stem(p,line,w,True)
    # lettering ----------------------------------------------------------
    def text(s,x,y,t,h=46,w=5,cols=('ink',),gap=.24):
        cx=x; n=0
        for word in t.split(' '):
            col=cols[0]
            if word[0] in '*~': col={'*':'terra','~':'teal'}[word[0]]; word=word[1:]
            for ch in word:
                wd,strokes=GL[ch]
                for st in strokes:
                    pts=[(cx+a*h,y+b*h) for a,b in st[1]]
                    pts=[(a+s.r.uniform(-.8,.8),b+s.r.uniform(-.8,.8)) for a,b in pts]
                    s.stem(smooth(pts) if st[0]=='c' else pts,col,w,sl=.1,ln=2.1,inset=w*.55)
                cx+=(wd+gap)*h
            cx+=.44*h
        return cx
    def twidth(s,t,h=46,gap=.24): return sum(sum((GL[ch][0]+gap)*h for ch in wd)+.3*h for wd in t.split(' '))
    def save(s,f): 
        from PIL import Image
        s.sf.flush(); Image.fromarray(s.buf[...,[2,1,0]]).save(f)
def l(*p): return ('l',p)
def c(*p): return ('c',p)
GL={'A':(.66,[l((0,1),(.33,0),(.66,1)),l((.14,.62),(.52,.62)),l((.2,0),(.46,0))]),
'B':(.5,[l((0,0),(0,1)),c((0,0),(.38,.06),(.4,.4),(0,.47)),c((0,.47),(.48,.55),(.48,.94),(0,1))]),
'C':(.6,[c((.6,.14),(.3,0),(.02,.3),(.02,.7),(.3,1),(.6,.86))]),
'D':(.6,[l((0,0),(0,1)),c((0,0),(.42,.08),(.6,.5),(.42,.92),(0,1))]),
'E':(.5,[c((.5,.08),(.2,.02),(0,.3),(0,.7),(.2,.98),(.5,.92)),l((0,.5),(.42,.5))]),
'F':(.48,[l((0,0),(0,1)),l((0,0),(.48,0)),l((0,.47),(.38,.47))]),
'G':(.64,[c((.6,.14),(.3,0),(.02,.3),(.02,.7),(.3,1),(.6,.86)),l((.6,.88),(.6,.55),(.38,.55))]),
'H':(.58,[l((0,0),(0,1)),l((.58,0),(.58,1)),l((0,.5),(.58,.5))]),
'I':(.1,[l((.05,0),(.05,1))]),'J':(.3,[c((.3,0),(.3,.7),(.2,1),(0,.9))]),
'K':(.55,[l((0,0),(0,1)),l((.5,0),(0,.55)),l((.17,.42),(.55,1))]),
'L':(.46,[l((0,0),(0,1),(.46,1))]),
'M':(.78,[l((0,1),(.12,0),(.39,.7),(.66,0),(.78,1))]),
'N':(.6,[l((0,1),(0,0),(.6,1),(.6,0))]),
'O':(.68,[c((.34,0),(.06,.2),(0,.5),(.06,.8),(.34,1),(.62,.8),(.68,.5),(.62,.2),(.34,0))]),
'P':(.48,[l((0,0),(0,1)),c((0,0),(.44,.06),(.46,.48),(0,.54))]),
'Q':(.7,[c((.34,0),(.06,.2),(0,.5),(.06,.8),(.34,1),(.62,.8),(.68,.5),(.62,.2),(.34,0)),l((.4,.75),(.72,1.12))]),
'R':(.54,[l((0,0),(0,1)),c((0,0),(.44,.06),(.46,.46),(0,.52)),l((.2,.52),(.54,1))]),
'S':(.5,[c((.48,.12),(.24,0),(.03,.18),(.12,.42),(.4,.56),(.48,.82),(.24,1),(0,.88))]),
'T':(.58,[l((0,0),(.58,0)),l((.29,0),(.29,1))]),
'U':(.56,[c((0,0),(0,.66),(.1,.94),(.28,1),(.46,.94),(.56,.66),(.56,0))]),'V':(.56,[l((0,0),(.28,1),(.56,0))]),
'W':(.9,[l((0,0),(.22,1),(.45,.15),(.68,1),(.9,0))]),
'X':(.56,[l((0,0),(.56,1)),l((.56,0),(0,1))]),'Y':(.56,[l((0,0),(.28,.5),(.56,0)),l((.28,.5),(.28,1))]),
'Z':(.5,[l((0,0),(.5,0),(0,1),(.5,1))]),
':':(.08,[l((.04,.25),(.04,.3)),l((.04,.72),(.04,.77))]),
'+':(.5,[l((.25,.2),(.25,.85)),l((0,.5),(.5,.5))])}
