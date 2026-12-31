// Conversa com o servidor: mesmos endereços e regras do Looply. No ambiente de teste, um simulador responde.
import { createClient, SupabaseAuthAdapter } from "./servidor.js";
import { S, setSigner, uid, changed } from "./core.js";
const HOST = "ep-fancy-smoke-b7d6t1s6", REGION = "c-13.us-east-1.aws.neon.tech";
export const DATA = `https://${HOST}.apirest.${REGION}/neondb/rest/v1`, FILES = `https://br-round-fog-b7pseu7j-looplystorage.compute.${REGION}`, LIVE = "https://looply-original-realtime-staging.s0upoetamoiss.workers.dev";
export const client = createClient({ auth: { url: `https://${HOST}.neonauth.${REGION}/neondb/auth`, adapter: SupabaseAuthAdapter() }, dataApi: { url: DATA } });
let token = null;
export async function session() { const { data } = await client.auth.getSession(); token = data?.session?.access_token || null; return data?.session || null; }
export const bearer = () => token;
const fail = async r => { const b = await r.json().catch(() => ({})); return Object.assign(Error(b.message || "http_" + r.status), { code: b.code, status: r.status }); };
export async function call(path, { method = "GET", body, prefer } = {}) {
  const r = await fetch(DATA + "/" + path, { method, cache: "no-store", headers: { accept: "application/json", ...(token ? { authorization: "Bearer " + token } : {}), ...(body ? { "content-type": "application/json" } : {}), ...(prefer ? { prefer } : {}) }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw await fail(r); return r.status === 204 ? null : r.json();
}
const qs = q => { const p = new URLSearchParams(); for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== null) p.append(k, v); return p.toString(); };
export const rpc = (n, a = {}) => call("rpc/" + n, { method: "POST", body: a });
export const get = (t, q = {}) => call(`${t}?${qs(q)}`);
export const ins = async (t, row, q = {}) => (await call(`${t}?${qs({ select: "*", ...q })}`, { method: "POST", body: row, prefer: "return=representation" }))[0];
export const ups = async (t, row, key) => (await call(`${t}?${qs({ select: "*", on_conflict: key })}`, { method: "POST", body: row, prefer: "return=representation,resolution=merge-duplicates" }))[0];
export const upd = (t, q, row) => call(`${t}?${qs({ select: "*", ...q })}`, { method: "PATCH", body: row, prefer: "return=representation" });
export const del = (t, q) => call(`${t}?${qs({ select: "*", ...q })}`, { method: "DELETE", prefer: "return=representation" });
export const list = v => `in.(${v.map(x => `"${x}"`).join(",")})`;
// ---------- arquivos ----------
const store = async (action, bucket, path, body, mini) => { const r = await fetch(`${FILES}/storage/${action}`, { method: "POST", headers: { authorization: "Bearer " + token, "content-type": body?.type || "application/json", "x-looply-bucket": bucket, "x-looply-path": path, ...(body?.size ? { "x-looply-size": String(body.size) } : {}) }, body: action === "upload-url" ? JSON.stringify({}) : JSON.stringify({ expiresIn: 1800, ...(mini ? { variant: "mini" } : {}) }) }); if (!r.ok) throw await fail(r); return r; };
setSigner(async (b, p, mini) => b === "fora" ? (await import("./externo.js")).capaFora(p) : (await (await store("sign", b, p, null, mini)).json()).signedUrl);
export async function upload(bucket, path, blob) { const { uploadUrl } = await (await store("upload-url", bucket, path, blob)).json(); const r = await fetch(uploadUrl, { method: "PUT", headers: { "content-type": blob.type }, body: blob }); if (!r.ok) throw await fail(r); return path; }
export const removeFile = (b, p) => store("remove", b, p).catch(() => {});
export const readFile = async (b, p) => (await store("read", b, p)).blob();
export const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov", "audio/webm": "webm", "audio/mp4": "m4a", "audio/mpeg": "mp3", "audio/ogg": "ogg", "audio/wav": "wav", "application/pdf": "pdf" };
export const kindOf = t => t.startsWith("video") ? "video" : t.startsWith("audio") ? "audio" : t.startsWith("image") ? "image" : "file";
// Fotos são reduzidas antes de subir: carrega mais rápido e gasta menos.
export async function shrinkImage(file, max = 1600, q = .84) { if (!/^image\/(jpeg|png|webp|heic|heif|avif)/.test(file.type)) return file; try { const b = await createImageBitmap(file, { imageOrientation: "from-image" }), k = Math.min(1, max / Math.max(b.width, b.height)); if (k === 1 && file.size < 5e5 && file.type === "image/jpeg") return file; const c = document.createElement("canvas"); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext("2d").drawImage(b, 0, 0, c.width, c.height); b.close(); const out = await new Promise(r => c.toBlob(r, "image/jpeg", q)); return out || file; } catch { return file; } }
export const toFile = (blob, name) => new File([blob], name, { type: blob.type });
// ---------- quem sou eu ----------
export async function loadMe() { const [p] = await get("v3_self_profile", { select: "id,username,display_name,bio,theme,avatar_path" }); if (!p) throw Error("sem perfil"); const [full] = await get("profiles", { select: "*", id: "eq." + p.id }); S.me = { ...p, ...full }; S.admin = await rpc("v3_self_is_admin"); return S.me; }
export async function loadPeople() { const l = await get("profiles", { select: "id,username,display_name,avatar_path,bio,profile_visibility,playlist_url,created_at", limit: 1000 }); S.people = new Map(l.map(p => [p.id, p])); if (S.me) Object.assign(S.me, S.people.get(S.me.id)); return S.people; }
// ---------- salas em tempo real ----------
export function room(id, on) { let ws = null, dead = false, q = []; const start = async () => { try { const r = await fetch(LIVE + "/api/realtime-ticket", { method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" }, body: JSON.stringify({ conversation_id: id }) }), { ticket } = await r.json(); if (dead) return; ws = new WebSocket(LIVE.replace("https", "wss") + "/api/realtime?conversation_id=" + id, "looply.ticket." + ticket); ws.addEventListener("open", () => q.splice(0).forEach(m => ws.send(m))); ws.addEventListener("message", e => { try { on(JSON.parse(e.data)); } catch {} }); ws.addEventListener("close", () => { if (!dead) setTimeout(start, 1500); }); } catch { if (!dead) setTimeout(start, 4000); } }; start(); return { send(m) { const t = JSON.stringify(m); ws?.readyState === 1 ? ws.send(t) : q.push(t); }, close() { dead = true; ws?.close(); } }; }
// Sem o simulador, busca novidades enquanto o aplicativo está visível.
if (!window.LooplyTeste) setInterval(() => document.visibilityState === "visible" && token && changed(), 5000);
export const newId = uid;
