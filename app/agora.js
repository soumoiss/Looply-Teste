// Right Now: de onde vem a foto ou o vídeo (câmera do celular, câmera com efeitos, galeria) e o que acompanha cada momento.
import { S, h, ic, go, sheet, pick, toast, person, acts, buzz } from "./core.js";
import { getStories } from "./feed.js";

// ---------- arquivo como veio da câmera ----------
const TIPO = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", heic: "image/heic", heif: "image/heif", mp4: "video/mp4", m4v: "video/mp4", mov: "video/quicktime", webm: "video/webm", "3gp": "video/3gpp" };
const LIMITE = 600 * 1048576; export const toque = matchMedia("(any-pointer:coarse)").matches || navigator.maxTouchPoints > 0 || /Android|iPhone|iPad/i.test(navigator.userAgent);
export function arquivo(f, kind) { const t = (f.type || TIPO[(f.name || "").split(".").pop().toLowerCase()] || (kind === "video" ? "video/mp4" : kind === "image" ? "image/jpeg" : "")).split(";")[0], k = t.split("/")[0]; if (!["image", "video"].includes(k)) { toast("Formato não aceito", "xmark"); return null; } if (f.size > LIMITE) { toast("Arquivo grande demais", "xmark"); return null; } return { blob: f.type === t ? f : new File([f], f.name || "looply", { type: t }), kind: k }; }
// "capture" sem "multiple" abre direto o aplicativo de câmera do aparelho; no APK, a mesma chamada vira IMAGE_CAPTURE ou VIDEO_CAPTURE.
export const nativa = async kind => { const [f] = await pick(kind + "/*", { camera: "environment" }); return f ? arquivo(f, kind) : null; };
export const galeria = async () => { const [f] = await pick("image/*,video/*"); return f ? arquivo(f) : null; };

// ---------- escolha da câmera ----------
// capa do disco em 9:16, para publicar só a música
async function capaDaMusica(s) { const c = Object.assign(document.createElement("canvas"), { width: 1080, height: 1920 }), g = c.getContext("2d"), im = new Image(); im.crossOrigin = "anonymous"; const tem = await new Promise(ok => { if (!s.artwork) return ok(false); im.onload = () => ok(true); im.onerror = () => ok(false); im.src = s.artwork.replace(/\d+x\d+(bb)?/, "1000x1000bb"); }); const ac = getComputedStyle(document.documentElement), f = g.createLinearGradient(0, 0, 1080, 1920); f.addColorStop(0, ac.getPropertyValue("--ac").trim() || "#2f45e8"); f.addColorStop(1, "#0b0d1c"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920); if (tem) { if ("filter" in g) { g.filter = "blur(70px) brightness(.62) saturate(1.3)"; g.drawImage(im, -520, -100, 2120, 2120); g.filter = "none"; } g.save(); g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 90; g.shadowOffsetY = 34; g.beginPath(); g.roundRect(150, 420, 780, 780, 54); g.fill(); g.restore(); g.save(); g.beginPath(); g.roundRect(150, 420, 780, 780, 54); g.clip(); g.drawImage(im, 150, 420, 780, 780); g.restore(); } await document.fonts.load('700 84px "Cabin Sketch"').catch(() => {}); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = '700 84px "Cabin Sketch"'; g.fillText(s.title, 540, tem ? 1350 : 960, 900); g.font = '600 44px Figtree,sans-serif'; g.globalAlpha = .8; g.fillText(s.artist || "", 540, tem ? 1425 : 1040, 900); const blob = await new Promise(r => c.toBlob(r, "image/jpeg", .93)); return { blob, kind: "image" }; }
export function agora(o = {}) {
  const meus = o.to || o.only ? [] : getStories().find(g => g.id === S.me.id)?.items || [];
  const abre = async p => { const a = await p; if (!a) return; s.close(); go("editor", { ...a, ...o }); };
  const T = [...(toque ? [["foto", "camera_fill", "Foto"], ["video", "videocam_fill", "Vídeo"]] : []), ["efeitos", toque ? "wand_stars" : "camera_fill", toque ? "Efeitos" : "Câmera"], ["galeria", "photo_fill_on_rectangle_fill", "Galeria"], ...(o.to || o.only ? [] : [["musica", "music_note_2", o.song ? "Só a capa" : "Música"]])];
  const s = sheet(h`${o.song ? h`<div class="ag-s">${o.song.artwork ? h`<img alt="" src="${o.song.artwork}">` : ic("music_note_2")}<span><b>${o.song.title}</b><small>${o.song.artist || ""}</small></span></div>` : ""}${meus.length && !o.song ? h`<div class="ag-m">${meus.map((x, i) => { const m = midiaDe(x); return h`<button data-a="ver:${i}" aria-label="Ver meu Right Now">${m.kind === "video" ? h`<video data-m="looply-media|${m.storage_path}" muted playsinline preload="metadata"></video>` : h`<img alt="" data-m="looply-media|${m.storage_path}">`}</button>`; })}</div>` : ""}<div class="ag">${T.map(([k, i, t]) => h`<button data-a="${k}" class="ag-${k}">${ic(i)}<b>${t}</b></button>`)}</div>`,
    { title: "Right Now", cls: "agora", acts: { musica: async () => { if (o.song) return abre(capaDaMusica(o.song)); s.close(); const x = await (await import("./musica.js")).pickSong(); if (!x) return; if (!x.previewUrl) return toast("Sem prévia", "music_note"); agora({ ...o, song: { provider: "apple", ...x } }); }, foto: () => abre(nativa("image")), video: () => abre(nativa("video")), galeria: () => abre(galeria()), efeitos: () => { s.close(); go("camera", o); }, ver: i => { s.close(); go("stories", { id: S.me.id, i: Number(i) }); } } });
  return s;
}
acts({ agora: () => { buzz(5); agora(); } });

