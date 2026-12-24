import math
from stitch import smooth
def D(a): a=math.radians(a); return math.sin(a),math.cos(a)
def add(p,a,l): u=D(a); return (p[0]+u[0]*l,p[1]+u[1]*l)
def limb(pts,ws):
    L,R=[],[]
    for i,(p,w) in enumerate(zip(pts,ws)):
        a=pts[max(0,i-1)]; b=pts[min(len(pts)-1,i+1)]
        dx,dy=b[0]-a[0],b[1]-a[1]; n=math.hypot(dx,dy) or 1; nx,ny=-dy/n,dx/n
        L.append((p[0]+nx*w,p[1]+ny*w)); R.append((p[0]-nx*w,p[1]-ny*w))
    return L+R[::-1]
STAND=dict(lean=0,nod=0,af=(25,40),ab=(-15,10),lf=(8,2),lb=(-10,-14),hf='open',hb='open')
class Folk:
    def __init__(s,kind): s.k=kind
    def draw(s,cl,x,ground,pose,S=4.5,f=1):
        """pose = joint angles in degrees; same character, any pose"""
        P=dict(STAND); P.update(pose); K=s.k
        lf=[(1.5,0)]; lf+= [add(lf[0],P['lf'][0],23)]; lf+=[add(lf[1],P['lf'][1],23)]
        lb=[(-1.5,0)]; lb+=[add(lb[0],P['lb'][0],23)]; lb+=[add(lb[1],P['lb'][1],23)]
        low=max(lf[2][1],lb[2][1])+2.6; drop=P.get('drop',0)
        T=lambda q:(x+f*S*q[0],ground+S*(q[1]-low-drop))
        TT=lambda ps:[T(q) for q in ps]
        ln=P['lean']; up=lambda d,o=0:(math.sin(math.radians(ln))*d+math.cos(math.radians(ln))*o,-math.cos(math.radians(ln))*d+math.sin(math.radians(ln))*o)
        sh=up(29); shf=up(28,4.2); shb=up(28,-4.2); neck=up(32); hd=add(neck,180-ln-P['nod'],7.5)
        def fill(ps,col,ang=90,w=2.7,sm=True,line='ink',couch=12):
            q=TT(ps); q=smooth(q,True) if sm else q
            if col: cl.laid(q,col,ang*f,couch=couch)
            else: cl.bare(q)
            if line: cl.stem(q,line,w,True)
            return q
        def ln_(ps,w=2.2,col='ink'): cl.line(TT(ps),col,w)
        robe=K.get('robe')
        def leg(j,col,ft):
            fill(limb(j,(4.2,3,1.9)),col,90)
            a=j[2]; fa=ft; t=D(fa); n=(t[1],-t[0])
            pt=lambda u,v:(a[0]+t[0]*u-n[0]*v,a[1]+t[1]*u-n[1]*v)
            fill([pt(-2.6,-1),pt(-2.6,2.4),pt(3,2.6),pt(9.5,2.0),pt(5,-.4),pt(1.8,-2.2)],K.get('shoe','navy'),0,2.4)
        def arm(o,a,hand,col):
            e=add(o,a[0],14.5); h=add(e,a[1],14)
            fill(limb([o,e,h],(3.7,3,2)),col,a[0]+0,2.7)
            c0=add(e,a[1],12); q=D(a[1]); n=(q[1],-q[0]); b=limb([c0,h],(2.2,2.2)); fill(b,K.get('trim','gold'),0,2,False)
            sg=P.get('thumb',1)
            pt=lambda u,v:(h[0]+q[0]*u+n[0]*v*sg,h[1]+q[1]*u+n[1]*v*sg)
            if hand=='point': 
                fill([pt(0,-1.5),pt(3.5,-2),pt(5,-1.6),pt(11,-1.3),pt(11,-.2),pt(5.4,.3),pt(5,1.8),pt(2,2.2),pt(0,1.4)],None,w=1.8)
            elif hand=='grip': fill([pt(-.3,-1.8),pt(3,-2.4),pt(4.8,-.6),pt(4.4,1.6),pt(1.8,2.4),pt(-.3,1.6)],None,w=1.8)
            elif hand=='open':
                fill([pt(0,-1.5),pt(3.5,-2.3),pt(9.5,-2.2),pt(10,-.9),pt(9.2,.2),pt(5,1),pt(5.2,3.8),pt(4,4),pt(2.4,1.9),pt(0,1.4)],None,w=1.8)
                cl.line(TT([pt(5,-.9),pt(9.3,-1)]),'ink',1.3)
            return T(add(h,a[1],2.5))
        # far side
        hb=arm(shb,P['ab'],P['hb'],K['sleeve2'] if 'sleeve2' in K else K['tunic']) if not P.get('hideb') else None
        if P.get('behind'): P['behind'](hb)
        if K.get('cloak'):
            sw=P.get('swing',0)
            fill([up(32,2),up(30,-5),up(14,-11),(-15-sw,8),(-17-sw*1.6,22),(-6-sw,24),(2,14),up(16,4)],K['cloak'],80)
            ln_([up(24,-6),(-9-sw*.6,4),(-11-sw*1.3,21)]); ln_([up(22,-3),(-4-sw*.5,6),(-6-sw,22)])
        ft=P.get('feet',(78,78))
        if not robe:
            leg(lb,K['hose2'],ft[1]); leg(lf,K['hose'],ft[0])
            hemf=add(lf[0],P['lf'][0],21); hemb=add(lb[0],P['lb'][0],21); 
            hx=max(hemf[0],hemb[0])+5.5; bx=min(hemf[0],hemb[0])-5.5
            hy=max(hemf[1],10); by=max(hemb[1],10)
            if hemf[0]<hemb[0]: hy,by=by,hy
            mid=((hx+bx)/2,max(hy,by)+1.5)
            body=[up(31,1.5),up(29.5,5.4),up(20,6.4),up(6,5),(hx*.72+1,hy*.55),(hx,hy),mid,(bx,by),(bx*.72-1,by*.55),up(6,-5),up(20,-6.2),up(29.5,-5.4),up(31,-1.5)]
            fill(body,K['tunic'],90 if not K.get('mail') else 0)
            m=K.get('trim','gold')
            fill([(hx,hy),mid,(bx,by),(bx+.3,by-3),(mid[0],mid[1]-3),(hx-.3,hy-3)],m,0,2)
            for t in (.3,.55,.78): 
                ex=bx+(hx-bx)*t; ln_([up(3,(t-.5)*7),(ex*.6,hy*.55),(ex,mid[1]-3.4)],1.8,K.get('fold','ink'))
        else:
            hx=9; gy=low-2
            fill([(3,gy-1),(12,gy+1.5),(7,gy+2.6),(2,gy+2.4)],'navy',0,2)
            body=[up(31,1.5),up(29.5,5.2),up(20,6.2),up(6,4.8),(7,18),(hx,gy),(0,gy+1.8),(-11,gy),(-8,18),up(6,-5),up(20,-6),up(29.5,-5.2),up(31,-1.5)]
            fill(body,K['tunic'],90)
            fill([(hx,gy),(0,gy+1.8),(-11,gy),(-10.6,gy-3.5),(0,gy-1.8),(hx-.4,gy-3.5)],K.get('trim','gold'),0,2)
            for t in (-6,-1.5,4): ln_([up(3,t*.5),(t,20),(t*1.15,gy-4)],1.8)
        if K.get('mail'):
            q=smooth(TT(body),True); c=cl.c; c.save(); cl.path(q); c.clip()
            xs=[a for a,_ in q]; ys=[b for _,b in q]; yy=min(ys); j=0
            while yy<max(ys):
                xx=min(xs)+(j%2)*5
                while xx<max(xs): 
                    c.set_source_rgb(.15,.16,.2); c.set_line_width(1.5); c.arc(xx,yy,3.6,0,6.3); c.stroke(); xx+=10
                yy+=8; j+=1
            c.restore()
        b1=up(6,5.4);b2=up(6,-5.4);b3=up(3.6,-5.4);b4=up(3.6,5.4)
        fill([b1,b2,b3,b4],K.get('belt','navy'),0,2,False)
        # head
        nod=math.radians(ln*.35+P['nod']); hs=7.0
        def h(ps): return [(hd[0]+hs*(a*math.cos(nod)-b*math.sin(nod)),hd[1]+hs*(a*math.sin(nod)+b*math.cos(nod))) for a,b in ps]
        fill([up(29,2.2),up(35,2.3),up(35,-2.2),up(29,-2.2)],None,w=1.8)
        fill(h([(-.15,-.95),(.35,-.88),(.56,-.52),(.55,-.24),(.84,.14),(.6,.22),(.64,.38),(.55,.5),(.55,.74),(.28,.97),(-.12,.86),(-.42,.5),(-.55,.1),(-.6,-.4),(-.45,-.8)]),None,w=1.9)
        ln_(h([(.02,-.16),(.2,-.27),(.4,-.14)]),1.5) if not P.get('asleep') else None; ln_(h([(.05,-.1),(.22,-.03),(.38,-.1)]),1.2 if not P.get('asleep') else 1.8)
        X=T(h([(.23,-.14)])[0]); cl.c.new_path(); cl.c.arc(*X,1.9*S/4.5 if not P.get('asleep') else .01,0,7); cl.c.set_source_rgb(.13,.13,.17); cl.c.fill()
        ln_(h([(-.04,-.38),(.2,-.47),(.48,-.34)]),1.6); 
        ln_(h([(.6,.45),(.36,.47 if not P.get('sad') else .52)]) if not P.get('sad') else h([(.6,.44),(.45,.44),(.3,.56)]),1.6)
        top=K.get('head')
        hair=K.get('hair','terra')
        if top not in('veil','hood'):
            fill(h([(.52,-.56),(.42,-.98),(0,-1.16),(-.5,-1.02),(-.8,-.5),(-.78,.1),(-.6,.5),(-.36,.3),(-.3,-.15),(-.1,-.5),(.2,-.62)]),hair,40,2)
            if K.get('beard'): fill(h([(.5,.56),(.2,.42),(-.2,.3),(-.42,.3),(-.35,.75),(.05,1.15),(.42,1.35),(.62,.95)]),hair,90,1.8)
            if K.get('tache'): cl.line(TT(h([(.7,.33),(.45,.36),(.2,.52)])),hair,3)
        if top=='crown':
            fill(h([(-.72,-.72),(-.86,-1.4),(-.5,-1.12),(-.32,-1.62),(-.04,-1.2),(.24,-1.62),(.36,-1.12),(.7,-1.36),(.58,-.66),(0,-.8)]),'gold',0,2,False)
        if top=='helm':
            fill(h([(.66,-.5),(.42,-1.15),(-.02,-1.85),(-.5,-1.2),(-.78,-.42),(0,-.55)]),'grey',90,2.2)
            fill(h([(.5,-.6),(.72,-.56),(.8,.08),(.66,.1)]),'gold',90,1.7,False)
        if top=='cap': fill(h([(.6,-.6),(.5,-1.05),(.05,-1.35),(-.55,-1.2),(-.85,-.6),(-.2,-.72)]),K.get('capcol','sage'),0,2)
        if top=='veil':
            fill(h([(.45,-.72),(.3,-1.1),(-.15,-1.25),(-.7,-1.0),(-.95,-.3),(-1.0,.7),(-1.5,1.9),(-.7,2.3),(-.1,1.9),(.3,1.35),(.45,1.02),(.05,.9),(-.3,.5),(-.32,-.1),(-.05,-.58)]),K.get('capcol','cream'),80,2)
            ln_(h([(-.6,-.4),(-.7,.6),(-1.0,1.8)]),1.5)
        if top=='hood':
            fill(h([(.62,-.6),(.35,-1.1),(-.2,-1.4),(-.95,-1.55),(-.9,-.6),(-.85,.5),(-1.15,1.5),(-.2,1.9),(.7,1.5),(.42,.98),(-.02,.86),(-.34,.45),(-.36,-.15),(-.02,-.6)]),K.get('capcol','navy'),70,2.2)
        if K.get('cloak'): 
            fill([up(32,-3),up(31.5,3.5),up(27,4.5),up(25,1),up(28,-5)],K['cloak'],20,2); cl.dot(*T(up(28,2.6)),1.5*S,'gold',w=1.7)
        if P.get('mid'): P['mid'](hb)
        hf=arm(shf,P['af'],P['hf'],K.get('sleeve',K['tunic']))
        return dict(hf=hf,hb=hb,head=T(hd),hip=T((0,0)))
CAST=dict(
 king=dict(tunic='terra',trim='gold',hose='teal',hose2='sage',cloak='blue',head='crown',hair='russet',beard=1),
 messenger=dict(tunic='sage',trim='terra',hose='blue',hose2='terra',hair='gold',head=None,belt='russet',tache=1),
 soldier=dict(tunic='grey',sleeve='grey',trim='gold',hose='terra',hose2='olive',head='helm',hair='russet',mail=1,belt='russet'),
 widow=dict(tunic='teal',trim='gold',robe=1,head='veil',capcol='buff',belt='terra',hose='teal',hose2='teal'),
 thief=dict(tunic='olive',trim='navy',hose='navy',hose2='russet',head='hood',capcol='navy',belt='ink'),
 man1=dict(tunic='blue',trim='gold',hose='gold',hose2='terra',hair='russet',tache=1),
 man2=dict(tunic='gold',trim='teal',hose='teal',hose2='olive',hair='navy',head='cap',capcol='terra'),
 man3=dict(tunic='terra',trim='buff',hose='olive',hose2='blue',hair='navy',beard=1))
