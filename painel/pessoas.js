// Os perfis: nome, senha embaralhada e a entrada (login). Cada pessoa tem a própria pasta de anotações.
//   npm run nova-senha -- "Nome"    cria outra senha para quem esqueceu
import { createHash, createHmac, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { CODIGO, erro, gravar } from "./comum.js";

const ARQUIVO = path.join(CODIGO, ".estado/pessoas.json"),
  DIAS = 90;
const embaralha = promisify(scrypt);

// Lê sempre do arquivo: a senha pode ter sido trocada pelo terminal.
async function ler() {
  const t = await fs.readFile(ARQUIVO, "utf8").catch((e) => {
    if (e.code === "ENOENT") return null;
    throw e;
  });
  return t ? JSON.parse(t) : { segredo: randomBytes(32).toString("hex"), convite: novoCodigo(), pessoas: [] };
}
let fila = Promise.resolve(); // uma mudança por vez
const muda = (f) =>
  (fila = fila
    .catch(() => {})
    .then(async () => {
      const d = await ler(),
        r = await f(d);
      await fs.mkdir(path.dirname(ARQUIVO), { recursive: true, mode: 0o700 });
      await gravar(ARQUIVO, JSON.stringify(d, null, 2), 0o600);
      return r;
    }));
// Sem letras e números que se confundem (0 e O, 1 e I)
function novoCodigo() {
  const letras = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 8 }, () => letras[randomInt(letras.length)]).join("");
}

export const todos = async () => (await ler()).pessoas.map(({ id, nome, dono }) => ({ id, nome, dono: !!dono }));
export const convite = async () => (await ler()).convite;
export const trocarConvite = () => muda((d) => void (d.convite = novoCodigo()));

/* ---------- limite de tentativas ---------- */
const erros = new Map(); // chave: horários das tentativas
function tenta(chave, limite = 5) {
  const agora = Date.now(),
    l = (erros.get(chave) || []).filter((t) => agora - t < 15 * 60_000);
  if (l.length >= limite) throw erro(429, "Muitas tentativas. Espere 15 minutos.");
  erros.set(chave, [...l, agora]); // conta antes de conferir, para tentativas juntas não passarem do limite
}