// ---------- texto que acompanha: motivo, legenda, música e duração (mesmo formato do Looply original) ----------
export const midiaDe = s => s.story_media.find(m => !/\/(sobre|musica)-/.test(m.storage_path)) || s.story_media[0], sobreDe = s => s.story_media.find(m => /\/sobre-/.test(m.storage_path)), audioDe = s => s.story_media.find(m => /\/musica-/.test(m.storage_path));
export function escreve({ motivo = "", legenda = "", seg = 0, song, ini = 0, vol = .8, filtro = 0, som = false }) {
  const mais = som || song || filtro ? `[[WN-MAIS:${Math.round(ini * 10) / 10}|${vol}|${filtro}]]` : "", plano = (seg ? `[[WN-DURATION:${seg}]]` : "") + mais + (motivo ? "✳ " + motivo.trim() + "\n" : "") + legenda.trim(); if (!song?.title || !song.url) return plano.slice(0, 700);
  const id = song.provider === "apple" && /^\d{1,18}$/.test(String(song.id || "")), m = (id ? "[[looply-music-v6|" : "[[looply-music-v4|") + [song.provider || "apple", song.title.slice(0, 110), (song.artist || "").slice(0, 100), song.url, ...(id ? [song.id] : [])].map(encodeURIComponent).join("|") + "]]"; return m + plano.slice(0, 700 - m.length);
}
export function le(b) {
  let t = String(b || "").replace(/\[\[looply-story-v\d\|[^\]]*\]\]/g, ""); const r = { song: null, seg: 0, ini: 0, vol: .8, filtro: 0, motivo: "", legenda: "" };
  const m = /^\[\[looply-music-v[456]\|([^\]]*)\]\]/.exec(t); if (m) { t = t.slice(m[0].length); try { const [provider, title, artist, url, id] = m[1].split("|").map(decodeURIComponent); r.song = { provider, title, artist, url, id }; } catch {} }
  t = t.replace(/\[\[WN-DURATION:(\d+)\]\]/, (x, n) => { r.seg = Number(n); return ""; }).replace(/\[\[WN-MAIS:([\d.]+)\|([\d.]+)\|(\d+)\]\]/, (x, a, v, f) => { r.ini = Number(a); r.vol = Number(v); r.filtro = Number(f); return ""; }).trim();
  const q = /^✳ (.+?)(?:\n|$)/.exec(t); if (q) { r.motivo = q[1]; t = t.slice(q[0].length); } r.legenda = t.trim(); return r;
}
export const agoraUrl = id => new URL("./", location.href.split("#")[0]).href + "#/agora/" + id;

// ---------- filtros de cor ----------
export const FILTROS = [["Original", "none"], ["Velvet", "contrast(1.04) saturate(1.16) sepia(.1)"], ["Noir", "grayscale(1) contrast(1.18)"], ["Golden", "sepia(.29) saturate(1.4) contrast(1.04)"], ["Nova", "hue-rotate(13deg) saturate(1.25)"], ["Dream", "brightness(1.08) contrast(.92) saturate(.85)"]];
export const filtra = "filter" in CanvasRenderingContext2D.prototype;
