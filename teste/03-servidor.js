/* AMBIENTE DE TESTE — servidor simulado.
 * Imita, dentro do navegador, as mesmas regras do banco do Looply. Nenhum
 * pedido chega ao Neon, à Cloudflare ou ao Supabase: não gasta cota nem dinheiro. */
(() => {
  "use strict";
  const T = window.LooplyTeste;
  const fetchReal = window.fetch.bind(window);
  const canal = new BroadcastChannel("servidor");
  const agora = () => new Date().toISOString();
  const uuid = () => crypto.randomUUID();
  const ordem = (a, b) => a < b ? -1 : a > b ? 1 : 0;
  const FALSO = /(^|\.)(neon\.tech|supabase\.co)$|\.s0upoetamoiss\.workers\.dev$/;

  // ---------- dados ----------
  let banco = null, versao = null, suja = false;
  const DIA = 86400000;
  const semear = () => { banco = T.semente(); banco.criadoEm = Date.now(); banco.seq = 1; banco.tarefas = []; suja = true; gravar(); limparMidia(); };
  const gravar = () => {
    if (!suja) return; suja = false;
    versao = Date.now() + "." + Math.random().toString(36).slice(2, 8);
    try { T.guardar("banco", JSON.stringify(banco)); T.guardar("versao", versao); }
    catch (e) { console.warn("Teste: sem espaço no navegador; os dados ficam só nesta aba.", e?.name); }
    canal.postMessage({ t: "mudou" }); dispatchEvent(new Event("looply:mudou"));
  };
  const carregar = () => {
    const atual = T.ler("versao");
    if (!banco || atual !== versao) {
      let lido = null; try { lido = JSON.parse(T.ler("banco")); } catch {}
      if (lido?.profiles && lido.v === T.VERSAO) { const novo = !banco; banco = lido; versao = atual; if (novo && T.renovar(banco)) { suja = true; gravar(); } } else if (!banco) { banco = lido?.profiles ? T.migrar(lido) : null; if (banco) { suja = true; gravar(); } else semear(); }
    }
    return banco;
  };
  T.db = carregar;
  T.gravar = () => { suja = true; gravar(); };
  T.sair = () => T.apagarAba("sessao");
  T.zerar = () => { T.apagar("banco"); T.apagar("versao"); banco = null; semear(); };

  // Presença das abas abertas neste navegador.
  const aba = T.lerAba("aba") || uuid(); const abaNova = !T.lerAba("aba"); T.guardarAba("aba", aba);
  const abas = () => { try { return JSON.parse(T.ler("abas")) || {}; } catch { return {}; } };
  const vivo = () => {
    const mapa = abas(), t = Date.now();
    for (const k in mapa) if (t - mapa[k].t > 43200000) delete mapa[k];
    mapa[aba] = { t, uid: T.eu()?.id || null };
    try { T.guardar("abas", JSON.stringify(mapa)); } catch {}
  };
  // Pessoa controlada por uma aba aberta agora: o contato automático não age por ela.
  T.humano = uid => Object.entries(abas()).some(([k, v]) => v.uid === uid && (k === aba || Date.now() - v.t < 12000));


  const db = new Proxy({}, { get: (_, nome) => (carregar()[nome] ||= []) });
  const pessoa = id => db.profiles.find(p => p.id === id);
  const ins = (nome, linha) => { suja = true; const nova = { ...(PADRAO[nome]?.() || {}), ...linha }; db[nome].push(nova); return nova; };
  const upd = (linha, novo) => { suja = true; return Object.assign(linha, novo); };
  const del = (nome, teste) => {
    const fora = db[nome].filter(teste); if (!fora.length) return fora;
    suja = true; banco[nome] = db[nome].filter(l => !fora.includes(l));
    for (const [filha, coluna, fonte] of FILHAS[nome] || []) for (const pai of fora) del(filha, l => l[coluna] === pai.id && (!fonte || l.source === fonte));
    return fora;
  };
  const N = (...campos) => Object.fromEntries(campos.map(c => [c, null]));
  const id = () => ({ id: uuid(), created_at: agora() });
  const PADRAO = {
    profiles: () => ({ ...id(), updated_at: agora(), bio: "", profile_visibility: "members", avatar_path: null, theme: "lilas", font_family: "system", font_size: "normal", playlist_url: null }),
    posts: () => ({ ...id(), updated_at: agora(), body: "", visibility: "public", external_url: null }),
    post_media: () => ({ ...id(), alt_text: "" }), comments: () => ({ ...id(), parent_comment_id: null }), comment_media: id,
    stories: () => ({ ...id(), body: "", visibility: "public", expires_at: new Date(Date.now() + DIA).toISOString() }), story_media: () => ({ ...id(), alt_text: "" }),
    story_mentions: id, story_replies: id, story_views: () => ({ viewed_at: agora(), last_viewed_at: agora(), view_count: 1, created_at: agora() }),
    conversations: () => ({ ...id(), updated_at: agora(), ...N("subject", "direct_key", "admin_archived_at", "admin_archived_by") }),
    conversation_participants: () => ({ joined_at: agora(), last_read_at: agora() }),
    chat_messages: () => ({ ...id(), updated_at: agora(), ...N("reply_to", "delivered_at", "read_at", "expires_at") }), chat_media: id,
    chat_notifications: () => ({ ...id(), read_at: null }), notifications: () => ({ ...id(), read_at: null, preview: "" }),
    chat_ultra_preferences: () => ({ id: uuid(), wallpaper: "", wallpaper_path: null, wallpaper_tint: 0.18, bubble_color: "", is_pinned: false, is_muted: false, is_archived: false, is_favorite: false, updated_at: agora() }),
    conversation_nicknames: () => ({ updated_at: agora(), created_at: agora() }), sticker_catalog: () => ({ ...id(), asset_path: null, is_active: true, is_shared: true, owner_id: null, content_sha256: null }),
    community_letters: () => ({ ...id(), body: null, is_protected: false, password_hints: [], attachments: [], model_style: {}, view_once: false, ...N("password_salt", "password_iv", "password_ciphertext", "password_hint", "scheduled_letter_id") }),
    letter_event_notifications: () => ({ ...id(), read_at: null, notified_at: null }), looply_letter_ui_state: () => ({ favorite: false, reaction: null, read_at: null }),
    archived_cards: () => ({ id: uuid(), imported_at: agora(), is_private: false, is_protected: false, password_hint: "", password_hints: [], sent_date: null }), archived_card_reads: () => ({ read_at: agora() }),
    community_gallery_media: () => ({ ...id(), caption: "", visibility: "members", comment_access: "viewers", private_owner_id: null, publication_state: "published" }),
    community_gallery_comments: () => ({ ...id(), audience: "media_viewers" }), archive_media_comments: () => ({ ...id(), audience: "media_viewers" }),
    gallery_albums: () => ({ ...id(), updated_at: agora() }), gallery_album_items: () => ({ added_at: agora() }), gallery_media_descriptions: () => ({ description: "", category: "photo", updated_at: agora() }),
    gallery_media_adjustments: () => ({ rotation: 0, position_x: 0, position_y: 0, zoom: 1, filter: "none", updated_at: agora() }), gallery_private_items: () => ({ owner_private: false, created_at: agora() }),
    music_dedications: () => ({ ...id(), artist: "", dedication_note: "" }), music_comments: () => ({ ...id(), visibility: "private" }), music_library: () => ({ ...id(), updated_at: agora(), artist: "", note: "" }),
    music_page_comments: () => ({ ...id(), ...N("playlist_id", "video_id", "recipient_id") }), music_track_comments: id, admin_music_track_comments: id,
    global_announcements: () => ({ ...id(), starts_at: agora(), expires_at: null, is_active: true, media_url: null }), global_announcement_reads: () => ({ read_at: agora() }),
    secret_messages: () => ({ ...id(), title: null, media_url: null, is_read: false, read_at: null }), scheduled_letters: () => ({ ...id(), updated_at: agora(), status: "scheduled", attempts: 0, seal: null, ...N("delivered_letter_id", "last_error_code", "delivered_at") }),
    chat_scheduled_messages: () => ({ created_at: agora(), updated_at: agora(), status: "scheduled", attempts: 0, ...N("reply_to", "sent_at", "sent_message_id", "last_error_code") }),
    looply_ttt_games: () => ({ ...id(), updated_at: agora(), board: Array(9).fill(""), status: "invited", winner_id: null, is_draw: false, round: 1, previous_game_id: null }),
    looply_gartic_games: () => ({ ...id(), updated_at: agora(), status: "waiting", category: "animais", duration_seconds: 75, cycles: 2, turn: 0, revealed: [], ...N("drawer_id", "word", "ends_at", "last_word", "winner_id") }),
    looply_gartic_invites: () => ({ status: "pending", created_at: agora(), updated_at: agora(), expires_at: new Date(Date.now() + 1800000).toISOString() }), looply_gartic_players: () => ({ score: 0, joined_at: agora() }),
    looply_admin_audit_events: id, looply_admin_word_filter: () => ({ ...id(), enabled: true }), looply_admin_push_messages: () => ({ ...id(), recipient_count: 0 }), looply_admin_activity_notifications: () => ({ ...id(), read_at: null }),
    looply_admin_letter_access_log: id, looply_admin_login_attempts: () => ({ ...id(), outcome: "failed_client_report" }), chat_conversation_reports: () => ({ ...id(), resolution: "open", reviewed_at: null, reviewed_by: null })
  };
  for (const n of ["post_likes","comment_likes","post_saves","post_recipients","follows","story_likes","story_votes","story_recipients","chat_message_reactions","sticker_favorites","chat_sticker_messages","conversation_favorites","gallery_media_people","gallery_comment_mentions","community_gallery_media_likes","archive_media_likes","chat_poll_votes","chat_user_blocks","chat_ttt_results"]) PADRAO[n] = () => ({ created_at: agora() });
  PADRAO.gallery_media_pins = () => ({ pinned_at: agora() });
  PADRAO.post_reactions = () => ({ created_at: agora(), updated_at: agora() });
  const galeria = f => ["gallery_album_items","gallery_media_people","gallery_media_descriptions","gallery_media_adjustments","gallery_media_pins","gallery_private_items"].map(n => [n, "media_id", f]);
  const FILHAS = {
    posts: ["post_media","post_mentions","comments","post_likes","post_reactions","post_saves","post_recipients"].map(n => [n, "post_id"]), comments: [["comment_media","comment_id"],["comment_likes","comment_id"],["comments","parent_comment_id"]],
    stories: ["story_media","story_views","story_likes","story_recipients","story_mentions","story_replies","story_votes"].map(n => [n, "story_id"]),
    chat_messages: ["chat_media","chat_message_reactions","chat_notifications","chat_poll_votes","chat_message_flags","chat_message_hidden","chat_sticker_messages"].map(n => [n, "message_id"]),
    conversations: ["chat_messages","conversation_participants","chat_notifications"].map(n => [n, "conversation_id"]), gallery_albums: [["gallery_album_items","album_id"]],
    community_gallery_media: [["community_gallery_comments","media_id"],["community_gallery_media_likes","media_id"],["gallery_media_viewers","media_id"],...galeria("community")], archive_media: [["archive_media_comments","media_id"],["archive_media_likes","media_id"],...galeria("archive")],
    music_dedications: [["music_comments","dedication_id"]]
  };
  const UNICO = { post_likes: "post_id,user_id", comment_likes: "comment_id,user_id", story_likes: "story_id,user_id", story_votes: "story_id,user_id", story_views: "story_id,viewer_id", chat_message_reactions: "message_id,user_id", sticker_favorites: "user_id,sticker_id",
    archived_card_reads: "card_id,user_id", global_announcement_reads: "announcement_id,user_id", conversation_favorites: "user_id,conversation_id", conversation_nicknames: "user_id,conversation_id", chat_ultra_preferences: "user_id,conversation_id",
    community_gallery_media_likes: "media_id,user_id", archive_media_likes: "media_id,user_id", gallery_album_items: "album_id,source,media_id", gallery_private_items: "user_id,source,media_id", gallery_media_people: "source,media_id,person_id",
    gallery_media_descriptions: "user_id,source,media_id", gallery_media_adjustments: "source,media_id", gallery_media_pins: "source,media_id", gallery_media_viewers: "media_id,user_id", looply_letter_ui_state: "user_id,letter_kind,letter_id",
    conversation_participants: "conversation_id,user_id", chat_sticker_messages: "message_id", chat_messages: "id", story_recipients: "story_id,recipient_id" };

  const erro = (mensagem, codigo = "22023") => { throw Object.assign(Error(mensagem), { code: codigo }); };
  const negar = (mensagem = "permission denied") => erro(mensagem, "42501");
  const STATUS = { "42501": 403, "22023": 400, "40001": 409, "23505": 409, "PGRST301": 401 };

  // ---------- quem está pedindo ----------
  let uid = null;
  const admin = (quem = uid) => { const u = db.usuarios.find(x => x.id === quem); return Boolean(u && u.role === "admin" && !u.banned && pessoa(quem)); };
  const doToken = token => {
    const sessao = db.sessoes.find(s => s.id === String(token || "").split(".")[1]);
    const conta = sessao && sessao.expiresAt > agora() && db.usuarios.find(u => u.id === sessao.userId);
    return conta && !conta.banned ? conta.id : null;
  };
  T.eu = () => { const t = T.lerAba("sessao"); const quem = t && doToken(t); return quem ? pessoa(quem) : null; };
  T.como = (quem, fazer) => { const antes = uid; uid = quem; try { const r = fazer(); gravar(); return r; } finally { uid = antes; } };
  const sessaoDe = token => { const quem = doToken(token); if (!quem) return null; const u = db.usuarios.find(x => x.id === quem);
    return { access_token: token, token_type: "bearer", expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: u.id, email: u.email, role: "authenticated", user_metadata: { name: u.name } } }; };
  T.entrar = quem => { const s = { id: uuid(), userId: quem, createdAt: agora(), expiresAt: new Date(Date.now() + 7 * DIA).toISOString() }; db.sessoes.push(s); suja = true; gravar();
    const token = `teste.${s.id}.${quem}`; T.guardarAba("sessao", token); T.guardar("ultima", token); vivo(); return token; };
  const contas = {
    createUser: async ({ email, password, name, role = "user" }) => { if (!T.eu() || !admin(T.eu().id)) return { data: null, error: { message: "forbidden", status: 403 } };
      if (db.usuarios.some(u => u.email === email)) return { data: null, error: { message: "User already exists", status: 422 } };
      const u = { id: uuid(), email, senha: password, name, role, banned: false, emailVerified: false, createdAt: agora() }; db.usuarios.push(u); suja = true; gravar(); return { data: { user: { ...u, senha: undefined } }, error: null }; },
    listUsers: async () => admin(T.eu()?.id) ? { data: { users: db.usuarios.map(({ senha, ...u }) => u), total: db.usuarios.length }, error: null } : { data: null, error: { message: "forbidden" } },
    setUserPassword: async ({ userId, newPassword }) => { const u = db.usuarios.find(x => x.id === userId); if (!u || !admin(T.eu()?.id)) return { data: null, error: { message: "Conta não encontrada" } }; u.senha = newPassword; suja = true; gravar(); return { data: { status: true }, error: null }; }
  };
  T.auth = {
    getSession: async () => ({ data: { session: sessaoDe(T.lerAba("sessao")) }, error: null }),
    signInWithPassword: async ({ email, password }) => { const u = db.usuarios.find(x => x.email === String(email).toLowerCase());
      if (!u || u.senha !== password) return { data: { session: null, user: null }, error: { message: "Invalid email or password", status: 401, code: "INVALID_EMAIL_OR_PASSWORD" } };
      if (u.banned) return { data: { session: null, user: null }, error: { message: "You have been banned from this application", status: 403, code: "BANNED_USER" } };
      const session = sessaoDe(T.entrar(u.id)); return { data: { session, user: session.user }, error: null }; },
    signOut: async () => { const t = T.lerAba("sessao"); const s = db.sessoes.find(x => x.id === String(t).split(".")[1]); if (s) upd(s, { expiresAt: agora() }); gravar(); T.sair(); T.apagar("ultima"); vivo(); return { error: null }; },
    changePassword: async ({ currentPassword, newPassword }) => { const u = db.usuarios.find(x => x.id === T.eu()?.id); if (!u || u.senha !== currentPassword) return { error: { message: "errada" } }; if (String(newPassword).length < 6) return { error: { message: "curta" } }; u.senha = newPassword; suja = true; gravar(); return { data: { status: true }, error: null }; },
    getBetterAuthInstance: () => ({ admin: contas }), admin: contas
  };

  // ---------- regras de visibilidade ----------
  const participa = (conversa, quem = uid) => db.conversation_participants.some(p => p.conversation_id === conversa && p.user_id === quem);
  const outros = conversa => db.conversation_participants.filter(p => p.conversation_id === conversa && p.user_id !== uid).map(p => p.user_id);
  const bloqueio = (a, b) => db.chat_user_blocks.some(x => (x.user_id === a && x.blocked_user_id === b) || (x.user_id === b && x.blocked_user_id === a));
  const oculto = (tipo, alvo) => db.looply_content_moderation.some(m => m.content_type === tipo && m.content_id === alvo);
  const veAudiencia = (l, tabela, coluna) => l.author_id === uid || l.visibility === "public" || (l.visibility === "selected" && db[tabela].some(r => r[coluna] === l.id && r.recipient_id === uid));
  const vePost = alvo => { const p = db.posts.find(x => x.id === alvo); return Boolean(uid && p && !oculto("post", p.id) && veAudiencia(p, "post_recipients", "post_id")); };
  const veStory = alvo => { const s = db.stories.find(x => x.id === alvo); return Boolean(uid && s && (s.expires_at > agora() || s.author_id === uid) && !oculto("story", s.id) && veAudiencia(s, "story_recipients", "story_id")); };
  const veMensagem = m => participa(m.conversation_id) && !(m.expires_at && m.expires_at <= agora()) && !db.chat_message_hidden.some(h => h.user_id === uid && h.message_id === m.id)
    && !db.chat_ultra_member_state.some(s => s.user_id === uid && s.conversation_id === m.conversation_id && s.cleared_before && m.created_at <= s.cleared_before);
  const veMidia = (fonte, alvo) => { if (!uid) return false; if (fonte === "archive") return db.archive_media.some(m => m.id === alvo && (m.visibility !== "exclusive" || admin()));
    const m = db.community_gallery_media.find(x => x.id === alvo); return Boolean(m && (m.owner_id === uid || admin() || (m.publication_state === "published" && !m.private_owner_id && !oculto("community_gallery_media", m.id) && (m.visibility === "members" || db.gallery_media_viewers.some(v => v.media_id === m.id && v.user_id === uid))))); };
  const meu = coluna => l => l[coluna] === uid;
  const VE = {
    profiles: () => Boolean(uid), posts: l => vePost(l.id), post_media: l => vePost(l.post_id), comments: l => vePost(l.post_id) && !oculto("comment", l.id), comment_media: l => vePost(l.post_id), post_likes: l => vePost(l.post_id), post_reactions: l => vePost(l.post_id), post_saves: meu("user_id"),
    stories: l => veStory(l.id), story_media: l => veStory(l.story_id), story_likes: l => veStory(l.story_id), story_votes: l => veStory(l.story_id), story_views: l => l.viewer_id === uid || db.stories.some(s => s.id === l.story_id && s.author_id === uid),
    conversations: l => participa(l.id), conversation_participants: l => participa(l.conversation_id), chat_messages: veMensagem, chat_media: l => { const m = db.chat_messages.find(x => x.id === l.message_id); return Boolean(m && veMensagem(m)); }, group_covers: l => participa(l.conversation_id),
    chat_message_reactions: l => participa(l.conversation_id), chat_sticker_messages: l => participa(l.conversation_id), chat_ttt_results: l => participa(l.conversation_id), chat_notifications: meu("user_id"), notifications: meu("recipient_id"),
    chat_ultra_preferences: meu("user_id"), conversation_nicknames: meu("user_id"), conversation_favorites: meu("user_id"), sticker_favorites: meu("user_id"), sticker_catalog: l => l.is_active !== false && (l.is_shared || l.owner_id === uid) || admin(),
    community_letters: l => l.sender_id === uid || l.recipient_id === uid || admin(), looply_letter_ui_state: meu("user_id"), letter_event_notifications: meu("recipient_id"), archived_cards: l => l.recipient_id === uid || admin(), archived_card_reads: l => l.user_id === uid || admin(),
    scheduled_letters: meu("sender_id"), scheduled_letter_delivery_events: l => db.scheduled_letters.some(s => s.id === l.scheduled_letter_id && s.sender_id === uid),
    community_gallery_media: l => veMidia("community", l.id), archive_media: l => veMidia("archive", l.id), community_gallery_comments: l => veMidia("community", l.media_id), archive_media_comments: l => veMidia("archive", l.media_id), community_gallery_media_likes: l => veMidia("community", l.media_id), archive_media_likes: l => veMidia("archive", l.media_id),
    gallery_media_people: l => veMidia(l.source, l.media_id), gallery_media_descriptions: l => veMidia(l.source, l.media_id), gallery_media_adjustments: l => veMidia(l.source, l.media_id), gallery_media_pins: l => veMidia(l.source, l.media_id),
    gallery_media_viewers: l => l.user_id === uid || admin() || db.community_gallery_media.some(m => m.id === l.media_id && m.owner_id === uid), gallery_private_items: meu("user_id"), gallery_albums: meu("owner_id"), gallery_album_items: l => db.gallery_albums.some(a => a.id === l.album_id && a.owner_id === uid),
    music_dedications: l => l.sender_id === uid || l.recipient_id === uid, music_comments: l => db.music_dedications.some(d => d.id === l.dedication_id && (d.sender_id === uid || d.recipient_id === uid)) && (l.visibility !== "private" || l.author_id === uid), music_library: meu("owner_id"),
    music_page_comments: l => l.comment_type === "general" || l.author_id === uid || l.recipient_id === uid || admin(), admin_music_track_comments: l => l.recipient_id === uid || admin(), secret_messages: l => l.recipient_id === uid || admin(),
    global_announcement_reads: l => l.user_id === uid || admin(), looply_admin_activity_notifications: () => admin(), looply_admin_letter_access_log: () => admin(), looply_admin_audit_events: () => admin(), chat_conversation_reports: l => l.reporter_id === uid || admin()
  };
  const ve = (tabela, linha) => Boolean(uid) && (VE[tabela] ? VE[tabela](linha) : true);
  const DONO = { profiles: "id", posts: "author_id", comments: "author_id", comment_media: "author_id", stories: "author_id", post_likes: "user_id", comment_likes: "user_id", story_likes: "user_id", story_votes: "user_id", story_views: "viewer_id", chat_messages: "sender_id", chat_message_reactions: "user_id",
    sticker_catalog: "owner_id", sticker_favorites: "user_id", chat_sticker_messages: "sender_id", chat_media: "created_by", admin_music_track_comments: "author_id", community_letters: "sender_id", looply_letter_ui_state: "user_id", archived_card_reads: "user_id", global_announcement_reads: "user_id",
    secret_messages: "recipient_id", music_library: "owner_id", music_dedications: "sender_id", music_comments: "author_id", music_page_comments: "author_id", music_track_comments: "author_id", community_gallery_media: "owner_id", gallery_media_descriptions: "user_id", gallery_media_people: "created_by",
    gallery_private_items: "user_id", gallery_albums: "owner_id", community_gallery_comments: "author_id", archive_media_comments: "author_id", community_gallery_media_likes: "user_id", archive_media_likes: "user_id", conversation_participants: "user_id", conversation_favorites: "user_id", conversation_nicknames: "user_id",
    chat_ultra_preferences: "user_id", conversations: "created_by", letter_event_notifications: "recipient_id", notifications: "recipient_id", chat_notifications: "user_id", chat_conversation_reports: "reporter_id" };
  const PAI = { post_media: ["posts", "post_id"], story_media: ["stories", "story_id"], story_recipients: ["stories", "story_id"], gallery_album_items: ["gallery_albums", "album_id"], gallery_media_viewers: ["community_gallery_media", "media_id"] };
  const manda = (tabela, l) => { if (tabela === "gallery_media_people" && l.person_id === uid) return true; if (DONO[tabela]) { if (l[DONO[tabela]] === uid) return true; } else if (PAI[tabela]) { const [pai, col] = PAI[tabela]; const p = db[pai].find(x => x.id === l[col]); if (p?.[DONO[pai]] === uid) return true; } else if (/^gallery_media_/.test(tabela) && veMidia(l.source, l.media_id)) return true;
    return admin() && !["chat_messages", "secret_messages", "notifications", "chat_notifications"].includes(tabela); };

  // ---------- consultas no formato do PostgREST ----------
  const separar = texto => { const out = []; let nivel = 0, aspas = false, atual = ""; for (const c of texto) { if (c === '"') aspas = !aspas; if (!aspas) { if (c === "(") nivel++; if (c === ")") nivel--; if (c === "," && !nivel) { out.push(atual); atual = ""; continue; } } atual += c; } if (atual.trim()) out.push(atual); return out.map(s => s.trim()); };
  const colunas = texto => separar(texto).map(p => { const m = /^(?:(\w+):)?(\w+)(?:!(\w+))?(?:!inner)?\(([\s\S]*)\)$/.exec(p); if (m) return { nome: m[1] || m[2], tabela: m[2], pista: m[3] || "", sub: colunas(m[4]) }; const [a, b] = p.split(":"); return { nome: a, coluna: b || a }; });
  const LIGA = { posts: "post_id", comments: "comment_id", stories: "story_id", conversations: "conversation_id", chat_messages: "message_id", music_dedications: "dedication_id", community_gallery_media: "media_id" };
  const projetar = (tabela, l, cols) => { const out = {}; for (const c of cols) {
      if (!c.tabela) { if (c.coluna === "*") Object.assign(out, l); else out[c.nome] = l[c.coluna] ?? null; continue; }
      const k = c.pista.startsWith(tabela + "_") && c.pista.endsWith("_fkey") ? c.pista.slice(tabela.length + 1, -5) : null;
      if (k) { const alvo = db[c.tabela].find(x => x.id === l[k]); out[c.nome] = alvo && ve(c.tabela, alvo) ? projetar(c.tabela, alvo, c.sub) : null; }
      else if (c.tabela === "profiles") { const alvo = pessoa(l.user_id || l.author_id || l.owner_id || l.sender_id); out[c.nome] = alvo ? projetar("profiles", alvo, c.sub) : null; }
      else { const fk = LIGA[tabela]; const linhas = db[c.tabela].filter(x => x[fk] === l.id && ve(c.tabela, x)).sort((a, b) => ordem(a.created_at || "", b.created_at || "")); out[c.nome] = linhas.map(x => projetar(c.tabela, x, c.sub)); }
    } return out; };
  const limpo = v => v.startsWith('"') && v.endsWith('"') ? v.slice(1, -1).replaceAll('\\"', '"') : v;
  const comparar = (col, a, b) => /_at$|_date$/.test(col) ? Date.parse(a) - Date.parse(b) : typeof a === "number" ? a - Number(b) : ordem(String(a), b);
  const passa = (l, col, exp) => { const i = exp.indexOf("."), op = exp.slice(0, i), v = exp.slice(i + 1), a = l[col];
    switch (op) { case "not": return !passa(l, col, v); case "is": return v === "null" ? a == null : String(a) === v; case "eq": return a != null && (String(a) === limpo(v)); case "neq": return a != null && String(a) !== limpo(v);
      case "in": return a != null && separar(v.slice(1, -1)).map(limpo).includes(String(a)); case "gt": return a != null && comparar(col, a, v) > 0; case "gte": return a != null && comparar(col, a, v) >= 0; case "lt": return a != null && comparar(col, a, v) < 0; case "lte": return a != null && comparar(col, a, v) <= 0;
      case "like": case "ilike": return a != null && new RegExp("^" + limpo(v).split(/[%*]/).map(s => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replaceAll("_", ".")).join("[\\s\\S]*") + "$", op === "ilike" ? "i" : "").test(String(a));
      default: T.faltas.push("filtro " + exp); return true; } };
  const logica = (l, texto) => separar(texto.replace(/^\(|\)$/g, "")).map(p => { const g = /^(and|or)\(([\s\S]*)\)$/.exec(p); if (g) { const r = logica(l, g[2]); return g[1] === "and" ? r.every(Boolean) : r.some(Boolean); } const i = p.indexOf("."); return passa(l, p.slice(0, i), p.slice(i + 1)); });
  const RESERVADAS = new Set(["select", "order", "limit", "offset", "on_conflict", "columns"]);
  const filtrar = (linhas, q) => { for (const [k, v] of q) { if (RESERVADAS.has(k)) continue; linhas = linhas.filter(l => k === "or" ? logica(l, v).some(Boolean) : k === "and" ? logica(l, v).every(Boolean) : passa(l, k, v)); } return linhas; };
  const ordenar = (linhas, texto) => { if (!texto) return linhas; const regras = texto.split(",").map(r => { const [c, d, n] = r.split("."); return { c, s: d === "desc" ? -1 : 1, nulo: n ? (n === "nullsfirst" ? -1 : 1) : d === "desc" ? -1 : 1 }; });
    return [...linhas].sort((a, b) => { for (const r of regras) { const x = a[r.c], y = b[r.c]; if (x == null && y == null) continue; if (x == null) return r.nulo; if (y == null) return -r.nulo; const o = ordem(x, y); if (o) return o * r.s; } return 0; }); };

  // ---------- efeitos automáticos (gatilhos do banco) ----------
  const avisar = (para, tipo, recurso, evento, texto, de = uid) => { if (!para || para === de || db.notifications.some(n => n.recipient_id === para && n.kind === tipo && n.event_id === evento)) return; ins("notifications", { recipient_id: para, actor_id: de, kind: tipo, resource_id: recurso, event_id: evento, preview: String(texto).slice(0, 180) }); };
  const GATILHO = {
    chat_messages: m => { const sala = db.conversations.find(c => c.id === m.conversation_id); const ttl = db.chat_ultra_room_expiry.find(x => x.conversation_id === m.conversation_id)?.ttl_seconds; m.expires_at = ttl > 0 ? new Date(Date.parse(m.created_at) + ttl * 1000).toISOString() : null;
      if (sala) sala.updated_at = m.created_at; for (const para of outros(m.conversation_id)) ins("chat_notifications", { user_id: para, conversation_id: m.conversation_id, message_id: m.id, kind: sala?.kind === "letter" ? "letter" : "message", preview: (m.body || "Enviou uma mídia").slice(0, 180) }); T.evento("mensagem", m); },
    comments: c => { const p = db.posts.find(x => x.id === c.post_id), pai = db.comments.find(x => x.id === c.parent_comment_id); avisar(p?.author_id, "comment", c.post_id, c.id, "comentou: " + c.body); if (pai) avisar(pai.author_id, "reply", c.post_id, c.id, "respondeu: " + c.body); T.evento("comentario", c); },
    post_likes: l => { const p = db.posts.find(x => x.id === l.post_id); avisar(p?.author_id, "post_like", l.post_id, l.post_id.slice(0, 24) + l.user_id.slice(24), "curtiu sua publicação."); },
    comment_likes: l => { const c = db.comments.find(x => x.id === l.comment_id); avisar(c?.author_id, "post_like", c?.post_id, l.comment_id.slice(0, 24) + l.user_id.slice(24), "Curtiu seu comentário"); },
    story_likes: l => { const s = db.stories.find(x => x.id === l.story_id); avisar(s?.author_id, "story_like", l.story_id, l.story_id.slice(0, 24) + l.user_id.slice(24), "curtiu seu Why Now."); },
    community_letters: c => { if (c.recipient_id !== c.sender_id) ins("letter_event_notifications", { recipient_id: c.recipient_id, sender_id: c.sender_id, letter_type: "community_letter", letter_id: c.id, event_type: "new_received" }); T.evento("carta", c); },
    music_dedications: d => { avisar(d.recipient_id, "music_dedication", d.id, d.id, "dedicou “" + d.title + "” para você."); }, posts: p => { for (const m of new Set(String(p.body || "").match(/@[A-Za-z0-9_]{3,30}/g) || [])) { const q = db.profiles.find(x => x.username === m.slice(1).toLowerCase()); if (q && q.id !== p.author_id) { ins("post_mentions", { post_id: p.id, person_id: q.id, created_at: agora() }); } } T.evento("post", p); }, stories: s => T.evento("story", s)
  };
  const criar = (tabela, linha) => { const nova = ins(tabela, linha); GATILHO[tabela]?.(nova); return nova; };
  T.criar = criar; T.lerArquivo = async (balde, arq) => T.midiaFixa[arq] ? (await fetchReal(new URL(T.midiaFixa[arq], T.raiz).href)).blob() : pedir((await midia("readonly")).get(balde + "/" + arq));

  function tabelaRest(nome, metodo, q, corpo, prefer) {
    if (!uid) erro("JWT required", "PGRST301");
    if (nome === "v3_self_profile") return { linhas: [pessoa(uid)].filter(Boolean).map(p => projetar("profiles", p, colunas(q.get("select") || "*"))) };
    if (nome === "v3_feed_posts") nome = "posts";
    if (nome === "chat_messages") { const vencidas = db.chat_messages.some(m => m.expires_at && m.expires_at <= agora()); if (vencidas) del("chat_messages", m => m.expires_at && m.expires_at <= agora()); }
    const cols = colunas(q.get("select") || "*");
    if (metodo === "GET" || metodo === "HEAD") {
      const todas = ordenar(filtrar(db[nome].filter(l => ve(nome, l)), q), q.get("order")), de = Number(q.get("offset") || 0), ate = q.has("limit") ? de + Number(q.get("limit")) : undefined;
      const pag = todas.slice(de, ate); return { linhas: pag.map(l => projetar(nome, l, cols)), total: todas.length, de };
    }
    if (metodo === "POST") {
      const lista = Array.isArray(corpo) ? corpo : [corpo], junta = /merge-duplicates/.test(prefer), chave = (q.get("on_conflict") || UNICO[nome] || "").split(",").filter(Boolean), saida = [];
      for (const bruta of lista) {
        const l = { ...bruta }; if (/_comments$/.test(nome) && l.user_id && DONO[nome] === "author_id") { l.author_id = l.user_id; delete l.user_id; }
        if (DONO[nome] && l[DONO[nome]] == null) l[DONO[nome]] = uid;
        if (nome === "conversation_participants" ? !(l.user_id === uid || db.conversations.some(c => c.id === l.conversation_id && c.created_by === uid)) : !manda(nome, l)) negar(`new row violates row-level security policy for table "${nome}"`);
        if (["chat_messages", "chat_media", "chat_message_reactions", "chat_sticker_messages"].includes(nome)) { if (!participa(l.conversation_id)) negar("not a participant"); const sala = db.conversations.find(c => c.id === l.conversation_id); if (nome === "chat_messages" && sala?.kind !== "group" && outros(l.conversation_id).some(o => bloqueio(uid, o))) negar("conversation_blocked"); if (sala?.admin_archived_at) negar("group_archived"); }
        if (nome === "chat_messages") { const ruim = db.looply_admin_word_filter.find(w => w.enabled && String(l.body || "").toLowerCase().includes(w.term.toLowerCase())); if (ruim) erro("message_blocked_by_word_filter"); }
        if (["comments", "post_likes"].includes(nome) && !vePost(l.post_id)) negar(); if (["story_likes", "story_votes"].includes(nome) && !veStory(l.story_id)) negar();
        const igual = chave.length && chave.every(c => l[c] != null) && db[nome].find(x => chave.every(c => x[c] === l[c]));
        if (igual) { if (!junta) erro("duplicate key value violates unique constraint", "23505"); saida.push(upd(igual, l)); } else saida.push(criar(nome, l));
      }
      return { linhas: saida.map(l => projetar(nome, l, cols)), status: 201 };
    }
    const alvo = filtrar(db[nome].filter(l => ve(nome, l) && (manda(nome, l) || (nome === "chat_messages" && metodo === "PATCH" && Object.keys(corpo).every(k => ["read_at", "delivered_at"].includes(k))))), q);
    if (metodo === "PATCH") { for (const l of alvo) { upd(l, corpo); if ("updated_at" in l && !("updated_at" in corpo)) l.updated_at = agora(); } return { linhas: alvo.map(l => projetar(nome, l, cols)) }; }
    if (metodo === "DELETE") { const saida = alvo.map(l => projetar(nome, l, cols)); del(nome, l => alvo.includes(l)); return { linhas: saida }; }
    erro("method not allowed");
  }

  // ---------- funções do banco ----------
  const conversar = (tipo, alvos, assunto, corpo) => {
    if (tipo === "letter") { const adm = db.profiles.find(p => admin(p.id)); if (!adm || adm.id === uid) erro("Administrator unavailable", "55000"); alvos = [adm.id]; }
    alvos = alvos || []; if (!alvos.length || (tipo === "direct" && alvos.length !== 1) || (tipo === "group" && (alvos.length < 2 || alvos.length > 49)) || alvos.includes(uid)) erro("Invalid conversation recipients");
    if (new Set(alvos).size !== alvos.length || alvos.some(a => !pessoa(a))) erro("Unknown or duplicate recipients");
    assunto = String(assunto || "").trim(); if (tipo !== "direct" && (!assunto || assunto.length > 120)) erro("Invalid conversation subject");
    const chave = tipo === "direct" ? [uid, alvos[0]].sort().join(":") : null, ja = chave && db.conversations.find(c => c.direct_key === chave); if (ja) return ja.id;
    const c = ins("conversations", { kind: tipo, created_by: uid, subject: tipo === "direct" ? null : assunto, direct_key: chave }); for (const p of [uid, ...alvos]) ins("conversation_participants", { conversation_id: c.id, user_id: p });
    if (tipo === "letter") criar("chat_messages", { conversation_id: c.id, sender_id: uid, body: String(corpo || "").trim() }); return c.id;
  };
  const ESTADO = (conversa, novo) => { if (!participa(conversa)) return false; let e = db.chat_ultra_member_state.find(x => x.user_id === uid && x.conversation_id === conversa); if (!e) e = ins("chat_ultra_member_state", { user_id: uid, conversation_id: conversa, cleared_before: null, hidden_at: null, unread_reminder: false }); upd(e, { ...novo, updated_at: agora() }); return true; };
  const trocar = (nome, chave, novo) => { const ja = db[nome].find(x => Object.keys(chave).every(k => x[k] === chave[k])); return ja ? upd(ja, novo) : ins(nome, { ...chave, ...novo }); };
  const evento = (tipo, recurso, rotulo) => { if (admin()) return; ins("looply_admin_letter_access_log", { actor_id: uid, event_kind: tipo, letter_source: String(rotulo || "").startsWith("Carta original") ? "archive" : "community", letter_id: recurso, letter_label: String(rotulo || "").slice(0, 120) || null }); };

  const velha = jogo => { const g = db.looply_ttt_games.find(x => x.id === jogo); if (!g || ![g.x_player, g.o_player].includes(uid)) negar("Game unavailable"); return g; };
  const LINHAS = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]; T.LINHAS = LINHAS;
  const verVelha = g => { const quem = i => { const p = pessoa(i); return { id: p.id, name: p.display_name, username: p.username, avatarPath: p.avatar_path }; }, r = db.chat_ttt_results.filter(x => x.conversation_id === g.conversation_id);
    return { gameId: g.id, conversationId: g.conversation_id, status: g.status, board: g.board, turn: g.turn_player, winnerId: g.winner_id, isDraw: g.is_draw, round: g.round, updatedAt: g.updated_at, invitedBy: g.invited_by, xPlayer: g.x_player, oPlayer: g.o_player, x: quem(g.x_player), o: quem(g.o_player),
      score: { x: r.filter(x => x.winner_id === g.x_player).length, o: r.filter(x => x.winner_id === g.o_player).length, draws: r.filter(x => x.is_draw).length } }; };
  const mudaVelha = (g, novo) => { upd(g, { ...novo, updated_at: agora() }); T.evento("velha", g); return verVelha(g); };

  const normal = s => String(s || "").toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, ""); T.normal = normal;
  const letra = c => /[\p{L}\p{N}]/u.test(c);
  const distancia = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length]; };
  const jogadores = g => db.looply_gartic_players.filter(p => p.game_id === g.id).sort((a, b) => ordem(a.joined_at + a.user_id, b.joined_at + b.user_id)); T.jogadores = jogadores;
  const nomeDe = i => pessoa(i)?.display_name || pessoa(i)?.username;
  const campeao = g => [...jogadores(g)].sort((a, b) => b.score - a.score)[0]?.user_id || null;
  const proximaVez = g => { const js = jogadores(g), palavras = quem => T.palavras[g.category].filter(w => w !== g.word && (!T.automatico?.(quem) || T.emoji[w])); let vez = g.turn; while (js.length && vez < js.length * g.cycles && !palavras(js[vez % js.length].user_id).length) vez++;
    if (js.length < 2 || vez >= js.length * g.cycles) { upd(g, { status: "finished", winner_id: campeao(g), ends_at: null, last_word: g.word, updated_at: agora() }); return; }
    const quem = js[vez % js.length].user_id, lista = palavras(quem); del("looply_gartic_strokes", s => s.game_id === g.id);
    upd(g, { last_word: g.word, word: lista[Math.floor(Math.random() * lista.length)], drawer_id: quem, turn: vez + 1, revealed: [], ends_at: new Date(Date.now() + g.duration_seconds * 1000).toISOString(), updated_at: agora() }); T.evento("garticVez", g); };
  const verGartic = g => { const convite = db.looply_gartic_invites.find(i => i.game_id === g.id && i.user_id === uid), sou = jogadores(g).some(p => p.user_id === uid); if (uid !== g.host_id && !sou && !(convite?.status === "pending" && convite.expires_at > agora())) return null;
    const revela = uid === g.drawer_id || g.status === "finished", st = i => i.status === "pending" && i.expires_at < agora() ? "expired" : i.status, ficha = i => ({ name: nomeDe(i), username: pessoa(i).username, avatarPath: pessoa(i).avatar_path });
    return { gameId: g.id, conversationId: g.conversation_id, status: g.status, hostId: g.host_id, category: g.category, duration: g.duration_seconds, cycles: g.cycles, turn: g.turn, drawerId: g.drawer_id, guessFeedback: palpite(g), masked: [...(g.word || "")].map((c, i) => revela || g.revealed.includes(i + 1) || !letra(c) ? c : "•").join(""), word: revela ? g.word : null, lastWord: g.last_word, endsAt: g.ends_at, serverNow: agora(),
      players: jogadores(g).map(p => ({ id: p.user_id, ...ficha(p.user_id), score: p.score, joinedAt: p.joined_at })), winnerId: g.winner_id, revealed: g.revealed.length, correct: db.looply_gartic_guesses.filter(x => x.game_id === g.id && x.turn === g.turn && x.correct).map(x => x.user_id), strokes: db.looply_gartic_strokes.filter(s => s.game_id === g.id && s.turn === g.turn).map(s => s.payload),
      chat: db.looply_gartic_chat.filter(c => c.game_id === g.id).slice(-40).map(c => ({ id: c.id, userId: c.user_id, name: nomeDe(c.user_id), body: c.body, at: c.created_at })),
      inviteCandidates: uid === g.host_id && g.status === "waiting" ? outros(g.conversation_id).map(o => ({ userId: o, ...ficha(o), status: db.looply_gartic_invites.find(i => i.game_id === g.id && i.user_id === o)?.status || "not_sent" })) : [], inviteStatus: convite ? st(convite) : null,
      invites: db.looply_gartic_invites.filter(i => i.game_id === g.id).map(i => ({ userId: i.user_id, name: nomeDe(i.user_id), status: st(i) })), updatedAt: g.updated_at }; };
  const palpite = g => { const h = db.looply_gartic_guesses.filter(x => x.game_id === g.id && x.turn === g.turn && x.user_id === uid).at(-1); return !h ? null : h.correct ? "correct" : distancia(normal(h.guess), normal(g.word)) <= (normal(g.word).length >= 9 ? 3 : 2) ? "near" : "far"; };
  const gartic = ({ p_conversation_id: sala, p_action: a, p_value: v = null, p_number: n = null }) => {
    if (!participa(sala)) negar("Not a member of this conversation"); let g = db.looply_gartic_games.filter(x => x.conversation_id === sala && ["waiting", "active"].includes(x.status)).at(-1); const toca = () => upd(g, { updated_at: agora() }), dono = m => { if (g.host_id !== uid || g.status !== "waiting") negar(m); }, sou = () => jogadores(g).some(p => p.user_id === uid), fim = () => agora() >= g.ends_at;
    if (a === "create") { if (!g) { g = ins("looply_gartic_games", { conversation_id: sala, host_id: uid, category: T.palavras[v] ? v : "animais" }); ins("looply_gartic_players", { game_id: g.id, user_id: uid }); } return verGartic(g); }
    if (!g) { if (["state", "tick"].includes(a)) { const u = db.looply_gartic_games.filter(x => x.conversation_id === sala).at(-1); return u ? verGartic(u) : null; } erro("No active game"); }
    const desenha = () => { if (g.status !== "active" || g.drawer_id !== uid || fim()) negar("Drawing not allowed"); };
    switch (a) {
      case "invite": dono("Only the host can invite"); for (const o of outros(sala)) if ((!v || v === o) && !jogadores(g).some(p => p.user_id === o)) { const i = trocar("looply_gartic_invites", { game_id: g.id, user_id: o }, { status: "pending", invited_by: uid, expires_at: new Date(Date.now() + 1800000).toISOString() }); T.evento("garticConvite", { g, i }); } toca(); break;
      case "accept": case "join": { if (g.status !== "waiting") erro("Game already started"); const i = db.looply_gartic_invites.find(x => x.game_id === g.id && x.user_id === uid); if (!sou() && !(i?.status === "pending" && i.expires_at > agora())) negar("A valid invitation is required"); if (jogadores(g).length >= 6 && !sou()) erro("Room is full"); if (!sou()) ins("looply_gartic_players", { game_id: g.id, user_id: uid }); if (i) i.status = "accepted"; toca(); break; }
      case "decline": { const i = db.looply_gartic_invites.find(x => x.game_id === g.id && x.user_id === uid && x.status === "pending"); if (i) i.status = "declined"; toca(); break; }
      case "configure": dono("Only the host can configure"); if (!T.palavras[v]) erro("Invalid category"); upd(g, { category: v }); toca(); break;
      case "duration": dono("Only the host can configure"); if (![45, 60, 75, 90].includes(n)) erro("Invalid duration"); upd(g, { duration_seconds: n }); toca(); break;
      case "cycles": dono("Only the host can configure"); if (!(n >= 1 && n <= 5)) erro("Invalid cycles"); upd(g, { cycles: n }); toca(); break;
      case "start": dono("Only the host can start"); if (jogadores(g).length < 2) erro("At least two players required"); upd(g, { status: "active" }); proximaVez(g); break;
      case "tick": case "state": if (g.status === "active" && fim()) proximaVez(g); break;
      case "hint": { desenha(); if (db.looply_gartic_guesses.some(x => x.game_id === g.id && x.turn === g.turn && x.correct)) erro("Hints are locked after the first correct answer"); if (g.revealed.length >= Math.max(1, Math.floor(g.word.length / 2))) erro("Hint limit reached"); const livres = [...g.word].map((c, i) => letra(c) && !g.revealed.includes(i + 1) ? i + 1 : 0).filter(Boolean); if (livres.length) upd(g, { revealed: [...g.revealed, livres[Math.floor(Math.random() * livres.length)]] }); toca(); break; }
      case "guess": { if (g.status !== "active" || g.drawer_id === uid || fim()) negar("Guess not permitted"); if (!sou()) erro("Join the game first"); if (!v || v.length > 96) erro("Invalid guess"); const meus = db.looply_gartic_guesses.filter(x => x.game_id === g.id && x.user_id === uid); if (meus.some(x => x.turn === g.turn && x.correct)) break; if (meus.some(x => Date.now() - Date.parse(x.created_at) < 800)) erro("Too many guesses");
        const certo = normal(v) === normal(g.word) || (normal(g.word).length >= 5 && distancia(normal(v), normal(g.word)) <= (normal(g.word).length >= 10 ? 2 : 1)); ins("looply_gartic_guesses", { game_id: g.id, turn: g.turn, user_id: uid, guess: v, correct: certo, created_at: agora() });
        if (certo) { const certos = db.looply_gartic_guesses.filter(x => x.game_id === g.id && x.turn === g.turn && x.correct).length, js = jogadores(g); js.find(p => p.user_id === uid).score += Math.max(15, 100 + Math.ceil(Math.max(0, (Date.parse(g.ends_at) - Date.now()) / 1000) * 100 / g.duration_seconds) - g.revealed.length * 10) + (certos === 1 ? 20 : 0); const d = js.find(p => p.user_id === g.drawer_id); if (d) d.score += 25; toca(); if (certos >= js.length - 1) proximaVez(g); } break; }
      case "stroke": { desenha(); let s; try { s = JSON.parse(v); } catch { erro("Invalid stroke"); } if (!Array.isArray(s.points) || s.points.length > 140) erro("Invalid stroke"); if (db.looply_gartic_strokes.filter(x => x.game_id === g.id && x.turn === g.turn).length >= 260) erro("Drawing stroke limit reached"); ins("looply_gartic_strokes", { game_id: g.id, turn: g.turn, user_id: uid, payload: s }); toca(); break; }
      case "undo": { desenha(); const u = db.looply_gartic_strokes.filter(x => x.game_id === g.id && x.turn === g.turn).at(-1); del("looply_gartic_strokes", x => x === u); toca(); break; }
      case "clear": desenha(); del("looply_gartic_strokes", x => x.game_id === g.id && x.turn === g.turn); toca(); break;
      case "chat": { if (!sou()) erro("Join the room first"); const t = String(v || "").trim(); if (!t || t.length > 300) erro("Invalid message"); ins("looply_gartic_chat", { id: banco.seq++, game_id: g.id, user_id: uid, body: t, created_at: agora() }); toca(); T.evento("garticChat", { g, quem: uid }); break; }
      case "finish": if (g.host_id !== uid) negar("Only the host can finish"); upd(g, { status: "finished", ends_at: null, winner_id: campeao(g) }); toca(); break;
      default: erro("Unknown action");
    } return verGartic(g);
  };

  // Administração: só a conta fictícia peixinho passa.
  const registrar = (acao, tipo, alvo, dados = {}) => ins("looply_admin_audit_events", { actor_id: uid, action: acao, resource_type: tipo, resource_id: alvo || null, purpose: "Operação no ambiente de teste", metadata: dados });
  const sóAdm = () => { if (!admin()) negar("admin_forbidden"); };
  const conta = i => db.usuarios.find(u => u.id === i);
  const recentes = (nome, col = "created_at") => [...db[nome]].sort((a, b) => ordem(b[col] || "", a[col] || ""));
  const LER = { posts: 1, music_dedications: 1, music_library: 1, youtube_track_comments: "music_page_comments", letters: 1, community_letters: 1, conversations: 1, chat_messages: 1, profiles: 1, post_media: 1, archived_cards: 1, archive_media: 1, archive_media_comments: 1, stories: 1, community_gallery_media: 1, audit: "looply_admin_audit_events" };
  const enriquecer = (r, l) => { const p = c => pessoa(l[c]) || null, mod = t => oculto(t, l.id); switch (r) {
    case "posts": return { ...l, author: p("author_id"), media: db.post_media.filter(m => m.post_id === l.id), comments: db.comments.filter(c => c.post_id === l.id).map(c => ({ ...c, author: pessoa(c.author_id), moderated: oculto("comment", c.id) })), moderated: mod("post") };
    case "stories": return { ...l, author: p("author_id"), media: db.story_media.filter(m => m.story_id === l.id), moderated: mod("story") };
    case "community_gallery_media": return { ...l, owner: p("owner_id"), moderated: mod("community_gallery_media") };
    case "music_dedications": return { ...l, sender: p("sender_id"), recipient: p("recipient_id"), comments: db.music_comments.filter(c => c.dedication_id === l.id).map(c => ({ ...c, author: pessoa(c.author_id) })) };
    case "music_library": return { ...l, owner: p("owner_id") }; case "youtube_track_comments": return { ...l, author: p("author_id"), moderated: mod("music_page_comment") };
    case "post_media": return { ...l, post: db.posts.find(x => x.id === l.post_id) || null }; case "archive_media": return { ...l, recipients: [], comments: db.archive_media_comments.filter(c => c.media_id === l.id), moderated: mod("archive_media") };
    case "archived_cards": return { ...l, recipient: p("recipient_id") }; case "community_letters": case "letters": return { ...l, sender: p("sender_id"), recipient: p("recipient_id") };
    case "conversations": return { ...l, participants: db.conversation_participants.filter(x => x.conversation_id === l.id).map(x => ({ ...x, profile: pessoa(x.user_id) })) };
    case "chat_messages": return { ...l, author: p("sender_id"), media: db.chat_media.filter(m => m.message_id === l.id) }; default: return l; } };
  const lista = (nome, chaves, de) => recentes(nome).slice(de, de + 200).map(l => Object.fromEntries(chaves.map(k => [k, l[k] ?? null])));
  const suspender = (alvo, sim) => { const u = conta(alvo); if (!u || u.role === "admin") negar("cannot_change_administrator"); const n = db.sessoes.filter(s => s.userId === alvo && s.expiresAt > agora()).length; upd(u, { banned: sim }); if (sim) del("sessoes", s => s.userId === alvo); return n; };
  const acaoAdm = ({ p_action: a, p_payload: p = {} }) => { sóAdm(); let r, alvo = p.userId || p.contentId || p.letterId || p.cardId || p.postId || null; const t = v => String(v || "").trim(), achar = (nome, i, m) => db[nome].find(x => x.id === i) || erro(m); switch (a) {
      case "status": return { isAdmin: true };
      case "users_list": return { users: [...db.profiles].sort((x, y) => ordem(x.username, y.username)).map(x => ({ ...x, email: conta(x.id)?.email || null, emailConfirmed: Boolean(conta(x.id)), suspended: Boolean(conta(x.id)?.banned), lastSignInAt: null })) };
      case "user_check_availability": return { usernameAvailable: Boolean(t(p.username)) && !db.profiles.some(x => x.username === t(p.username).toLowerCase()), emailAvailable: Boolean(t(p.email)) && !db.usuarios.some(x => x.email === t(p.email).toLowerCase()) };
      case "user_update_profile": { const nome = t(p.displayName); if (!nome || nome.length > 80 || String(p.bio || "").length > 280) erro("invalid_profile_fields"); upd(achar("profiles", p.userId, "profile_not_found"), { display_name: nome, bio: p.bio || "", playlist_url: t(p.playlistUrl) || null, updated_at: agora() }); r = { updated: true }; break; }
      case "app_settings_update": { const s = p.settings || {}; if (s.music_of_the_day_url && !/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(s.music_of_the_day_url)) erro("invalid_youtube_url"); r = { settings: upd(db.app_settings[0], { ...s, updated_at: agora() }) }; break; }
      case "broadcast_list": return { announcements: recentes("global_announcements").slice(0, 50).map(x => { const ls = db.global_announcement_reads.filter(y => y.announcement_id === x.id); return { ...x, read_count: ls.length, recipient_count: db.profiles.length, readers: db.profiles.map(q => ({ username: q.username, display_name: q.display_name, read_at: ls.find(y => y.user_id === q.id)?.read_at || null })) }; }) };
      case "broadcast_create": if (!t(p.title) || !t(p.body)) erro("invalid_announcement_content"); r = { announcement: ins("global_announcements", { title: t(p.title), body: t(p.body), created_by: uid, expires_at: p.expiresAt ? new Date(p.expiresAt).toISOString() : null, media_url: p.mediaUrl || null }) }; break;
      case "broadcast_deactivate": upd(achar("global_announcements", p.announcementId, "announcement_not_found"), { is_active: false }); r = { deactivated: true }; break;
      case "secret_list": return { messages: recentes("secret_messages").map(s => ({ ...s, recipient: pessoa(s.recipient_id) })) };
      case "secret_create": if (!t(p.content) || !pessoa(p.recipientId)) erro("invalid_secret_message"); r = { created: true, id: ins("secret_messages", { sender_id: uid, recipient_id: p.recipientId, title: t(p.title) || null, content: t(p.content), media_url: p.mediaPath || null }).id }; break;
      case "secret_cancel": if (!del("secret_messages", s => s.id === p.secretId && !s.is_read).length) erro("secret_not_pending_or_not_found"); r = { cancelled: true }; break;
      case "moderate_content": del("looply_content_moderation", m => m.content_type === p.contentType && m.content_id === p.contentId); if (p.hidden) ins("looply_content_moderation", { content_type: p.contentType, content_id: p.contentId, reason: p.purpose || "teste", moderated_by: uid, moderated_at: agora() }); r = { hidden: Boolean(p.hidden) }; break;
      case "comment": r = { comment: criar("comments", { post_id: p.postId, author_id: uid, body: t(p.body) || erro("invalid_comment") }) }; break;
      case "comment_archive_media": r = { comment: criar("archive_media_comments", { media_id: p.mediaId, author_id: uid, body: t(p.body) || erro("invalid_comment") }) }; break;
      case "update_community_letter": { const c = achar("community_letters", p.letterId, "letter_not_found_or_protected"); if (!t(p.subject)) erro("invalid_letter_subject"); upd(c, p.is_protected ? { subject: t(p.subject), body: null, is_protected: true, password_salt: p.password_salt, password_iv: p.password_iv, password_ciphertext: p.password_ciphertext } : { subject: t(p.subject), body: p.body || erro("invalid_letter_body"), is_protected: false, password_salt: null, password_iv: null, password_ciphertext: null }); r = { updated: true }; break; }
      case "update_archived_card": { const c = p.card || {}; if (!c.body) erro("invalid_archive_body"); upd(achar("archived_cards", p.cardId, "archive_card_not_found"), { body: c.body, password_hint: c.password_hint || "", sent_date: c.sent_date || null }); r = { updated: true }; break; }
      case "delete_archived_card": if (!del("archived_cards", x => x.id === p.cardId).length) erro("archive_card_not_found"); r = { deleted: true }; break;
      case "delete_content": { if (p.confirmDelete !== true) negar("deletion_confirmation_required"); const nome = { post: "posts", comment: "comments", story: "stories", community_letter: "community_letters", community_gallery_media: "community_gallery_media", archive_media_comment: "archive_media_comments", music_page_comment: "music_page_comments" }[p.contentType] || erro("unsupported_delete_type"); if (!del(nome, x => x.id === p.contentId).length) erro("content_not_found"); r = { deleted: true }; break; }
      case "import_archived_cards": { const c = p.cards?.[0] || erro("invalid_card_batch"), ja = db.archived_cards.some(x => x.recipient_id === c.recipient_id && x.original_file === c.original_file); if (!ja) ins("archived_cards", { ...c, password_hint: c.password_hint || "" }); r = { importedCount: ja ? 0 : 1, alreadyExistingCount: ja ? 1 : 0 }; break; }
      case "register_archive_media": { const m = p.media || {}; let l = db.archive_media.find(x => x.storage_path === m.storage_path); const ja = Boolean(l); l ||= ins("archive_media", { ...id(), updated_at: agora(), visibility: "members", description: "", comment_access: "viewers", source_date: null, ...m }); r = { media: l, id: l.id, created: !ja, registered: true, alreadyExisting: ja }; break; }
      default: T.faltas.push("adm " + a); erro("unsupported_admin_action: " + a); }
    registrar(a, p.resourceType || p.contentType || "admin", alvo); return r; };
  const acaoConta = ({ p_action: a, p_payload: p = {} }) => { sóAdm(); const alvo = p.userId, q = pessoa(alvo) || erro("invalid_user_id"); if (alvo === uid) negar("cannot_change_own_access"); if (admin(alvo)) negar("cannot_change_administrator");
    if (a === "user_delete_preview") return { userId: alvo, username: q.username, suspended: Boolean(conta(alvo)?.banned), activeSessions: db.sessoes.filter(s => s.userId === alvo && s.expiresAt > agora()).length, deletionMode: "remove_auth_and_anonymize_history", sharedContentPreserved: true };
    if (a === "user_delete_permanently") { if (p.confirmUsername !== q.username || p.confirmDelete !== true || p.preserveSharedContent !== true) negar("explicit_delete_confirmation_required"); const n = suspender(alvo, true); del("usuarios", u => u.id === alvo); upd(q, { username: "deleted_" + alvo.replaceAll("-", "").slice(0, 20), display_name: "Conta excluída", bio: "", avatar_path: null, playlist_url: null, profile_visibility: "private" }); registrar(a, "profiles", alvo); return { deleted: true, userId: alvo, authDeleted: true, profileAnonymized: true, sharedContentPreserved: true, sessionsRevoked: n, pushTokensRemoved: 0 }; }
    const sim = a === "user_set_suspended", n = suspender(alvo, sim); registrar(a, "profiles", alvo); return { updated: true, userId: alvo, suspended: sim, sessionsRevoked: n, pushTokensRemoved: 0 }; };
  const acaoExtra = ({ p_action: a, p_payload: p = {} }) => { sóAdm(); const de = Number(p.offset || 0); let r; switch (a) {
      case "vip_list": r = [...db.profiles].sort((x, y) => ordem(x.username, y.username)).map(x => ({ id: x.id, username: x.username, display_name: x.display_name, enabled: Boolean(db.looply_admin_vip_members.find(v => v.user_id === x.id)?.enabled) })); break;
      case "vip_set": trocar("looply_admin_vip_members", { user_id: p.userId }, { enabled: Boolean(p.enabled) }); r = { userId: p.userId, enabled: Boolean(p.enabled) }; break;
      case "features_list": r = db.looply_admin_feature_flags.map(({ feature, enabled, updated_at }) => ({ feature, enabled, updated_at })).sort((x, y) => ordem(x.feature, y.feature)); break;
      case "features_set": trocar("looply_admin_feature_flags", { feature: p.feature }, { enabled: Boolean(p.enabled), updated_at: agora() }); r = { feature: p.feature, enabled: Boolean(p.enabled) }; break;
      case "sessions_list": r = [...db.sessoes].reverse().map(s => ({ id: s.id, user_id: s.userId, username: pessoa(s.userId)?.username, created_at: s.createdAt, expires_at: s.expiresAt, active: s.expiresAt > agora() })); break;
      case "sessions_revoke": { const s = db.sessoes.find(x => x.id === p.id && x.userId !== uid && x.expiresAt > agora()) || erro("session_unavailable"); upd(s, { expiresAt: agora() }); r = { revoked: true, id: s.id }; break; }
      case "invites_list": r = db.looply_user_invites; break;
      case "invites_create": { const u = String(p.username || "").trim().toLowerCase(), n = String(p.displayName || "").trim(); if (!/^[a-z0-9_]{3,30}$/.test(u) || !n || db.profiles.some(x => x.username === u)) erro("invalid_or_taken_username"); ins("looply_user_invites", { username: u, email: u + "@loooply.app", display_name: n, created_at: agora(), expires_at: new Date(Date.now() + 30 * DIA).toISOString() }); r = { created: true, username: u }; break; }
      case "stickers_list": r = lista("sticker_catalog", ["id", "title", "slug", "is_active", "is_shared", "created_at"], de); break;
      case "stickers_set": upd(db.sticker_catalog.find(s => s.id === p.id) || erro("sticker_not_found"), { is_active: Boolean(p.enabled) }); r = { id: p.id, is_active: Boolean(p.enabled) }; break;
      case "groups_list": r = grupos(); break;
      case "groups_rename": { const s = String(p.subject || "").trim(); if (!s) erro("invalid_group_subject"); upd(db.conversations.find(c => c.id === p.id && c.kind === "group") || erro("group_not_found"), { subject: s, updated_at: agora() }); r = { id: p.id, subject: s }; break; }
      case "games_list": r = [...db.looply_gartic_games.map(g => ({ id: g.id, game_type: "gartic", conversation_id: g.conversation_id, status: g.status, created_at: g.created_at })), ...db.looply_ttt_games.map(g => ({ id: g.id, game_type: "velha", conversation_id: g.conversation_id, status: g.status, created_at: g.created_at }))].sort((x, y) => ordem(y.created_at, x.created_at)); break;
      case "games_finish": { const g = db[p.gameType === "gartic" ? "looply_gartic_games" : "looply_ttt_games"].find(x => x.id === p.id && ["waiting", "invited", "active"].includes(x.status)) || erro("game_not_active"); upd(g, { status: "finished", updated_at: agora() }); r = { id: g.id, status: "finished" }; break; }
      case "calls_list": r = sinaisAdm(); break; case "roles_list": r = [...db.profiles].sort((x, y) => ordem(x.username, y.username)).map(x => ({ id: x.id, username: x.username, role: conta(x.id)?.role || null, banned: Boolean(conta(x.id)?.banned) })); break;
      case "stats": r = { users: db.profiles.length, posts: db.posts.length, letters: db.community_letters.length, messages: db.chat_messages.length, reports: db.chat_conversation_reports.length, stickers: db.sticker_catalog.length, sessions: db.sessoes.filter(s => s.expiresAt > agora()).length, checked_at: agora() }; break;
      case "heatmap": { const n = {}; for (const e of db.looply_admin_audit_events) { const d = new Date(e.created_at).getDay(); n[d] = (n[d] || 0) + 1; } r = Object.entries(n).map(([weekday, total]) => ({ weekday: Number(weekday), total })); break; }
      default: T.faltas.push("extra " + a); erro("unsupported_admin_extension:" + a); } registrar("ext_" + a, "admin_extension", p.id || p.userId); return r; };
  const grupos = () => recentes("conversations").filter(c => c.kind === "group").map(g => ({ id: g.id, subject: g.subject, created_at: g.created_at, archived_at: g.admin_archived_at || null, members: db.conversation_participants.filter(p => p.conversation_id === g.id).length }));
  const sinaisAdm = () => db.sinais.filter(s => s.kind === "signal" && s.payload.type !== "ice").slice(-200).reverse().map(s => ({ id: s.id, conversation_id: s.conversation_id, sender_id: s.sender_id, kind: s.kind, signal_type: s.payload.type, call_id: s.payload.callId, created_at: s.created_at, expires_at: s.expires_at }));
  const acaoFinal = ({ p_action: a, p_payload: p = {} }) => { sóAdm(); let r; switch (a) {
      case "login_attempts_list": r = [...db.looply_admin_login_attempts.map(l => ({ ...l, origin: "client_report" })), ...db.sessoes.map(s => ({ id: s.id, username: pessoa(s.userId)?.username, outcome: "authenticated_session", error_code: "verified", created_at: s.createdAt, origin: "neon_auth" }))].sort((x, y) => ordem(y.created_at, x.created_at)); break;
      case "ip_list": r = db.looply_admin_ip_blocks; break;
      case "ip_add": { const n = String(p.network || "").trim(); if (!/^[\da-f:.]+(\/\d{1,3})?$/i.test(n) || !/[.:]/.test(n)) erro("invalid_ip_or_cidr"); const rede = n.includes("/") ? n : n + (n.includes(":") ? "/128" : "/32"); trocar("looply_admin_ip_blocks", { network: rede }, { reason: p.reason || "", created_at: agora(), expires_at: null }); r = { network: rede, blocked: true }; break; }
      case "ip_remove": if (!del("looply_admin_ip_blocks", x => x.network === p.network).length) erro("block_not_found"); r = { network: p.network, blocked: false }; break;
      case "push_create": { const ti = String(p.title || "").trim(), c = String(p.body || "").trim(); if (!ti || !c) erro("push_content_invalid"); const m = ins("looply_admin_push_messages", { title: ti, body: c, created_by: uid, target_user_id: p.targetUserId || null }), para = db.profiles.filter(x => x.id !== uid && (!p.targetUserId || x.id === p.targetUserId)); para.forEach(x => avisar(x.id, "admin_broadcast", m.id, m.id, ti + " — " + c)); m.recipient_count = para.length; r = { id: m.id, recipients: para.length, created: true }; break; }
      case "push_list": r = recentes("looply_admin_push_messages"); break;
      case "limits_list": r = [["chat_messages", "body", "até 5.000 letras"], ["community_letters", "subject", "até 120 letras"], ["posts", "body", "até 5.000 letras"], ["chat_media", "byte_size", "até 100 MB"], ["sticker_catalog", "title", "até 80 letras"]].map(([table, c, rule]) => ({ table, constraint: table + "_" + c + "_check", rule })); break;
      case "groups_list": r = grupos(); break; case "group_archive": case "group_restore": upd(db.conversations.find(c => c.id === p.id && c.kind === "group") || erro("group_not_found_or_unchanged"), { admin_archived_at: a === "group_archive" ? agora() : null }); r = { id: p.id, archived: a === "group_archive" }; break;
      case "calls_list": r = sinaisAdm(); break;
      case "call_terminate": { const o = db.sinais.filter(s => s.conversation_id === p.conversationId && s.payload.type === "offer").at(-1) || erro("no_recent_call_offer"); for (const x of db.conversation_participants.filter(x => x.conversation_id === p.conversationId)) sinal(p.conversationId, x.user_id, "signal", { type: "hangup", conversationId: p.conversationId, senderId: x.user_id, callId: o.payload.callId, adminEnded: true }); r = { conversationId: p.conversationId, signaled: true, callId: o.payload.callId }; break; }
      default: T.faltas.push("final " + a); erro("unsupported_final_admin_action"); } registrar("final_" + a, "admin_panel", p.id); return r; };
  const acaoPainel = ({ p_action: a, p_payload: p = {} }) => { sóAdm(); let r; switch (a) {
      case "reports_list": r = recentes("chat_conversation_reports"); break; case "reports_resolve": case "reports_ignore": { const d = db.chat_conversation_reports.find(x => x.id === p.id) || erro("report_not_found"); upd(d, { resolution: a === "reports_resolve" ? "resolved" : "ignored", reviewed_at: agora(), reviewed_by: uid }); r = { id: d.id, resolution: d.resolution }; break; }
      case "word_list": r = recentes("looply_admin_word_filter"); break; case "word_add": { const t = String(p.term || "").trim(); if (!t || t.length > 200) erro("invalid_word_filter_term"); const w = db.looply_admin_word_filter.find(x => x.term.toLowerCase() === t.toLowerCase()) || ins("looply_admin_word_filter", { term: t, created_by: uid }); r = { id: w.id, term: w.term, enabled: true }; break; }
      case "word_remove": if (!del("looply_admin_word_filter", x => x.id === p.id).length) erro("word_not_found"); r = { id: p.id, removed: true }; break; case "health": r = { profiles: db.profiles.length, checked_at: agora() }; break; default: erro("unsupported_admin_panel_action"); } registrar(a, "admin_panel", p.id); return r; };

  // ---------- sinais em tempo real ----------
  const FIO = s => s.kind === "signal" ? { type: "signal", signal_type: s.payload.type === "ice" ? "candidate" : s.payload.type, value: JSON.stringify(s.payload), user_id: s.sender_id } : s.kind === "ttt" ? { type: "broadcast", event: "ttt", payload: s.payload, user_id: s.sender_id } : { type: "invalidate", user_id: s.sender_id };
  const sinal = (sala, de, kind, payload) => { const s = { id: (banco.seqSinal = (banco.seqSinal || Date.now()) + 1), conversation_id: sala, sender_id: de, kind, payload, created_at: agora(), expires_at: new Date(Date.now() + 90000).toISOString() }; banco.sinais = db.sinais.filter(x => x.expires_at > agora() || x.payload.type === "offer").slice(-120); banco.sinais.push(s); suja = true; return s; };
  const abertos = new Set();
  const espalhar = (sala, fio, menos) => { for (const s of abertos) if (s !== menos && s.sala === sala && s.quem !== fio.user_id) setTimeout(() => s.receber(fio), 0); };
  T.transmitir = (sala, fio) => { espalhar(sala, fio); canal.postMessage({ t: "fio", sala, fio }); };
  T.sinalizar = (sala, de, kind, payload) => { carregar(); const s = sinal(sala, de, kind, payload); gravar(); T.transmitir(sala, FIO(s)); return s.id; };
  canal.onmessage = ({ data }) => { if (data?.t === "mudou") dispatchEvent(new Event("looply:mudou")); if (data?.t === "fio") { espalhar(data.sala, data.fio); T.evento("fio", data); } };
  const SocketReal = window.WebSocket;
  class SocketTeste extends EventTarget {
    constructor(url) { super(); this.sala = new URL(url).searchParams.get("conversation_id"); this.quem = T.eu()?.id; this.readyState = 0; abertos.add(this); setTimeout(() => { if (this.readyState) return; this.readyState = 1; this.dispatchEvent(new Event("open")); }, 5); }
    receber(fio) { if (this.readyState === 1) this.dispatchEvent(new MessageEvent("message", { data: JSON.stringify(fio) })); }
    send(texto) { const fio = { ...JSON.parse(texto), user_id: this.quem }; T.transmitir(this.sala, fio); T.evento("fio", { sala: this.sala, fio }); }
    close(code = 1000) { if (this.readyState === 3) return; this.readyState = 3; abertos.delete(this); setTimeout(() => this.dispatchEvent(new CloseEvent("close", { code })), 0); }
  }
  window.WebSocket = new Proxy(SocketReal, { construct: (alvo, [url, p]) => FALSO.test(new URL(url).hostname) ? new SocketTeste(url) : new alvo(url, ...(p === undefined ? [] : [p])) });

  const RPC = {
    v3_self_is_admin: () => admin(), v47_feature_enabled: ({ p_feature: f }) => db.looply_admin_feature_flags.find(x => x.feature === f)?.enabled ?? true,
    v54_self_account_access: () => ({ allowed: Boolean(uid) && !pessoa(uid)?.username.startsWith("deleted_"), suspended: false }), looply_maintenance_admin_bypass: () => admin(),
    looply_maintenance_status: () => { const enabled = db.app_settings[0].maintenance_mode, exempt = admin(); return { enabled, exempt, blocked: enabled && !exempt }; },
    v48_record_failed_login: ({ p_username, p_error_code }) => { ins("looply_admin_login_attempts", { username: String(p_username).toLowerCase(), error_code: p_error_code || "unknown" }); return true; },
    v16_register_android_fcm_token: () => true, v16_unregister_android_fcm_token: () => true, v23_register_app_open: () => Boolean(uid),
    v28_register_app_open: () => { const adm = db.profiles.find(p => admin(p.id)); if (adm && adm.id !== uid && !db.looply_admin_activity_notifications.some(n => n.actor_id === uid && Date.now() - Date.parse(n.created_at) < 60000)) ins("looply_admin_activity_notifications", { admin_id: adm.id, actor_id: uid, kind: "admin_online", resource_id: uuid(), resource_label: "Acessou o aplicativo" }); return true; },
    mark_conversation_read: ({ p_conversation_id: c }) => { if (!participa(c)) return false; let ultima = null; for (const m of db.chat_messages) if (m.conversation_id === c && m.sender_id !== uid) { if (!m.read_at) upd(m, { read_at: agora(), delivered_at: m.delivered_at || agora() }); ultima = m.created_at; } const p = db.conversation_participants.find(x => x.conversation_id === c && x.user_id === uid); if (ultima && p.last_read_at < ultima) upd(p, { last_read_at: ultima }); for (const n of db.chat_notifications) if (n.conversation_id === c && n.user_id === uid && !n.read_at) upd(n, { read_at: agora() }); return true; },
    mark_conversations_delivered: ({ p_conversation_ids: cs = [] }) => { if (cs.length > 50 || !cs.every(c => participa(c))) return false; for (const m of db.chat_messages) if (cs.includes(m.conversation_id) && m.sender_id !== uid && !m.delivered_at) upd(m, { delivered_at: agora() }); return true; },
    record_story_view: ({ p_story_id: s }) => { const st = db.stories.find(x => x.id === s); if (!st || st.author_id === uid || !veStory(s)) return false; const ja = db.story_views.find(v => v.story_id === s && v.viewer_id === uid); if (ja) upd(ja, { last_viewed_at: agora(), view_count: ja.view_count + 1 }); else ins("story_views", { story_id: s, viewer_id: uid }); avisar(st.author_id, "story_view", s, s.slice(0, 24) + uid.slice(24), "viu seu Why Now."); return true; },
    send_story_reply: ({ p_story_id: s, p_body: b }) => { const st = db.stories.find(x => x.id === s), t = String(b || "").trim(); if (!t || t.length > 2000) erro("Invalid story reply length"); if (!st || st.author_id === uid || !veStory(s)) negar("Story not available to this member"); const c = conversar("direct", [st.author_id]), m = criar("chat_messages", { conversation_id: c, sender_id: uid, body: t }); ins("story_replies", { story_id: s, conversation_id: c, message_id: m.id, sender_id: uid }); return { conversation_id: c, message_id: m.id, story_id: s }; },
    set_gallery_media_adjustment: p => { if (!veMidia(p.p_source, p.p_media_id)) negar("Media access required"); trocar("gallery_media_adjustments", { source: p.p_source, media_id: p.p_media_id }, { rotation: p.p_rotation, position_x: p.p_position_x, position_y: p.p_position_y, zoom: p.p_zoom ?? 1, filter: p.p_filter ?? "none", updated_by: uid, updated_at: agora() }); return null; },
    set_gallery_media_permissions: p => { sóAdm(); if (p.p_visibility === "exclusive" && !p.p_viewer_ids?.length) erro("Invalid audience"); del("gallery_media_viewers", v => v.media_id === p.p_media_id); if (p.p_visibility === "exclusive") p.p_viewer_ids.forEach(u => ins("gallery_media_viewers", { media_id: p.p_media_id, user_id: u })); upd(db.community_gallery_media.find(m => m.id === p.p_media_id) || negar(), { visibility: p.p_visibility }); return null; },
    set_gallery_media_pinned: p => { sóAdm(); del("gallery_media_pins", x => x.source === p.p_source && x.media_id === p.p_media_id); if (p.p_pinned) ins("gallery_media_pins", { source: p.p_source, media_id: p.p_media_id, pinned_by: uid }); return null; },
    set_gallery_media_private: p => { if (!veMidia(p.p_source, p.p_media_id)) negar("Media access required"); del("gallery_private_items", x => x.user_id === uid && x.source === p.p_source && x.media_id === p.p_media_id); if (p.p_private) ins("gallery_private_items", { user_id: uid, source: p.p_source, media_id: p.p_media_id }); return null; },
    v3_cleanup_pending_gallery_media: ({ p_media_id: m }) => { if (!del("community_gallery_media", x => x.id === m && x.owner_id === uid && x.publication_state === "pending").length) negar("Pending gallery media not found or not owned by caller"); return null; },
    v8_create_gallery_comment: p => { const b = String(p.p_body || "").trim(); if (!veMidia(p.p_source, p.p_media_id)) negar("Media access required"); if (!b || (p.p_audience === "selected" && !p.p_recipient_ids?.length)) erro("Invalid comment"); const nome = p.p_source === "archive" ? "archive_media_comments" : "community_gallery_comments", c = criar(nome, { media_id: p.p_media_id, author_id: uid, body: b, audience: p.p_audience || "media_viewers" }); for (const u of new Set(p.p_mention_ids || [])) ins("gallery_comment_mentions", { source: p.p_source, comment_id: c.id, person_id: u }); const m = db.community_gallery_media.find(x => x.id === p.p_media_id); if (m) avisar(m.owner_id, "gallery_comment", m.id, c.id, "comentou sua mídia: " + b); return c.id; },
    v8_delete_gallery_media: p => { const nome = p.p_source === "archive" ? "archive_media" : "community_gallery_media"; if (!del(nome, m => m.id === p.p_media_id && (admin() || m.owner_id === uid)).length) negar("Media not found or denied"); return true; },
    v10_set_group_cover: p => { if (!participa(p.p_conversation_id)) negar("Only a participant may change the group cover"); if (!db.chat_media.some(m => m.conversation_id === p.p_conversation_id && m.created_by === uid && m.storage_path === p.p_storage_path)) negar("Image must be a saved group attachment"); trocar("group_covers", { conversation_id: p.p_conversation_id }, { storage_path: p.p_storage_path, updated_by: uid, updated_at: agora() }); return p.p_storage_path; },
    v11_profile_overview: ({ p_profile_id: i }) => { const p = pessoa(i); if (!p) return null; const n = f => db.follows.filter(f).length; return { profile: { id: p.id, username: p.username, display_name: p.display_name, bio: p.bio, avatar_path: p.avatar_path }, posts: db.posts.filter(x => x.author_id === i && vePost(x.id) && db.post_media.some(m => m.post_id === x.id)).length + db.community_gallery_media.filter(g => g.owner_id === i && veMidia("community", g.id)).length, followers: n(f => f.following_id === i), following: n(f => f.follower_id === i), isFollowing: db.follows.some(f => f.follower_id === uid && f.following_id === i) }; },
    v11_profile_connections: ({ p_profile_id: i, p_kind: k, p_offset: o = 0, p_limit: l = 50, p_query: q = "" }) => { const [a, b] = k === "followers" ? ["following_id", "follower_id"] : ["follower_id", "following_id"]; return recentes("follows").filter(f => f[a] === i).map(f => pessoa(f[b])).filter(p => p && (!q || (p.display_name + " " + p.username).toLowerCase().includes(q.toLowerCase()))).slice(o, o + l).map(p => ({ id: p.id, username: p.username, display_name: p.display_name, avatar_path: p.avatar_path, isFollowing: db.follows.some(f => f.follower_id === uid && f.following_id === p.id) })); },
    v11_profile_content: ({ p_profile_id: i, p_tab: t, p_offset: o = 0, p_limit: l = 30 }) => { const tipo = { fotos: "image", videos: "video" }[t], item = (m, bucket) => ({ id: m.id, kind: m.kind, storage_path: m.storage_path, mime_type: m.mime_type, bucket });
      const posts = db.posts.filter(p => vePost(p.id)).map(p => ({ p, ms: db.post_media.filter(m => m.post_id === p.id) })).filter(({ p, ms }) => ms.length && (tipo ? p.author_id === i && ms.some(m => m.kind === tipo) : t === "mencoes" && p.author_id !== i && db.post_mentions.some(x => x.post_id === p.id && x.person_id === i))).map(({ p, ms }) => ({ id: p.id, source: "post", owner_id: p.author_id, caption: p.body, created_at: p.created_at, media: ms.map(m => item(m, "looply-media")) }));
      const gal = db.community_gallery_media.filter(g => veMidia("community", g.id) && (tipo ? g.owner_id === i && g.kind === tipo : t === "mencoes" && g.owner_id !== i && db.gallery_media_people.some(x => x.source === "community" && x.media_id === g.id && x.person_id === i))).map(g => ({ id: g.id, source: "community", owner_id: g.owner_id, caption: g.caption, created_at: g.created_at, media: [item(g, "looply-gallery")] })); return [...posts, ...gal].sort((a, b) => ordem(b.created_at, a.created_at)).slice(o, o + Math.min(60, l)); },
    v11_edit_profile_content: ({ p_source: f, p_id: i, p_action: a, p_caption: c = null }) => { const post = f === "post", l = post ? db.posts.find(x => x.id === i && x.author_id === uid) : db.community_gallery_media.find(x => x.id === i && x.owner_id === uid); if (!l) negar("Content not owned"); if (a === "caption") { if (c == null || c.length > (post ? 2200 : 500)) erro("Invalid caption"); upd(l, post ? { body: c, updated_at: agora() } : { caption: c }); } else if (post) { upd(l, { body: l.body.replace(/(^|[^A-Za-z0-9_])@[A-Za-z0-9_]{1,30}/g, "$1") }); del("post_mentions", x => x.post_id === i); } else del("gallery_media_people", x => x.source === "community" && x.media_id === i); return true; },
    v11_set_follow: ({ p_target_id: a, p_follow: f }) => { if (a === uid || !pessoa(a)) negar("Invalid follow request"); del("follows", x => x.follower_id === uid && x.following_id === a); if (f) { ins("follows", { follower_id: uid, following_id: a }); avisar(a, "follow", uid, a.slice(0, 24) + uid.slice(24), "começou a seguir você."); T.evento("follow", { de: uid, para: a }); } const n = (c, v) => db.follows.filter(x => x[c] === v).length; return { targetId: a, isFollowing: f, followers: n("following_id", a), following: n("follower_id", a), actorFollowing: n("follower_id", uid) }; },
    v13_post_engagement_page: p => { if (!vePost(p.p_post_id)) negar("Publicação indisponível"); const todos = db.post_likes.filter(l => l.post_id === p.p_post_id && !bloqueio(uid, l.user_id)).map(l => { const q = pessoa(l.user_id); return { id: q.id, username: q.username, display_name: q.display_name, avatar_path: q.avatar_path, created_at: l.created_at, emoji: db.post_reactions.find(r => r.post_id === l.post_id && r.user_id === l.user_id)?.emoji || "❤️", isFollowing: db.follows.some(f => f.follower_id === uid && f.following_id === l.user_id) }; });
      const s = {}; todos.forEach(l => { s[l.emoji] = (s[l.emoji] || 0) + 1; }); const b = String(p.p_search || "").toLowerCase(), ok = todos.filter(l => (!b || (l.username + " " + l.display_name).toLowerCase().includes(b)) && (!p.p_following_only || l.isFollowing)).sort((x, y) => ordem(y.created_at, x.created_at)), de = Math.max(0, p.p_offset || 0); return { total: ok.length, summary: s, items: ok.slice(de, de + Math.min(50, Math.max(1, p.p_limit || 25))) }; },
    v13_set_post_reaction: ({ p_post_id: a, p_emoji: e = null }) => { if (!vePost(a) || (e && !["❤️", "😂", "😮", "😢", "🔥", "👏"].includes(e))) negar("Operação não autorizada"); const m = l => l.post_id === a && l.user_id === uid; if (!e) { del("post_reactions", m); del("post_likes", m); } else { if (!db.post_likes.some(m)) criar("post_likes", { post_id: a, user_id: uid }); trocar("post_reactions", { post_id: a, user_id: uid }, { emoji: e, updated_at: agora() }); } return { postId: a, emoji: e, count: db.post_likes.filter(l => l.post_id === a).length }; },
    v13_set_post_saved: ({ p_post_id: a, p_saved: s }) => { del("post_saves", l => l.post_id === a && l.user_id === uid); if (s) { if (!vePost(a)) negar("Publicação indisponível"); ins("post_saves", { post_id: a, user_id: uid }); } return s; },
    v13_unlock_archived_card: ({ p_card_id: i, p_password: s }) => { const c = db.archived_cards.find(x => x.id === i && x.is_protected && (x.recipient_id === uid || admin())) || negar("card_unavailable"), k = db.segredos.find(x => x.card_id === i); if (!k) return { error: "protected_archive_not_restored" }; if (k.senha !== s) return { error: "incorrect_password" }; evento("unlock", i, "Carta original " + c.card_number); return { body: k.body }; },
    v13_admin_change_archived_card_password: p => { sóAdm(); const k = db.segredos.find(x => x.card_id === p.p_card_id); if (!k) return { error: "protected_archive_not_restored" }; if (k.senha !== p.p_current_password) erro("incorrect_current_password"); upd(k, { senha: p.p_new_password, body: p.p_new_body ?? k.body }); return { updated: true }; },
    v14_admin_recover_archived_card: p => { sóAdm(); const c = db.archived_cards.find(x => x.id === p.p_card_id) || erro("archive_card_not_found"), t = String(p.p_new_body || ""); if (!p.p_confirm_replace) return { error: "confirmation_required" }; if (!t.trim() || t.length > 1e5) return { error: "invalid_archive_body" }; if (p.p_use_password && !p.p_new_password) return { error: "password_required" }; db.segredos = db.segredos.filter(k => k.card_id !== c.id); if (p.p_use_password) db.segredos.push({ card_id: c.id, senha: p.p_new_password, body: t }); upd(c, { is_protected: Boolean(p.p_use_password), body: p.p_use_password ? null : t }); evento("recover", c.id, "Carta original " + c.card_number); return { updated: true, verified: true, is_protected: Boolean(p.p_use_password) }; },
    looply_register_recipient_unlock: ({ p_letter_id: i }) => { const l = db.community_letters.find(x => x.id === i && x.is_protected && x.recipient_id === uid && x.sender_id !== uid) || negar("protected_letter_unavailable"); evento("unlock", i, l.subject); return true; },
    v23_mark_community_letter_read: ({ p_letter_id: i }) => { const l = db.community_letters.find(x => x.id === i && x.recipient_id === uid) || negar("letter_not_authorized"); if (!db.looply_community_letter_reads.some(r => r.letter_id === i && r.reader_id === uid)) { ins("looply_community_letter_reads", { letter_id: i, reader_id: uid, read_at: agora() }); evento("read", i, l.subject); } return true; },
    v23_mark_global_announcement_read: ({ p_announcement_id: a }) => { if (!db.global_announcements.some(x => x.id === a && x.is_active)) negar("announcement_not_available"); if (!db.global_announcement_reads.some(r => r.announcement_id === a && r.user_id === uid)) ins("global_announcement_reads", { announcement_id: a, user_id: uid }); return true; },
    v27_letter_activity: ({ p_letter_id: i }) => { const l = db.community_letters.find(x => x.id === i && (x.sender_id === uid || x.recipient_id === uid)) || negar("letter_not_authorized"); return { read_at: db.looply_community_letter_reads.find(r => r.letter_id === i && r.reader_id === l.recipient_id)?.read_at || null, reaction: db.looply_letter_ui_state.find(s => s.letter_kind === "community" && s.letter_id === i && s.user_id === l.recipient_id)?.reaction || null }; },
    v29_create_scheduled_letter: p => { if (!(Date.parse(p.p_deliver_at) > Date.now())) erro("future_delivery_required"); const ja = db.scheduled_letters.find(s => s.sender_id === uid && s.request_id === p.p_request_id); return (ja || ins("scheduled_letters", { request_id: p.p_request_id, sender_id: uid, ...carta(p) })).id; },
    v29_update_scheduled_letter: p => { if (!(Date.parse(p.p_deliver_at) > Date.now())) erro("future_delivery_required"); const s = db.scheduled_letters.find(x => x.id === p.p_id && x.sender_id === uid && ["scheduled", "failed"].includes(x.status)); if (!s) return false; upd(s, { ...carta(p), status: "scheduled", updated_at: agora() }); return true; },
    v24_cancel_scheduled_letter: ({ p_id: i }) => { const s = db.scheduled_letters.find(x => x.id === i && x.sender_id === uid && ["scheduled", "failed"].includes(x.status)); if (!s) return false; upd(s, { status: "canceled", updated_at: agora() }); return true; },
    v26_hidden_sent_ids: () => db.looply_sent_letter_hidden.filter(h => h.sender_id === uid).map(h => ({ kind: h.letter_kind, id: h.letter_id })),
    v26_hide_sent_letter: ({ p_kind: k, p_id: i }) => { if (k === "scheduled") RPC.v24_cancel_scheduled_letter({ p_id: i }); else if (!db.community_letters.some(l => l.id === i && l.sender_id === uid)) negar("letter_not_found"); if (!db.looply_sent_letter_hidden.some(h => h.letter_id === i && h.sender_id === uid)) ins("looply_sent_letter_hidden", { sender_id: uid, letter_kind: k, letter_id: i, hidden_at: agora() }); return true; },
    v26_scheduled_recipient_inbox: () => recentes("scheduled_letters").filter(s => s.recipient_id === uid && s.status !== "canceled").map(s => ({ id: s.id, sender_id: s.sender_id, recipient_id: s.recipient_id, deliver_at: s.deliver_at, created_at: s.created_at, status: s.status, delivered_letter_id: s.delivered_letter_id })),
    v24_publish_shared_post: ({ p_post_id: i, p_visibility: v, p_recipient_ids: rs = [] }) => { const p = db.posts.find(x => x.id === i && x.author_id === uid && x.visibility === "private") || negar("Not the author of an unpublished share"); if (v === "selected") { if (!rs.length || rs.length > 20) erro("Select between 1 and 20 recipients"); rs.forEach(r => ins("post_recipients", { post_id: i, recipient_id: r })); } upd(p, { visibility: v, updated_at: agora() }); return i; },
    v25_ttt_state: ({ p_conversation_id: c }) => { if (!participa(c)) negar("Conversation unavailable"); const v = g => ["invited", "active"].includes(g.status) ? 1 : 0, g = db.looply_ttt_games.filter(x => x.conversation_id === c).sort((a, b) => v(b) - v(a) || ordem(b.updated_at, a.updated_at))[0]; return g ? verVelha(g) : null; },
    v25_ttt_invite: ({ p_conversation_id: c }) => { const sala = db.conversations.find(x => x.id === c && x.kind === "direct"); if (!sala || !participa(c)) negar("Direct conversation required"); const o = outros(c)[0]; let g = db.looply_ttt_games.find(x => x.conversation_id === c && ["invited", "active"].includes(x.status)); if (!g) { g = ins("looply_ttt_games", { conversation_id: c, x_player: uid, o_player: o, invited_by: uid, turn_player: Math.random() < .5 ? uid : o }); T.evento("velha", g); } return verVelha(g); },
    v25_ttt_accept: ({ p_game_id: i }) => { const g = velha(i); if (g.invited_by === uid) negar("Only invited player can accept"); if (g.status !== "invited" && g.status !== "active") erro("Invitation not active"); return mudaVelha(g, { status: "active" }); },
    v25_ttt_decline: ({ p_game_id: i }) => { const g = velha(i); if (g.status === "active") erro("Active games must finish on the board"); return g.status === "invited" ? mudaVelha(g, { status: "declined", turn_player: null }) : verVelha(g); },
    v25_ttt_move: ({ p_game_id: i, p_cell: n }) => { const g = velha(i); if (g.status !== "active") negar("Game unavailable"); if (g.turn_player !== uid) erro("Not your turn"); if (!(n >= 0 && n <= 8) || g.board[n]) erro("Invalid or occupied cell"); const b = [...g.board]; b[n] = uid === g.x_player ? "X" : "O"; const v = LINHAS.some(([x, y, z]) => b[x] && b[x] === b[y] && b[x] === b[z]), e = !v && b.every(Boolean); if (v || e) ins("chat_ttt_results", { game_id: g.id, conversation_id: g.conversation_id, x_player: g.x_player, o_player: g.o_player, winner_id: v ? uid : null, is_draw: e }); return mudaVelha(g, { board: b, status: v || e ? "finished" : "active", winner_id: v ? uid : null, is_draw: e, turn_player: v || e ? null : uid === g.x_player ? g.o_player : g.x_player }); },
    v25_ttt_rematch: ({ p_game_id: i }) => { const g = velha(i); if (g.status !== "finished") erro("Finish this game before a rematch"); const ja = db.looply_ttt_games.find(x => x.previous_game_id === i); if (ja) return verVelha(ja); const x = g.winner_id || g.o_player, n = ins("looply_ttt_games", { conversation_id: g.conversation_id, x_player: x, o_player: x === g.x_player ? g.o_player : g.x_player, invited_by: uid, turn_player: x, round: g.round + 1, previous_game_id: g.id }); T.evento("velha", n); return verVelha(n); },
    v26_gartic_action: gartic,
    v36_add_group_member: ({ p_conversation_id: c, p_user_id: u }) => { dono(c); if (!pessoa(u)) erro("profile_not_found"); if (!participa(c, u)) ins("conversation_participants", { conversation_id: c, user_id: u }); return true; },
    v36_remove_group_member: ({ p_conversation_id: c, p_user_id: u }) => { dono(c); if (u === uid) negar("group_admin_required"); del("conversation_participants", p => p.conversation_id === c && p.user_id === u); return true; },
    v37_chat_presence_heartbeat: () => { if (uid) trocar("chat_presence_sessions", { user_id: uid }, { last_seen_at: agora() }); return Boolean(uid); },
    v37_chat_presence_visible: ({ p_user_ids: us = [] }) => { T.evento("presenca", us); return db.chat_presence_sessions.filter(p => p.user_id !== uid && us.includes(p.user_id) && Date.now() - Date.parse(p.last_seen_at) < 85000); },
    v38_chat_poll_votes: ({ p_conversation_id: c, p_message_ids: ms = [] }) => participa(c) ? db.chat_poll_votes.filter(v => ms.includes(v.message_id)).map(({ message_id, user_id, option_index }) => ({ message_id, user_id, option_index })) : [],
    v38_vote_chat_poll: ({ p_message_id: m, p_option: o }) => { const x = db.chat_messages.find(y => y.id === m); if (!x || !participa(x.conversation_id) || !x.body.startsWith("📊 Enquete Looply/1\n")) return false; if (o === -1) { del("chat_poll_votes", v => v.message_id === m && v.user_id === uid); return true; } trocar("chat_poll_votes", { message_id: m, user_id: uid }, { option_index: o, created_at: agora() }); return true; },
    v39_schedule_chat_message: p => { const t = Date.parse(p.p_deliver_at), b = String(p.p_body || ""); if (!participa(p.p_conversation_id) || !b.trim() || !(t >= Date.now() + 59000) || t > Date.now() + 90 * DIA) return null; if (!db.chat_scheduled_messages.some(s => s.id === p.p_request_id)) ins("chat_scheduled_messages", { id: p.p_request_id, requester_id: uid, conversation_id: p.p_conversation_id, body: b, deliver_at: new Date(t).toISOString(), reply_to: p.p_reply_to || null }); return p.p_request_id; },
    v39_cancel_chat_schedule: ({ p_id: i }) => { const s = db.chat_scheduled_messages.find(x => x.id === i && x.requester_id === uid && ["scheduled", "failed"].includes(x.status)); if (!s) return false; upd(s, { status: "cancelled", updated_at: agora() }); return true; },
    v39_list_chat_schedules: ({ p_conversation_id: c }) => recentes("chat_scheduled_messages").filter(s => s.requester_id === uid && s.conversation_id === c).slice(0, 70).map(({ id, body, deliver_at, status, sent_message_id, created_at }) => ({ id, body, deliver_at, status, sent_message_id, created_at })),
    v3_call_signal_send: ({ p_conversation_id: c, p_kind: k, p_payload: p }) => { if (!participa(c)) negar("conversation_membership_required"); const s = sinal(c, uid, k, p), fio = FIO(s); T.transmitir(c, fio); T.evento("fio", { sala: c, fio, gravado: true }); return s.id; },
    v3_call_signal_list: ({ p_conversation_id: c, p_after: a = 0, p_from: f }) => { if (!participa(c)) negar("conversation_membership_required"); return db.sinais.filter(s => s.conversation_id === c && s.sender_id !== uid && s.expires_at > agora() && s.id > a && (!f || s.created_at >= f)).slice(0, 80).map(({ id, sender_id, kind, payload }) => ({ id, sender_id, kind, payload })); },
    v3_call_signal_inbox: ({ p_after: a = 0, p_from: f }) => db.sinais.filter(s => participa(s.conversation_id) && s.sender_id !== uid && s.expires_at > agora() && s.id > a && (!f || s.created_at >= f) && s.kind === "signal" && ["offer", "hangup", "decline", "failed"].includes(s.payload.type)).slice(0, 100).map(({ id, conversation_id, sender_id, kind, payload }) => ({ id, conversation_id, sender_id, kind, payload })),
    v3_list_my_conversations: () => recentes("conversations", "updated_at").filter(c => participa(c.id)).slice(0, 50).map(c => ({ conversation_id: c.id, kind: c.kind, subject: c.subject })),
    v3_save_self_profile: p => { const q = pessoa(uid) || negar(), nome = String(p.p_display_name || ""); if (!nome || nome.length > 80 || String(p.p_bio ?? "").length > 280) erro("Invalid profile fields"); if ((q.avatar_path || null) !== (p.p_previous_avatar || null)) erro("Profile changed or is not owned by caller", "40001"); upd(q, { display_name: nome, bio: p.p_bio || "", profile_visibility: p.p_profile_visibility, playlist_url: p.p_playlist_url || null, avatar_path: p.p_replace_avatar ? p.p_next_avatar : q.avatar_path, updated_at: agora() }); return [{ id: q.id, avatar_path: q.avatar_path, display_name: q.display_name, bio: q.bio, profile_visibility: q.profile_visibility, playlist_url: q.playlist_url }]; },
    v9_save_self_avatar: p => { const q = pessoa(uid) || negar(); if ((q.avatar_path || null) !== (p.p_previous_avatar || null)) erro("Avatar changed in another session", "40001"); upd(q, { avatar_path: p.p_next_avatar || null, updated_at: agora() }); return [{ id: q.id, avatar_path: q.avatar_path }]; },
    v41_chat_typing_update: ({ p_conversation_id: c, p_typing: t }) => { if (!participa(c)) return false; if (t) trocar("chat_typing_state", { conversation_id: c, user_id: uid }, { last_typed_at: agora() }); else del("chat_typing_state", x => x.conversation_id === c && x.user_id === uid); return true; },
    v41_chat_typing_visible: ({ p_conversation_id: c }) => participa(c) ? db.chat_typing_state.filter(x => x.conversation_id === c && x.user_id !== uid && Date.now() - Date.parse(x.last_typed_at) < 9000).map(({ user_id, last_typed_at }) => ({ user_id, last_typed_at })) : [],
    v41_hidden_chat_messages: ({ p_conversation_id: c }) => db.chat_message_hidden.filter(h => h.user_id === uid && h.conversation_id === c).map(h => ({ message_id: h.message_id })),
    v41_hide_chat_message: ({ p_message_id: i }) => { const m = db.chat_messages.find(x => x.id === i); if (!m || !participa(m.conversation_id)) return false; if (!db.chat_message_hidden.some(h => h.user_id === uid && h.message_id === i)) ins("chat_message_hidden", { user_id: uid, message_id: i, conversation_id: m.conversation_id, hidden_at: agora() }); return true; },
    v42_chat_message_flags: ({ p_conversation_id: c }) => db.chat_message_flags.filter(f => f.user_id === uid && f.conversation_id === c && (f.saved_at || f.pinned_at)).map(f => ({ message_id: f.message_id, saved: Boolean(f.saved_at), pinned: Boolean(f.pinned_at) })),
    v42_set_chat_message_flag: ({ p_message_id: i, p_flag: f, p_enabled: e }) => { const m = db.chat_messages.find(x => x.id === i); if (!m || !participa(m.conversation_id) || !["saved", "pinned"].includes(f)) return false; trocar("chat_message_flags", { user_id: uid, message_id: i }, { conversation_id: m.conversation_id, [f + "_at"]: e ? agora() : null }); const fixas = db.chat_message_flags.filter(x => x.user_id === uid && x.conversation_id === m.conversation_id && x.pinned_at).sort((a, b) => ordem(b.pinned_at, a.pinned_at)); fixas.slice(3).forEach(x => upd(x, { pinned_at: null })); return true; },
    v43_chat_block_states: ({ p_conversation_ids: cs = [] }) => db.conversations.filter(c => cs.includes(c.id) && c.kind !== "group" && participa(c.id)).map(c => { const os = outros(c.id); return { conversation_id: c.id, blocked_by_me: db.chat_user_blocks.some(b => b.user_id === uid && os.includes(b.blocked_user_id)), can_chat: !os.some(o => bloqueio(uid, o)) }; }),
    v43_set_chat_block: ({ p_target_user_id: a, p_block: b }) => { if (!pessoa(a) || a === uid) return false; del("chat_user_blocks", x => x.user_id === uid && x.blocked_user_id === a); if (b) ins("chat_user_blocks", { user_id: uid, blocked_user_id: a }); return true; },
    v44_chat_clear_history: ({ p_conversation_id: c }) => { if (!ESTADO(c, { cleared_before: agora(), unread_reminder: false })) return false; for (const n of db.chat_notifications) if (n.conversation_id === c && n.user_id === uid && !n.read_at) upd(n, { read_at: agora() }); return true; },
    v44_chat_hide_room: ({ p_conversation_id: c, p_hide: h }) => ESTADO(c, { hidden_at: h ? agora() : null }), v44_chat_mark_unread: ({ p_conversation_id: c, p_marked: m }) => ESTADO(c, { unread_reminder: Boolean(m) }),
    v44_chat_leave_group: ({ p_conversation_id: c }) => { const g = db.conversations.find(x => x.id === c && x.kind === "group"); if (!g || (g.created_by === uid && outros(c).length)) return false; return del("conversation_participants", p => p.conversation_id === c && p.user_id === uid).length > 0; },
    v44_chat_room_state: ({ p_conversation_ids: cs = [] }) => cs.filter(c => participa(c)).map(c => { const e = db.chat_ultra_member_state.find(x => x.user_id === uid && x.conversation_id === c); return { conversation_id: c, ttl_seconds: db.chat_ultra_room_expiry.find(x => x.conversation_id === c)?.ttl_seconds || 0, cleared_before: e?.cleared_before || null, hidden_at: e?.hidden_at || null, unread_reminder: Boolean(e?.unread_reminder) }; }),
    v44_chat_set_expiry: ({ p_conversation_id: c, p_ttl_seconds: s }) => { const g = db.conversations.find(x => x.id === c); if (!g || !participa(c) || ![0, 30, 86400, 604800, 7776000].includes(s) || (g.kind === "group" && g.created_by !== uid)) return false; trocar("chat_ultra_room_expiry", { conversation_id: c }, { ttl_seconds: s, updated_by: uid, updated_at: agora() }); return true; },
    v44_chat_transfer_group_owner: ({ p_conversation_id: c, p_target_user_id: a }) => { const g = db.conversations.find(x => x.id === c && x.kind === "group" && x.created_by === uid); if (!g || a === uid || !participa(c, a)) return false; upd(g, { created_by: a, updated_at: agora() }); return true; },
    v45_chat_read_drafts: () => db.chat_ultra_drafts.filter(d => d.user_id === uid && d.body).map(({ conversation_id, body, updated_at }) => ({ conversation_id, body, updated_at })), v45_chat_save_draft: ({ p_conversation_id: c, p_body: b }) => { if (!participa(c) || b == null || b.length > 12000) return false; trocar("chat_ultra_drafts", { user_id: uid, conversation_id: c }, { body: b, updated_at: agora() }); return true; },
    v46_chat_rename_group: ({ p_conversation_id: c, p_subject: s }) => { const g = db.conversations.find(x => x.id === c && x.kind === "group" && x.created_by === uid), t = String(s || "").trim(); if (!g || !t || t.length > 120) return false; upd(g, { subject: t, updated_at: agora() }); return true; },
    v4_create_conversation: p => conversar(p.p_kind, p.p_target_ids, p.p_subject, p.p_body),
    v4_create_selected_post: p => { const rs = p.p_recipient_ids || []; if (!String(p.p_body || "").trim()) erro("Invalid publication body"); if (!rs.length || rs.length > 20) erro("Choose 1-20 recipients"); const n = criar("posts", { author_id: uid, body: p.p_body, visibility: "selected", external_url: p.p_external_url || null }); rs.forEach(r => ins("post_recipients", { post_id: n.id, recipient_id: r })); return n.id; },
    v52_share_post: p => { if (!vePost(p.p_post_id)) negar("Publicação indisponível"); if (bloqueio(uid, p.p_target_id)) negar("Destinatário bloqueado"); const c = conversar("direct", [p.p_target_id]), t = String(p.p_message || "").trim(); criar("chat_messages", { conversation_id: c, sender_id: uid, body: (t ? t + "\n\n" : "") + T.raiz + "#/p/" + p.p_post_id }); return c; },
    v5_create_post: p => { if (!["public", "private"].includes(p.p_visibility)) erro("Invalid visibility"); return criar("posts", { author_id: uid, body: p.p_body, visibility: p.p_visibility, external_url: p.p_external_url || null }).id; },
    v5_create_story: p => { if (!["public", "private", "selected"].includes(p.p_visibility)) erro("Invalid visibility"); if (p.p_visibility === "selected" && !p.p_recipient_ids?.length) erro("Invalid story recipients"); const s = criar("stories", { author_id: uid, body: p.p_body, visibility: p.p_visibility }); if (p.p_visibility === "selected") p.p_recipient_ids.forEach(r => ins("story_recipients", { story_id: s.id, recipient_id: r })); return s.id; },
    v5_attach_post_media: p => { if (!db.posts.some(x => x.id === p.p_post_id && x.author_id === uid)) negar("Not authorized"); return ins("post_media", { post_id: p.p_post_id, storage_path: p.p_storage_path, kind: p.p_kind, mime_type: p.p_mime_type, byte_size: p.p_byte_size, alt_text: p.p_alt_text || "" }).id; },
    v5_attach_story_media: p => { if (!db.stories.some(x => x.id === p.p_story_id && x.author_id === uid)) negar("Not authorized"); return ins("story_media", { story_id: p.p_story_id, storage_path: p.p_storage_path, kind: p.p_kind, mime_type: p.p_mime_type, byte_size: p.p_byte_size }).id; },
    v5_add_story_mentions: ({ p_story_id: s, p_user_ids: us = [] }) => { if (!db.stories.some(x => x.id === s && x.author_id === uid)) negar("Not authorized to mention users on this story"); us.forEach(u => { const m = ins("story_mentions", { story_id: s, mentioned_user_id: u, mentioned_by: uid }); avisar(u, "story_mention", s, m.id, "mencionou você em um Why Now."); }); return us.length; },
    v6_update_own_music_dedication: ({ p_dedication_id: i, p_note: n }) => { const d = db.music_dedications.find(x => x.id === i && x.sender_id === uid) || negar("Dedication not found or edit denied"); if (n == null || n.length > 1000) erro("Invalid dedication note"); upd(d, { dedication_note: n }); return [{ id: i, dedication_note: n }]; },
    v7_delete_own_music_dedication: ({ p_dedication_id: i }) => { if (!del("music_dedications", x => x.id === i && x.sender_id === uid).length) negar("Only the sender can delete this dedication"); return [{ id: i }]; },
    v23_fcm_pending_incoming_offer: () => null,
    v12_admin_action: acaoAdm, v12_admin_read: ({ p_resource: r, p_id: i, p_offset: o = 0 }) => { sóAdm(); const nome = LER[r] === 1 ? r : LER[r] || erro("unsupported_admin_resource"); const linhas = recentes(nome, r === "conversations" ? "updated_at" : r === "archived_cards" ? "imported_at" : "created_at").filter(l => !i || l.id === i).slice(o, o + 100).map(l => enriquecer(r, l)); registrar("read", r, i, { rowCount: linhas.length }); return { data: linhas, requestId: uuid() }; },
    v12_admin_finish_signup: p => { sóAdm(); const u = conta(p.p_neon_user_id), nome = String(p.p_username || "").toLowerCase(); if (!u || pessoa(u.id) || db.profiles.some(x => x.username === nome)) erro("new_auth_user_unavailable_or_already_linked"); upd(u, { emailVerified: true }); ins("profiles", { id: u.id, username: nome, display_name: p.p_display_name, playlist_url: p.p_playlist_url || null }); registrar("user_create_with_password", "profiles", u.id); return { username: nome, userId: u.id, created: true }; },
    v53_admin_account_action: acaoConta, v47_admin_extended_action: acaoExtra, v48_admin_final_actions: acaoFinal, v48_admin_groups_calls: acaoFinal, v26_admin_panel_action: acaoPainel,
    v26_admin_safe_query: ({ p_resource: r, p_offset: o = 0 }) => { sóAdm(); const [n, k] = { profiles: ["profiles", ["id", "username", "display_name", "created_at"]], community_letters: ["community_letters", ["id", "sender_id", "recipient_id", "subject", "created_at"]], audit: ["looply_admin_audit_events", ["id", "actor_id", "action", "resource_type", "created_at"]] }[r] || erro("resource_not_allowlisted"); const d = lista(n, k, o).slice(0, 100); return { data: d, next_offset: o + d.length }; },
    v47_admin_export: ({ p_resource: r, p_format: f = "json", p_offset: o = 0 }) => { sóAdm(); const [n, k] = { profiles: ["profiles", ["id", "username", "display_name", "created_at"]], audit: ["looply_admin_audit_events", ["id", "actor_id", "action", "resource_type", "created_at"]], reports: ["chat_conversation_reports", ["id", "conversation_id", "reporter_id", "resolution", "created_at"]] }[r] || negar("export_resource_not_allowed"); const d = lista(n, k, o); registrar("admin_export", r); return { content: f === "csv" ? [k.join(","), ...d.map(l => k.map(c => `"${String(l[c] ?? "").replaceAll('"', '""')}"`).join(","))].join("\n") : JSON.stringify(d, null, 2), format: f, resource: r, count: d.length, next_offset: o + d.length }; }
  };
  // ---------- @ trocável a cada 14 dias e convites ----------
  const ESPERA = 14 * DIA, NOME = /^[a-z0-9_]{3,20}$/, letras = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const limparNome = v => String(v || "").trim().toLowerCase().replace(/^@/, ""), ocupado = (n, menos) => db.profiles.some(p => p.username === n && p.id !== menos) || db.username_history.some(h => h.username === n && h.user_id !== menos && Date.now() - Date.parse(h.changed_at) < ESPERA);
  const sorteia = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => letras[b % letras.length]).join("");
  const sugerir = nome => { const base = (String(nome).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/\s+/)[0] || "").replace(/[^a-z0-9]/g, "").slice(0, 14).padEnd(3, "0"); let n = base; for (let i = 2; ocupado(n); i++) n = base + i; return n; };
  // O código carrega quem convidou, então o link também abre em um aparelho que nunca entrou aqui.
  const lerConvite = codigo => { const c = String(codigo || "").trim(), i = db.looply_member_invites.find(x => x.code.toLowerCase() === c.toLowerCase()); if (i) return i.revoked_at || i.uses >= i.max_uses ? null : i; const m = /^([a-z0-9_]{3,20})-[A-Z2-9]{4}$/i.exec(c), q = m && db.profiles.find(p => p.username === m[1].toLowerCase()); return q ? { id: null, code: c, inviter_id: q.id, name: "", uses: 0, max_uses: 20 } : null; };
  const nascer = (username, senha, nome, convidou) => { const novo = uuid(); ins("usuarios", { id: novo, email: username + "@loooply.app", senha, name: nome, role: "user", banned: false, emailVerified: true, createdAt: agora() }); ins("profiles", { id: novo, username, display_name: nome, theme: "tinta", username_changed_at: null });
    if (convidou) { ins("follows", { follower_id: novo, following_id: convidou }); ins("follows", { follower_id: convidou, following_id: novo }); const c = ins("conversations", { kind: "direct", created_by: novo, direct_key: [novo, convidou].sort().join(":") }); for (const u of [novo, convidou]) ins("conversation_participants", { conversation_id: c.id, user_id: u }); avisar(convidou, "invite_joined", novo, novo, "entrou no Looply pelo seu convite.", novo); T.evento("chegou", { novo, convidou, sala: c.id }); } return novo; };
  Object.assign(RPC, {
    v60_username_state: () => { const p = pessoa(uid), livre = p.username_changed_at ? Date.parse(p.username_changed_at) + ESPERA : 0; return { username: p.username, can_change: livre <= Date.now(), next_at: livre > Date.now() ? new Date(livre).toISOString() : null }; },
    v60_username_available: ({ p_username }) => { const n = limparNome(p_username); return NOME.test(n) && !n.startsWith("deleted_") && !ocupado(n, uid); },
    v60_change_username: ({ p_username }) => { const n = limparNome(p_username), p = pessoa(uid) || negar(); if (!NOME.test(n) || n.startsWith("deleted_")) erro("username_invalid"); if (n === p.username) return { username: n }; if (p.username_changed_at && Date.now() - Date.parse(p.username_changed_at) < ESPERA) erro("username_locked"); if (ocupado(n, uid)) erro("username_taken", "23505"); ins("username_history", { user_id: uid, username: p.username, changed_at: agora() }); upd(conta(uid), { email: n + "@loooply.app" }); upd(p, { username: n, username_changed_at: agora(), updated_at: agora() }); return { username: n, next_at: new Date(Date.now() + ESPERA).toISOString() }; },
    v60_invites_state: () => ({ allowed: admin() || db.app_settings[0].member_invites !== false, admin_id: db.profiles.find(p => admin(p.id))?.id || null }),
    v60_invite_create: ({ p_name = "" }) => { if (!admin() && db.app_settings[0].member_invites === false) negar("invites_disabled"); return ins("looply_member_invites", { id: uuid(), created_at: agora(), code: pessoa(uid).username + "-" + sorteia(4), inviter_id: uid, name: String(p_name).trim().slice(0, 60), uses: 0, max_uses: 20, revoked_at: null }); },
    v60_my_invites: () => recentes("looply_member_invites").filter(i => i.inviter_id === uid && !i.revoked_at), v60_invite_revoke: ({ p_id }) => { const i = db.looply_member_invites.find(x => x.id === p_id && (x.inviter_id === uid || admin())) || negar(); upd(i, { revoked_at: agora() }); return true; },
    v60_invite_info: ({ p_code }) => { const i = lerConvite(p_code) || erro("invite_invalid"), q = pessoa(i.inviter_id); return { code: i.code, name: i.name, suggestion: i.name ? sugerir(i.name) : "", inviter: { id: q.id, username: q.username, display_name: q.display_name, avatar_path: q.avatar_path } }; },
    v60_signup: ({ p_code, p_username, p_password, p_name }) => { const i = lerConvite(p_code) || erro("invite_invalid"), n = limparNome(p_username), nome = String(p_name || "").trim().slice(0, 60); if (!nome) erro("name_required"); if (!NOME.test(n)) erro("username_invalid"); if (ocupado(n)) erro("username_taken", "23505"); if (String(p_password || "").length < 6) erro("password_short"); const novo = nascer(n, p_password, nome, i.inviter_id), g = db.looply_member_invites.find(x => x.id === i.id); if (g) upd(g, { uses: g.uses + 1 }); return { user_id: novo, username: n }; },
    v60_admin_quick_user: ({ p_name, p_username, p_password }) => { sóAdm(); const nome = String(p_name || "").trim().slice(0, 60) || erro("name_required"), n = limparNome(p_username) || sugerir(nome); if (!NOME.test(n)) erro("username_invalid"); if (ocupado(n)) erro("username_taken", "23505"); const senha = p_password || sugerir(nome).slice(0, 8) + "-" + sorteia(4).toLowerCase(), novo = nascer(n, senha, nome, uid); registrar("user_create_quick", "profiles", novo); return { user_id: novo, username: n, password: senha, name: nome }; },
    v60_admin_invites: () => { sóAdm(); return recentes("looply_member_invites").map(i => ({ ...i, inviter: pessoa(i.inviter_id) })); }
  });
  RPC.v24_create_scheduled_letter = RPC.v29_create_scheduled_letter; RPC.v24_update_scheduled_letter = RPC.v29_update_scheduled_letter;
  const dono = c => { if (!db.conversations.some(x => x.id === c && x.kind === "group" && x.created_by === uid)) negar("group_admin_required"); };
  const carta = p => ({ recipient_id: p.p_recipient_id, subject: p.p_subject, body: p.p_body, is_protected: Boolean(p.p_is_protected), password_salt: p.p_password_salt, password_iv: p.p_password_iv, password_ciphertext: p.p_password_ciphertext, password_hint: p.p_password_hint, deliver_at: new Date(p.p_deliver_at).toISOString(), seal: p.p_seal || null, model_style: p.p_model_style || {}, attachments: p.p_attachments || [] });
  const chamar = (nome, args) => { if (!Object.hasOwn(RPC, nome)) { T.faltas.push("rpc " + nome); erro("Could not find the function " + nome, "PGRST202"); } if (!uid && !["looply_maintenance_status", "v48_record_failed_login", "v47_feature_enabled", "v3_self_is_admin", "v54_self_account_access", "looply_maintenance_admin_bypass", "v60_invite_info", "v60_signup", "v60_username_available"].includes(nome)) erro("JWT required", "PGRST301"); return RPC[nome](args); };
  T.rpc = (nome, args) => { carregar(); return T.como(T.eu()?.id || null, () => chamar(nome, args)); };
  T.rpcComo = (quem, nome, args) => { carregar(); return T.como(quem, () => chamar(nome, args)); };

  // ---------- arquivos ----------
  const midia = modo => new Promise((ok, falha) => { const r = indexedDB.open("midia", 1); r.onupgradeneeded = () => r.result.createObjectStore("arquivos"); r.onsuccess = () => { const t = r.result.transaction("arquivos", modo); t.oncomplete = () => r.result.close(); ok(t.objectStore("arquivos")); }; r.onerror = () => falha(r.error); });
  const pedir = r => new Promise((ok, falha) => { r.onsuccess = () => ok(r.result); r.onerror = () => falha(r.error); });
  function limparMidia() { midia("readwrite").then(s => s.clear()).catch(() => {}); }
  const guardarArquivo = async (chave, corpo, tipo) => { const blob = new Blob([await new Response(corpo).arrayBuffer()], { type: tipo }); await pedir((await midia("readwrite")).put(blob, chave)); return blob.size; };
  const trabalhador = async () => { const sw = navigator.serviceWorker; if (!sw) return; if (sw.controller) return; await Promise.race([new Promise(ok => sw.addEventListener("controllerchange", ok, { once: true })), new Promise(ok => setTimeout(ok, 4000))]); };
  const endereco = async (balde, caminho, mini) => { if (T.midiaFixa[caminho]) return new URL(mini ? T.midiaFixa[caminho].replace(/^Stickers\/(?!mini\/)/, "Stickers/mini/") : T.midiaFixa[caminho], T.raiz).href; await trabalhador(); return T.raiz + "__midia/" + [balde, ...caminho.split("/")].map(encodeURIComponent).join("/"); };
  T.semente(); // preenche a lista de mídias que já vêm com o site

  // ---------- pedidos de rede ----------
  const json = (v, status = 200, extra = {}) => new Response(status === 204 ? null : JSON.stringify(v ?? null), { status, headers: { "content-type": "application/json", ...extra } });
  const tamanho = blob => blob?.size ?? 0;
  async function atender(url, metodo, cabecalhos, corpo, sinalAborto) {
    const caminho = url.pathname; carregar(); if (T.antesDaPagina) await T.antesDaPagina;
    const quem = doToken((cabecalhos.get("authorization") || "").replace(/^Bearer\s+/i, ""));
    const lerJson = async () => { const t = await new Response(corpo).text(); return t ? JSON.parse(t) : {}; };
    if (url.hostname.endsWith("supabase.co")) return json({ message: "indisponível no ambiente de teste" }, 503);
    const rest = caminho.split("/rest/v1/")[1];
    if (rest !== undefined) {
      const dados = ["POST", "PATCH"].includes(metodo) ? await lerJson() : null; carregar();
      try {
        if (rest.startsWith("rpc/")) return json(T.como(quem, () => chamar(rest.slice(4), dados)));
        const r = T.como(quem, () => tabelaRest(rest, metodo, url.searchParams, dados, cabecalhos.get("prefer") || "")), n = r.linhas.length;
        return metodo === "HEAD" ? new Response(null, { status: 200, headers: { "content-range": `*/${r.total}` } }) : json(r.linhas, r.status || 200, { "content-range": `${n ? (r.de || 0) + "-" + ((r.de || 0) + n - 1) : "*"}/${r.total ?? n}` });
      } catch (e) { if (!e.code) { console.error("Teste: falha no servidor simulado", rest, e); T.faltas.push(rest + ": " + e.message); } gravar(); return json({ message: e.message, code: e.code || "XX000" }, STATUS[e.code] || (e.code === "PGRST202" ? 404 : 400)); }
    }
    if (caminho.startsWith("/__envio/")) { await guardarArquivo(decodeURIComponent(caminho.slice(9)), corpo, cabecalhos.get("content-type") || ""); return json({ ok: true }); }
    if (caminho.startsWith("/storage/")) {
      if (!quem && !(caminho === "/storage/sign" && cabecalhos.get("x-looply-bucket") === "looply-avatars")) return json({ error: "unauthorized" }, 401);
      const balde = cabecalhos.get("x-looply-bucket"), arq = cabecalhos.get("x-looply-path"), chave = balde + "/" + arq;
      switch (caminho.slice(9)) {
        case "upload-url": return json({ uploadUrl: url.origin + "/__envio/" + encodeURIComponent(chave), path: arq });
        case "upload": await guardarArquivo(chave, corpo, cabecalhos.get("content-type") || ""); return json({ path: arq });
        case "sign": return json({ signedUrl: await endereco(balde, arq, (await lerJson().catch(() => ({}))).variant === "mini") });
        case "read": { if (T.midiaFixa[arq]) return fetchReal(new URL(T.midiaFixa[arq], T.raiz).href); const b = await pedir((await midia("readonly")).get(chave)); return b ? new Response(b, { headers: { "content-type": b.type } }) : json({ error: "not_found" }, 404); }
        case "remove": await pedir((await midia("readwrite")).delete(chave)); return json({ removed: true });
        case "verify": { const b = await pedir((await midia("readonly")).get(chave)); return json({ exists: Boolean(b), byteSize: b ? tamanho(b) : null }); }
      }
    }
    if (caminho === "/api/realtime-ticket") return json({ ticket: [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, "0")).join("") });
    if (/playlist$/.test(caminho)) return json({ items: T.musicas.map(([videoId, title, channel], position) => ({ videoId, title, channel, position })), nextPageToken: "" });
    if (/search$/.test(caminho)) { const q = url.searchParams.get("q") || ""; return json(caminho.startsWith("/spotify") ? { items: T.spotify(q), tracks: T.spotify(q) } : await T.buscaMusica(q, sinalAborto)); }
    if (/\/(call-ring|chat-notify|activity-drain|health)$/.test(caminho)) return json({ ok: true, sent: 0 });
    T.faltas.push(metodo + " " + url.href); return json({ error: "not_available_in_test" }, 404);
  }
  T.musicas = [["aqz-KE-bpKQ", "Big Buck Bunny", "Blender"], ["jNQXAC9IVRw", "Me at the zoo", "jawed"], ["M7lc1UVf-VE", "Demonstração do player", "Google Developers"]];
  T.spotify = q => [["4uLU6hMCjMI75M1A2tKUQC", "Never Gonna Give You Up", "Rick Astley"], ["7qiZfU4dY1lWllzX7mPBI3", "Shape of You", "Ed Sheeran"], ["0VjIjW4GlUZAMYd2vXMi3b", "Blinding Lights", "The Weeknd"]].map(([i, title, artist]) => ({ provider: "spotify", id: i, title, artist, url: "https://open.spotify.com/track/" + i, artwork: "", album: "", durationSec: 200 })).sort((a, b) => (normal(b.title + b.artist).includes(normal(q)) ? 1 : 0) - (normal(a.title + a.artist).includes(normal(q)) ? 1 : 0));
  // Busca pública e gratuita da Apple (não usa nenhuma conta ou chave).
  T.buscaMusica = async (q, signal) => { let itens = []; try { const r = await fetchReal("https://itunes.apple.com/search?country=br&media=music&entity=song&limit=20&term=" + encodeURIComponent(q), { signal }); itens = (await r.json()).results.filter(x => x.kind === "song").map(x => ({ provider: "apple", id: String(x.trackId), title: x.trackName, artist: x.artistName, url: x.trackViewUrl, artwork: x.artworkUrl100, previewUrl: x.previewUrl, album: x.collectionName, durationSec: Math.round((x.trackTimeMillis || 0) / 1000) })); } catch (e) { if (signal?.aborted) throw e; } return { providers: [{ provider: "apple", status: itens.length ? "ok" : "unavailable", count: itens.length }], items: itens }; };
  window.fetch = async (pedido, opcoes = {}) => {
    const r = pedido instanceof Request ? pedido : null, url = new URL(r ? r.url : String(pedido), location.href);
    if (!FALSO.test(url.hostname)) return fetchReal(pedido, opcoes);
    if (url.hostname.startsWith("looply-playlist-index.")) return fetchReal(url.href, { credentials: "omit" }); // índice público: só lê a playlist no YouTube, sem conta e sem dados do Looply
    if (opcoes.signal?.aborted) throw new DOMException("Aborted", "AbortError");
    return atender(url, (opcoes.method || r?.method || "GET").toUpperCase(), new Headers(opcoes.headers || r?.headers), opcoes.body ?? (r && !["GET", "HEAD"].includes(r.method) ? await r.blob() : null), opcoes.signal);
  };

  // ---------- acontecimentos e tarefas com hora ----------
  const ouvintes = {}; T.quando = (nome, fazer) => (ouvintes[nome] ||= []).push(fazer);
  T.evento = (nome, dado) => { for (const f of ouvintes[nome] || []) setTimeout(() => { try { f(dado); } catch (e) { console.warn("Teste: contato automático", nome, e?.message); } }, 0); };
  T.agendar = (segundos, tipo, dado) => { carregar(); (banco.tarefas ||= []).push({ em: Date.now() + segundos * 1000, tipo, dado }); suja = true; gravar(); };
  T.tarefas = {};
  const passo = () => {
    vivo(); const d = carregar(), t = Date.now(), vencidas = (d.tarefas || []).filter(x => x.em <= t);
    if (vencidas.length) { d.tarefas = d.tarefas.filter(x => x.em > t); suja = true; gravar(); for (const x of vencidas) try { Promise.resolve(T.tarefas[x.tipo]?.(x.dado)).catch(e => console.warn("Teste: tarefa", x.tipo, e?.message)); } catch (e) { console.warn("Teste: tarefa", x.tipo, e?.message); } }
    for (const s of d.scheduled_letters || []) if (s.status === "scheduled" && Date.parse(s.deliver_at) <= t) T.como(s.sender_id, () => { const c = criar("community_letters", { sender_id: s.sender_id, recipient_id: s.recipient_id, subject: s.subject, body: s.body, is_protected: s.is_protected, password_salt: s.password_salt, password_iv: s.password_iv, password_ciphertext: s.password_ciphertext, password_hint: s.password_hint, scheduled_letter_id: s.id, model_style: s.model_style || {}, attachments: s.attachments || [] }); upd(s, { status: "delivered", delivered_at: agora(), delivered_letter_id: c.id }); ins("scheduled_letter_delivery_events", { id: banco.seq++, scheduled_letter_id: s.id, status: "delivered", created_at: agora() }); });
    for (const s of d.chat_scheduled_messages || []) if (s.status === "scheduled" && Date.parse(s.deliver_at) <= t) T.como(s.requester_id, () => { const m = criar("chat_messages", { conversation_id: s.conversation_id, sender_id: s.requester_id, body: s.body, reply_to: s.reply_to }); upd(s, { status: "sent", sent_at: agora(), sent_message_id: m.id }); });
  };
  const rodar = () => navigator.locks?.request ? navigator.locks.request("teste-looply-tarefas", { ifAvailable: true }, l => { if (l) passo(); }) : passo();
  // Nada fica salvo: abrir o site sem nenhuma aba ativa volta ao estado inicial.
  if ((abaNova && !Object.keys(abas()).some(k => Date.now() - abas()[k].t < 43200000)) || Date.now() - (carregar()?.criadoEm || 0) > 3 * DIA) { T.apagarAba("sessao"); T.zerar(); }
  // Reabrir o aplicativo continua na mesma conta, se nenhuma outra aba a estiver usando.
  if (!T.lerAba("sessao") && !new URLSearchParams(location.search).has("nova")) { const u = T.ler("ultima"), q = u && doToken(u); if (q && !Object.entries(abas()).some(([k, v]) => k !== aba && v.uid && Date.now() - v.t < 4000)) T.guardarAba("sessao", u); }
  vivo(); setInterval(rodar, 700);
  T.pronto = true;
})();
