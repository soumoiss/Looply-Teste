import { run, S, marca, $, $$, h, ic, paint, node, own, acts, openTab, resetTabs, closeAll, go, tab, view, onChange, changed, banner, buzz, person, nameOf, oops, top, toast, setSigner, wide, back, sheet, avatar, SPRING, calm } from "./core.js";
import { client, session, rpc, get, loadMe, loadPeople, list } from "./api.js";
import "./aparelho.js"; import "./atual.js"; import { splash } from "./splash.js";
import { authScreen } from "./entrada.js";
import "./pessoas.js"; import "./feed.js"; import "./reels.js"; import { abreAgora } from "./stories.js"; import "./camera.js"; import "./estudio.js"; import "./chat.js"; import "./sala.js"; import "./jogos.js"; import "./cartas.js"; import "./musica.js"; import "./galeria.js"; import "./ajustes.js"; import "./adm.js"; import { receber } from "./receber.js";
import { lente } from "./vidro.js"; import { notices } from "./avisos.js"; import { incoming } from "./ligacao.js"; import { describe } from "./sala.js";

const ABAS = [["inicio", "house", "Início"], ["reels", "play_rectangle", "Reels"], ["cartas", "envelope", "Cartas"], ["musica", "music_note_2", "Música"], ["galeria", "photo", "Galeria"]];
function dock() {
  const d = $("#dock"), F = { reels: "reels", cartas: "cartas", musica: "music", galeria: "gallery", chat: "chat" }, ok = n => S.admin || S.feat[F[n]] !== false; d.hidden = false; const b = ([n, i, t]) => h`<button data-a="tab:${n}" data-tab="${n}" aria-label="${t}" aria-current="false">${ic(i, "l")}${ic(i === "music_note_2" ? "music_note_2" : i + "_fill", "f")}<span class="badge" data-b="${n}"></span></button>`;
  paint(d, h`<div class="dock-in glass lens"><i class="blob"></i>${ABAS.filter(x => ok(x[0])).map(b)}</div>${ok("chat") ? h`<button class="solo glass lens round" data-a="tab:chat" data-tab="chat" aria-label="Conversas" aria-current="false">${ic("bubble_left", "l")}${ic("bubble_left_fill", "f")}<span class="badge" data-b="chat"></span></button>` : ""}`);
}
const blob = () => { const b = $(".dock .blob"), a = $(`.dock-in [data-tab="${S.tab}"]`); if (!b) return; b.style.opacity = a ? 1 : 0; if (a) { b.style.width = a.offsetWidth + "px"; b.style.transform = `translateX(${a.offsetLeft - 5}px)`; } };
addEventListener("looply:tab", () => { blob(); buzz(6); }); addEventListener("resize", blob);

// ---------- avisos ao vivo ----------
let known = null, busy = false, again = false;
async function live() {
  if (!S.me) return; if (busy) { again = true; return; } busy = true;
  try {
    const [msgs, nots, lets, open] = await Promise.all([get("chat_notifications", { select: "id,conversation_id,message_id,preview,created_at", read_at: "is.null", order: "created_at.desc", limit: 100 }), get("notifications", { select: "id,actor_id,kind,resource_id,preview,created_at", read_at: "is.null", order: "created_at.desc", limit: 60 }), get("letter_event_notifications", { select: "id,sender_id,letter_id,created_at", read_at: "is.null", limit: 60 }), incoming()]);
    const set = (n, v) => { const b = $(`[data-b="${n}"]`); if (b && b.textContent !== v) { b.textContent = v; if (v && !calm) b.animate([{ transform: "scale(0)" }, { transform: "scale(1)" }], { duration: 380, easing: SPRING }); } }, rooms = new Set(msgs.map(m => m.conversation_id)); set("chat", rooms.size ? String(rooms.size) : ""); set("cartas", lets.length ? String(lets.length) : ""); S.unseen = nots.length; $$("[data-heart]").forEach(e => e.classList.toggle("dot", nots.length > 0));
    const ids = new Set([...msgs, ...nots, ...lets].map(x => x.id)); if (known) { const t = top(), ocupada = Boolean(document.querySelector("#stack>.camera,#stack>.story,.viewer,.call:not(.mini)")), here = t?.name === "sala" ? t.p.id : null, m = msgs.find(x => !known.has(x.id) && x.conversation_id !== here), n = nots.find(x => !known.has(x.id)), c = lets.find(x => !known.has(x.id));
      if (ocupada) { /* criando ou assistindo a um Why Now: os avisos esperam no sino */ } else if (m && !S.quiet) { const [msg] = await get("chat_messages", { select: "id,sender_id,body,conversation_id", id: "eq." + m.message_id }), [pref] = await get("chat_ultra_preferences", { select: "is_muted", conversation_id: "eq." + m.conversation_id }); if (msg && !pref?.is_muted) { const p = person(msg.sender_id); banner(p, nameOf(p), describe(msg.body), () => { openTab("chat"); go("sala", { id: m.conversation_id }); }); } }
      else if (c) banner(person(c.sender_id), nameOf(person(c.sender_id)), "Mandou uma carta", () => { openTab("cartas"); go("carta", { id: c.letter_id }); }); else if (n && !S.quiet && n.kind !== "story_view") banner(person(n.actor_id), nameOf(person(n.actor_id)), n.preview.replace(/^comentou: |^respondeu: /, ""), () => go("atividade")); }
    known = ids;
  } catch (e) { if (e.status === 401 || e.code === "PGRST301") return leave(true); console.warn(e); } finally { busy = false; if (again) { again = false; live(); } }
}
export async function leave(kicked) { if (!S.me) return; S.me = null; known = null; closeAll(); $("#over").innerHTML = ""; resetTabs(); $("#dock").hidden = true; if (!kicked) await client.auth.signOut(); authScreen(start); }
acts({ sair: () => leave() }); window.addEventListener("looply:sair", () => leave());

