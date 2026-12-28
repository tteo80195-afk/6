import random,json,subprocess
from pokeris_etalonas import ev7,R
random.seed(12);D=[r+s for r in R for s in"cdhs"];ix={c:i for i,c in enumerate(D)};C=[(["As Ah","Kd Kc"],0),(["Ah Kh","Qs Qd"],0),(["7c 2d","As Ks"],0),(["Jh Th","2c 2s"],0)]
C=[(dict(holes=[h.split() for h in x],board=[])) for x,_ in C]
while len(C)<200:
    n=random.choice([2,2,2,3,4]);b=random.choice([0,3,3,4,5]);c=random.sample(D,2*n+b);C.append(dict(holes=[c[2*i:2*i+2] for i in range(n)],board=c[2*n:]))
o=subprocess.run(["/tmp/lyg"],input="\n".join(" ".join(map(str,[len(c["holes"]),len(c["board"])]+[ix[k] for h in c["holes"] for k in h]+[ix[k] for k in c["board"]])) for c in C),capture_output=True,text=True).stdout.splitlines()
for c,l in zip(C,o):c["equity"]=[float(x) for x in l.split()]
# riverio atvejai sutikrinami su lėtu Python vertintoju
for c in C:
    if len(c["board"])==5:
        v=[ev7(h+c["board"]) for h in c["holes"]];m=max(v);assert all(abs(e-(x==m)/v.count(m))<1e-6 for e,x in zip(c["equity"],v)),c
    if len(c["board"])==4:
        rest=[d for d in D if d not in c["board"] and all(d not in h for h in c["holes"])];s=[0]*len(c["holes"])
        for d in rest:
            v=[ev7(h+c["board"]+[d]) for h in c["holes"]];m=max(v)
            for i,x in enumerate(v):s[i]+=(x==m)/v.count(m)
        assert all(abs(a/len(rest)-e)<1e-5 for a,e in zip(s,c["equity"])),c
json.dump(C,open("../pokerio-lygybes.json","w"),indent=0);print(len(C),C[0]["equity"],C[1]["equity"],C[2]["equity"])
