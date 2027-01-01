# boomerang muitas vezes seguidas, com efeito e aparelho lento: anota tudo o que acontece entre o toque e o editor
import sys,os,json,time
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","testes","robo"))
from comum import *
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b,c=abrir(p); pg=c.new_page(); pg.set_default_timeout(15000); W=pg.wait_for_timeout
    pg.on("pageerror",lambda e:print("ERRO pagina",str(e)[:400],flush=True)); pg.on("console",lambda m:print("AVISO",m.type,m.text[:260],flush=True) if m.type in("error","warning") and "soumoiss.github.io" in (m.location.get("url") or "soumoiss.github.io") and "ERR_" not in m.text and "GL Driver" not in m.text and "vibrate" not in m.text else None); pg.on("crash",lambda _:print("PÁGINA CAIU",flush=True))
    c.add_init_script("""window.__dg=[];const T=()=>Math.round(performance.now());for(const t of ['pointerdown','pointerup','pointercancel','click','touchstart','touchend','touchcancel'])addEventListener(t,e=>__dg.push(T()+' '+t+' '+String(e.target.className?.baseVal??e.target.className??e.target.nodeName).slice(0,20)+'/'+(e.target.dataset?.a||'')),true);
     const O=window.MediaRecorder;window.MediaRecorder=class extends O{constructor(s,o){super(s,o);__dg.push(T()+' gravador '+JSON.stringify(o)+' -> '+this.mimeType);this.addEventListener('dataavailable',e=>__dg.push(T()+' dados '+e.data.size));this.addEventListener('stop',()=>__dg.push(T()+' parou'));this.addEventListener('error',e=>__dg.push(T()+' erro '+e.error?.name))}start(...a){__dg.push(T()+' start');return super.start(...a)}stop(){__dg.push(T()+' stop '+this.state);return super.stop()}}""")
    entrar(pg,"luna"); ruim=0
    for rodada in range(3):
        pg.locator(".sts button").first.click(); W(900); pg.click(".ag [data-a=efeitos]"); pg.wait_for_function("document.querySelector('.camera video')?.videoWidth",timeout=40000)
        pg.evaluate("document.querySelector(\".cam-e [data-a='fx:2']\").click()")
        try: pg.wait_for_function("window.__lente?.L?.length>0",timeout=90000)
        except Exception: print("sem rosto")
        W(1200); pg.locator(".cam-m [data-a='modo:boom']").click(); W(900)
        for n in range(4):
            pg.evaluate("__dg.length=0"); est=pg.evaluate("(()=>{const k=document.querySelector('.camera');return [k.className,document.querySelector('.cam-m .on')?.textContent,document.querySelector('.camera video').videoWidth,Math.round(performance.now())]})()")
            r=pg.evaluate("(()=>{const r=document.querySelector('.shut').getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,m=document.elementFromPoint(x,y);return [x,y,m?.outerHTML.slice(0,60)]})()"); t=time.time(); pg.touchscreen.tap(r[0],r[1])
            try: pg.wait_for_function("document.querySelector('.estudio video.es-m')?.videoWidth",timeout=45000); W(600); d=pg.evaluate("(()=>{const v=document.querySelector('.estudio video.es-m');return [v.videoWidth,v.videoHeight,v.duration]})()"); print("ok   ",rodada,n,round(time.time()-t,1),"s",d,flush=True)
            except Exception as e:
                ruim+=1; print("FALHA",rodada,n,str(e)[:90].replace("\n"," "),"| antes:",est,"| alvo:",r,"\n   agora:",pg.evaluate("[document.querySelector('.camera')?.className,document.querySelector('.estudio')?.className,document.querySelector('.estudio')?.innerHTML.slice(0,200),history.state?.n,Math.round(performance.now())]"),"\n   diário:",pg.evaluate("__dg.slice(0,40).join(' ; ')"),flush=True)
                if not pg.locator(".estudio").count(): continue
            # volta do editor para a câmera
            pg.evaluate("history.back()"); W(700)
            if pg.locator(".alert .b").count(): pg.locator(".alert .b").last.click(); W(900)
            pg.wait_for_function("!document.querySelector('.estudio')",timeout=12000); W(900)
        for _ in range(6):
            if not pg.evaluate("history.state?.n||0"): break
            pg.evaluate("history.back()"); W(700)
            if pg.locator(".alert .b").count(): pg.locator(".alert .b").last.click(); W(700)
    print("falhas",ruim); b.close()
