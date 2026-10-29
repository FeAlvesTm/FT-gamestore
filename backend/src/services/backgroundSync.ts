import {
  estadoSync,
  estaBloqueado,
  sincronizarLote,
  buscarPendentes,
  contarPendentes,
  tamanhoDoGrupo,
  intervaloEntreRequests,
  TTL_PRECO_MS,
  BloqueadoError,
} from "./steamSync.js";

const INTERVALO_CICLO_MS = 30 * 60 * 1000;

const ATRASO_INICIAL_MS = 10 * 1000;

const MAX_POR_CICLO = 800;

const ESPERA_APOS_BLOQUEIO_MS = 30 * 60 * 1000;

let timerCiclo: NodeJS.Timeout | null = null;
let timerInicial: NodeJS.Timeout | null = null;
let pararSolicitado = false;

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function rodarCiclo(): Promise<void> {
  if (estadoSync.emAndamento) {
    console.log("[sync] ciclo anterior ainda em andamento, pulando");
    return;
  }

  if (estaBloqueado()) {
    const minutos = Math.ceil((estadoSync.bloqueadoAte - Date.now()) / 60000);
    console.log(
      `[sync] Steam bloqueou nosso IP. Tentando de novo em ${minutos} min.`,
    );
    return;
  }

  estadoSync.emAndamento = true;

  let atualizadosCiclo = 0;
  let semDadosCiclo = 0;

  try {
    const pendentes = await buscarPendentes(MAX_POR_CICLO);

    if (pendentes.length === 0) {
      const total = await contarPendentes();
      if (total === 0) {
        console.log("[sync] tudo em dia, nada a sincronizar");
      } else {
        console.log(`[sync] ${total} pendentes além do limite do ciclo`);
      }
      return;
    }

    let tamanho: number;

    try {
      tamanho = await tamanhoDoGrupo();
    } catch (erro) {
      if (erro instanceof BloqueadoError) {
        estadoSync.bloqueadoAte = Date.now() + ESPERA_APOS_BLOQUEIO_MS;
        estadoSync.ultimoErro = erro.message;
        console.warn(
          `[sync] BLOQUEADO pela Steam (HTTP ${erro.status}) no teste de lote.\n` +
            `        Aguardando ${ESPERA_APOS_BLOQUEIO_MS / 60000} min.`,
        );
        return;
      }
      throw erro;
    }

    const grupos: number[][] = [];

    for (let i = 0; i < pendentes.length; i += tamanho) {
      grupos.push(pendentes.slice(i, i + tamanho));
    }

    console.log(
      `[sync] ${pendentes.length} jogos pendentes — ${grupos.length} lotes ` +
        `de ${tamanho}`,
    );

    for (const grupo of grupos) {
      if (pararSolicitado) {
        console.log("[sync] interrompido por shutdown");
        break;
      }

      const resultado = await sincronizarLote(grupo);

      atualizadosCiclo += resultado.atualizados;
      semDadosCiclo += resultado.semDados;

      if (resultado.bloqueado) {
        console.warn(
          `[sync] BLOQUEADO pela Steam. Parando o ciclo.\n` +
            `        Já foram atualizados ${atualizadosCiclo} jogos neste ciclo.`,
        );
        break;
      }

      const processados = atualizadosCiclo + semDadosCiclo;
      const totalPendentes = pendentes.length;

      console.log(
        `[sync] ${processados}/${totalPendentes} — ` +
          `${atualizadosCiclo} atualizados, ${semDadosCiclo} sem dados`,
      );

      await intervaloEntreRequests();
    }

    estadoSync.atualizados = atualizadosCiclo;
    estadoSync.semDados = semDadosCiclo;
    estadoSync.ultimaExecucao = Date.now();

    console.log(
      `[sync] ciclo concluído — ${atualizadosCiclo} atualizados, ` +
        `${semDadosCiclo} sem dados`,
    );
  } catch (erro) {
    estadoSync.ultimoErro = erro instanceof Error ? erro.message : String(erro);
    console.error("[sync] erro no ciclo:", erro);
  } finally {
    estadoSync.emAndamento = false;
  }
}

function agendarProximo(): void {
  if (pararSolicitado) return;

  const espera = estaBloqueado()
    ? Math.max(ESPERA_APOS_BLOQUEIO_MS, estadoSync.bloqueadoAte - Date.now())
    : INTERVALO_CICLO_MS;

  timerCiclo = setTimeout(async () => {
    await rodarCiclo();
    agendarProximo();
  }, espera);

  timerCiclo.unref?.();
}

export function iniciarSyncAutomatico(): void {
  console.log("[sync] sincronização automática agendada");

  timerInicial = setTimeout(async () => {
    await rodarCiclo();
    agendarProximo();
  }, ATRASO_INICIAL_MS);

  timerInicial.unref?.();
}

export function pararSyncAutomatico(): void {
  pararSolicitado = true;

  if (timerInicial) clearTimeout(timerInicial);
  if (timerCiclo) clearTimeout(timerCiclo);

  timerInicial = null;
  timerCiclo = null;

  console.log("[sync] worker interrompido");
}

export function statusSync() {
  return {
    emAndamento: estadoSync.emAndamento,
    bloqueado: estaBloqueado(),
    bloqueadoAte:
      estadoSync.bloqueadoAte > 0
        ? new Date(estadoSync.bloqueadoAte).toISOString()
        : null,
    ultimoErro: estadoSync.ultimoErro,
    atualizadosUltimoCiclo: estadoSync.atualizados,
    semDadosUltimoCiclo: estadoSync.semDados,
    ultimaExecucao:
      estadoSync.ultimaExecucao !== null
        ? new Date(estadoSync.ultimaExecucao).toISOString()
        : null,
    ttlPrecoHoras: TTL_PRECO_MS / (60 * 60 * 1000),
  };
}

export async function forcarSync(): Promise<boolean> {
  if (estadoSync.emAndamento) return false;
  await rodarCiclo();
  return true;
}
