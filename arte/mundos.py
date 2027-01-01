# temas completos do Looply: cenário em pé e deitado, adesivos e moldura de cada um. Tudo desenhado aqui, do zero.
import os,sys,json,math,random,base64,io
AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQUI)
from icones import grad,petala,flor
from PIL import Image
from playwright.sync_api import sync_playwright
R=random.Random
def gira(x,y,s,a,c): return f'<g transform="translate({x:.0f} {y:.0f}) rotate({a:.0f}) scale({s:.2f})">{c}</g>'
def pontos(n,sem,W,y0,y1,cor,a=1.5,b=4,op=(.3,1)): r=R(sem); return "".join(f'<circle cx="{r.random()*W:.0f}" cy="{y0+r.random()*(y1-y0):.0f}" r="{a+r.random()**2*b:.1f}" fill="{r.choice(cor) if isinstance(cor,list) else cor}" opacity="{op[0]+r.random()*(op[1]-op[0]):.2f}"/>' for _ in range(n))
def onda(W,y,amp,comp,fase,H,cor,op=1):
    d=f"M0 {H}V{y:.0f}"; x=0
    while x<W: d+=f"Q{x+comp/2:.0f} {y+amp*math.sin(fase+x*.9/comp*2):.0f} {x+comp:.0f} {y+amp*.5*math.sin(fase+1.7+x/comp):.0f}"; x+=comp
    return f'<path d="{d}V{H}Z" fill="{cor}" opacity="{op}"/>'
def pinheiro(x,y,h,c): return "".join(f'<path d="M{x:.0f} {y-h+i*h*.2:.0f}L{x-h*(.1+.07*i):.0f} {y-h*.72+i*h*.22:.0f}H{x+h*(.1+.07*i):.0f}Z" fill="{c}"/>' for i in range(4))
def bolha(x,y,q,op=.9): return f'<g transform="translate({x:.0f} {y:.0f})" opacity="{op}"><circle r="{q:.0f}" fill="#bff4ff" opacity=".16"/><circle r="{q:.0f}" fill="none" stroke="#d9fbff" stroke-width="{max(2,q*.07):.1f}" opacity=".85"/><path d="M{-q*.55:.0f} {-q*.3:.0f}A{q*.62:.0f} {q*.62:.0f} 0 0 1 {-q*.1:.0f} {-q*.6:.0f}" stroke="#fff" stroke-width="{max(2,q*.11):.1f}" stroke-linecap="round" fill="none"/></g>'
def peixe(x,y,s,c,c2,f=1): return f'<g transform="translate({x:.0f} {y:.0f}) scale({s*f:.2f} {s:.2f})"><path d="M-46 0C-30-34 18-36 44 0C18 36-30 34-46 0Z" fill="{c}"/><path d="M-40 0L-78-28C-70-8-70 8-78 28Z" fill="{c2}"/><path d="M-6-25C6-10 6 10-6 25M-22-20C-12-8-12 8-22 20" stroke="{c2}" stroke-width="6" fill="none"/><circle cx="24" cy="-6" r="6" fill="#fff"/><circle cx="26" cy="-6" r="3" fill="#123"/></g>'
def coral(x,y,s,c): return gira(x,y,s,0,f'<g fill="none" stroke="{c}" stroke-width="20" stroke-linecap="round"><path d="M0 0C-8-60 14-90 0-150M0-60C-40-74-44-100-52-132M2-84C38-96 40-126 50-158M-46-104C-66-112-70-124-76-140M44-124C62-130 68-142 74-156"/></g>')
def alga(x,y,s,c,a=1): return gira(x,y,s,0,f'<path d="M0 0C{-26*a} -60 {26*a} -110 0 -170C{-24*a} -220 {18*a} -260 {4*a} -310" stroke="{c}" stroke-width="18" fill="none" stroke-linecap="round"/>')
def nuvem(x,y,s,c,op=1): return gira(x,y,s,0,f'<path d="M-90 20C-120 20-124-22-92-26C-92-66-36-78-22-46C-4-74 48-64 48-28C84-34 98 20 62 20Z" fill="{c}" opacity="{op}"/>')
def guara(x,y,s,f=1,c="#e8202a"): return f'<g transform="translate({x:.0f} {y:.0f}) scale({s*f:.2f} {s:.2f})"><path d="M0 0C-50-46-120-60-190-34C-130-34-100-14-70 6C-110 10-150 30-176 62C-110 50-50 46 0 26C34 34 66 26 92 6C112-4 138-2 166 14C140-22 104-30 78-18C50-30 22-22 0 0Z" fill="{c}"/></g>'
def cacto(x,y,s,c,c2): return gira(x,y,s,0,f'<g fill="{c}"><path d="M-26 0C-30-90-30-160-26-250C-24-290 24-290 26-250C30-160 30-90 26 0Z"/><path d="M-26-90C-90-90-96-130-92-190C-90-214-58-214-58-190C-60-150-50-140-26-140ZM26-130C86-130 92-170 90-226C88-250 58-250 58-226C58-190 50-180 26-180Z"/></g><path d="M-10-20V-250M10-20V-250" stroke="{c2}" stroke-width="5"/>')
def estrelaP(R1,r2,n=5,g=-90): return "M"+"L".join(f"{(R1 if i%2==0 else r2)*math.cos(math.radians(g+i*180/n)):.1f} {(R1 if i%2==0 else r2)*math.sin(math.radians(g+i*180/n)):.1f}" for i in range(2*n))+"Z"
COR="M0 34C-44 6-38-34-14-34C-4-34 0-26 0-20C0-26 4-34 14-34C38-34 44 6 0 34Z"
def borboleta(c,c2): return f'<path d="M0-4C-14-50-66-58-62-22C-60 8-22 10 0 4C22 10 60 8 62-22C66-58 14-50 0-4Z" fill="{c}"/><path d="M0 4C-30 6-44 26-34 44C-22 56-6 36 0 8C6 36 22 56 34 44C44 26 30 6 0 4Z" fill="{c2}"/><path d="M0-14V34" stroke="#3a2415" stroke-width="7" stroke-linecap="round"/><path d="M0-14C-4-28-10-34-16-38M0-14C4-28 10-34 16-38" stroke="#3a2415" stroke-width="3" fill="none"/><circle cx="-36" cy="-24" r="8" fill="#fff" opacity=".7"/><circle cx="36" cy="-24" r="8" fill="#fff" opacity=".7"/>'
def folhagem(x,y,s,a,c,c2): return gira(x,y,s,a,f'<path d="M0 0C-60-60-60-150 0-230C60-150 60-60 0 0Z" fill="{c}"/><path d="M0-6V-214M0-50L-34-84M0-50L34-84M0-100L-36-136M0-100L36-136M0-150L-24-176M0-150L24-176" stroke="{c2}" stroke-width="5" fill="none"/>')
def jan(W,H): return W,H,W>H
# ---------- cenários ----------
def palco(W,H,m):
    r=R(2); k=W/824 if W<H else 1.2; d=grad("g",[(0,"#12062e"),(.45,"#34127c"),(1,"#1a0a45")],0,0,0,1)+'<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>'
    o=f'<rect width="{W}" height="{H}" fill="url(#g)"/><g mask="url(#ap)">'+"".join(f'<g transform="translate({x*W:.0f} {-30}) rotate({a})" style="mix-blend-mode:screen"><path d="M-14 0H14L{170*k:.0f} {H*.62:.0f}H{-170*k:.0f}Z" fill="{c}" opacity=".34"/><path d="M-14 0H14L{170*k:.0f} {H*.62:.0f}H{-170*k:.0f}Z" fill="url(#f)" opacity=".4"/></g>' for x,a,c in((.06,-24,"#ff7ae6"),(.28,12,"#8a7bff"),(.5,-5,"#c59bff"),(.74,-14,"#67d5ff"),(.95,22,"#ff8fd0")))+"</g>"
    o+="".join(f'<g transform="translate({x*W:.0f} 0)"><rect x="-26" y="-10" width="52" height="44" rx="10" fill="#0a0320"/><circle cy="34" r="17" fill="#fff"/><circle cy="34" r="34" fill="#e8d2ff" opacity=".5" filter="url(#b1)"/></g>' for x in(.06,.28,.5,.74,.95))+f'<path d="M0 6H{W}M0 28H{W}'+"".join(f'M{x} 6L{x+30} 28L{x+60} 6' for x in range(0,int(W),60))+'" stroke="#8b6bd8" stroke-width="4" fill="none" opacity=".8"/>'
    y=H*.86; o+=f'<ellipse cx="{W/2}" cy="{y:.0f}" rx="{W*.7:.0f}" ry="{H*.1:.0f}" fill="#b04bff" opacity=".5" filter="url(#b2)"/>'
    for j in range(3):
        yy=H*(.9+.035*j); c=["#2a1164","#1a0948","#0c0428"][j]
        for i in range(int(W/(64+j*14))+2):
            x=i*(64+j*14)+r.random()*22-20; h=40+r.random()*26+j*10; o+=f'<path d="M{x-30:.0f} {H}V{yy+20:.0f}C{x-30:.0f} {yy-4:.0f} {x-12:.0f} {yy-6:.0f} {x-12:.0f} {yy-14:.0f}A19 19 0 1 1 {x+12:.0f} {yy-14:.0f}C{x+12:.0f} {yy-6:.0f} {x+30:.0f} {yy-4:.0f} {x+30:.0f} {yy+20:.0f}V{H}Z" fill="{c}"/>'
            if r.random()<.62: cc=r.choice(["#ffb6f4","#c8a8ff","#9fe2ff","#fff"]); a=r.random()*40-20; o+=gira(x+20,yy-18,1,a,f'<path d="M0 0V-46" stroke="{c}" stroke-width="9" stroke-linecap="round"/><path d="M0-40V-{88}" stroke="{cc}" stroke-width="10" stroke-linecap="round"/><path d="M0-40V-88" stroke="{cc}" stroke-width="22" stroke-linecap="round" opacity=".35"/>')
    return d,o+pontos(70,5,W,H*.08,H*.6,["#fff","#ffc9f6","#c9b3ff"],1.5,4,(.2,.8))
