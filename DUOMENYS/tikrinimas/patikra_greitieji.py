"""Sulygina programos tools/raundas.mjs su SG1 etalonu. Paleisti: python3 -I nėra būtina – failas vadovo."""
import json,subprocess,sys,math
from sg1 import *
root=sys.argv[1];N=int(sys.argv[2]) if len(sys.argv)>2 else 2000
T=json.load(open(__file__.rsplit("/",2)[0]+"/lenteles-greitieji.json"))
def run(g,par):
    r=subprocess.run(["node","tools/raundas.mjs","--partija",g,json.dumps(par,ensure_ascii=False),"--nuo","0","--kiek",str(N)],cwd=root,capture_output=True,text=True)
    if r.returncode:print("KLAIDA",g,r.stderr[:400]);return None
    return[json.loads(l) for l in r.stdout.splitlines() if l.strip()]
if __name__=="__main__":
    ss=hashlib.sha256(b"vadovo-patikra").hexdigest();cs="ąžuolas-Ž";b=dict(serverSeed=ss,clientSeed=cs)
    for g,par in(("dice",dict(target=49.5,over=False)),("limbo",dict(target=2)),("crash",dict(target=2)),("mines",dict(mines=3,picks=[0,1,2])),("plinko",dict(rows=16,risk="high")),("hilo",dict()),("keno",dict(picks=[1,2,3,4,5],risk="medium")),("wheel",dict(segments=50,risk="medium"))):
        o=run(g,{**b,**par})
        if o:print(g,len(o),json.dumps(o[0],ensure_ascii=False)[:300])
