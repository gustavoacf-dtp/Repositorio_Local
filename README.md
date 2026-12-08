# Just Drums — Site do Davi Ramos

Site portfólio do baterista e professor **Davi Ramos**, para divulgar as aulas
presenciais em Brasília e entorno.

- **No ar:** <https://daviramosdrums.com.br> (e `www.daviramosdrums.com.br`)
- **Repositório:** `gustavoacf-dtp/site-daviramosdrums`
- **Stack:** HTML5 semântico + CSS nativo com variáveis + Vanilla JS.
  Sem dependências, sem build, sem back-end.

## Como rodar localmente

Abra o `index.html` direto no navegador. Para testar com servidor local:

```bash
python -m http.server 8000   # http://localhost:8000
```

## Publicação

O site é servido pelo **Cloudflare Workers** (worker `site-davi-aulabateria`),
que está conectado a este repositório. **Todo push na `main` dispara um deploy
automático** — acompanhe em Workers e Pages → site-davi-aulabateria →
Implantações.

O domínio está registrado no registro.br, com o DNS delegado à Cloudflare. O
apex e o `www` estão configurados como **domínio personalizado** (tipo
Produção) na aba Domínios do worker, cada um com seu certificado emitido
automaticamente.

## Galeria de vídeos

Os vídeos ficam na constante `VIDEOS`, no topo de `assets/js/main.js`:

```js
var VIDEOS = [
  {
    youtubeId: "qdHYyRxoMDw",
    titulo: "Águas Profundas",
    capa: "assets/img/video-aguasprofundas.jpg",
  },
];
```

| Campo | Observação |
|---|---|
| `youtubeId` | só o ID do vídeo, não a URL inteira. Em `youtu.be/qdHYyRxoMDw`, o ID é `qdHYyRxoMDw` |
| `titulo` | legenda abaixo do vídeo e título acessível do player |
| `capa` | imagem exibida antes do play. Se omitida, usa a miniatura do próprio YouTube |

Cada card mostra a capa com um botão de play, e **o player do YouTube só é
carregado quando a pessoa clica**. Sem isso a página abriria baixando três
players de uma vez. Apenas um vídeo toca por vez: ao abrir outro, o anterior
volta para a capa. Para adicionar um vídeo, basta acrescentar um objeto à
lista.

O código também aceita vídeo hospedado no próprio site, trocando `youtubeId`
por `arquivo: "assets/video/nome.mp4"`. Nesse caso a proporção real do arquivo
é detectada sozinha, o `capa` vira a imagem de pôster e um arquivo inexistente
some da página sem deixar card quebrado. Hoje nenhum vídeo é servido assim — a pasta `assets/video/` está vazia de propósito, para não
pesar o deploy.

## Depoimentos de alunos

Seção própria, logo depois de Redes Sociais, com os vídeos em que os alunos
contam a experiência e mostram a evolução. Funciona com o mesmo mecanismo da
galeria — capa primeiro, player do YouTube só no clique — mas em pé (9/16), no
formato dos Shorts.

A lista fica em `assets/js/main.js`:

```js
var DEPOIMENTOS = [
  { youtubeId: "AbCdEf12345", nome: "Renata Lima", detalhe: "aluna" },
  { youtubeId: "GhIjKl67890", nome: "Bruna", detalhe: "aluna em Bauru" },
];
```

| Campo | Observação |
|---|---|
| `youtubeId` | o ID do vídeo. Em `youtube.com/shorts/AbCdEf12345`, o ID é `AbCdEf12345` |
| `nome` | linha de cima da legenda, em destaque |
| `detalhe` | linha de baixo, em cinza (ex.: `aluna em Bauru`). Opcional |
| `capa` | opcional; sem ela o site usa a miniatura do próprio YouTube |

Sem `capa`, o site tenta a miniatura `oardefault` primeiro — é a única que o
YouTube serve na proporção original do vídeo, o que num Short em pé evita a
imagem cortada. Se o vídeo não tiver essa versão, cai para `maxresdefault` e
depois para `hqdefault`, ambas 16/9. Se o enquadramento de algum depoimento
ficar estranho, aponte `capa` para um arquivo em `assets/img/` e o problema
acaba.

