/**
 * Worker do site do Davi Ramos — Just Drums.
 *
 * A página continua sendo o mesmo index.html de sempre, servido pelos arquivos
 * estáticos. O que este programa faz é passar o conteúdo do banco por cima dele
 * antes de entregar, para que o texto possa ser editado sem mexer em código.
 */
import { lerSite } from './db.js';
import { montarPagina } from './render.js';

/** Páginas montadas com conteúdo do banco não podem ficar guardadas no caminho. */
const SEM_CACHE = {
  'cache-control': 'no-cache, must-revalidate',
};

function ehPagina(request, resposta) {
  const tipo = resposta.headers.get('content-type') ?? '';
  return request.method === 'GET' && tipo.includes('text/html');
}

export default {
  async fetch(request, env, ctx) {
    const resposta = await env.ASSETS.fetch(request);

    if (!ehPagina(request, resposta)) return resposta;

    const dados = await lerSite(env);
    const comConteudo = montarPagina(resposta, dados);

    const headers = new Headers(comConteudo.headers);
    for (const [k, v] of Object.entries(SEM_CACHE)) headers.set(k, v);
    return new Response(comConteudo.body, { status: comConteudo.status, headers });
  },
};
