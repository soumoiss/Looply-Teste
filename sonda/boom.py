# boomerang muitas vezes seguidas, com efeito e aparelho lento: anota tudo o que acontece entre o toque e o editor
import sys,os,json,time
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","testes","robo"))
from comum import *
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b,c=abrir(p); pg=c.new_page(); pg.set_default_timeout(50000); W=pg.wait_for_timeout
    pg.on("pageerror",lambda e:print("ERRO pagina",str(e)[:400],flush=True)); pg.on("console",lambda m:print("AVISO",m.type,m.text[:260],flush=True) if m.type in("error","warning") and "soumoiss.github.io" in (m.location.get("url") or "soumoiss.github.io") and "ERR_" not in m.text and "GL Driver" not in m.text and "vibrate" not in m.text else None); pg.on("crash",lambda _:print("PÁGINA CAIU",flush=True))
    c.add_init_script("""window.__dg=[];const T=()=>Math.round(performance.now());for(const t of ['pointerdown','pointerup','pointercancel','click','touchstart','touchend','touchcancel'])addEventListener(t,e=>__dg.push(T()+' '+t+' '+String(e.target.className?.baseVal??e.target.className??e.target.nodeName).slice(0,20)+'/'+(e.target.dataset?.a||'')),true);
     if(window.VideoEncoder){const V=VideoEncoder.prototype.configure;VideoEncoder.prototype.configure=function(c){__dg.push(T()+' codificador '+c.codec);return V.call(this,c)}}const O=window.MediaRecorder;window.MediaRecorder=class extends O{constructor(s,o){super(s,o);__dg.push(T()+' gravador '+JSON.stringify(o)+' -> '+this.mimeType);this.addEventListener('dataavailable',e=>__dg.push(T()+' dados '+e.data.size));this.addEventListener('stop',()=>__dg.push(T()+' parou'));this.addEventListener('error',e=>__dg.push(T()+' erro '+e.error?.name))}start(...a){__dg.push(T()+' start');return super.start(...a)}stop(){__dg.push(T()+' stop '+this.state);return super.stop()}}""")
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
            try: pg.wait_for_function("document.querySelector('.estudio video.es-m')?.videoWidth",timeout=45000); W(600); d=pg.evaluate("(()=>{const v=document.querySelector('.estudio video.es-m');return [v.videoWidth,v.videoHeight,v.duration]})()"); print("ok   " if d[2]>1 else "CURTO",rodada,n,round(time.time()-t,1),"s",d,pg.evaluate("__dg.filter(x=>/codificador|gravador|dados/.test(x)).join(' ; ')"),flush=True)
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
    # vídeo gravado com efeito: 4 s entre os dois toques
    def volta():
        for _ in range(8):
            if not pg.evaluate("history.state?.n||0"): break
            pg.evaluate("history.back()"); W(800)
            if pg.locator(".alert .b").count(): pg.locator(".alert .b").last.click(); W(800)
    MEDE="""async s=>{const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0)),v=document.createElement('video');v.muted=true;v.src=URL.createObjectURL(new Blob([b]));await new Promise((o,x)=>{v.onloadedmetadata=o;v.onerror=()=>x(Error('não abre'))});if(v.duration===Infinity){v.currentTime=1e7;await new Promise(o=>{v.ondurationchange=()=>v.duration!==Infinity&&o();setTimeout(o,4000)})}return [v.videoWidth,v.videoHeight,Math.round(v.duration*100)/100]}"""
    import base64
    for n in range(4):
        try:
            pg.locator(".sts button").first.click(); W(900); pg.click(".ag [data-a=efeitos]"); pg.wait_for_function("document.querySelector('.camera video')?.videoWidth",timeout=40000); pg.evaluate("i=>document.querySelector(`.cam-e [data-a='fx:${i}']`).click()",n+1 if n<3 else 0)
            if n<3: pg.wait_for_function("window.__lente?.L?.length>0",timeout=90000)
            W(900); pg.locator(".cam-m [data-a='modo:video']").click(); W(900); pg.evaluate("__dg.length=0"); r=pg.evaluate("(()=>{const r=document.querySelector('.shut').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()"); pg.touchscreen.tap(*r); pg.wait_for_selector(".camera.gravando"); W(4000); pg.touchscreen.tap(*r); pg.wait_for_function("document.querySelector('.estudio video.es-m')?.videoWidth",timeout=45000); W(900)
            d=pg.evaluate("(async()=>{const v=document.querySelector('.estudio video.es-m');return [v.videoWidth,v.videoHeight,v.duration,(await (await fetch(v.currentSrc)).blob()).size]})()"); print("ok   " if d[2]>3 else "CURTO","vídeo com efeito" if n<3 else "vídeo sem efeito",n,d,pg.evaluate("__dg.filter(x=>/gravador|dados/.test(x)).slice(0,5).join(' ; ')"),flush=True)
        except Exception as e: print("FALHA vídeo",n,str(e)[:120].replace("\n"," "),pg.evaluate("__dg.slice(-20).join(' ; ')"),flush=True)
        volta()
    # vídeo com texto por cima, salvo no aparelho
    for n in range(3):
        try:
            pg.locator(".sts button").first.click(); W(900)
            with pg.expect_file_chooser() as fc: pg.click(".ag [data-a=galeria]")
            fc.value.set_files(M+"video.mp4"); pg.wait_for_selector(".estudio.ok",timeout=30000); W(900); d0=pg.evaluate("document.querySelector('.estudio video.es-m').duration"); pg.click(".es-f [data-a=texto]"); W(600); pg.keyboard.type("Sol e mar"); pg.click(".estudio [data-x=ok]"); W(700); pg.evaluate("__dg.length=0"); pg.click(".es-f [data-a=mais]"); W(700)
            with pg.expect_download(timeout=90000) as dl: pg.locator(".menu button",has_text="Salvar").first.click()
            f=dl.value.path(); q=open(f,"rb").read(); d=pg.evaluate(MEDE,base64.b64encode(q).decode()); print("ok   " if abs(d[2]-d0)<1 else "CURTO","vídeo salvo",n,"original",round(d0,2),"salvo",d,len(q)//1024,"KB",dl.value.suggested_filename,flush=True)
        except Exception as e: print("FALHA salvo",n,str(e)[:160].replace("\n"," "),pg.evaluate("__dg.slice(-20).join(' ; ')"),flush=True)
        volta()
    print("falhas",ruim); b.close()