**Enquanto `DEPOIMENTOS` estiver vazia, a seção inteira e os dois links para ela
(menu e rodapé) somem da página.** É proposital: melhor não existir do que
anunciar "em breve". Assim que o primeiro vídeo entrar na lista, tudo reaparece
sozinho, sem mexer em HTML.

No fim da seção há o convite **"Venha aprender bateria"**, com os botões
_Falar no WhatsApp_ (abre a conversa já com a mensagem pronta) e _Deixar meu
recado_ (desce até o formulário de contato).

## Formulário de interesse

O envio vai para **daviwrrf@gmail.com** pelo [Formspree](https://formspree.io),
já configurado na constante `FORMSPREE` de `assets/js/main.js`. O envio
acontece em segundo plano, sem abrir o cliente de e-mail do visitante.

Deixando `FORMSPREE` como string vazia, o site volta ao modo alternativo: monta
a mensagem e abre o e-mail do visitante já preenchido. Útil se o Formspree
estourar a cota do plano gratuito.

Nos dois casos a confirmação exibida é a mesma:
**"Informações encaminhadas com sucesso! Aguarde meu contato."**

### Regras de validação

| Campo | Regra |
|---|---|
| Nome | obrigatório, mínimo 2 caracteres |
| Sobrenome | opcional |
| Sexo | obrigatório, apenas Masculino ou Feminino |
| Sua idade | obrigatório, número inteiro de 1 a 120 |
| Telefone | opcional; se preenchido, precisa ser `(61) 99999-9999` |
| E-mail | obrigatório, formato validado |
| Tenho interesse | checkbox, marcado por padrão |

## Contatos e links do site

- WhatsApp: **(61) 99514-9266** — `https://wa.me/5561995149266` com mensagem pronta
- E-mail do professor: **daviwrrf@gmail.com**
- YouTube: [Just Drums Davi Ramos](http://www.youtube.com/@justdrumsDaviRamos)
- Instagram: [@daviramosdrums](https://www.instagram.com/daviramosdrums/)

## Identidade visual

Tema escuro de alto contraste, com âmbar (`#f2b53c`) como cor de marca e verde
do WhatsApp nas ações de contato.

Toda a paleta está no `:root` de `assets/css/styles.css`. Quando a paleta
oficial da logo estiver definida, mudar `--accent` e as superfícies ali reflete
no site inteiro.

## Estrutura

```
index.html              página única
assets/css/styles.css   estilos e variáveis de tema
assets/js/main.js       config (VIDEOS, FORMSPREE), menu, galeria e formulário
assets/img/             fotos e capas
assets/video/           vazia (vídeos estão no YouTube)
```

Seções da página: cabeçalho, hero, sobre mim, aulas, galeria de vídeos, redes
sociais, depoimentos de alunos, contato e rodapé.

### Imagens

Guarde as imagens em JPEG, não em PNG. As artes originais somavam 4,9 MB e,
convertidas para JPEG na qualidade 82, caíram para 552 KB sem diferença visível
— o site é aberto sobretudo pelo celular em rede móvel, e PNG de foto ou arte
custa caro ali.

### Logo

`assets/img/logo.png` é usada no favicon, no cabeçalho (48×48) e no rodapé
(40×40). O arquivo está em 256×256 e 109 KB — já cobre telas de alta densidade
com folga. A arte original em 2048×2048 ficou em `assets/img/logo-original.png`
para impressão e redes sociais; ela não é referenciada por nenhuma página.
Se for trocar a logo, redimensione antes de commitar: a versão original pesava
7,9 MB, quinze vezes mais que todo o resto das imagens do site somado.

Se o arquivo faltar, o `index.html` degrada de propósito — o favicon não carrega
e no lugar da marca aparece o nome escrito "JustDrums", sem quebrar o layout.
