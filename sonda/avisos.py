import json,subprocess as sp,urllib.request,time
def http(m,u,b=None,h={}):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,data=b,method=m,headers={"origin":"https://soumoiss.github.io","content-type":"application/json","user-agent":"Mozilla/5.0",**h}),timeout=20); return r.status,r.read(300).decode()
    except urllib.error.HTTPError as e: return e.code,e.read(200).decode()
    except Exception as e: return "ERRO",str(e)
print("----- robô"); P="https://looply-android-push.s0upoetamoiss.workers.dev"; L="https://looply-original-realtime-staging.s0upoetamoiss.workers.dev"
print("avisos /health",http("GET",P+"/health"))
for r in ("call-ring","chat-notify","activity-drain"): print(r,http("POST",P+"/"+r,b"{}"))
for r in ("realtime-ticket","hub-ticket","ponte-ticket"): print(r,http("POST",L+"/api/"+r,b"{}"))
K=json.loads(sp.run(["node","-e","(async()=>{const k=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign']);const b=x=>Buffer.from(x).toString('base64url');console.log(JSON.stringify({p:b(await crypto.subtle.exportKey('raw',k.publicKey)),d:(await crypto.subtle.exportKey('jwk',k.privateKey)).d}))})()"],capture_output=True,text=True).stdout)
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context("/tmp/perfil",channel="chrome",headless=False,args=["--no-first-run"],permissions=["notifications"],viewport={"width":412,"height":800}); pg=c.new_page(); pg.goto("https://soumoiss.github.io/Looply/"); pg.wait_for_timeout(5000)
    print("permissão",pg.evaluate("Notification.permission"),"versão",pg.evaluate("fetch('versao.json').then(r=>r.text())"))
    try:
        s=pg.evaluate("""async k=>{const r=await navigator.serviceWorker.ready,u=Uint8Array.from(atob(k.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));const s=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u});return JSON.stringify(s)}""",K["p"]); print("inscrição",s[:120])
        j=json.loads(s); a=json.dumps({"endpoint":j["endpoint"],"p256dh":j["keys"]["p256dh"],"auth":j["keys"]["auth"]}); pg.goto("about:blank"); pg.wait_for_timeout(800)
        for d in ({"title":"Sofia Mar · Sábado","body":"bora pra praia?","kind":"message","conversationId":"11111111-1111-4111-8111-111111111111"},{"title":"Davi Rocha","body":"Enviou uma carta para você: “Pra você”","kind":"letter","resourceId":"11111111-1111-4111-8111-111111111112"},{"title":"Chamada de vídeo","body":"Nina está ligando por vídeo","kind":"call","conversationId":"11111111-1111-4111-8111-111111111113"}):
            print("envio",sp.run(["node","--input-type=module","-e","import {sendWeb} from './sonda/push.mjs';const [a,d,p,k]=process.argv.slice(1);const r=await sendWeb({VAPID_PUBLIC_KEY:p,VAPID_PRIVATE_KEY:k},a,JSON.parse(d));console.log(r.status,await r.text())","--",a,json.dumps(d),K["p"],K["d"]],capture_output=True,text=True))
        pg.wait_for_timeout(9000); pg.goto("https://soumoiss.github.io/Looply/"); pg.wait_for_timeout(2500); n=pg.evaluate("navigator.serviceWorker.ready.then(r=>r.getNotifications()).then(l=>l.map(x=>[x.title,x.body,x.data?.url,x.tag]))"); print("chegaram",len(n),json.dumps(n,ensure_ascii=False))
    except Exception as e: print("ERRO",str(e)[:600])
    c.close()
print("fim")
