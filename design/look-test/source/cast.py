from stitch import *; from folk import *
import sys
def spear(cl,h,L1=250,L2=190,tilt=0):
    a=math.radians(tilt); u=(math.sin(a),-math.cos(a)); 
    p=(h[0]+u[0]*L1,h[1]+u[1]*L1); q=(h[0]-u[0]*L2,h[1]-u[1]*L2)
    cl.line([q,p],'russet',5,False); n=(-u[1],u[0])
    cl.shape([(p[0]+u[0]*44,p[1]+u[1]*44),(p[0]+n[0]*10+u[0]*12,p[1]+n[1]*10+u[1]*12),(p[0],p[1]),(p[0]-n[0]*10+u[0]*12,p[1]-n[1]*10+u[1]*12)],'grey',w=2.2,smoothed=False)
def shield(cl,x,y,s=1,col='gold',tilt=0,f=1):
    P=[(0,-78),(34,-70),(44,-40),(34,20),(0,104),(-34,20),(-44,-40),(-34,-70)]
    a=math.radians(tilt); R=lambda p,k=1:(x+f*s*k*(p[0]*math.cos(a)-p[1]*math.sin(a)),y+s*k*(p[0]*math.sin(a)+p[1]*math.cos(a)))
    cl.shape([R(p) for p in P],col,90,w=3.2); cl.stem(smooth([R(p,.82) for p in P],True),'terra',3,True)
    for sg in (1,-1): cl.line([R((0,60)),R((sg*16,20)),R((sg*4,-10)),R((sg*20,-40)),R((sg*8,-52))],'teal',3.4)
    cl.dot(*R((0,-18)),8*s,'terra')
def scroll(cl,h,f=1):
    x,y=h; cl.bare([(x-6,y-14),(x+44*f,y-22),(x+46*f,y+14),(x-6,y+18)]); cl.shape([(x-6*f,y-14),(x+44*f,y-22),(x+46*f,y+14),(x-6*f,y+18)],None,w=2.2,smoothed=False)
    for i in range(3): cl.line([(x+4*f,y-6+i*8),(x+38*f,y-12+i*9)],'russet',1.6,False)
if __name__=='__main__':
    W=2860; cl=Cloth(W,1500,1.0)
    rows=[('KING','king',[dict(af=(70,150),hf='point',ab=(-30,20)),dict(af=(40,95),ab=(20,80),lean=-3),dict(af=(120,165),ab=(-120,-165),lean=-6,lf=(18,8),lb=(-18,-22)),dict(lean=14,nod=18,af=(15,130),ab=(-10,5),sad=1)]),
      ('MESSENGER','messenger',[dict(lean=12,af=(75,60),ab=(-60,-20),lf=(48,20),lb=(-28,-70),hf='open',feet=(80,30)),dict(af=(135,150),hf='point',ab=(-30,30),nod=-14),dict(af=(65,95),hf='grip',ab=(30,80)),dict(lean=34,nod=10,af=(70,60),ab=(40,50),lf=(40,-10),lb=(-5,-40),feet=(80,60))]),
      ('SOLDIER','soldier',[dict(af=(50,120),hf='grip',ab=(-20,20)),dict(lean=8,af=(135,150),hf='grip',ab=(-60,-120),lf=(35,5),lb=(-30,-40),feet=(80,50)),dict(nod=20,lean=6,af=(20,60),hf='grip',ab=(-10,10)),dict(af=(150,165),ab=(-40,40),hf='point',nod=-12)]),
      ('WIDOW','widow',[dict(af=(40,130),ab=(30,110)),dict(af=(60,165),ab=(45,150),lean=10,nod=22,sad=1),dict(af=(130,165),ab=(-130,-165),lean=-4,sad=1),dict(af=(70,80),ab=(-20,10))])]
    x0=[60,1480]; 
    for i,(n,k,ps) in enumerate(rows):
        ox=x0[i%2]; gy=690 if i<2 else 1400; cl.text(ox+20,gy-625,n,h=50,cols=('ink','terra'))
        for j,p in enumerate(ps):
            r=Folk(CAST[k]).draw(cl,ox+160+j*320,gy,p,S=4.5)
            if k=='soldier':
                if j==0: spear(cl,r['hf'],205,190)
                if j==1: spear(cl,r['hf'],190,170,80)
                if j==2: shield(cl,r['hf'][0]+10,r['hf'][1]+30)
            if k=='messenger' and j==2: scroll(cl,r['hf'])
        cl.line([(ox,gy+4),(ox+400,gy-2),(ox+800,gy+5),(ox+1290,gy)],'olive',4)
    cl.save('cast.png')
