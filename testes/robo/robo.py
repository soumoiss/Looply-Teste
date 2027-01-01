# percorre o aplicativo sozinho: toca em cada botão, menu, campo e interruptor de cada tela e anota qualquer erro
import sys,os,json,time,re
from comum import *
from playwright.sync_api import sync_playwright
QUEM=sys.argv[1]; SEM=sys.argv[2].split(","); NOME=sys.argv[3] if len(sys.argv)>3 else QUEM+"-"+SEM[0].strip("#/").replace("/","-"); LIM=float(os.environ.get("MIN","12"))*60; T0=time.time(); SAI=os.environ.get("SAI",AQUI+"/saida"); os.makedirs(SAI,exist_ok=True)
PULA={"sair","quick","teste","zera","apk","de-novo","tab","back","x","sheet-x","vw-x","login"}  # voltar e fechar são usados o tempo todo pelo próprio robô
LISTA=r"""()=>{
 window.__robo={};
 const vis=e=>{const r=e.getBoundingClientRect();if(r.width<3||r.height<3||e.disabled)return false;const s=getComputedStyle(e);return s.visibility!=='hidden'&&s.pointerEvents!=='none'&&+s.opacity>.05&&!e.closest('[hidden]')};
 const over=[...document.querySelectorAll('#over>.veil,#over>.viewer,#over>.call')].filter(vis),pilha=[...document.querySelectorAll('#stack>*')],topo=over.at(-1)||pilha.at(-1)||document.querySelector('#auth')||document.querySelector('#tabs>section:not([hidden])');if(!topo)return {s:'?',l:[]};
 const nome=e=>e.classList.contains('menu-veil')?'menu':e.classList.contains('alert-veil')?'aviso:'+(e.querySelector('h3')?.textContent||''):e.dataset.view||(e.querySelector('.sheet-h h2,.sheet-h h1,h2')?.textContent||e.className).slice(0,24);
 const s=[document.body.dataset.tab,...pilha.map(nome),...over.map(nome)].join('>'),c=nome(topo),l=[],vistos={};
 const poe=(e,k,t)=>{const id=c+'|'+t+'|'+k;vistos[id]=(vistos[id]||0)+1;if(vistos[id]>2)return;window.__robo[t+id+'|'+vistos[id]]=e;const a=e.dataset.a||e.dataset.l||'';l.push([id+'|'+vistos[id],t,k,/:[0-9a-f-]{8,}|:\d+$/.test(a)?1:0])};
 for(const e of topo.querySelectorAll('[data-a],[data-l],[data-n],[data-i],[data-c],form[data-s],.alert button,[data-x],[data-e]')){if(!vis(e))continue;const d=e.dataset;if(d.n!==undefined&&c==='menu')poe(e,(e.querySelector('span')?.textContent||d.n).slice(0,30),'n');else if(d.x!==undefined)poe(e,d.x.split(':')[0],'x');else if(d.e!==undefined&&!d.a)poe(e,'reacao','e');else if(c.startsWith('aviso'))poe(e,e.textContent||'campo','v');if(d.a)poe(e,d.a.split(':')[0]+(/^(go|t|f|fi|tr|v|modo|tipo|ordem|aba|m)$/.test(d.a.split(':')[0])?':'+d.a.split(':')[1]:''),'a');if(d.l)poe(e,d.l.split(':')[0],'l');if(d.i!==undefined&&d.a===undefined)poe(e,d.i.split(':')[0],'i');if(d.c!==undefined){if(/INPUT|SELECT|TEXTAREA/.test(e.tagName))poe(e,d.c.split(':')[0],'c');else if(d.a===undefined)poe(e,d.c[0]==='#'?'cor':d.c.split(':')[0],'x')}if(e.tagName==='FORM')poe(e,d.s.split(':')[0],'s')}
 const pr=[];const tx=(topo.innerText||'')+' '+[...topo.querySelectorAll('input,textarea')].map(i=>i.value+' '+i.placeholder).join(' ');for(const m of tx.match(/\b(undefined|NaN|null|Invalid Date|Infinity)\b|\[object \w+\]|\$\{/g)||[])pr.push('texto '+m+' em "'+tx.slice(Math.max(0,tx.indexOf(m)-40),tx.indexOf(m)+30).replace(/\s+/g,' ')+'"');
 if(document.documentElement.scrollWidth>innerWidth+1)pr.push('página mais larga que a tela '+document.documentElement.scrollWidth);
 for(const e of [topo,...topo.querySelectorAll('.scroll,.sheet,.sheet-b')]){const o=getComputedStyle(e).overflowX;if(e.scrollWidth>e.clientWidth+2&&o!=='hidden'&&o!=='clip'&&e.clientWidth>0&&!e.matches('.hs,[data-hs]'))pr.push('sobra na largura '+(e.className||e.tagName).toString().slice(0,30)+' '+e.scrollWidth+'>'+e.clientWidth)}
 // linhas: o fim de cada uma encosta na mesma margem; textos cortados; botões um por cima do outro; ícones vazios
 const naTela=e=>{const r=e.getBoundingClientRect();return r.width>2&&r.height>2&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth};
 for(const r of topo.querySelectorAll('.row')){if(!naTela(r))continue;const q=r.getBoundingClientRect(),cs=getComputedStyle(r),f=[...r.children].filter(e=>{const s=getComputedStyle(e);return s.position!=='absolute'&&s.display!=='none'&&e.getBoundingClientRect().width>0});if(!f.length||cs.display!=='flex'||f.at(-1).matches('.t')&&[...r.children].filter(e=>e.matches('.v')).every(e=>!e.textContent.trim()))continue;const fim=Math.round(q.right-parseFloat(cs.paddingRight)-Math.max(...f.map(e=>e.getBoundingClientRect().right)));if(Math.abs(fim)>3)pr.push('linha desalinhada no fim ('+fim+') '+r.innerText.replace(/\s+/g,' ').slice(0,30))}
 for(const e of topo.querySelectorAll('h1,h2,h3,.btn,.pill,.menu button span')){if(vis(e)&&naTela(e)&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflow!=='visible'&&!e.closest('.chips,.hs'))pr.push('texto cortado '+(e.textContent||'').trim().slice(0,30))}
 {const b=[...topo.querySelectorAll('button,a.row')].filter(e=>vis(e)&&naTela(e)&&!e.closest('.dock,#dock')).slice(0,90);const vr=e=>{const r=e.getBoundingClientRect(),o=[r.left,r.top,r.right,r.bottom];for(let k=e.parentElement;k&&k!==topo;k=k.parentElement)if(getComputedStyle(k).overflowX!=='visible'){const q=k.getBoundingClientRect();o[0]=Math.max(o[0],q.left);o[1]=Math.max(o[1],q.top);o[2]=Math.min(o[2],q.right);o[3]=Math.min(o[3],q.bottom)}return {left:o[0],top:o[1],right:o[2],bottom:o[3],width:Math.max(0,o[2]-o[0]),height:Math.max(0,o[3]-o[1])}};for(let i=0;i<b.length;i++)for(let j=i+1;j<b.length;j++){const x=b[i],y=b[j];if(x.contains(y)||y.contains(x))continue;const p=vr(x),q=vr(y),w=Math.min(p.right,q.right)-Math.max(p.left,q.left),h=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top);if(w>6&&h>6){const m=Math.min(p.width*p.height,q.width*q.height);if(w*h/m>.35){const fx=e=>{for(let k=e;k&&k!==topo;k=k.parentElement)if(/absolute|fixed|sticky/.test(getComputedStyle(k).position))return true;return false};if(!fx(x)&&!fx(y))pr.push('botões sobrepostos '+(x.ariaLabel||x.innerText||x.dataset.a).slice(0,18)+' / '+(y.ariaLabel||y.innerText||y.dataset.a).slice(0,18))}}}}
 for(const v of topo.querySelectorAll('svg.ic'))if(!v.childElementCount&&vis(v)&&!v.closest('.menu')){pr.push('ícone vazio em '+(v.closest('button')?.dataset.a||v.parentElement.className));break}
 for(const i of topo.querySelectorAll('img')){if(i.complete&&!i.naturalWidth&&i.getAttribute('src')&&vis(i))pr.push('imagem quebrada '+(i.dataset.m||i.src).slice(0,70))}
 return {s,c,l,pr}}"""
