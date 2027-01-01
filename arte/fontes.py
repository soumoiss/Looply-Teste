# acervo de letras: recorta as famílias abertas do Google Fonts, gera o CSS e o nome de cada uma já desenhado para a escolha
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import glob,os,io,json,logging,sys
logging.disable(50); G="/home/claude/google/fonts/"; AQUI=os.path.dirname(os.path.abspath(__file__)); APP=os.path.join(AQUI,"..","app"); OUT=APP+"/fontes/"
# id: (nome, família, pasta, estilo, genérica, já existia)
S,T,R,E,M,D="simples","tecno","serifa","elegante","mao","festa"
L={
"inter":("Inter","Inter L","inter",S,1),"figtree":("Figtree","Figtree","figtree",S,1),"onest":("Onest","Onest","onest",S,1),"instrument":("Instrument","Instrument L","instrumentsans",S,1),"geist":("Geist","Geist","geist",S,1),"jakarta":("Jakarta","Jakarta","plusjakartasans",S,1),"manrope":("Manrope","Manrope","manrope",S,1),"outfit":("Outfit","Outfit","outfit",S,1),"urbanist":("Urbanist","Urbanist","urbanist",S,1),"dmsans":("DM Sans","DM L","dmsans",S,1),"bricolage":("Bricolage","Bricolage","bricolagegrotesque",S,1),"rubik":("Rubik","Rubik","rubik",S,1),"nunito":("Nunito","Nunito","nunito",S,1),"quicksand":("Quicksand","Quicksand","quicksand",S,1),
"poppins":("Poppins","Poppins L","poppins",S,0),"sora":("Sora","Sora L","sora",S,0),"lexend":("Lexend","Lexend L","lexend",S,0),"montserrat":("Montserrat","Montserrat L","montserrat",S,0),"raleway":("Raleway","Raleway L","raleway",S,0),"josefin":("Josefin","Josefin L","josefinsans",S,0),"oswald":("Oswald","Oswald L","oswald",S,0),
"grotesk":("Space Grotesk","Grotesk","spacegrotesk",T,1),"orbitron":("Orbitron","Orbitron L","orbitron",T,0),"exo":("Exo","Exo L","exo2",T,0),"rajdhani":("Rajdhani","Rajdhani L","rajdhani",T,0),"chakra":("Chakra","Chakra L","chakrapetch",T,0),"oxanium":("Oxanium","Oxanium L","oxanium",T,0),"audiowide":("Audiowide","Audiowide L","audiowide",T,0),"michroma":("Michroma","Michroma L","michroma",T,0),"tektur":("Tektur","Tektur L","tektur",T,0),"quantico":("Quantico","Quantico L","quantico",T,0),"syne":("Syne","Syne L","syne",T,0),"unbounded":("Unbounded","Unbounded L","unbounded",T,0),"jetbrains":("JetBrains","JetBrains L","jetbrainsmono",T,0),"sharetech":("Share Tech","ShareTech L","sharetechmono",T,0),"pixelify":("Pixelify","Pixelify L","pixelifysans",T,0),"silkscreen":("Silkscreen","Silkscreen L","silkscreen",T,0),"vt323":("Terminal","VT L","vt323",T,0),
"newsreader":("Newsreader","Newsreader","newsreader",R,1),"serif4":("Source Serif","Serif 4","sourceserif4",R,1),"lora":("Lora","Lora","lora",R,1),"courier":("Courier","Courier L","courierprime",R,1),"playfair":("Playfair","Playfair L","playfairdisplay",R,0),"merriweather":("Merriweather","Merriweather L","merriweather",R,0),"garamond":("Garamond","Garamond L","ebgaramond",R,0),"fraunces":("Fraunces","Fraunces L","fraunces",R,0),"crimson":("Crimson","Crimson L","crimsonpro",R,0),"baskerville":("Baskerville","Baskerville L","librebaskerville",R,0),"bitter":("Bitter","Bitter L","bitter",R,0),"zilla":("Zilla Slab","Zilla L","zillaslab",R,0),"dmserif":("DM Serif","DMSerif L","dmserifdisplay",R,0),"abril":("Abril","Abril L","abrilfatface",R,0),
"cormorant":("Cormorant","Cormorant L","cormorantgaramond",E,0),"cinzel":("Cinzel","Cinzel L","cinzel",E,0),"bodoni":("Bodoni","Bodoni L","bodonimoda",E,0),"marcellus":("Marcellus","Marcellus L","marcellus",E,0),"italiana":("Italiana","Italiana L","italiana",E,0),"tenor":("Tenor","Tenor L","tenorsans",E,0),"poiret":("Poiret","Poiret L","poiretone",E,0),"forum":("Forum","Forum L","forum",E,0),"philosopher":("Philosopher","Philosopher L","philosopher",E,0),"gilda":("Gilda","Gilda L","gildadisplay",E,0),"julius":("Julius","Julius L","juliussansone",E,0),
"caveat":("Caveat","Caveat","caveat",M,1),"vibes":("Great Vibes","Great Vibes","greatvibes",M,1),"dancing":("Dancing Script","Dancing L","dancingscript",M,0),"parisienne":("Parisienne","Parisienne L","parisienne",M,0),"allura":("Allura","Allura L","allura",M,0),"sacramento":("Sacramento","Sacramento L","sacramento",M,0),"alexbrush":("Alex Brush","AlexBrush L","alexbrush",M,0),"tangerine":("Tangerine","Tangerine L","tangerine",M,0),"satisfy":("Satisfy","Satisfy L","satisfy",M,0),"courgette":("Courgette","Courgette L","courgette",M,0),"playwrite":("Caderno","Playwrite L","playwritebr",M,0),"homemade":("Homemade","Homemade L","homemadeapple",M,0),"kalam":("Kalam","Kalam L","kalam",M,0),"patrick":("Patrick","Patrick L","patrickhand",M,0),"shadows":("Shadows","Shadows L","shadowsintolight",M,0),"indie":("Indie Flower","Indie L","indieflower",M,0),"handlee":("Handlee","Handlee L","handlee",M,0),"reenie":("Reenie","Reenie L","reeniebeanie",M,0),"delius":("Delius","Delius L","delius",M,0),
"sketch":("Cabin Sketch","Cabin Sketch","cabinsketch",D,1),"comfortaa":("Comfortaa","Comfortaa L","comfortaa",D,0),"fredoka":("Fredoka","Fredoka L","fredoka",D,0),"baloo":("Baloo","Baloo L","baloo2",D,0),"grandstander":("Grandstander","Grandstander L","grandstander",D,0),"pacifico":("Pacifico","Pacifico L","pacifico",D,0),"lobster":("Lobster","Lobster L","lobster",D,0),"bangers":("Bangers","Bangers L","bangers",D,0),"luckiest":("Luckiest","Luckiest L","luckiestguy",D,0),"lilita":("Lilita","Lilita L","lilitaone",D,0),"bungee":("Bungee","Bungee L","bungee",D,0),"righteous":("Righteous","Righteous L","righteous",D,0),"bebas":("Bebas","Bebas L","bebasneue",D,0),"gloria":("Gloria","Gloria L","gloriahallelujah",D,0),"marker":("Marcador","Marker L","permanentmarker",D,0),"amatic":("Amatic","Amatic L","amaticsc",D,0),"special":("Máquina","Special L","specialelite",D,0),"gotica":("Gótica","Gotica L","unifrakturmaguntia",D,0),"monoton":("Monoton","Monoton L","monoton",D,0),
}
GEN={S:"sans-serif",T:"sans-serif",R:"serif",E:"serif",M:"cursive",D:"cursive"}
U=list(range(0x20,0x7f))+list(range(0xa0,0x100))+[0x2013,0x2014,0x2018,0x2019,0x201c,0x201d,0x2022,0x2026,0x20ac,0x2212,0xd7]
def acha(pasta):
    for raiz in ("ofl","apache"):
        l=[x for x in glob.glob(G+raiz+"/"+pasta+"/*.ttf") if "Italic" not in os.path.basename(x)]
        if not l: continue
        v=[x for x in l if "[" in x]
        if v: return [(v[0],"400 800",None)]
        q=lambda *n: next((x for s in n for x in l if os.path.basename(x).endswith("-"+s+".ttf")),None)
        r=q("Regular") or l[0]; b=q("Bold","SemiBold"); return [(r,"400",None)]+([(b,"700",None)] if b else [])
    return []
