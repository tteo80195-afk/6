import json,random
from pokeris_etalonas import *
B=["2c","7d","9h","Js","3d"]
def H(*x):return[s.split() for s in x]
C=[]
def add(id,desc,**h):
    h.setdefault("button",0);h.setdefault("sb",50);h.setdefault("bb",100);h.setdefault("board",B);h.setdefault("holes",H("As Ah","Ks Kh","Qs Qh","Ts Th","8s 8h","6s 6h")[:len(h["stacks"])])
    try:r=dict(expect=play(h))
    except Klaida as e:r=dict(expectError=str(e))
    C.append(dict(id=id,desc=desc,hand=h,**r))
add("K01","Trys all-in skirtingais stekais: pagrindinis ir šoninis bankas, perteklius grąžinamas",stacks=[8000,1000,3000],holes=H("Qs Qh","As Ah","Ks Kh"),actions=[[0,"raiseTo",8000],[1,"call"],[2,"call"]])
add("K01b","Tas pats, bet trečias tik atsako",stacks=[1000,3000,8000],actions=[[0,"raiseTo",1000],[1,"raiseTo",3000],[2,"call"]])
add("K02","Keturi all-in, trys šoniniai bankai",stacks=[500,1200,2500,9000],actions=[[3,"raiseTo",9000],[0,"call"],[1,"call"],[2,"call"]])
add("K03","Nepilnas all-in neatidaro lažybų jau veikusiam: 0 pakelia iki 300, 1 all-in 420 (+120 < 200), 0 bando kelti",stacks=[5000,420,5000],actions=[[0,"raiseTo",300],[1,"raiseTo",420],[2,"call"],[0,"raiseTo",900]])
add("K03b","Po K03 atsakymas leidžiamas, minRaiseTo žaidėjui 0 turi būti null",stacks=[5000,420,5000],actions=[[0,"raiseTo",300],[1,"raiseTo",420],[2,"call"],[0,"call"],[2,"check"],[0,"check"],[2,"check"],[0,"check"],[2,"check"],[0,"check"]])
add("K04","Dar neveikęs žaidėjas po nepilno all-in gali kelti; min. = 420+200=620",stacks=[5000,420,5000],actions=[[0,"raiseTo",300],[1,"raiseTo",420],[2,"raiseTo",620],[0,"fold"]])
add("K04b","Neveikęs žaidėjas kelia per mažai (619)",stacks=[5000,420,5000],actions=[[0,"raiseTo",300],[1,"raiseTo",420],[2,"raiseTo",619]])
add("K05","Po 3 pakėlimo iki 500 vietos 2 all-in 520 (+20) nieko neatidaro: 3 gali tik atsakyti arba mesti",stacks=[5000,400,520,5000],button=3,holes=H("As Ah","Ks Kh","Qs Qh","Ts Th"),sb=50,actions=[[2,"raiseTo",300],[3,"raiseTo",500],[0,"fold"],[1,"call"],[2,"raiseTo",520],[3,"call"]])
add("K05b","Kaupiamasis atidarymas: 3 pakelia iki 300; 0 all-in 400; 1 all-in 520; 2 atsako; 3 mato +220 ≥ 200 ir gali kelti iki 720",stacks=[400,520,5000,5000],button=3+0,holes=H("As Ah","Ks Kh","Qs Qh","Ts Th"),actions=[[2,"call"],[3,"raiseTo",300],[0,"raiseTo",400],[1,"raiseTo",520],[2,"call"],[3,"raiseTo",720],[2,"fold"]])
add("K06","Min. raise = paskutinis PILNAS pakėlimas: 100→300→700, kitas min. 1100",stacks=[5000]*4,actions=[[3,"raiseTo",300],[0,"raiseTo",700],[1,"fold"],[2,"raiseTo",1100],[3,"fold"],[0,"fold"]])
add("K06b","1099 neleistina",stacks=[5000]*4,actions=[[3,"raiseTo",300],[0,"raiseTo",700],[1,"fold"],[2,"raiseTo",1099]])
add("K07","Dviese: mygtukas = mažasis blindas, prieš flopą veikia pirmas, po flopo – antras",stacks=[1000,1000],actions=[[0,"call"],[1,"check"],[1,"raiseTo",100],[0,"call"],[1,"check"],[0,"check"],[1,"check"],[0,"check"]])
add("K08","Didysis blindas turi pasirinkimą po visų call",stacks=[1000]*3,actions=[[0,"call"],[1,"call"],[2,"raiseTo",300],[0,"fold"],[1,"fold"]])
add("K09","Nelyginis žetonas pirmam laimėtojui į kairę nuo mygtuko",stacks=[1000]*3,sb=25,bb=51,holes=H("As Kd","Ah Kc","Qs Qh"),board=["Ac","7d","9h","Ks","3d"],actions=[[0,"call"],[1,"call"],[2,"check"]]+[[1,"check"],[2,"check"],[0,"check"]]*3)
add("K10","Nelyginiai žetonai kiekviename banke atskirai",stacks=[333,777,1000,1000],sb=5,bb=10,holes=H("As Kd","Ah Kc","Ad Kh","2h 4h"),board=["Ac","7d","9h","Ks","3d"],actions=[[3,"raiseTo",1000],[0,"call"],[1,"call"],[2,"call"]])
add("K11","Lenta geriausia: dalinasi visi",stacks=[1000]*3,holes=H("2c 3d","2h 3s","4c 5d"),board=["Ts","Js","Qs","Ks","As"],actions=[[0,"raiseTo",1000],[1,"call"],[2,"call"]])
add("K12","Trumpas didysis blindas all-in 60: atsakyti reikia pilnų 100",stacks=[1000,1000,60],holes=H("Ks Kh","Qs Qh","As Ah"),actions=[[0,"call"],[1,"call"],[1,"check"],[0,"check"],[1,"check"],[0,"check"],[1,"check"],[0,"check"]])
add("K13","Visi numeta: didysis blindas pasiima, neatsakyta dalis grąžinama",stacks=[1000]*3,actions=[[0,"fold"],[1,"fold"]])
add("K14","Numetusio žaidėjo žetonai lieka banke, jis nelaimi",stacks=[1000,3000,3000],holes=H("Ks Kh","Qs Qh","As Ah"),actions=[[0,"raiseTo",1000],[1,"call"],[2,"call"],[1,"check"],[2,"raiseTo",500],[1,"fold"]])
add("K15","Ante ir trumpas stekas: ante 25, 0 turi 20",stacks=[20,1000,1000],ante=25,holes=H("As Ah","Ks Kh","Qs Qh"),actions=[[1,"call"],[2,"check"]]+[[1,"check"],[2,"check"]]*3)
add("K16","Ratukas A-5 yra mažiausia eilė: pralaimi 2–6",stacks=[1000,1000],holes=H("As Kd","6c 6d"),board=["2c","3d","4h","5s","Kc"],actions=[[0,"raiseTo",1000],[1,"call"]])
add("K17","Dvi trijulės: pilnas namas iš didesnės trijulės",stacks=[1000,1000],holes=H("Ks Kh","9s 9d"),board=["Kc","9h","2c","2d","5s"],actions=[[0,"raiseTo",1000],[1,"call"]])
add("K18","Trumpas all-in statymas po flopo (40<100): jau „check“ davęs negali kelti",stacks=[140,1000,1000],holes=H("As Ah","Ks Kh","Qs Qh"),actions=[[0,"call"],[1,"call"],[2,"check"],[1,"check"],[2,"check"],[0,"raiseTo",40],[1,"raiseTo",300]])
add("K19","Check, kai yra statymas – klaida",stacks=[1000]*3,actions=[[0,"check"]])
add("K20","Veiksmas ne savo eile – klaida",stacks=[1000]*3,actions=[[1,"call"]])
add("K21","Vienas all-in, kitas atsakė: daugiau veiksmų nėra, lenta išdalinama",stacks=[1000,5000],actions=[[0,"raiseTo",1000],[1,"call"]])
add("K22","Kelti, kai visi likę priešininkai jau all-in, negalima (tik atsakyti arba mesti)",stacks=[1000,5000],actions=[[0,"raiseTo",1000],[1,"raiseTo",3000]])
for c in C:print(c["id"],c["desc"],"\n   ",c.get("expectError") or {k:v for k,v in c["expect"].items() if k!="decisions"},[d["minRaiseTo"] for d in c["expect"]["decisions"]] if "expect" in c else"")
json.dump(C,open("../pokerio-atvejai.json","w"),ensure_ascii=False,indent=0)
random.seed(6);D=[r+s for r in R for s in"cdhs"]
with open("../pokerio-rankos.tsv","w") as f:
    f.write("A_kortos\tB_kortos\tlenta\tA_kategorija\tB_kategorija\tlaimi(1=A,0=lygu,-1=B)\n")
    for _ in range(6000):
        c=random.sample(D,9);a=ev7(c[:2]+c[4:]);b=ev7(c[2:4]+c[4:]);f.write("\t".join([" ".join(c[:2])," ".join(c[2:4])," ".join(c[4:]),str(a[0]),str(b[0]),str((a>b)-(a<b))])+"\n")
