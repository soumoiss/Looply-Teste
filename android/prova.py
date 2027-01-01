"""Usa o APK no emulador como uma pessoa usaria: câmera, desenho, figurinhas, música, vídeo e conteúdo vindo de outros aplicativos."""
import base64, json, os, re, subprocess as sp, time, urllib.request, xml.etree.ElementTree as ET
os.makedirs("provas", exist_ok=True); LOG = open("provas/prova.txt", "w"); FALHAS = []
def adb(*a, **k): return sp.run(["adb", *a], capture_output=True, **k).stdout
def sh(c): return adb("shell", c).decode(errors="ignore")
def diz(*a): print(*a, flush=True); print(*a, file=LOG, flush=True)
def foto(n): open(f"provas/{n}.png", "wb").write(adb("exec-out", "screencap", "-p"))
def ok(nome, v, extra=""): diz("ok   " if v else "FALHA", nome, extra); (None if v else FALHAS.append(nome)); return v
def topo(): return re.findall(r"(?:topResumedActivity|mResumedActivity)[^\n]*", sh("dumpsys activity activities"))[:1]
def nos():
    sh("uiautomator dump /sdcard/u.xml"); x = adb("exec-out", "cat", "/sdcard/u.xml").decode(errors="ignore")
    try: return list(ET.fromstring(x[x.index("<?xml"):] if "<?xml" in x else x).iter("node"))
    except Exception: return []
def toca(*t, espera=25, exato=True):
    fim = time.time() + espera
    while time.time() < fim:
        for n in nos():
            s = [n.get("text", ""), n.get("content-desc", ""), n.get("resource-id", "")]
            if any((q == v if exato else q in v) for q in t for v in s if v):
                a, b, c, d = map(int, re.findall(r"\d+", n.get("bounds")))
                if c > a and d > b: sh(f"input tap {(a+c)//2} {(b+d)//2}"); return True
        time.sleep(1.2)
    diz("não achei", t, [n.get("text") or n.get("content-desc") for n in nos() if n.get("text") or n.get("content-desc")][:40]); return False

# a página dentro do aplicativo, pelo depurador do próprio WebView (só existe no emulador)
class Pagina:
    def __init__(s): s.ws = None; s.n = 0; s.erros = []
    def liga(s):
        import websocket
        for _ in range(8):
            pid = sh("pidof com.looply.teste").split()
            if pid: break
            time.sleep(3)
        if not pid: diz("o aplicativo não está aberto"); return False
        adb("forward", "tcp:9333", f"localabstract:webview_devtools_remote_{pid[0]}")
        for _ in range(6):
            try:
                l = [x for x in json.load(urllib.request.urlopen("http://127.0.0.1:9333/json", timeout=5)) if x["type"] == "page" and "Looply-Teste" in x["url"]]
                if l:
                    s.ws = websocket.create_connection(l[0]["webSocketDebuggerUrl"], timeout=25, suppress_origin=True)
                    for m in ("Runtime.enable", "Log.enable"): s.n += 1; s.ws.send(json.dumps({"id": s.n, "method": m}))
                    return True
            except Exception as e: erro = e
            time.sleep(1.5)
        diz("sem depurador", erro); return False
    def js(s, c):
        for _ in range(2):
            try:
                s.n += 1; s.ws.send(json.dumps({"id": s.n, "method": "Runtime.evaluate", "params": {"expression": c, "awaitPromise": True, "returnByValue": True, "userGesture": False}}))
                while True:
                    r = json.loads(s.ws.recv()); m, q = r.get("method"), r.get("params", {})
                    if m == "Runtime.exceptionThrown": s.erros.append(str(q["exceptionDetails"].get("exception", {}).get("description") or q["exceptionDetails"].get("text"))[:500])
                    elif m == "Log.entryAdded" and q["entry"]["level"] == "error": s.erros.append((q["entry"]["text"] + " " + q["entry"].get("url", ""))[:300])
                    if r.get("id") == s.n: return r["result"].get("result", {}).get("value", r["result"].get("exceptionDetails", {}).get("exception", {}).get("description"))
            except Exception as e:
                diz("religando", str(e)[:80], "em:", c[:70])
                if time.time() > LIMITE or not s.liga(): return None
    def espera(s, c, t=25):
        fim = time.time() + t
        while time.time() < fim:
            v = s.js(c)
            if v and not isinstance(v, str) or isinstance(v, str) and v and not v.startswith(("TypeError", "ReferenceError", "SyntaxError")): return v
            time.sleep(.5)
        return False
    def ponto(s, sel, n=0): return s.js(f"(()=>{{const e=[...document.querySelectorAll({json.dumps(sel)})].filter(x=>x.offsetParent||x.getClientRects().length).at({n});if(!e)return null;const r=e.getBoundingClientRect(),d=devicePixelRatio;return [r.left*d,r.top*d,r.width*d,r.height*d]}})()")
    def toca(s, sel, n=0, t=12):
        """Toca com o dedo de verdade e confere se o toque virou clique na página."""
        fim = time.time() + t; vez = 0
        while time.time() < fim:
            r = s.ponto(sel, n)
            if r and r[2] > 0:
                s.js("window.__ev&&(__ev.length=0)"); x, y = int(r[0] + r[2] / 2), int(r[1] + r[3] / 2); sh(f"input tap {x} {y}"); time.sleep(.9); vez += 1
                if s.js("!window.__ev||__ev.some(e=>e[1]==='click')") or s.espera("__ev.some(e=>e[1]==='click')", 5): return True
                diz("toque sem clique", sel, vez, [x, y], s.js("JSON.stringify(__ev)"), "embaixo:", s.js(f"(e=>e&&(e.outerHTML||'').slice(0,120))(document.elementFromPoint({x}/devicePixelRatio,{y}/devicePixelRatio))"))
                if vez > 2: return False
            time.sleep(.5)
        diz("não achei na página", sel); return False
    def ritmo(s, nome): diz("quadros em ms,", nome + ":", s.js("(async()=>{const t=[];let a=performance.now();for(let i=0;i<16;i++){await new Promise(requestAnimationFrame);const b=performance.now();t.push(Math.round(b-a));a=b}return t.join(' ')})()"))