def rosanoite(W,H,m):
    r=R(7); d=grad("g",[(0,"#1b0710"),(.5,"#0b0407"),(1,"#22060f")],0,0,0,1)+grad("o",[(0,"#ffd3e4"),(.35,"#ff5ca3"),(.6,"#ffc0da"),(1,"#c2085a")]); o=f'<rect width="{W}" height="{H}" fill="url(#g)"/>'
    o+="".join(f'<path d="M{x} -20L{x-H*.35:.0f} {H+20}" stroke="#ff5ca3" stroke-opacity=".06" stroke-width="{54}"/>' for x in range(0,int(W+H*.4),150))+f'<circle cx="{W*.82:.0f}" cy="{H*.1:.0f}" r="{W*.34:.0f}" fill="#ff2f86" opacity=".4" filter="url(#b2)"/><circle cx="{W*.1:.0f}" cy="{H*.93:.0f}" r="{W*.32:.0f}" fill="#ff2f86" opacity=".38" filter="url(#b2)"/>'
    # correntes de corações brilhando
    for (x0,y0,x1,y1,c) in((-20,H*.05,W*.55,H*.02,90),(W*.5,H*.015,W+20,H*.15,110),(W*.55,H*.955,W+20,H*.89,60)):
        n=int(math.hypot(x1-x0,y1-y0)/34)
        for i in range(n+1):
            t=i/n; x=x0+(x1-x0)*t; yy=y0+(y1-y0)*t+c*4*t*(1-t); a=math.degrees(math.atan2(y1-y0+c*4*(1-2*t),x1-x0)); o+=gira(x,yy,1,a,'<ellipse rx="21" ry="12" fill="none" stroke="url(#o)" stroke-width="7"/>' if i%2 else '<path d="M-22 0H22" stroke="url(#o)" stroke-width="8" stroke-linecap="round"/>')
            if i==n//2: o+=gira(x,yy+52,1.5,0,f'<path d="{COR}" fill="url(#o)"/><path d="M-22-18C-20-26-14-28-10-27" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>')
    for x,y,s,a in((.12,.16,.9,-18),(.9,.23,.7,16),(.07,.82,.8,12),(.86,.8,1.1,-12)): o+=gira(x*W,y*H,s*1.3,a,f'<path d="{COR}" fill="none" stroke="#ff7fb6" stroke-width="5" filter="url(#b0)"/><path d="{COR}" fill="none" stroke="#ffe3ee" stroke-width="3"/>')
    return d,o+"".join(gira(r.random()*W,(r.random()*.28 if i%2 else .78+r.random()*.2)*H,.3+r.random()*.5,0,f'<path d="{estrelaP(30,5,4)}" fill="#fff" opacity="{.4+r.random()*.6:.2f}"/>') for i in range(34))
def lua(W,H,m):
    r=R(9); d=grad("g",[(0,"#0a1130"),(.45,"#1d3158"),(.8,"#33507a"),(1,"#0b1226")],0,0,0,1)+grad("l",[(0,"#fffbe8"),(.7,"#f2e3b3"),(1,"#d9c28a")],tipo="radial",extra='cx=".4" cy=".35" r=".75"'); q=min(W*.17,150); cx,cy=(W*.74,H*.125) if W<H else (W*.8,H*.2)
    o=f'<rect width="{W}" height="{H}" fill="url(#g)"/>'+pontos(150,3,W,0,H*.55,"#fff",1,3.4)+f'<circle cx="{cx:.0f}" cy="{cy:.0f}" r="{q*1.9:.0f}" fill="#ffeeb5" opacity=".3" filter="url(#b2)"/><circle cx="{cx:.0f}" cy="{cy:.0f}" r="{q:.0f}" fill="url(#l)"/><g fill="#c9b27a" opacity=".5" transform="translate({cx:.0f} {cy:.0f}) scale({q/290:.2f})"><circle cx="-78" cy="-90" r="46"/><circle cx="102" cy="40" r="62"/><circle cx="-48" cy="120" r="30"/><circle cx="112" cy="-140" r="24"/><circle cx="-150" cy="30" r="22"/></g>'
    o+="".join(f'<path d="M0 {y*H:.0f}C{W*.3:.0f} {(y-.02)*H:.0f} {W*.5:.0f} {(y+.025)*H:.0f} {W} {(y-.01)*H:.0f}V{(y+.05)*H:.0f}C{W*.6:.0f} {(y+.03)*H:.0f} {W*.3:.0f} {(y+.07)*H:.0f} 0 {(y+.045)*H:.0f}Z" fill="#a9c4e6" opacity=".13" filter="url(#b1)"/>' for y in(.7,.78,.86))
    for cor,y,h,p in(("#1a2c4d",.86,(150,130),62),("#101d38",.93,(170,170),80),("#070d1d",1.02,(210,200),96)): o+="".join(pinheiro(x+r.random()*30,y*H+r.random()*30,h[0]+r.random()*h[1],cor) for x in range(-20,int(W)+60,p))+f'<rect y="{y*H-6:.0f}" width="{W}" height="{H*.2:.0f}" fill="{cor}"/>'
    o+="".join(f'<path d="M{x*W:.0f} {y*H:.0f}q-14-14-28-4q12-2 28 14q16-16 28-14q-14-10-28 4Z" fill="#070d1d"/>' for x,y in((.5,.1),(.58,.14),(.44,.155)))
    return d,o
def mar(W,H,m):
    r=R(5); d=grad("g",[(0,"#5fe3ee"),(.3,"#17a6cf"),(.7,"#0a6ba6"),(1,"#063a68")],0,0,0,1); o=f'<rect width="{W}" height="{H}" fill="url(#g)"/>'+"".join(f'<path d="M{x*W:.0f} -50H{(x+.1)*W:.0f}L{(x+.38)*W:.0f} {H*.8:.0f}H{(x+.06)*W:.0f}Z" fill="#fff" opacity=".08"/>' for x in(.02,.26,.52,.7))
    o+=f'<path d="M0 0H{W}V{H*.022:.0f}'+"".join(f'Q{W-(i+.5)*W/7:.0f} {H*(.022+(.022 if i%2 else -.006)):.0f} {W-(i+1)*W/7:.0f} {H*.022:.0f}' for i in range(7))+'Z" fill="#dffbff" opacity=".55"/>'
    for cor,y,a in(("#0b5b8d",.87,34),("#0a4c7c",.91,28)): o+=onda(W,H*y,a,W/3.2,y*9,H,cor)
    o+=onda(W,H*.945,26,W/2.3,1.2,H,"#f2d9a0")+onda(W,H*.97,16,W/2,3.1,H,"#e2c083")
    n=max(1,W/824)
    for i in range(int(2*n)): x0=i*W/max(1,int(2*n)); o+=coral(x0+90,H*.965,1,"#ff6b7d")+coral(x0+196,H*.985,.72,"#ff9d5c")+alga(x0+300,H*.985,.8,"#22b07d")+alga(x0+336,H*.985,.55,"#178a63",-1)+gira(x0+390,H*.985,.55,0,f'<path d="{estrelaP(60,26)}" fill="#ffb03a" stroke="#ffb03a" stroke-width="20" stroke-linejoin="round"/>')
    o+=alga(W*.05,H*.985,1,"#178a63")+alga(W*.95,H*.985,1.1,"#22b07d",-1)+coral(W*.88,H*.985,.9,"#c86bff")
    o+=peixe(W*.2,H*.085,.72,"#ffb52e","#ff7a1f")+peixe(W*.33,H*.118,.5,"#ffb52e","#ff7a1f")+peixe(W*.78,H*.17,.66,"#ff7d9c","#e8436d",-1)+peixe(W*.12,H*.8,.6,"#b78bff","#7c4be0")
    return d,o+"".join(bolha(r.random()*W,(r.random()*.3 if i%2 else .62+r.random()*.3)*H,8+r.random()**2*36,.75) for i in range(30))
def heroi(W,H,m):
    d=grad("g",[(0,"#35c3ff"),(.5,"#8be1ff"),(1,"#fff2a8")],0,0,0,1)+'<pattern id="p" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="5.5" cy="5.5" r="3.4" fill="#0a7cc4" opacity=".32"/><circle cx="16.5" cy="16.5" r="3.4" fill="#0a7cc4" opacity=".32"/></pattern><linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#000"/></linearGradient><mask id="mm"><rect width="100%" height="100%" fill="url(#d)"/></mask>'
    cx,cy=W*.5,H*.1; o=f'<rect width="{W}" height="{H}" fill="url(#g)"/>'+"".join(f'<path d="M{cx:.0f} {cy:.0f}L{cx+H*1.2*math.cos(a):.0f} {cy+H*1.2*math.sin(a):.0f}L{cx+H*1.2*math.cos(a+.12):.0f} {cy+H*1.2*math.sin(a+.12):.0f}Z" fill="#fff" opacity=".28"/>' for a in [i*math.pi/13 for i in range(26)])+f'<rect width="{W}" height="{H}" fill="url(#p)" mask="url(#mm)"/>'
    def estouro(x,y,R1,R2,n,c,sem):
        r=R(sem); p="L".join(f"{x+(R1*(.85+r.random()*.3) if i%2==0 else R2)*math.cos(i*math.pi/n):.0f} {y+(R1*(.8+r.random()*.25) if i%2==0 else R2)*.8*math.sin(i*math.pi/n):.0f}" for i in range(2*n)); return f'<path d="M{p}Z" fill="#111" transform="translate(9 11)"/><path d="M{p}Z" fill="{c}" stroke="#111" stroke-width="9" stroke-linejoin="round"/>'
    o+=nuvem(W*.16,H*.045,1.2,"#111")+nuvem(W*.155,H*.041,1.12,"#fff")+nuvem(W*.86,H*.075,1.1,"#111")+nuvem(W*.856,H*.071,1.02,"#fff")
    r=R(4); 
    for cor,y,bx,jj in(("#ff5d8f",.84,92,None),("#5b2be0",.885,104,"#ffd60a"),("#15103a",.93,118,"#ffd60a")):
        x=-20
        while x<W+40:
            w=bx*(.7+r.random()*.6); h=H*(.03+r.random()*.07); o+=f'<rect x="{x:.0f}" y="{y*H-h:.0f}" width="{w:.0f}" height="{H}" fill="{cor}" stroke="#111" stroke-width="6"/>'
            if jj: o+="".join(f'<rect x="{x+14+a*24:.0f}" y="{y*H-h+18+b*28:.0f}" width="12" height="15" fill="{jj}" opacity="{1 if r.random()<.6 else .12}"/>' for a in range(int((w-20)/24)) for b in range(int((h+H*.07)/28)))
            x+=w
    return d,o+estouro(W*.9,H*.2,74,46,10,"#ffd60a",3)+estouro(W*.08,H*.19,58,36,9,"#ff3b5c",8)
