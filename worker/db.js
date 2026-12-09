/**
 * Banco do site (Cloudflare D1).
 *
 * Tabelas, de propósito simples:
 *   conteudo    chave -> JSON do bloco de texto de uma seção
 *   videos      um por linha, com a seção e a ordem de exibição
 *   avisos      o comunicado que aparece ao abrir a página, com início e duração
 *   tentativas  erros de senha recentes, para travar quem fica adivinhando
 *
 * A criação das tabelas e a carga inicial acontecem sozinhas, na primeira
 * visita depois de publicar. São idempotentes: rodar de novo não duplica nada.
 */
import { CONTEUDO_PADRAO, VIDEOS_PADRAO } from './conteudo-padrao.js';

const ESQUEMA = [
  `CREATE TABLE IF NOT EXISTS conteudo (
     chave TEXT PRIMARY KEY,
     valor TEXT NOT NULL,
     atualizado_em TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS videos (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     secao TEXT NOT NULL,
     youtube_id TEXT NOT NULL,
     nome TEXT NOT NULL DEFAULT '',
     detalhe TEXT NOT NULL DEFAULT '',
     capa TEXT NOT NULL DEFAULT '',
     ordem INTEGER NOT NULL DEFAULT 0
   )`,
  `CREATE INDEX IF NOT EXISTS idx_videos_secao ON videos (secao, ordem)`,
  `CREATE TABLE IF NOT EXISTS tentativas (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     ip TEXT NOT NULL,
     quando TEXT NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS idx_tentativas ON tentativas (ip, quando)`,
  `CREATE TABLE IF NOT EXISTS avisos (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     titulo TEXT NOT NULL,
     texto TEXT NOT NULL DEFAULT '',
     inicio TEXT NOT NULL,
     dias INTEGER NOT NULL DEFAULT 7,
     ativo INTEGER NOT NULL DEFAULT 1,
     criado_em TEXT NOT NULL
   )`,
];

/** Evita repetir a verificação a cada pedido dentro da mesma instância. */
let jaPreparado = false;

export async function prepararBanco(env) {
  if (jaPreparado) return;
  await env.DB.batch(ESQUEMA.map((sql) => env.DB.prepare(sql)));

  const { total } = (await env.DB.prepare('SELECT COUNT(*) AS total FROM conteudo').first()) ?? { total: 0 };
  if (!total) await carregarPadrao(env);

  jaPreparado = true;
}

/** Primeira carga: o conteúdo que já estava escrito no site. */
async function carregarPadrao(env) {
  const agora = new Date().toISOString();
  const comandos = [];

  for (const [chave, valor] of Object.entries(CONTEUDO_PADRAO)) {
    comandos.push(
      env.DB.prepare('INSERT OR IGNORE INTO conteudo (chave, valor, atualizado_em) VALUES (?, ?, ?)').bind(chave, JSON.stringify(valor), agora),
    );
  }
  for (const [secao, lista] of Object.entries(VIDEOS_PADRAO)) {
    lista.forEach((v, i) => {
      comandos.push(
        env.DB.prepare('INSERT INTO videos (secao, youtube_id, nome, detalhe, capa, ordem) VALUES (?, ?, ?, ?, ?, ?)').bind(
          secao,
          v.youtubeId,
          v.nome ?? '',
          v.detalhe ?? '',
          v.capa ?? '',
          i,
        ),
      );
    });
  }
  await env.DB.batch(comandos);
}

/**
 * Tudo o que a página precisa, numa chamada só. Se o banco falhar, devolve o
 * conteúdo padrão: o site fica no ar com o texto de sempre em vez de quebrar.
 */
export async function lerSite(env) {
  try {
    await prepararBanco(env);
    const [linhasConteudo, linhasVideos, linhasAvisos] = await env.DB.batch([
      env.DB.prepare('SELECT chave, valor FROM conteudo'),
      env.DB.prepare('SELECT secao, youtube_id, nome, detalhe, capa FROM videos ORDER BY secao, ordem, id'),
      env.DB.prepare('SELECT id, titulo, texto, inicio, dias FROM avisos WHERE ativo = 1 ORDER BY id DESC'),
    ]);

    const conteudo = { ...CONTEUDO_PADRAO };
    for (const linha of linhasConteudo.results ?? []) {
      try {
        conteudo[linha.chave] = JSON.parse(linha.valor);
      } catch {
        /* linha corrompida: fica o padrão */
      }
    }

    const videos = { alunos: [], galeria: [] };
    for (const v of linhasVideos.results ?? []) {
      (videos[v.secao] ??= []).push({ youtubeId: v.youtube_id, nome: v.nome, detalhe: v.detalhe, capa: v.capa });
    }

    return { conteudo, videos, aviso: avisoVigente(linhasAvisos.results ?? []) };
  } catch (e) {
    console.error('banco indisponível, usando o conteúdo padrão:', e?.message);
    return {
      conteudo: CONTEUDO_PADRAO,
      videos: { alunos: [...VIDEOS_PADRAO.alunos], galeria: [...VIDEOS_PADRAO.galeria] },
      aviso: null,
    };
  }
}

