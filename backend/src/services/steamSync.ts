import axios from "axios";
import { pool } from "../pool.js";

/**
 * Sincronização com a Steam — o núcleo.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * POR QUE ESTE MÓDULO EXISTE
 * ═══════════════════════════════════════════════════════════════════════════
 * O SteamSpy (fonte do catálogo inicial) devolve `price` em DÓLAR, não em
 * real. Isso está na documentação oficial: "price - current US price in
 * cents". Por isso o Terraria aparecia como R$ 9,99 no catálogo (o preço
 * em dólar) e R$ 32,99 na home (preço em BRL vindo da Steam).
 *
 * A correção definitiva é buscar o preço na fonte autoritativa — a própria
 * Steam com `cc=BR` — e gravar no banco. Uma requisição traz preço E
 * gênero, então os dois problemas se resolvem juntos.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * COMO O `price_synced_at` É USADO
 * ═══════════════════════════════════════════════════════════════════════════
 * A coluna já existia no schema e ganhou um segundo significado:
 *
 *   price_synced_at IS NULL      → preço ainda é USD (do SteamSpy)
 *   price_synced_at IS NOT NULL  → preço já foi sincronizado em BRL
 *
 * Isso permite o catálogo exibir a moeda certa para cada linha, sem
 * migration e sem coluna nova.
 */

/** Considera o preço vencido depois disso. */
export const TTL_PRECO_MS = 6 * 60 * 60 * 1000; // 6 horas

/** Considera o gênero vencido depois disso (muda pouco, então é longo). */
export const TTL_GENERO_MS = 30 * 24 * 60 * 60 * 1000; // 30 dias

const TIMEOUT_MS = 20_000;

/** Quantos appids pedir numa requisição. Testado em runtime. */
const APPIDS_POR_REQUEST = 10;

/**
 * Intervalo entre requisições.
 *
 * A Steam NÃO aceita lote de appids (responde 400), então é sempre um
 * jogo por request. Com 1000ms dá ~1 req/s: 800 jogos por ciclo em
 * ~13 minutos, sem arriscar bloqueio.
 */
const DELAY_MS = 1000;

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

// ---------------------------------------------------------------------------
// Estado do sincronizador (em memória, compartilhado)
// ---------------------------------------------------------------------------

interface EstadoSync {
  /** Rodando agora? Evita dois workers simultâneos. */
  emAndamento: boolean;
  /** Quando a Steam bloqueou (epoch ms). 0 = liberado. */
  bloqueadoAte: number;
  /** Última mensagem de erro, para o endpoint de status. */
  ultimoErro: string | null;
  /** Contadores da última execução. */
  atualizados: number;
  semDados: number;
  /** Última vez que uma execução terminou. */
  ultimaExecucao: number | null;
}

export const estadoSync: EstadoSync = {
  emAndamento: false,
  bloqueadoAte: 0,
  ultimoErro: null,
  atualizados: 0,
  semDados: 0,
  ultimaExecucao: null,
};

/** Erro de bloqueio — não é retentável, precisa esperar. */
export class BloqueadoError extends Error {
  constructor(public status: number) {
    super(`Steam bloqueou (HTTP ${status})`);
    this.name = "BloqueadoError";
  }
}

class RequisicaoInvalidaError extends Error {
  constructor(public status: number) {
    super(`Steam recusou a requisição (HTTP ${status})`);
    this.name = "RequisicaoInvalidaError";
  }
}

interface PriceOverview {
  final: number;
  initial: number;
  discount_percent: number;
}

interface DetalhesApp {
  success?: boolean;
  data?: {
    genres?: { id: number; description: string }[];
    price_overview?: PriceOverview;
  };
}

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------
// Requisição
// ---------------------------------------------------------------------------

/**
 * Busca appdetails de um ou vários appids.
 *
 * CLASSIFICAÇÃO DE ERRO — a parte que estava errada.
 *
 *   429 / 403  → BloqueadoError            (rate limit real, esperar)
 *   400        → RequisicaoInvalidaError   (formato recusado, tentar 1 por vez)
 *   200 + HTML → BloqueadoError            (soft block disfarçado)
 *   5xx        → erro genérico            (retry com backoff)
 *
 * A versão anterior tratava QUALQUER corpo não-JSON como bloqueio. Um 400
 * do teste de lote (2 appids) caía nesse balde e parava tudo por 30 min.
 */
async function buscarAppDetails(
  appids: number[],
): Promise<Record<string, DetalhesApp>> {
  const resposta = await axios.get(
    "https://store.steampowered.com/api/appdetails",
    {
      params: {
        appids: appids.join(","),
        cc: "BR",
        l: "brazilian",
      },
      timeout: TIMEOUT_MS,
      headers: { "User-Agent": USER_AGENT },
      validateStatus: () => true,
    },
  );

  // Rate limit de verdade
  if (resposta.status === 429 || resposta.status === 403) {
    throw new BloqueadoError(resposta.status);
  }

  // Formato recusado (ex.: vários appids numa chamada)
  if (resposta.status === 400) {
    throw new RequisicaoInvalidaError(resposta.status);
  }

  // Corpo não-JSON em resposta 200 = soft block (página de erro no lugar do JSON)
  if (typeof resposta.data !== "object" || resposta.data === null) {
    if (resposta.status === 200) {
      throw new BloqueadoError(resposta.status);
    }
    throw new Error(`Resposta inesperada da Steam (HTTP ${resposta.status})`);
  }

  return resposta.data as Record<string, DetalhesApp>;
}

