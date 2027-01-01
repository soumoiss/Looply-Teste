// node --expose-internals instrumenta.cjs <pasta app> : marca cada botão, item de menu e tela para medir o que as provas usam
const acorn = require("internal/deps/acorn/acorn/dist/acorn"), fs = require("fs"), path = require("path"); const D = process.argv[2], lista = {};
for (const nome of fs.readdirSync(D).filter(f => f.endsWith(".js") && !["servidor.js", "temas.js", "icones.js"].includes(f))) {
  const src = fs.readFileSync(path.join(D, nome), "utf8"), ast = acorn.parse(src, { ecmaVersion: "latest", sourceType: "module", locations: true }), pontos = []; const pilha = [];
  const chave = p => p.key.name ?? p.key.value; const ctx = () => pilha.filter(Boolean).join(">");
  const marca = (v, tipo, k) => { const id = `${nome}|${ctx()}|${tipo}|${k}|${v.loc.start.line}:${v.loc.start.column}`; lista[id] = 1; pontos.push([v.start, v.end, id]); };
  const acoes = (o, tipo) => { for (const p of o.properties) if (p.type === "Property" && !p.method && !p.shorthand && /Function|Identifier|Member|Call|Conditional/.test(p.value.type)) { const k = chave(p); if (p.value.type === "Literal") continue; marca(p.value, tipo, k); } else if (p.type === "Property" && p.shorthand) { lista[`${nome}|${ctx()}|${tipo}|${chave(p)}|curto`] = 1; pontos.push([p.start, p.end, `${nome}|${ctx()}|${tipo}|${chave(p)}|curto`, chave(p)]); } };
  const anda = n => {
    if (!n || typeof n !== "object") return; if (Array.isArray(n)) return n.forEach(anda); if (!n.type) return; let sai = false;
    if (n.type === "CallExpression") { const c = n.callee.name || n.callee.property?.name; if (["view", "tab", "tela"].includes(c) && n.arguments[0]?.type === "Literal") { pilha.push(c + " " + n.arguments[0].value); sai = true; } if (c === "own" && n.arguments[1]?.type === "ObjectExpression") acoes(n.arguments[1], "acao"); if (c === "acts" && n.arguments[0]?.type === "ObjectExpression") acoes(n.arguments[0], "global"); }
    if ((n.type === "FunctionDeclaration" || n.type === "VariableDeclarator") && n.id?.name && (n.type === "FunctionDeclaration" || /Function/.test(n.init?.type || "")) && pilha.length < 2) { pilha.push(n.id.name); sai = true; }
    if (n.type === "Property" && !n.computed && ["acts"].includes(chave(n)) && n.value.type === "ObjectExpression") acoes(n.value, "folha");
    if (n.type === "ObjectExpression") { const t = n.properties.find(p => p.type === "Property" && chave(p) === "t"), f = n.properties.find(p => p.type === "Property" && chave(p) === "f"); if (t && f && /Function/.test(f.value.type)) marca(f.value, "menu", src.slice(t.value.start, t.value.end).slice(0, 60).replace(/[|\n]/g, " ")); const od = n.properties.find(p => p.type === "Property" && chave(p) === "onDone"); if (od && /Function/.test(od.value.type)) marca(od.value, "pronto", "onDone"); }
    for (const k in n) if (k !== "loc" && k !== "type") anda(n[k]); if (sai) pilha.pop();
  }; anda(ast);
  let s = src; const ins = []; for (const [a, b, id, curto] of pontos) { if (curto) ins.push([a, 0, `${curto}: __c(${JSON.stringify(id)}, `], [b, 1, ")"]); else ins.push([a, 0, `__c(${JSON.stringify(id)}, `], [b, 1, ")"]); }
  ins.sort((x, y) => y[0] - x[0] || y[1] - x[1]); for (const [p, , t] of ins) s = s.slice(0, p) + t + s.slice(p);
  if (pontos.length) { const imp = s.startsWith("#!") ? 0 : 0; s = `const __c = (id, f) => typeof f !== "function" ? f : Object.assign(function (...a) { const C = window.__cob ||= new Set(); if (!C.has(id)) { C.add(id); try { fetch("/Looply/__cob?" + encodeURIComponent(id), { keepalive: true }).catch(() => {}); } catch {} } return f.apply(this, a); }, f);\n` + s; }
  fs.writeFileSync(path.join(D, nome), s);
}
fs.writeFileSync(process.argv[3], Object.keys(lista).sort().join("\n")); console.log(Object.keys(lista).length, "pontos");
