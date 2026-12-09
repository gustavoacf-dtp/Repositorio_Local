/**
 * Confere o que o painel manda antes de encostar no banco.
 *
 * Mesmo com uma pessoa só usando o painel, validar aqui vale: é o que impede
 * um campo colado errado de virar uma página quebrada, e é a última barreira
 * caso alguém chegue à API por fora do painel.
 *
 * Todo texto é limpo (sem caracteres de controle, sem espaço sobrando) e tem
 * tamanho máximo. Nenhum campo aceita HTML: isso é tratado na hora de montar
 * a página, onde tudo sai escapado.
 */

export class ErroDeDados extends Error {}

const limpar = (v) =>
  String(v ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .trim();

function texto(valor, campo, max, obrigatorio = false) {
  const t = limpar(valor);
  if (obrigatorio && !t) throw new ErroDeDados(`Preencha "${campo}".`);
  if (t.length > max) throw new ErroDeDados(`"${campo}" passou de ${max} caracteres.`);
  return t;
}

function lista(valor, campo, maxItens) {
  if (valor == null) return [];
  if (!Array.isArray(valor)) throw new ErroDeDados(`"${campo}" deveria ser uma lista.`);
  if (valor.length > maxItens) throw new ErroDeDados(`"${campo}" passou de ${maxItens} itens.`);
  return valor;
}

function endereco(valor, campo, obrigatorio = false) {
  const t = texto(valor, campo, 500, obrigatorio);
  if (!t) return '';
  if (!/^https:\/\//i.test(t)) throw new ErroDeDados(`"${campo}" precisa começar com https://`);
  return t;
}

/* ------------------------------------------------------------ seções */

const SECOES = {
  sobre: (d) => ({
    eyebrow: texto(d.eyebrow, 'Etiqueta', 80),
    titulo: texto(d.titulo, 'Título', 120, true),
    paragrafos: lista(d.paragrafos, 'Parágrafos', 12).map((p, i) => texto(p, `Parágrafo ${i + 1}`, 1200, true)),
    destaque: texto(d.destaque, 'Frase de destaque', 200),
  }),

  aulas: (d) => ({
    eyebrow: texto(d.eyebrow, 'Etiqueta', 80),
    sub: texto(d.sub, 'Subtítulo', 500),
    cards: lista(d.cards, 'Cards', 8).map((c, i) => ({
      tag: texto(c.tag, `Etiqueta do card ${i + 1}`, 40),
      titulo: texto(c.titulo, `Título do card ${i + 1}`, 80, true),
      texto: texto(c.texto, `Texto do card ${i + 1}`, 500),
      itens: lista(c.itens, `Itens do card ${i + 1}`, 12).map((t, j) => texto(t, `Item ${j + 1}`, 200, true)),
    })),
    aviso: {
      titulo: texto(d.aviso?.titulo, 'Título do aviso de valores', 150),
      texto: texto(d.aviso?.texto, 'Texto do aviso de valores', 800),
      botao: texto(d.aviso?.botao, 'Botão do aviso de valores', 40),
    },
  }),

  alunos: (d) => ({
    eyebrow: texto(d.eyebrow, 'Etiqueta', 120),
    sub: texto(d.sub, 'Subtítulo', 500),
    cta: {
      titulo: texto(d.cta?.titulo, 'Título do convite', 120),
      texto: texto(d.cta?.texto, 'Texto do convite', 400),
      botaoWhats: texto(d.cta?.botaoWhats, 'Botão do WhatsApp', 40),
      botaoForm: texto(d.cta?.botaoForm, 'Botão do formulário', 40),
    },
  }),

  galeria: (d) => ({
    eyebrow: texto(d.eyebrow, 'Etiqueta', 80),
    sub: texto(d.sub, 'Subtítulo', 400),
    botaoCanal: texto(d.botaoCanal, 'Botão do canal', 40),
    canalUrl: endereco(d.canalUrl, 'Endereço do canal'),
  }),

  redes: (d) => ({
    eyebrow: texto(d.eyebrow, 'Etiqueta', 80),
    titulo: texto(d.titulo, 'Título', 120),
    sub: texto(d.sub, 'Subtítulo', 400),
    youtube: {
      url: endereco(d.youtube?.url, 'Endereço do YouTube'),
      titulo: texto(d.youtube?.titulo, 'Chamada do YouTube', 80),
      handle: texto(d.youtube?.handle, 'Perfil do YouTube', 80),
    },
    instagram: {
      url: endereco(d.instagram?.url, 'Endereço do Instagram'),
      titulo: texto(d.instagram?.titulo, 'Chamada do Instagram', 80),
      handle: texto(d.instagram?.handle, 'Perfil do Instagram', 80),
    },
  }),

  contato: (d) => ({
    eyebrow: texto(d.eyebrow, 'Etiqueta', 80),
    titulo: texto(d.titulo, 'Título', 120),
    texto: texto(d.texto, 'Texto', 800),
    whatsCard: texto(d.whatsCard, 'Chamada do cartão do WhatsApp', 80),
    lista: lista(d.lista, 'Lista de informações', 8).map((i, n) => ({
      icone: texto(i.icone, `Ícone ${n + 1}`, 8),
      texto: texto(i.texto, `Informação ${n + 1}`, 300, true),
    })),
    formTitulo: texto(d.formTitulo, 'Título do formulário', 100),
  }),

  whatsapp: (d) => {
    const numero = limpar(d.numero).replace(/\D/g, '');
    if (numero.length < 10 || numero.length > 13) {
      throw new ErroDeDados('O número do WhatsApp precisa ter o DDD e o número, como (61) 99514-9266.');
    }
    return { numero, mensagem: texto(d.mensagem, 'Mensagem pronta', 300) };
  },
};

export const CHAVES_DE_SECAO = Object.keys(SECOES);

export function validarSecao(chave, dados) {
  const montar = SECOES[chave];
  if (!montar) throw new ErroDeDados('Seção desconhecida.');
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) throw new ErroDeDados('Dados inválidos.');
  return montar(dados);
}

/* ------------------------------------------------------------ vídeos */

export const SECOES_DE_VIDEO = ['alunos', 'galeria'];

/**
 * Aceita o endereço inteiro colado do YouTube ou só o código. Cobre os
 * formatos de hoje: watch?v=, youtu.be, /shorts/, /embed/ e /live/.
 */
export function codigoDoYoutube(entrada) {
  const t = limpar(entrada);
  if (!t) throw new ErroDeDados('Informe o endereço ou o código do vídeo.');
  if (/^[\w-]{8,20}$/.test(t)) return t;
  let u;
  try {
    u = new URL(t);
  } catch {
    throw new ErroDeDados('Não reconheci esse endereço do YouTube.');
  }
  const host = u.hostname.replace(/^www\./, '');
  let bruto = '';
  if (host === 'youtu.be') bruto = u.pathname.slice(1);
  else if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
    bruto = u.searchParams.get('v') ?? (/^\/(shorts|embed|live|v)\/([\w-]+)/.exec(u.pathname)?.[2] ?? '');
  }
  const codigo = bruto.split(/[/?&#]/)[0];
  if (!/^[\w-]{8,20}$/.test(codigo)) throw new ErroDeDados('Não reconheci esse endereço do YouTube.');
  return codigo;
}

export function validarVideo(d) {
  const secao = limpar(d.secao);
  if (!SECOES_DE_VIDEO.includes(secao)) throw new ErroDeDados('Seção de vídeo desconhecida.');
  const capa = texto(d.capa, 'Capa', 500);
  if (capa && !/^(https:\/\/|assets\/)/i.test(capa)) {
    throw new ErroDeDados('A capa precisa ser um endereço https:// ou um arquivo em assets/.');
  }
  return {
    secao,
    youtubeId: codigoDoYoutube(d.youtubeId ?? d.url),
    nome: texto(d.nome, 'Nome', 120, true),
    detalhe: texto(d.detalhe, 'Detalhe', 200),
    capa,
  };
}

/* ------------------------------------------------------------ avisos */

export function validarAviso(d) {
  const inicio = limpar(d.inicio);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(inicio) || Number.isNaN(new Date(`${inicio}T00:00:00-03:00`).getTime())) {
    throw new ErroDeDados('Informe a data de início no formato dia/mês/ano.');
  }
  const dias = Number(d.dias);
  if (!Number.isInteger(dias) || dias < 1 || dias > 365) {
    throw new ErroDeDados('A duração precisa ser um número de 1 a 365 dias.');
  }
  return {
    titulo: texto(d.titulo, 'Título do aviso', 120, true),
    texto: texto(d.texto, 'Texto do aviso', 600),
    inicio,
    dias,
  };
}

export function idValido(valor) {
  const n = Number(valor);
  if (!Number.isInteger(n) || n <= 0) throw new ErroDeDados('Identificador inválido.');
  return n;
}