def cerejeira(W,H,m):
    r=R(15); d=grad("g",[(0,"#ffe9f0"),(.5,"#fff6f8"),(1,"#ffd5e2")],0,0,0,1); o=f'<rect width="{W}" height="{H}" fill="url(#g)"/><circle cx="{W*.2:.0f}" cy="{H*.1:.0f}" r="{W*.3:.0f}" fill="#ffc2d6" opacity=".6" filter="url(#b2)"/><circle cx="{W*.85:.0f}" cy="{H*.94:.0f}" r="{W*.34:.0f}" fill="#ffb3cb" opacity=".6" filter="url(#b2)"/>'
    def galho(pts,w): return f'<path d="{pts}" stroke="#6b3f45" stroke-width="{w}" fill="none" stroke-linecap="round"/><path d="{pts}" stroke="#8d5a5f" stroke-width="{w*.35:.0f}" fill="none" stroke-linecap="round" transform="translate(-2 -4)"/>'
    u=max(1,W/1100)
    o+=galho(f"M{W+30} {H*.02:.0f}C{W*.82:.0f} {H*.05:.0f} {W*.7:.0f} {H*.03:.0f} {W*.5:.0f} {H*.075:.0f}C{W*.42:.0f} {H*.095:.0f} {W*.36:.0f} {H*.088:.0f} {W*.28:.0f} {H*.11:.0f}",20)+galho(f"M{W*.74:.0f} {H*.042:.0f}C{W*.72:.0f} {H*.09:.0f} {W*.64:.0f} {H*.1:.0f} {W*.6:.0f} {H*.135:.0f}",11)+galho(f"M{W*.9:.0f} {H*.035:.0f}C{W*.9:.0f} {H*.08:.0f} {W*.94:.0f} {H*.11:.0f} {W*.92:.0f} {H*.16:.0f}",10)+galho(f"M-30 {H*.99:.0f}C{W*.14:.0f} {H*.965:.0f} {W*.24:.0f} {H*.975:.0f} {W*.4:.0f} {H*.935:.0f}",15)
    c=[(.97,.02),(.88,.045),(.8,.035),(.74,.06),(.7,.03),(.63,.05),(.56,.07),(.5,.058),(.47,.09),(.4,.08),(.35,.1),(.28,.112),(.61,.13),(.66,.1),(.92,.155),(.95,.1),(.89,.085),(.58,.145),(.05,.985),(.13,.962),(.2,.98),(.28,.962),(.36,.94),(.41,.932)]
    for x,y in c: o+=flor(x*W,y*H,(.5+r.random()*.34)*u,r.random()*72,r.choice(["#fff5f8","#ffdfe9","#ffcadb"]),"#f38bae","#d9417a")
    return d,o+"".join(petala(r.random()*W,H*(.12+r.random()*.86),.18+r.random()*.26,r.random()*360,r.choice(["#ffb1c9","#ff9dbb","#ffd0de"]),"#fff") for _ in range(46))
def galaxia(W,H,m):
    r=R(21); d=grad("g",[(0,"#1a0b45"),(.4,"#0a0626"),(1,"#150a3a")],0,0,0,1)+grad("p",[(0,"#ffd9a8"),(.5,"#ff8a5c"),(1,"#7a1f6b")])+grad("q",[(0,"#a8f0ff"),(1,"#2a5bd6")])+grad("an",[(0,"#ffe6c9"),(1,"#b98bff")],0,0,1,0)
    o=f'<rect width="{W}" height="{H}" fill="url(#g)"/>'+"".join(f'<ellipse cx="{x*W:.0f}" cy="{y*H:.0f}" rx="{a*W:.0f}" ry="{b*H:.0f}" fill="{c}" opacity="{q}" filter="url(#b2)" transform="rotate({g} {x*W:.0f} {y*H:.0f})"/>' for x,y,a,b,c,q,g in((.8,.08,.5,.06,"#8a3bff",.6,-20),(.2,.2,.4,.05,"#ff4fa8",.34,24),(.15,.9,.5,.06,"#3b6bff",.55,-16),(.9,.82,.36,.05,"#ff6bd0",.35,20)))+pontos(260,4,W,0,H,["#fff","#ffe9c9","#cfe0ff"],.8,3.2)
    px,py,q=(W*.8,H*.1,W*.105) if W<H else (W*.82,H*.2,120)
    o+=f'<g transform="translate({px:.0f} {py:.0f}) rotate(-22)"><path d="M{-q*1.9:.0f} 0A{q*1.9:.0f} {q*.5:.0f} 0 0 1 {q*1.9:.0f} 0" fill="none" stroke="url(#an)" stroke-width="{q*.16:.0f}" opacity=".8"/><circle r="{q:.0f}" fill="url(#p)"/><path d="M{-q*.94:.0f} {-q*.3:.0f}C{-q*.3:.0f} {-q*.1:.0f} {q*.3:.0f} {-q*.5:.0f} {q*.92:.0f} {-q*.35:.0f}M{-q*.95:.0f} {q*.25:.0f}C{-q*.3:.0f} {q*.5:.0f} {q*.3:.0f} {q*.1:.0f} {q*.95:.0f} {q*.28:.0f}" stroke="#fff" stroke-opacity=".3" stroke-width="{q*.14:.0f}" fill="none"/><path d="M{-q*1.9:.0f} 0A{q*1.9:.0f} {q*.5:.0f} 0 0 0 {q*1.9:.0f} 0" fill="none" stroke="url(#an)" stroke-width="{q*.16:.0f}"/></g><circle cx="{W*.14:.0f}" cy="{H*.055:.0f}" r="{q*.34:.0f}" fill="url(#q)"/>'
    o+="".join(gira(x*W,y*H,1,a,'<path d="M0 0L-170 3L0 6Z" fill="#fff" opacity=".8"/><circle r="5" cy="3" fill="#fff"/>') for x,y,a in((.46,.16,-28),(.34,.05,-28)))
    gx,gy=W*.84,H*.93; o+=f'<path d="M0 {H}V{H*.965:.0f}C{W*.2:.0f} {H*.93:.0f} {W*.45:.0f} {H*.955:.0f} {W*.6:.0f} {H*.94:.0f}S{W*.9:.0f} {H*.925:.0f} {W} {H*.945:.0f}V{H}Z" fill="#3b2a78"/><g fill="#2a1d5c"><ellipse cx="{W*.2:.0f}" cy="{H*.972:.0f}" rx="60" ry="14"/><ellipse cx="{W*.52:.0f}" cy="{H*.965:.0f}" rx="40" ry="10"/><ellipse cx="{W*.78:.0f}" cy="{H*.98:.0f}" rx="70" ry="15"/></g>'
    o+=gira(gx,gy,1.15,14,'<path d="M0-130C34-98 42-46 32 0H-32C-42-46-34-98 0-130Z" fill="#f3f0ff"/><path d="M0-130C17-114 28-94 33-72H-33C-28-94-17-114 0-130Z" fill="#ff5c7a"/><circle cy="-50" r="14" fill="#5ad1ff" stroke="#8a7bd6" stroke-width="6"/><path d="M-34-30L-58 8L-30-2ZM34-30L58 8L30-2Z" fill="#ff5c7a"/><path d="M-14 2L0 44L14 2Z" fill="#ffb03a"/>')
    return d,o
