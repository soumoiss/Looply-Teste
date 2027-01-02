// AMBIENTE DE TESTE: substitui a biblioteca do Neon. Nada sai deste navegador.
const T = window.LooplyTeste;
export const SupabaseAuthAdapter = () => ({});
export function createClient() {
  const rpc = async (name, args) => {
    try { return { data: T.rpc(name, args || {}), error: null }; }
    catch (e) { return { data: null, error: { message: e.message, code: e.code || "" } }; }
  };
  return { auth: T.auth, rpc,
    from: table => ({ select: () => ({ order: () => ({ limit: async () => ({ data: T.db()[table] || [], error: null }) }) }) }) };
}
