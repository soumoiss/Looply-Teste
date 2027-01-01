# selos das cartas, desenhados à mão: gera app/selos.js
import json,sys,os
from playwright.sync_api import sync_playwright
C="M%s %s m-%s 0 a%s %s 0 1 0 %s 0 a%s %s 0 1 0 -%s 0Z"
def bola(x,y,r): return f"M{x-r} {y}a{r} {r} 0 1 0 {2*r} 0a{r} {r} 0 1 0 {-2*r} 0Z"
def petalas(n,cx,cy,r1,r2,larg,giro=0):
    import math; o=[]
    for i in range(n):
        a=math.radians(giro+i*360/n); u=(math.cos(a),math.sin(a)); v=(-u[1],u[0]); p=lambda s,t:(round(cx+u[0]*s+v[0]*t,1),round(cy+u[1]*s+v[1]*t,1))
        A=p(r1,0);B=p(r1+(r2-r1)*.45,larg);T=p(r2,larg*.55);E=p(r2+2,0);T2=p(r2,-larg*.55);B2=p(r1+(r2-r1)*.45,-larg)
        o.append(f"M{A[0]} {A[1]}C{B[0]} {B[1]} {T[0]} {T[1]} {E[0]} {E[1]}C{T2[0]} {T2[1]} {B2[0]} {B2[1]} {A[0]} {A[1]}Z")
    return o
def estrela(n,cx,cy,R,r,giro=-90):
    import math; p=[]
    for i in range(2*n): a=math.radians(giro+i*180/n); q=R if i%2==0 else r; p.append((round(cx+math.cos(a)*q,1),round(cy+math.sin(a)*q,1)))
    return "M"+"L".join(f"{x} {y}" for x,y in p)+"Z"
