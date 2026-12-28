"""Nepriklausomas NLHE etalonas: rankų vertintojas ir vienos rankos variklis (tik tikrinimui)."""
from itertools import combinations
from collections import Counter
R="23456789TJQKA"
def ev5(c):
    r=sorted((R.index(x[0]) for x in c),reverse=True);n=Counter(r);o=sorted(n,key=lambda x:(-n[x],-x));s=sorted(n.values(),reverse=True)
    fl=len({x[1] for x in c})==1;st=None
    if len(n)==5:
        if r[0]-r[4]==4: st=r[0]
        elif r==[12,3,2,1,0]: st=3
    if fl and st is not None:return(8,st)
    if s==[4,1]:return(7,*o)
    if s==[3,2]:return(6,*o)
    if fl:return(5,*r)
    if st is not None:return(4,st)
    if s==[3,1,1]:return(3,*o)
    if s==[2,2,1]:return(2,*o)
    if s==[2,1,1,1]:return(1,*o)
    return(0,*r)
def ev7(c):return max(ev5(x) for x in combinations(c,5))
def evO(h,b):
    """Omaha: lygiai 2 savo ir 3 bendros."""
    return max(ev5(list(x)+list(y)) for x in combinations(h,2) for y in combinations(b,3))
class Klaida(Exception):pass
def play(h,policy=None):
    """policy(seat,toCall,can,cur,full,mx) -> veiksmas; naudojama atsitiktinėms rankoms kurti, veiksmai papildo h["actions"]."""
    st=[*h["stacks"]];n=len(st);btn=h["button"];sb,bb=h["sb"],h["bb"];ante=h.get("ante",0)
    put=[0]*n;fold=[False]*n;bet=[0]*n;log=[]
    def pay(i,x):
        x=min(x,st[i]);st[i]-=x;put[i]+=x;return x
    for i in range(n):pay(i,ante)
    s=btn if n==2 else(btn+1)%n;b=(s+1)%n
    bet[s]=pay(s,sb);bet[b]=pay(b,bb)
    oma=h.get("variantas")=="omaha";acts=iter(h["actions"]);street=0;cur=bb;full=bb;first=(b+1)%n
    alive=lambda:[i for i in range(n) if not fold[i]]
    while True:
        seen=[None]*n # statymo lygis paskutinio veiksmo metu
        i=first;todo=[(first+k)%n for k in range(n) if not fold[(first+k)%n] and st[(first+k)%n]>0]
        # vienas likęs su žetonais ir niekam neskolingas neveikia
        while todo:
            if len(alive())==1:break
            i=todo.pop(0)
            if fold[i] or st[i]==0:continue
            others=[j for j in alive() if j!=i and st[j]>0]
            if not others and bet[i]>=max(bet[j] for j in alive() if j!=i):continue
            can=(seen[i] is None or cur-seen[i]>=full) and bool(others) and st[i]>cur-bet[i]
            mx=bet[i]+st[i]
            if oma:mx=min(mx,max(cur+(sum(put)+cur-bet[i]),0))  # banko limitas: bankas po atsakymo
            mn=min(cur+full,mx) if can else None
            if policy:
                a=[i,*policy(i,min(cur-bet[i],st[i]),can,cur,full,mx)];h["actions"].append(a)
            else:a=next(acts,None)
            if a is None:raise Klaida("trūksta veiksmo, eilė vietos %d"%i)
            if a[0]!=i:raise Klaida("ne ta eilė: laukta %d"%i)
            log.append(dict(seat=i,toCall=min(cur-bet[i],st[i]),minRaiseTo=mn,maxRaiseTo=mx if can else None))
            k=a[1]
            if k=="fold":fold[i]=True
            elif k=="check":
                if cur>bet[i]:raise Klaida("negalima check")
            elif k=="call":
                if cur<=bet[i]:raise Klaida("nėra ko atsakyti")
                bet[i]+=pay(i,cur-bet[i])
            elif k=="raiseTo":
                x=a[2]
                if not can or x>mx or x<=cur or(x<cur+full and x!=mx):raise Klaida("neleistinas pakėlimas")
                pay(i,x-bet[i]);bet[i]=x
                if x-cur>=full:full=x-cur
                cur=x
                todo=[(i+k)%n for k in range(1,n) if not fold[(i+k)%n] and st[(i+k)%n]>0]
            else:raise Klaida("nežinomas veiksmas")
            seen[i]=cur
        if len(alive())==1 or street==3:break
        street+=1;bet=[0]*n;cur=0;full=bb;first=(btn+1)%n
    if not policy and next(acts,None) is not None:raise Klaida("per daug veiksmų")
    # neatsakyta dalis grąžinama
    ref=[0]*n;m=sorted(put,reverse=True)
    if m[0]>m[1]:
        i=put.index(m[0]);ref[i]=m[0]-m[1];put[i]-=ref[i];st[i]+=ref[i]
    lv=sorted({put[i] for i in alive() if put[i]>0});pots=[];pr=0
    for l in lv:
        amt=sum(min(p,l)-min(p,pr) for p in put);el=[i for i in alive() if put[i]>=l]
        if amt:pots.append([amt,el])
        pr=l
    extra=sum(max(0,p-pr) for p in put)
    if extra:pots[-1][0]+=extra
    win=[0]*n
    for amt,el in pots:
        if len(el)==1:w=el
        else:
            v={i:(evO(h["holes"][i],h["board"]) if oma else ev7(h["holes"][i]+h["board"])) for i in el};t=max(v.values());w=[i for i in el if v[i]==t]
        w=sorted(w,key=lambda i:(i-btn-1)%n);q,r=divmod(amt,len(w))
        for k,i in enumerate(w):win[i]+=q+(k<r)
    st=[a+b for a,b in zip(st,win)];assert sum(st)==sum(h["stacks"])
    return dict(pots=[dict(amount=a,eligible=e) for a,e in pots],refund=ref,win=win,stacks=st,decisions=log)