P = Pagina()
LIMITE = time.time() + 20 * 60 # a prova inteira cabe nesse tempo; o que faltar fica anotado
MUSICA = "(()=>(window.__m||[]).some(a=>!a.paused&&a.currentTime>.3&&!a.muted))()"

def camera():
    ok("abre a escolha do Why Now", P.toca(".sts button")); foto("3-escolha"); P.toca(".ag [data-a=foto]"); time.sleep(3); foto("4-permissao")
    toca("com.android.permissioncontroller:id/permission_allow_foreground_only_button", "While using the app", espera=8); time.sleep(7); foto("5-camera"); t = topo(); diz("na frente:", t)
    ok("câmera do aparelho", any("camera" in x.lower() for x in t)); toca("NEXT", "Next", espera=3); toca("Shutter", "com.android.camera2:id/shutter_button", espera=12); time.sleep(4); foto("6-tirou"); toca("Done", "com.android.camera2:id/done_button", espera=12); time.sleep(5)
    ok("foto volta para o estúdio", P.espera("document.querySelector('.estudio .es-m')?.naturalWidth")); r = P.js("(()=>{const m=document.querySelector('.es-m'),s=document.querySelector('.es-s').getBoundingClientRect();return [m.naturalWidth,m.naturalHeight,s.width/s.height]})()"); ok("proporção fiel", r and abs(r[0] / r[1] - r[2]) < .02, r); foto("7-editor")
def desenho():
    P.toca(".es-f [data-a=desenhar]"); r = P.ponto(".es-s"); x, y, w, h = r
    for k in range(3): sh(f"input swipe {int(x+w*.2)} {int(y+h*(.3+.12*k))} {int(x+w*.75)} {int(y+h*(.36+.12*k))} 420"); time.sleep(.4)
    time.sleep(1.5); foto("8-desenho"); P.ritmo("desenhando"); P.toca(".estudio [data-x=ok]"); ok("desenho", P.espera("Boolean(document.querySelector('.es-f [data-a=desenhar].tem'))", 6))
