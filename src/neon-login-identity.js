// Usuário fictício -> e-mail fictício. A lista está em teste/02-dados.js.
export const accounts=Object.freeze({
  // Ambiente de teste: todas as contas são fictícias (usuario@loooply.app).
});
export function emailOf(value){
  const identity=String(value??"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/^@/,"");
  if(accounts[identity])return accounts[identity];
  if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identity))return identity;
  return /^[a-z0-9_]{3,30}$/.test(identity)?identity+"@loooply.app":null;
}
