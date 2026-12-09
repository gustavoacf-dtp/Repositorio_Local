# Just Drums — Site do Davi Ramos

Site portfólio do baterista e professor **Davi Ramos**, para divulgar as aulas
presenciais em Brasília e entorno.

- **No ar:** <https://daviramosdrums.com.br> (e `www.daviramosdrums.com.br`)
- **Repositório:** `gustavoacf-dtp/site-daviramosdrums`
- **Stack:** HTML5 semântico + CSS nativo com variáveis + Vanilla JS na
  página; um Worker da Cloudflare e um banco D1 por trás, para o conteúdo ser
  editável sem mexer em código. Sem framework e sem build.

## Como rodar localmente

A página sozinha ainda abre direto: basta abrir `public/index.html` no
navegador. Ela usa as listas de reserva do `main.js` e serve para conferir
layout.

Para rodar o site de verdade, com Worker e banco:

```bash
npx wrangler dev --local     # http://localhost:8787
```

O `--local` roda tudo na sua máquina, com um banco D1 próprio, sem tocar no
que está no ar. Na primeira vez o banco é criado e carregado sozinho com o
conteúdo que está em `worker/conteudo-padrao.js`.

## Publicação

O site é servido pelo **Cloudflare Workers** (worker `site-davi-aulabateria`),
que está conectado a este repositório. **Todo push na `main` dispara um deploy
automático** — acompanhe em Workers e Pages → site-davi-aulabateria →
Implantações.

A configuração mora em `wrangler.jsonc`. Dois pontos dela importam:

- `assets.directory` é `public/`: **só o que está nessa pasta vai para o ar.**
  O código do Worker, o README e a arte original da logo ficam de fora por
  construção.
- `assets.run_worker_first` lista os caminhos que passam pelo Worker. Sem essa
  lista a Cloudflare entrega o arquivo estático direto e o Worker nem é
  chamado — a página sairia com o texto do arquivo em vez do texto do banco.
  Imagens, CSS e JS continuam saindo direto, pelo caminho mais rápido.

O domínio está registrado no registro.br, com o DNS delegado à Cloudflare. O
apex e o `www` estão configurados como **domínio personalizado** (tipo
Produção) na aba Domínios do worker, cada um com seu certificado emitido
automaticamente.

## Onde mora o conteúdo

O texto do site **não está mais escrito no HTML**. Ele vem do banco D1 e é
aplicado sobre a página pelo Worker, no servidor — o HTML chega pronto, sem
piscar o texto antigo e sem prejudicar o Google.

- `worker/conteudo-padrao.js` — o conteúdo como ele era. Serve de carga
  inicial do banco e de reserva: se o banco falhar, o site fica no ar com esse
  texto em vez de aparecer vazio.
- `worker/db.js` — as três tabelas (`conteudo`, `videos`, `avisos`), a criação
  e a carga inicial, que acontecem sozinhas na primeira visita.
- `worker/render.js` — aplica o conteúdo sobre o HTML.

No `public/index.html`, os pontos editáveis são marcados por atributo:

| Marca | O que faz |
|---|---|
| `data-cms="sobre.titulo"` | troca o texto de dentro do elemento |
| `data-cms-lista="aulas-cards"` | redesenha a lista inteira |
| `data-cms-attr="href:redes.youtube.url"` | troca um atributo |
| `data-cms-whats` | monta o endereço do WhatsApp a partir do número e da mensagem |
| `id="dados-site"` | recebe o JSON dos vídeos, que o `main.js` lê |

**Nada do que vem do banco é tratado como HTML.** Tudo sai escapado, e o único
enfeite aceito nos textos é `**negrito**`. Assim o painel não consegue, nem por
engano, injetar script na página pública.

### Vídeos

As duas galerias (Meus alunos e Vídeos) são montadas no navegador pela mesma
função `montarGaleria`, a partir do JSON que o Worker injeta. Cada card mostra
a capa com um botão de play e **o player do YouTube só é carregado no clique**;
apenas um vídeo toca por vez. Sem capa própria, o site tenta a miniatura
`oardefault` primeiro — a única que o YouTube serve na proporção original, o
que num vídeo em pé evita a imagem cortada — e cai para `maxresdefault` e
`hqdefault` depois.