def figurinhas():
    P.toca(".es-f [data-a=figuras]"); n = P.espera("document.querySelectorAll('.fg-g [data-a^=\"fig:\"] img').length>20&&[...document.querySelectorAll('.fg-g [data-a^=\"fig:\"] img')].filter(i=>i.naturalWidth).length", 25); time.sleep(1.5); foto("9-figurinhas"); ok("figurinhas carregadas", n and n > 5, n)
    a = P.js("document.querySelectorAll('.es-i .ci').length"); P.toca('.fg-g [data-a^="fig:"]', 2)
    for _ in range(3): # com o emulador engasgado, o toque curto vira "segurar": fecha o menu e toca de novo
        time.sleep(1.5)
        if P.js("Boolean(document.querySelector('.menu-veil'))"): P.js("document.querySelector('.menu-veil').click()"); time.sleep(1.5); P.toca('.fg-g [data-a^="fig:"]', 2)
        else: break
    certo = ok("figurinha na foto", P.espera(f"document.querySelectorAll('.es-i .ci').length>{a}", 10)); time.sleep(1); foto("10-com-figurinha")
    if not certo: fecha_folha()
def fecha_folha():
    P.js("document.querySelector('.menu-veil')?.click()"); time.sleep(.6); P.js("document.querySelector('.sheet [data-a=sheet-x]')?.click()"); time.sleep(1)
def conta(): return sum(sh(f"content query --uri content://media/external/{t}/media --projection _display_name").count("Row:") for t in ("images", "video"))
def guarda(nome):
    a = conta(); P.toca(".es-f [data-a=mais]"); time.sleep(.5); P.toca(".menu [data-n='0']"); fim = time.time() + 60; b = a
    while time.time() < fim and b <= a: time.sleep(2); b = conta()
    ok("salva no aparelho " + nome, b > a, [a, b])
def efeitos():
    # o emulador desenha tudo no processador: tela menor e mais paciência, senão ele trava com a câmera e os efeitos juntos
    sh("am force-stop com.looply.teste"); sh("wm size 432x960"); sh("wm density 168"); time.sleep(6); sh("am start -n com.looply.teste/.MainActivity"); time.sleep(15); P.liga(); P.ws.settimeout(150); P.espera("Boolean(document.querySelector('#dock:not([hidden])'))", 60); time.sleep(4)
    P.toca(".sts button"); P.toca(".ag [data-a=efeitos]"); time.sleep(2); toca("com.android.permissioncontroller:id/permission_allow_foreground_only_button", "While using the app", espera=4)
    ok("câmera com filtros", P.espera("document.querySelector('.camera video')?.videoWidth", 60)); time.sleep(3); P.js("document.querySelector(\".cam-e [data-a='fx:3']\").click()"); time.sleep(3); foto("19-filtros"); P.ritmo("câmera com filtro")
    P.toca(".cam-m [data-a='modo:boom']"); time.sleep(1); r = P.ponto(".shut"); sh(f"input tap {int(r[0]+r[2]/2)} {int(r[1]+r[3]/2)}"); time.sleep(2); toca("com.android.permissioncontroller:id/permission_allow_foreground_only_button", "While using the app", espera=3)
    ok("boomerang", P.espera("document.querySelector('.estudio video.es-m')?.videoWidth", 60)); time.sleep(1); foto("20-boomerang"); r = P.js("(async()=>{const v=document.querySelector('.estudio video.es-m'),b=await (await fetch(v.currentSrc)).blob();return [v.videoWidth,v.videoHeight,v.duration,b.size,b.type,typeof VideoEncoder]})()"); ok("boomerang inteiro", r and r[2] > 1 and r[3] > 20000, r); guarda("o boomerang"); publica("o boomerang")
def aparencia():
    P.js("location.hash='#/ajustes'"); time.sleep(2); P.toca("[data-view=ajustes] [data-a='go:aparencia']"); time.sleep(1.5); certo = 0
    for k in range(5):
        for m in ("escuro", "claro"): P.toca(f"[data-view=aparencia] [data-a='m:{m}']"); certo += bool(P.espera(f"document.documentElement.dataset.modo==='{m}'&&!document.querySelector('.tinta')", 8))
        if k == 0: foto("21-aparencia")
    ok("claro e escuro dez vezes", certo == 10, certo); P.ritmo("aparência"); sh("input keyevent 4"); time.sleep(1); sh("input keyevent 4"); time.sleep(1.5)
