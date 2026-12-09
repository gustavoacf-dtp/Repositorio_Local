/**
 * Monta a página com o conteúdo do banco, no servidor.
 *
 * A escolha de fazer isso aqui, e não no navegador, é de propósito: o HTML
 * chega pronto, sem piscar o texto antigo, e o Google continua lendo o conteúdo.
 *
 * O que o HTML marca:
 *   data-cms="sobre.titulo"            troca o texto de dentro do elemento
 *   data-cms-lista="aulas-cards"       redesenha a lista inteira
 *   data-cms-attr="href:redes.yt.url"  troca um atributo
 *   data-cms-whats                     monta o endereço do WhatsApp
 *   id="dados-site"                    recebe o JSON que o main.js lê
 *
 * Nada do que vem do banco é tratado como HTML. Tudo sai escapado, e o único
 * enfeite aceito é **negrito**. Assim o painel não consegue, nem por engano,
 * injetar script na página pública.
 */

export function escapar(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Texto do painel -> HTML seguro. Só **negrito** sobrevive. */
export function texto(s) {
  return escapar(s).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}

/** "redes.youtube.url" -> valor, ou '' se faltar qualquer pedaço do caminho. */
export function valorEm(dados, caminho) {
  return (
    caminho
      .split(".")
      .reduce((o, k) => (o == null ? undefined : o[k]), dados) ?? ""
  );
}

export function linkWhatsapp(whats) {
  let numero = String(whats?.numero ?? "").replace(/\D/g, "");
  // Quem digita "(61) 99514-9266" no painel não vai lembrar do 55 na frente:
  // 10 ou 11 dígitos é DDD + número, então o código do país entra sozinho.
  if (numero.length === 10 || numero.length === 11) numero = `55${numero}`;
  const msg = encodeURIComponent(String(whats?.mensagem ?? ""));
  return `https://wa.me/${numero}${msg ? `?text=${msg}` : ""}`;
}

/* ------------------------------------------------------------ listas */

const LISTAS = {
  "sobre-paragrafos": (c) =>
    (c.sobre?.paragrafos ?? []).map((p) => `<p>${texto(p)}</p>`).join(""),

  "aulas-cards": (c) =>
    (c.aulas?.cards ?? [])
      .map(
        (card) => `<article class="card nivel reveal">
  <span class="nivel-tag">${escapar(card.tag)}</span>
  <h3>${escapar(card.titulo)}</h3>
  <p>${texto(card.texto)}</p>
  <ul class="card-list">${(card.itens ?? [])
    .map((i) => `<li>${texto(i)}</li>`)
    .join("")}</ul>
</article>`
      )
      .join(""),

  "contato-lista": (c) =>
    (c.contato?.lista ?? [])
      .map(
        (i) =>
          `<li><span aria-hidden="true">${escapar(i.icone)}</span> ${texto(
            i.texto
          )}</li>`
      )
      .join(""),
};

/* ------------------------------------------------------------ aviso */

function htmlAviso(aviso) {
  if (!aviso) return "";
  return `<div class="aviso-site" id="avisoSite" data-aviso="${escapar(
    aviso.id
  )}" role="dialog" aria-modal="true" aria-labelledby="avisoTitulo" hidden>
  <div class="aviso-caixa">
    <h2 id="avisoTitulo">${escapar(aviso.titulo)}</h2>
    <p>${texto(aviso.texto)}</p>
    <button type="button" class="btn btn-primary" id="avisoFechar">FECHAR</button>
  </div>
</div>`;
}

/* ------------------------------------------------------------ montagem */

class TrocaTexto {
  constructor(dados) {
    this.dados = dados;
  }
  element(el) {
    const caminho = el.getAttribute("data-cms");
    el.setInnerContent(texto(valorEm(this.dados.conteudo, caminho)), {
      html: true,
    });
  }
}

class TrocaLista {
  constructor(dados) {
    this.dados = dados;
  }
  element(el) {
    const nome = el.getAttribute("data-cms-lista");
    const montar = LISTAS[nome];
    if (montar) el.setInnerContent(montar(this.dados.conteudo), { html: true });
  }
}

class TrocaAtributo {
  constructor(dados) {
    this.dados = dados;
  }
  element(el) {
    const [attr, caminho] = (el.getAttribute("data-cms-attr") ?? "").split(":");
    if (!attr || !caminho) return;
    const valor = valorEm(this.dados.conteudo, caminho.trim());
    if (valor) el.setAttribute(attr.trim(), String(valor));
  }
}

class LinkWhats {
  constructor(dados) {
    this.dados = dados;
  }
  element(el) {
    el.setAttribute("href", linkWhatsapp(this.dados.conteudo.whatsapp));
  }
}

class BlocoDados {
  constructor(dados) {
    this.dados = dados;
  }
  element(el) {
    const payload = { videos: this.dados.videos, aviso: this.dados.aviso };
    // </script> dentro do JSON fecharia a tag antes da hora.
    el.setInnerContent(JSON.stringify(payload).replace(/</g, "\\u003c"), {
      html: true,
    });
  }
}

class Aviso {
  constructor(dados) {
    this.dados = dados;
  }
  element(el) {
    el.append(htmlAviso(this.dados.aviso), { html: true });
  }
}

/** Aplica o conteúdo do banco sobre o index.html servido pelos arquivos estáticos. */
export function montarPagina(resposta, dados) {
  return new HTMLRewriter()
    .on("[data-cms]", new TrocaTexto(dados))
    .on("[data-cms-lista]", new TrocaLista(dados))
    .on("[data-cms-attr]", new TrocaAtributo(dados))
    .on("[data-cms-whats]", new LinkWhats(dados))
    .on("#dados-site", new BlocoDados(dados))
    .on("body", new Aviso(dados))
    .transform(resposta);
}