## Painel de administração

Fica em **`/admin`**, com um link discreto no rodapé (`Painel`). Por ali dá
para trocar o texto de qualquer seção, publicar vídeos novos e pôr um aviso no
ar, sem mexer em código e sem fazer deploy: o que é salvo aparece no site na
hora, porque a página é montada a cada visita com o que está no banco.

O painel tem três abas:

- **Textos** — os sete blocos editáveis: sobre mim, aulas, meus alunos,
  vídeos, redes sociais, contato e o WhatsApp (número e mensagem pronta).
- **Vídeos** — as duas galerias. Para incluir um vídeo basta colar o endereço
  do YouTube; o painel aceita `watch`, `youtu.be`, `shorts`, `embed` e `live`,
  e extrai o código sozinho. Dá para reordenar com as setas e remover.
- **Avisos** — o recado que aparece numa janelinha ao abrir o site, com data
  de início e duração em dias. Passado o prazo ele some sozinho, sem ninguém
  precisar lembrar de tirar. Quem já fechou o aviso não o vê de novo.

### Segurança

- Senha guardada só como **hash PBKDF2-HMAC-SHA256**, 100 mil iterações, com
  sal próprio. A senha em si não existe em lugar nenhum do repositório nem do
  banco. **100 mil é o teto do runtime da Cloudflare** — acima disso ele
  recusa com `Pbkdf2 failed: iteration counts above 100000 are not supported`.
  É menos do que o OWASP recomenda hoje, mas o que de fato segura um ataque
  de adivinhação contra um painel de um usuário só é a trava de cinco
  tentativas abaixo. Se um dia trocar esse número, troque junto no
  `scripts/gerar-senha.mjs`, no `scripts/gerar-senha.html` e gere o hash de
  novo: o hash guarda dentro de si a contagem com que foi feito.
- Sessão por **cookie assinado** (HMAC-SHA256), `HttpOnly`, `SameSite=Strict`,
  `Secure`, válido por 8 horas.
- **Cinco tentativas erradas pelo mesmo IP trancam o login por 15 minutos** —
  e nesse período nem a senha certa entra. Usuário errado e senha errada dão
  exatamente a mesma resposta, para não entregar qual dos dois existe.
- Toda gravação confere o cabeçalho `Origin`. Um formulário de outro site
  apontado para a nossa API é recusado com "Pedido de origem desconhecida.".
- Tudo que o painel manda passa pelo `worker/validar.js` antes de chegar ao
  banco, e sai escapado na hora de montar a página.

### O que precisa estar configurado

Três segredos do Worker, cadastrados no painel da Cloudflare em
**Settings → Variables and Secrets** (tipo *Secret*, nunca *Text*):

| Segredo | O que é |
|---|---|
| `ADMIN_USUARIO` | o nome de usuário do painel |
| `ADMIN_SENHA_HASH` | a saída do `node scripts/gerar-senha.mjs` |
| `SESSAO_SEGREDO` | texto longo e aleatório, só para assinar o cookie |

Para gerar o `ADMIN_SENHA_HASH` e o `SESSAO_SEGREDO`, há dois caminhos — os
dois fazem a mesma conta, e em nenhum deles a senha sai da sua máquina:

- **Sem linha de comando:** abra `scripts/gerar-senha.html` no navegador (é um
  arquivo comum, basta dar dois cliques). A página faz a conta ali mesmo e não
  envia nada para lugar nenhum. Ela fica fora de `public/`, então não vai para
  o ar.
- **Pelo terminal:** `node scripts/gerar-senha.mjs` — ele pergunta a senha sem
  mostrá-la na tela e imprime o hash.

Trocar o `SESSAO_SEGREDO` derruba todas as sessões abertas — é assim que se
expulsa alguém sem trocar a senha.

E o banco D1, criado uma única vez:

```bash
npx wrangler d1 create site-davi
```

