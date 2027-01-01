# peças comuns dos robôs: abre o aplicativo de teste (cópia local marcada) com a internet de verdade
import os
AQUI=os.path.dirname(os.path.abspath(__file__)); M=AQUI+"/midia/"; B="https://soumoiss.github.io/Looply-Teste/"; PORTA=os.environ.get("PORTAT","8443")
LARG,ALT=map(int,os.environ.get("TELA","412x892").split("x")); CEL=LARG<700
def abrir(p,rosto=True,w=LARG,h=ALT,dpr=1,cel=CEL):
    a=["--host-resolver-rules=MAP soumoiss.github.io 127.0.0.1:"+PORTA,"--ignore-certificate-errors","--use-fake-ui-for-media-stream","--use-fake-device-for-media-stream","--autoplay-policy=no-user-gesture-required","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]
    if rosto and os.path.exists(M+"rosto.mjpeg"): a.append("--use-file-for-fake-video-capture="+M+"rosto.mjpeg")
    b=p.chromium.launch(channel=os.environ.get("NAVEGADOR") or None,args=a)
    c=b.new_context(viewport={"width":w,"height":h},device_scale_factor=dpr,ignore_https_errors=True,is_mobile=cel,has_touch=cel,locale="pt-BR",timezone_id="America/Fortaleza",permissions=["microphone","camera","clipboard-read","clipboard-write","geolocation"],geolocation={"latitude":-2.905,"longitude":-41.776},accept_downloads=True,
        user_agent="Mozilla/5.0 (Linux; Android 16; SM-A356E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36" if cel else None)
    v=os.environ.get("VAR","")
    if "vt" in v: c.add_init_script("document.startViewTransition=undefined")
    if "bm" in v: c.add_init_script("ImageBitmap.prototype.close=function(){}")
    if "gl" in v: c.add_init_script("{const o=CSS.supports.bind(CSS);CSS.supports=(a,b)=>String(b).includes('url(#x)')?false:b===undefined?o(a):o(a,b)}")
    return b,c
def entrar(pg,u="luna"):
    pg.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='.banner{display:none!important}';document.head.append(s)})")
    pg.goto(B); pg.evaluate("sessionStorage.setItem('looply.abriu','1')"); pg.reload(); pg.wait_for_selector(".quick button",timeout=40000); pg.click(f".quick button:has(span:text-is('{u}'))"); pg.wait_for_selector("#dock:not([hidden])",timeout=30000); pg.wait_for_timeout(1200)
