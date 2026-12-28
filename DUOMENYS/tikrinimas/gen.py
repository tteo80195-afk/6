import json,math
from math import comb
from sg1 import *
S=["%064x"%0, hashlib.sha256(b"projektas-6-vektorius-1").hexdigest(), hashlib.sha256(b"projektas-6-vektorius-2").hexdigest()]
C=["klientas","ąžuolas-ėžys","0"]
v=[]
for s,c in zip(S,C):
  for n in (0,1,7,1000):
    k=(s,c,n)
    v.append(dict(serverSeed=s,commit=commit(s),clientSeed=c,nonce=n,floats=[repr(x) for x in floats(*k,6)],dice=dice(*k),limbo_crash=limbo(*k),
      mines_3=pick(*k,25,3),mines_24=pick(*k,25,24),plinko_bin={r:plinko(*k,r) for r in(8,12,16)},hilo_cards=hilo(*k,5),keno_draw=[x+1 for x in pick(*k,40,10)],wheel_index={z:math.floor(floats(*k,1)[0]*z) for z in(10,30,50)},shuffle52=pick(*k,52,52)))
json.dump(v,open("../sg1-vektoriai.json","w"),ensure_ascii=False,indent=1)
def nice(x):
    if x>=100: return float(round(x))
    if x>=10: return round(x*2)/2
    return round(x,1)
T={"plinko":{},"keno":{}}
for r in(8,12,16):
  P=[comb(r,k)/2**r for k in range(r+1)]
  for risk,a in(("low",.30),("medium",.55),("high",.80)):
    z=.99/sum(p**(1-a) for p in P); m=[nice(z*p**-a) for p in P]
    # derinam centrą (centras ir du kaimynai) 0.01 tikslumu
    c=r//2; best=None
    for d in range(1,int(m[c-1]*100)+30):
      x=d/100; rest=sum(P[i]*m[i] for i in range(r+1) if abs(i-c)>1)
      y=round((.99-rest-2*P[c-1]*x)/P[c],2)
      if 0<=y<=x:
        e=rest+2*P[c-1]*x+P[c]*y
        sc=(abs(e-.99)>5e-5, abs(x-m[c-1])+abs(y-m[c]))
        if best is None or sc<best[0]: best=(sc,x,y,e)
    _,x,y,e=best; m[c-1]=m[c+1]=x;m[c]=y
    assert all(m[i]>=m[i+1] for i in range(c)),(r,risk,m)
    T["plinko"][f"{r}_{risk}"]=dict(mult=m,rtp=round(sum(p*q for p,q in zip(P,m)),6))
for k in range(1,11):
  P=[comb(10,h)*comb(30,k-h)/comb(40,k) for h in range(k+1)]
  for risk,a,mn in(("low",.45,1 if k<4 else 2),("medium",.65,1 if k<3 else 2 if k<6 else 3),("high",.82,1 if k<2 else 2 if k<5 else 3 if k<8 else 4)):
    hs=range(mn,k+1); z=.99/sum(P[h]**(1-a) for h in hs)
    m=[0]*(k+1)
    for h in hs: m[h]=min(10000.,nice(max(z*P[h]**-a,1 if risk=="low" else 0)))
    # paskutinį derinimą daro dažniausias laimintis langelis
    rest=sum(P[h]*m[h] for h in hs if h!=mn); m[mn]=math.floor((.99-rest)/P[mn]*100+.5)/100
    if k>mn: 
      h=mn+1; rest=sum(P[i]*m[i] for i in hs if i!=h); m[h]=round((.99-rest)/P[h],2)
    T["keno"][f"{k}_{risk}"]=dict(mult=m,rtp=round(sum(p*q for p,q in zip(P,m)),6))
T["wheel"]={"10_low":[[1.35,2],[1.2,6],[0,2]],"10_medium":[[1.8,3],[1.5,3],[0,4]],"10_high":[[9.9,1],[0,9]],
"30_low":[[1.35,6],[1.2,18],[0,6]],"30_medium":[[5.2,1],[3,1],[2,4],[1.5,9],[0,15]],"30_high":[[29.7,1],[0,29]],
"50_low":[[1.35,10],[1.2,30],[0,10]],"50_medium":[[7,1],[3,2],[2,7],[1.5,15],[0,25]],"50_high":[[49.5,1],[0,49]]}
for k,w in T["wheel"].items():
  n=int(k.split("_")[0]); assert sum(c for _,c in w)==n and abs(sum(a*c for a,c in w)/n-.99)<1e-9,k
json.dump(T,open("../lenteles-greitieji.json","w"),indent=1)
for g in("plinko","keno"):
  for k,x in T[g].items(): print(g,k,x["rtp"],x["mult"])