/**
 * O aviso mais recente que ainda está no prazo. Quem decide é o servidor: um
 * aviso vencido não chega ao navegador, então não há como ele reaparecer por
 * causa do relógio errado de quem visita.
 */
export function avisoVigente(linhas, agora = new Date()) {
  for (const a of linhas) {
    // Meia-noite no horário de Brasília (o Brasil não muda a hora desde 2019),
    // e não em UTC: senão o aviso do dia 9 já apareceria às 21h do dia 8.
    const inicio = new Date(`${a.inicio}T00:00:00-03:00`);
    if (Number.isNaN(inicio.getTime())) continue;
    const dias = Number(a.dias);
    if (!Number.isFinite(dias) || dias <= 0) continue;
    const fim = new Date(inicio.getTime() + dias * 86400000);
    if (agora >= inicio && agora < fim) {
      return { id: a.id, titulo: a.titulo, texto: a.texto, ate: fim.toISOString() };
    }
  }
  return null;
}

export async function gravarSecao(env, chave, valor) {
  await prepararBanco(env);
  await env.DB.prepare(
    `INSERT INTO conteudo (chave, valor, atualizado_em) VALUES (?, ?, ?)
     ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor, atualizado_em = excluded.atualizado_em`,
  )
    .bind(chave, JSON.stringify(valor), new Date().toISOString())
    .run();
}

/* ------------------------------------------------------------ vídeos */

export async function listarVideos(env) {
  await prepararBanco(env);
  const { results } = await env.DB.prepare('SELECT id, secao, youtube_id, nome, detalhe, capa, ordem FROM videos ORDER BY secao, ordem, id').all();
  return results ?? [];
}

export async function incluirVideo(env, v) {
  await prepararBanco(env);
  const fim = await env.DB.prepare('SELECT COALESCE(MAX(ordem), -1) + 1 AS proxima FROM videos WHERE secao = ?').bind(v.secao).first();
  const { meta } = await env.DB.prepare('INSERT INTO videos (secao, youtube_id, nome, detalhe, capa, ordem) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(v.secao, v.youtubeId, v.nome, v.detalhe, v.capa, Number(fim?.proxima ?? 0))
    .run();
  return meta?.last_row_id ?? null;
}

export async function alterarVideo(env, id, v) {
  await prepararBanco(env);
  const { meta } = await env.DB.prepare('UPDATE videos SET youtube_id = ?, nome = ?, detalhe = ?, capa = ? WHERE id = ?')
    .bind(v.youtubeId, v.nome, v.detalhe, v.capa, id)
    .run();
  return (meta?.changes ?? 0) > 0;
}

export async function excluirVideo(env, id) {
  await prepararBanco(env);
  const { meta } = await env.DB.prepare('DELETE FROM videos WHERE id = ?').bind(id).run();
  return (meta?.changes ?? 0) > 0;
}

/** Reordena uma seção inteira: a posição de cada id é a ordem gravada. */
export async function reordenarVideos(env, secao, ids) {
  await prepararBanco(env);
  await env.DB.batch(ids.map((id, i) => env.DB.prepare('UPDATE videos SET ordem = ? WHERE id = ? AND secao = ?').bind(i, id, secao)));
}

/* ------------------------------------------------------------ avisos */

export async function listarAvisos(env) {
  await prepararBanco(env);
  const { results } = await env.DB.prepare('SELECT id, titulo, texto, inicio, dias, ativo, criado_em FROM avisos ORDER BY id DESC').all();
  return results ?? [];
}

export async function incluirAviso(env, a) {
  await prepararBanco(env);
  const { meta } = await env.DB.prepare('INSERT INTO avisos (titulo, texto, inicio, dias, ativo, criado_em) VALUES (?, ?, ?, ?, 1, ?)')
    .bind(a.titulo, a.texto, a.inicio, a.dias, new Date().toISOString())
    .run();
  return meta?.last_row_id ?? null;
}

export async function ligarAviso(env, id, ativo) {
  await prepararBanco(env);
  const { meta } = await env.DB.prepare('UPDATE avisos SET ativo = ? WHERE id = ?').bind(ativo ? 1 : 0, id).run();
  return (meta?.changes ?? 0) > 0;
}

export async function excluirAviso(env, id) {
  await prepararBanco(env);
  const { meta } = await env.DB.prepare('DELETE FROM avisos WHERE id = ?').bind(id).run();
  return (meta?.changes ?? 0) > 0;
}

/** Só para o painel: o conteúdo cru de todas as seções. */
export async function lerConteudoBruto(env) {
  await prepararBanco(env);
  const { results } = await env.DB.prepare('SELECT chave, valor FROM conteudo').all();
  const saida = { ...CONTEUDO_PADRAO };
  for (const linha of results ?? []) {
    try {
      saida[linha.chave] = JSON.parse(linha.valor);
    } catch {
      /* linha corrompida: fica o padrão */
    }
  }
  return saida;
}
