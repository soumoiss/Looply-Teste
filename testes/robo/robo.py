# percorre o aplicativo sozinho: toca em cada botão, menu, campo e interruptor de cada tela e anota qualquer erro
import sys,os,json,time,re
from comum import *
from playwright.sync_api import sync_playwright
QUEM=sys.argv[1]; SEM=sys.argv[2].split(","); NOME=sys.argv[3] if len(sys.argv)>3 else QUEM+"-"+SEM[0].strip("#/").replace("/","-"); LIM=float(os.environ.get("MIN","12"))*60; T0=time.time(); SAI=os.environ.get("SAI",AQUI+"/saida"); os.makedirs(SAI,exist_ok=True)
PULA={"sair","quick","teste","zera","apk","de-novo","tab","back","x","sheet-x","vw-x","login"}  # voltar e fechar são usados o tempo todo pelo próprio robô
LISTA=r"""()=>{
 for(const t of 'alnicsxev')for(const e of document.querySelectorAll('[data-robo-'+t+']'))e.removeAttribute('data-robo-'+t);
 const vis=e=>{const r=e.getBoundingClientRect();if(r.width<3||r.height<3||e.disabled)return false;const s=getComputedStyle(e);return s.visibility!=='hidden'&&s.pointerEvents!=='none'&&+s.opacity>.05&&!e.closest('[hidden]')};
 const over=[...document.querySelectorAll('#over>.veil,#over>.viewer,#over>.call')].filter(vis),pilha=[...document.querySelectorAll('#stack>*')],topo=over.at(-1)||pilha.at(-1)||document.querySelector('#auth')||document.querySelector('#tabs>section:not([hidden])');if(!topo)return {s:'?',l:[]};
 const nome=e=>e.classList.contains('menu-veil')?'menu':e.classList.contains('alert-veil')?'aviso:'+(e.querySelector('h3')?.textContent||''):e.dataset.view||(e.querySelector('.sheet-h h2,.sheet-h h1,h2')?.textContent||e.className).slice(0,24);
 const s=[document.body.dataset.tab,...pilha.map(nome),...over.map(nome)].join('>'),c=nome(topo),l=[],vistos={};
 const poe=(e,k,t)=>{const id=c+'|'+t+'|'+k;vistos[id]=(vistos[id]||0)+1;if(vistos[id]>2)return;e.setAttribute('data-robo-'+t,id+'|'+vistos[id]);const a=e.dataset.a||e.dataset.l||'';l.push([id+'|'+vistos[id],t,k,/:[0-9a-f-]{8,}|:\d+$/.test(a)?1:0])};
 for(const e of topo.querySelectorAll('[data-a],[data-l],[data-n],[data-i],[data-c],form[data-s],.alert button,[data-x],[data-e]')){if(!vis(e))continue;const d=e.dataset;if(d.n!==undefined&&c==='menu')poe(e,(e.querySelector('span')?.textContent||d.n).slice(0,30),'n');else if(d.x!==undefined)poe(e,d.x.split(':')[0],'x');else if(d.e!==undefined&&!d.a)poe(e,'reacao','e');else if(c.startsWith('aviso'))poe(e,e.textContent||'campo','v');if(d.a)poe(e,d.a.split(':')[0]+(/^(go|t|f|fi|tr|v|modo|tipo|ordem|aba|m)$/.test(d.a.split(':')[0])?':'+d.a.split(':')[1]:''),'a');if(d.l)poe(e,d.l.split(':')[0],'l');if(d.i!==undefined&&d.a===undefined)poe(e,d.i.split(':')[0],'i');if(d.c!==undefined){if(/INPUT|SELECT|TEXTAREA/.test(e.tagName))poe(e,d.c.split(':')[0],'c');else if(d.a===undefined)poe(e,d.c[0]==='#'?'cor':d.c.split(':')[0],'x')}if(e.tagName==='FORM')poe(e,d.s.split(':')[0],'s')}
 const pr=[];const tx=(topo.innerText||'')+' '+[...topo.querySelectorAll('input,textarea')].map(i=>i.value+' '+i.placeholder).join(' ');for(const m of tx.match(/\b(undefined|NaN|null|Invalid Date|Infinity)\b|\[object \w+\]|\$\{/g)||[])pr.push('texto '+m+' em "'+tx.slice(Math.max(0,tx.indexOf(m)-40),tx.indexOf(m)+30).replace(/\s+/g,' ')+'"');
 if(document.documentElement.scrollWidth>innerWidth+1)pr.push('página mais larga que a tela '+document.documentElement.scrollWidth);
 for(const e of [topo,...topo.querySelectorAll('.scroll,.sheet,.sheet-b')]){const o=getComputedStyle(e).overflowX;if(e.scrollWidth>e.clientWidth+2&&o!=='hidden'&&o!=='clip'&&e.clientWidth>0&&!e.matches('.hs,[data-hs]'))pr.push('sobra na largura '+(e.className||e.tagName).toString().slice(0,30)+' '+e.scrollWidth+'>'+e.clientWidth)}
 for(const i of topo.querySelectorAll('img')){if(i.complete&&!i.naturalWidth&&i.getAttribute('src')&&vis(i))pr.push('imagem quebrada '+(i.dataset.m||i.src).slice(0,70))}
 return {s,c,l,pr}}"""
