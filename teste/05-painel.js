/* AMBIENTE DE TESTE — botão "Teste": trocar de conta, simular e recomeçar. */
(() => {
  "use strict";
  const T = window.LooplyTeste;
  if (T.lerAba("semBotao") || window.top !== window) return;
  const montar = () => {
    const casa = document.createElement("looply-teste"), s = casa.attachShadow({ mode: "open" }), login = /\/login\.html$/.test(location.pathname);
    s.innerHTML = `<style>
      :host{all:initial;position:fixed;inset:0;z-index:2147483000;pointer-events:none;font-family:system-ui,-apple-system,sans-serif;color:#1d1a26}
      *{box-sizing:border-box;font-family:inherit}button,a{font:inherit;color:inherit;cursor:pointer}
      .aba{pointer-events:auto;position:absolute;left:0;top:38%;padding:12px 3px 12px 2px;border:0;border-radius:0 10px 10px 0;background:#1d1a26;color:#fff;font-size:12px;font-weight:650;writing-mode:vertical-rl;opacity:.72}
      .fundo{pointer-events:auto;position:absolute;inset:0;background:#0007;display:flex;align-items:flex-end;justify-content:center}.fundo[hidden]{display:none}
      .folha{width:100%;max-width:460px;max-height:86%;overflow:auto;background:#fff;border-radius:22px 22px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom))}
      h2{margin:0 0 4px;font-size:20px}p{margin:0 0 14px;font-size:14px;line-height:1.45;color:#5b5568}h3{margin:18px 0 8px;font-size:14px;color:#5b5568;font-weight:600}
      .conta{display:flex;align-items:center;gap:12px;width:100%;min-height:54px;padding:7px 10px;border:0;border-radius:14px;background:#f4f2f8;margin-bottom:7px;text-align:left}.conta[aria-current=true]{background:#e4dcf8}
      .conta img{width:40px;height:40px;border-radius:50%}.conta b{display:block;font-size:15px}.conta small{font-size:13px;color:#5b5568}
      .acoes{display:grid;grid-template-columns:1fr 1fr;gap:8px}.acao{display:flex;align-items:center;justify-content:center;min-height:48px;padding:8px 10px;border:1px solid #d9d4e5;border-radius:14px;background:#fff;font-size:14px;text-align:center;text-decoration:none;line-height:1.25}
      .perigo{color:#a3153c;border-color:#e8bfcb}.fechar{width:100%;margin-top:14px;min-height:48px;border:0;border-radius:14px;background:#1d1a26;color:#fff;font-size:15px}
      button:focus-visible,a:focus-visible{outline:3px solid #7b5cd6;outline-offset:2px}
    </style><button class="aba" type="button" aria-haspopup="dialog">Teste</button>
    <div class="fundo" hidden><section class="folha" role="dialog" aria-modal="true" aria-label="Painel de teste"><h2>Looply de teste</h2>
      <p data-aviso role="status">Tudo aqui é fictício e fica só neste navegador. Nada chega ao Looply oficial.</p>
      <h3>${login ? "Toque para entrar com uma conta" : "Toque para trocar de conta"}</h3><div data-contas></div>
      <h3>Simular</h3><div class="acoes"><button class="acao" data-f="mensagem">Receber mensagem</button><button class="acao" data-f="audio">Receber ligação de voz</button><button class="acao" data-f="video">Receber ligação de vídeo</button><a class="acao" target="_blank" rel="noopener" href="${T.raiz}login.html">Outra conta em nova aba</a></div>
      <h3>Ambiente</h3><div class="acoes"><button class="acao perigo" data-f="zerar">Apagar tudo e recomeçar</button><button class="acao" data-f="esconder">Esconder este botão</button></div>
      <button class="fechar" type="button">Fechar</button></section></div>`;
    const $ = q => s.querySelector(q), fundo = $(".fundo"), aviso = $("[data-aviso]");
    const contas = () => { const eu = T.eu()?.id; $("[data-contas]").replaceChildren(...T.contas.map((c, i) => { const b = document.createElement("button"); b.className = "conta"; b.type = "button"; b.setAttribute("aria-current", String(c.id === eu)); b.innerHTML = `<img alt="" src="${T.raiz}teste/midia/rosto-${i + 1}.png"><span><b></b><small></small></span>`; b.querySelector("b").textContent = c.nome; b.querySelector("small").textContent = `${c.usuario} · senha ${c.senha}`; b.onclick = () => entrar(c); return b; })); };
    const entrar = c => { const u = T.db().usuarios.find(x => x.id === c.id); if (!u) { aviso.textContent = "Esta conta foi excluída no teste. Use “Apagar tudo e recomeçar” para trazê-la de volta."; return; } if (u.banned) { aviso.textContent = "Esta conta está suspensa no teste. Entre como peixinho para liberar o acesso."; return; } T.entrar(c.id); location.href = T.raiz + "home.html"; };
    const abrir = v => { fundo.hidden = !v; if (v) { contas(); $(".fechar").focus({ preventScroll: true }); } else $(".aba").focus({ preventScroll: true }); };
    $(".aba").onclick = () => abrir(true); $(".fechar").onclick = () => abrir(false); fundo.onclick = e => { if (e.target === fundo) abrir(false); }; s.addEventListener("keydown", e => { if (e.key === "Escape") abrir(false); });
    s.addEventListener("click", async e => { const f = e.target.closest("[data-f]")?.dataset.f; if (!f) return;
      if (f === "zerar") { T.sair(); T.zerar(); location.href = T.raiz + "login.html"; return; } if (f === "esconder") { T.guardarAba("semBotao", "1"); casa.remove(); return; }
      let r = ""; try { r = f === "mensagem" ? T.receberMensagem() : await T.receberLigacao(f); } catch (x) { r = "Este navegador não permitiu a simulação."; } if (r) aviso.textContent = r; else abrir(false); });
    document.documentElement.append(casa);
    if (login && document.querySelector(".login-card")) { // contas à vista na própria tela de entrada
      const d = document.createElement("details"); d.open = true; d.style.cssText = "margin-top:18px;font-size:14px;line-height:1.5;text-align:left"; d.innerHTML = '<summary style="font-weight:650;min-height:44px;display:flex;align-items:center;cursor:pointer">Contas de teste (toque para preencher)</summary>';
      for (const c of T.contas) { const b = document.createElement("button"); b.type = "button"; b.style.cssText = "display:flex;justify-content:space-between;gap:10px;width:100%;min-height:44px;align-items:center;padding:6px 10px;margin-bottom:6px;border:1px solid currentColor;border-radius:12px;background:transparent;color:inherit;font:inherit;cursor:pointer"; b.append(Object.assign(document.createElement("strong"), { textContent: c.usuario }), Object.assign(document.createElement("span"), { textContent: c.senha })); b.onclick = () => { document.getElementById("username").value = c.usuario; document.getElementById("password").value = c.senha; document.getElementById("loginButton").focus(); }; d.append(b); }
      document.querySelector(".login-footer").before(d); }
  };
  document.body ? montar() : document.addEventListener("DOMContentLoaded", montar);
})();
