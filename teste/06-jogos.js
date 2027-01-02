/* Jogos no ambiente de teste: a mesma sala do servidor do Looply, rodando aqui dentro, e contatos que entram, jogam e conversam. */
(() => {
  const T = window.LooplyTeste; if (!T?.estende) return;
  const ABA = Math.random().toString(36).slice(2), iso = n => new Date(n).toISOString(), um = l => l[Math.floor(Math.random() * l.length)], robo = u => T.automatico(u), eu = () => T.eu()?.id, avisa = e => console.info("Teste: jogo", e?.message || e);
  // as regras e a sala vêm dos próprios arquivos do aplicativo
  const modulo = n => import(document.querySelector('script[type="module"][src*="main.js"]').src.replace("main.js", n)); let cod = null;
  const codigo = () => cod ||= Promise.all(["sala-de-jogo.js", "motor.js", "regras.js"].map(modulo)).then(l => Object.assign({}, ...l));

  // ---------- o que fica no banco ----------
  T.estende(S => {
    const mesa = () => S.db.looply_partidas ||= [], novo = t => Date.now() - Date.parse(t) < 18e5;
    const convites = () => { const para_mim = [], meus = [], q = S.uid; for (const g of mesa()) { if (!S.participa(g.conversation_id) || !novo(g.created_at)) continue; const rec = g.opcoes.recusas || [];
      if (g.criador === q) meus.push({ id: g.id, tipo: g.tipo, c: g.conversation_id, s: g.status === "aberta" ? "espera" : g.status === "cancelada" ? rec.length ? "recusado" : "cancelado" : "aceito", por: g.status === "cancelada" ? rec[0] : g.jogadores.find(u => u !== q) });
      else if (g.status === "aberta" && !g.jogadores.includes(q) && !rec.includes(q)) para_mim.push({ id: g.id, tipo: g.tipo, c: g.conversation_id, de: g.criador, em: g.created_at }); } return { para_mim, meus }; };
    return {
      v70_convites: convites, v70_responde: ({ p_id: i, p_tipo: j, p_aceita: a }) => { const g = mesa().find(x => x.id === i), q = S.uid; if (!g || !S.participa(g.conversation_id)) S.negar("game_unavailable"); codigo().then(() => sala(g.conversation_id).roda(s => s.mesas.faz(j, q, a ? "entra" : "recusa"))).catch(avisa); return convites(); },
      v65_jogos: ({ p_conversation_id: c }) => { const v = new Set(); return [...mesa()].filter(g => S.participa(g.conversation_id) && (!c || g.conversation_id === c) && g.status !== "cancelada").sort((a, b) => a.updated_at < b.updated_at ? 1 : -1).filter(g => { const k = g.conversation_id + g.tipo; if (v.has(k)) return false; v.add(k); return true; }).map(g => ({ id: g.id, c: g.conversation_id, tipo: g.tipo, jogadores: g.jogadores, status: g.status, vez: g.vez, criador: g.criador, vencedor: g.vencedor, em: g.updated_at })); },
      v65_adm_jogos: ({ p_encerra: i }) => { if (!S.admin()) S.negar("admin_required"); const g = mesa().find(x => x.id === i && ["aberta", "ativa"].includes(x.status)); if (g) S.upd(g, { status: "cancelada", vez: null, versao: g.versao + 1, updated_at: S.agora() }); return [...mesa()].sort((a, b) => a.updated_at < b.updated_at ? 1 : -1).slice(0, 60).map(x => ({ id: x.id, game_type: x.tipo, status: x.status, created_at: x.created_at, em: x.updated_at, jogadores: x.jogadores, vencedor: x.vencedor })); },
      v66_ligados: ({ p_servico: v }) => [...(S.db.looply_ligados ||= [])].filter(l => !v || l.servico === v).sort((a, b) => (b.user_id === S.uid) - (a.user_id === S.uid)).map(l => ({ u: l.user_id, s: l.servico, d: l.dados })),
      v66_liga: ({ p_servico: v, p_dados: d }) => { S.del("looply_ligados", l => l.user_id === S.uid && l.servico === v); if (d) S.ins("looply_ligados", { user_id: S.uid, servico: v, dados: d, updated_at: S.agora() }); return true; }
    };
  });
  const resumo = p => { const l = T.db().looply_partidas ||= [], v = { conversation_id: p.c, tipo: p.tipo, criador: p.criador, jogadores: p.jogadores, status: p.status, opcoes: { direto: true, rodada: p.opcoes.rodada, recusas: p.recusas }, estado: {}, segredo: {}, vez: p.vez, ultimo: p.ultimo, versao: p.versao, vencedor: p.vencedor, placar: p.placar, created_at: iso(p.criada), updated_at: iso(Date.now()) }; for (const g of l) if (g.conversation_id === p.c && g.tipo === p.tipo && g.id !== p.id && ["aberta", "ativa"].includes(g.status)) g.status = "cancelada"; const g = l.find(x => x.id === p.id); g ? Object.assign(g, v) : l.push({ id: p.id, ...v }); T.gravar(); };
  // partidas guardadas pela versão anterior do ambiente não abrem na sala nova
  for (const g of T.db()?.looply_partidas || []) if (["aberta", "ativa"].includes(g.status) && !g.opcoes?.direto) g.status = "cancelada";

  // ---------- a sala de cada conversa ----------
  const salas = new Map(), sala = c => { if (!salas.has(c)) salas.set(c, new Sala(c)); return salas.get(c); };
  class Sala {
    constructor(c) {
      const s = this; s.id = c; s.fios = new Set(); s.outras = new Map(); s.feito = new Set(); const k = n => "sala:" + c + ":" + n;
      s.ctx = { waitUntil: p => { Promise.resolve(p).catch(avisa); }, getWebSockets: () => [...s.fios, ...s.outras.values(), ...s.contatos()], storage: { setAlarm: t => { clearTimeout(s.al); s.al = setTimeout(() => s.roda(x => x.mesas.alarme()), Math.max(0, t - Date.now())); },
        kv: { get: n => { const v = T.ler(k(n)); return v === null ? undefined : JSON.parse(v); }, put: (n, v) => { try { T.guardar(k(n), JSON.stringify(v)); } catch {} }, delete: n => T.apagar(k(n)) } } };
      s.env = { PUSH: { mesa: async p => resumo(p), jogo: async () => {} } };
    }
    c() { return this.id; }
    gente() { const d = T.db(), x = d.conversations.find(y => y.id === this.id); return { m: d.conversation_participants.filter(p => p.conversation_id === this.id).map(p => p.user_id), kind: x?.kind, jogos: d.looply_admin_feature_flags.find(f => f.feature === "games")?.enabled ?? true, em: Date.now() }; }
    envia(w, m) { w.send(typeof m === "string" ? m : JSON.stringify(m)); }
    para(ids, m, j = null) { for (const w of this.ctx.getWebSockets()) { const a = w.deserializeAttachment(); if (ids.includes(a.userId) && (!j || a.j === j)) this.envia(w, m); } }
    central() { return { avisa: async (para, m) => { const vis = para.filter(u => u === eu() || robo(u)); if (para.includes(eu())) T.recado?.(m); T.transmitir(this.id, { type: "mesa-recado", para, m }); return { vis, on: vis }; } }; }
    // os contatos que estão na partida contam como presentes
    contatos() { const l = []; for (const [j, g] of this.mesas?.m || []) for (const u of g?.jogadores || []) if (robo(u)) l.push({ send() {}, close() {}, serializeAttachment() {}, deserializeAttachment: () => ({ userId: u, v: 2, j }) }); return l; }
    // cada pedido lê o que as outras abas deixaram, mexe e guarda
    roda(f) { return codigo().then(M => { if (!this.mesas) { const s = this; class Aqui extends M.Mesas { poe(j, g) { super.poe(j, g); setTimeout(() => contatos(s, j, M).catch(avisa), 0); } x(j, g, u) { return { ...super.x(j, g, u), palavra: (cat, usadas) => um((T.palavras[cat] || []).filter(w => T.emoji[w] && !usadas.includes(w))) || M.palavra(cat, usadas) }; } } this.mesas = new Aqui(this); } const m = this.mesas; for (const j of Object.keys(M.GENTE)) m.m.set(j, this.ctx.storage.kv.get("mesa:" + j) || null); m.tr = null; m.vez = this.ctx.storage.kv.get("vez") || {}; m.sujo = new Set(this.ctx.storage.kv.get("sujo") || []); return f(this, M); }); }
  }
  // as outras abas abertas neste navegador
  T.quando("fio", ({ t, sala: c, fio }) => {
    if (!t || !/^mesa-/.test(fio.type || "")) return; if (fio.type === "mesa-recado") { if (fio.para.includes(eu())) T.recado?.(fio.m); return; } const s = sala(c);
    if (fio.type === "mesa-entrega") { if (fio.aba === ABA) for (const w of s.fios) if (w.deserializeAttachment().userId === fio.u) w.send(fio.x); return; }
    if (fio.type === "mesa-olha") { const k = fio.aba + fio.u; if (!fio.j) s.outras.delete(k); else s.outras.set(k, { send: x => T.transmitir(c, { type: "mesa-entrega", aba: fio.aba, u: fio.u, x }), close() {}, serializeAttachment() {}, deserializeAttachment: () => ({ userId: fio.u, v: 2, j: fio.j }) }); if (fio.oi) for (const w of s.fios) w.conta(false); s.roda(x => x.mesas.agenda()); }
  });
  // o mesmo que a ligação com o servidor, só que dentro do navegador
  class Fio extends EventTarget {
    constructor(c) { super(); this.readyState = 0; const fio = this, a = { userId: eu(), v: 2, em: Date.now(), connectedAt: Date.now(), j: null }; let d = a; const s = sala(c);
      const lado = this.lado = { send: x => setTimeout(() => fio.readyState === 1 && fio.dispatchEvent(new MessageEvent("message", { data: x })), 0), close: k => fio.close(k), deserializeAttachment: () => ({ ...d }), serializeAttachment: n => { const antes = d.j; d = { ...n }; if (antes !== d.j) lado.conta(true); }, conta: oi => T.transmitir(c, { type: "mesa-olha", aba: ABA, u: d.userId, j: d.j, oi }) }; this.s = s;
      codigo().then(() => { if (fio.readyState) return; if (!s.gente().m.includes(a.userId)) return fio.close(1008); fio.readyState = 1; s.fios.add(lado); fio.dispatchEvent(new Event("open")); lado.send(JSON.stringify({ type: "connected", user_id: a.userId, v: 2, agora: Date.now() })); }).catch(e => { avisa(e); fio.close(1011); }); }
    send(x) { if (x === "ping") return this.lado.send("pong"); const m = JSON.parse(x), l = this.lado; this.s.roda((s, M) => { s.mesas.recebe(l, l.deserializeAttachment(), m); if (m.type === "olha" && m.j) contatos(s, m.j, M).catch(avisa); }).catch(avisa); }
    close(code = 1000) { if (this.readyState === 3) return; this.readyState = 3; const { lado, s } = this, a = lado.deserializeAttachment(); s.fios.delete(lado); if (a.j) { T.transmitir(s.id, { type: "mesa-olha", aba: ABA, u: a.userId, j: null }); s.roda(x => x.mesas.saiu(a.userId, a.j)).catch(avisa); } setTimeout(() => this.dispatchEvent(new CloseEvent("close", { code })), 0); }
  }
  T.fioDaSala = c => new Fio(c); T.mesaDe = (c, j) => sala(c).roda(s => s.mesas.le(j));
  const zerar = T.zerar; T.zerar = () => { for (const k of Object.keys(localStorage)) if (k.startsWith("teste:_sala:")) T.apagar(k.slice(7)); salas.clear(); zerar(); };

  // ---------- os contatos jogam ----------
  const LISTA = { Nome: "Ana Bia Caio Davi Eva Fábio Gabi Igor João Luna Maria Nina Otto Pedro Rafa Sofia Theo Vera", "Cidade ou país": "Acre Brasil Ceará Dubai Egito França Goiânia Itália Japão Lisboa México Natal Olinda Parnaíba Recife Sergipe Teresina Vitória", Animal: "Anta Boi Cachorro Dromedário Elefante Foca Gato Iguana Jacaré Leão Macaco Naja Onça Pato Rato Sapo Tatu Vaca", Comida: "Arroz Bolo Cuscuz Doce Empada Farofa Goiabada Iogurte Jaca Lasanha Macarrão Nhoque Omelete Pizza Rapadura Sopa Torta Vatapá", "Filme ou série": "Avatar Bambi Carros Divertidamente Encanto Frozen Gravidade It Jumanji Lucy Matilda Nárnia Up Parasita Ratatouille Shrek Titanic Vingadores", Objeto: "Anel Balde Copo Dado Escova Faca Garfo Ímã Jarra Lápis Mesa Navalha Óculos Prato Régua Sofá Tesoura Vela" };
  async function contatos(s, j, M) {
    const g = s.mesas.le(j); if (!g || !["aberta", "ativa"].includes(g.status) || !g.jogadores.some(u => !robo(u))) return; const js = g.jogadores, bots = js.filter(robo), e = g.estado, seg = g.segredo;
    // cada ação é combinada uma vez só e só vale se a mesa ainda for a mesma
    const faz = (ms, u, a, d, k = "", vale = h => h.versao === g.versao) => { const marca = [g.id, k || g.versao, u, a].join("|"); if (s.feito.has(marca)) return; s.feito.add(marca); if (s.feito.size > 400) s.feito.clear(); setTimeout(() => s.roda(x => { const h = x.mesas.le(j); if (!h || h.id !== g.id || !robo(u) || !vale(h)) return; try { typeof a === "function" ? a(x, h) : x.mesas.faz(j, u, a, typeof d === "function" ? d(h) : d); } catch (er) { if (!er.recusa) console.warn(er); } }).catch(avisa), ms); };
    if (g.status === "aberta") { const fora = s.gente().m.filter(u => robo(u) && !js.includes(u) && !g.recusas.includes(u)), quer = M.GENTE[j][1] === 2 || s.gente().kind === "direct" ? 1 : 2; if (bots.length < quer && fora.length) faz(1400, um(fora), "entra"); return; }
    if (g.pedidos.length && bots.length) faz(4000, bots[0], "aceita", g.pedidos[0], "p" + g.pedidos[0], h => h.pedidos.includes(g.pedidos[0])); if (!bots.length) return; const v = g.vez, daVez = v && robo(v), pausa = 900 + Math.random() * 700;
    if (j === "stop") {
      const t = M.temas(g), folha = () => t.map(x => Math.random() < .84 ? (LISTA[x] || "").split(" ").find(w => M.sem(w)[0] === e.letra.toLowerCase()) || "" : ""), k = "r" + e.rodada + e.fase;
      if (e.fase === "escreve") bots.forEach((u, i) => e.parou ? faz(400 + i * 300, u, "folha", folha, k + "p", h => h.estado.fase === "escreve") : faz(38000 + i * 9000 + Math.random() * 8000, u, "joga", folha, k, h => h.estado.fase === "escreve" && !h.estado.parou && h.estado.rodada === e.rodada));
      if (e.fase === "corrige") bots.forEach((u, i) => faz(1600 + i * 900, u, "ok", null, k, h => h.estado.fase === "corrige")); return;
    }
    if (j === "gartic") {
      const k = "t" + e.turno, mesma = h => h.status === "ativa" && h.estado.turno === e.turno, p = seg.palavra;
      if (robo(e.des)) { const d = e.des; if (!T.emoji[p]) return faz(900, d, "passa", null, k, mesma); const marca = g.id + k + "tela"; if (!s.feito.has(marca)) { s.feito.add(marca); const l = await T.rabisco(T.emoji[p]); l.forEach((x, i) => faz(1600 + i * Math.min(1500, 34000 / l.length), d, y => y.mesas.traco({ send() {} }, { userId: d, j }, { k: "fim", t: e.turno, s: x }), null, k + "s" + i, mesma)); } [24, 36, 48].forEach(t => faz(t * 1000, d, "dica", null, k + "d" + t, h => mesma(h) && !h.estado.acertos.length)); }
      bots.filter(u => u !== e.des).forEach((u, i) => { const erra = T.palavras[g.opcoes.cat || "animais"]?.filter(w => w !== p) || ["será?"]; faz(8000 + i * 5000, u, "chute", um(erra), k + "e", mesma); faz(21000 + i * 9000 + Math.random() * 9000, u, "chute", p, k + "c", mesma); }); return;
    }
    if (j === "batalha" && e.fase === "frota") { for (const u of bots) if (!seg.frotas[u]) faz(1500, u, "frota", () => M.frota(), "frota", h => h.estado.fase === "frota"); return; }
    if (j === "cores") {
      if (e.tapa) { bots.filter(u => !e.tapa.bateu.includes(u)).forEach(u => faz(800 + Math.random() * 2600, u, "tapa", null, "tapa" + e.tapa.ate, h => Boolean(h.estado.tapa))); return; }
      if (e.uno) { const q = e.uno.u; if (robo(q)) { if (Math.random() < .8) faz(700, q, "uno", null, "uno" + e.uno.em, h => h.estado.uno?.u === q); } else faz(3600 + Math.random() * 2500, bots[0], "pega", null, "pega" + e.uno.em, h => h.estado.uno?.u === q); }
      if (daVez) { const m = seg.maos[v], ok = m.map((c, i) => [c, i]).filter(([c]) => M.serveUno(c, e)).sort((a, b) => (a[0][0] === "x") - (b[0][0] === "x")), c = ok[0], cores = m.filter(y => y[0] !== "x").map(y => y[0]); if (!c) faz(pausa + 300, v, e.comprou ? "passa" : "compra"); else { const iguais = c[0][0] !== "x" && M.regra(g, "dupla") ? m.map((y, i) => i).filter(i => m[i] === c[0]) : [c[1]], menos = js.filter(u => u !== v).sort((a, b) => seg.maos[a].length - seg.maos[b].length)[0]; faz(pausa + 300, v, "joga", { i: iguais.length > 1 ? iguais : c[1], x: um(cores) || "a", com: seg.maos[menos].length < m.length - 1 ? menos : undefined }); } } return;
    }
    if (!daVez) return; const o = js.find(u => u !== v), meu = js.indexOf(v), cor = M.cor(g, v), ele = cor === "b" ? "p" : "b";
    if (j === "velha") { const t = e.t, x = cor === "b" ? "x" : "o", y = x === "x" ? "o" : "x", L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]], fecha = z => L.map(l => l.filter(i => t[i] === z).length === 2 ? l.find(i => t[i] === ".") : undefined).find(i => i !== undefined), livres = [...t].map((c, i) => c === "." ? i : -1).filter(i => i >= 0); return faz(pausa, v, "joga", fecha(x) ?? (Math.random() < .75 ? fecha(y) : undefined) ?? (t[4] === "." && Math.random() < .6 ? 4 : um(livres))); }
    if (j === "damas") { const t = e.t || M.damas.ini(), m = M.damas.lances(t, cor).map(x => [x.mortos.length * 2 - (M.damas.lances(M.damas.faz(t, x), ele)[0]?.mortos.length || 0) * 2 + Math.random(), x]).sort((a, b) => b[0] - a[0])[0]; return m && faz(pausa, v, "joga", { cam: m[1].cam }); }
    if (j === "xadrez") { const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 50 }, X = M.xadrez, t = e.t ? e : { t: X.ini(), r: "KQkq", e: -1 }, w = x => x === "." ? 0 : VAL[x.toLowerCase()], m = X.lances(t, cor).map(x => { const d = X.faz(t, x, cor), r = X.lances(d, ele); return [w(t.t[x.z]) + (x.v === "q" ? 8 : 0) - Math.max(0, ...r.map(y => w(d.t[y.z]))) * .9 + (r.length ? 0 : X.xeque(d.t, ele) ? 500 : -60) + Math.random() * .8 + (x.o ? .6 : 0) + (Math.abs((x.z & 7) - 3.5) < 2 ? .25 : 0), x]; }).sort((a, b) => b[0] - a[0])[0]; return m && faz(pausa, v, "joga", { a: m[1].a, z: m[1].z, v: m[1].v }); }
    if (j === "ligue4") { const X = M.ligue4, t = e.t || X.ini(), x = "ab"[meu], y = "ba"[meu], p = (q, i, k) => q.slice(0, i) + k + q.slice(i + 1), c = [3, 2, 4, 1, 5, 0, 6].filter(k => X.cai(t, k) >= 0), cai = k => X.cai(t, k); return faz(pausa, v, "joga", c.find(k => X.ganhou(p(t, cai(k), x), cai(k))) ?? c.find(k => X.ganhou(p(t, cai(k), y), cai(k))) ?? um(c.filter(k => { const i = cai(k); return i < 7 || !X.ganhou(p(p(t, i, x), i - 7, y), i - 7); }).slice(0, 4)) ?? c[0]); }
    if (j === "pontinhos") { const n = "9", l = ["h", "v"].flatMap(d => [...e[d]].map((c, i) => c === "0" ? [d + "/" + i, M.pontinhos.risca({ h: e.h, v: e.v, c: e.c }, d, i, n)] : null).filter(Boolean)), da = r => { let k = 0; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (r.c[y * 5 + x] === "0" && [r.h[y * 5 + x], r.h[(y + 1) * 5 + x], r.v[y * 6 + x], r.v[y * 6 + x + 1]].filter(z => z !== "0").length === 3) k++; return k; }; return faz(pausa * .8, v, "joga", l.map(x => [x[1].novas.length * 3 - da(x[1]) + Math.random() * .5, x[0]]).sort((a, b) => b[0] - a[0])[0][1]); }
    if (j === "memoria") { const livres = e.cartas.map((_, i) => i).filter(i => e.achadas[i] === undefined), a = e.abertas.length === 1 ? e.abertas[0] : null; if (a === null) return faz(pausa + (e.abertas.length ? 900 : 0), v, "joga", um(livres)); const par = livres.find(i => i !== a && e.cartas[i] === e.cartas[a]); return faz(pausa, v, "joga", Math.random() < .4 ? par : um(livres.filter(x => x !== a))); }
    if (j === "domino") { const m = seg.maos[v], p = e.pontas, k = m.findIndex(t => p ? t.includes(p[0]) || t.includes(p[1]) : e.saida == null || t[0] === t[1] && t[0] === e.saida); return faz(pausa, v, k >= 0 ? "joga" : "compra", k >= 0 ? { i: k } : null); }
    if (j === "batalha") { const t = new Map(e.tiros[v] || []), af = new Set((e.afundados[v] || []).flat()), alvo = [...t].filter(([k, ok]) => ok && !af.has(k)).flatMap(([k]) => [k % 10 ? k - 1 : -1, k % 10 < 9 ? k + 1 : -1, k - 10, k + 10]).filter(k => k >= 0 && k < 100 && !t.has(k)), livres = [...Array(100).keys()].filter(k => !t.has(k)); return faz(pausa * .8, v, "joga", alvo.length ? um(alvo) : um(livres.filter(k => (k + Math.floor(k / 10)) % 2 === 0)) ?? um(livres)); }
  }
})();