def pixel(W,H,m):
    P=8 if W<H else 9; r=R(6); d=''; o=""; c=["#120b2e","#1a1142","#241a5c","#35257a"]; n=int(H/P)+1; mm=int(W/P)+1
    for i,cc in enumerate(c): o+=f'<rect y="{H*i/4:.0f}" width="{W}" height="{H/4+1:.0f}" fill="{cc}"/>'
    q=lambda x,y,w,h,cor: f'<rect x="{x*P}" y="{y*P}" width="{w*P}" height="{h*P}" fill="{cor}"/>'
    o+="".join(q(r.randrange(mm),r.randrange(int(n*.7)),1,1,r.choice(["#fff","#ffd23f","#7df9ff"])) for _ in range(120))
    L=["..XXXX..",".XXXXXX.","XXXXXXXX","XXXXXXXX","XXXXXXXX","XXXXXXXX",".XXXXXX.","..XXXX.."]; lx=int(mm*.76); ly=int(n*.05)
    for j,l in enumerate(L):
        for i,ch in enumerate(l):
            if ch=="X": o+=q(lx+i*2,ly+j*2,2,2,"#ffe27a" if (i+j)%7 else "#e0b84a")
    nu=["...XXXX.....",".XXXXXXXXX..","XXXXXXXXXXXX"]; 
    for bx,by,s in((int(mm*.05),int(n*.06),2),(int(mm*.4),int(n*.13),1),(int(mm*.62),int(n*.16),2)):
        for j,l in enumerate(nu):
            for i,ch in enumerate(l):
                if ch=="X": o+=q(bx+i*s,by+j*s,s,s,"#5a47b8")
    base=int(n*.93)
    for cc,h0,pas in(("#3c2b8a",11,5),("#2a1d66",7,4)):
        hh=h0; 
        for x in range(0,mm,pas): hh=max(3,min(h0+5,hh+r.choice([-2,-1,0,1,2]))); o+=q(x,base-hh,pas,hh+20,cc)
    o+=q(0,base,mm,1,"#7dff8a")+q(0,base+1,mm,2,"#2fbf5b")+q(0,base+3,mm,20,"#8a4b2a")+"".join(q(r.randrange(mm),base+4+r.randrange(12),2,1,"#6d3820") for _ in range(70))
    def sp(l,x,y,cs,s=1): return "".join(q(x+i*s,y+j*s,s,s,cs[ch]) for j,a in enumerate(l) for i,ch in enumerate(a) if ch in cs)
    arb=["...GGG...","..GGHGG..",".GGGGGHG.","GGHGGGGGG","GGGGGHGGG",".GGHGGGG.","...TTT...","...TTT...","...TTT..."]
    for x in (int(mm*.04),int(mm*.8)): o+=sp(arb,x,base-18,{"G":"#2fbf5b","H":"#7dff8a","T":"#7a4324"},2)
    moeda=[".YYY.","YYWYY","YWYYY","YYYYY",".YYY."]; o+="".join(sp(moeda,int(mm*.38)+i*8,base-16-(2 if i%2 else 0),{"Y":"#ffd23f","W":"#fff6c9"}) for i in range(3))
    bloco=["OOOOOO","OWWWWO","OWYYWO","OWYYWO","OWWWWO","OOOOOO"]; o+="".join(sp(bloco,int(mm*.08)+i*6,int(n*.175),{"O":"#c0561f","W":"#ff9d3f","Y":"#ffe27a"}) for i in range(3))
    return d,o
def cordel(W,H,m):
    r=R(12); P="#f3e6c8"; T="#1d1410"; V="#c5301f"; d='<filter id="tx"><feTurbulence type="fractalNoise" baseFrequency=".8 .5" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .3  0 0 0 0 .15  0 0 0 .5 -.16"/></filter>'; o=f'<rect width="{W}" height="{H}" fill="{P}"/>'
    sx,sy,q=(W*.79,H*.095,W*.115) if W<H else (W*.82,H*.19,110)
    o+=f'<g transform="translate({sx:.0f} {sy:.0f})">'+"".join(f'<path d="M0 {-q*1.14:.0f}L{q*.1:.0f} {-q*(1.5+(i%2)*.24):.0f}L{-q*.1:.0f} {-q*(1.5+(i%2)*.24):.0f}Z" fill="{V if i%2 else T}" transform="rotate({i*18})"/>' for i in range(20))+f'<circle r="{q:.0f}" fill="{V}"/><circle r="{q*.8:.0f}" fill="none" stroke="{P}" stroke-width="4" stroke-dasharray="14 8"/><path d="M{-q*.4:.0f} {-q*.1:.0f}q{q*.12:.0f} {-q*.14:.0f} {q*.24:.0f} 0M{q*.16:.0f} {-q*.1:.0f}q{q*.12:.0f} {-q*.14:.0f} {q*.24:.0f} 0M{-q*.34:.0f} {q*.26:.0f}q{q*.34:.0f} {q*.3:.0f} {q*.68:.0f} 0" stroke="{P}" stroke-width="7" fill="none" stroke-linecap="round"/></g>'
    ave=lambda x,y,s,f: f'<g transform="translate({x:.0f} {y:.0f}) scale({s*f} {s})" fill="{T}"><path d="M0 0C30-40 86-46 124-16L166-26L134 4C120 40 60 52 20 34L-46 52L-30 24Z"/><path d="M40 0C34-50 0-80-40-90C-30-54-10-20 20 12Z"/><circle cx="112" cy="-10" r="5" fill="{P}"/><path d="M30 20C50 26 74 24 92 12M10-10L-18-62M24-8L2-58" stroke="{P}" stroke-width="4" fill="none"/></g>'
    o+=ave(W*.12,H*.055,.9,1)+ave(W*.42,H*.115,.62,-1)
    o+=f'<path d="M0 {H*.945:.0f}C{W*.2:.0f} {H*.915:.0f} {W*.4:.0f} {H*.95:.0f} {W*.6:.0f} {H*.93:.0f}S{W*.9:.0f} {H*.925:.0f} {W} {H*.94:.0f}V{H}H0Z" fill="{T}"/>'+"".join(f'<path d="M0 {H*y:.0f}C{W*.3:.0f} {H*(y-.012):.0f} {W*.6:.0f} {H*(y+.014):.0f} {W} {H*(y-.003):.0f}" stroke="{P}" stroke-width="{w}" fill="none"/>' for y,w in((.957,5),(.968,8),(.981,5),(.992,9)))
    for i in range(max(1,round(W/824))): x=i*824; o+=cacto(x+110,H*.945,.62,T,P)+cacto(x+720,H*.94,.78,T,P)+cacto(x+640,H*.94,.4,T,P)+gira(x+400,H*.94,1,0,f'<path d="M-90 0V-56H90V0Z" fill="{T}"/><path d="M-112-52L0-112L112-52Z" fill="{V}" stroke="{T}" stroke-width="6"/><path d="M-20 0V-38H20V0Z" fill="{P}"/><rect x="-70" y="-38" width="30" height="20" fill="{P}"/><rect x="42" y="-38" width="30" height="20" fill="{P}"/><path d="M-96-58L0-108L96-58" stroke="{P}" stroke-width="3" fill="none"/>')
    flor2=lambda x,y,s: gira(x,y,s,0,"".join(f'<path d="M0 0C-16-20-12-44 0-52C12-44 16-20 0 0Z" fill="{V}" transform="rotate({k*45})"/><path d="M0-10V-40" stroke="{P}" stroke-width="3" transform="rotate({k*45})"/>' for k in range(8))+f'<circle r="11" fill="{T}"/>')
    o+="".join(flor2(x*W,y*H,s) for x,y,s in((.06,.155,.62),(.95,.205,.5)))
    return d,o+f'<rect width="{W}" height="{H}" filter="url(#tx)" opacity=".55"/>'
def delta(W,H,m):
    d=grad("g",[(0,"#ff8f5a"),(.16,"#ffbe7d"),(.34,"#ffe7c2"),(.7,"#fff3dd"),(1,"#ffe2b5")],0,0,0,1)+grad("a",[(0,"#4fc0b4"),(1,"#0f5d6b")],0,0,0,1)+grad("s",[(0,"#fff9e4"),(1,"#ffd98f")],0,0,0,1); sx,sy=(W*.72,H*.11) if W<H else (W*.76,H*.2)
    o=f'<rect width="{W}" height="{H}" fill="url(#g)"/><circle cx="{sx:.0f}" cy="{sy:.0f}" r="{min(W,H)*.24:.0f}" fill="#fff2c9" opacity=".7" filter="url(#b2)"/><circle cx="{sx:.0f}" cy="{sy:.0f}" r="{min(W,H)*.12:.0f}" fill="url(#s)"/>'+"".join(f'<path d="M{x*W:.0f} {y*H:.0f}h{w}" stroke="#fff" stroke-opacity=".55" stroke-width="12" stroke-linecap="round"/>' for x,y,w in((.04,.04,160),(.3,.022,110),(.5,.17,140),(.02,.165,120)))
    o+=guara(W*.3,H*.075,.52)+guara(W*.47,H*.05,.38)+guara(W*.5,H*.112,.44)+guara(W*.2,H*.13,.34)
    o+=onda(W,H*.875,38,W/2.2,.4,H,"#f6ddb0")+onda(W,H*.9,30,W/2,2.2,H,"#eac78d")+f'<path d="M0 {H}V{H*.935:.0f}C{W*.3:.0f} {H*.92:.0f} {W*.5:.0f} {H*.945:.0f} {W} {H*.928:.0f}V{H}Z" fill="url(#a)"/>'+"".join(f'<path d="M{x*W:.0f} {y*H:.0f}h{w}" stroke="#d3fbf3" stroke-opacity=".6" stroke-width="6" stroke-linecap="round"/>' for x,y,w in((.08,.95,120),(.5,.958,170),(.25,.972,140),(.7,.98,150)))
    pal=lambda x,y,s,f: f'<g transform="translate({x:.0f} {y:.0f}) scale({s*f} {s})"><path d="M0 0C8-90 22-170 60-240" stroke="#6d4a2f" stroke-width="15" fill="none" stroke-linecap="round"/><g fill="#1f7a55"><path d="M60-240C10-300-60-290-100-240C-50-262 0-256 60-240Z"/><path d="M60-240C60-310 0-350-50-344C0-326 30-290 60-240Z"/><path d="M60-240C90-310 160-320 200-280C150-286 110-272 60-240Z"/><path d="M60-240C120-250 170-220 180-170C150-206 110-226 60-240Z"/><path d="M60-240C20-220-20-180-20-140C0-180 26-212 60-240Z"/></g><circle cx="56" cy="-232" r="10" fill="#8a5a33"/><circle cx="72" cy="-226" r="10" fill="#8a5a33"/></g>'
    o+=pal(W*.05,H*.94,.78,1)+pal(W*.14,H*.945,.55,1)+pal(W*.97,H*.935,.7,-1)
    o+=gira(W*.56,H*.944,1,0,'<path d="M-80 0H84C76 26 60 32 44 32H-46C-62 32-74 20-80 0Z" fill="#c8442e"/><path d="M-76 8H80" stroke="#fff" stroke-width="5"/><path d="M0 0V-128" stroke="#5a3a24" stroke-width="7"/><path d="M6-124C60-92 74-44 72-10H6Z" fill="#fffaf0"/><path d="M-6-110C-40-80-50-44-52-10H-6Z" fill="#ffcf6b"/>')
    return d,o
