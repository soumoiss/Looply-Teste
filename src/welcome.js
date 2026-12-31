export function welcomeGreeting(username) {
  const normalized = String(username || "").normalize("NFKC").trim().toLocaleLowerCase("pt-BR");
  return ["luna", "sofia", "bia"].includes(normalized) ? "Bem-vinda" : "Bem-vindo";
}
