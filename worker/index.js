/**
 * Worker do site do Davi Ramos — Just Drums.
 *
 * Três caminhos:
 *   /api/*   painel: login, sessão e gravação do conteúdo
 *   /admin   a página do painel, que nunca deve ser indexada
 *   resto    o site, montado com o conteúdo do banco
 */
import { tratarApi } from './api.js';
import { lerSite } from './db.js';
import { montarPagina } from './render.js';

/** Páginas montadas com conteúdo do banco não podem ficar guardadas no caminho. */
const SEM_CACHE = 'no-cache, must-revalidate';

function ehHtml(resposta) {
  return (resposta.headers.get('content-type') ?? '').includes('text/html');
}

/**
 * Ao pedir a página, não repassa as perguntas de "mudou desde a última vez?".
 * O arquivo em disco não muda quando o conteúdo é editado, então a resposta
 * seria "não mudou" e o visitante que já esteve no site continuaria vendo o
 * texto velho. Para imagem, CSS e JS esse mecanismo é bom e fica como está.
 */
function pedidoDeArquivo(request, url) {
  const ehPagina = request.method === 'GET' && !/\.[a-z0-9]+$/i.test(url.pathname);
  if (!ehPagina) return request;
  const headers = new Headers(request.headers);
  headers.delete('if-none-match');
  headers.delete('if-modified-since');
  return new Request(request, { headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      return tratarApi(request, env, url);
    }

    const resposta = await env.ASSETS.fetch(pedidoDeArquivo(request, url));

    // O painel sai como veio, só com a trava de indexação: o conteúdo dele é
    // montado no navegador a partir da API, não aqui.
    if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) {
      const headers = new Headers(resposta.headers);
      headers.set('x-robots-tag', 'noindex, nofollow');
      headers.set('cache-control', SEM_CACHE);
      return new Response(resposta.body, { status: resposta.status, headers });
    }

    if (request.method !== 'GET' || !ehHtml(resposta)) return resposta;

    const dados = await lerSite(env);
    const comConteudo = montarPagina(resposta, dados);
    const headers = new Headers(comConteudo.headers);
    headers.set('cache-control', SEM_CACHE);
    // A etiqueta de versão que veio é a do arquivo em disco, e o corpo não é
    // mais ele: deixá-la faria o navegador reaproveitar a página antiga depois
    // de uma edição no painel.
    headers.delete('etag');
    headers.delete('last-modified');
    return new Response(comConteudo.body, { status: comConteudo.status, headers });
  },
};