def icone():
    P.js("location.hash='#/ajustes'"); time.sleep(2); P.toca("[data-view=ajustes] [data-a='go:aparencia']"); time.sleep(1.5); P.js("document.querySelector('[data-view=aparencia] [data-a=icone]').click()"); time.sleep(2); P.js("document.querySelector(\"[data-view=icone] [data-a='i:lua']\").click()"); time.sleep(1.5); foto("22-icones")
    sh("input keyevent 3"); time.sleep(5); q = sh("cmd package resolve-activity --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER com.looply.teste"); ok("ícone da tela inicial trocado", "Icone_lua" in q, q.strip()[-90:]); sh("input swipe 540 1900 540 500 300"); time.sleep(3); foto("23-gaveta"); sh("input keyevent 3"); time.sleep(1)
    sh("am start -n com.looply.teste/.Icone_lua"); time.sleep(4); ok("abre pelo ícone novo", P.espera("Boolean(document.querySelector('#dock:not([hidden])'))", 15) or P.liga() and P.espera("Boolean(document.querySelector('#dock:not([hidden])'))", 20))
    P.js("import([...document.querySelectorAll('link[rel=modulepreload]')].find(l=>l.href.endsWith('/icone.js')).href).then(m=>m.troca('original'))"); time.sleep(1); sh("input keyevent 3"); time.sleep(5); q = sh("cmd package resolve-activity --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER com.looply.teste"); ok("volta ao ícone original", "MainActivity" in q, q.strip()[-90:]); sh("am start -n com.looply.teste/.MainActivity"); time.sleep(4); P.espera("Boolean(document.querySelector('#dock:not([hidden])'))", 15)
def voltar():
    P.toca("#dock [data-tab=musica]"); time.sleep(1.5); sh("input keyevent 4"); ok("voltar em outra aba leva ao início", P.espera("document.body.dataset.tab==='inicio'", 8)); time.sleep(1); sh("input keyevent 4"); time.sleep(2); t = topo(); ok("voltar no início sai do aplicativo", not any("looply" in x for x in t), t)
    sh("am start -n com.looply.teste/.MainActivity"); time.sleep(3); ok("reabre onde estava", P.espera("Boolean(document.querySelector('#dock:not([hidden])'))", 12))
def musica():
    P.toca(".es-f [data-a=musica]"); ok("lista de músicas", P.espera("document.querySelectorAll('.mu-i').length>3", 30), P.js("document.querySelectorAll('.mu-i').length")); time.sleep(1); foto("11-musicas"); P.toca('.sheet [data-a^="usa:"]'); ok("música toca no estúdio", P.espera(MUSICA, 25)); foto("12-com-musica"); P.toca(".estudio [data-a=pronto]", t=8); ok("música no momento", P.espera("Boolean(document.querySelector('.es-f [data-a=musica].tem'))", 8))
def publica(nome):
    n = P.js("LooplyTeste.db().stories.length"); P.toca(".es-p [data-a=pub]"); ok("publica " + nome, P.espera(f"LooplyTeste.db().stories.length>{n}", 60)); time.sleep(3)
def assiste(nome, som=True):
    P.js("location.hash='#/agora/'+LooplyTeste.db().stories.at(-1).id"); ok("abre " + nome, P.espera("Boolean(document.querySelector('.story'))", 15)); time.sleep(2.5); foto("13-" + nome.replace(" ", "-"))
    if som: ok("som ao assistir " + nome, P.espera(MUSICA, 20))
    sh("input keyevent 4"); time.sleep(1.5); ok("som para ao fechar", not P.js(MUSICA))
def video():
    P.toca(".sts button"); P.toca(".ag [data-a=video]"); time.sleep(6); foto("14-camera-video"); toca("NEXT", "Next", espera=2); toca("Shutter", "com.android.camera2:id/shutter_button", espera=12); time.sleep(4); toca("Shutter", "com.android.camera2:id/shutter_button", espera=8); time.sleep(4); toca("Done", "com.android.camera2:id/done_button", espera=12); time.sleep(5)
    ok("vídeo volta para o estúdio", P.espera("document.querySelector('.estudio video.es-m')?.videoWidth", 20)); ok("vídeo toca", P.espera("document.querySelector('.estudio video.es-m')?.currentTime>.4", 15)); foto("15-video")
