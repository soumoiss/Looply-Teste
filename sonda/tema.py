# troca de claro/escuro, cores e letras centenas de vezes: procura a queda da página
import sys,os,json,time,random
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","testes","robo"))
from comum import *
from playwright.sync_api import sync_playwright
MODO=sys.argv[1] if len(sys.argv)>1 else "normal"; FIM=time.time()+float(os.environ.get("MIN","8"))*60
with sync_playwright() as p:
    b,c=abrir(p); quedas=[]; ult=[]; n=0; vt=0
    if MODO=="sem": c.add_init_script("document.startViewTransition=undefined")
    def nova():
        pg=c.new_page(); pg.set_default_timeout(20000); pg.on("crash",lambda _:(quedas.append(n),print("PÁGINA CAIU na troca",n,"| últimas:"," → ".join(ult[-8:]),flush=True))); pg.on("pageerror",lambda e:print("ERRO pagina",str(e)[:300],flush=True)); entrar(pg,"luna"); pg.evaluate("location.hash='#/ajustes'"); pg.wait_for_timeout(900); pg.locator("[data-view=ajustes] [data-a='go:aparencia']").click(); pg.wait_for_selector("[data-view=aparencia] [data-a='m:claro']"); pg.wait_for_timeout(700); return pg
    pg=nova(); random.seed(int(time.time()))
    while time.time()<FIM and len(quedas)<12:
        try:
            l=pg.evaluate("[...document.querySelectorAll('[data-view=aparencia] [data-a]')].map(e=>e.dataset.a).filter(a=>/^(m|t|f):/.test(a))"); m=[x for x in l if x[0]=="m"]
            a=random.choice(m) if random.random()<.7 or len(l)==len(m) else random.choice(l); ult.append(a); n+=1
            r=pg.evaluate("a=>{const e=document.querySelector(`[data-view=aparencia] [data-a='${a}']`);e.scrollIntoView({block:'nearest',inline:'nearest'});const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}",a)
            (pg.touchscreen.tap if CEL else pg.mouse.click)(r[0],r[1]); e=random.choice([60,150,300,520,700,1000]); ult[-1]+=f" ({e})"; pg.wait_for_timeout(e)
        except Exception as ex:
            if "crash" in str(ex).lower() or quedas and quedas[-1]==n:
                try: pg.close()
                except Exception: pass
                pg=nova()
            else: print("outro",str(ex)[:200].replace("\n"," "),flush=True); pg.wait_for_timeout(600)
    print("modo",MODO,"trocas",n,"quedas",len(quedas),quedas,"transição",pg.evaluate("typeof document.startViewTransition")); b.close()
