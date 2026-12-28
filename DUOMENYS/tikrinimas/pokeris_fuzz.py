"""Atsitiktinės pokerio rankos (2–9 žaidėjai, trumpi stekai, ante, nelyginės sumos) per etaloną ir programą."""
import random,json,subprocess,sys,copy
from pokeris_etalonas import *
root,N,seed=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);OM="omaha" in sys.argv;random.seed(seed);D=[r+s for r in R for s in"cdhs"];C=[]
for k in range(N):
    n=random.randint(2,9);bb=random.choice([2,10,51,100]);K=4 if OM else 2;c=random.sample(D,K*n+5)
    h=dict(stacks=[random.choice([random.randint(1,2*bb),random.randint(bb,20*bb),random.randint(bb,120*bb)]) for _ in range(n)],button=random.randrange(n),sb=bb//2,bb=bb,ante=random.choice([0,0,0,max(1,bb//10)]),holes=[c[K*i:K*i+K] for i in range(n)],board=c[K*n:],actions=[],**(dict(variantas="omaha") if OM else {}))
    ag=random.random()*.5
    def pol(i,tc,can,cur,full,mx):
        x=random.random()
        if can and x<ag:
            lo=min(cur+full,mx);return("raiseTo",random.choice([lo,mx,random.randint(lo,mx),min(mx,random.randint(lo,lo+3*full))]))
        if tc<=0:return("check",)
        return("fold",) if x>.82 else("call",)
    e=play(h,pol);C.append(dict(id=k,hand=h,expect=e))
json.dump(C,open("/tmp/fz.json","w"))
o=json.loads(subprocess.run(["node","tools/pokeris.mjs","--failas","/tmp/fz.json"],cwd=root,capture_output=True,text=True).stdout)
b=0
for c,x in zip(C,o):
    d=[k for k in c["expect"] if x.get(k)!=c["expect"][k]]
    if d:
        b+=1
        if b<=3:print(json.dumps(c["hand"]),d,x.get("error"),[(x.get(k),c["expect"][k]) for k in d][:1])
print("atsitiktinių rankų",len(o),"nesutapo",b,"su ≥3 bankais",sum(len(c["expect"]["pots"])>2 for c in C))
