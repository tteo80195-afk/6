# Tikslus bakaros skirstinys: 8 kaladės, pilna enumeracija be grąžinimo
from fractions import Fraction as F
cnt=[128]+[32]*9  # vertė 0: 10,J,Q,K
N=416;R={'B':0,'P':0,'T':0}
def draws(c,k,w=1):
    pass
from itertools import product
c=cnt[:]
for a in range(10):
 wa=c[a];c[a]-=1
 for b in range(10):
  wb=wa*c[b];c[b]-=1
  for x in range(10):
   wx=wb*c[x];c[x]-=1
   for y in range(10):
    w=wx*c[y];c[y]-=1
    p=(a+b)%10;q=(x+y)%10
    if p>=8 or q>=8: R['P' if p>q else 'B' if q>p else 'T']+=w*412*411
    elif p>=6:
     if q<=5:
      for z in range(10): q2=(q+z)%10;R['P' if p>q2 else 'B' if q2>p else 'T']+=w*c[z]*411
     else: R['P' if p>q else 'B' if q>p else 'T']+=w*412*411
    else:
     for t in range(10):
      wt=w*c[t];c[t]-=1;p2=(p+t)%10
      dr=q<=2 or(q==3 and t!=8)or(q==4 and 2<=t<=7)or(q==5 and 4<=t<=7)or(q==6 and t in(6,7))
      if dr:
       for z in range(10): q2=(q+z)%10;R['P' if p2>q2 else 'B' if q2>p2 else 'T']+=wt*c[z]
      else: R['P' if p2>q else 'B' if q>p2 else 'T']+=wt*411
      c[t]+=1
    c[y]+=1
   c[x]+=1
  c[b]+=1
 c[a]+=1
T=sum(R.values());B,P,E=(R[k]/T for k in'BPT');assert T==416*415*414*413*412*411
print("bankininkas %.6f žaidėjas %.6f lygiosios %.6f"%(B,P,E))
print("RTP bank %.4f%% žaid %.4f%% lyg(8:1) %.4f%% lyg(9:1) %.4f%%"%(100*(1+.95*B-P),100*(1+P-B),900*E,1000*E))
