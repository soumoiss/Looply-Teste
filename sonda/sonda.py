# experiência rápida com a internet de verdade
import sys,os,json; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","testes","robo"))
from comum import *
from playwright.sync_api import sync_playwright
SAI=AQUI+"/saida"; os.makedirs(SAI,exist_ok=True)
with sync_playwright() as p:
    b,c=abrir(p,rosto=False); pg=c.new_page(); pg.set_default_timeout(15000); W=pg.wait_for_timeout; entrar(pg,"luna"); cd=c.new_cdp_session(pg)
    def foto(n): pg.screenshot(path=f"{SAI}/sonda-{n}.jpg",type="jpeg",quality=72)
    pg.evaluate("window.__msg=[];addEventListener('message',e=>{if(e.source!==window)__msg.push([e.origin,typeof e.data==='string'?e.data.slice(0,300):JSON.stringify(e.data).slice(0,300)])})")
    def publica(u):
        pg.locator("#dock [data-tab=inicio]").click(); W(700); pg.evaluate("document.querySelector('[data-view=inicio] .scroll').scrollTop=0"); W(300); pg.click("[data-a=escreve]"); W(900); pg.evaluate("u=>{const t=document.querySelector('.cp');t.focus();document.execCommand('insertText',false,u)}",u); W(900); pg.click("[data-view=publicar] [data-a=send]"); W(2500)
    def dedo(x,y0,y1,n=16):
        ev=lambda t,pts: cd.send("Input.dispatchTouchEvent",{"type":t,"touchPoints":[{"x":x,"y":y} for x,y in pts]}); ev("touchStart",[(x,y0)]); W(16)
        for k in range(1,n+1): ev("touchMove",[(x,y0+(y1-y0)*k/n)]); W(14)
        ev("touchEnd",[]); W(1300)
    Z="document.querySelector('[data-view=inicio] .scroll').scrollTop"
    publica("https://www.instagram.com/p/CUbHfhpswxt/"); W(7000); foto("insta"); print("mensagens:",json.dumps(pg.evaluate("__msg"),ensure_ascii=False)[:1500]); print("quadro:",pg.evaluate("(()=>{const f=document.querySelector('[data-view=inicio] iframe'),r=f.getBoundingClientRect(),g=f.closest('.fora').getBoundingClientRect();return [Math.round(r.width),Math.round(r.height),Math.round(g.width),Math.round(g.height),f.src]})()"))
    for f in pg.frames:
        if "instagram.com" in f.url:
            try: print("por dentro:",f.evaluate("(()=>{const r=e=>{const q=e.getBoundingClientRect();return [e.className.toString().slice(0,40),Math.round(q.top),Math.round(q.width),Math.round(q.height)]};return [innerWidth,innerHeight,document.documentElement.scrollHeight,[...document.querySelectorAll('.Embed,.Embed>*,.EmbeddedMedia,.EmbeddedMediaImage,.Content,.Header,.Footer,.SocialProof,.Feedback,.HoverCard')].map(r)]})()"))
            except Exception as e: print("por dentro: não",str(e)[:120])
    print("proporção no feed:",pg.evaluate("(()=>{const m=document.querySelector('[data-view=inicio] article .pc-m'),r=m.getBoundingClientRect();return [m.style.getPropertyValue('--r'),Math.round(r.width),Math.round(r.height),localStorage.getItem('looply.ig')]})()"))
    pg.locator("#dock [data-tab=reels]").click(); W(8000); foto("reels-insta"); R="document.querySelector('.rl').scrollTop"
    for k,y in enumerate((int(ALT*.5),int(ALT*.75))): t0=pg.evaluate(R); dedo(206,y,int(ALT*.1)); W(1500); print("deslizar no Reels a partir de",y,round(t0),"→",round(pg.evaluate(R))); pg.evaluate("document.querySelector('.rl').scrollTop=0"); W(2500)
    print("tiktok chaves:",pg.evaluate("fetch('https://www.tiktok.com/oembed?url='+encodeURIComponent('https://www.tiktok.com/@scout2015/video/6718335390845095173'),{credentials:'omit'}).then(r=>r.json()).then(j=>Object.entries(j).map(([k,v])=>k+'='+String(v).slice(0,90)))"))
    print("tiktok:",pg.evaluate("fetch('https://www.tiktok.com/oembed?url='+encodeURIComponent('https://www.tiktok.com/@scout2015/video/6718335390845095173'),{credentials:'omit'}).then(async r=>[r.status,(await r.text()).slice(0,260)]).catch(e=>'sem resposta: '+e.message)"))
    k=c.new_page(); r=k.goto("https://www.tiktok.com/oembed?url=https://www.tiktok.com/@scout2015/video/6718335390845095173"); print("tiktok direto:",r.status,{x:r.headers.get(x) for x in("access-control-allow-origin","content-type")},k.evaluate("document.body.innerText.slice(0,200)")); b.close()
