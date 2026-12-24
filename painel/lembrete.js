// O lembrete para escrever: um aviso por dia, no horário escolhido, só se o dia ainda não tiver nada escrito.
// Quem chama este arquivo na hora certa é o systemd do Linux. No celular, é o próprio aplicativo (Lembrete.java):
// ele lê .estado/lembrete.json ({ hora, ligado, escrever, estudos }) e olha a pasta posts.
// Na mesma hora vêm os avisos das metas com "Me lembrar" e, se escolhido, os de Estudos (revisões e prova).
import { execFile, spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { agora, erro, gravar, lerDados, RAIZ } from "./comum.js";
import { listar } from "./dados.js";
import { progresso } from "../config/metas.js";
import { lembretesDeEstudos } from "../config/estudos.js";
import { avisoDaSemana, domingoDaSemana, resumoDaSemana } from "../config/semana.js";

const ESTADO = path.join(RAIZ, ".estado"),
  ESCOLHA = path.join(ESTADO, "lembrete.json"),
  METAS = path.join(ESTADO, "lembrar-metas.json"),
  ESTUDOS = path.join(ESTADO, "lembrar-estudos.json"),
  SEMANA = path.join(ESTADO, "resumo-semana.json"), // o aviso do domingo (o celular só lê)
  UNIDADES = path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config"), "systemd/user"),
  TIMER = "meudiario-lembrete.timer";
const roda = promisify(execFile);
const ANDROID = process.platform === "android";
const escolha = async () => JSON.parse(await fs.readFile(ESCOLHA, "utf8").catch(() => "{}"));
const systemctl = (...a) =>
  roda("systemctl", ["--user", ...a]).catch((e) => {
    console.error(e.stderr || e.message);
    throw erro(500, "Não consegui mudar o lembrete neste computador.");
  });

// escrever e estudos: o que o aviso lembra (os dois, se nunca foi escolhido)
export async function lerLembrete() {
  const {
    hora = "20:00",
    ligado: noCelular,
    escrever = true,
    estudos = true,
    metas = true,
    semana = true,
  } = await escolha();
  if (ANDROID) return { hora, ligado: !!noCelular, escrever, estudos, metas, semana };
  const ligado = await roda("systemctl", ["--user", "is-active", TIMER]).then(
    () => true,
    () => false,
  );
  return { hora, ligado, escrever, estudos, metas, semana };
}

export async function ligarLembrete(hora, { escrever = true, estudos = true, metas = true, semana = true } = {}) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) throw erro(400, "Escolha um horário.");
  if (!escrever && !estudos && !metas && !semana)
    throw erro(400, "Escolha pelo menos uma coisa para lembrar, ou use Desligar tudo.");
  await fs.mkdir(ESTADO, { recursive: true, mode: 0o700 });
  if (ANDROID) return gravar(ESCOLHA, JSON.stringify({ hora, ligado: true, escrever, estudos, metas, semana }));
  await fs.mkdir(UNIDADES, { recursive: true });
  await gravar(
    path.join(UNIDADES, "meudiario-lembrete.service"),
    // KillMode: o blog aberto pelo aviso continua ligado depois que o aviso termina
    `[Unit]\nDescription=Lembrete do Meu Diário\n\n[Service]\nType=oneshot\nKillMode=process\nWorkingDirectory=${RAIZ}\nExecStart="${process.execPath}" painel/lembrete.js\n`,
  );
  await gravar(
    path.join(UNIDADES, TIMER),
    `[Unit]\nDescription=Horário do lembrete do Meu Diário\n\n[Timer]\nOnCalendar=*-*-* ${hora}\nPersistent=true\n\n[Install]\nWantedBy=timers.target\n`,
  );
  await systemctl("daemon-reload");
  await systemctl("enable", TIMER);
  await systemctl("restart", TIMER);
  await gravar(ESCOLHA, JSON.stringify({ hora, escrever, estudos, metas }));
}
export const desligarLembrete = async () =>
  ANDROID
    ? gravar(ESCOLHA, JSON.stringify({ ...(await escolha()), ligado: false }))
    : systemctl("disable", "--now", TIMER);

