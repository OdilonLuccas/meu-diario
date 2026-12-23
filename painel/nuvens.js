// Conectar a sincronização a uma nuvem: OneDrive, Google Drive ou Dropbox.
// O botão abre, numa aba, a página de autorização do próprio serviço (Microsoft, Google, Dropbox). Quem recebe a
// permissão é o rclone, que fica esperando aqui no computador (127.0.0.1:53682). A permissão vai para uma
// configuração só do diário, .estado/rclone.conf, que só este usuário do computador abre.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { CODIGO, erro, gravar } from "./comum.js";

export const SERVICOS = {
  onedrive: { nome: "OneDrive", tipo: "onedrive" },
  // drive.file: o diário só enxerga a pasta que ele mesmo criou, não os outros arquivos do Drive
  drive: { nome: "Google Drive", tipo: "drive", extra: { scope: "drive.file" } },
  dropbox: { nome: "Dropbox", tipo: "dropbox" },
};
export const CONFIG_RCLONE = path.join(CODIGO, ".estado", "rclone.conf");
const REMOTO = "nuvem";
export const PASTA_NA_NUVEM = `${REMOTO}:MeuDiario`;

// No Windows e no celular, o rclone vai junto com o programa; no Linux, é o do sistema.
export const rclone = () => {
  if (process.platform === "android") return process.env.MEUDIARIO_RCLONE || "rclone";
  const junto = path.join(CODIGO, "rclone", "rclone.exe");
  return process.platform === "win32" && fs.existsSync(junto) ? junto : "rclone";
};
export const ambienteRclone = () => ({ ...process.env, RCLONE_CONFIG: CONFIG_RCLONE });

/* ---------- a autorização em andamento (uma por vez) ---------- */
let pedido = null; // { servico, filho, url, token, erro }

export function comecar(servico) {
  const s = SERVICOS[servico];
  if (!s) throw erro(400, "Serviço desconhecido.");
  pedido?.filho?.kill();
  const args = ["authorize", s.tipo];
  if (s.extra) args.push(Buffer.from(JSON.stringify(s.extra)).toString("base64url"));
  args.push("--auth-no-open-browser"); // quem abre a aba é a página do diário
  const p = { servico, filho: spawn(rclone(), args, { env: ambienteRclone(), windowsHide: true }) };
  pedido = p;
  let saida = "",
    avisos = "";
  p.filho.stdout.on("data", (d) => (saida += d));
  const desiste = setTimeout(() => p.filho.kill(), 10 * 60_000); // 10 minutos para permitir
  return new Promise((ok, falha) => {
    p.filho.stderr.on("data", (d) => {
      avisos += d;
      const m = /(http:\/\/127\.0\.0\.1:53682\/auth\?state=[\w-]+)/.exec(avisos);
      if (m && !p.url) ok((p.url = m[1]));
    });
    p.filho.on("error", () => {
      p.erro = "O rclone não está instalado neste computador.";
      falha(erro(500, p.erro));
    });
    p.filho.on("exit", () => {
      clearTimeout(desiste);
      const m = /--->\s*(\{[\s\S]*?\})\s*<---/.exec(saida);
      try {
        p.token = m && JSON.parse(m[1]);
      } catch {}
      if (!p.token) {
        p.erro ||= /address already in use/i.test(avisos)
          ? "Outra conexão já está aberta. Feche a outra aba e tente de novo."
          : "A conexão não terminou. Tente de novo.";
        falha(erro(502, p.erro));
      }
    });
  });
}
export const espera = () =>
  !pedido ? { erro: "Nenhuma conexão em andamento." } : pedido.token ? { pronto: true } : { erro: pedido.erro || "" };

// Grava o remoto "nuvem" com a permissão recebida. Devolve onde fica a pasta do diário.
export async function guardarConexao(servico) {
  if (!pedido?.token || pedido.servico !== servico) {
    // já conectada antes (por exemplo, a senha estava errada e a pessoa tentou de novo)
    const antes = fs.existsSync(CONFIG_RCLONE) ? fs.readFileSync(CONFIG_RCLONE, "utf8") : "";
    if (SERVICOS[servico] && antes.includes(`type = ${SERVICOS[servico].tipo}\n`))
      return { remoto: PASTA_NA_NUVEM, servico };
    throw erro(400, "Conecte a nuvem antes.");
  }
  const s = SERVICOS[servico],
    token = pedido.token;
  const campos = { type: s.tipo, ...(s.extra || {}), token: JSON.stringify(token) };
  if (s.tipo === "onedrive") {
    // o OneDrive precisa saber qual "drive" da conta usar: o principal
    const r = await fetch("https://graph.microsoft.com/v1.0/me/drive", {
      headers: { Authorization: `Bearer ${token.access_token}` },
      signal: AbortSignal.timeout(20_000),
    }).catch(() => null);
    const d = r?.ok ? await r.json() : null;
    if (!d?.id) throw erro(502, "O OneDrive não respondeu. Tente de novo.");
    Object.assign(campos, { drive_id: d.id, drive_type: d.driveType || "personal" });
  }
  const texto = `[${REMOTO}]\n${Object.entries(campos)
    .map(([k, v]) => `${k} = ${String(v).replace(/[\r\n]/g, "")}`)
    .join("\n")}\n`;
  fs.mkdirSync(path.dirname(CONFIG_RCLONE), { recursive: true, mode: 0o700 });
  await gravar(CONFIG_RCLONE, texto, 0o600);
  pedido = null;
  return { remoto: PASTA_NA_NUVEM, servico };
}
