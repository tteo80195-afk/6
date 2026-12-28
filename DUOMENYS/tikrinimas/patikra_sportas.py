"""Rungtynių eiga iš SG1 (futbolas, tenisas, krepšinis) nepriklausomai + dažniai prieš tikslias tikimybes."""
import json,sys,subprocess,os
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from sg1 import *
from sportas import futbolas,tenisas
root,N=sys.argv[1],int(sys.argv[2]);ss=hashlib.sha256(b"sportas-v").hexdigest();cs="lyga ž"
M=json.load(open(root+"/dist/matematika.json"))["lyga"]["poros"]
def U(n):
    b=0
    while True:
        d=hmac.new(ss.encode(),f"{cs}:{n}:{b}".encode(),hashlib.sha256).digest();b+=1
        for i in range(0,32,8):
            hi=int.from_bytes(d[i:i+4],"big");lo=int.from_bytes(d[i+4:i+8],"big");yield((hi>>5)*67108864+(lo>>6))/2**53
def run(m):return[json.loads(l) for l in subprocess.run(["node","tools/raundas.mjs","--partija","rungtynes",json.dumps(dict(serverSeed=ss,clientSeed=cs,m=m),ensure_ascii=False),"--nuo","0","--kiek",str(N)],cwd=root,capture_output=True,text=True).stdout.splitlines()]
def fut(m,n):
    u=U(n);g=[0,0]
    for s,l in((0,m["h"]),(1,m["a"])):
        t=0
        while True:
            t-=math.log(1-next(u))/l
            if t>=1:break
            g[s]+=1
    return g
def ten(m,n):
    u=U(n);S=[0,0];srv=0;first=None
    while max(S)<2:
        G=[0,0]
        while True:
            tb=G==[6,6];P=[0,0];need=7 if tb else 4;k=0
            while True:
                s=srv if not tb else(srv if((k+1)//2)%2==0 else 1-srv);k+=1
                w=0 if next(u)<(m["h"] if s==0 else 1-m["a"]) else 1;P[w]+=1
                if P[w]>=need and P[w]-P[1-w]>=2:break
            G[w]+=1;srv=1-srv
            if G[w]==7 or G[w]==6 and G[1-w]<=4:break
        S[w]+=1
        if first is None:first=w
    return S,first
def kre(m,n):
    u=U(n);s=[0,0]
    def att(w):
        x=next(u);k=0
        while k<3 and x>=w[k]:x-=w[k];k+=1
        return k
    for i in range(m["n"]):
        s[0]+=att(m["h"]);s[1]+=att(m["a"])
    reg=s[:]
    while s[0]==s[1]:
        for i in range(9):s[0]+=att(m["h"]);s[1]+=att(m["a"])
    return reg,int(s[1]>s[0])
m=M["f"]["Varpai–Kometos"];o=run(m);bad=sum([x["x"],x["y"]]!=fut(m,n) for n,x in enumerate(o));e=futbolas(m["h"],m["a"])
print("futbolas",len(o),"nesutapo",bad,"P(1) tikra %.4f dažnis %.4f"%(e["p1"],sum(x["x"]>x["y"] for x in o)/len(o)),"±%.4f"%(1.5/len(o)**.5))
k=list(M["t"])[3];m=M["t"][k];o=run(m);bad=sum(([x["x"],x["y"]],x["w"])!=ten(m,n) for n,x in enumerate(o));e=tenisas(m["h"],m["a"]);print("tenisas",k,len(o),"nesutapo",bad,"P(A) tikra %.4f dažnis %.4f"%(e["macas_A"],sum(x["x"]>x["y"] for x in o)/len(o)))
k=list(M["k"])[2];m=M["k"][k];o=run(m);bad=sum(([x["x"],x["y"]],x["w"])!=kre(m,n) for n,x in enumerate(o))
def dist(w,n):
    d=np.array([1.])
    for _ in range(n):d=np.convolve(d,w)
    return d
def pw(n):
    H,A=dist(m["h"],n),dist(m["a"],n);J=np.outer(H,A);i,j=np.indices(J.shape);return J[i>j].sum(),J[i==j].sum()
w,t=pw(m["n"]);w2,t2=pw(9);p=w+t*w2/(1-t2)
print("krepšinis",k,m,len(o),"nesutapo",bad,"P(1) tikra %.4f dažnis %.4f"%(p,sum(x["w"]==0 for x in o)/len(o)),"vid.",sum(x["x"] for x in o)/len(o),sum(x["y"] for x in o)/len(o))
