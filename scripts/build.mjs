// Monta o site em dist/. Cada publicação usa uma pasta nova (a/<versão>), então ninguém fica preso a arquivos antigos.
import { cp, mkdir, rm, readFile, writeFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path"; import { fileURLToPath } from "node:url";
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), D = path.join(raiz, "dist"), R = (...p) => path.join(raiz, ...p);
await rm(D, { recursive: true, force: true }); await mkdir(D, { recursive: true });
const ambiente = (await Promise.all(["01-isolamento", "02-dados", "03-servidor", "04-contatos", "05-painel"].map(n => readFile(R("teste", n + ".js"), "utf8")))).join("\n");
const nomes = (await readdir(R("app"))).filter(f => /\.(js|css)$/.test(f)).sort(), soma = createHash("sha256").update(ambiente); for (const n of nomes) soma.update(await readFile(R("app", n)));
const v = soma.digest("hex").slice(0, 10), A = `a/${v}`; await cp(R("app"), path.join(D, A), { recursive: true }); await rm(path.join(D, A, "icone"), { recursive: true, force: true }); await cp(R("app", "icone"), path.join(D, "icone"), { recursive: true });
await mkdir(path.join(D, "teste", "midia"), { recursive: true }); await writeFile(path.join(D, "teste", `ambiente.js`), ambiente); await cp(R("teste", "midia"), path.join(D, "teste", "midia"), { recursive: true }); await cp(R("teste", "sw.js"), path.join(D, "sw.js")); await cp(R("Stickers"), path.join(D, "Stickers"), { recursive: true });
let html = await readFile(R("index.html"), "utf8"); html = html.replaceAll("app/icone/", "icone/").replaceAll('"app/', `"${A}/`).replace("teste/ambiente.js", `teste/ambiente.js?v=${v}`).replace("</head>", nomes.filter(n => n.endsWith(".js") && !["temas.js", "main.js"].includes(n)).map(n => `<link rel="modulepreload" href="${A}/${n}">`).join("") + "\n</head>"); await writeFile(path.join(D, "index.html"), html); await writeFile(path.join(D, "versao.json"), JSON.stringify({ v, em: new Date().toISOString() }));
await writeFile(path.join(D, "manifest.webmanifest"), await readFile(R("manifest.webmanifest"), "utf8")); await writeFile(path.join(D, ".nojekyll"), "");
// endereços antigos continuam funcionando
const antigos = { home: "", login: "", reels: "#/reels", chat: "#/chat", cartas: "#/cartas", musicas: "#/musica", galeria: "#/galeria", notificacoes: "#/atividade", configuracoes: "#/ajustes", admin: "#/adm", perfil: "", usuarios: "", conversa: "#/chat", share: "", "why-now": "" };
for (const [n, h] of Object.entries(antigos)) await writeFile(path.join(D, n + ".html"), `<!doctype html><meta charset="utf-8"><title>Looply</title><script>location.replace("./${h}")</script><a href="./${h}">Looply</a>`);
await writeFile(path.join(D, "404.html"), `<!doctype html><meta charset="utf-8"><title>Looply</title><script>location.replace("/Looply-Teste/")</script><a href="/Looply-Teste/">Looply</a>`); console.log("versão", v);
