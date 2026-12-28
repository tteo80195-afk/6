src=open("/home/claude/play1.py").read().split("with sync_playwright()")[0].replace("s1p","s4p");exec(src)
import re,random,sys
random.seed(int(sys.argv[1]));SEC=float(sys.argv[2]);P=["index","blyksnis","stalas","skrynios","bugnai","aksomas","lyga","dvikova"]
with sync_playwright() as p:
    b=p.chromium.launch(args=["--js-flags=--expose-gc","--enable-precise-memory-info"])
    # 1. sugadinta saugykla
    for key,val in(("sk:balance",'"abc"'),("sk:balance","-5"),("sk:balance","1e400"),("sk:history","{}"),("sk:history","[null]"),("sk:seeds","{}"),("sk:active",'{"crash":{},"mines":5,"blackjack":null}'),("sk:limits","null"),("sk:session","[]"),("sk:stats","[1]"),("sk:pending",'{"x":null}'),("sk:settings","7"),("sk:lang",'"xx"'),("sk:profile","{bad")):
        c=b.new_context(viewport=dict(width=390,height=844));pg=c.new_page();er=[];pg.on("pageerror",lambda e:er.append(str(e)[:120]))
        pg.goto(B+"index.html");pg.evaluate("([k,v])=>{localStorage['sk:profile']=JSON.stringify({name:'A',adult:true});localStorage[k]=v}",[key,val]);res=[]
        for q in P:
            pg.goto(B+q+".html");pg.wait_for_timeout(250);n=pg.evaluate("document.body.innerText.length");t=pg.evaluate("document.body.innerText")
            if n<150 or "NaN" in t or "undefined" in t:res.append((q,n,"NaN" in t,"undefined" in t))
        print(key,val[:20],"klaidos",er[:2],"blogi puslapiai",res);c.close()
    # 2. beždžionė
    c=b.new_context(viewport=dict(width=390,height=844));c.add_init_script(INIT);T=[c.new_page(),c.new_page()];er=[]
    for pg in T:pg.on("pageerror",lambda e:er.append(str(e)[:200]));pg.on("dialog",lambda d:d.dismiss());pg.goto(B+"blyksnis.html")
    # sekam pinigus: papildymai
    t0=time.time();n=0;sub={"blyksnis":"crash dice mines plinko limbo hilo keno wheel".split(),"bugnai":"gintaras svente kalve turgus koriai observatorija".split(),"aksomas":["blackjack","rulete","bakara"],"skrynios":["pajuris","karunos","dvikova"],"dvikova":"moneta kauliukai kortos minos katilas lenktynes turnyras".split(),"stalas":[""],"lyga":[""],"index":["tikrinti","limitai","profilis",""]}
    mem=[]
    while time.time()-t0<SEC:
        pg=random.choice(T);r=random.random()
        try:
            if r<.05:
                q=random.choice(P);pg.goto(B+q+".html#/"+random.choice(sub[q]))
            elif r<.07:pg.reload()
            elif r<.09:pg.set_viewport_size(dict(width=random.choice([360,390,768,1440]),height=random.choice([640,844,900])))
            elif r<.12:pg.keyboard.press(random.choice(["Space","Escape","Tab","h","s","d","p","ArrowUp","Enter"]))
            else:
                L=pg.locator("main button:visible:enabled, dialog button:visible, header button:visible");k=L.count()
                if k:
                    x=L.nth(random.randrange(k));t=x.inner_text(timeout=300)
                    if re.search("1 diena|7 dien|30 dien|1 valand|Ištrinti|Simuliuoti|10 mln",t):continue
                    x.click(timeout=400);n+=1
            pg.wait_for_timeout(random.choice([30,80,250,900]))
        except Exception as e:
            if "Timeout" not in str(e) and "detached" not in str(e) and "not attached" not in str(e) and "outside" not in str(e) and "navigat" not in str(e):er.append("PW "+str(e)[:120])
        if n%60==0:mem.append(pg.evaluate("performance.memory?Math.round(performance.memory.usedJSHeapSize/1e6):0"))
    print("paspaudimų",n,"klaidos",len(er),list(dict.fromkeys(er))[:6]);print("atmintis MB",mem[:3],mem[-3:])
    for pg in T:pg.goto(B+"index.html")
    T[0].wait_for_timeout(12000);d=T[0].evaluate("()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('sk:')).map(k=>[k,localStorage[k]]))")
    s=json.loads(d["sk:session"]);bal_=json.loads(d["sk:balance"]);print("balansas",bal_/1e4,"sesija",{k:s[k] for k in s if k!="curve"},"aktyvūs",list(json.loads(d.get("sk:active","{}"))),"laukia",list(json.loads(d.get("sk:pending","{}"))),[k for k in d])
    print("lygybė:",s["from"]+s.get("added",0)-s["wagered"]+s["returned"]-bal_)
    b.close()
