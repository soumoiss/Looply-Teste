#!/bin/bash
# cópia do aplicativo com cada botão marcado, servida no próprio computador; usados.txt guarda o que foi acionado
set -e; AQUI=$(cd "$(dirname "$0")" && pwd); R=$(cd "$AQUI/../.." && pwd); D=$AQUI/marcado; rm -rf "$D"; mkdir -p "$D" "$AQUI/saida"
cp -r "$R"/app "$R"/teste "$R"/index.html "$R"/manifest.webmanifest "$R"/package.json "$R"/scripts "$D"/; [ -d "$R/Stickers" ] && cp -r "$R/Stickers" "$D"/
python3 - "$D" <<'P'
import sys
p=sys.argv[1]+'/app/core.js'; s=open(p).read(); a='if (f) Promise.resolve(f(r.join(":"), el, e)).catch(oops); };'; assert s.count(a)==1
s=s.replace(a,'window.__run = (window.__run || 0) + 1; if (!f) console.error("SEM FUNÇÃO "+attr+" em "+(el.closest("[data-view]")?.dataset.view||el.closest(".sheet,.menu,.call,section")?.className||"?")); else Promise.resolve(f(r.join(":"), el, e)).catch(oops); };')
a='export const oops = e => { console.warn(e);'; assert s.count(a)==1; s=s.replace(a,'export const oops = e => { console.error("OOPS "+(e?.stack||e?.message||JSON.stringify(e)).slice(0,300));'); open(p,'w').write(s)
p=sys.argv[1]+'/app/camera.js'; s=open(p).read(); a='lens = new Lente(720, 1280)'; assert s.count(a)==1; s=s.replace(a,'lens = window.__lente = new Lente(720, 1280)'); open(p,'w').write(s)
P
node --expose-internals "$AQUI/marca.cjs" "$D/app" "$AQUI/saida/lista.txt"; (cd "$D" && node scripts/build.mjs | tail -1)
openssl req -x509 -newkey rsa:2048 -nodes -keyout "$AQUI/k.pem" -out "$AQUI/c.pem" -days 3 -subj "/CN=soumoiss.github.io" 2>/dev/null
for i in $(seq 40); do cat "$AQUI/midia/rosto.jpg"; done > "$AQUI/midia/rosto.mjpeg"
(cd "$AQUI" && nohup python3 serve.py "$D/dist" "${PORTAT:-8443}" /Looply-Teste/ >/dev/null 2>&1 &) ; sleep 2; curl -sk --noproxy '*' "https://127.0.0.1:${PORTAT:-8443}/Looply-Teste/versao.json"; echo
