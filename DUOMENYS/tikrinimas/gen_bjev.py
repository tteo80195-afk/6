import json,subprocess
from concurrent.futures import ThreadPoolExecutor as T
C=[(10,6,10),(10,6,9),(10,6,7),(10,2,3),(10,2,4),(10,3,2),(10,5,10),(6,5,1),(6,5,10),(6,4,9),(6,4,10),(5,4,2),(5,4,3),(1,7,9),(1,7,2),(1,7,3),(1,7,1),(1,6,2),(1,6,3),(1,4,4),(1,2,5),(1,2,4),(8,8,10),(8,8,1),(9,9,7),(9,9,9),(9,9,2),(4,4,5),(4,4,4),(6,6,6),(6,6,7),(7,7,7),(7,7,8),(2,2,7),(2,2,8),(3,3,2),(1,1,1),(10,10,6),(5,5,9),(10,7,1)]
r=list(T(2).map(lambda c:json.loads(subprocess.run(["/tmp/bjev",*map(str,c),"4000000","9"],capture_output=True,text=True).stdout),C))
json.dump([dict(kortos=c[:2],dalytojas=c[2],ev=e,geriausias=max(e,key=e.get)) for c,e in zip(C,r)],open("../blackjack-ev.json","w"),ensure_ascii=False,indent=0)
for c,e in zip(C,r):print(c,max(e,key=e.get),e)
