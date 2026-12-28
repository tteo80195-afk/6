"""SG1 nepriklausomas etalonas (vadovo). Naudojamas tik tikrinimui."""
import hmac,hashlib,math
def commit(s): return hashlib.sha256(s.encode()).hexdigest()
def floats(ss,cs,nonce,n):
    out=[];b=0
    while len(out)<n:
        d=hmac.new(ss.encode(),f"{cs}:{nonce}:{b}".encode("utf-8"),hashlib.sha256).digest()
        for i in range(0,32,8):
            hi=int.from_bytes(d[i:i+4],"big");lo=int.from_bytes(d[i+4:i+8],"big")
            out.append(((hi>>5)*67108864+(lo>>6))/2**53)
        b+=1
    return out[:n]
def pick(ss,cs,nonce,n,m):
    a=list(range(n));u=floats(ss,cs,nonce,m)
    for i in range(m):
        j=i+math.floor(u[i]*(n-i));a[i],a[j]=a[j],a[i]
    return a[:m]
def dice(*k): return math.floor(floats(*k,1)[0]*10000)/100
def limbo(*k): return min(1e6,max(1,math.floor(99/(1-floats(*k,1)[0]))/100))
def plinko(ss,cs,n,rows): return sum(u>=.5 for u in floats(ss,cs,n,rows))
def hilo(ss,cs,n,cnt): return [math.floor(u*52) for u in floats(ss,cs,n,cnt)]
