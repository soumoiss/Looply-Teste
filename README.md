# Looply de teste

Cópia do Looply para experimentar aparência, temas, letras, chat, ligações e jogos antes de levar qualquer mudança ao site oficial.

Site: https://soumoiss.github.io/Looply-Teste/

## Contas (todas fictícias)

| Usuário | Senha | Quem é |
| --- | --- | --- |
| `peixinho` | `peixe-teste-1` | Administrador |
| `luna` | `luna-teste-2` | Usuária |
| `davi` | `davi-teste-3` | Usuário |
| `sofia` | `sofia-teste-4` | Usuária |
| `theo` | `theo-teste-5` | Usuário |
| `bia` | `bia-teste-6` | Usuária |

O e-mail de cada uma é `usuario@loooply.app`. Essas senhas são públicas de propósito e só valem aqui. Não use senhas reais neste site.

Senhas das cartas de exemplo da Luna: `estrela` (carta da Bia) e `lua` (carta antiga).

## Como funciona

- **Sem servidor.** Um simulador dentro do navegador responde no lugar do Neon e da Cloudflare. Não gasta cota nem dinheiro e não lê nem altera nada do Looply oficial.
- **Nada fica salvo.** O que você faz fica só no navegador. Volta ao início 10 minutos depois de fechar todas as abas, depois de 24 horas ou em **Teste > Apagar tudo e recomeçar**.
- **Contatos automáticos.** Eles respondem mensagens, atendem ligações (voz e vídeo fictícios) e jogam Jogo da Velha e Gartic.
- **Duas contas ao mesmo tempo.** Abra outra aba no mesmo navegador e entre com outra conta: mensagens, ligações e jogos funcionam entre as duas.

## Limites

- Dois celulares diferentes não se enxergam, porque não existe servidor.
- Notificações com o aplicativo fechado não chegam.
- Playlists mostram três vídeos públicos de exemplo. A busca de músicas usa o catálogo público da Apple; a do Spotify traz três exemplos.

## Onde mexer

- Aparência e páginas: `*.html`, `assets/`, `src/` (iguais aos do Looply oficial).
- Contas e conteúdo inicial: `teste/02-dados.js`.
- Simulador: `teste/03-servidor.js`; contatos: `teste/04-contatos.js`; botão Teste: `teste/05-painel.js`.

Cada envio para `main` publica o site sozinho. Para montar no computador: `npm run build`.

## Levar uma mudança para o oficial

Copie apenas os arquivos que você alterou em `*.html`, `assets/` e `src/`. **Não copie** a pasta `teste/`, `scripts/build.mjs` nem estes, que têm nomes ou endereços fictícios:
`share.html`, `login.html`, `src/archive-import.js`, `src/neon-production-client.js`, `src/neon-login-identity.js`, `src/identities.js`, `src/youtube-playlist.js`, `src/welcome.js`, `src/shared-link.js`, `src/music-admin-playlists.js`, `assets/js/letters.js`.

Se a mudança for em um deles, leve só o trecho alterado.