def chuva(W,H,m):
    r=R(33); d=grad("g",[(0,"#10182e"),(.5,"#1d2b48"),(1,"#0c1222")],0,0,0,1); o=f'<rect width="{W}" height="{H}" fill="url(#g)"/>'
    cs=["#ffb45c","#ff7a8a","#ffd98f","#8fb7ff","#ff9ecb","#7fe0d0"]
    o+='<g style="mix-blend-mode:screen">'+"".join(f'<circle cx="{r.random()*W:.0f}" cy="{H*(r.choice([r.random()*.24,.74+r.random()*.26])):.0f}" r="{18+r.random()*46:.0f}" fill="{r.choice(cs)}" opacity="{.14+r.random()*.3:.2f}" filter="url(#b0)"/>' for _ in range(int(64*W/824)))+'</g>'
    x=0
    while x<W: w=60+r.random()*70; h=H*(.05+r.random()*.12); o+=f'<rect x="{x:.0f}" y="{H-h:.0f}" width="{w:.0f}" height="{h:.0f}" fill="#0a1020" opacity=".72" filter="url(#b00)"/>'; x+=w
    # gotas e trilhas no vidro
    for _ in range(int(150*W/824)):
        x,y,s=r.random()*W,r.random()*H,2.5+r.random()**2*11; o+=f'<g transform="translate({x:.0f} {y:.0f})"><ellipse rx="{s:.1f}" ry="{s*1.2:.1f}" fill="#dbe8ff" opacity=".16"/><path d="M{-s*.6:.1f} {s*.5:.1f}A{s:.1f} {s*1.2:.1f} 0 0 0 {s*.6:.1f} {s*.6:.1f}" stroke="#fff" stroke-opacity=".6" stroke-width="{max(1,s*.16):.1f}" fill="none"/><circle cx="{-s*.3:.1f}" cy="{-s*.45:.1f}" r="{s*.2:.1f}" fill="#fff" opacity=".8"/></g>'
    for _ in range(int(16*W/824)): x,y,h=r.random()*W,r.random()*H*.7,60+r.random()*200; o+=f'<path d="M{x:.0f} {y:.0f}q{r.random()*10-5:.0f} {h*.5:.0f} 0 {h:.0f}" stroke="#dbe8ff" stroke-opacity=".13" stroke-width="7" stroke-linecap="round" fill="none"/><ellipse cx="{x:.0f}" cy="{y+h:.0f}" rx="7" ry="10" fill="#e6efff" opacity=".4"/>'
    # coração desenhado no vidro embaçado
    o+=gira(W*.83,H*.1,2,-8,f'<path d="{COR}" fill="none" stroke="#eaf2ff" stroke-opacity=".34" stroke-width="7" stroke-linecap="round"/>')+gira(W*.1,H*.885,1.3,10,f'<path d="{COR}" fill="none" stroke="#eaf2ff" stroke-opacity=".3" stroke-width="8"/>')
    return d,o
def jardim(W,H,m):
    r=R(18); d=grad("g",[(0,"#f6fbec"),(.5,"#fcfdf4"),(1,"#e6f3d6")],0,0,0,1); o=f'<rect width="{W}" height="{H}" fill="url(#g)"/>'; V=[("#3f8f5a","#2c6b41"),("#6fb36a","#4b8c4c"),("#a8cf7a","#7fab54"),("#2f7a66","#1f5a4a")]
    n=int(W/90)+2
    for i in range(n):
        c=V[i%4]; o+=folhagem(i*W/(n-1),-34,.72+r.random()*.34,180+r.random()*50-25,*c)
    for i in range(n): c=V[(i+1)%4]; o+=folhagem(i*W/(n-1)+r.random()*30,H+30,.8+r.random()*.5,r.random()*56-28,*c)
    def rosaF(x,y,s,c,c2): return gira(x,y,s,r.random()*60,"".join(f'<path d="M0 0C-44-22-40-70 0-74C40-70 44-22 0 0Z" fill="{c}" stroke="{c2}" stroke-width="3" transform="rotate({k*60})"/>' for k in range(6))+"".join(f'<path d="M0 0C-24-14-22-42 0-44C22-42 24-14 0 0Z" fill="{c2}" opacity=".55" transform="rotate({k*72+20})"/>' for k in range(5))+'<circle r="13" fill="#ffd45e"/>')
    F=[("#ff8fa8","#e8547a"),("#ffd1dc","#f48aa6"),("#ffb86b","#f0872e"),("#c9a2ff","#8f5fe0"),("#fff","#f3c4d2")]
    for i in range(int(7*W/824)): x=(i+.5)*W/int(7*W/824); o+=rosaF(x+r.random()*40-20,H*(.012+r.random()*.05),.62+r.random()*.3,*F[i%5])+rosaF(x+r.random()*50-25,H*(.945+r.random()*.05),.7+r.random()*.4,*F[(i+2)%5])
    o+=gira(W*.2,H*.15,.62,-24,borboleta("#ff9f4a","#ffc98a"))+gira(W*.86,H*.18,.5,18,borboleta("#7aa8ff","#b5ccff"))+gira(W*.9,H*.84,.55,-14,borboleta("#c98bff","#e3c4ff"))
    return d,o
def sjoao(W,H,m):
    r=R(24); d=grad("g",[(0,"#101a4a"),(.5,"#22205f"),(.85,"#5b2a5e"),(1,"#8a3a3a")],0,0,0,1)+grad("fo",[(0,"#fff3a0"),(.5,"#ffae2b"),(1,"#ff4d1f")],0,0,0,1); o=f'<rect width="{W}" height="{H}" fill="url(#g)"/>'+pontos(120,5,W,0,H*.7,"#fff",1,3)
    C=["#ff3b5c","#ffd23f","#2fd08a","#3fa9ff","#ff8a2b","#c77bff","#fff"]
    def varal(x0,y0,x1,y1,q,k0):
        s=f'<path d="M{x0:.0f} {y0:.0f}Q{(x0+x1)/2:.0f} {(y0+y1)/2+q*2:.0f} {x1:.0f} {y1:.0f}" stroke="#f7e7c9" stroke-width="3" fill="none"/>'; n=max(3,int(abs(x1-x0)/58))
        for i in range(n):
            t=(i+.5)/n; x=(1-t)**2*x0+2*t*(1-t)*(x0+x1)/2+t*t*x1; y=(1-t)**2*y0+2*t*(1-t)*((y0+y1)/2+q*2)+t*t*y1; a=math.degrees(math.atan2(y1-y0+q*4*(1-2*t),x1-x0)); s+=gira(x,y,1,a,f'<path d="M-21 0H21V54L0 36L-21 54Z" fill="{C[(i+k0)%7]}"/><path d="M-21 0H21V9H-21Z" fill="#000" opacity=".12"/>')
        return s
    o+=varal(-20,H*.008,W+20,H*.02,H*.022,0)+varal(-20,H*.085,W*.55,H*.03,H*.02,2)+varal(W*.45,H*.035,W+20,H*.1,H*.018,4)
    balao=lambda x,y,s,c,c2: gira(x,y,s,0,f'<circle r="86" cy="10" fill="#ffb03a" opacity=".32" filter="url(#b1)"/><path d="M0-74L50-26L34 44H-34L-50-26Z" fill="{c}"/><path d="M0-74L18-26L12 44H-12L-18-26Z" fill="{c2}"/><path d="M-50-26H50M-34 44H34" stroke="#fff" stroke-width="5" opacity=".7"/><path d="M-16 44L0 66L16 44Z" fill="url(#fo)"/>')
    o+=balao(W*.84,H*.17,.9,"#ff4d6d","#ffd23f")+balao(W*.13,H*.165,.62,"#2fd08a","#fff")+balao(W*.5,H*.14,.4,"#3fa9ff","#ffd23f")
    o+=f'<ellipse cx="{W*.5:.0f}" cy="{H*.965:.0f}" rx="{min(W*.5,520):.0f}" ry="{H*.1:.0f}" fill="#ff8a2b" opacity=".5" filter="url(#b2)"/>'+onda(W,H*.952,18,W/2,1,H,"#2a1430")
    fx=W*.5 if W<H else W*.3; o+=gira(fx,H*.962,1.15,0,'<path d="M-4-170C60-110 74-60 54-14H-54C-78-64-34-84-40-130C-20-118-12-104-8-90C4-112 4-140-4-170Z" fill="url(#fo)"/><path d="M0-96C30-64 34-36 24-12H-26C-38-40-14-58 0-96Z" fill="#fff6c9"/><g stroke="#5a331c" stroke-width="20" stroke-linecap="round"><path d="M-66 10L66-18M-66-18L66 10"/></g><g stroke="#8a5330" stroke-width="5" stroke-linecap="round"><path d="M-60 6L50-16M-60-20L50 4"/></g>')
    casa=lambda x,y,s,c: gira(x,y,s,0,f'<rect x="-70" y="-70" width="140" height="80" fill="{c}"/><path d="M-88-66L0-124L88-66Z" fill="#b5452e"/><path d="M-18 10V-38A18 18 0 0 1 18-38V10Z" fill="#3a1c22"/><rect x="-54" y="-44" width="24" height="26" fill="#ffd98f"/><rect x="32" y="-44" width="24" height="26" fill="#ffd98f"/>')
    o+=casa(W*.1,H*.958,.9,"#ffcf6b")+casa(W*.9,H*.958,1,"#7fd6c2")
    return d,o
