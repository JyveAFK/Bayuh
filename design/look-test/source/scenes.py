from stitch import *; from folk import *; from cast import spear,shield,scroll
import sys
G=836
W1,W2,W3=1840,1800,1780
def beast(cl,k,x,y,s=1,f=1,col='terra',col2='teal'):
    T=lambda p:(x+(p[0] if f>0 else 120-p[0])*s,y+p[1]*s); A=lambda ps:[T(p) for p in ps]
    sh=lambda ps,c,a=0,w=2.2:cl.shape(A(ps),c,a,w=w,couch=10); li=lambda ps,c='ink',w=2:cl.line(A(ps),c,w)
    if k=='bird':
        li([(58,58),(56,78),(66,79)]);li([(70,58),(72,78),(82,79)])
        sh([(18,50),(35,30),(60,28),(78,22),(88,8),(100,6),(106,14),(118,19),(105,22),(98,34),(88,52),(65,62),(40,60),(0,78),(4,64)],col); sh([(35,36),(62,34),(74,46),(50,53),(18,64)],col2,20); li([(98,13),(99,14)])
    if k=='lion':
        li([(20,40),(4,32),(6,10),(22,6),(27,16)],col,4)
        sh([(18,38),(40,30),(70,30),(84,16),(100,12),(112,22),(116,32),(104,38),(96,46),(92,58),(98,78),(88,78),(80,58),(50,54),(40,62),(44,78),(34,78),(24,60)],col)
        sh([(72,30),(84,14),(96,12),(94,28),(88,44),(76,48)],col2,60); li([(103,21),(104,22)])
    if k=='roo':
        sh([(88,0),(92,10),(106,16),(110,22),(98,26),(90,32),(84,42),(94,50),(90,55),(78,51),(74,62),(66,70),(84,76),(84,80),(50,80),(46,70),(34,68),(10,80),(-4,80),(22,62),(36,42),(56,28),(76,20),(80,10),(80,0)],col,30); li([(97,16),(98,17)]); li([(60,46),(48,56),(52,70)])
    if k=='fish':
        sh([(0,40),(25,20),(70,22),(95,38),(118,18),(110,40),(118,62),(95,44),(70,58),(25,58)],col); li([(26,22),(33,40),(26,56)]); li([(14,34),(15,35)])
        for i in (46,62,78): li([(i,28),(i+6,40),(i,52)],col2)
    if k=='star':
        for a in range(8): 
            t=a*math.pi/4; li([(60+10*math.cos(t),40+10*math.sin(t)),(60+36*math.cos(t),40+36*math.sin(t))],[col,col2][a%2],4)
        cl.dot(*T((60,40)),12*s,'gold')
    if k=='coin':
        for i,(a,b) in enumerate([(24,52),(60,28),(96,52)]): cl.dot(*T((a,b)),19*s,['buff','grey'][i%2]); li([(a-8,b),(a+8,b)],'ink',2.2); li([(a,b-8),(a,b+8)],'ink',2.2)
    if k=='sprig':
        li([(60,80),(56,50),(62,22)],col2,4)
        for a,b,g in ((56,56,-1),(58,40,1),(62,24,-1)): 
            li([(a,b),(a+g*18,b-8),(a+g*30,b+2),(a+g*24,b+10),(a+g*17,b+4)],col2,3.4); 
        sh([(62,24),(54,12),(62,0),(70,12)],col,90)
