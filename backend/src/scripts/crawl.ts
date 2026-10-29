import axios from "axios";
import { pool } from "../pool.js";

/**
 * Crawl do catálogo — popula a tabela `games`.
 *
 * Roda como SCRIPT (`npm run crawl`), nunca como rota HTTP: uma rota
 * pública seria chamada em loop e o SteamSpy bloquearia nosso IP.
 */

const PAGINAS = 8;
const PAUSA_MS = 1100; // SteamSpy bloqueia acima de ~1 req/seg
const TIMEOUT_MS = 20_000;

// Critérios de "jogão" — calibráveis
const MIN_POSITIVAS = 3_000;
const MIN_RATIO = 0.75;
const MIN_OWNERS = 100_000;
const MIN_PRECO_CENTAVOS = 100;

interface JogoSteamSpy {
  appid: number;
  name: string;
  developer?: string;
  publisher?: string;
  genre?: string;
  positive?: number;
  negative?: number;
  userscore?: number;
  owners?: string;
  ccu?: number;
  price?: number;
  initialprice?: number;
  discount?: number;
}

/** "1,000,000 .. 2,000,000" → 1000000 */
function parseOwners(texto: string | undefined): number {
  if (!texto) return 0;
  const primeiro = texto.split("..")[0];
  const numero = Number(primeiro.replace(/[^\d]/g, ""));
  return Number.isFinite(numero) ? numero : 0;
}

function aclamado(jogo: JogoSteamSpy): boolean {
  const positivas = jogo.positive ?? 0;
  const negativas = jogo.negative ?? 0;
  const total = positivas + negativas;

  if (positivas < MIN_POSITIVAS || total === 0) return false;

  // O RATIO importa mais que o volume: 5.000 positivas + 5.000 negativas
  // (0,50) é pior que 8.000 positivas + 500 negativas (0,94).
  if (positivas / total < MIN_RATIO) return false;

  if (parseOwners(jogo.owners) < MIN_OWNERS) return false;

  if (!jogo.price || jogo.price < MIN_PRECO_CENTAVOS) return false;

  return true;
}

async function buscarPagina(pagina: number): Promise<JogoSteamSpy[]> {
  const { data } = await axios.get("https://steamspy.com/api.php", {
    params: { request: "all", page: pagina },
    timeout: TIMEOUT_MS,
    headers: { "User-Agent": "FTGamestore/1.0 (contato@ftgamestore.com)" },
  });

  // ⚠️ Bloqueio do SteamSpy vem como `{}`, não como HTTP 429.
  // Sem esta checagem, o script acha que acabaram os dados e para cedo.
  const valores = Object.values(data ?? {}) as JogoSteamSpy[];

  if (valores.length === 0) {
    console.warn(`  página ${pagina}: resposta vazia (bloqueio ou fim)`);
  }

  return valores;
}

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  console.log("Iniciando crawl do catálogo...\n");

  // Map por appid: zero duplicata entre páginas
  const aprovados = new Map<number, JogoSteamSpy>();

  for (let pagina = 0; pagina < PAGINAS; pagina++) {
    try {
      const jogos = await buscarPagina(pagina);

      let novos = 0;
      for (const jogo of jogos) {
        if (!jogo.appid || !jogo.name) continue;
        if (!aclamado(jogo)) continue;
        if (aprovados.has(jogo.appid)) continue;

        aprovados.set(jogo.appid, jogo);
        novos++;
      }

      console.log(
        `página ${pagina}: ${jogos.length} recebidos, ${novos} aprovados ` +
          `(total ${aprovados.size})`,
      );
    } catch (erro) {
      console.error(
        `página ${pagina}: falhou —`,
        erro instanceof Error ? erro.message : erro,
      );
    }

    if (pagina < PAGINAS - 1) await esperar(PAUSA_MS);
  }

  if (aprovados.size === 0) {
    console.error("\nNenhum jogo aprovado. Reveja os critérios.");
    await pool.end();
    process.exit(1);
  }

  console.log(`\nGravando ${aprovados.size} jogos...`);

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    for (const jogo of aprovados.values()) {
      /**
       * Upsert: rodar o crawl duas vezes ATUALIZA em vez de estourar
       * "duplicate key". É o que permite rodar de novo depois de ajustar
       * os filtros sem limpar a tabela.
       */
      await client.query(
        `INSERT INTO games (
           appid, name, developer, publisher, genre,
           positive, negative, userscore, owners_min, ccu,
           price_cents, initial_cents, discount, crawled_at
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,NOW())
         ON CONFLICT (appid) DO UPDATE SET
           name          = EXCLUDED.name,
           developer     = EXCLUDED.developer,
           publisher     = EXCLUDED.publisher,
           genre         = EXCLUDED.genre,
           positive      = EXCLUDED.positive,
           negative      = EXCLUDED.negative,
           userscore     = EXCLUDED.userscore,
           owners_min    = EXCLUDED.owners_min,
           ccu           = EXCLUDED.ccu,
           price_cents   = EXCLUDED.price_cents,
           initial_cents = EXCLUDED.initial_cents,
           discount      = EXCLUDED.discount,
           crawled_at    = NOW()`,
        [
          jogo.appid,
          jogo.name,
          jogo.developer ?? null,
          jogo.publisher ?? null,
          jogo.genre ?? null,
          jogo.positive ?? 0,
          jogo.negative ?? 0,
          jogo.userscore ?? null,
          parseOwners(jogo.owners),
          jogo.ccu ?? 0,
          jogo.price ?? 0,
          jogo.initialprice ?? 0,
          jogo.discount ?? 0,
        ],
      );
    }

    await client.query("COMMIT");
    console.log(`Pronto: ${aprovados.size} jogos gravados.`);
  } catch (erro) {
    await client.query("ROLLBACK");
    console.error("\nFalha ao gravar. Nada foi alterado:");
    console.error(erro);
    client.release();
    await pool.end();
    process.exit(1);
  }

  client.release();
  await pool.end();
}

main();
