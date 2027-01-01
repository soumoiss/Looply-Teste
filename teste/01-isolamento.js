/* AMBIENTE DE TESTE — roda antes de qualquer outro código.
 * O site de teste pode dividir o mesmo endereço-base com o Looply oficial.
 * Aqui tudo o que o navegador guarda ganha o prefixo "teste:", para um nunca
 * ler, trocar ou apagar algo do outro. */
(() => {
  "use strict";
  const T = window.LooplyTeste = { pronto: false, faltas: [], apk: "https://github.com/soumoiss/Looply-Teste/releases/download/apk/Looply-Teste.apk" };
  const P = "teste:", S = Storage.prototype, native = {};
  for (const name of ["getItem","setItem","removeItem","key","clear"]) native[name] = S[name];
  const size = Object.getOwnPropertyDescriptor(S, "length").get;
  const keys = store => {
    const out = [];
    for (let i = 0, n = size.call(store); i < n; i++) {
      const k = native.key.call(store, i);
      if (k && k.startsWith(P) && !k.startsWith(P + "_")) out.push(k.slice(P.length));
    }
    return out;
  };
  S.getItem = function (k) { return native.getItem.call(this, P + k); };
  S.setItem = function (k, v) { native.setItem.call(this, P + k, v); };
  S.removeItem = function (k) { native.removeItem.call(this, P + k); };
  S.key = function (i) { return keys(this)[i] ?? null; };
  S.clear = function () { for (const k of keys(this)) native.removeItem.call(this, P + k); };
  Object.defineProperty(S, "length", { configurable: true, get() { return keys(this).length; } });
  // Área reservada ao próprio simulador ("teste:_..."), invisível para o app.
  T.guardar = (k, v) => native.setItem.call(localStorage, P + "_" + k, v);
  T.ler = k => native.getItem.call(localStorage, P + "_" + k);
  T.apagar = k => native.removeItem.call(localStorage, P + "_" + k);
  T.guardarAba = (k, v) => native.setItem.call(sessionStorage, P + "_" + k, v);
  T.lerAba = k => native.getItem.call(sessionStorage, P + "_" + k);
  T.apagarAba = k => native.removeItem.call(sessionStorage, P + "_" + k);

  if (window.BroadcastChannel) {
    const Native = window.BroadcastChannel;
    window.BroadcastChannel = class extends Native { constructor(name) { super(P + name); } };
  }
  if (window.indexedDB) {
    const F = IDBFactory.prototype, open = F.open, del = F.deleteDatabase;
    F.open = function (name, ...rest) { return open.call(this, P + name, ...rest); };
    F.deleteDatabase = function (name) { return del.call(this, P + name); };
  }
  // Pasta do site (funciona em /Looply-Teste/ e em qualquer outro endereço).
  T.raiz = new URL("..", document.currentScript.src).href;
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register(T.raiz + "sw.js", { scope: T.raiz, updateViaCache: "none" })
      .then(r => { T.sw = r; }).catch(() => {});
  }
  window.LOOPLY_CONFIG = Object.freeze({ rtcIceServers: [] });
})();