/* ---------- criar, entrar e mudar ---------- */
const igual = (a, b) => a.localeCompare(b, "pt-BR", { sensitivity: "base" }) === 0;
function confereNome(d, nome, menos) {
  const n = (nome || "").normalize("NFC").replace(/\s+/g, " ").trim();
  if (!/^[\p{L}\p{N}][\p{L}\p{N} .'-]{0,29}$/u.test(n)) throw erro(400, "Use um nome de até 30 letras.");
  if (d.pessoas.some((p) => p.id !== menos && igual(p.nome, n))) throw erro(400, "Já existe um perfil com esse nome.");
  return n;
}
async function senhaNova(senha, repetida) {
  if (senha.length < 8) throw erro(400, "Use uma senha com 8 letras ou números, no mínimo.");
  if (senha.length > 200) throw erro(400, "Essa senha é grande demais.");
  if (senha !== repetida) throw erro(400, "As duas senhas não são iguais.");
  const sal = randomBytes(16).toString("hex");
  return { sal, hash: (await embaralha(senha, sal, 64)).toString("hex") };
}
const confere = async (p, senha) =>
  timingSafeEqual(Buffer.from(p.hash, "hex"), await embaralha(senha.slice(0, 200), p.sal, 64));

// O primeiro perfil é o do dono: fica com o diário que já existe. Os outros precisam do código de convite.
export const criar = (f, noCelular) =>
  muda(async (d) => {
    const primeiro = !d.pessoas.length;
    if (primeiro && noCelular) throw erro(403, "O primeiro perfil precisa ser criado no computador.");
    if (!primeiro) {
      const c = (f.get("convite") || "").trim().toUpperCase();
      if (c !== d.convite) {
        tenta("convite", 10);
        throw erro(403, "Código de convite errado. Peça o código a quem cuida do diário.");
      }
    }
    const nome = confereNome(d, f.get("nome")),
      senha = await senhaNova(f.get("senha") || "", f.get("repetida"));
    const p = { id: randomBytes(8).toString("hex"), nome, ...senha, versao: 1, ...(primeiro && { dono: true }) };
    d.pessoas.push(p);
    return p;
  });

const NINGUEM = { sal: "0".repeat(32), hash: "0".repeat(128) };
export async function entrar(nome, senha) {
  const chave = "senha:" + nome.trim().toLowerCase().slice(0, 40);
  tenta("todos", 60);
  tenta(chave);
  const p = (await ler()).pessoas.find((x) => igual(x.nome, nome.trim()));
  if (!(await confere(p || NINGUEM, senha)) || !p) throw erro(403, "Nome ou senha errados.");
  erros.delete(chave);
  return p;
}
export const mudarEmail = (id, email) =>
  muda((d) => {
    const e = (email || "").trim().toLowerCase();
    if (e && !/^[^\s@<>"]{1,64}@[^\s@<>"]{1,180}\.[a-z]{2,}$/.test(e)) throw erro(400, "Esse e-mail não parece certo.");
    d.pessoas.find((p) => p.id === id).email = e;
  });
// Sair sozinho depois de um tempo sem usar (minutos; 0 = só ao clicar em Sair). Vale para este computador.
export const TEMPOS = [0, 15, 30, 60, 240];
export const mudarInativo = (id, min) =>
  muda((d) => {
    if (!TEMPOS.includes(+min)) throw erro(400, "Escolha um dos tempos da lista.");
    d.pessoas.find((p) => p.id === id).inativo = +min;
  });
export const emailDe = async (id) => (await ler()).pessoas.find((p) => p.id === id)?.email || "";

/* ---------- esqueci a senha: um código de 6 números, enviado por e-mail ---------- */
const codigos = new Map(); // id: { h, ate, erros }
const resumo = (t) => createHash("sha256").update(t).digest("hex");
export async function pedirCodigo(nome) {
  tenta("codigo:" + nome.trim().toLowerCase().slice(0, 40), 3);
  tenta("codigos", 10);
  const p = (await ler()).pessoas.find((x) => igual(x.nome, nome.trim()));
  if (!p) throw erro(404, "Não achei esse nome.");
  if (!p.email) throw erro(400, "Esse perfil não tem e-mail de recuperação.");
  const codigo = String(randomInt(1e6)).padStart(6, "0");
  codigos.set(p.id, { h: resumo(codigo), ate: Date.now() + 15 * 60_000, erros: 0 });
  return { p, codigo };
}
export const trocarComCodigo = (nome, codigo, senha, repetida) =>
  muda(async (d) => {
    const p = d.pessoas.find((x) => igual(x.nome, (nome || "").trim())),
      c = p && codigos.get(p.id);
    if (!c || c.ate < Date.now() || c.erros >= 5) throw erro(403, "O código venceu. Peça outro.");
    const certo = timingSafeEqual(Buffer.from(resumo((codigo || "").trim())), Buffer.from(c.h));
    if (!certo) {
      c.erros++;
      throw erro(403, "Código errado.");
    }
    Object.assign(p, await senhaNova(senha, repetida), { versao: p.versao + 1 }); // os outros aparelhos saem
    codigos.delete(p.id);
    return p;
  });

/* ---------- a conta do perfil principal, que viaja pela sincronia ---------- */
export const limitar = (chave, limite) => tenta(chave, limite);
// Confere a senha do perfil principal (para ligar a sincronia, que tranca a chave com ela).
export async function conferirSenhaDoDono(senha) {
  tenta("dono", 5);
  const p = (await ler()).pessoas.find((x) => x.dono);
  if (!p || !(await confere(p, senha || ""))) throw erro(403, "Senha errada.");
  erros.delete("dono");
  return p;
}
export async function conferirConta(c, nome, senha) {
  if (!igual(c.nome, (nome || "").trim()) || !(await confere(c, senha || "")))
    throw erro(403, "Nome ou senha errados.");
}
export const criarDeConta = (c) =>
  muda((d) => {
    if (d.pessoas.length) throw erro(409, "Este computador já tem perfis.");
    const p = { id: c.id, nome: c.nome, sal: c.sal, hash: c.hash, versao: c.versao, email: c.email || "", dono: true };
    d.pessoas.push(p);
    return p;
  });
// Veio de outro computador: nome, senha ou e-mail mudaram lá.
export const aplicarConta = (c) =>
  muda((d) => {
    const p = d.pessoas.find((x) => x.dono);
    if (!p || p.id !== c.id) return;
    const outro = d.pessoas.find((x) => x.id !== p.id && igual(x.nome, c.nome));
    Object.assign(p, {
      nome: outro ? p.nome : c.nome,
      sal: c.sal,
      hash: c.hash,
      versao: c.versao,
      email: c.email || "",
    });
  });

export const mudarNome = (id, nome) =>
  muda((d) => void (d.pessoas.find((p) => p.id === id).nome = confereNome(d, nome, id)));
export const mudarSenha = (id, atual, nova, repetida) =>
  muda(async (d) => {
    const p = d.pessoas.find((x) => x.id === id);
    tenta("troca:" + id);
    if (!(await confere(p, atual))) throw erro(403, "A senha atual está errada.");
    Object.assign(p, await senhaNova(nova, repetida), { versao: p.versao + 1 }); // os outros aparelhos saem
    return p;
  });

/* ---------- a entrada guardada no navegador ---------- */
const assina = (segredo, t) => createHmac("sha256", segredo).update(t).digest("hex");
const fim = (noCelular) => `; Path=/; HttpOnly; SameSite=Lax${noCelular ? "; Secure" : ""}`;
// Com "sair sozinho", a entrada vale só esse tempo e é renovada enquanto a pessoa usa o diário.
// O cookie "inativo" (sem segredo) avisa a página, que sai sozinha se ficar parada (js/dicas.js).
const validade = (p) => (p.inativo ? p.inativo * 6e4 : DIAS * 864e5);
export async function entrada(p, noCelular) {
  const t = `${p.id}.${p.versao}.${Date.now() + validade(p)}`;
  return [
    `perfil=${t}.${assina((await ler()).segredo, t)}; Max-Age=${DIAS * 86400}${fim(noCelular)}`,
    `inativo=${p.inativo || 0}; Max-Age=${DIAS * 86400}; Path=/; SameSite=Lax${noCelular ? "; Secure" : ""}`,
  ];
}
export const saida = (noCelular) => [`perfil=; Max-Age=0${fim(noCelular)}`, "inativo=; Max-Age=0; Path=/"];
export async function quem(req) {
  const [, t, id, versao, ate, marca] =
    (req.headers.cookie || "").match(/(?:^|; )perfil=(([0-9a-f]{16})\.(\d+)\.(\d{13}))\.([0-9a-f]{64})(?:;|$)/) || [];
  if (!marca || +ate < Date.now()) return null;
  const d = await ler();
  if (!timingSafeEqual(Buffer.from(marca), Buffer.from(assina(d.segredo, t)))) return null;
  const p = d.pessoas.find((x) => x.id === id && x.versao === +versao);
  if (!p) return null;
  const falta = +ate - Date.now(),
    v = validade(p);
  // renova a cada minuto de uso com "sair sozinho" (e na hora, se o tempo acabou de ser encurtado); senão, na metade
  return { ...p, renovar: p.inativo ? falta < v - 6e4 || falta > v + 6e4 : falta < v / 2 };
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const nome = process.argv.slice(2).join(" ").trim(),
    senha = `${novoCodigo().slice(0, 5)}-${novoCodigo().slice(0, 5)}`;
  const achou = await muda(async (d) => {
    const p = d.pessoas.find((x) => igual(x.nome, nome));
    if (p) Object.assign(p, await senhaNova(senha, senha), { versao: p.versao + 1 });
    return p;
  });
  console.log(
    achou
      ? `Senha nova de ${achou.nome}: ${senha}\nEntre com ela e troque em Ajustes, Meu perfil.`
      : `Não achei esse nome. Perfis: ${(await todos()).map((p) => p.nome).join(", ") || "nenhum"}.`,
  );
}
