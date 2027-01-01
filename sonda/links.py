# o ajudante de links, visto do site de verdade
from playwright.sync_api import sync_playwright
JS='''async()=>{const o={},L="https://looply-links.s0upoetamoiss.workers.dev",t=async(n,f)=>{try{o[n]=await f()}catch(e){o[n]="erro "+e.message}},W="https://widgets.pinterest.com/v3/pidgets/";
await t("foto",async()=>{const u=await(await fetch(W+"users/pinterest/pins/")).json();const s=u.data.pins[0].images["564x"].url;const l=[];for(const q of [s,s.replace("/564x/","/originals/"),s.replace("/564x/","/736x/")]){const r=await fetch(L+"/foto?u="+encodeURIComponent(q));const b=await r.blob();l.push([r.status,b.type,b.size])}return l});
await t("quadros",async()=>{const u=await(await fetch(W+"users/pinterest/pins/")).json();const q=[...new Set(u.data.pins.map(p=>p.board&&p.board.url))];const l=[];for(const b of q.slice(0,5)){const r=await fetch(W+"boards"+b+"pins/");const j=await r.json();l.push([b,r.status,j.data&&j.data.pins&&j.data.pins.length]);const z=await fetch(L+"/pasta?u="+encodeURIComponent(b));const k=await z.json();l.push(["rss",z.status,k.nome,k.pins&&k.pins.length,k.pins&&k.pins[0]])}return l});
await t("pessoa comum",async()=>{const l=[];for(const n of ["nasa","natgeo","canva"]){const r=await fetch(W+"users/"+n+"/pins/");const j=await r.json();l.push([n,r.status,j.data&&j.data.pins.length,j.data&&j.data.user&&Object.keys(j.data.user),j.data&&[...new Set(j.data.pins.map(p=>p.board&&p.board.url))].slice(0,4)])}return l});
await t("curto",async()=>{const l=[];for(const u of ["https://pin.it/4XcCkSa","https://spotify.link/hRkBrwub9xb"]){const r=await fetch(L+"/vai?u="+encodeURIComponent(u));l.push([r.status,await r.text()])}return l});
await t("fora da lista",async()=>{const r=await fetch(L+"/foto?u="+encodeURIComponent("https://example.com/a.png"));return [r.status,await r.text()]});
return o}'''
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome"); g=b.new_page(); g.goto("https://soumoiss.github.io/Looply/"); g.wait_for_timeout(1500)
    for k,v in g.evaluate(JS).items(): print(k,"=>",v,flush=True)
    b.close()