def caderno(W,H,m):
    d=''; o=f'<rect width="{W}" height="{H}" fill="#fdfcf6"/>'+"".join(f'<path d="M0 {y}H{W}" stroke="#9cc2ee" stroke-opacity=".5" stroke-width="2"/>' for y in range(36,int(H),44))+f'<path d="M74 0V{H}" stroke="#ff8fa0" stroke-opacity=".6" stroke-width="3"/>'
    tr=lambda g,cor,w=1: "".join(f'<path d="{g[c]}" fill="none" stroke="{cor}" stroke-width="{float(c[1:])*w}" stroke-linecap="round" stroke-linejoin="round"/>' for c in g if c[0]=="l")+(f'<path d="{g["r"]}" fill="none" stroke="{cor}" stroke-width="1.8" opacity=".75"/>' if "r" in g else "")+(f'<path d="{g["c"]}" fill="{cor}"/>' if "c" in g else "")
    from selos import S; cs=["#2f45e8","#ff3b6b","#12a67a","#ff9500","#7a4be0","#1d8fa6"]; ks=["estrela","aviao","coracao","lua","foguete","flor","raio","gato","nota","borboleta","sol","cafe","cogumelo","passaro"]
    pos=[(.84,.035),(.6,.07),(.9,.11),(.7,.15),(.42,.03),(.25,.12),(.93,.2),(.16,.9),(.4,.95),(.64,.92),(.86,.95),(.9,.86),(.25,.97),(.52,.17)]
    u=1 if W<H else 1.3
    for i,(k,(x,y)) in enumerate(zip(ks,pos)): o+=gira(x*W-50*1.15*u,y*H-50*1.15*u,1.15*u,(i*37)%30-15,tr(m(S[k][2],300+i*7,3.2),cs[i%6]))
    o+="".join(f'<circle cx="26" cy="{y}" r="11" fill="#d9dce2"/><circle cx="26" cy="{y+2}" r="11" fill="none" stroke="#b6bac4" stroke-width="2"/>' for y in range(60,int(H),132))
    return d,o
# ---------- lista: nome, modo, cores, fontes, efeito, ícone ----------
M={
 "palco":("Palco","escuro",dict(ac="#c77bff",ac2="#ff7ae6",on="#1a0638",act="#dcb0ff",bg="#1a0b42",bg2="#1f0e4e",card="#2c1763"),"jakarta","audiowide","luzes","palco",palco),
 "rose":("Rosé","escuro",dict(ac="#ff4f9a",ac2="#ffb3d3",on="#20000e",act="#ff8dbd",bg="#0d0509",bg2="#12070c",card="#211017"),"urbanist","abril","brilho","rosa-noite",rosanoite),
 "lua":("Lua cheia","escuro",dict(ac="#f2d58a",ac2="#9db9e8",on="#1a1606",act="#f5dda0",bg="#0f1a34",bg2="#121f3d",card="#1b2b4e"),"crimson","special","vagalumes","lua",lua),
 "mar":("Fundo do mar","claro",dict(ac="#ff7a59",ac2="#ffc53d",on="#ffffff",act="#c9462a",bg="#d9f4fb",bg2="#cdeff8",card="#ffffff"),"fredoka","lilita","bolhas","mar",mar),
 "heroi":("Quadrinho","claro",dict(ac="#ff2e4c",ac2="#ffd60a",on="#ffffff",act="#d3112f",bg="#eaf8ff",bg2="#e2f5ff",card="#ffffff"),"grandstander","bangers","estalos","quadrinho",heroi),
 "cerejeira":("Cerejeira","claro",dict(ac="#e8487f",ac2="#ff9dbb",on="#ffffff",act="#c42a62",bg="#fff4f7",bg2="#ffeff4",card="#ffffff"),"delius","parisienne","petalas","cerejeira",cerejeira),
 "galaxia":("Galáxia","escuro",dict(ac="#8a7bff",ac2="#ff8a5c",on="#ffffff",act="#b5abff",bg="#0c0729",bg2="#100a33",card="#1d1550"),"exo","orbitron","cadentes","galaxia",galaxia),
 "pixel":("8 bits","escuro",dict(ac="#37e6a0",ac2="#ffd23f",on="#04231a",act="#5cf0b6",bg="#1a1142",bg2="#1e144c",card="#2b1f66"),"pixelify","silkscreen","pixels","pixel",pixel),
 "cordel":("Cordel","claro",dict(ac="#c5301f",ac2="#1d1410",on="#fff6e0",act="#a8230f",bg="#f3e6c8",bg2="#efe0bd",card="#fbf2dc"),"zilla","amatic","folhas","cordel",cordel),
 "delta":("Delta","claro",dict(ac="#d8352c",ac2="#1f9a92",on="#ffffff",act="#b9251d",bg="#fff3df",bg2="#ffefd6",card="#fffdf8"),"quicksand","righteous","guaras","delta",delta),
 "sjoao":("São João","escuro",dict(ac="#ffb52e",ac2="#ff4d6d",on="#2b1600",act="#ffc861",bg="#1c1c52",bg2="#211f5a",card="#2f2b70"),"baloo","lobster","fagulhas","sao-joao",sjoao),
 "chuva":("Chuva","escuro",dict(ac="#ff9ecb",ac2="#8fb7ff",on="#2a0a1b",act="#ffb6d8",bg="#131d36",bg2="#17223e",card="#223050"),"cormorant","italiana","chuva","chuva",chuva),
 "jardim":("Jardim","claro",dict(ac="#2f8f5a",ac2="#ff8fa8",on="#ffffff",act="#1f7145",bg="#f7fbef",bg2="#f2f8e6",card="#ffffff"),"nunito","playwrite","borboletas","jardim",jardim),
 "caderno":("Caderno","claro",dict(ac="#2f45e8",ac2="#ff3b6b",on="#ffffff",act="#2f45e8",bg="#fdfcf6",bg2="#f9f7ee",card="#ffffff"),"patrick","sketch","rabiscos","caderno",caderno),
}