def abre(p):
    f=TTFont(p)
    if "fvar" in f:
        lim={}
        for a in f["fvar"].axes:
            if a.axisTag=="wght": lim["wght"]=(max(400,a.minValue),min(800,a.maxValue)) if a.maxValue>450 else a.defaultValue
            elif a.axisTag=="opsz": lim["opsz"]=min(max(a.minValue,18),a.maxValue)
            else: lim[a.axisTag]=a.defaultValue
        f=instancer.instantiateVariableFont(f,lim); b=io.BytesIO(); f.save(b); b.seek(0); f=TTFont(b)
    return f
import re
def perto(d):
    # comandos relativos ocupam metade
    o=[];x=y=sx=sy=0
    for c,a in re.findall(r"([MLHVQCZ])([^MLHVQCZ]*)",d):
        n=[int(v) for v in re.findall(r"-?\d+",a)]
        if c=="Z": o.append("z"); x,y=sx,sy; continue
        if c=="H":
            for v in n: o.append("h"+str(v-x)); x=v
            continue
        if c=="V":
            for v in n: o.append("v"+str(v-y)); y=v
            continue
        k={"M":2,"L":2,"Q":4,"C":6}[c]
        for i in range(0,len(n),k):
            q=n[i:i+k]; r=[v-(x if j%2==0 else y) for j,v in enumerate(q)]; t=c.lower()
            if c=="M" and i: t="l"
            o.append(t+"".join((" " if j and v>=0 else "")+str(v) for j,v in enumerate(r))); x,y=q[-2],q[-1]
            if c=="M" and not i: sx,sy=x,y
    return "M0 0"+"".join(o) if not d.startswith("M") else "M0 0"+"".join(o)