def borders(cl,x0,W,sets):
    for y in (24,130,870,976): 
        cl.line([(x0+i*60,y+cl.r.uniform(-1.6,1.6)) for i in range(int(W/60)+2)],'ink' if y in(24,976) else 'navy',4)
    n=round(W/172); cw=W/n; cols=['terra','teal','gold','blue','sage']
    for row,y in enumerate((38,884)):
        for i in range(n):
            x=x0+i*cw; d=1 if i%2 else -1
            for o,c in ((0,'terra'),(11,'olive')):
                a,b=(x+o,y-8),(x+o+26*d,y+86) ; cl.line([a,b],c,4,False)
            k=sets[(i+row*2)%len(sets)]
            if k: beast(cl,k,x+cw/2-43,y+5,.84,1 if (i//2+row)%2 else -1,cols[(i*2+row)%5],cols[(i*2+row+3)%5])
def ground(cl,x0,x1,col='olive'):
    ps=[];x=x0
    while x<x1: ps.append((x,G+cl.r.uniform(-5,5))); x+=70
    ps.append((x1,G)); cl.line(ps,col,4.5); cl.line([(a+20,b+13) for a,b in ps[:-1]],'sage',3.4)
def tree(cl,x,h=430,s=1,c1='teal',c2='terra',lean=0):
    top=G-h
    for ph,c in ((0,c1),(math.pi,c2)):
        ps=[(x+lean*(t/7)+math.sin(ph+t*1.25)*13*s,G-t/7*h*.55) for t in range(8)]
        q=limb(ps,[9*s]*8); cl.laid(q,c,0,couch=11); cl.stem(q,'ink',2.6,True)
    bx,by=x+lean,G-h*.53
    for a,L,c in ((-62,.32,c1),(58,.34,c2),(-28,.44,c2),(26,.46,c1),(0,.4,'gold')):
        r=math.radians(a); e=(bx+math.sin(r)*h*L,by-math.cos(r)*h*L); m=((bx+e[0])/2-math.cos(r)*14,(by+e[1])/2-math.sin(r)*14)
        q=smooth(limb([(bx,by),m,e],(7*s,6*s,4*s)),True); cl.laid(q,c,90,couch=11); cl.stem(q,'ink',2.4,True)
        for da in (-55,0,55):
            t=r+math.radians(da); u=(math.sin(t),-math.cos(t)); v=(-u[1],u[0]); z=lambda p,w:(e[0]+u[0]*p*s+v[0]*w*s,e[1]+u[1]*p*s+v[1]*w*s)
            cl.shape([z(0,0),z(14,-10),z(32,-8),z(44,2),z(30,9),z(12,8)],['sage','olive','teal'][(da//55)%3],a+da,w=2.2,couch=10)
def house(cl,x,y,w,h,rf=70,tilt=0,cols=('buff','terra'),door=True):
    a=math.radians(tilt); R=lambda p:(x+p[0]*math.cos(a)-p[1]*math.sin(a),y+p[0]*math.sin(a)+p[1]*math.cos(a))
    A=lambda ps:[R(p) for p in ps]
    cl.shape(A([(0,0),(0,-h),(w,-h),(w,0)]),cols[0],tilt,w=3,smoothed=False)
    cl.shape(A([(-16,-h),(w*.2,-h-rf),(w*.8,-h-rf),(w+16,-h)]),cols[1],90+tilt,w=3,smoothed=False)
    for j in (1,2): 
        t=j/3; cl.line(A([(-16+(w*.2+16)*t,-h-rf*t),(w+16-(w*.2+16)*t,-h-rf*t)]),'ink',2,False)
    if door:
        q=A([(w*.36,0),(w*.36,-h*.5),(w*.5,-h*.68),(w*.64,-h*.5),(w*.64,0)]); cl.shape(q,'navy',tilt,w=2.4,smoothed=False)
def flame(cl,x,y,l,w,c):
    cl.shape([(x-w,y),(x-w*1.1,y+l*.3),(x-w*.3,y+l*.62),(x-w*.5,y+l*.8),(x+w*.1,y+l),(x+w*.35,y+l*.65),(x+w*1.0,y+l*.35),(x+w,y)],c,90,w=2.4,couch=11)
def scene1(cl,o):
    ground(cl,o+20,o+W1-20)
    cl.text(o+60,164,'HERE *STARSHIP FALLS FROM HEAVEN :',42,5)
    cl.text(o+60,226,'AND ITS OWN ~TOWER CATCHES IT',42,5)
    # tower
    tx=o+1330
    cl.shape([(tx,G),(tx+14,250),(tx+146,250),(tx+160,G)],'buff',90,w=3.6,smoothed=False)
    for j in range(5):
        y0,y1=G-j*112,G-(j+1)*112; d=2.7*j
        cl.line([(tx+d,y0),(tx+160-d-2,y1)],'russet',5,False); cl.line([(tx+160-d,y0),(tx+d+2,y1)],'terra',5,False); cl.line([(tx+d,y1),(tx+160-d,y1)],'ink',3.6,False)
    cl.shape([(tx-10,252),(tx-10,206),(tx+16,206),(tx+16,226),(tx+44,226),(tx+44,206),(tx+72,206),(tx+72,226),(tx+100,226),(tx+100,206),(tx+128,206),(tx+128,226),(tx+148,226),(tx+148,206),(tx+172,206),(tx+172,252)],'terra',0,w=3,smoothed=False)
    # far arm, ship, near arm
    sx=o+1160
    arm=lambda dy,c:cl.shape([(tx+30,392+dy),(tx+30,424+dy),(sx+30,418+dy),(sx-62,420+dy),(sx-70,398+dy),(sx+30,396+dy)],c,0,w=3.2,smoothed=False)
    arm(-26,'olive')
    for a,l,w,c in ((-24,120,17,'terra'),(24,125,17,'terra'),(0,165,20,'gold')): flame(cl,sx+a,650,l,w,c)
    B=[(sx,176),(sx+26,214),(sx+44,276),(sx+48,340),(sx+48,652),(sx-48,652),(sx-48,340),(sx-44,276),(sx-26,214)]
    for g in (1,-1):
        cl.shape([(sx+g*44,560),(sx+g*88,610),(sx+g*92,668),(sx+g*46,646)],'teal',90,w=3,smoothed=False)
        cl.shape([(sx+g*38,262),(sx+g*72,306),(sx+g*74,346),(sx+g*46,338)],'teal',90,w=3,smoothed=False)
    p=smooth(B[-3:]+B[:4])+[(sx+48,652),(sx-48,652)]
    cl.laid(p,'grey',90); 
    for y,h,c in ((345,20,'gold'),(470,56,'blue'),(596,20,'terra')): cl.shape([(sx-47,y),(sx+47,y),(sx+47,y+h),(sx-47,y+h)],c,0,w=2.4,smoothed=False)
    for dx in (-28,0,28): cl.dot(sx+dx,498,9,'gold')
    cl.stem(p,'ink',3.6,True)
    arm(24,'gold')
    for dx in (-110,-66,64,104): 
        cl.line([(sx+dx,824),(sx+dx-22,802),(sx+dx,782),(sx+dx+20,798),(sx+dx+6,812)],'blue',4.4)
    for x,y in ((o+905,330),(o+1010,430),(o+1640,250)): beast(cl,'star',x,y,.55,1,'gold','terra')
    # crowd
    cl.text(o+66,318,'THESE FOLK WONDER',32,4.2,('russet',))
    Folk(CAST['man3']).draw(cl,o+150,G,dict(af=(130,150),hf='point',ab=(20,50),nod=-14),4.0)
    Folk(CAST['widow']).draw(cl,o+325,G,dict(af=(55,165),ab=(40,155),nod=-14,lean=-4),3.9)
    Folk(CAST['man2']).draw(cl,o+500,G,dict(af=(125,140),hf='point',ab=(-30,20),nod=-18,lean=-3),4.05)
    r=Folk(CAST['soldier']).draw(cl,o+690,G,dict(af=(45,110),hf='grip',ab=(-20,20),nod=-14),4.0); spear(cl,r['hf'],180,200)
    Folk(CAST['messenger']).draw(cl,o+890,G,dict(lean=-8,af=(125,135),hf='point',ab=(-100,-150),lf=(20,6),lb=(-22,-30),nod=-14,feet=(80,60)),4.1)
    tree(cl,o+W1-165,390,.85)
def scene2(cl,o):
    ground(cl,o+850,o+W2-20)
    cl.text(o+60,164,'HERE *THIEVES BEYOND THE SEA ROB ~AUSTRALIA :',42,5)
    cl.text(o+60,226,'MOSTLY FOR *SILVER : AND NOT FOR KINGS',42,5)
    cl.shape([(o+92,312),(o+124,328),(o+134,362),(o+116,394),(o+84,402),(o+104,378),(o+108,350)],'gold',90,w=2.6)
    for x,y in ((o+165,300),(o+700,300),(o+930,310)): beast(cl,'star',x,y,.42,1,'gold','blue')
    # hall
    hx=o+1010
    cl.shape([(hx,G),(hx,470),(hx+400,470),(hx+400,G)],None,w=3.4,smoothed=False)
    cl.shape([(hx-34,472),(hx+40,330),(hx+360,330),(hx+434,472)],'terra',90,w=3.6,smoothed=False)
    for j in range(1,5): cl.line([(hx-34+74*j/5,472-142*j/5),(hx+434-74*j/5,472-142*j/5)],'russet',3,False)
    for px in (hx,hx+376): 
        cl.shape([(px,G),(px,492),(px+24,492),(px+24,G)],'blue',90,w=3,smoothed=False); cl.shape([(px-9,494),(px-9,472),(px+33,472),(px+33,494)],'gold',0,w=2.4,smoothed=False)
    cl.line([(hx+24,560),(hx+70,505),(hx+200,488),(hx+330,505),(hx+376,560)],'teal',6)
    # keeper asleep on his feet
    Folk(CAST['man2']).draw(cl,hx+262,G,dict(nod=30,lean=8,af=(38,176),ab=(5,60),asleep=1,sad=1),3.35)
    # chest
    cx=hx+62
    for i,(a,b) in enumerate([(14,-96),(44,-104),(76,-100),(104,-94),(30,-114),(62,-120),(90,-112)]): cl.dot(cx+a,G+b,15,['grey','cream'][i%2])
    cl.shape([(cx-8,G),(cx-8,G-88),(cx+128,G-88),(cx+128,G)],'olive',0,w=3.2,smoothed=False)
    for a in (10,96): cl.shape([(cx+a,G),(cx+a,G-88),(cx+a+14,G-88),(cx+a+14,G)],'gold',90,w=2,smoothed=False)
    cl.shape([(cx-8,G-90),(cx-44,G-168),(cx-30,G-176),(cx+8,G-92)],'olive',60,w=3,smoothed=False)
    # sea + ship
    def sea(dy,c): 
        for j in range(3): cl.line([(o+30+i*42,768+dy+j*26+(9 if i%2 else -9)) for i in range(20)],c[j],4.6)
    sx=o+120
    hs=[]
    for i,(dx,p) in enumerate([(95,dict(af=(85,125),hf='grip',ab=(65,120),hb='grip',lean=-6)),(285,dict(af=(85,125),hf='grip',ab=(60,112),hb='grip',lean=-8)),(465,dict(lean=12,af=(95,88),hf='open',ab=(60,95)))]):
        k=dict(CAST['thief']); k['tunic']=['olive','russet','blue'][i]; k['capcol']=['navy','teal','russet'][i]
        cl.c.save(); cl.c.rectangle(o,0,900,712); cl.c.clip(); hs.append(Folk(k).draw(cl,sx+dx,800,p,3.35)); cl.c.restore()
    cl.shape([(sx-28,560),(sx+2,574),(sx+20,650),(sx+90,690),(sx+520,690),(sx+590,645),(sx+610,560),(sx+640,548),(sx+634,650),(sx+590,740),(sx+520,776),(sx+90,776),(sx+20,735),(sx-20,655)],'gold',0,w=3.6)
    for k_,c in ((712,'terra'),(738,'teal')): cl.line([(sx+4,k_-36),(sx+90,k_),(sx+520,k_),(sx+606,k_-42)],c,6)
    for i in range(6): cl.dot(sx+110+i*76,704,21,['terra','sage','blue'][i%3])
    # beast prow
    cl.shape([(sx+606,566),(sx+612,520),(sx+640,500),(sx+676,512),(sx+690,528),(sx+664,532),(sx+646,540),(sx+640,570)],'gold',30,w=3); cl.line([(sx+650,515),(sx+652,516)],'ink',4)
    sea(0,('blue','teal','blue'))
    # long hooks reaching over the water
    for (h,e,m) in ((hs[0]['hf'],(cx+44,G-122),(o+478,330)),(hs[1]['hf'],(cx+92,G-128),(o+668,362))):
        d=(m[0]-h[0],m[1]-h[1]); cl.line([(h[0]-d[0]*.16,h[1]-d[1]*.16),h,m],'russet',5.5,False)
        L=smooth([m,((m[0]*.6+e[0]*.4),m[1]+22),((m[0]*.2+e[0]*.8),m[1]+120),e],False,12); cl.stem(L,'ink',2.6)
        cl.line([(e[0],e[1]-8),(e[0]+4,e[1]+8),(e[0]-8,e[1]+14),(e[0]-14,e[1]+4)],'ink',4)
        for q in ((8,15,22) if h==hs[0]['hf'] else (5,11,18)): cl.dot(L[q][0],L[q][1]+13,12,'grey')
    # guard looking the wrong way
    r=Folk(CAST['soldier']).draw(cl,o+1555,G,dict(af=(35,75),hf='grip',ab=(-20,20)),3.9); shield(cl,r['hf'][0]+6,r['hf'][1]+20,.92,'sage')
def rock(cl,x,y,r):
    cl.shape([(x+r*cl.r.uniform(.78,1.2)*math.cos(t),y+r*cl.r.uniform(.72,1.05)*math.sin(t)) for t in [k*math.pi/3.5 for k in range(7)]],cl.r.choice(['grey','buff','grey']),cl.r.choice([20,70]),w=2.6,couch=9)
def scene3(cl,o):
    ground(cl,o+20,o+W3-20)
    M=[(o+30,G),(o+34,G-60),(o+34,430),(o+90,330),(o+170,290),(o+250,345),(o+330,430),(o+420,520),(o+560,600),(o+700,690),(o+820,770),(o+900,G),(o+700,G+4),(o+450,G+6),(o+200,G+4),(o+60,G+4)]
    cl.shape(M,'olive',62,w=3.8)
    bands=[('sage',[(o+60,390),(o+170,305),(o+235,360),(o+190,470),(o+110,560),(o+40,600)]),
     ('terra',[(o+240,365),(o+330,440),(o+430,540),(o+580,625),(o+730,725),(o+850,G-4),(o+560,G-4),(o+430,740),(o+300,620),(o+210,480)]),
     ('buff',[(o+262,430),(o+340,510),(o+450,610),(o+590,700),(o+690,G-6),(o+600,G-6),(o+470,725),(o+330,600)])]
    for c,p in bands: cl.shape(p,c,40,w=3)
    for a in range(4): cl.line([(o+285+a*18,470+a*42),(o+380+a*30,560+a*44),(o+470+a*50,640+a*42)],'russet',4)
    house(cl,o+470,712,120,72,50,24,('cream','blue')); house(cl,o+625,800,126,74,52,-19,('cream','teal'))
    house(cl,o+772,G-24,120,60,50,13,('buff','blue'),False)
    for x,y,r in ((400,545,20),(455,600,14),(610,655,19),(590,800,22),(735,730,17),(890,806,24),(930,822,14),(330,500,13),(700,815,15)): rock(cl,o+x,y,r)
    cl.text(o+400,164,'HERE THE *MOUNTAIN FELL AT ~PUNO IN PERU :',42,5)
    cl.text(o+400,226,'AND AT LEAST XXIII PEOPLE DIED :',42,5,('ink',))
    cl.text(o+400,288,'OTHERS ARE NOT YET FOUND',42,5)
    r=Folk(CAST['man1']).draw(cl,o+1040,G,dict(lean=30,nod=10,af=(28,-30),hf='grip',ab=(40,-15),hb='grip',lf=(24,-8),lb=(-14,-30),feet=(80,62),sad=1),4.0,-1)
    h=r['hf']; cl.line([(h[0]+62,h[1]-92),h,(h[0]-52,h[1]+78)],'russet',6,False); cl.shape([(h[0]-42,h[1]+62),(h[0]-62,h[1]+78),(h[0]-92,h[1]+122),(h[0]-58,h[1]+112),(h[0]-36,h[1]+86)],'grey',50,w=2.6)
    Folk(CAST['widow']).draw(cl,o+1210,G,dict(af=(52,168),ab=(40,158),lean=12,nod=24,sad=1),4.0,-1)
    k=dict(CAST['widow']);k.update(tunic='russet',trim='buff',capcol='sage',belt='navy')
    Folk(k).draw(cl,o+1375,G,dict(af=(75,40),ab=(20,30),lean=8,nod=20,sad=1),3.85,-1)
    Folk(CAST['messenger']).draw(cl,o+1520,G,dict(nod=28,lean=5,af=(18,70),ab=(12,75),sad=1),4.0,-1)
    tree(cl,o+W3-125,280,.7,'olive','russet')
S=[(scene1,W1,['bird','sprig','star','lion','sprig'],'starship'),(scene2,W2,['roo','coin','fish','coin','roo','sprig'],'cyber'),(scene3,W3,['sprig',None],'puno')]
if __name__=='__main__':
    for i,(fn,W,b,n) in enumerate(S):
        if len(sys.argv)>1 and n not in sys.argv[1:]: continue
        if n=='x': continue
        cl=Cloth(W,1000,1.5,seed=11+i); borders(cl,0,W,b); fn(cl,0); cl.save(n+'.png')
    if len(sys.argv)<2 or 'strip' in sys.argv[1:]:
        cl=Cloth(W1+W2+W3,1000,1.2,seed=5); o=0
        for fn,W,b,n in S: borders(cl,o,W,b); fn(cl,o); o+=W
        cl.save('strip.png')
