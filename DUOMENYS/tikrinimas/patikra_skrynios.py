"""Skrynios: svoriai, RTP, traukimas pagal SG1, chi^2, dvikovų namų dalis."""
import json,sys,subprocess,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from sg1 import *
root=sys.argv[1];N=int(sys.argv[2]);m=json.load(open(root+"/dist/matematika.json"))["skrynios"]["skrynios"];ss=hashlib.sha256(b"skrynios-v").hexdigest();cs="ė"
def run(g,p,n):return[json.loads(l) for l in subprocess.run(["node","tools/raundas.mjs","--partija",g,json.dumps(dict(serverSeed=ss,clientSeed=cs,**p),ensure_ascii=False),"--nuo","0","--kiek",str(n)],cwd=root,capture_output=True,text=True).stdout.splitlines()]
for k,c in m.items():
    r=c["radiniai"];w=[x["svoris"] for x in r];rtp=sum(x["svoris"]*x["verte"] for x in r)/1e6/c["kaina"]
    o=run("skrynia",dict(chest=k),N);bad=0;cnt=[0]*len(r)
    for n,x in enumerate(o):
        z=math.floor(floats(ss,cs,n,1)[0]*1e6);i=0
        while z>=w[i]:z-=w[i];i+=1
        cnt[i]+=1
        if abs(x["multiplier"]-r[i]["verte"]/c["kaina"])>6e-5:bad+=1;ex=(x,r[i])
    chi=sum((a-N*q/1e6)**2/(N*q/1e6) for a,q in zip(cnt,w))
    print(k,"svoriai",sum(w),"RTP %.5f"%rtp,"rodo %.5f"%c["rtp"],"nesutapo",bad,"chi2 %.1f (l.l. %d)"%(chi,len(r)-1),ex if bad else "")
for n in(2,3,4):
  for mode in("most","least"):
    o=run("skryniu-dvikova",dict(chests=["pajuris","miskas","karunos"],n=n,mode=mode),20000)
    if n==2 and mode=="most":print(json.dumps(o[0],ensure_ascii=False)[:600])
    print(n,mode,"vid. daugiklis",sum(x["multiplier"] for x in o)/len(o))