R={"r":1}; L={}; V={"c":1}
CORACAO="M50 73C40 65 25 54 25 40C25 31 32 26 38.5 26C44 26 48 29 50 34C52 29 56 26 61.5 26C68 26 75 31 75 40C75 54 60 65 50 73Z"
S={
 "coracao":["Coração","#c4213f",[[CORACAO,R],["M33 40C33 35 36 33 39 33",L]]],
 "flor":["Flor","#d6568a",[*[[p,R] for p in petalas(5,50,49,8,25,10,-90)],[bola(50,49,7),V]]],
 "estrela":["Estrela","#c98a10",[[estrela(5,50,52,28,12.5),R]]],
 "onda":["Onda","#1f78b8",[["M22 62C26 42 40 26 57 30C69 33 72 46 64 51C58 54 52 49 55 44C44 44 40 56 46 62",{}],["M22 63C28 58 33 58 38 63C43 68 49 68 54 63C59 58 65 58 70 63C73 66 76 66 79 64",{}],["M28 73C33 69 37 69 42 73C47 77 52 77 57 73C61 70 66 70 70 73",{"w":3}]]],
 "folha":["Ramo","#2f7d4d",[["M50 76C50 60 50 42 52 24",{}],["M50 66C38 66 29 60 27 50C38 49 47 55 50 66Z",R],["M50 60C62 60 71 54 73 44C62 43 53 49 50 60Z",R],["M51 47C41 46 34 40 33 31C43 31 50 37 51 47Z",R],["M51 42C60 41 66 35 67 26C58 27 52 33 51 42Z",R]]],
 "nota":["Nota","#5b3fb0",[["M40 65V33L68 27V59",{}],["M40 41L68 35",{"w":5}],[bola(34,66,6.5),{"c":1}],[bola(62,60,6.5),{"c":1}]]],
 "lua":["Lua","#28306a",[["M58 25C42 27 31 38 31 52C31 66 43 76 57 75C64 74 70 71 74 65C60 68 48 60 47 46C46 37 51 29 58 25Z",R],[estrela(4,67,38,8,2.6),V],[estrela(4,76,52,5,1.8),V]]],
 "raio":["Raio","#d9641e",[["M56 22L31 54H47L42 78L69 44H53L56 22Z",R]]],
 "rosa":["Rosa","#a3163a",[["M50 26C63 25 70 34 68 44C66 55 58 59 50 59C42 59 34 55 32 44C30 34 37 25 50 26Z",R],["M50 50C43 50 40 45 41 41C42 36 47 34 51 35C56 36 58 40 56 44C54 47 50 46 50 43",{}],["M33 41C38 50 44 54 50 59C57 54 63 49 67 40",{}],["M50 59C50 66 50 72 49 79",{}],["M50 70C42 71 37 67 35 62C42 60 48 63 50 70Z",{"c":1}]]],
 "sol":["Sol","#e08a12",[[bola(50,50,13),R],*[[f"M{50+18*__import__('math').cos(a):.1f} {50+18*__import__('math').sin(a):.1f}L{50+(27 if i%2 else 30)*__import__('math').cos(a):.1f} {50+(27 if i%2 else 30)*__import__('math').sin(a):.1f}",{"w":4}] for i,a in enumerate([k*6.2832/12 for k in range(12)])]]],
 "borboleta":["Borboleta","#7a3fb5",[["M50 46C44 30 30 24 24 31C19 38 27 51 48 51Z",R],["M50 46C56 30 70 24 76 31C81 38 73 51 52 51Z",R],["M49 53C37 52 29 59 32 67C36 75 47 69 50 57",R],["M51 53C63 52 71 59 68 67C64 75 53 69 50 57",R],["M50 41V68",{"w":5}],["M50 41C48 35 45 32 42 31M50 41C52 35 55 32 58 31",{"w":2.6}]]],
 "gato":["Gato","#3b3f4a",[["M29 48L28 26L41 36C46 34 54 34 59 36L72 26L71 48C74 62 64 73 50 73C36 73 26 62 29 48Z",R],[bola(41,52,2.6),V],[bola(59,52,2.6),V],["M47 59H53L50 62.5Z",V],["M50 62C49 67 44 67 42 64M50 62C51 67 56 67 58 64",{"w":2.6}],["M33 60L20 58M33 64L21 67M67 60L80 58M67 64L79 67",{"w":2.2}]]],
 "patinha":["Patinha","#8a5a33",[["M50 50C60 50 69 60 68 68C67 75 59 74 50 74C41 74 33 75 32 68C31 60 40 50 50 50Z",R],["M31 45C27 41 27 34 31 33C35 32 38 37 38 42C38 47 34 48 31 45Z",{"c":1}],["M43 37C39 34 40 25 44 25C48 25 50 31 49 36C48 40 45 40 43 37Z",{"c":1}],["M57 37C61 34 60 25 56 25C52 25 50 31 51 36C52 40 55 40 57 37Z",{"c":1}],["M69 45C73 41 73 34 69 33C65 32 62 37 62 42C62 47 66 48 69 45Z",{"c":1}]]],
 "chave":["Chave","#9a7412",[["M36 27C45 27 51 33 51 42C51 50 45 56 36 56C28 56 22 50 22 42C22 33 28 27 36 27Z",R],[bola(36,41,6),{}],["M47 51L75 76M64 66L70 59M70 72L77 65",{"w":4.6}]]],
 "coroa":["Coroa","#b8860b",[["M26 66L22 36L37 48L50 28L63 48L78 36L74 66Z",R],["M27 73H73",{"w":4.6}],[bola(22,33,3),V],[bola(50,25,3),V],[bola(78,33,3),V]]],
 "laco":["Laço","#d23c77",[["M46 46C36 32 24 30 23 38C22 48 24 58 30 58C36 58 42 54 46 51Z",R],["M54 46C64 32 76 30 77 38C78 48 76 58 70 58C64 58 58 54 54 51Z",R],["M45 44H55V54H45Z",V],["M46 54C43 63 38 70 31 75M54 54C57 63 62 70 69 75",{}]]],
 "passaro":["Passarinho","#1d8fa6",[["M26 48C26 36 37 30 47 34C55 37 58 44 68 44L79 40C76 56 66 68 50 68C36 68 26 60 26 48Z",R],["M43 50C50 46 59 49 62 56C54 60 46 58 43 50Z",{}],["M26 45L16 48L27 52",V],[bola(36,44,2.2),V],["M44 68L42 77M54 68L54 77",{"w":2.8}]]],
 "aviao":["Aviãozinho","#3478d4",[["M20 50L80 25L62 74L47 58Z",R],["M80 25L47 58L45 75L54 65",{}],["M22 66C27 71 32 73 38 72",{"w":2.6}]]],
 "cafe":["Café","#6b4226",[["M28 43H66V58C66 68 58 73 47 73C36 73 28 68 28 58Z",R],["M66 47C76 45 79 53 75 58C72 62 68 62 65 62",{}],["M38 36C34 31 41 28 38 22M49 36C45 31 52 28 49 22M59 36C55 31 62 28 59 23",{"w":2.8}]]],
 "cereja":["Cereja","#b3122e",[[bola(36,63,11.5),R],[bola(63,61,11.5),R],["M37 52C40 40 48 30 60 24C60 36 62 42 63 50",{}],["M60 24C68 20 76 23 78 30C70 34 63 31 60 24Z",{"c":1}]]],
 "cogumelo":["Cogumelo","#c8402b",[["M22 52C22 36 35 26 50 26C65 26 78 36 78 52C70 57 30 57 22 52Z",R],["M41 55C42 63 40 70 37 75H63C60 70 58 63 59 55",{}],[bola(40,40,4),V],[bola(56,36,3.2),V],[bola(65,46,3.4),V]]],
 "trevo":["Trevo","#1f8a4c",[["M49 48C38 48 30 42 32 34C34 27 43 27 49 36C50 27 60 24 65 31C70 38 61 46 51 48C62 49 70 55 66 63C62 70 53 66 50 57C47 67 37 70 33 62C30 55 39 49 49 48Z",R],["M50 57C52 66 55 72 60 78",{}]]],
 "vela":["Vela","#7d5bd0",[["M40 47H60V74H40Z",R],["M50 47V42",{"w":3}],["M50 21C57 29 58 34 55 38C52 41 48 41 45 38C42 34 44 29 50 21Z",{"c":1}],["M31 74H69",{"w":4.6}],["M60 52C64 54 64 59 61 62",{}]]],
 "envelope":["Cartinha","#c2506b",[["M24 36H76V68H24Z",R],["M24 37L50 56L76 37",{}],["M50 56C45 52 39 47 39 42C39 38 45 37 50 42C55 37 61 38 61 42C61 47 55 52 50 56Z",V]]],
 "foguete":["Foguete","#d1495b",[["M50 20C61 29 64 43 61 60H39C36 43 39 29 50 20Z",R],[bola(50,40,5.5),V],["M39 50L29 62L39 63M61 50L71 62L61 63",{}],["M44 65C45 72 48 75 50 80C52 75 55 72 56 65",{"c":1}]]],
 "sereia":["Concha","#e0719a",[["M50 74L27 52C21 38 33 26 50 26C67 26 79 38 73 52Z",R],["M50 72L35 31M50 72L50 27M50 72L65 31M50 72L27 44M50 72L73 44",{"w":2.6}],["M42 74H58L55 79H45Z",V]]],
 "looply":["Looply","#3b2fb8",[[bola(50,50,25),{"w":6.5}],["M50 37A13 13 0 0 1 63 50",{"w":5}],["M63 50A13 13 0 0 1 50 63",{"w":3}]]],
 "infinito":["Infinito","#0f7c7c",[["M50 50C42 38 25 36 24 50C25 64 42 62 50 50C58 38 75 36 76 50C75 64 58 62 50 50Z",{"w":6}]]],
}
if __name__=="__main__":
    with sync_playwright() as p:
        b=p.chromium.launch(); pg=b.new_page(); pg.set_content("<body></body>"); pg.add_script_tag(path=os.path.join(os.path.dirname(os.path.abspath(__file__)),"mao.js"))
        o=pg.evaluate("""S=>Object.fromEntries(Object.entries(S).map(([k,[n,c,f]],i)=>[k,[n,c,mao.massa(77+i*13,2+i%3),mao.desenha(f,901+i*37,{w:3.8})]]))""",S); b.close()
    js="// Selos das cartas desenhados à mão (gerado por arte/selos.py)\nexport const SELOS = "+json.dumps(o,ensure_ascii=False,separators=(",",":"))+""";
const L = 'fill="none" stroke-linecap="round" stroke-linejoin="round"', tinta = (g, c, t) => `<g transform="${t}" stroke="${c}" ${L}>${g.r ? `<path d="${g.r}" stroke-width="2.1" opacity=".72"/>` : ""}${Object.keys(g).filter(k => k[0] === "l").map(k => `<path d="${g[k]}" stroke-width="${k.slice(1) * .72}"/>`).join("")}${g.c ? `<path d="${g.c}" fill="${c}" stroke="none"/>` : ""}</g>`, pronto = {};
export const desenho = (k, c = "currentColor") => tinta(SELOS[k][3], c, "");
export const seloSvg = k => pronto[k] ||= (([, c, m, g]) => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${m}" fill="${c}"/><path d="${m}" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="3" transform="translate(3.5 3.5) scale(.93)"/><path d="M20 30C27 18 40 12 54 13" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="3.4" stroke-linecap="round"/><circle cx="50" cy="50" r="34.5" fill="rgba(0,0,0,.1)"/>${tinta(g, "rgba(0,0,0,.3)", "translate(1 1.6)")}${tinta(g, "#fff4de", "")}</svg>`)(SELOS[k]);
"""
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","app","selos.js"),"w").write(js); print(len(o),"selos",len(js)//1024,"KB")