def recebe():
    sh("am start -n com.looply.teste/.MainActivity -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT 'Olha https://youtu.be/aqz-KE-bpKQ'"); ok("recebe link de outro aplicativo", P.espera("Boolean(document.querySelector('.rcb'))", 15)); foto("16-link-recebido"); P.toca("[data-a=sheet-x]"); time.sleep(1)
    adb("push", "provas/7-editor.png", "/sdcard/Pictures/teste.png"); sh("content call --uri content://media --method scan_volume --arg external_primary"); time.sleep(3); u = re.findall(r"_id=(\d+)", sh("content query --uri content://media/external/images/media --projection _id"))
    if not ok("há foto na galeria do aparelho", u): return
    sh(f"am start -n com.looply.teste/.MainActivity -a android.intent.action.SEND -d content://media/external/images/media/{u[-1]} -t image/png --eu android.intent.extra.STREAM content://media/external/images/media/{u[-1]} --grant-read-uri-permission"); ok("recebe foto de outro aplicativo", P.espera("document.querySelector('.sheet .adi img')?.naturalWidth", 20)); time.sleep(2.5); foto("17-foto-recebida"); P.toca(".sheet [data-a=wn]"); ok("foto recebida abre no Why Now", P.espera("document.querySelector('.estudio .es-m')?.naturalWidth", 15)); time.sleep(3); foto("18-foto-no-why-now"); sh("input keyevent 4"); time.sleep(1.5)

# o emulador acabou de ligar: espera ele sossegar e não deixa avisos de outros aplicativos cobrirem a tela
sh("settings put global hide_error_dialogs 1"); fim = time.time() + 150
while time.time() < fim:
    c = re.findall(r"^\s*([\d.]+)", sh("cat /proc/loadavg"))
    if c and float(c[0]) < 5: break
    time.sleep(5)
for t in ("Wait", "Close app"):
    if any(n.get("text") == t for n in nos()): toca(t, espera=3)
diz("carga do emulador", sh("cat /proc/loadavg").strip())
diz(adb("install", "-r", "-g", "Looply-Teste.apk").decode()); sh("pm revoke com.looply.teste android.permission.CAMERA")
sh("svc wifi enable; svc data enable")
for _ in range(60):
    if "1 received" in sh("ping -c 1 -W 2 soumoiss.github.io"): break
    time.sleep(2)
sh("am start -n com.looply.teste/.MainActivity"); time.sleep(12); foto("1-abriu"); ok("depurador", P.liga()); ok("página carregou", P.espera("Boolean(window.LooplyTeste&&document.querySelector('.quick'))", 60))
diz("versão no ar:", P.js("fetch('versao.json').then(r=>r.json()).then(x=>x.v).catch(e=>String(e))"), "aparelho:", P.js("[innerWidth,innerHeight,devicePixelRatio,navigator.userAgent].join(' ')"))
P.js("(()=>{const Q=HTMLMediaElement.prototype,o=Q.play;window.__m=[];Q.play=function(){if(this instanceof Audio&&!window.__m.includes(this))window.__m.push(this);return o.call(this)}})()")
P.js("(()=>{window.__ev=[];for(const n of ['pointerdown','pointerup','pointercancel','click','contextmenu'])addEventListener(n,e=>__ev.push([Math.round(performance.now()),n,String(e.target.closest?.('[data-a],[data-x]')?.outerHTML||e.target.outerHTML||'').slice(0,60)]),true)})()")
ok("entra", P.toca(".quick button", 1, 40)); P.espera("Boolean(document.querySelector('#dock:not([hidden])'))", 30); time.sleep(4); foto("2-inicio")
for f in [camera, desenho, figurinhas, musica, lambda: guarda("a foto"), lambda: publica("a foto"), lambda: assiste("a foto"), recebe, video, lambda: publica("o vídeo"), lambda: assiste("o vídeo", False), voltar, aparencia, icone, efeitos]:
    if time.time() > LIMITE: ok(getattr(f, "__name__", "passo"), False, "sem tempo"); continue
    t0 = time.time()
    try: f()
    except Exception as e: ok(getattr(f, "__name__", "passo"), False, repr(e)[:300]); foto("erro-" + getattr(f, "__name__", "passo").strip("<>"))
    diz(f"      ({time.time() - t0:.0f} s)")
diz("erros da página:", P.erros[:12] or "nenhum"); diz("FALHAS:", FALHAS or "nenhuma"); LOG.write(adb("logcat", "-d", "-t", "400", "*:E").decode(errors="ignore")[-8000:]); LOG.close()
raise SystemExit(1 if FALHAS else 0)
