/**
 * Worker do site do Davi Ramos — Just Drums.
 *
 * O site sempre foi servido como arquivos estáticos pela Cloudflare. Este
 * programa entra na frente deles para, nas próximas fases, montar a página com
 * o conteúdo vindo do banco e responder ao painel em /admin.
 *
 * Nesta fase ele não faz nada além de entregar os mesmos arquivos de antes:
 * assim dá para publicar e conferir que nada mudou antes de mexer no conteúdo.
 */
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