PREENCHE=r"""f=>{const v=i=>i.type==='password'?'senha-nova-9':i.type==='email'?'a@b.co':i.type==='url'?'https://youtu.be/aqz-KE-bpKQ':i.type==='number'?'3':i.type==='datetime-local'?new Date(Date.now()+864e5*2).toISOString().slice(0,16):i.type==='date'?new Date(Date.now()+864e5*2).toISOString().slice(0,10):i.type==='time'?'18:30':i.name==='u'?'teste'+Math.floor(Math.random()*9999):'Teste do robô';for(const i of f.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]),textarea')){if(i.value&&!i.required)continue;if(i.value&&i.name==='u')continue;i.value=v(i);i.dispatchEvent(new Event('input',{bubbles:true}))}}"""
import re
feitos=set(); erros=[]
INI=len(feitos); ABERTAS=[]; passos=0; revistos=set()
with sync_playwright() as p:
    b,c=abrir(p)
    pg=c.new_page(); ult=["início"]; log=[]
    def nota(t,x):
        x=str(x)
        if any(s in x for s in ("navigator.vibrate","GL Driver","GPU stall","ERR_FAILED","net::ERR","Permissions policy","autoplay","The AudioContext","play() request was interrupted","AbortError","Failed to load resource","willReadFrequently","Allow attribute","WebGL")): return
        erros.append((t,x[:260],ult[-1])); print("ERRO",t,x[:260],"| em:",ult[-1],flush=True)
    pg.on("pageerror",lambda e:nota("pagina",e)); pg.on("console",lambda m:nota(m.type,m.text) if m.type in("error","warning") and (not m.location.get("url") or "soumoiss.github.io" in m.location["url"]) else None); pg.on("response",lambda r:nota("http",f"{r.status} {r.url[:160]}") if r.status>=400 and "soumoiss.github.io" in r.url and "__cob" not in r.url else None)
    def arq(fc):
        try: fc.set_files([M+"video.mp4"] if "video" in (fc.element.get_attribute("accept") or "") and "image" not in (fc.element.get_attribute("accept") or "") else [M+"foto.jpg"])
        except Exception as e: print("arquivo",e)
    pg.on("filechooser",arq); c.on("page",lambda q:q.close() if q!=pg else None); W=pg.wait_for_timeout; pg.set_default_timeout(5000)
    dentro=[False]
    def entra():
        if dentro[0]:
            pg.goto(B)
            try: pg.wait_for_selector("#dock:not([hidden])",timeout=12000); W(700); return
            except Exception: pass
        entrar(pg,QUEM); dentro[0]=True; W(700)
    vistosp=set(); telas=set()
    def est():
        for _ in range(3):
            try:
                r=pg.evaluate(LISTA)
                # uma foto de cada tela nova, para olhar depois
                t_=re.sub(r"[^A-Za-zÀ-ÿ0-9]+","-",r["c"])[:30]
                if t_ not in telas and len(telas)<70:
                    telas.add(t_); W(900)
                    try: pg.screenshot(path=f"{SAI}/{NOME}-tela-{t_}.jpg",type="jpeg",quality=62)
                    except Exception: pass
                    r=pg.evaluate(LISTA)
                for q in r.get("pr",[]):
                    k=(r["c"],re.sub(r"[0-9]+","#",q)[:60])
                    if k not in vistosp:
                        vistosp.add(k); print("VISUAL",r["s"],"|",q,"| em:",ult[-1],flush=True)
                        try: pg.screenshot(path=f"{SAI}/{NOME}-v{len(vistosp)}.png")
                        except Exception: pass
                return r
            except Exception: W(500)
        return {"s":"?","c":"?","l":[]}
    def age(i,t,k):
        global passos
        passos+=1; ult.append(i); e=pg.locator(f'[data-robo-{t}="{i}"]').first
        for _ in range(5):
            if pg.evaluate("([i,t])=>Boolean(document.querySelector(`[data-robo-${t}=\"${CSS.escape(i)}\"]`))",[i,t]): break
            W(260); est()
        else: print("  sumiu",i); return False
        try:
            if t=="s": e.evaluate(PREENCHE); W(250); q=e.locator("button:not([type=button])"); (q.last if q.count() else e).evaluate("b=>b.tagName==='FORM'?b.requestSubmit():b.click()"); W(700); return True
            if t=="i": e.evaluate("i=>{if(i.type==='range'){i.value=(+i.min||0)+((+i.max||100)-(+i.min||0))*.7}else if(i.type==='checkbox'){i.click();return}else i.value=i.type==='datetime-local'?new Date(Date.now()+2e8).toISOString().slice(0,16):i.type==='date'?new Date(Date.now()+2e8).toISOString().slice(0,10):i.type==='search'?'a':'teste';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))}"); W(450); return True
            if t=="c": e.evaluate("i=>{if(i.type==='checkbox')i.click();else if(i.tagName==='SELECT'){i.selectedIndex=(i.selectedIndex+1)%i.options.length;i.dispatchEvent(new Event('change',{bubbles:true}))}else{i.value=i.type==='range'?i.max:i.value||'teste';i.dispatchEvent(new Event('change',{bubbles:true}))}}"); W(450); return True
            try: e.scroll_into_view_if_needed(timeout=1500); q=e.bounding_box(timeout=4000)
            except Exception: e.evaluate("b=>b.click()",timeout=6000); W(700); return True
            if not q: return False
            x,y=q["x"]+q["width"]/2,q["y"]+q["height"]/2; x=min(max(x,4),LARG-4); y=min(max(y,4),ALT-4)
            if t=="l": pg.mouse.click(x,y,button="right")
            else:
                em=pg.evaluate("([x,y,i,t])=>{const e=document.elementFromPoint(x,y),q=document.querySelector('[data-robo-'+t+'=\"'+CSS.escape(i)+'\"]');return Boolean(e&&q&&(q===e||q.contains(e)))}",[x,y,i,t])
                if em: pg.touchscreen.tap(x,y) if CEL else pg.mouse.click(x,y)
                else: e.evaluate("b=>b.click()")
            W(520); return True
        except Exception as ex: print("  não deu",i,str(ex)[:90].replace("\n"," ")); return False
    def volta(): 
        pg.evaluate("history.back()"); W(480)
        a=est()
        if a["c"].startswith("aviso"): pg.locator(".alert-veil .b").last.click(); W(480)
    def explora(caminho,fundo):
        base=est(); assin=base["s"]
        if fundo>7 or assin in ABERTAS: return
        ABERTAS.append(assin)
        try: explora_(caminho,fundo,assin)
        finally: ABERTAS.remove(assin)
    def explora_(caminho,fundo,assin):
        vazio=0; abriu=time.time()
        while time.time()-T0<LIM:
            a=est()
            if a["s"]!=assin:
                n=0
                while a["s"]!=assin and a["s"].startswith(assin) and n<6: volta(); a=est(); n+=1
                if a["s"]!=assin:
                    # recomeça e refaz o caminho até esta tela
                    try: entra()
                    except Exception as ex: print("recomeço falhou",str(ex)[:120]); return
                    for i,t,k in caminho: est(); age(i,t,k)
                    a=est()
                    if a["s"]!=assin: return
            falta=[x for x in a["l"] if x[0] not in feitos and x[2].split(":")[0] not in PULA]
            if not falta:
                # limpa buscas e filtros e passa de novo pelas abas internas: outro conteúdo pode aparecer
                troca=[x for x in a["l"] if (re.match(r"^(t|f|fi|aba|v|modo|tipo|tab|c|m):",x[2]) or x[2] in("limpa","tab")) and (assin,x[0]) not in revistos]
                if pg.evaluate("(()=>{const l=[...document.querySelectorAll('input[type=search]')].filter(i=>i.value&&i.offsetParent);l.forEach(i=>{i.value='';i.dispatchEvent(new Event('input',{bubbles:true}))});return l.length})()"): W(500); continue
                if not troca:
                    # a tela pode ainda estar chegando (envelope abrindo, lista carregando)
                    if vazio<2: vazio+=1; W(1500 if time.time()-abriu<9 else 300); continue
                    return
                revistos.add((assin,troca[0][0])); age(*troca[0][:3]); continue
            apaga=lambda k:any(z in k.lower() for z in("apag","exclu","limpar","remover","sair","zerar","tirar")) or k.lower() in("del","rm","limpa","x","drop")
            falta.sort(key=lambda x:(apaga(x[2]),x[1] in("i","c"),x[1]=="s",-x[3],x[1]!="l")); i,t,k=falta[0][:3]; feitos.add(i)
            if not age(i,t,k): continue
            d=est()
            if d["s"]!=assin and d["s"] not in ABERTAS and not assin.startswith(d["s"]) and (d["s"].startswith(assin) or any(x[0] not in feitos and x[2].split(":")[0] not in PULA for x in d["l"])): explora(caminho+[(i,t,k)],fundo+1)
    entra()
    for aba in SEM:
        try:
            if aba.startswith("#"): cam=[]; pg.evaluate("h=>{location.hash=h}",aba); W(900)
            else: pg.locator(f'#dock [data-tab={aba}]').click(); W(900)
            a=est(); i0=f"aba {aba}"; ult.append(i0)
            # refazer o caminho de uma aba começa por ela
            def raiz(aba=aba):
                pg.locator(f'#dock [data-tab={aba}]').click() if not aba.startswith("#") else pg.evaluate("h=>{location.hash=h}",aba); W(700)
            _entra=entra
            def entra(_e=_entra,r=raiz): _e(); r()
            explora([],0); entra=_entra; print(f"== {aba}: {len(feitos)} ações, {len(erros)} erros, {round(time.time()-T0)} s",flush=True); entra()
        except Exception as ex: print("parou em",aba,str(ex)[:300].replace("\n"," ")); entra=_entra if "_entra" in dir() else entra; entra()
    print("total",len(feitos),"ações,",passos,"toques, erros",len(erros)); json.dump([sorted(feitos),erros],open(f"{SAI}/{NOME}.json","w"),ensure_ascii=False); b.close()
