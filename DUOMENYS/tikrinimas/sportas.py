"""Nepriklausomas sporto etalonas: tikslios tikimybės (be simuliacijos)."""
from math import exp,factorial
from functools import lru_cache
import json
def po(l,k):return exp(-l)*l**k/factorial(k)
def futbolas(lh,la,h0=0,a0=0,liko=1.0):
    lh*=liko;la*=liko;r=dict(p1=0,x=0,p2=0,virs25=0,abi=0,h_1=0,a_1=0)
    for i in range(25):
        for j in range(25):
            p=po(lh,i)*po(la,j);h=h0+i;a=a0+j
            r["p1"]+=p*(h>a);r["x"]+=p*(h==a);r["p2"]+=p*(h<a);r["virs25"]+=p*(h+a>2.5);r["abi"]+=p*(h>0 and a>0);r["h_1"]+=p*(h-a>1.5);r["a_1"]+=p*(a-h>1.5)
    return {k:round(v,6) for k,v in r.items()}
def geimas(p):
    q=1-p;return p**4*(1+4*q+10*q*q)+20*p**3*q**3*p*p/(p*p+q*q)
def tenisas(pa,pb,geriausias=3):
    """pa – A taško tikimybė savo padavimu, pb – B. Setas iki 6, 6:6 pratęsimas iki 7 (2 taškų skirtumas); pradeda A, padavimas seka per visą mačą."""
    ga,gb=geimas(pa),geimas(pb)
    def tie(first):
        @lru_cache(None)
        def t(a,b):
            if a>=7 and a-b>=2:return 1.
            if b>=7 and b-a>=2:return 0.
            if a==b and a>=6:
                w=pa*(1-pb);l=(1-pa)*pb;return w/(w+l)
            n=a+b;s=first if((n+1)//2)%2==0 else 1-first
            p=pa if s==0 else 1-pb
            return p*t(a+1,b)+(1-p)*t(a,b+1)
        return t(0,0)
    @lru_cache(None)
    def setas(a,b,s): # -> dict (laimi A?, kas paduoda kitą setą): p
        if a==6 and b<=4 or a==7:return((1,s,1.),)
        if b==6 and a<=4 or b==7:return((0,s,1.),)
        if a==b==6:
            t=tie(s);return((1,1-s,t),(0,1-s,1-t))
        p=ga if s==0 else 1-gb;d={}
        for w,q in((1,p),(0,1-p)):
            for x,y,z in setas(a+w,b+1-w,1-s):d[x,y]=d.get((x,y),0)+q*z
        return tuple((x,y,z) for(x,y),z in d.items())
    need=geriausias//2+1
    @lru_cache(None)
    def m(a,b,s):
        if a==need:return 1.
        if b==need:return 0.
        return sum(z*m(a+x,b+1-x,y) for x,y,z in setas(0,0,s))
    return dict(geimas_A=round(ga,6),geimas_B=round(gb,6),setas_A=round(sum(z for x,_,z in setas(0,0,0) if x),6),macas_A=round(m(0,0,0),6))
if __name__=="__main__":
    out=dict(futbolas=[dict(lh=a,la=b,h0=c,a0=d,liko=e,**futbolas(a,b,c,d,e)) for a,b,c,d,e in((1.55,1.10,0,0,1),(1.0,1.0,0,0,1),(2.4,.7,0,0,1),(1.55,1.10,1,0,.5),(1.55,1.10,0,2,.2))],
      tenisas=[dict(pa=a,pb=b,**tenisas(a,b)) for a,b in((.62,.62),(.65,.60),(.70,.58),(.55,.66))])
    json.dump(out,open("../sporto-vektoriai.json","w"),indent=1);print(json.dumps(out))
