# Looply de teste

Versão nova do Looply, refeita do zero, para experimentar antes de levar ao site oficial.

Site: https://soumoiss.github.io/Looply-Teste/

## Contas

| @ | Senha | |
| --- | --- | --- |
| `peixinho` | `peixe-teste-1` | Administração |
| `luna` | `luna-teste-2` | Conta mais completa para testar |
| `davi` | `davi-teste-3` | |
| `sofia` | `sofia-teste-4` | Tem uma mensagem secreta esperando |
| `theo` | `theo-teste-5` | |
| `bia` | `bia-teste-6` | |
| `marina` | `marina-teste-7` | |
| `rafa` | `rafa-teste-8` | |
| `nina` | `nina-teste-9` | |
| `caio` | `caio-teste-10` | |
| `lia` | `lia-teste-11` | |
| `gabi` | `gabi-teste-12` | |

As pessoas são inventadas e as senhas são públicas de propósito. Não use senhas reais aqui. Senha da carta da Bia: `estrela`. Senha da carta antiga: `lua`.

## Como funciona

- Um simulador dentro do navegador responde no lugar do servidor. Não gasta cota nem dinheiro e não toca no Looply oficial.
- O que você faz fica só no navegador. Volta ao início depois de 12 horas sem uso, depois de 3 dias, ou em **Ajustes > Ambiente de teste > Recomeçar do zero**.
- As outras contas respondem mensagens, atendem ligações e jogam. Abrindo outra aba com outra conta, as duas conversam entre si.
- Dois celulares diferentes não se enxergam, porque não existe servidor. O link de convite abre em qualquer aparelho, mas a conta criada vale só naquele navegador.

## Onde mexer

- `app/temas.js`: temas e letras. `app/ui.css`: vidro, botões, listas. `app/telas.css`: cada tela.
- `app/*.js`: uma tela ou função por arquivo (`sala.js` é a conversa, `efeitos.js` são os efeitos de rosto, `adm.js` é a administração).
- `teste/02-dados.js`: pessoas e conteúdo inicial. `teste/03-servidor.js`: simulador. `teste/04-contatos.js`: contatos automáticos.
- `node scripts/build.mjs` monta o site em `dist/`. Cada envio para `main` publica sozinho.

## Créditos

Fotos do Unsplash, vídeos do Mixkit e do Pexels, ícones Framework7 (MIT), rastreamento de rosto MediaPipe (Apache 2.0), nomes de emojis do Unicode CLDR e letras do Google Fonts (OFL).

## Right Now (câmera)

Estudado no Looply original (`why-now.html`, `src/why-now-*.js`, `MainActivity.kt` e APK 3.0.16) e trazido para cá em `app/agora.js`, `app/camera.js` e `app/stories.js`.

- **Foto** e **Vídeo** abrem o aplicativo de câmera do celular: `<input type="file" accept="image/*|video/*" capture="environment">`, sem `multiple`. No APK, o `onShowFileChooser` já reconhece essa mesma chamada e dispara `IMAGE_CAPTURE` ou `VIDEO_CAPTURE` em resolução cheia.
- Nada é cortado: a tela de edição e a de visualização assumem a proporção do arquivo. Foto sem edição sobe igual, byte a byte (até 12 MB); com edição, sai no mesmo tamanho em pixels (até 4096). Vídeo sobe intacto; textos e desenhos vão em uma camada PNG (`sobre-…`) e a música enviada vai em `musica-…`.
- A câmera do aplicativo pede o quadro nativo (`resizeMode: none`) e grava até 90 s.
- Para levar ao Looply oficial, `story_media` precisa aceitar mais de um arquivo por momento e o tipo `audio`.
