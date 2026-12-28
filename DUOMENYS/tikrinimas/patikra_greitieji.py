"""Sulygina programos tools/raundas.mjs su SG1 etalonu. python3 patikra_greitieji.py <programos aplankas> [N]"""
import json,subprocess,sys,math,os
from math import comb
from decimal import Decimal as D
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from sg1 import *
root=sys.argv[1];N=int(sys.argv[2]) if len(sys.argv)>2 else 10000
T=json.load(open(os.path.dirname(os.path.abspath(__file__))+"/../lenteles-greitieji.json"))
ss=hashlib.sha256(b"vadovo-patikra-"+(sys.argv[3].encode() if len(sys.argv)>3 else b"1")).hexdigest();cs="ąžuolas-Ž 2"
def run(g,par):
    r=subprocess.run(["node","tools/raundas.mjs","--partija",g,json.dumps(dict(serverSeed=ss,clientSeed=cs,**par),ensure_ascii=False),"--nuo","0","--kiek",str(N)],cwd=root,capture_output=True,text=True)
    if r.returncode:print("KLAIDA",g,r.stderr[:300]);return []
    return[json.loads(l) for l in r.stdout.splitlines() if l.strip()]
f4=lambda n,d:(n*10000//d)/10000  # tiksliai sveikaisiais
def chk(g,par,f):
    o=run(g,par);bad=0;first=None
    for n,x in enumerate(o):
        e=f(n)
        if any(x.get(k)!=v for k,v in e.items()):
            bad+=1;first=first or(n,e,{k:x.get(k) for k in e})
    print(("OK   " if o and not bad and len(o)==N else "BLOGAI"),g,json.dumps(par),len(o),"nesutapo",bad,first or"");return o
def dc(t,over):
    def f(n):
        r=dice(ss,cs,n);w=r>=t if over else r<t;c=round((100-t if over else t)*100)
        return dict(roll=r,win=w,multiplier=f4(9900,c) if w else 0)
    return f
for t,o in((49.5,False),(50.5,True),(1,False),(98,False),(2.37,True)):chk("dice",dict(target=t,over=o),dc(t,o))
for g in("limbo","crash"):
  for t in(1.01,2,57.29,1000):chk(g,dict(target=t),lambda n:(lambda x:dict(result=x,win=x>=t,multiplier=t if x>=t else 0))(limbo(ss,cs,n)))
for m,p in((3,[0,1,2]),(1,[24]),(24,[7]),(10,[1,5,9,13]),(5,list(range(12)))):
  def f(n):
    b=pick(ss,cs,n,25,m);w=not set(b)&set(p);k=len(p);return dict(bombs=b,win=w,multiplier=f4(99*comb(25,k),100*comb(25-m,k)) if w else 0)
  chk("mines",dict(mines=m,picks=p),f)
for k,v in T["plinko"].items():
  r,rk=k.split("_");r=int(r);chk("plinko",dict(rows=r,risk=rk),lambda n:(lambda b:dict(bin=b,multiplier=v["mult"][b]))(plinko(ss,cs,n,r)))
for k,v in T["keno"].items():
  c,rk=k.split("_");p=[3,40,17,22,5,1,33,12,28,9][:int(c)]
  chk("keno",dict(picks=p,risk=rk),lambda n:(lambda d:dict(draw=d,hits=len(set(d)&set(p)),multiplier=v["mult"][len(set(d)&set(p))]))([x+1 for x in pick(ss,cs,n,40,10)]))
for z in(10,30,50):
  for rk in("low","medium","high"):
    o=run("wheel",dict(segments=z,risk=rk));bad=sum(x["index"]!=math.floor(floats(ss,cs,n,1)[0]*z) for n,x in enumerate(o))
    seg={x["index"]:x["multiplier"] for x in o};want=sorted(m for m,c in T["wheel"][f"{z}_{rk}"] for _ in range(c))
    print("OK   " if not bad and sorted(seg.values())==want else "BLOGAI","wheel",z,rk,bad)
o=run("hilo",dict(count=20));print("hilo nesutapo",sum(x["cards"]!=hilo(ss,cs,n,20) for n,x in enumerate(o)),o[0] if o else "")
o=run("rulete",dict(bets={"n17":1,"red":1}));print("rulete nesutapo",sum(x["number"]!=math.floor(floats(ss,cs,n,1)[0]*37) for n,x in enumerate(o)),o[0])
# bakara
def bk(n):
    c=pick(ss,cs,n,416,6);v=lambda x:(lambda r:0 if r>=9 else r+1)(x%13)
    P,B=[c[0],c[2]],[c[1],c[3]];i=4;s=lambda h:sum(map(v,h))%10
    if s(P)<8 and s(B)<8:
        t=None
        if s(P)<=5:P.append(c[i]);t=v(c[i]);i+=1
        q=s(B)
        if(q<=5 if t is None else q<=2 or q==3 and t!=8 or q==4 and 2<=t<=7 or q==5 and 4<=t<=7 or q==6 and t in(6,7)):B.append(c[i])
    return P,B,s(P),s(B)
o=run("bakara",dict(bets={"player":1,"banker":1,"tie":1}));bad=0
for n,x in enumerate(o):
    P,B,p,b=bk(n);w="player" if p>b else "banker" if b>p else "tie";m={"player":2,"banker":1.95,"tie":11}[w]/3
    if x["playerTotal"]!=p or x["bankerTotal"]!=b or x["winner"]!=w or abs(x["multiplier"]-m)>1e-4:bad+=1;first=(n,x,P,B,p,b)
print("bakara nesutapo",bad,first if bad else "",o[0])
