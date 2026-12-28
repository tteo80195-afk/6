"""Dvikovos pagal SG1 nepriklausomai; vietų lygybė; turnyro fondo suma."""
import json,sys,subprocess,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from sg1 import *
root,N=sys.argv[1],int(sys.argv[2]);ss=hashlib.sha256(b"s1|s2").hexdigest();cs="KAMB"
def U(n):
    b=0
    while True:
        for x in floats4(n,b):yield x
        b+=1
def floats4(n,b):
    d=hmac.new(ss.encode(),f"{cs}:{n}:{b}".encode(),hashlib.sha256).digest()
    return[((int.from_bytes(d[i:i+4],"big")>>5)*67108864+(int.from_bytes(d[i+4:i+8],"big")>>6))/2**53 for i in range(0,32,8)]
def run(g,p={}):return[json.loads(l) for l in subprocess.run(["node","tools/raundas.mjs","--partija",g,json.dumps(dict(serverSeed=ss,clientSeed=cs,**p)),"--nuo","0","--kiek",str(N)],cwd=root,capture_output=True,text=True).stdout.splitlines()]
def pk(u,n,m):
    a=list(range(n))
    for i in range(m):j=i+math.floor(next(u)*(n-i));a[i],a[j]=a[j],a[i]
    return a[:m]
def moneta(u):
    s=[0,0]
    while max(s)<3:s[math.floor(next(u)*2)]+=1
    return int(s[1]==3)
def kaul(u):
    while True:
        a=[1+math.floor(next(u)*6) for _ in range(4)]
        if a[0]+a[1]!=a[2]+a[3]:return int(a[0]+a[1]<a[2]+a[3])
def kort(u):
    d=pk(u,52,20);v=lambda c:13 if c%13==0 else c%13
    for k in range(10):
        a,b=v(d[2*k]),v(d[2*k+1])
        if a!=b:return int(a<b)
    return -1
R=[[0,1,2,3,4,5,6,7,8,9],[24,23,22,21,20,19,18,17,16,15]]
def minos(u):
    b=set(pk(u,25,5));g=[next((k for k,t in enumerate(r) if t in b),10) for r in R];return -1 if g[0]==g[1] else int(g[0]<g[1])
ST=[100,250,50,600]
def kat(u):
    t=math.floor(next(u)*1000);k=0
    while t>=ST[k]:t-=ST[k];k+=1
    return k
def lenk(u):
    pos=[0]*5;run=list(range(5))
    while True:
        for i in run:pos[i]+=1+math.floor(next(u)*6)
        m=max(pos[i] for i in run)
        if m>=40:
            run=[i for i in run if pos[i]==m]
            if len(run)==1:return run[0]
for g,f,p in(("dv-moneta",moneta,{}),("dv-kauliukai",kaul,{}),("dv-kortos",kort,{}),("dv-minos",minos,dict(routes=R)),("dv-katilas",kat,dict(stakes=ST)),("dv-lenktynes",lenk,dict(n=5))):
    o=run(g,p);bad=sum(x["win"]!=f(U(n)) for n,x in enumerate(o));c={}
    for x in o:c[x["win"]]=c.get(x["win"],0)+1
    print(g,len(o),"nesutapo",bad,{k:round(v/len(o),4) for k,v in sorted(c.items())},"±%.4f"%(1.5/len(o)**.5))
