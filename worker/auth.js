/**
 * Entrada do painel: senha e sessão.
 *
 * Três regras que valem a pena entender antes de mexer aqui:
 *
 * 1. A senha nunca é guardada. O que fica no servidor é o resultado de passá-la
 *    por PBKDF2 com um sal próprio. Quem puser as mãos no segredo não consegue
 *    ler a senha de volta.
 * 2. O segredo não mora no repositório. Ele é cadastrado como "secret" do
 *    Worker, pelo painel da Cloudflare ou pela linha de comando.
 * 3. A comparação é em tempo constante. Comparar com === vaza, pelo tempo de
 *    resposta, quantos caracteres bateram.
 */

// O runtime da Cloudflare recusa mais do que isto, com a mensagem
// "Pbkdf2 failed: iteration counts above 100000 are not supported".
// É menos do que o OWASP recomenda hoje para PBKDF2-SHA256, mas é o teto da
// plataforma — e aqui ele vem acompanhado de sal próprio por senha e de uma
// trava de cinco tentativas por quinze minutos, que é o que de fato segura
// um ataque de adivinhação contra um painel de um usuário só.
const MAX_ITERACOES = 100000;
const ITERACOES = MAX_ITERACOES;
const VALIDADE_SESSAO_S = 8 * 60 * 60; // 8 horas
const JANELA_TENTATIVAS_MIN = 15;
const MAX_TENTATIVAS = 5;

const enc = new TextEncoder();

/* ------------------------------------------------------------ base64url */

export function paraB64url(bytes) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function deB64url(txt) {
  const b64 = txt.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

/** Compara sem deixar o tempo de resposta contar quantos bytes bateram. */
export function iguaisEmTempoConstante(a, b) {
  if (a.length !== b.length) return false;
  let diferenca = 0;
  for (let i = 0; i < a.length; i++) diferenca |= a[i] ^ b[i];
  return diferenca === 0;
}

/* ------------------------------------------------------------ senha */

async function derivar(senha, sal, iteracoes) {
  const chave = await crypto.subtle.importKey('raw', enc.encode(senha), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: iteracoes }, chave, 256);
  return new Uint8Array(bits);
}

/** Formato guardado: pbkdf2, iterações, sal e hash, separados por cifrão. */
export async function gerarHashSenha(senha, iteracoes = ITERACOES) {
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derivar(senha, sal, iteracoes);
  return ['pbkdf2', iteracoes, paraB64url(sal), paraB64url(hash)].join('$');
}

/**
 * Diz se o texto tem a cara de um hash nosso. Serve para avisar que o valor
 * cadastrado no servidor veio truncado ou colado errado — um engano de
 * configuração que, sem esse aviso, se disfarça de "senha incorreta" e custa
 * muito tempo para descobrir. Não diz nada sobre a senha em si.
 */
/**
 * Tira TODO espaço em branco, não só das pontas. Um hash nunca tem espaço
 * dentro, e copiar da tela um texto que quebrou em duas linhas pode trazer
 * uma quebra no meio — que, sem isto, invalidaria o valor silenciosamente.
 */
function limpar(valor) {
  return String(valor ?? '').replace(/\s+/g, '');
}

export function problemaDoHash(guardado) {
  const partes = limpar(guardado).split('$');
  if (partes.length !== 4 || partes[0] !== 'pbkdf2') {
    return 'não está no formato esperado — provavelmente foi colado incompleto';
  }
  const iteracoes = Number(partes[1]);
  if (!Number.isInteger(iteracoes) || iteracoes < 10000) {
    return 'tem um número de iterações inválido';
  }
  if (iteracoes > MAX_ITERACOES) {
    return `foi gerado com ${iteracoes} iterações, acima das ${MAX_ITERACOES} que este servidor aceita — gere o hash de novo`;
  }
  // Sal de 16 bytes e hash de 32 bytes, em base64url: 22 e 43 caracteres.
  if (!/^[A-Za-z0-9_-]{22}$/.test(partes[2]) || !/^[A-Za-z0-9_-]{43}$/.test(partes[3])) {
    return 'está truncado — falta parte da linha';
  }
  return null;
}

export function pareceHash(guardado) {
  return problemaDoHash(guardado) === null;
}

