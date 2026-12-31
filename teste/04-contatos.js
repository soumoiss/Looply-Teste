/* AMBIENTE DE TESTE — contatos automáticos.
 * Com um celular só, é preciso alguém do outro lado: estes contatos respondem,
 * atendem ligações e jogam. Quem estiver aberto em outra aba responde por si. */
(() => {
  "use strict";
  const T = window.LooplyTeste, sorteio = l => l[Math.floor(Math.random() * l.length)];
  const nome = id => T.db().profiles.find(p => p.id === id)?.display_name.split(" ")[0] || "Contato";
  const automatico = id => T.contas.some(c => c.id === id) && !T.humano(id) && T.db().usuarios.some(u => u.id === id && !u.banned);
  const membros = sala => T.db().conversation_participants.filter(p => p.conversation_id === sala).map(p => p.user_id);
  const sala = id => T.db().conversations.find(c => c.id === id);
  const bloqueado = (a, b) => (T.db().chat_user_blocks || []).some(x => (x.user_id === a && x.blocked_user_id === b) || (x.user_id === b && x.blocked_user_id === a));
  const avisarSala = (id, quem) => T.transmitir(id, { type: "invalidate", user_id: quem });
  const tentar = f => { try { return f(); } catch (e) { console.info("Teste: contato não agiu —", e.message); return null; } };

  // ---------- conversa ----------
  const resposta = (texto, quem) => { const t = T.normal(texto);
    if (!texto) return sorteio(["Recebi aqui. Abriu certinho.", "Que legal! Chegou bem."]);
    if (/^(oi|ola|eai|opa|bomdia|boatarde|boanoite)/.test(t)) return sorteio(["Oi! Tudo certo por aqui.", "Oi! Estava esperando você testar.", "Olá! Pode mandar."]);
    if (/lig(a|ar|acao)|chamada/.test(t)) return "Pode ligar, eu atendo na hora.";
    if (/velha/.test(t)) return "Bora! Me convida pelo menu de jogos."; if (/gartic|desenh/.test(t)) return "Gartic é na Turma do teste. Me convida lá!";
    if (/\?$/.test(texto.trim())) return sorteio(["Acho que sim.", "Boa pergunta. Eu testaria os dois jeitos.", "Aqui funcionou."]);
    return sorteio(["Entendi!", "Recebi sua mensagem.", "Boa! Continua testando.", "Kkkk, adorei.", "Anotado.", "Aqui apareceu direitinho."]); };
  T.quando("mensagem", m => { if (automatico(m.sender_id)) return; const c = sala(m.conversation_id), eles = membros(m.conversation_id).filter(u => u !== m.sender_id && automatico(u) && !(c.kind !== "group" && bloqueado(u, m.sender_id))); if (!eles.length) return;
    eles.forEach((u, i) => T.agendar(1 + i * .4, "ler", { u, c: c.id })); const u = sorteio(eles); T.agendar(1.8, "digitar", { u, c: c.id }); T.agendar(4 + Math.random() * 2, "responder", { u, c: c.id, a: m.id }); });
  T.tarefas.ler = ({ u, c }) => { if (automatico(u)) { tentar(() => T.rpcComo(u, "mark_conversation_read", { p_conversation_id: c })); avisarSala(c, u); } };
  T.tarefas.digitar = ({ u, c }) => { if (automatico(u)) { tentar(() => T.rpcComo(u, "v41_chat_typing_update", { p_conversation_id: c, p_typing: true })); avisarSala(c, u); } };
  T.tarefas.responder = ({ u, c, a }) => { if (!automatico(u) || !membros(c).includes(u)) return; const m = T.db().chat_messages.find(x => x.id === a); if (!m) return;
    T.como(u, () => { T.db().chat_typing_state = (T.db().chat_typing_state || []).filter(x => !(x.user_id === u && x.conversation_id === c)); T.criar("chat_messages", { conversation_id: c, sender_id: u, body: resposta(m.body, u), reply_to: sala(c).kind === "group" ? m.id : null });
      if (Math.random() < .35) { const l = T.db().chat_message_reactions ||= []; if (!l.some(r => r.message_id === a && r.user_id === u)) l.push({ message_id: a, conversation_id: c, user_id: u, emoji: sorteio(["❤️", "😂", "👍"]), created_at: new Date().toISOString() }); } }); avisarSala(c, u); };
  T.quando("presenca", us => { const d = T.db(), fora = T.contas.at(-1).id, l = d.chat_presence_sessions ||= []; let mudou = false; for (const u of us) if (u !== fora && automatico(u)) { const p = l.find(x => x.user_id === u); if (!p || Date.now() - Date.parse(p.last_seen_at) > 40000) { mudou = true; if (p) p.last_seen_at = new Date().toISOString(); else l.push({ user_id: u, last_seen_at: new Date().toISOString() }); } } if (mudou) T.gravar(); });

  // ---------- feed, stories e cartas ----------
  const amigos = (menos, n) => T.contas.map(c => c.id).filter(i => i !== menos && automatico(i)).sort(() => Math.random() - .5).slice(0, n);
  const vePublico = p => p?.visibility === "public";
  T.quando("post", p => { if (!automatico(p.author_id)) amigos(p.author_id, 3).forEach((u, i) => T.agendar(6 + i * 5, "curtir", { u, p: p.id, comenta: i === 0 })); });
  T.tarefas.curtir = ({ u, p, comenta }) => { if (!automatico(u) || !vePublico(T.db().posts.find(x => x.id === p))) return; tentar(() => T.rpcComo(u, "v13_set_post_reaction", { p_post_id: p, p_emoji: sorteio(["❤️", "🔥", "👏"]) })); if (comenta) T.como(u, () => T.criar("comments", { post_id: p, author_id: u, body: sorteio(["Ficou ótimo!", "Apareceu certinho aqui.", "Gostei muito."]) })); };
  T.quando("comentario", c => { const p = T.db().posts.find(x => x.id === c.post_id); if (p && !automatico(c.author_id) && automatico(p.author_id)) T.agendar(5, "comentar", { u: p.author_id, p: p.id, c: c.parent_comment_id || c.id }); });
  T.tarefas.comentar = ({ u, p, c }) => { if (automatico(u) && T.db().comments.some(x => x.id === c)) T.como(u, () => T.criar("comments", { post_id: p, author_id: u, parent_comment_id: c, body: sorteio(["Obrigado por testar!", "Valeu pelo comentário!", "Concordo."]) })); };
  T.quando("story", s => { if (!automatico(s.author_id)) amigos(s.author_id, 4).forEach((u, i) => T.agendar(8 + i * 6, "verStory", { u, s: s.id })); });
  T.tarefas.verStory = ({ u, s }) => { if (automatico(u)) tentar(() => T.rpcComo(u, "record_story_view", { p_story_id: s })); };
  T.quando("carta", c => { if (!automatico(c.sender_id) && automatico(c.recipient_id)) { T.agendar(8, "lerCarta", { u: c.recipient_id, c: c.id }); if (!c.is_protected) T.agendar(25, "responderCarta", { u: c.recipient_id, c: c.id }); } });
  T.tarefas.lerCarta = ({ u, c }) => { if (!automatico(u)) return; tentar(() => T.rpcComo(u, "v23_mark_community_letter_read", { p_letter_id: c })); const l = T.db().looply_letter_ui_state ||= []; if (!l.some(x => x.letter_id === c && x.user_id === u)) l.push({ user_id: u, letter_kind: "community", letter_id: c, favorite: false, reaction: sorteio(["💜", "🥹", "🌸"]), read_at: new Date().toISOString() }); T.gravar(); };
  T.tarefas.responderCarta = ({ u, c }) => { const l = T.db().community_letters.find(x => x.id === c); if (l && automatico(u)) T.como(u, () => T.criar("community_letters", { sender_id: u, recipient_id: l.sender_id, subject: ("Re: " + l.subject).slice(0, 120), body: `${nome(l.sender_id)},\n\nRecebi a sua carta e ela abriu direitinho. Esta é uma resposta automática do ambiente de teste.\n\n${nome(u)}` })); };

  // ---------- jogo da velha ----------
  const contra = (g, u) => g.x_player === u ? g.o_player : g.x_player;
  T.quando("velha", g => { for (const u of [g.x_player, g.o_player]) if (automatico(u)) { if (g.status === "invited" && g.invited_by !== u) T.agendar(1.5, "aceitarVelha", { u, g: g.id }); if (g.status === "active" && g.turn_player === u) T.agendar(1.3, "jogarVelha", { u, g: g.id }); } });
  const falarVelha = (g, u) => T.transmitir(g.conversation_id, { type: "broadcast", event: "ttt", user_id: u, payload: { type: "updated", gameId: g.id, conversationId: g.conversation_id } });
  T.tarefas.aceitarVelha = ({ u, g }) => { const j = T.db().looply_ttt_games.find(x => x.id === g); if (automatico(u) && j?.status === "invited") { tentar(() => T.rpcComo(u, "v25_ttt_accept", { p_game_id: g })); falarVelha(j, u); } };
  T.tarefas.jogarVelha = ({ u, g }) => { const j = T.db().looply_ttt_games.find(x => x.id === g); if (!automatico(u) || j?.status !== "active" || j.turn_player !== u) return; const eu = j.x_player === u ? "X" : "O", ele = eu === "X" ? "O" : "X", b = j.board;
    const fecha = m => T.LINHAS.map(l => l.filter(i => b[i] === m).length === 2 ? l.find(i => !b[i]) : undefined).find(i => i !== undefined), livres = b.map((c, i) => c ? -1 : i).filter(i => i >= 0);
    const casa = fecha(eu) ?? (Math.random() < .75 ? fecha(ele) : undefined) ?? (b[4] ? sorteio(livres) : Math.random() < .5 ? 4 : sorteio(livres)); tentar(() => T.rpcComo(u, "v25_ttt_move", { p_game_id: g, p_cell: casa })); falarVelha(j, u); };

  // ---------- gartic ----------
  const partida = (id, vez) => { const g = T.db().looply_gartic_games.find(x => x.id === id); return g?.status === "active" && (vez === undefined || g.turn === vez) ? g : null; };
  const falarGartic = (g, u, extra = { kind: "updated" }) => T.transmitir(g.conversation_id, { type: "broadcast", event: "ttt", user_id: u, payload: { type: "gartic", gameId: g.id, turn: g.turn, ...extra } });
  const acao = (g, u, a, v = null) => tentar(() => T.rpcComo(u, "v26_gartic_action", { p_conversation_id: g.conversation_id, p_action: a, p_value: v }));
  T.quando("garticConvite", ({ g, i }) => { if (automatico(i.user_id)) T.agendar(1 + Math.random() * 2, "entrarGartic", { u: i.user_id, g: g.id }); });
  T.tarefas.entrarGartic = ({ u, g }) => { const j = T.db().looply_gartic_games.find(x => x.id === g); if (j?.status === "waiting" && automatico(u)) { acao(j, u, "accept"); falarGartic(j, u); } };
  T.quando("garticVez", g => { const d = { g: g.id, v: g.turn }; const js = T.jogadores(g).map(p => p.user_id);
    if (automatico(g.drawer_id)) { for (let i = 0; i < 14; i++) T.agendar(1.5 + i * 1.3, "desenhar", { ...d, u: g.drawer_id, i }); [14, 26, 38].forEach(s => T.agendar(s, "dica", { ...d, u: g.drawer_id })); T.agendar(4, "pistaGartic", { ...d, u: g.drawer_id }); }
    js.filter(u => u !== g.drawer_id && automatico(u)).forEach((u, i) => { T.agendar(7 + i * 5, "palpite", { ...d, u, certo: false }); T.agendar(20 + i * 9 + Math.random() * 8, "palpite", { ...d, u, certo: true }); }); });
  T.tarefas.palpite = ({ u, g, v, certo }) => { const j = partida(g, v); if (!j || !automatico(u)) return; acao(j, u, "guess", certo ? j.word : sorteio(T.palavras[j.category].filter(w => w !== j.word))); falarGartic(j, u); };
  T.tarefas.dica = ({ u, g, v }) => { const j = partida(g, v); if (j && automatico(u)) { acao(j, u, "hint"); falarGartic(j, u); } };
  T.tarefas.pistaGartic = ({ u, g, v }) => { const j = partida(g, v); if (j && automatico(u)) falaGartic(j, u, `Começa com “${j.word[0].toUpperCase()}” e tem ${[...j.word].length} caracteres.`); };
  T.tarefas.desenhar = ({ u, g, v, i }) => { const j = partida(g, v); if (!j || !automatico(u)) return; const cor = sorteio(["#6a4bc4", "#e0457b", "#2286c3", "#2f9e5b", "#e08a1e"]), cx = 220 + (i % 4) * 185, cy = 260 + Math.floor(i / 4) * 170, r = 50 + (i * 13) % 45;
    const traco = i % 3 === 0 ? { tool: "circle", points: [[cx - r, cy - r], [cx + r, cy + r]] } : i % 3 === 1 ? { tool: "pen", points: Array.from({ length: 40 }, (_, k) => [cx - 80 + k * 4, cy + Math.round(Math.sin(k / 4) * r)]) } : { tool: "line", points: [[cx - r, cy + r], [cx + r, cy - r]] };
    const stroke = { ...traco, color: cor, width: 6 }; acao(j, u, "stroke", JSON.stringify(stroke)); falarGartic(j, u, { kind: "stroke", stroke }); };
  const falaGartic = (j, u, texto) => { const r = acao(j, u, "chat", texto), m = r?.chat?.at(-1); falarGartic(j, u, m ? { kind: "chat", message: m } : { kind: "updated" }); };
  T.quando("garticChat", ({ g, quem }) => { if (automatico(quem)) return; const u = T.jogadores(g).map(p => p.user_id).find(x => x !== quem && automatico(x)); if (u) T.agendar(2.5, "conversaGartic", { u, g: g.id }); });
  T.tarefas.conversaGartic = ({ u, g }) => { const j = T.db().looply_gartic_games.find(x => x.id === g); if (j && j.status !== "finished" && automatico(u)) falaGartic(j, u, sorteio(["Boa!", "Essa está difícil.", "Kkkk!", "Capricha no desenho."])); };

  // ---------- ligações: som e imagem fictícios, criados aqui mesmo ----------
  let audio = null;
  const som = () => { audio ||= new AudioContext(); audio.resume().catch(() => {}); const saida = audio.createMediaStreamDestination(), vol = audio.createGain(); vol.gain.value = 0; vol.connect(saida); const osc = audio.createOscillator(); osc.type = "sine"; osc.connect(vol); osc.start();
    const notas = [392, 440, 523, 440]; let k = 0; const rel = setInterval(() => { osc.frequency.value = notas[k++ % 4]; const t = audio.currentTime; vol.gain.cancelScheduledValues(t); vol.gain.setValueAtTime(0, t); vol.gain.linearRampToValueAtTime(.12, t + .05); vol.gain.linearRampToValueAtTime(0, t + .5); }, 1100); return { faixa: saida.stream.getAudioTracks()[0], parar() { clearInterval(rel); try { osc.stop(); } catch {} } }; };
  document.addEventListener("pointerdown", () => audio?.resume().catch(() => {}), true);
  const imagem = quem => { const tela = Object.assign(document.createElement("canvas"), { width: 360, height: 640 }), p = tela.getContext("2d"); let n = 0; const rosto = new Image(); rosto.src = T.raiz + "teste/midia/rosto-" + (T.contas.findIndex(c => c.id === quem) + 1) + ".png";
    const pinta = () => { n++; const g = p.createLinearGradient(0, 0, 360, 640); g.addColorStop(0, `hsl(${(n * 2) % 360} 45% 55%)`); g.addColorStop(1, `hsl(${(n * 2 + 70) % 360} 45% 35%)`); p.fillStyle = g; p.fillRect(0, 0, 360, 640); const y = 210 + Math.sin(n / 9) * 14; p.save(); p.beginPath(); p.arc(180, y + 80, 90, 0, 7); p.clip(); if (rosto.complete && rosto.naturalWidth) p.drawImage(rosto, 90, y - 10, 180, 180); p.restore(); p.fillStyle = "#fff"; p.textAlign = "center"; p.font = "600 26px system-ui"; p.fillText(nome(quem), 180, 460); p.font = "17px system-ui"; p.fillText("vídeo fictício de teste", 180, 492); };
    pinta(); const rel = setInterval(pinta, 66); return { faixa: tela.captureStream(15).getVideoTracks()[0], parar() { clearInterval(rel); } }; };
  const chamadas = new Map();
  const encerrar = id => { const c = chamadas.get(id); if (!c) return; chamadas.delete(id); clearInterval(c.repete); c.fontes.forEach(f => f.parar()); try { c.pc.close(); } catch {} };
  const juntar = pc => new Promise(ok => { if (pc.iceGatheringState === "complete") return ok(); const fim = () => ok(); pc.addEventListener("icegatheringstatechange", () => pc.iceGatheringState === "complete" && fim()); setTimeout(fim, 1200); });
  const linha = (quem, modo) => { const pc = new RTCPeerConnection({ iceServers: [] }), fontes = [som()]; if (modo === "video") fontes.push(imagem(quem)); const fluxo = new MediaStream(fontes.map(f => f.faixa)); fontes.forEach(f => pc.addTrack(f.faixa, fluxo)); return { pc, fontes, fila: [], quem }; };
  const candidato = async (c, ice) => { if (c.pc.remoteDescription) await c.pc.addIceCandidate(ice).catch(() => {}); else c.fila.push(ice); };
  const escoar = async c => { for (const i of c.fila.splice(0)) await c.pc.addIceCandidate(i).catch(() => {}); };
  T.quando("fio", async ({ t, sala: s, fio }) => {
    if (t || automatico(fio.user_id)) return; // só a aba de quem fala cria o outro lado
    if (fio.type === "signal") { const p = JSON.parse(fio.value), id = p.callId, c = chamadas.get(id);
      if (p.type === "offer" && !c) { const u = membros(s).find(x => x !== fio.user_id); if (!automatico(u) || sala(s).kind !== "direct" || bloqueado(u, fio.user_id)) return; const nova = linha(u, p.mode); chamadas.set(id, nova); await nova.pc.setRemoteDescription(p.description); await escoar(nova); await nova.pc.setLocalDescription(await nova.pc.createAnswer()); await juntar(nova.pc); await new Promise(ok => setTimeout(ok, 1600)); if (chamadas.get(id) === nova) T.sinalizar(s, u, "signal", { type: "answer", description: nova.pc.localDescription.toJSON(), conversationId: s, senderId: u, callId: id }); }
      else if (c && p.type === "answer" && c.pc.signalingState === "have-local-offer") { clearInterval(c.repete); await c.pc.setRemoteDescription(p.description); await escoar(c); }
      else if (c && p.type === "ice" && p.candidate) await candidato(c, p.candidate); else if (c && ["hangup", "decline", "failed"].includes(p.type)) encerrar(id); return; }
    const v = fio.payload; if (fio.type !== "broadcast" || v?.type !== "gartic" || !String(v.kind).startsWith("voice-")) return;
    const g = T.db().looply_gartic_games.find(x => x.id === v.gameId); if (!g) return; const manda = (u, extra) => falarGartic(g, u, { senderId: u, ...extra });
    if (v.kind === "voice-leave") { for (const k of [...chamadas.keys()]) if (k.startsWith("voz:")) encerrar(k); return; }
    const u = v.target || T.jogadores(g).map(x => x.user_id).find(x => x !== fio.user_id && automatico(x)); if (!automatico(u)) return; const k = "voz:" + g.id + u; let c = chamadas.get(k);
    const abre = () => { c = linha(u, "audio"); chamadas.set(k, c); c.pc.onicecandidate = e => e.candidate && manda(u, { kind: "voice-signal", target: fio.user_id, signal: { type: "candidate", candidate: e.candidate.toJSON() } }); return c; };
    if (v.kind === "voice-join" && !c) { abre(); manda(u, { kind: "voice-ready", target: fio.user_id }); if (u < fio.user_id) { await c.pc.setLocalDescription(await c.pc.createOffer()); manda(u, { kind: "voice-signal", target: fio.user_id, signal: { type: "offer", sdp: c.pc.localDescription.sdp } }); } }
    if (v.kind === "voice-signal") { const d = v.signal; if (!c) abre(); if (d.type === "offer") { await c.pc.setRemoteDescription({ type: "offer", sdp: d.sdp }); await escoar(c); await c.pc.setLocalDescription(await c.pc.createAnswer()); manda(u, { kind: "voice-signal", target: fio.user_id, signal: { type: "answer", sdp: c.pc.localDescription.sdp } }); } else if (d.type === "answer" && c.pc.signalingState === "have-local-offer") { await c.pc.setRemoteDescription({ type: "answer", sdp: d.sdp }); await escoar(c); } else if (d.type === "candidate") await candidato(c, d.candidate); }
  });
  // Um contato liga para a conta que está aberta.
  T.receberLigacao = async modo => { const eu = T.eu(); if (!eu) return "Entre em uma conta primeiro."; const aberta = new URLSearchParams(location.search).get("id"), minhas = T.db().conversations.filter(c => c.kind === "direct" && membros(c.id).includes(eu.id)), livre = c => c && membros(c.id).some(u => u !== eu.id && automatico(u)), s = [minhas.find(c => c.id === aberta), ...minhas].find(livre); if (!s) return "Esta conta ainda não tem conversa individual.";
    const u = membros(s.id).find(x => x !== eu.id), id = crypto.randomUUID(), c = linha(u, modo); chamadas.set(id, c); await c.pc.setLocalDescription(await c.pc.createOffer()); await juntar(c.pc); const manda = () => T.sinalizar(s.id, u, "signal", { type: "offer", description: c.pc.localDescription.toJSON(), mode: modo, senderName: nome(u), conversationId: s.id, senderId: u, callId: id }); manda(); let n = 0; c.repete = setInterval(() => { if (++n > 14) { T.sinalizar(s.id, u, "signal", { type: "hangup", conversationId: s.id, senderId: u, callId: id }); encerrar(id); } else manda(); }, 1800); return ""; };
  // Ao atender em outra página, o contato refaz a ligação antes de a conversa abrir.
  const eu = T.eu(); if (eu) { const chave = "looply:pending-call:" + eu.id; let p = null; try { p = JSON.parse(sessionStorage.getItem(chave)); } catch {}
    if (p?.accepted && automatico(p.senderId) && Date.now() - p.savedAt < 90000) T.antesDaPagina = (async () => { try { const d = T.db(); d.sinais = (d.sinais || []).filter(x => x.payload?.callId !== p.callId); T.gravar(); const c = linha(p.senderId, p.mode); chamadas.set(p.callId, c); await c.pc.setLocalDescription(await c.pc.createOffer()); await juntar(c.pc); sessionStorage.setItem(chave, JSON.stringify({ ...p, description: c.pc.localDescription.toJSON() })); } catch (e) { console.warn("Teste: ligação não refeita", e.message); } T.antesDaPagina = null; })(); }
  T.receberMensagem = () => { const e = T.eu(); if (!e) return "Entre em uma conta primeiro."; const s = T.db().conversations.filter(c => membros(c.id).includes(e.id)).map(c => [c.id, membros(c.id).find(u => u !== e.id && automatico(u))]).filter(x => x[1]); if (!s.length) return "Esta conta ainda não tem conversas."; const [c, u] = sorteio(s); T.como(u, () => T.criar("chat_messages", { conversation_id: c, sender_id: u, body: sorteio(["Passando para testar a notificação.", "Chegou aí?", "Olha a mensagem nova!"]) })); avisarSala(c, u); return "Mensagem enviada por " + nome(u) + "."; };
})();
