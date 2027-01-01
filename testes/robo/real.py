# funções que dependem da internet de verdade: efeitos de rosto, músicas, lugares e links de outros sites
import sys,os,json,re,time
from comum import *
from playwright.sync_api import sync_playwright
SAI=os.environ.get("SAI",AQUI+"/saida"); os.makedirs(SAI,exist_ok=True); QUAL=(sys.argv[1] if len(sys.argv)>1 else "efeitos,musica,lugar,links").split(","); R=[]
def ok(n,v,x=""): R.append((n,bool(v))); print("ok   " if v else "FALHA",n,str(x)[:260],flush=True)
with sync_playwright() as p:
    b,c=abrir(p); pg=c.new_page(); pg.set_default_timeout(12000); W=pg.wait_for_timeout; log=[]
    pg.on("pageerror",lambda e:(log.append(str(e)[:300]),print("ERRO pagina",str(e)[:300],flush=True))); pg.on("console",lambda m:print("AVISO",m.type,m.text[:260],flush=True) if m.type=="error" and "soumoiss.github.io" in (m.location.get("url") or "soumoiss.github.io") and "ERR_" not in m.text else None)
    def foto(n): pg.screenshot(path=f"{SAI}/real-{n}.jpg",type="jpeg",quality=70)
    def passo(n,f):
        try: f()
        except Exception as e: ok(n,False,str(e)[:300].replace("\n"," ")); foto("erro-"+n)
        # volta ao início para a próxima parte
        for _ in range(8):
            if not pg.evaluate("history.state?.n||0"): break
            try:
                pg.evaluate("history.back()"); W(600)
                if pg.locator(".alert .b").count(): pg.locator(".alert .b").last.click(); W(900)
            except Exception: pg.goto(B); W(4000); break
    entrar(pg,"luna"); foto("inicio"); SOM="(()=>(window.__m||[]).some(a=>!a.paused&&a.currentTime>.3&&!a.muted))()"
    pg.evaluate("(()=>{const Q=HTMLMediaElement.prototype,o=Q.play;window.__m=[];Q.play=function(){if(!window.__m.includes(this))window.__m.push(this);return o.call(this)}})()")
    def estudio_com_foto():
        pg.locator(".sts button").first.click(); W(900)
        with pg.expect_file_chooser() as fc: pg.click(".ag [data-a=galeria]")
        fc.value.set_files(M+"foto.jpg"); pg.wait_for_selector(".estudio .es-m"); W(1500)
    def dispara():
        r=pg.evaluate("(()=>{const r=document.querySelector('.shut').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()"); pg.touchscreen.tap(*r) if CEL else pg.mouse.click(*r)
    def efeitos():
        pg.locator(".sts button").first.click(); W(900); pg.click(".ag [data-a=efeitos]"); pg.wait_for_function("document.querySelector('.camera video')?.videoWidth",timeout=40000); n=pg.locator(".cam-e button").count(); print("efeitos:",n); ok("câmera aberta",n>5,pg.evaluate("(()=>{const v=document.querySelector('.camera video');return [v.videoWidth,v.videoHeight]})()"))
        pg.evaluate("document.querySelector(\".cam-e [data-a='fx:1']\").click()")
        pg.wait_for_function("window.__lente?.L?.length>0",timeout=90000); ok("rosto encontrado pelo modelo de verdade",True,pg.evaluate("document.querySelector('.cam-n').textContent")); W(1200); nomes=[]
        for i in range(1,n):
            pg.evaluate("i=>document.querySelector(`.cam-e [data-a='fx:${i}']`).click()",i); W(1500); nm=pg.evaluate("i=>document.querySelector(`.cam-e [data-a='fx:${i}']`).ariaLabel",i); nomes.append(nm); foto(f"efeito-{i:02d}")
        ok("todos os efeitos passam sem erro",not log,nomes); q=pg.evaluate("(async()=>{const t=[];let a=performance.now();for(let i=0;i<20;i++){await new Promise(requestAnimationFrame);const b=performance.now();t.push(Math.round(b-a));a=b}return t.join(' ')})()"); print("quadros (ms):",q)
        pg.evaluate("document.querySelector(\".cam-e [data-a='fx:2']\").click()"); W(1200)
        pg.locator(".cam-m [data-a='modo:boom']").click(); W(900); dispara(); pg.wait_for_function("document.querySelector('.estudio video.es-m')?.videoWidth",timeout=60000); W(1500); foto("boomerang"); ok("boomerang",True,pg.evaluate("(()=>{const v=document.querySelector('.estudio video.es-m');return [v.videoWidth,v.videoHeight,v.duration]})()"))
        n0=pg.evaluate("LooplyTeste.db().stories.length"); pg.click(".es-p [data-a=pub]"); pg.wait_for_function("n=>LooplyTeste.db().stories.length>n",arg=n0,timeout=90000); ok("publica o boomerang",True); W(1500)
    def foto_efeito():
        pg.locator(".sts button").first.click(); W(900); pg.click(".ag [data-a=efeitos]"); pg.wait_for_function("document.querySelector('.camera video')?.videoWidth",timeout=40000); pg.evaluate("document.querySelector(\".cam-e [data-a='fx:3']\").click()"); pg.wait_for_function("window.__lente?.L?.length>0",timeout=90000); W(1500); dispara(); pg.wait_for_selector(".estudio .es-m",timeout=40000); W(2000); foto("foto-com-efeito"); r=pg.evaluate("(()=>{const m=document.querySelector('.es-m'),s=document.querySelector('.es-s').getBoundingClientRect(),w=m.naturalWidth||m.videoWidth||m.width,h=m.naturalHeight||m.videoHeight||m.height;return [w,h,s.width/s.height]})()"); ok("foto com efeito, proporção igual",abs(r[0]/r[1]-r[2])<.02,r)
    def musica():
        estudio_com_foto(); pg.click(".es-f [data-a=musica]"); pg.wait_for_function("document.querySelectorAll('.mu-i').length>3",timeout=40000); W(1500); foto("musicas-em-alta"); ok("músicas em alta",True,pg.evaluate("[...document.querySelectorAll('.mu-i')].slice(0,4).map(e=>e.innerText.replace(/\\n/g,' / '))"))
        pg.fill(".sheet input[type=search]","Oceano Djavan"); pg.wait_for_function("[...document.querySelectorAll('.mu-i')].some(e=>/djavan/i.test(e.innerText))",timeout=30000); W(1200); foto("musicas-busca"); ok("busca de música",True,pg.evaluate("[...document.querySelectorAll('.mu-i')].slice(0,4).map(e=>e.innerText.replace(/\\n/g,' / '))"))
        pg.locator('.sheet [data-a^="usa:"]').first.click(); pg.wait_for_function(SOM,timeout=30000); ok("música toca no estúdio",True); W(1500); foto("musica-no-estudio"); pg.locator(".estudio [data-a=pronto]").first.click(); W(900)
        n0=pg.evaluate("LooplyTeste.db().stories.length"); pg.click(".es-p [data-a=pub]"); pg.wait_for_function("n=>LooplyTeste.db().stories.length>n",arg=n0,timeout=90000); ok("publica com música",True); W(1500); pg.evaluate("window.__m=[];location.hash='#/agora/'+LooplyTeste.db().stories.at(-1).id"); pg.wait_for_function(SOM,timeout=30000); foto("musica-ao-assistir"); ok("música toca ao assistir",True)
    def aba_musica():
        pg.locator("#dock [data-tab=musica]").click(); W(1500); pg.wait_for_function("document.querySelectorAll('[data-view=musica] img,#tabs section:not([hidden]) img').length>3",timeout=30000); W(2500); foto("aba-musica"); im=pg.evaluate("[...document.querySelectorAll('#tabs section:not([hidden]) img')].filter(i=>i.getAttribute('src')&&i.getBoundingClientRect().width>3&&i.getBoundingClientRect().top<innerHeight&&i.getBoundingClientRect().left<innerWidth).map(i=>[i.naturalWidth,i.src.slice(0,90)])"); ruins=[x for x in im if not x[0]]
        if ruins: W(6000); im=pg.evaluate("[...document.querySelectorAll('#tabs section:not([hidden]) img')].filter(i=>i.getAttribute('src')&&i.getBoundingClientRect().width>3&&i.getBoundingClientRect().top<innerHeight&&i.getBoundingClientRect().left<innerWidth).map(i=>[i.naturalWidth,i.src])"); ruins=[x for x in im if not x[0]]
        ok("capas carregam",len(im)>3 and not ruins,(len(im),ruins[:3]))
    def lugar():
        pg.locator("#dock [data-tab=chat]").click(); W(1200); pg.locator(".ch",has_text="Davi").first.click(); W(1500); pg.click(".sl-f [data-a=plus]"); W(600); pg.click(".anx [data-a=local]"); W(1200); pg.fill(".sheet input","Porto das Barcas Parnaíba"); pg.wait_for_function("document.querySelectorAll(\".sheet [data-a^='usa:']\").length>0",timeout=30000); foto("lugares"); ok("busca de lugar",True,pg.evaluate("[...document.querySelectorAll(\".sheet [data-a^='usa:']\")].slice(0,3).map(e=>e.innerText.replace(/\\n/g,' / '))")); pg.locator(".sheet [data-a^='usa:']").first.click(); W(3500); pg.wait_for_function("[...document.querySelectorAll('.pla.mp .mapa img')].filter(i=>i.naturalWidth>100).length>=4",timeout=25000); foto("mapa"); ok("mapa aparece na conversa",True)
        pg.click(".sl-f [data-a=plus]"); W(600); pg.click(".anx [data-a=local]"); W(900); pg.click(".sheet [data-a=aqui]"); W(6000); foto("minha-localizacao"); ok("minha localização vira endereço",pg.evaluate("[...document.querySelectorAll('.pla.mp')].at(-1).innerText").strip()!="",pg.evaluate("[...document.querySelectorAll('.pla.mp')].at(-1).innerText.replace(/\\n/g,' / ')"))
    def links():
        for nome,de,u in (("YouTube","youtube","https://www.youtube.com/watch?v=aqz-KE-bpKQ"),("YouTube Shorts","youtube","https://www.youtube.com/shorts/tPEE9ZwTmy0"),("TikTok","tiktok","https://www.tiktok.com/@scout2015/video/6718335390845095173"),("Instagram","instagram","https://www.instagram.com/p/CUbHfhpswxt/")):
            try:
                pg.locator("#dock [data-tab=inicio]").click(); W(900); pg.evaluate("document.querySelector('[data-view=inicio] .scroll').scrollTop=0"); W(400); pg.click("[data-a=escreve]"); W(900); pg.evaluate("u=>{const t=document.querySelector('.cp');t.focus();document.execCommand('insertText',false,u)}",u); W(4000); foto("link-"+nome.replace(" ","-")); ok("link "+nome+" reconhecido",pg.locator(".cp-m .fora."+de).count()==1); pg.click("[data-view=publicar] [data-a=send]"); W(3500); a=pg.locator("[data-view=inicio] article").first; a.scroll_into_view_if_needed(); W(2500); foto("link-no-feed-"+nome.replace(" ","-")); print("    capa:",a.evaluate("e=>[...e.querySelectorAll('.fora img')].map(i=>[i.naturalWidth,i.naturalHeight,i.src.slice(0,80)])"))
                q=a.locator("[data-a^='fora:']")
                if q.count() and not a.locator("iframe").count(): q.first.click(); W(9000)
                else: W(6000); cd=c.new_cdp_session(pg); z="document.querySelector('[data-view=inicio] .scroll').scrollTop"; t0=pg.evaluate(z); b_=a.locator(".fora").bounding_box(); pg.screenshot(path=f"{SAI}/real-insta-antes.jpg",type="jpeg",quality=70); R0=min(b_["y"]+b_["height"]*.5,620); ev=lambda t,pts: cd.send("Input.dispatchTouchEvent",{"type":t,"touchPoints":[{"x":x,"y":y} for x,y in pts]}); ev("touchStart",[(206,R0)]); W(16); [(ev("touchMove",[(206,R0-k*20)]),W(14)) for k in range(1,15)]; ev("touchEnd",[]); W(1200); t1=pg.evaluate(z); ok("rolar o feed com o dedo em cima do Instagram",t1>t0+120,(round(t0),round(t1))); a.scroll_into_view_if_needed(); W(1500)
                foto("link-tocando-"+nome.replace(" ","-")); fr=[f for f in pg.frames if f!=pg.main_frame and de.split("-")[0] in f.url]; ok("link "+nome+" abre dentro do Looply",len(fr)>0,[f.url[:110] for f in fr][:2])
                for f in fr[:2]:
                    try: print("    dentro:",f.evaluate("document.body?.innerText.slice(0,200).replace(/\\n/g,' / ')"))
                    except Exception: pass
            except Exception as ex: ok("link "+nome,False,str(ex)[:200].replace("\n"," ")); foto("erro-link-"+nome.replace(" ","-"))
            for _ in range(4):
                if not pg.evaluate("history.state?.n||0"): break
                pg.evaluate("history.back()"); W(700)
    def dedo(x,y0,y1,n=16):
        ev=lambda t,pts: cd.send("Input.dispatchTouchEvent",{"type":t,"touchPoints":[{"x":x,"y":y} for x,y in pts]})
        ev("touchStart",[(x,y0)]); W(16)
        for k in range(1,n+1): ev("touchMove",[(x,y0+(y1-y0)*k/n)]); W(14)
        ev("touchEnd",[]); W(1500)
    def reels():
        global cd
        cd=c.new_cdp_session(pg); pg.evaluate("location.hash=''"); pg.locator("#dock [data-tab=reels]").click(); W(9000)
        for k in range(5):
            r=pg.evaluate("(()=>{const q=document.querySelector('.rl'),h=q.clientHeight,i=Math.round(q.scrollTop/h),s=[...q.querySelectorAll('.r')][i],y=s?.querySelector('.ryt'),f=s?.querySelector('iframe'),v=s?.querySelector('video');return {i,de:y?y.className:v?'video':'?',quadro:f?f.src.slice(0,70):'',toca:v?!v.paused:null,total:q.querySelectorAll('.r').length}})()"); foto(f"reels-{k}"); print("    ",r); t0=pg.evaluate("document.querySelector('.rl').scrollTop")
            dedo(LARG//2,int(ALT*.5) if k%2 else int(ALT*.74),int(ALT*.12)); W(6500); t1=pg.evaluate("document.querySelector('.rl').scrollTop"); ok(f"deslizar por cima do Reels {k+1} ({r['de'].split(' ')[1] if ' ' in r['de'] else r['de']}, {'no meio' if k%2 else 'embaixo'})",t1>t0+200 or r["i"]==r["total"]-1,(round(t0),round(t1)))
        print("    tiktok responde:",pg.evaluate("fetch('https://www.tiktok.com/oembed?url='+encodeURIComponent('https://www.tiktok.com/@scout2015/video/6718335390845095173'),{credentials:'omit'}).then(async r=>[r.status,(await r.text()).slice(0,120)]).catch(e=>'sem resposta: '+e.message)"))
    F=dict(efeitos=[("efeitos",efeitos),("foto com efeito",foto_efeito)],musica=[("música",musica),("aba música",aba_musica)],lugar=[("lugar",lugar)],links=[("links",links),("reels",reels)])
    for q in QUAL:
        for n,f in F[q]: passo(n,f)
    print("FALHAS:",[n for n,v in R if not v] or "nenhuma"); b.close()