export async function conferirSenha(senha, guardado) {
  const partes = limpar(guardado).split('$');
  if (partes.length !== 4 || partes[0] !== 'pbkdf2') return false;
  const iteracoes = Number(partes[1]);
  if (!Number.isInteger(iteracoes) || iteracoes < 10000) return false;

  let sal;
  let esperado;
  try {
    sal = deB64url(partes[2]);
    esperado = deB64url(partes[3]);
  } catch {
    return false; // valor corrompido: isso sim é "não confere"
  }

  // Daqui para a frente, erro é falha do servidor, não senha errada, e por
  // isso sobe em vez de virar `false`. Engolir esta exceção já escondeu uma
  // vez um limite da plataforma, e o sintoma foi um login que recusava a
  // senha certa sem dar nenhuma pista.
  const hash = await derivar(senha, sal, iteracoes);
  return iguaisEmTempoConstante(hash, esperado);
}

/* ------------------------------------------------------------ sessão */

async function chaveHmac(segredo) {
  return crypto.subtle.importKey('raw', enc.encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}

export async function criarToken(usuario, segredo, agora = Date.now()) {
  const dados = { u: usuario, exp: Math.floor(agora / 1000) + VALIDADE_SESSAO_S };
  const corpo = paraB64url(enc.encode(JSON.stringify(dados)));
  const assinatura = new Uint8Array(await crypto.subtle.sign('HMAC', await chaveHmac(segredo), enc.encode(corpo)));
  return corpo + '.' + paraB64url(assinatura);
}

/** Devolve os dados da sessão, ou null se a assinatura não bater ou o prazo tiver passado. */
export async function lerToken(token, segredo, agora = Date.now()) {
  const [corpo, assinatura] = String(token ?? '').split('.');
  if (!corpo || !assinatura) return null;
  try {
    const esperada = new Uint8Array(await crypto.subtle.sign('HMAC', await chaveHmac(segredo), enc.encode(corpo)));
    if (!iguaisEmTempoConstante(esperada, deB64url(assinatura))) return null;
    const dados = JSON.parse(new TextDecoder().decode(deB64url(corpo)));
    if (!dados?.exp || dados.exp * 1000 < agora) return null;
    return dados;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------ cookie */

export const NOME_COOKIE = 'sessao_admin';

export function lerCookie(request, nome) {
  const bruto = request.headers.get('cookie') ?? '';
  for (const parte of bruto.split(';')) {
    const i = parte.indexOf('=');
    if (i > 0 && parte.slice(0, i).trim() === nome) return parte.slice(i + 1).trim();
  }
  return null;
}

export function cookieSessao(token, seguro = true) {
  const base = NOME_COOKIE + '=' + token + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + VALIDADE_SESSAO_S;
  return seguro ? base + '; Secure' : base;
}

export function cookieApagado(seguro = true) {
  const base = NOME_COOKIE + '=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0';
  return seguro ? base + '; Secure' : base;
}

/* ------------------------------------------------------------ força bruta */

/**
 * Cinco erros em quinze minutos e aquele IP para por ali. Não protege contra um
 * atacante com muitos endereços, mas encerra a tentativa de adivinhar senha de
 * um lugar só, que é o caso real de um site deste tamanho.
 */
export async function tentativasRecentes(env, ip) {
  const desde = new Date(Date.now() - JANELA_TENTATIVAS_MIN * 60000).toISOString();
  const linha = await env.DB.prepare('SELECT COUNT(*) AS n FROM tentativas WHERE ip = ? AND quando > ?').bind(ip, desde).first();
  return Number(linha?.n ?? 0);
}

export async function registrarTentativa(env, ip) {
  const limite = new Date(Date.now() - JANELA_TENTATIVAS_MIN * 60000).toISOString();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO tentativas (ip, quando) VALUES (?, ?)').bind(ip, new Date().toISOString()),
    env.DB.prepare('DELETE FROM tentativas WHERE quando <= ?').bind(limite),
  ]);
}

export async function limparTentativas(env, ip) {
  await env.DB.prepare('DELETE FROM tentativas WHERE ip = ?').bind(ip).run();
}

export const LIMITE_TENTATIVAS = MAX_TENTATIVAS;
