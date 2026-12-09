/**
 * Gera o hash da senha do painel.
 *
 *   node scripts/gerar-senha.mjs
 *
 * O script pergunta a senha e não a mostra enquanto você digita. Ela não é
 * guardada em lugar nenhum — nem aqui, nem no histórico do terminal, nem no
 * servidor, nem no repositório. Só o hash, do qual não dá para voltar.
 *
 * Copie a linha impressa e cadastre como secret do Worker:
 *   npx wrangler secret put ADMIN_SENHA_HASH
 */
import { createInterface } from 'node:readline';
import { gerarHashSenha } from '../worker/auth.js';

const terminal = process.stdin.isTTY === true;
const leitor = createInterface({ input: process.stdin, output: process.stdout, terminal });

// No terminal, o readline é quem desenha cada tecla digitada. Calando esse
// desenho, a senha não aparece na tela nem fica rolando para trás depois.
if (terminal) leitor._writeToOutput = () => {};

// As linhas são consumidas por um iterador, e não por duas chamadas seguidas de
// `question`: com a entrada vinda de um cano, as duas linhas chegam de uma vez
// e a segunda pergunta ficaria esperando por uma linha que já passou.
const linhas = leitor[Symbol.asyncIterator]();

async function perguntarSenha(pergunta) {
  process.stdout.write(pergunta);
  const { value, done } = await linhas.next();
  // O Enter também foi calado acima, então a quebra de linha é nossa.
  if (terminal) process.stdout.write('\n');
  if (done) {
    console.error('\nEntrada encerrada. Nada foi gerado.');
    process.exit(1);
  }
  return String(value).trim();
}

function parar(recado) {
  leitor.close();
  console.error(recado);
  process.exit(1);
}

const senha = await perguntarSenha('Senha do painel: ');
if (senha.length < 10) parar('Escolha uma senha com pelo menos 10 caracteres.');

const confere = await perguntarSenha('Repita a senha: ');
if (confere !== senha) parar('As duas senhas não são iguais. Nada foi gerado.');

leitor.close();
console.log('\nCadastre esta linha como ADMIN_SENHA_HASH:\n');
console.log(await gerarHashSenha(senha));