def tx(t,tam,cor,bor,fam="Bangers",y=0): return f'<text text-anchor="middle" y="{y}" font-family="{fam}" font-size="{tam}" fill="{cor}" stroke="{bor}" stroke-width="{tam*.12:.0f}" stroke-linejoin="round" paint-order="stroke">{t}</text>'
def px2(l,cs,P=16): w=len(l[0])*P; h=len(l)*P; return "".join(f'<rect x="{x*P-w/2}" y="{y*P-h/2}" width="{P+.5}" height="{P+.5}" fill="{cs[c]}"/>' for y,a in enumerate(l) for x,c in enumerate(a) if c in cs)
LINHA='stroke="#1d1410" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"'
FIG={
 "palco":[f'<g transform="rotate(16)"><rect x="-11" y="20" width="22" height="76" rx="10" fill="#4b1f9e"/><rect x="-11" y="40" width="22" height="7" fill="#ff7ae6"/><path d="{estrelaP(66,31)}" fill="#ffb0f2" stroke="#ffb0f2" stroke-width="16" stroke-linejoin="round" transform="translate(0 -28)"/><path d="{estrelaP(38,18)}" fill="#fff" opacity=".75" transform="translate(0 -28)"/></g>',
   f'<g transform="rotate(-32)"><path d="M-17 2L-10 92H10L17 2Z" fill="#2b2140"/><rect x="-22" y="-8" width="44" height="16" rx="7" fill="#c77bff"/><circle cy="-46" r="42" fill="#b9b2cf"/><path d="M-36-66H36M-42-46H42M-36-26H36M-20-84V-8M0-88V-4M20-84V-8" stroke="#6f678c" stroke-width="5"/></g>',
   f'<path d="{estrelaP(92,44)}" fill="#ffd23f" stroke="#ffd23f" stroke-width="16" stroke-linejoin="round"/><path d="{estrelaP(56,27)}" fill="#fff" opacity=".45"/>'],
 "rose":[f'<g transform="scale(2.3)"><path d="{COR}" fill="#ff4f9a"/><path d="M-24-14C-22-24-14-28-9-27" stroke="#fff" stroke-width="5.5" stroke-linecap="round" fill="none"/></g>',
   '<path d="M-10-4C-44-52-96-52-94-14C-92 26-50 30-10 6Z" fill="#ff4f9a"/><path d="M10-4C44-52 96-52 94-14C92 26 50 30 10 6Z" fill="#ff4f9a"/><path d="M-12 8L-46 84L-22 72L-2 14ZM12 8L46 84L22 72L2 14Z" fill="#d8226f"/><rect x="-18" y="-18" width="36" height="34" rx="12" fill="#ffb3d3"/><path d="M-80-18C-60-28-40-20-26-8M80-18C60-28 40-20 26-8" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".7"/>',
   '<path d="M-84 52L-94-38L-46 0L0-70L46 0L94-38L84 52Z" fill="#1b0c13" stroke="#ff8dbd" stroke-width="9" stroke-linejoin="round"/><circle cx="-94" cy="-44" r="12" fill="#ff8dbd"/><circle cy="-78" r="13" fill="#ffd3e4"/><circle cx="94" cy="-44" r="12" fill="#ff8dbd"/><path d="M-76 34H76" stroke="#ff8dbd" stroke-width="8"/>'],
 "lua":['<path d="M28-92C-36-84-78-30-62 30C-46 86 20 108 70 74C10 76-36 38-34-16C-33-50-10-78 28-92Z" fill="#ffe7a3" stroke="#e0bd62" stroke-width="6"/><path d="M18-26l6 16 17 1-13 11 4 17-14-9-14 9 4-17-13-11 17-1Z" fill="#fff6cf"/>',
   '<g fill="#8fb0e6"><path d="M0 8C34 8 58 42 52 66C47 88 20 78 0 78C-20 78-47 88-52 66C-58 42-34 8 0 8Z"/><ellipse cx="-56" cy="-6" rx="18" ry="26" transform="rotate(-22 -56 -6)"/><ellipse cx="-22" cy="-44" rx="18" ry="28" transform="rotate(-8 -22 -44)"/><ellipse cx="22" cy="-44" rx="18" ry="28" transform="rotate(8 22 -44)"/><ellipse cx="56" cy="-6" rx="18" ry="26" transform="rotate(22 56 -6)"/></g>',
   '<path d="M0-96L40-34H20L58 18H28L72 70H-72L-28 18H-58L-20-34H-40Z" fill="#2f7a66"/><path d="M-12 70H12V96H-12Z" fill="#6d4a2f"/><path d="M0-96L16-70C6-64-6-64-16-70ZM-58 18C-40 30-20 10 0 20C20 30 40 8 58 18L50 6H-50Z" fill="#eaf6ff"/>'],
 "mar":[peixe(8,0,1.75,"#ffb52e","#ff7a1f"),
   f'<path d="{estrelaP(80,34)}" fill="#ff7d5c" stroke="#ff7d5c" stroke-width="28" stroke-linejoin="round"/><circle cx="-16" cy="-6" r="7" fill="#3a1c1c"/><circle cx="16" cy="-6" r="7" fill="#3a1c1c"/><path d="M-12 12Q0 24 12 12" stroke="#3a1c1c" stroke-width="6" stroke-linecap="round" fill="none"/><g fill="#ffd0bf"><circle cy="-56" r="6"/><circle cx="-52" cy="-14" r="6"/><circle cx="52" cy="-14" r="6"/><circle cx="-32" cy="46" r="6"/><circle cx="32" cy="46" r="6"/></g>',
   '<path d="M0 78L-78 4C-90-50-40-88 0-88C40-88 90-50 78 4Z" fill="#ffb3cf"/><path d="M0 74L-50-54M0 74L-18-80M0 74L18-80M0 74L50-54M0 74L-74-8M0 74L74-8" stroke="#f0709b" stroke-width="7" stroke-linecap="round"/><path d="M-26 72H26L18 94H-18Z" fill="#f0709b"/>'],
 "heroi":[f'<path d="{estrelaP(102,66,11)}" fill="#ffd60a" stroke="#111" stroke-width="8" stroke-linejoin="round"/>'+tx("UAU!",64,"#ff2e4c","#111",y=22),
   '<path d="M14-98L-62 14H-10L-34 98L64-26H8L42-98Z" fill="#ffd60a" stroke="#111" stroke-width="9" stroke-linejoin="round"/>',
   f'<path d="{estrelaP(102,62,9)}" fill="#35c8ff" stroke="#111" stroke-width="8" stroke-linejoin="round"/>'+tx("BORA!",50,"#fff","#111",y=18)],
 "cerejeira":[flor(0,0,1.45,8,"#ffdfe9","#f38bae","#d9417a"),
   '<path d="M-78-26H50V16C50 58 22 80-14 80C-50 80-78 58-78 16Z" fill="#fff" stroke="#f38bae" stroke-width="7"/><path d="M50-12C86-18 92 22 70 38C62 44 52 44 46 42" stroke="#f38bae" stroke-width="9" fill="none"/><path d="M-70-10H42V12C10 4-20 24-70 8Z" fill="#b7d98a"/><path d="M-40-46C-52-62-28-70-40-88M-10-46C-22-62 2-70-10-88" stroke="#f3a9c2" stroke-width="7" stroke-linecap="round" fill="none"/>'+flor(-14,44,.28,0,"#ffc2d6","#f38bae","#d9417a"),
   petala(-28,8,2,-28,"#ff9dbb","#fff")+petala(36,20,1.5,34,"#ffc2d6","#fff")+petala(10,-46,1.2,8,"#ffb1c9","#fff")],
 "galaxia":['<defs>'+grad("pz",[(0,"#ffd9a8"),(.5,"#ff8a5c"),(1,"#8a2f7b")])+'</defs><g transform="rotate(-20)"><path d="M-100 0A100 28 0 0 1 100 0" fill="none" stroke="#c9a6ff" stroke-width="12"/><circle r="58" fill="url(#pz)"/><path d="M-54-16C-20-4 14-30 52-20M-56 16C-20 30 20 6 56 16" stroke="#fff" stroke-opacity=".35" stroke-width="9" fill="none"/><path d="M-100 0A100 28 0 0 0 100 0" fill="none" stroke="#e6d4ff" stroke-width="12"/></g>',
   '<g transform="rotate(28) translate(0 6)"><path d="M0-104C40-66 46-26 34 26H-34C-46-26-40-66 0-104Z" fill="#f3f0ff"/><path d="M0-104C18-87 30-68 36-46H-36C-30-68-18-87 0-104Z" fill="#ff5c7a"/><circle cy="-22" r="16" fill="#5ad1ff" stroke="#8a7bd6" stroke-width="7"/><path d="M-36-6L-64 38L-32 26ZM36-6L64 38L32 26Z" fill="#ff5c7a"/><path d="M-18 30L0 88L18 30Z" fill="#ffb03a"/><path d="M-9 30L0 62L9 30Z" fill="#fff1a8"/></g>',
   f'<path d="{estrelaP(84,36)}" fill="#8a7bff" stroke="#8a7bff" stroke-width="20" stroke-linejoin="round"/><circle cx="-18" cy="-4" r="8" fill="#fff"/><circle cx="18" cy="-4" r="8" fill="#fff"/><circle cx="-16" cy="-3" r="4" fill="#120b3a"/><circle cx="20" cy="-3" r="4" fill="#120b3a"/><path d="M-11 15Q0 26 11 15" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none"/>'],
 "pixel":[px2(["..KKKKKK..",".KYYYYYYK.","KYYWWYYYYK","KYWYYYYDYK","KYWYYYYDYK","KYYYYYYDYK","KYYYYYYDYK","KYYYYDDYYK",".KYYYYYYK.","..KKKKKK.."],{"K":"#5a3a00","Y":"#ffd23f","W":"#fff6c9","D":"#e09a1f"},18),
   px2([".KK...KK.","KRRK.KRRK","KRWRKRRRK","KRRRRRRRK","KRRRRRRDK",".KRRRRDK.","..KRRDK..","...KDK...","....K...."],{"K":"#3a0613","R":"#ff3b5c","W":"#ffd0d8","D":"#c41b3c"},20),
   px2(["....KKKK....","..KKGGGGKK..",".KGGHHGGGGK.",".KGHGGGGGGK.","KGGGGGGGGGGK","KGGKGGGGKGGK","KGGKGGGGKGGK","KGGGGGGGGGGK","KGGGKKKKGGGK","KDGGGGGGGGDK",".KKKKKKKKKK."],{"K":"#06281c","G":"#37e6a0","H":"#d8fff0","D":"#1fa874"},16)],
 "cordel":[f'<g transform="translate(0 92) scale(.68)"><g fill="#1d1410"><path d="M-26 0C-30-90-30-160-26-250C-24-290 24-290 26-250C30-160 30-90 26 0Z"/><path d="M-26-90C-90-90-96-130-92-190C-90-214-58-214-58-190C-60-150-50-140-26-140ZM26-130C86-130 92-170 90-226C88-250 58-250 58-226C58-190 50-180 26-180Z"/></g><path d="M-10-20V-250M10-20V-250M-76-196V-130M74-230V-166" stroke="#f3e6c8" stroke-width="6"/><path d="M0-268L-16-298L0-290L16-298Z" fill="#c5301f"/></g>',
   '<g fill="#c5301f">'+"".join(f'<path d="M0-64L12-{92+(i%2)*10}L-12-{92+(i%2)*10}Z" transform="rotate({i*22.5})" fill="{"#c5301f" if i%2 else "#1d1410"}"/>' for i in range(16))+'<circle r="58"/></g><circle r="44" fill="none" stroke="#f3e6c8" stroke-width="5" stroke-dasharray="12 7"/><path d="M-26-10q10-12 20 0M6-10q10-12 20 0M-22 16q22 20 44 0" stroke="#f3e6c8" stroke-width="7" fill="none" stroke-linecap="round"/>',
   '<path d="M-64 20C-64-34-24-70 26-70C34-70 40-64 40-56L84-44L42-28C42 40 4 78-52 78L-92 92L-78 56C-70 46-64 34-64 20Z" fill="#1d1410"/><circle cx="20" cy="-46" r="7" fill="#f3e6c8"/><path d="M-44 20C-20-10 10-6 22 14C6 46-24 52-44 20Z" fill="#c5301f"/><path d="M-30 20C-16 6 0 6 10 14M-26 30C-12 18 0 20 8 24" stroke="#f3e6c8" stroke-width="5" fill="none"/>'],
 "delta":['<g transform="translate(6 0) scale(.98)"><path d="M-30-52C-30-92 24-92 24-56C24-26-8-22-8 4C10-18 66-10 74 30C78 54 40 62 4 58C-34 54-50 26-44-2C-40-22-26-30-26-46Z" fill="#e8202a"/><path d="M-30-60C-54-56-70-40-76-14C-60-34-46-42-28-44Z" fill="#33261f"/><circle cx="-10" cy="-64" r="6" fill="#fff"/><circle cx="-11" cy="-64" r="3" fill="#111"/><path d="M4 8C30 2 50 16 54 34C34 44 10 36 4 8Z" fill="#b3131c"/><path d="M8 58V98M26 56V98" stroke="#e58a7a" stroke-width="6" stroke-linecap="round"/></g>',
   '<path d="M-84 34H88C80 66 60 74 44 74H-46C-66 74-78 62-84 34Z" fill="#c8442e"/><path d="M-80 42H84" stroke="#fff" stroke-width="6"/><path d="M0 34V-96" stroke="#5a3a24" stroke-width="8"/><path d="M8-92C64-58 78-8 76 24H8Z" fill="#fffaf0" stroke="#e9dcc0" stroke-width="4"/><path d="M-8-76C-44-44-54-6-56 24H-8Z" fill="#ffcf6b"/>',
   '<circle cy="6" r="60" fill="#8a5a33"/><path d="M-50-20C-30-4 30-4 50-20C44-50 20-58 0-58C-20-58-44-50-50-20Z" fill="#fff7e8"/><ellipse cy="-22" rx="44" ry="15" fill="#e7f6f2"/><path d="M16-28L44-96" stroke="#ff5c7a" stroke-width="10" stroke-linecap="round"/><path d="M-42-36C-70-74-20-84-14-44Z" fill="#ffd23f" stroke="#ff9500" stroke-width="5"/>'],
 "sjoao":['<path d="M0-100L72-36L50 60H-50L-72-36Z" fill="#ff4d6d"/><path d="M0-100L26-36L18 60H-18L-26-36Z" fill="#ffd23f"/><path d="M-72-36H72M-50 60H50" stroke="#fff" stroke-width="7"/><path d="M-22 60L0 96L22 60Z" fill="#ffae2b"/>',
   '<defs>'+grad("fz",[(0,"#fff3a0"),(.5,"#ffae2b"),(1,"#ff4d1f")],0,0,0,1)+'</defs><path d="M-4-100C52-50 66-14 46 32H-46C-66-12-32-28-36-68C-20-58-12-48-8-34C2-52 4-76-4-100Z" fill="url(#fz)"/><path d="M0-28C26-2 30 16 20 34H-22C-32 14-12 4 0-28Z" fill="#fff6c9"/><g stroke="#6d3f22" stroke-width="20" stroke-linecap="round"><path d="M-62 66L62 42M-62 42L62 66"/></g>',
   '<g transform="rotate(20)"><path d="M-30 60C-40-10-34-84 0-98C34-84 40-10 30 60Z" fill="#ffd23f"/>'+"".join(f'<circle cx="{x}" cy="{y}" r="8" fill="#ffb52e"/>' for y in range(-70,60,20) for x in(-16,2,20))+'<path d="M0 96C-58 80-62 10-48-22C-34 20-18 50 0 96ZM0 96C58 80 62 10 48-22C34 20 18 50 0 96Z" fill="#2fa85f"/></g>'],
 "chuva":['<path d="M-92 4C-88-56-40-88 0-88C40-88 88-56 92 4C76-12 56-12 46 4C34-12 12-12 0 4C-12-12-34-12-46 4C-56-12-76-12-92 4Z" fill="#ff9ecb"/><path d="M0-88C-30-60-46-30-46 4M0-88C30-60 46-30 46 4" stroke="#e86aa3" stroke-width="5" fill="none"/><path d="M0-100V70C0 96 34 96 34 72" stroke="#3a4668" stroke-width="9" stroke-linecap="round" fill="none"/>',
   '<path d="M-56-40H56L44 84H-44Z" fill="#fff"/><path d="M-51 0H51L46 46H-46Z" fill="#8fb7ff"/><rect x="-64" y="-58" width="128" height="22" rx="10" fill="#5b7bc4"/><g transform="translate(0 22) scale(.62)"><path d="'+COR+'" fill="#fff"/></g><path d="M-16-74C-26-86-6-92-16-104M14-74C4-86 24-92 14-104" stroke="#c9d8f5" stroke-width="6" stroke-linecap="round" fill="none"/>',
   '<path d="M0-94C34-42 62-6 62 30A62 62 0 0 1-62 30C-62-6-34-42 0-94Z" fill="#8fb7ff"/><path d="M-34 32A34 34 0 0 0-6 62" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none"/><circle cx="-16" cy="18" r="6" fill="#1d2b48"/><circle cx="20" cy="18" r="6" fill="#1d2b48"/><path d="M-8 34Q2 44 12 34" stroke="#1d2b48" stroke-width="5" stroke-linecap="round" fill="none"/>'],
 "jardim":['<g transform="scale(1.24)">'+"".join(f'<path d="M0 0C-44-22-40-70 0-74C40-70 44-22 0 0Z" fill="#ff8fa8" stroke="#e8547a" stroke-width="4" transform="rotate({k*60})"/>' for k in range(6))+'<circle r="17" fill="#ffd45e"/><circle r="9" fill="#f0a83a"/></g>',
   f'<g transform="rotate(-14) scale(1.5)">{borboleta("#7aa8ff","#b5ccff")}</g>',
   '<path d="M0 96C-10 40-6-10 6-56" stroke="#2c6b41" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M-2 40C-60 44-84 10-86-24C-40-26-6 0-2 40ZM0 8C50 8 80-22 82-58C36-58 4-34 0 8ZM6-44C-26-52-34-78-26-100C2-92 14-70 6-44Z" fill="#6fb36a"/><path d="M-6 36L-62-8M4 4L58-40" stroke="#2c6b41" stroke-width="4"/>'],
 "caderno":None,
}
MUNDO_ICONE={"rose":"rosa-noite","heroi":"quadrinho","pixel":"pixel"}
ADESIVO='<filter id="ad" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="7" result="g"/><feGaussianBlur in="g" stdDeviation=".7" result="g2"/><feComponentTransfer in="g2" result="g3"><feFuncA type="linear" slope="3" intercept="-.6"/></feComponentTransfer><feFlood flood-color="#fff"/><feComposite in2="g3" operator="in" result="b"/><feDropShadow in="b" dx="0" dy="5" stdDeviation="5" flood-color="#000" flood-opacity=".3" result="s"/><feMerge><feMergeNode in="s"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
DEFS='<filter id="b00"><feGaussianBlur stdDeviation="2"/></filter><filter id="b0" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="5"/></filter><filter id="b1" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="18"/></filter><filter id="b2" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="60"/></filter>'
def cena(f,W,H,m): d,o=f(W,H,m); return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs>{DEFS}{d}</defs>{o}</svg>'
if __name__=="__main__":
    OUT=AQUI+"/../app/mundos/"; os.makedirs(OUT,exist_ok=True); so=sys.argv[1:]; folha=[]
    with sync_playwright() as p:
        b=p.chromium.launch(); pg=b.new_page(); pg.set_content("<body></body>"); pg.add_script_tag(path=AQUI+"/mao.js"); mm=lambda f,s,w: pg.evaluate("([f,s,w])=>mao.desenha(f,s,{w})",[f,s,w])
        t=b.new_page()
        for k,x in M.items():
            if so and k not in so: continue
            for nome,W,H in((k,824,1784),(k+"-l",1600,1000)):
                s=cena(x[7],W,H,mm); t.set_viewport_size({"width":W,"height":H}); t.set_content("<body style='margin:0'>"+s+"</body>"); t.wait_for_timeout(100); q=Image.open(io.BytesIO(t.screenshot())).convert("RGB"); q.save(OUT+nome+".webp",quality=80,method=6); folha.append((nome,q.resize((206,446) if W<H else (400,250),Image.LANCZOS),os.path.getsize(OUT+nome+".webp")//1024))
        from selos import S; fam="<style>@font-face{font-family:Bangers;src:url(data:font/woff;base64,"+base64.b64encode(open(AQUI+"/../app/fontes/bangers.woff","rb").read()).decode()+")}body{margin:0;background:transparent}</style>"
        t.set_viewport_size({"width":256,"height":256}); ads=[]
        for k in M:
            if so and k not in so: continue
            L=FIG[k]
            if L is None:
                tr=lambda g,cor: '<g transform="scale(2.5) translate(-50 -50)">'+"".join(f'<path d="{g[c]}" fill="none" stroke="{cor}" stroke-width="{float(c[1:])}" stroke-linecap="round" stroke-linejoin="round"/>' for c in g if c[0]=="l")+(f'<path d="{g["r"]}" fill="none" stroke="{cor}" stroke-width="2"/>' if "r" in g else "")+(f'<path d="{g["c"]}" fill="{cor}"/>' if "c" in g else "")+'</g>'
                L=[tr(mm(S[q][2],50+i,3.6),c) for i,(q,c) in enumerate((("aviao","#2f45e8"),("coracao","#ff3b6b"),("estrela","#ff9500")))]
            for i,f in enumerate(L):
                t.set_content(fam+f'<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="-128 -128 256 256"><defs>{ADESIVO}</defs><g filter="url(#ad)"><g>{f}</g></g></svg>'); t.evaluate("document.fonts.load('20px Bangers')"); t.wait_for_timeout(60); q=Image.open(io.BytesIO(t.screenshot(omit_background=True))).convert("RGBA"); q.save(OUT+f"{k}-f{i+1}.webp",quality=86,method=6); ads.append((k,q.resize((120,120),Image.LANCZOS)))
        b.close()
    im=Image.new("RGB",(14*126+8,3*126+8),"#8aa0b4"); ks=list(dict.fromkeys(k for k,_ in ads)); cnt={}
    for k,q in ads: c=cnt.get(k,0); cnt[k]=c+1; im.paste(q,(8+ks.index(k)*126,8+c*126),q)
    im.save("/tmp/ic/adesivos.png")
    P=[x for x in folha if not x[0].endswith("-l")]; im=Image.new("RGB",(7*214+8,((len(P)+6)//7)*454+8),"#777")
    for i,(n,q,_) in enumerate(P): im.paste(q,(8+i%7*214,8+i//7*454))
    im.save("/tmp/ic/mundos.png"); print({n:s for n,_,s in folha})
    # definições lidas pelo aplicativo
    p=AQUI+"/../app/temas.js"; t=open(p).read(); b="  // mundos: [nome, modo, cores, letra dos textos, letra dos títulos, efeito, ícone]; gerado por arte/mundos.py\n  const MU = {\n"+",\n".join("    "+k+": "+json.dumps([x[0],x[1],x[2],x[3],x[4],x[5],x[6]],ensure_ascii=False) for k,x in M.items())+"\n  };\n"
    ini="  // mundos: ["; fim="\n  };\n"
    if ini in t: i=t.index(ini); j=t.index(fim,i)+len(fim); t=t[:i]+b+t[j:]
    else: i=t.index("  // letras: [nome"); t=t[:i]+b+t[i:]
    open(p,"w").write(t)
