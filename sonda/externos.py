import json,urllib.request,hmac,hashlib,base64,time
def pega(u,h={}):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36","Origin":"https://soumoiss.github.io",**h}),timeout=20); b=r.read(400000); return r.status,dict((k.lower(),v) for k,v in r.headers.items() if k.lower() in("content-type","access-control-allow-origin","x-frame-options","content-security-policy")),b.decode("utf8","replace")
    except Exception as e: return "ERRO",str(e)[:160],getattr(e,"read",lambda *a:b"")(300)
print("----- robô")
for u in ["https://www.pinterest.com/pinterest/feed.rss","https://br.pinterest.com/pinterest/feed.rss","https://www.pinterest.com/pinterest/official-news.rss","https://widgets.pinterest.com/v3/pidgets/users/pinterest/pins/","https://api.pinterest.com/v3/pidgets/users/pinterest/pins/","https://www.pinterest.com/oembed.json?url=https://www.pinterest.com/pin/99360735500167749/","https://assets.pinterest.com/ext/embed.html?id=99360735500167749","https://open.spotify.com/oembed?url=https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M","https://open.spotify.com/oembed?url=https://open.spotify.com/user/spotify","https://open.spotify.com/embed/iframe-api/v1","https://open.spotify.com/embed/user/spotify","https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M"]:
    s,h,b=pega(u); print("##",u); print("  ",s,json.dumps(h)[:400] if isinstance(h,dict) else h); print("  ",(b if isinstance(b,str) else b.decode("utf8","replace"))[:500].replace("\n"," ")); 
    if "pidgets" in u and s==200:
        try: d=json.loads(b)["data"]; print("   pins:",len(d.get("pins",[])),json.dumps(d["pins"][0])[:900])
        except Exception as e: print("   ",e)
    if "rss" in u and s==200: print("   itens:",b.count("<item>"),b[b.find("<item>"):][:700].replace("\n"," "))
t=str(int(time.time())+86400); cred=base64.b64encode(hmac.new(b"openrelayprojectsecret",t.encode(),hashlib.sha1).digest()).decode()
S={"openrelay80":["turn:openrelay.metered.ca:80","openrelayproject","openrelayproject"],"openrelay443":["turn:openrelay.metered.ca:443","openrelayproject","openrelayproject"],"openrelay443tcp":["turn:openrelay.metered.ca:443?transport=tcp","openrelayproject","openrelayproject"],"static80":["turn:staticauth.openrelay.metered.ca:80",t,cred],"static443":["turn:staticauth.openrelay.metered.ca:443",t,cred],"static443tcp":["turn:staticauth.openrelay.metered.ca:443?transport=tcp",t,cred],"statictls":["turns:staticauth.openrelay.metered.ca:443?transport=tcp",t,cred],"freestun":["turn:freestun.net:3478","free","free"],"freestuntls":["turns:freestun.net:5349","free","free"]}
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome"); pg=b.new_page(); pg.goto("https://soumoiss.github.io/Looply-Teste/")
    for n,(u,us,c) in S.items():
        r=pg.evaluate("""async([u,us,c])=>{const k={iceTransportPolicy:'relay',iceServers:[{urls:u,username:us,credential:c}]},a=new RTCPeerConnection(k),z=new RTCPeerConnection(k),er=[],ca=[];a.onicecandidateerror=e=>er.push(e.errorCode+' '+e.errorText);a.onicecandidate=e=>{if(e.candidate){ca.push(e.candidate.candidate);z.addIceCandidate(e.candidate).catch(()=>{})}};z.onicecandidate=e=>e.candidate&&a.addIceCandidate(e.candidate).catch(()=>{});const d=a.createDataChannel('x');let ok=false;const ab=new Promise(r=>d.onopen=()=>{ok=true;r()});await a.setLocalDescription(await a.createOffer());await z.setRemoteDescription(a.localDescription);await z.setLocalDescription(await z.createAnswer());await a.setRemoteDescription(z.localDescription);await Promise.race([ab,new Promise(r=>setTimeout(r,12000))]);return{abriu:ok,cand:ca.slice(0,2),er:er.slice(0,2)}}""",[u,us,c]); print("TURN",n,json.dumps(r))
    b.close()
print("fim")