O comando devolve um `database_id`; ele vai no `wrangler.jsonc`, no lugar de
`PREENCHER_COM_O_ID_DO_PAINEL`. As tabelas e o conteúdo inicial se criam
sozinhos na primeira visita ao site.

### Rodando o painel na sua máquina

Copie `.dev.vars.exemplo` para `.dev.vars` e preencha os três valores. O
arquivo `.dev.vars` está no `.gitignore` e **não pode** ser commitado.

```bash
cp .dev.vars.exemplo .dev.vars
node scripts/gerar-senha.mjs            # cole o hash no .dev.vars
                                        # (ou use o scripts/gerar-senha.html)
npx wrangler dev --local
```

Depois é só abrir `http://localhost:8787/admin`.

## Formulário de interesse

O envio vai para **daviwrrf@gmail.com** pelo [Formspree](https://formspree.io),
já configurado na constante `FORMSPREE` de `public/assets/js/main.js`. O envio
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
- YouTube: [Just Drums Davi Ramos](https://www.youtube.com/@justdrumsDaviRamos)
- Instagram: [@daviramosdrums](https://www.instagram.com/daviramosdrums/)

## Identidade visual

Tema escuro de alto contraste, com âmbar (`#f2b53c`) como cor de marca e verde
do WhatsApp nas ações de contato.

Toda a paleta está no `:root` de `public/assets/css/styles.css`. Quando a paleta
oficial da logo estiver definida, mudar `--accent` e as superfícies ali reflete
no site inteiro.

## Estrutura

```
public/                      TUDO o que vai para o ar, e só isso
  index.html                 página única, com os pontos editáveis marcados
  robots.txt                 pede ao Google para não indexar /admin e /api
  admin/index.html           a casca do painel: login e as três abas
  admin/admin.css            estilos só do painel
  admin/admin.js             o painel inteiro
  assets/css/styles.css      estilos e variáveis de tema
  assets/js/main.js          menu, galerias, formulário e o aviso
  assets/img/                fotos e capas
  assets/video/              vazia (os vídeos estão no YouTube)

worker/                      o que roda no servidor, nunca servido ao visitante
  index.js                   porta de entrada: /api, /admin e a página
  db.js                      tabelas, carga inicial, leitura e gravação
  render.js                  aplica o conteúdo sobre o HTML
  conteudo-padrao.js         o texto do site, e a reserva se o banco falhar
  auth.js                    senha, sessão e trava de força bruta
  api.js                     as rotas que o painel chama
  validar.js                 confere tudo que o painel manda antes de gravar

scripts/gerar-senha.mjs      gera o hash da senha, pelo terminal
scripts/gerar-senha.html     o mesmo, pelo navegador, sem instalar nada
arte/logo-original.png       arte da logo em alta, fora do site
wrangler.jsonc               configuração do Worker e do banco
.dev.vars.exemplo            modelo do .dev.vars (que nunca vai para o git)
```

Seções da página, nesta ordem: cabeçalho, hero, sobre mim, aulas, meus alunos,
vídeos, redes sociais, contato e rodapé. **A ordem do menu segue a da página** —
se mexer numa, mexa na outra, senão o clique pula para trás e o destaque do
menu durante a rolagem sai trocado.

### Imagens

Guarde as imagens em JPEG, não em PNG. As artes originais somavam 4,9 MB e,
convertidas para JPEG na qualidade 82, caíram para 552 KB sem diferença visível
— o site é aberto sobretudo pelo celular em rede móvel, e PNG de foto ou arte
custa caro ali.

### Logo

`public/assets/img/logo.png` é usada no favicon, no cabeçalho (48×48) e no
rodapé (40×40). O arquivo está em 256×256 e 109 KB — já cobre telas de alta
densidade com folga. A arte original em 2048×2048 ficou em
`arte/logo-original.png`, fora de `public/`, para impressão e redes sociais:
ela existe no repositório mas não é publicada.
Se for trocar a logo, redimensione antes de commitar: a versão original pesava
7,9 MB, quinze vezes mais que todo o resto das imagens do site somado.

Se o arquivo faltar, a página degrada de propósito — o favicon não carrega
e no lugar da marca aparece o nome escrito "JustDrums", sem quebrar o layout.
