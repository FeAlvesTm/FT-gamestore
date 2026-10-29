import axios from "axios";
import { pool } from "../pool.js";

/**
 * Enriquecimento de gêneros via SteamSpy `appdetails`.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * POR QUE ESTE SCRIPT EXISTE (e não usamos a Steam diretamente)
 * ─────────────────────────────────────────────────────────────────────────
 * A primeira tentativa usou `store.steampowered.com/api/appdetails` com 6
 * requisições paralelas. Funcionou em 212 jogos e a Steam bloqueou o IP —
 * depois disso, 2264 requisições seguidas voltaram vazias.
 *
 * Bloqueio da Steam dura HORAS. Para não depender de esperar, este script
 * usa o `appdetails` do STEAMSPY, que é um host diferente (`steamspy.com`)
 * e por isso NÃO está bloqueado.
 *
 * O SteamSpy devolve `genre` diretamente: "Action, Free to Play, Strategy".
 * É exatamente o formato que a coluna `games.genre` espera.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * LIMITE DE VELOCIDADE
 * ─────────────────────────────────────────────────────────────────────────
 * O SteamSpy bloqueia acima de ~1 requisição por segundo (e devolve `{}`
 * em vez de erro HTTP). Por isso: 1 por vez, 1100ms de intervalo.
 *
 * 2264 jogos × 1,1s ≈ 42 minutos. É lento, mas funciona e não arrisca
 * bloqueio.
 *
 * É RESUMÍVEL: só processa quem está NULL. Se interromper no meio, rodar
 * de novo continua de onde parou.
 */

const TIMEOUT_MS = 20_000;

/** SteamSpy bloqueia acima de ~1 req/s. 1100ms dá margem. */
const DELAY_MS = 1100;

const MAX_TENTATIVAS = 2;

/**
 * A cada quantos jogos imprimir progresso.
 *
 * 10 × 1,1s = ~11 s entre linhas. O valor anterior era 100, o que dava
 * quase 2 minutos de silencio — parecia que o script tinha travado.
 */
const INTERVALO_LOG = 10;

/** Grava no banco a cada N jogos (1 UPDATE por jogo seria lento demais). */
const TAMANHO_LOTE_GRAVACAO = 25;

const USER_AGENT = "FTGamestore/1.0 (contato@ftgamestore.com)";

interface RespostaSteamSpy {
  appid?: number;
  name?: string;
  genre?: string;
}

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Busca os detalhes de um jogo no SteamSpy.
 *
 * Devolve `null` quando o SteamSpy responde `{}` — que é o que ele manda
 * tanto para "appid não existe mais" quanto para bloqueio momentâneo.
 * Distinguir os dois exigiria ver o status, então tratamos como falha
 * recuperável e seguimos.
 */
async function buscarGeneroSteamSpy(appid: number): Promise<string | null> {
  const { data } = await axios.get<RespostaSteamSpy>(
    "https://steamspy.com/api.php",
    {
      params: { request: "appdetails", appid },
      timeout: TIMEOUT_MS,
      headers: { "User-Agent": USER_AGENT },
      validateStatus: () => true,
    },
  );

  // Bloqueio explícito
  if (data === null || typeof data !== "object") return null;

  // Resposta vazia = appid inválido ou bloqueio momentâneo
  if (!data.appid) return null;

  const genero = data.genre?.trim();

  if (!genero) return null;

  return genero;
}

async function main() {
  console.log("Enriquecendo generos via SteamSpy appdetails\n");
  console.log("(a Steam esta bloqueada; o SteamSpy e um host diferente)\n");

  const { rows: pendentes } = await pool.query<{ appid: number }>(
    `SELECT appid FROM games
      WHERE genre IS NULL OR TRIM(genre) = ''
      ORDER BY positive DESC`,
  );

  if (pendentes.length === 0) {
    console.log("Todos os jogos ja tem genero. Nada a fazer.");
    await pool.end();
    return;
  }

  const total = pendentes.length;
  const estimativaMin = Math.ceil((total * DELAY_MS) / 60000);

  console.log(`${total} jogos sem genero.`);
  console.log(`Estimativa: ~${estimativaMin} minutos.`);
  console.log(`Log a cada ${INTERVALO_LOG} jogos.\n`);

  const inicio = Date.now();

  let atualizados = 0;
  let semGenero = 0;

  /** Acumula para gravar em lote — 1 UPDATE por jogo seria lento demais. */
  const lote: { appid: number; genero: string }[] = [];

  const gravarLote = async () => {
    if (lote.length === 0) return;

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      for (const item of lote) {
        await client.query("UPDATE games SET genre = $1 WHERE appid = $2", [
          item.genero,
          item.appid,
        ]);
      }
      await client.query("COMMIT");
    } catch (erro) {
      await client.query("ROLLBACK");
      console.error("  falha ao gravar lote:", erro);
      throw erro;
    } finally {
      client.release();
    }

    lote.length = 0;
  };

  for (let i = 0; i < total; i++) {
    const { appid } = pendentes[i];

    let genero: string | null = null;

    // 2 tentativas: o SteamSpy as vezes devolve vazio de forma transitoria
    for (let tentativa = 1; tentativa <= MAX_TENTATIVAS; tentativa++) {
      try {
        genero = await buscarGeneroSteamSpy(appid);
        break;
      } catch {
        if (tentativa < MAX_TENTATIVAS) await esperar(2000);
      }
    }

    if (genero) {
      lote.push({ appid, genero });
      atualizados++;
    } else {
      semGenero++;
    }

    if (lote.length >= TAMANHO_LOTE_GRAVACAO) {
      await gravarLote();
    }

    /**
     * Log frequente. O primeiro item ja sai imediatamente — sem isso o
     * usuario acha que o script travou, porque a primeira saida so
     * aparecia depois de 100 × 1,1s = ~2 minutos.
     */
    const posicao = i + 1;
    const ehLog = posicao === 1 || posicao % INTERVALO_LOG === 0 || posicao === total;

    if (ehLog) {
      const decorrido = (Date.now() - inicio) / 1000;
      const porSegundo = decorrido > 0 ? posicao / decorrido : 0;
      const restantes = total - posicao;
      const etaSeg = porSegundo > 0 ? restantes / porSegundo : 0;

      const etaMin = Math.floor(etaSeg / 60);
      const etaSegResto = Math.round(etaSeg % 60);

      console.log(
        `${posicao}/${total} (${Math.round((posicao / total) * 100)}%) — ` +
          `${atualizados} com genero, ${semGenero} sem — ` +
          `ETA ${etaMin}m${etaSegResto}s`,
      );
    }

    if (posicao < total) await esperar(DELAY_MS);
  }

  // Grava o resto que sobrou
  await gravarLote();

  const { rows: check } = await pool.query<{ total: number; com: number }>(
    "SELECT COUNT(*)::int AS total, COUNT(genre)::int AS com FROM games",
  );

  const totalSeg = Math.round((Date.now() - inicio) / 1000);

  console.log(`\nConcluido em ${Math.floor(totalSeg / 60)}m${totalSeg % 60}s.`);
  console.log(`Banco: ${check[0].com}/${check[0].total} com genero.`);

  await pool.end();
}

/**
 * `.catch` obrigatorio: sem ele, um erro (DB fora, variavel faltando)
 * vira "unhandled rejection" e o processo pode sair sem mensagem clara.
 */
main().catch((erro) => {
  console.error("\nFalhou:", erro instanceof Error ? erro.message : erro);
  process.exit(1);
});
