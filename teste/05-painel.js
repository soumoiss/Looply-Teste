/* Ambiente de teste: gestos de simulação. O painel aparece em Ajustes e na tela de entrada. */
(() => {
  "use strict";
  const T = window.LooplyTeste;
  T.trocarConta = id => { const u = T.db().usuarios.find(x => x.id === id); if (!u || u.banned) return false; T.entrar(id); return true; };
  T.recomecar = () => { T.sair(); T.apagar("ultima"); T.zerar(); };
})();