let loteSuportado: boolean | null = null;

/**
 * Descobre se a Steam aceita vários appids numa chamada.
 *
 * A API já suportou e já restringiu isso ao longo dos anos. Testamos uma
 * vez por processo e memorizamos o resultado.
 *
 * 400 aqui significa "não aceita lote" — NÃO é bloqueio. Antes o 400 era
 * classificado como bloqueio e derrubava o ciclo inteiro.
 */
async function testarSuporteLote(): Promise<boolean> {
  if (loteSuportado !== null) return loteSuportado;

  try {
    const resposta = await buscarAppDetails([730, 570]);
    const voltaram = Object.keys(resposta).filter((k) => resposta[k]?.success);

    loteSuportado = voltaram.length === 2;

    console.log(
      `[sync] lote de appids: ${loteSuportado ? "suportado" : "NÃO suportado"}`,
    );
  } catch (erro) {
    if (erro instanceof BloqueadoError) throw erro;

    // 400 também cai aqui: simplesmente não suporta lote
    loteSuportado = false;
    console.log("[sync] lote de appids: NÃO suportado (caindo para 1 por vez)");
  }

  return loteSuportado;
}

// ---------------------------------------------------------------------------
// Persistência
// ---------------------------------------------------------------------------

/**
 * Grava no banco o que veio da Steam.
 *
 * Um único UPDATE por jogo resolve gênero + preço + timestamp: é isso que
 * o `price_synced_at` marca — "esta linha já foi conferida na fonte
 * autoritativa em BRL".
 */
async function persistir(
  appid: number,
  detalhe: DetalhesApp | undefined,
): Promise<boolean> {
  if (!detalhe?.success || !detalhe.data) return false;

  const { genres, price_overview } = detalhe.data;

  const genero =
    genres && genres.length > 0
      ? genres
          .map((g) => g.description.trim())
          .filter(Boolean)
          .join(",")
      : null;

  /**
   * `price_overview` ausente pode significar:
   *  - jogo grátis (não tem bloco de preço)
   *  - jogo removido da loja
   *  - jogo ainda não lançado
   *
   * Nos três casos gravamos `price_synced_at` de qualquer jeito, marcando
   * "já conferimos" — senão a linha voltaria eternamente na fila.
   */
  const precoFinal = price_overview?.final ?? 0;
  const precoInicial = price_overview?.initial ?? 0;
  const desconto = price_overview?.discount_percent ?? 0;

  if (genero === null && !price_overview) {
    // Nada útil — marca como conferido para não repetir
    await pool.query(
      `UPDATE games SET price_synced_at = NOW() WHERE appid = $1`,
      [appid],
    );
    return false;
  }

  await pool.query(
    `UPDATE games
        SET genre          = COALESCE($1, genre),
            price_cents    = $2,
            initial_cents  = $3,
            discount       = $4,
            price_synced_at = NOW()
      WHERE appid = $5`,
    [genero, precoFinal, precoInicial, desconto, appid],
  );

  return true;
}

// ---------------------------------------------------------------------------
// API pública
// ---------------------------------------------------------------------------

/** A Steam está bloqueando nosso IP? */
export function estaBloqueado(): boolean {
  return Date.now() < estadoSync.bloqueadoAte;
}

export interface ResultadoLote {
  atualizados: number;
  semDados: number;
  bloqueado: boolean;
}

/**
 * Sincroniza um grupo de appids.
 *
 * Devolve `bloqueado: true` quando a Steam cortou o acesso. Quem chama
 * deve parar e reagendar — insistir prolonga o bloqueio.
 */