// a opção escolhida numa faixa que rola fica sempre à vista
document.addEventListener("click", e => { const b = e.target.closest?.(".chips>.pill"), f = b?.parentElement; if (b) setTimeout(() => b.isConnected && f.scrollTo({ left: b.offsetLeft - f.offsetLeft - (f.clientWidth - b.offsetWidth) / 2, behavior: calm ? "auto" : "smooth" }), 50); });
// no computador, Esc volta um passo, igual ao botão voltar do celular
addEventListener("keydown", e => { if (e.key === "Escape" && !e.defaultPrevented && top()) { e.preventDefault(); document.activeElement?.blur?.(); history.back(); } });

// ---------- endereços ----------
async function route(hash) {
  const [, a, b] = decodeURIComponent(hash || "").split("/"); if (!a) return; history.replaceState(history.state, "", location.pathname + location.search);
  if (a === "u") { const p = [...S.people.values()].find(x => x.username === b?.toLowerCase()); if (p) go("perfil", { id: p.id }); } else if (a === "p") go("post", { id: b }); else if (a === "agora") abreAgora(b); else if (a === "c") { openTab("chat"); go("sala", { id: b }); } else if (["reels", "cartas", "musica", "galeria", "chat"].includes(a)) openTab(a); else if (a === "receber") receber(); else if (a === "novo") b === "carta" ? go("escrever") : run("agora", document.body); else if (a === "atividade" || a === "ajustes") go(a); else if (a === "adm" && S.admin) go("adm");
}
export async function start() {
  await session(); await loadMe(); await loadPeople(); const [fl, inv] = await Promise.all([get("looply_admin_feature_flags", { select: "feature,enabled" }).catch(() => []), rpc("v60_invites_state").catch(() => ({}))]); S.feat = Object.fromEntries(fl.map(f => [f.feature, f.enabled])); S.adminId = inv.admin_id; const m = S.admin ? null : await rpc("looply_maintenance_status").catch(() => null); if (m?.blocked) { const [x] = await get("app_settings", { select: "maintenance_message" }).catch(() => []); $("#auth")?.remove(); $("#app").append(node(h`<section id="auth" class="off"><div class="auth-in"><h1 class="logo">${marca(66)}<span>Looply</span></h1><p class="mut">${x?.maintenance_message || "Voltamos já"}</p><button class="btn soft" data-a="sair">Sair</button></div></section>`)); return; }
  if (location.hash.startsWith("#/convite/")) history.replaceState(history.state, "", location.pathname + location.search);
  $("#auth")?.remove(); dock(); S.tab = ""; openTab("inicio"); requestAnimationFrame(() => { blob(); $$(".lens").forEach(e => lente(e)); }); rpc("v28_register_app_open").catch(() => {}); live(); T_presence(); setTimeout(() => notices().catch(() => {}), 3600); if (pendente) { const p = pendente; pendente = ""; route(p); } if (window.LooplyApp || /[?&]texto=/.test(location.search)) setTimeout(receber, 700);
}
let pt = 0; function T_presence() { clearInterval(pt); const f = () => S.me && document.visibilityState === "visible" && rpc("v37_chat_presence_heartbeat").catch(() => {}); f(); pt = setInterval(f, 30000); }
onChange(live); onChange(() => setTimeout(() => notices().catch(() => {}), 500)); let pp = 0; onChange(() => { clearTimeout(pp); pp = setTimeout(() => S.me && loadPeople().catch(() => {}), 1500); });
addEventListener("hashchange", () => { const h_ = location.hash; if (!h_.startsWith("#/")) return; if (h_.startsWith("#/convite/")) { if (!S.me) authScreen(start, h_.split("/")[2]); return; } if (S.me) route(h_); else pendente = h_; });

let pendente = location.hash.startsWith("#/") ? location.hash : "";
const convite = pendente.startsWith("#/convite/") ? pendente.split("/")[2] : "";
const boot = (async () => { const s = await session(); if (s && !convite) { try { await start(); return; } catch (e) { console.warn(e); await client.auth.signOut(); } } if (convite) pendente = ""; authScreen(start, convite); })();
const sp = $("#splash"); let visto = false; try { visto = sessionStorage.getItem("looply.abriu") === "1"; sessionStorage.setItem("looply.abriu", "1"); } catch {}
if (visto) boot.finally(() => sp.remove()); else splash(sp, boot).catch(e => { console.warn(e); sp.remove(); });