_c=TTFont(G+"ofl/cabinsketch/CabinSketch-Bold.ttf"); TITULO=.97*sum(_c["hmtx"][_c.getBestCmap()[ord(c)]][0] for c in "Looply")/_c["head"].unitsPerEm
css=[]; nomes={}; F={}; tot=0
for k,(nome,fam,pasta,cat,ja) in L.items():
    a=acha(pasta)
    if not a: print("SEM",k,pasta); continue
    f=abre(a[0][0]); upm=f["head"].unitsPerEm; o2=f["OS/2"]; cm=f.getBestCmap(); gs=f.getGlyphSet()
    def alt(ch):
        from fontTools.pens.boundsPen import BoundsPen
        b=BoundsPen(gs); gs[cm[ord(ch)]].draw(b); return (b.bounds or (0,0,0,0))[3]/upm
    x=alt("x"); aj=max(.82,min(1.5,.525/x if x else 1)); 
    if cat==M: aj=max(1,min(1.5,.44/x))
    if abs(x-alt("X"))<.02: aj=max(.78,min(1.1,.62/alt("X")))
    aj=min(aj,.84/max(alt("l"),alt("b"),alt("L"))); 
    # título: letras largas ou altas diminuem para caber ao lado dos botões
    larg=sum(gs[cm[ord(c)]].width for c in "Looply")/upm*aj; REF=globals().setdefault("REF",TITULO); tt=round(max(.62,min(1,REF/larg,.78/(alt("l")*aj))),2)
    F[k]=[nome,f"'{fam}',{GEN[cat]}",cat]+([tt] if tt<.97 and k!="sketch" else [])
    # nome desenhado, na altura certa
    esc=aj*1000/upm; xx=0; pen=SVGPathPen(gs,ntos=lambda v:str(int(round(v)))); 
    for ch in nome:
        g=cm.get(ord(ch))
        if g: gs[g].draw(TransformPen(pen,(esc*.1,0,0,-esc*.1,xx*esc*.1,0))); xx+=gs[g].width
    nomes[k]=[int(round(xx*esc*.1)),"" if k=="sketch" else perto(pen.getCommands())]
    if ja: continue
    for i,(p,peso,_) in enumerate(a):
        f=abre(p) if i else f; o=subset.Options(); o.flavor="woff"; o.layout_features=["kern","liga","calt","ccmp","locl","mark","mkmk"]; o.hinting=False; o.name_IDs=[0,1,2,13,14]; o.notdef_outline=True; s=subset.Subsetter(o); s.populate(unicodes=U); s.subset(f); f.flavor="woff"; n=k+("-b" if i else "")+".woff"; f.save(OUT+n); tot+=os.path.getsize(OUT+n)
        if "fvar" not in f and peso=="400 800": peso="400"
        css.append(f'@font-face{{font-family:"{fam}";src:url(fontes/{n}) format("woff");font-weight:{peso};size-adjust:{round(aj*100)}%;font-display:swap}}')
open(APP+"/letras.css","w").write("/* acervo de letras, gerado por arte/fontes.py */\n"+"\n".join(css)+"\n")
open(APP+"/nomes.js","w").write("// nome de cada letra já desenhado (gerado por arte/fontes.py): a lista inteira aparece sem baixar nenhuma\nexport default "+json.dumps(nomes,separators=(",",":"))+";\n")
p=APP+"/temas.js"; t=open(p).read(); i=t.index("  // letras: [nome"); j=t.index("  const num = h =>"); ch=lambda x: x if re.fullmatch(r"[a-z][a-z0-9]*",x) else json.dumps(x)
b=["sistema: [\"Sistema\", \"-apple-system,BlinkMacSystemFont,'Inter L',system-ui,sans-serif\", \"simples\", .9]"]+[ch(k)+": "+json.dumps(v,ensure_ascii=False) for k,v in F.items()]
open(p,"w").write(t[:i]+"  // letras: [nome, família, estilo, tamanho como título]; a lista vem de arte/fontes.py\n  const F = {\n    "+",\n    ".join(", ".join(b[n:n+4]) for n in range(0,len(b),4))+"\n  };\n"+t[j:])
print(round(TITULO,2),len(F),"letras",tot//1024,"KB em arquivos; nomes",os.path.getsize(APP+"/nomes.js")//1024,"KB")