export async function sincronizarLote(
  appids: number[],
): Promise<ResultadoLote> {
  if (appids.length === 0) {
    return { atualizados: 0, semDados: 0, bloqueado: false };
  }

  if (estaBloqueado()) {
    return { atualizados: 0, semDados: 0, bloqueado: true };
  }

  try {
    /**
     * Dentro do try: `testarSuporteLote` pode lançar BloqueadoError. Fora
     * do try, o erro subiria sem passar pelo tratamento de bloqueio.
     */
    const usarLote = await testarSuporteLote();
    const grupo = usarLote
      ? appids.slice(0, APPIDS_POR_REQUEST)
      : [appids[0]];

    const resposta = await buscarAppDetails(grupo);

    let atualizados = 0;
    for (const appid of grupo) {
      const ok = await persistir(appid, resposta[String(appid)]);
      if (ok) atualizados++;
    }

    estadoSync.ultimoErro = null;

    return {
      atualizados,
      semDados: grupo.length - atualizados,
      bloqueado: false,
    };
  } catch (erro) {
    if (erro instanceof BloqueadoError) {
      /**
       * Backoff longo. Bloqueio de rate limit da Steam dura horas; usar
       * 30 minutos como piso evita martelar e piorar a situação.
       */
      const esperaMs = 30 * 60 * 1000;
      estadoSync.bloqueadoAte = Date.now() + esperaMs;
      estadoSync.ultimoErro = erro.message;

      return { atualizados: 0, semDados: 0, bloqueado: true };
    }

    /**
     * 400 com UM appid: a Steam recusou aquele appid específico (jogo
     * removido, região bloqueada). Não é bloqueio — conta como "sem
     * dados" e o ciclo segue para o próximo.
     */
    if (erro instanceof RequisicaoInvalidaError) {
      estadoSync.ultimoErro = null;
      return { atualizados: 0, semDados: grupo.length, bloqueado: false };
    }

    estadoSync.ultimoErro = erro instanceof Error ? erro.message : String(erro);

    return { atualizados: 0, semDados: grupo.length, bloqueado: false };
  }
}

/** Espera entre requisições — exportado para o worker usar o mesmo ritmo. */
export const intervaloEntreRequests = () => esperar(DELAY_MS);

/** Tamanho máximo de um grupo, para o worker dimensionar a fila. */
export async function tamanhoDoGrupo(): Promise<number> {
  const usarLote = await testarSuporteLote();
  return usarLote ? APPIDS_POR_REQUEST : 1;
}

/**
 * Busca os appids que precisam de sincronização.
 *
 * Critério: preço vencido OU gênero ausente. É o que alimenta o worker.
 */
export async function buscarPendentes(limite = 500): Promise<number[]> {
  const ttlPrecoHoras = TTL_PRECO_MS / (60 * 60 * 1000);

  const { rows } = await pool.query<{ appid: number }>(
    `SELECT appid
       FROM games
      WHERE price_synced_at IS NULL
         OR price_synced_at < NOW() - ($1 || ' hours')::interval
         OR genre IS NULL
         OR TRIM(genre) = ''
      ORDER BY
        -- Prioriza os mais populares: são os que aparecem primeiro
        positive DESC
      LIMIT $2`,
    [ttlPrecoHoras, limite],
  );

  return rows.map((r) => r.appid);
}

/** Quantos jogos ainda estão pendentes (para o endpoint de status). */
export async function contarPendentes(): Promise<number> {
  const ttlPrecoHoras = TTL_PRECO_MS / (60 * 60 * 1000);

  const { rows } = await pool.query<{ pendentes: number }>(
    `SELECT COUNT(*)::int AS pendentes
       FROM games
      WHERE price_synced_at IS NULL
         OR price_synced_at < NOW() - ($1 || ' hours')::interval
         OR genre IS NULL
         OR TRIM(genre) = ''`,
    [ttlPrecoHoras],
  );

  return rows[0].pendentes;
}

/**
 * Confere se a tabela `games` tem as colunas que este módulo usa.
 *
 * POR QUE ISSO EXISTE
 * Se `price_synced_at` não existir, TODA query do worker falha com
 * "column does not exist" — e o erro cai no catch do ciclo, que só loga
 * uma linha. O sintoma vira "o preço nunca atualiza" sem pista da causa.
 *
 * Chamado no boot: falha cedo e com mensagem clara.
 */
export async function verificarSchema(): Promise<{
  ok: boolean;
  faltando: string[];
}> {
  const necessarias = [
    "genre",
    "price_cents",
    "initial_cents",
    "discount",
    "price_synced_at",
  ];

  const { rows } = await pool.query<{ column_name: string }>(
    `SELECT column_name
       FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name   = 'games'`,
  );

  const existentes = new Set(rows.map((r) => r.column_name));
  const faltando = necessarias.filter((c) => !existentes.has(c));

  return { ok: faltando.length === 0, faltando };
}

/**
 * Amostra de linhas para diagnóstico: quantas em cada estado.
 *
 * Ajuda a responder "por que ainda vejo dólar?" sem abrir o DBeaver.
 */
export async function estatisticasPreco(): Promise<{
  total: number;
  comPrecoBRL: number;
  semSincronizar: number;
  comGenero: number;
}> {
  const { rows } = await pool.query<{
    total: number;
    com_preco: number;
    sem_sync: number;
    com_genero: number;
  }>(
    `SELECT
       COUNT(*)::int                                    AS total,
       COUNT(price_synced_at)::int                      AS com_preco,
       COUNT(*) FILTER (WHERE price_synced_at IS NULL)::int AS sem_sync,
       COUNT(genre)::int                                AS com_genero
     FROM games`,
  );

  const r = rows[0];

  return {
    total: r.total,
    comPrecoBRL: r.com_preco,
    semSincronizar: r.sem_sync,
    comGenero: r.com_genero,
  };
}
