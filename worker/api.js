/**
 * As rotas do painel. Tudo sob /api.
 *
 * Só /api/login responde sem sessão. Qualquer outra rota exige o cookie
 * assinado, e as de gravação exigem também que o pedido venha da própria
 * página do painel (conferência de origem contra CSRF).
 */
import {
  conferirSenha,
  gerarHashSenha,
  cookieApagado,
  cookieSessao,
  criarToken,
  lerCookie,
  lerToken,
  limparTentativas,
  LIMITE_TENTATIVAS,
  NOME_COOKIE,
  pareceHash,
  registrarTentativa,
  tentativasRecentes,
} from './auth.js';
import {
  alterarVideo,
  excluirAviso,
  excluirVideo,
  gravarSecao,
  incluirAviso,
  incluirVideo,
  lerConteudoBruto,
  ligarAviso,
  listarAvisos,
  listarVideos,
  prepararBanco,
  reordenarVideos,
} from './db.js';
import { ErroDeDados, idValido, validarAviso, validarSecao, validarVideo } from './validar.js';

const json = (dados, status = 200, cabecalhos = {}) =>
  new Response(JSON.stringify(dados), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...cabecalhos },
  });

const erro = (mensagem, status) => json({ erro: mensagem }, status);

/** Em dev o site roda em http, e um cookie Secure não voltaria. */
const ehSeguro = (url) => url.protocol === 'https:';

const ipDe = (request) => request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for') ?? 'desconhecido';

/* ------------------------------------------------------------ sessão */

export async function sessaoDe(request, env) {
  const segredo = env.SESSAO_SEGREDO;
  if (!segredo) return null;
  return lerToken(lerCookie(request, NOME_COOKIE), segredo);
}

/**
 * O navegador manda Origin em todo POST entre sites. Exigir que ela seja a do
 * próprio site impede que outra página, aberta noutra aba, mande comandos
 * usando o cookie do Davi.
 */