// As metas com "Me lembrar": [{ titulo, quando: "dia" | "segunda", texto }]. Gravado a cada montagem, para o
// aplicativo do celular (Lembrete.java) ler na hora do aviso.
export async function lembretesDeMetas() {
  const [metas, livros, filmes, textos] = await Promise.all(["metas", "livros", "filmes", "diario"].map(listar));
  return metas
    .filter(
      (m) => ["todo dia", "toda segunda-feira"].includes(m.lembrar) && !["concluída", "pausada"].includes(m.situacao),
    )
    .map((m) => {
      const p = progresso(m, { livros, filmes, textos });
      const falta = p && !p.pronto ? `faltam ${p.alvo - p.feito}${p.unidade ? " " + p.unidade : ""}` : "";
      return {
        titulo: `${m.icone ? m.icone + " " : ""}${m.titulo}`.slice(0, 80),
        quando: m.lembrar === "todo dia" ? "dia" : "segunda",
        texto:
          [p ? `${p.feito} de ${p.alvo}` : "", falta, p?.ritmo && !p.ritmo.emDia ? "para ficar em dia" : ""]
            .filter(Boolean)
            .join(", ")
            .replace(", para", " para") || "Lembrete da sua meta.",
      };
    });
}
export async function gravarLembretesDeMetas() {
  await fs.mkdir(ESTADO, { recursive: true, mode: 0o700 }); // num diário novo a pasta ainda não existe
  await gravar(METAS, JSON.stringify(await lembretesDeMetas().catch(() => [])));
  const estudos = await listar("estudos").catch(() => []),
    rotina = (await lerDados("site").catch(() => ({}))).rotina;
  await gravar(ESTUDOS, JSON.stringify(lembretesDeEstudos(estudos, agora().slice(0, 10), 60, rotina)));
  await gravar(SEMANA, JSON.stringify(avisoDaSemana(await semanaDe(domingoDaSemana(agora().slice(0, 10))))));
}
// O resumo da semana que termina no domingo dado (os dados de agora)
export async function semanaDe(domingo) {
  const [textos, estudos, livros, filmes] = await Promise.all(
    ["diario", "estudos", "livros", "filmes"].map((t) => listar(t).catch(() => [])),
  );
  return resumoDaSemana({ textos, estudos, livros, filmes }, domingo);
}

// Mostra o aviso e espera o clique, por até 3 horas.
export async function avisar() {
  if (ANDROID) return; // o teste no celular é o aplicativo que mostra (a página chama MeuDiarioApp.lembrete)
  const aviso = await roda(
    "notify-send",
    [
      "--app-name=Meu Diário",
      "--icon=accessories-text-editor",
      "--expire-time=0",
      "--action=default=Escrever agora",
      "Como foi hoje?",
      "Uma frase já basta.",
    ],
    { timeout: 3 * 60 * 60_000 },
  ).catch((e) => {
    if (e.killed) return { stdout: "" };
    throw e;
  });
  if (aviso.stdout.trim() === "default")
    spawn(path.join(RAIZ, "abrir.sh"), { detached: true, stdio: "ignore" }).unref();
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const { hora } = await lerLembrete(),
    [hoje, relogio] = agora().split(" ");
  // Se o computador ligou só no dia seguinte, o aviso de ontem não interessa mais.
  if (relogio.slice(0, 5) < hora) console.log("Ainda não é hora.");
  else {
    const { escrever, estudos, metas, semana } = await lerLembrete();
    // no domingo, o resumo da semana
    if (semana && new Date().getDay() === 0) {
      const a = avisoDaSemana(await semanaDe(hoje));
      roda("notify-send", ["--app-name=Meu Diário", "--icon=x-office-calendar", a.titulo, a.texto]).catch(() => {});
    }
    // as metas com "Me lembrar" (todo dia, ou só às segundas)
    const segunda = new Date().getDay() === 1;
    for (const m of metas ? await lembretesDeMetas().catch(() => []) : [])
      if (m.quando === "dia" || segunda)
        roda("notify-send", ["--app-name=Meu Diário", "--icon=emblem-default", `Meta: ${m.titulo}`, m.texto]).catch(
          () => {},
        );
    if (estudos)
      for (const e of lembretesDeEstudos(
        await listar("estudos").catch(() => []),
        hoje,
        1,
        (await lerDados("site").catch(() => ({}))).rotina,
      ))
        roda("notify-send", ["--app-name=Meu Diário", "--icon=accessories-dictionary", e.titulo, e.texto]).catch(
          () => {},
        );
    if (!escrever) console.log("Lembrete de escrever desligado.");
    else if ((await listar("diario")).some((t) => t.data === hoje)) console.log("Hoje já tem algo escrito.");
    else await avisar();
  }
}
