# o que Spotify e Pinterest deixam um site fazer de graça, visto de um Chrome de verdade
from playwright.sync_api import sync_playwright
JS='''async()=>{const o={};const t=async(n,f)=>{try{o[n]=await f()}catch(e){o[n]="erro "+e.message}};
const S="https://open.spotify.com/";
for(const [k,u] of Object.entries({playlist:S+"playlist/37i9dQZF1DXcBWIGoYBM5M",playlistBR:S+"intl-pt/playlist/37i9dQZF1DX0FOF1IUWK1W?si=abc",album:S+"album/4aawyAB9vmqN3uQ7FjRGTy",artista:S+"artist/3WrFJ7ztbogyGnTHbHJFl2",musica:S+"track/11dFghVXANMlKmJXsNCbNl",podcast:S+"show/38bS44xjbVVZ3No3ByF1dJ",episodio:S+"episode/7makk4oTQel546B0PZlDM5"})) await t("sp "+k,async()=>{const r=await fetch(S+"oembed?url="+encodeURIComponent(u));const j=await r.json();return [r.status,j.title,(j.thumbnail_url||"").slice(0,60),j.height,(j.iframe_url||"").slice(0,90)]});
await t("sp capa cors",async()=>{const j=await(await fetch(S+"oembed?url="+encodeURIComponent(S+"playlist/37i9dQZF1DXcBWIGoYBM5M"))).json();const r=await fetch(j.thumbnail_url);return [r.status,r.headers.get("content-type"),(await r.blob()).size]});
await t("sp link curto",async()=>{const r=await fetch("https://spotify.link/abc");return [r.status,r.url]});
await t("sp token cors",async()=>{const r=await fetch("https://accounts.spotify.com/api/token",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:"grant_type=refresh_token&refresh_token=x&client_id=y"});return [r.status,(await r.text()).slice(0,120)]});
const W="https://widgets.pinterest.com/v3/pidgets/";
await t("pi usuario",async()=>{const r=await fetch(W+"users/pinterest/pins/");const j=await r.json();const p=j.data.pins;return [r.status,p.length,Object.keys(j.data),Object.keys(p[0]),p[0].images,p[0].board&&p[0].board.url,p[0].dominant_color]});
await t("pi quadro",async()=>{const u=await(await fetch(W+"users/pinterest/pins/")).json();const b=u.data.pins[0].board.url;const r=await fetch(W+"boards"+b+"pins/");const j=await r.json();return [b,r.status,j.data&&j.data.pins&&j.data.pins.length,Object.keys(j.data||{}),j.data.board]});
await t("pi nao existe",async()=>{const r=await fetch(W+"users/nao_existe_looply_9z/pins/");return [r.status,(await r.text()).slice(0,200)]});
await t("pi pin",async()=>{const u=await(await fetch(W+"users/pinterest/pins/")).json();const i=u.data.pins[0].id;const r=await fetch(W+"pins/info/?pin_ids="+i);return [r.status,(await r.text()).slice(0,300)]});
await t("pi imagem cors",async()=>{const u=await(await fetch(W+"users/pinterest/pins/")).json();const l=[];const s=u.data.pins[0].images["237x"]||Object.values(u.data.pins[0].images)[0];for(const q of [s.url,s.url.replace(/\\/\\d+x\\//,"/564x/"),s.url.replace(/\\/\\d+x\\//,"/736x/"),s.url.replace(/\\/\\d+x\\//,"/originals/")]){try{const r=await fetch(q);l.push([q,r.status,r.headers.get("content-type"),(await r.blob()).size])}catch(e){l.push([q,"sem cors"])}}return l});
await t("pi curto",async()=>{const r=await fetch("https://pin.it/1abc");return [r.status,r.url]});
await t("pi rss",async()=>{const r=await fetch("https://www.pinterest.com/pinterest/feed.rss");return r.status});
return o}'''
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome"); g=b.new_page(); g.goto("https://soumoiss.github.io/Looply/"); g.wait_for_timeout(2000)
    for k,v in g.evaluate(JS).items(): print(k,"=>",v,flush=True)
    for n,u in {"embed playlist":"https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M?theme=0","embed artista":"https://open.spotify.com/embed/artist/3WrFJ7ztbogyGnTHbHJFl2"}.items():
        g.evaluate("u=>{document.body.innerHTML='<iframe id=f width=380 height=420 allow=\"autoplay;encrypted-media\"></iframe>';document.getElementById('f').src=u}",u); g.wait_for_timeout(6000); f=g.frames[-1]
        try: print(n,"=>",f.evaluate("document.body.innerText.slice(0,260)"))
        except Exception as e: print(n,"erro",e)
    b.close()