function origemConfere(request, url) {
  const origem = request.headers.get('origin');
  if (!origem) return false;
  try {
    return new URL(origem).host === url.host;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------ rotas */

async function entrar(request, env, url) {
  const ip = ipDe(request);
  await prepararBanco(env);

  if ((await tentativasRecentes(env, ip)) >= LIMITE_TENTATIVAS) {
    return erro('Muitas tentativas seguidas. Espere quinze minutos e tente de novo.', 429);
  }

  const { ADMIN_USUARIO, ADMIN_SENHA_HASH, SESSAO_SEGREDO } = env;

  // Dizer QUAIS faltam poupa muita adivinhação na hora de configurar. Os nomes
  // das variáveis não são segredo — os valores é que são, e esses não saem
  // daqui. A mensagem só aparece enquanto o painel não estiver configurado.
  const faltando = [
    ['ADMIN_USUARIO', ADMIN_USUARIO],
    ['ADMIN_SENHA_HASH', ADMIN_SENHA_HASH],
    ['SESSAO_SEGREDO', SESSAO_SEGREDO],
  ]
    .filter(([, valor]) => !valor)
    .map(([nome]) => nome);

  if (faltando.length) {
    return erro(`O painel ainda não foi configurado no servidor. Falta cadastrar: ${faltando.join(', ')}.`, 503);
  }

  let corpo;
  try {
    corpo = await request.json();
  } catch {
    return erro('Pedido inválido.', 400);
  }

  // O mesmo .trim() do lado de cá: o valor cadastrado no servidor também pode
  // ter vindo com espaço sobrando da colagem.
  if (!pareceHash(ADMIN_SENHA_HASH)) {
    return erro(
      'O ADMIN_SENHA_HASH cadastrado no servidor não está no formato esperado — provavelmente foi colado incompleto. Gere de novo e cadastre a linha inteira.',
      503,
    );
  }

  const usuario = String(corpo?.usuario ?? '').trim();
  const senha = String(corpo?.senha ?? '');
  const confere =
    usuario === String(ADMIN_USUARIO).trim() && (await conferirSenha(senha, ADMIN_SENHA_HASH));

  if (!confere) {
    await registrarTentativa(env, ip);
    // A mesma resposta para usuário errado e senha errada: dizer qual dos dois
    // falhou entrega metade da informação a quem está tentando adivinhar.
    return erro('Usuário ou senha não conferem.', 401);
  }

  await limparTentativas(env, ip);
  const token = await criarToken(usuario, SESSAO_SEGREDO);
  return json({ usuario }, 200, { 'set-cookie': cookieSessao(token, ehSeguro(url)) });
}

function sair(url) {
  return json({ ok: true }, 200, { 'set-cookie': cookieApagado(ehSeguro(url)) });
}

/* ------------------------------------------------------------ entrada */

export async function tratarApi(request, env, url) {
  const rota = url.pathname.replace(/^\/api\/?/, '');

  if (rota === 'login') {
    if (request.method !== 'POST') return erro('Método não permitido.', 405);
    if (!origemConfere(request, url)) return erro('Pedido de origem desconhecida.', 403);
    return entrar(request, env, url);
  }

  // TEMPORÁRIO — remover assim que o painel entrar.
  //
  // Serve para saber se os segredos que o painel da Cloudflare guarda são os
  // mesmos que chegam aqui. Não devolve segredo nenhum:
  //
  //   - dos valores, só o comprimento;
  //   - do hash, também o sal, que por definição não é secreto: ele é guardado
  //     junto do hash justamente para poder ser lido, e sozinho não permite
  //     descobrir nem conferir senha alguma.
  //
  // Nada aqui ajuda a adivinhar a senha, o usuário ou o segredo da sessão.
  if (rota === 'diagnostico') {
    const tamanho = (v) => (v == null ? null : String(v).length);
    const sal = String(env.ADMIN_SENHA_HASH ?? '')
      .replace(/\s+/g, '')
      .split('$')[2] ?? null;
    // Autoteste: gera um hash de uma senha inventada aqui mesmo e confere.
    // Nada disso tem relação com a senha de verdade. Se o PBKDF2 falhar neste
    // runtime — por limite de iterações, por exemplo —, aparece aqui o motivo,
    // em vez de virar um silencioso "senha não confere".
    const autoteste = async (iteracoes) => {
      const inventada = 'senha-inventada-para-o-autoteste';
      try {
        const h = await gerarHashSenha(inventada, iteracoes);
        return { iteracoes, ok: await conferirSenha(inventada, h) };
      } catch (e) {
        return { iteracoes, ok: false, erro: String((e && e.message) || e) };
      }
    };

    return json({
      ADMIN_USUARIO: { tamanho: tamanho(env.ADMIN_USUARIO) },
      ADMIN_SENHA_HASH: { tamanho: tamanho(env.ADMIN_SENHA_HASH), sal },
      SESSAO_SEGREDO: { tamanho: tamanho(env.SESSAO_SEGREDO) },
      pbkdf2: [await autoteste(210000), await autoteste(100000), await autoteste(50000)],
    });
  }

  const sessao = await sessaoDe(request, env);
  if (!sessao) return erro('Entre no painel para continuar.', 401);

  if (rota === 'eu') return json({ usuario: sessao.u });

  if (rota === 'sair') {
    if (request.method !== 'POST') return erro('Método não permitido.', 405);
    return sair(url);
  }

  // Daqui para baixo tudo grava: além do cookie, o pedido tem de vir da
  // própria página do painel.
  const gravando = request.method !== 'GET';
  if (gravando && !origemConfere(request, url)) return erro('Pedido de origem desconhecida.', 403);

  try {
    return await rotasDoPainel(request, env, rota, gravando);
  } catch (e) {
    if (e instanceof ErroDeDados) return erro(e.message, 400);
    console.error('falha no painel:', e?.stack ?? e);
    return erro('Não consegui salvar agora. Tente de novo.', 500);
  }
}

async function corpoJson(request) {
  try {
    return await request.json();
  } catch {
    throw new ErroDeDados('Pedido inválido.');
  }
}

async function rotasDoPainel(request, env, rota, gravando) {
  const partes = rota.split('/').filter(Boolean);

  /* ---------------------------------------------------------- conteúdo */
  if (partes[0] === 'conteudo') {
    if (!gravando && partes.length === 1) return json(await lerConteudoBruto(env));
    if (request.method === 'PUT' && partes.length === 2) {
      const dados = validarSecao(partes[1], await corpoJson(request));
      await gravarSecao(env, partes[1], dados);
      return json({ ok: true, secao: partes[1] });
    }
  }

  /* ------------------------------------------------------------ vídeos */
  if (partes[0] === 'videos') {
    if (!gravando && partes.length === 1) return json(await listarVideos(env));

    if (request.method === 'POST' && partes.length === 1) {
      const v = validarVideo(await corpoJson(request));
      return json({ ok: true, id: await incluirVideo(env, v) }, 201);
    }
    if (request.method === 'POST' && partes[1] === 'ordem') {
      const corpo = await corpoJson(request);
      const secao = String(corpo?.secao ?? '');
      const ids = Array.isArray(corpo?.ids) ? corpo.ids.map(idValido) : [];
      if (!ids.length) throw new ErroDeDados('Nada para reordenar.');
      await reordenarVideos(env, secao, ids);
      return json({ ok: true });
    }
    if (request.method === 'PUT' && partes.length === 2) {
      const id = idValido(partes[1]);
      const v = validarVideo(await corpoJson(request));
      if (!(await alterarVideo(env, id, v))) return erro('Vídeo não encontrado.', 404);
      return json({ ok: true });
    }
    if (request.method === 'DELETE' && partes.length === 2) {
      if (!(await excluirVideo(env, idValido(partes[1])))) return erro('Vídeo não encontrado.', 404);
      return json({ ok: true });
    }
  }

  /* ------------------------------------------------------------ avisos */
  if (partes[0] === 'avisos') {
    if (!gravando && partes.length === 1) return json(await listarAvisos(env));

    if (request.method === 'POST' && partes.length === 1) {
      const a = validarAviso(await corpoJson(request));
      return json({ ok: true, id: await incluirAviso(env, a) }, 201);
    }
    if (request.method === 'PUT' && partes.length === 3 && partes[2] === 'ativo') {
      const corpo = await corpoJson(request);
      if (!(await ligarAviso(env, idValido(partes[1]), !!corpo?.ativo))) return erro('Aviso não encontrado.', 404);
      return json({ ok: true });
    }
    if (request.method === 'DELETE' && partes.length === 2) {
      if (!(await excluirAviso(env, idValido(partes[1])))) return erro('Aviso não encontrado.', 404);
      return json({ ok: true });
    }
  }

  return erro('Rota não encontrada.', 404);
}