PREENCHE=r"""f=>{const v=i=>i.type==='password'?'senha-nova-9':i.type==='email'?'a@b.co':i.type==='url'?'https://youtu.be/aqz-KE-bpKQ':i.type==='number'?'3':i.type==='datetime-local'?new Date(Date.now()+864e5*2).toISOString().slice(0,16):i.type==='date'?new Date(Date.now()+864e5*2).toISOString().slice(0,10):i.type==='time'?'18:30':i.name==='u'?'teste'+Math.floor(Math.random()*9999):'Teste do robô';for(const i of f.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]),textarea')){if(i.value&&!i.required)continue;if(i.value&&i.name==='u')continue;i.value=v(i);i.dispatchEvent(new Event('input',{bubbles:true}))}}"""
import re
feitos=set(); erros=[]
INI=len(feitos); ABERTAS=[]; passos=0; revistos=set()
with sync_playwright() as p:
    b,c=abrir(p)
    pg=c.new_page(); ult=["início"]; log=[]; caiu=[0]
    def nota(t,x):
        x=str(x)
        if any(s in x for s in ("navigator.vibrate","GL Driver","GPU stall","ERR_FAILED","net::ERR","Permissions policy","autoplay","The AudioContext","play() request was interrupted","AbortError","Failed to load resource","willReadFrequently","Allow attribute","WebGL")): return
        erros.append((t,x[:420],ult[-1])); print("ERRO",t,x[:420],"| em:",ult[-1],flush=True)
    def ouve(): pg.on("pageerror",lambda e:nota("pagina",str(e)+" || "+" < ".join(x.strip() for x in str(getattr(e,"stack","") or "").split("\n")[1:4])[:230])); pg.on("console",lambda m:nota(m.type,m.text) if m.type in("error","warning") and (not m.location.get("url") or "soumoiss.github.io" in m.location["url"]) else None); pg.on("response",lambda r:nota("http",f"{r.status} {r.url[:160]}") if r.status>=400 and "soumoiss.github.io" in r.url and "__cob" not in r.url else None)
    ouve()
    def arq(fc):
        try: fc.set_files([M+"video.mp4"] if "video" in (fc.element.get_attribute("accept") or "") and "image" not in (fc.element.get_attribute("accept") or "") else [M+"foto.jpg"])
        except Exception as e: print("arquivo",e)
    c.add_init_script("""window.__mut=0;new MutationObserver(l=>{window.__mut+=l.length}).observe(document,{subtree:true,childList:true,attributes:true,characterData:true});
      {const n=()=>{window.__mut++};const o=window.open;window.open=(...a)=>{n();return o.apply(window,a)};navigator.share=async()=>{n()};const w=navigator.clipboard?.writeText;if(w)navigator.clipboard.writeText=function(t){n();return w.call(navigator.clipboard,t)};const c=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){n();return c.call(this)};const k=HTMLInputElement.prototype.click;HTMLInputElement.prototype.click=function(){n();return k.call(this)};const q=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){n();return q.call(this)}}""")
    c.add_init_script("window.__ev=[];for(const t of ['pointerdown','pointerup','pointercancel','click'])addEventListener(t,e=>{__ev.push(t+' '+(e.target.closest?.('[data-a]')?.dataset.a||String(e.target.className||e.target.nodeName).slice(0,24))+' '+Math.round(e.clientX)+','+Math.round(e.clientY));if(__ev.length>40)__ev.shift()},true)")
    import subprocess
    def memoria():
        try: return subprocess.run("ps -eo rss,args --sort=-rss | grep -- '--type=renderer' | grep -v grep | head -2 | awk '{print int($1/1024)\"MB\"}' | tr '\\n' ' '; free -m | awk '/Mem/{print \"livre \"$7\"MB\"}'",shell=True,capture_output=True,text=True,timeout=9).stdout.strip()
        except Exception: return "?"
    def liga():
        pg.on("filechooser",arq); pg.set_default_timeout(5000); pg.on("crash",lambda _:(caiu.append(time.time()),erros.append(("caiu",ult[-1],ult[-1])),print("PÁGINA CAIU aos",round(time.time()-T0),"s |",memoria(),"| últimas:"," → ".join(ult[-70:]),flush=True)))
    W=lambda ms: pg.wait_for_timeout(ms)
    liga(); c.on("page",lambda q:q.close() if q!=pg and not nova[0] else None); nova=[False]
    dentro=[False]
    def renasce():
        global pg
        nova[0]=True
        try:
            try: pg.close()
            except Exception: pass
            pg=c.new_page(); ouve(); liga()
        finally: nova[0]=False
        caiu.append(0); dentro[0]=False
    def entra():
        if caiu[-1]: renasce()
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
        passos+=1; ult.append(i); q=None; E="window.__robo["+json.dumps(t+i)+"]"
        for n in range(6):
            try: q=pg.evaluate("([k,w,h])=>{const e=window.__robo?.[k];if(!e||!e.isConnected)return null;e.scrollIntoView({block:'nearest',inline:'nearest'});const r=e.getBoundingClientRect(),x=Math.min(Math.max(r.left+r.width/2,4),w-4),y=Math.min(Math.max(r.top+r.height/2,4),h-4),m=document.elementFromPoint(x,y);return {x,y,em:Boolean(m&&(m===e||e.contains(m)))}}",[t+i,LARG,ALT])
            except Exception: q=None
            if q: break
            W(260); est()
        if not q: print("  sumiu",i); return False
        # espera a tela parar de deslizar antes de tocar
        for _ in range(12):
            W(70)
            try: q2=pg.evaluate("([k,w,h])=>{const e=window.__robo?.[k];if(!e||!e.isConnected)return null;const r=e.getBoundingClientRect(),x=Math.min(Math.max(r.left+r.width/2,4),w-4),y=Math.min(Math.max(r.top+r.height/2,4),h-4),m=document.elementFromPoint(x,y);return {x,y,em:Boolean(m&&(m===e||e.contains(m)))}}",[t+i,LARG,ALT])
            except Exception: q2=None
            if not q2: break
            parado=abs(q2["x"]-q["x"])<1 and abs(q2["y"]-q["y"])<1; q=q2
            if parado: break
        try:
            if t=="s": pg.evaluate("f=>("+PREENCHE+")("+E+")"); W(250); pg.evaluate("()=>{const f="+E+";const l=[...f.querySelectorAll('button:not([type=button])')];l.length?l.at(-1).click():f.requestSubmit()}"); W(700); return True
            if t=="i": pg.evaluate("()=>{const i="+E+";if(i.type==='range'){i.value=(+i.min||0)+((+i.max||100)-(+i.min||0))*.7}else if(i.type==='checkbox'){i.click();return}else i.value=i.type==='datetime-local'?new Date(Date.now()+2e8).toISOString().slice(0,16):i.type==='date'?new Date(Date.now()+2e8).toISOString().slice(0,10):i.type==='search'?'a':'teste';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))}"); W(450); return True
            if t=="c": pg.evaluate("()=>{const i="+E+";if(i.type==='checkbox')i.click();else if(i.tagName==='SELECT'){i.selectedIndex=(i.selectedIndex+1)%i.options.length;i.dispatchEvent(new Event('change',{bubbles:true}))}else{i.value=i.type==='range'?i.max:i.value||'teste';i.dispatchEvent(new Event('change',{bubbles:true}))}}"); W(450); return True
            x,y=q["x"],q["y"]
            LE="(()=>{const e="+E+";return [window.__run||0,window.__mut||0,Boolean(e.dataset.a),e.classList.contains('on')||e.getAttribute('aria-pressed')==='true']})()"; r0,m0,temA,ligado=pg.evaluate(LE)
            if t=="l": pg.mouse.click(x,y,button="right")
            elif q["em"]: pg.touchscreen.tap(x,y) if CEL else pg.mouse.click(x,y)
            else: pg.evaluate("()=>{const e="+E+";e.isConnected&&e.click()}")
            W(520)
            try: r1,m1=pg.evaluate("[window.__run||0,window.__mut||0]")
            except Exception: return True
            if t=="a" and q["em"] and temA and r1==r0: # aparelho ocupado: o toque pode chegar um pouco depois
                for _ in range(12):
                    W(250)
                    try: r1,m1=pg.evaluate("[window.__run||0,window.__mut||0]")
                    except Exception: return True
                    if r1!=r0: break
            if t=="a" and q["em"] and temA and r1==r0:
                try: print("TOQUE PERDIDO",i,"|",pg.evaluate("([x,y])=>{const m=document.elementFromPoint(x,y),p=[...document.querySelectorAll('#stack>*,#over>*')].map(e=>(e.dataset.view||e.className)+(e.inert?' (fechando)':''));return p.join('>')+' | embaixo: '+(m?m.outerHTML.slice(0,90):'nada')+' | foco: '+(document.activeElement?.outerHTML||'').slice(0,60)+' | '+(window.__ev||[]).slice(-10).join(', ')}",[x,y])[:900],flush=True)
                except Exception: print("TOQUE PERDIDO",i,flush=True)
                erros.append(("toque",i,i)); pg.evaluate("()=>{const e="+E+";e.isConnected&&e.click()}"); W(520)
            elif m1==m0 and not ligado and t!="l":
                W(900); m1=pg.evaluate("window.__mut||0")
                if m1==m0: print("SEM EFEITO",i,flush=True)
            return True
        except Exception as ex: print("  não deu",i,str(ex)[:90].replace("\n"," ")); return False
    def volta(): 
        pg.evaluate("history.back()"); W(480)
        a=est()
        if a["c"].startswith("aviso"): pg.evaluate("[...document.querySelectorAll('.alert-veil .b')].at(-1)?.click()"); W(480)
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
        for vez in range(6):
            try:
                if aba.startswith("#"): pg.evaluate("h=>{location.hash=h}",aba); W(900)
                else: pg.locator(f'#dock [data-tab={aba}]').click(); W(900)
                a=est(); i0=f"aba {aba}"; ult.append(i0)
                # refazer o caminho de uma aba começa por ela
                def raiz(aba=aba):
                    pg.locator(f'#dock [data-tab={aba}]').click() if not aba.startswith("#") else pg.evaluate("h=>{location.hash=h}",aba); W(700)
                _entra=entra
                def entra(_e=_entra,r=raiz): _e(); r()
                explora([],0); entra=_entra; print(f"== {aba}: {len(feitos)} ações, {len(erros)} erros, {round(time.time()-T0)} s",flush=True); entra(); break
            except Exception as ex:
                print("parou em",aba,str(ex)[:300].replace("\n"," "),"| em:",ult[-1],flush=True); entra=_entra if "_entra" in dir() else entra; ABERTAS.clear()
                try: entra()
                except Exception as ex: print("não voltou",str(ex)[:120],flush=True); renasce(); entra()
                if time.time()-T0>LIM: break
    print("total",len(feitos),"ações,",passos,"toques, erros",len(erros)); json.dump([sorted(feitos),erros],open(f"{SAI}/{NOME}.json","w"),ensure_ascii=False); b.close()
