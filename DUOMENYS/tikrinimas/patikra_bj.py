"""Blackjack: nepriklausomas Python žaidėjas ta pačia SG1 kalade ir bazine strategija; palygina kortas, dalytoją ir grynąjį rezultatą."""
import json,sys,subprocess,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from sg1 import *
root,N=sys.argv[1],int(sys.argv[2]);ss=hashlib.sha256(b"bj-vadovas").hexdigest();cs="bj ž"
v=lambda c:(lambda r:11 if r==0 else 10 if r>=9 else r+1)(c%13)
def tot(h):
    t=sum(map(v,h));a=sum(c%13==0 for c in h)
    while t>21 and a:t-=10;a-=1
    return t,a>0
def act(h,u,ns):
    a,b=v(h[0]),v(h[1]) if len(h)>1 else 0;t,soft=tot(h);two=len(h)==2
    if two and a==b and ns<4 and not(a==11 and ns>1):
        if a in(11,8) or a in(2,3,7) and u<=7 or a==4 and u in(5,6) or a==6 and u<=6 or a==9 and(u<=6 or u in(8,9)):return"P"
    if soft:
        if t>=19:return"S"
        d=(t in(17,18) and 3<=u<=6) or (t in(15,16) and 4<=u<=6) or (t in(13,14) and u in(5,6))
        if d and two:return"D"
        return("S" if u<=8 else"H") if t==18 else"H"
    if t>=17:return"S"
    if t>=13:return"S" if u<=6 else"H"
    if t==12:return"S" if 4<=u<=6 else"H"
    if two and(t==11 and u<=10 or t==10 and u<=9 or t==9 and 3<=u<=6):return"D"
    return"H"
def play(n):
    k=pick(ss,cs,n,312,312);k=[c%52 for c in k];i=4;P=[k[0],k[2]];D=[k[1],k[3]];u=v(D[0])
    pb,db=tot(P)[0]==21,tot(D)[0]==21
    if pb or db:return[P],D,0 if pb and db else 1.5 if pb else -1
    H=[P];B=[1];x=0
    while x<len(H):
        h=H[x]
        if len(h)==1:
            h.append(k[i]);i+=1
            if h[0]%13==0:x+=1;continue
        while True:
            if h[0]%13==0 and len(H)>1:break
            a=act(h,u,len(H))
            if a=="S":break
            if a=="P":
                H.insert(x+1,[h.pop()]);B.insert(x+1,1);h.append(k[i]);H[x+1].append(k[i+1]);i+=2  # abi rankos iškart gauna po kortą
                if h[0]%13==0:break
                continue
            h.append(k[i]);i+=1
            if a=="D":B[x]=2;break
            if tot(h)[0]>21:break
        x+=1
    if any(tot(h)[0]<=21 for h in H):
        while tot(D)[0]<17:D.append(k[i]);i+=1
    d=tot(D)[0];r=0
    for h,b in zip(H,B):
        t=tot(h)[0];r+=-b if t>21 or(d<=21 and t<d) else 0 if t==d else b
    return H,D,r
o=subprocess.run(["node","tools/raundas.mjs","--partija","blackjack",json.dumps(dict(serverSeed=ss,clientSeed=cs),ensure_ascii=False),"--nuo","0","--kiek",str(N)],cwd=root,capture_output=True,text=True).stdout.splitlines()
bad=0;sp=0
for n,l in enumerate(o):
    x=json.loads(l);H,D,r=play(n);sp+=len(H)>1
    if [[c%52 for c in h] for h in x["player"]]!=H or x["dealer"]!=D or abs(x["net"]-r)>1e-9:
        bad+=1
        if bad<4:print(n,x,H,D,r)
print("rankų",len(o),"nesutapo",bad,"su skaidymu",sp)
