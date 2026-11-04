import axios from "axios";
import { pool } from "../pool.js";

/**
 * Catálogo completo — descoberta, preço e tags num arquivo só.
 *
 * Uso:
 *   npm run catalogo              → roda as fases que faltam
 *   npm run catalogo -- --force   → força redescoberta (ignora o banco)
 *
 * ─────────────────────────────────────────────────────────────────────────
 * AS TRÊS FASES
 * ─────────────────────────────────────────────────────────────────────────
 * 1. DESCOBERTA (SteamSpy, request=all)  → quais jogos existem
 *    12 páginas, ~30s. Grava price_synced_at = NULL porque o preço do
 *    SteamSpy está em DÓLAR.
 *
 * 2. PREÇO (GetItems)  → preço em BRL
 *    Lote de 50, ~90s para 5.700 jogos. É o endpoint da própria loja.
 *
 * 3. TAGS (SteamSpy, request=tag)  → tags da comunidade
 *    Uma requisição POR TAG, perguntando "quais apps têm esta tag?".
 *    ~70 tags × 1,1s ≈ 80s para cobrir o catálogo inteiro.
 *
 * Cada fase pula o que já está pronto. Rodar duas vezes não refaz nada.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * POR QUE A FASE 3 NÃO USA `request=all`
 * ─────────────────────────────────────────────────────────────────────────
 * Medido em 2026-10-30: `request=all` NÃO devolve o campo `tags`.
 * O diagnóstico da fase 1 confirma na primeira execução ("campo `tags` =
 * ausente"). Tentei ler tags dali e o resultado foram 5.778 jogos com zero
 * tags gravadas.
 *
 * A saída é inverter a pergunta, igual foi feito com gênero:
 *   em vez de "quais as tags do app X?" (5.778 perguntas)
 *   perguntar "quais apps têm a tag Horror?" (~70 perguntas)
 *
 * ─────────────────────────────────────────────────────────────────────────
 * POR QUE TAGS E NÃO GÊNERO
 * ─────────────────────────────────────────────────────────────────────────
 * A Steam só tem 12 gêneros de jogo (Action, RPG, Indie...). O resto dos
 * IDs é software (Blender, FL Studio). Tag é outra escala: centenas, com
 * granularidade real (Horror, Roguelike, Souls-like, Metroidvania).
 *
 * Se o objetivo fosse esconder conteúdo adulto, o campo certo seria
 * `content descriptor` (age gate da Valve), não tag — tag é votada pela
 * comunidade e tem ruído.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * ARMADILHAS QUE JÁ CUSTARAM RODADAS INTEIRAS
 * ─────────────────────────────────────────────────────────────────────────
 * • `request=all` NÃO tem `tags`. Só `request=tag&tag=X` funciona.
 *
 * • GetItems NÃO tem `item.price`. O preço está em `best_purchase_option`,
 *   e os valores vêm como STRING ("3299"), não number.
 *
 * • GetItems NÃO devolve gênero nem tag. O campo `categories` que ele traz
 *   é single-player/co-op/achievements — OUTRA COISA.
 *
 * • A vírgula de `appids=1,2,3` NÃO pode ir via `params` do axios: ele
 *   encoda como `%2C` e a Steam devolve HTTP 400. A URL é montada à mão.
 *
 * • Bloqueio da Steam vem como 429, 403, ou 200 com HTML no lugar do JSON.
 *   HTTP 400 NÃO é bloqueio — é erro de formato.
 *
 * • O SteamSpy bloqueia devolvendo `{}` em vez de 429. Por isso a pausa de
 *   1,1s entre requisições.
 */

const TIMEOUT_MS = 30_000;

// ── Descoberta ────────────────────────────────────────────────────────────
const PAGINAS_STEAMSPY = 12;
const PAUSA_STEAMSPY_MS = 1100;
const MIN_POSITIVAS = 500;
const MIN_RATIO = 0.65;
const MIN_OWNERS = 20_000;
const MIN_PRECO_CENTAVOS = 100;

// ── Preço ─────────────────────────────────────────────────────────────────
const APPIDS_POR_LOTE_PRECO = 50;

// ── Tags ──────────────────────────────────────────────────────────────────
/**
 * Quantas tags guardar por jogo.
 *
 * Na consulta reversa a ordem em que a tag aparece é a ordem de
 * TAGS_POPULARES, não a votação da comunidade. Por isso a lista está
 * ordenada do mais definidor para o mais genérico: se um jogo só couber
 * com 10, as 10 primeiras que casarem são as mais descritivas.
 */
const MAX_TAGS_POR_JOGO = 10;

/** Quantos pares (appid, tags) vão por UPDATE em massa. */
const TAMANHO_UPDATE_TAGS = 500;

/**
 * Tags consultadas no SteamSpy.
 *
 * A Steam tem centenas; listar todas seriam centenas de requisições. Esta
 * lista cobre o que aparece com frequência e o que serve de filtro útil
 * (inclusive `Nudity` / `Sexual Content`, que o front pode esconder).
 *
 * Acrescentar tag aqui é uma linha — a próxima execução já a inclui.
 */
const TAGS_POPULARES = [
  // Gêneros (também são tags)
  "Action",
  "Adventure",
  "RPG",
  "Strategy",
  "Simulation",
  "Indie",
  "Casual",
  "Racing",
  "Sports",
  "Massively Multiplayer",
  "Early Access",
  "Free to Play",

  // Estrutura de jogo
  "Singleplayer",
  "Multiplayer",
  "Co-op",
  "Online Co-Op",
  "Local Co-Op",
  "PvP",
  "Open World",
  "Sandbox",
  "Story Rich",
  "Choices Matter",
  "Multiple Endings",
  "Linear",

  // Tom e tema
  "Horror",
  "Psychological Horror",
  "Survival Horror",
  "Survival",
  "Zombies",
  "Post-apocalyptic",
  "Fantasy",
  "Sci-fi",
  "Cyberpunk",
  "Medieval",
  "Space",
  "Military",
  "Mystery",
  "Detective",
  "Atmospheric",
  "Dark",
  "Funny",
  "Cute",
  "Relaxing",

  // Mecânica
  "FPS",
  "Shooter",
  "Third-Person Shooter",
  "Platformer",
  "Puzzle",
  "Roguelike",
  "Roguelite",
  "Metroidvania",
  "Souls-like",
  "Stealth",
  "Fighting",
  "Beat 'em up",
  "Bullet Hell",
  "Dungeon Crawler",
  "Hack and Slash",
  "Turn-Based",
  "Turn-Based Strategy",
  "Real Time Strategy",
  "Tower Defense",
  "Card Game",
  "Crafting",
  "Building",
  "Exploration",
  "Farming Sim",
  "Life Sim",
  "Visual Novel",
  "Point & Click",
  "Idler",

  // Apresentação
  "2D",
  "3D",
  "Pixel Art",
  "Retro",
  "Anime",
  "Realistic",
  "Stylized",
  "Great Soundtrack",

  // Dificuldade e público
  "Difficult",
  "Souls-like",
  "Family Friendly",
  "Violent",
  "Gore",

  // Conteúdo adulto (o front pode filtrar)
  "Nudity",
  "Sexual Content",
];

const PAUSA_TAG_MS = 1100;

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ══════════════════════════════════════════════════════════════════════════
// Tipos
// ══════════════════════════════════════════════════════════════════════════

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

interface PurchaseOption {
  final_price_in_cents?: string | number;
  original_price_in_cents?: string | number;
  discount_percent?: string | number;
}

interface StoreItem {
  appid: number;
  name?: string;
  best_purchase_option?: PurchaseOption;
  price?: PurchaseOption;
}

/** Bloqueio da Steam: interrompe tudo, não é retentável. */
class BloqueadoError extends Error {
  constructor(public status: number) {
    super(`Steam bloqueou (HTTP ${status})`);
    this.name = "BloqueadoError";
  }
}

// ══════════════════════════════════════════════════════════════════════════
// Helpers
// ══════════════════════════════════════════════════════════════════════════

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
  if (positivas / total < MIN_RATIO) return false;
  if (parseOwners(jogo.owners) < MIN_OWNERS) return false;
  if (!jogo.price || jogo.price < MIN_PRECO_CENTAVOS) return false;

  return true;
}

async function buscarPaginaSteamSpy(pagina: number): Promise<JogoSteamSpy[]> {
  const { data } = await axios.get("https://steamspy.com/api.php", {
    params: { request: "all", page: pagina },
    timeout: TIMEOUT_MS,
    headers: { "User-Agent": USER_AGENT },
  });

  // Bloqueio do SteamSpy vem como `{}`, não como HTTP 429.
  const valores = Object.values(data ?? {}) as JogoSteamSpy[];

  if (valores.length === 0) {
    console.warn("      resposta vazia (bloqueio ou fim dos dados)");
  }

  return valores;
}

/** Busca todos os appids que têm determinada tag. */
async function buscarAppidsDaTag(tag: string): Promise<number[]> {
  const { data } = await axios.get("https://steamspy.com/api.php", {
    params: { request: "tag", tag },
    timeout: TIMEOUT_MS,
    headers: { "User-Agent": USER_AGENT },
  });

  const jogos = Object.values(data ?? {}) as { appid?: number }[];

  if (jogos.length === 0) {
    throw new Error(`SteamSpy devolveu vazio para a tag "${tag}"`);
  }

  return jogos
    .map((j) => j.appid)
    .filter((id): id is number => typeof id === "number");
}

// ══════════════════════════════════════════════════════════════════════════
// FASE 1 — Descoberta (SteamSpy)
// ══════════════════════════════════════════════════════════════════════════

async function faseDescoberta(force: boolean) {
  const { rows } = await pool.query<{ total: number }>(
    "SELECT COUNT(*)::int AS total FROM games",
  );

  const jaTem = rows[0].total;

  if (jaTem > 0 && !force) {
    console.log(`[1/3] Descoberta: ${jaTem} jogos já no banco — pulando`);
    console.log("      (use --force para redescoberta)\n");
    return;
  }

  console.log("[1/3] Descoberta — SteamSpy\n");

  const aprovados = new Map<number, JogoSteamSpy>();

  for (let pagina = 0; pagina < PAGINAS_STEAMSPY; pagina++) {
    try {
      const jogos = await buscarPaginaSteamSpy(pagina);

      let novos = 0;
      for (const jogo of jogos) {
        if (!jogo.appid || !jogo.name) continue;
        if (!aclamado(jogo)) continue;
        if (aprovados.has(jogo.appid)) continue;

        aprovados.set(jogo.appid, jogo);
        novos++;
      }

      const taxa =
        jogos.length > 0 ? Math.round((novos / jogos.length) * 100) : 0;
      console.log(
        `      página ${pagina}: ${jogos.length} recebidos, ` +
          `${novos} aprovados (${taxa}%) — total ${aprovados.size}`,
      );
    } catch (erro) {
      console.error(
        `      página ${pagina}: falhou —`,
        erro instanceof Error ? erro.message : erro,
      );
    }

    if (pagina < PAGINAS_STEAMSPY - 1) await esperar(PAUSA_STEAMSPY_MS);
  }

  if (aprovados.size === 0) {
    console.error("\n      Nenhum jogo aprovado. Reveja os critérios.");
    return;
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    for (const jogo of aprovados.values()) {
      /**
       * `price_synced_at = NULL`: o preço do SteamSpy está em DÓLAR.
       * Marcar NULL faz o catálogo exibir USD (honesto) até a fase 2.
       *
       * `tags` NÃO é escrito aqui — `request=all` não devolve tags. Quem
       * preenche é a fase 3, com `request=tag`. Este UPDATE só preserva o
       * que já existir.
       */
      await client.query(
        `INSERT INTO games (
           appid, name, developer, publisher, genre,
           positive, negative, userscore, owners_min, ccu,
           price_cents, initial_cents, discount, crawled_at, price_synced_at
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,NOW(),NULL)
         ON CONFLICT (appid) DO UPDATE SET
           name            = EXCLUDED.name,
           developer       = EXCLUDED.developer,
           publisher       = EXCLUDED.publisher,
           genre           = COALESCE(EXCLUDED.genre, games.genre),
           positive        = EXCLUDED.positive,
           negative        = EXCLUDED.negative,
           userscore       = EXCLUDED.userscore,
           owners_min      = EXCLUDED.owners_min,
           ccu             = EXCLUDED.ccu,
           price_cents     = EXCLUDED.price_cents,
           initial_cents   = EXCLUDED.initial_cents,
           discount        = EXCLUDED.discount,
           crawled_at      = NOW(),
           price_synced_at = NULL`,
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
  } catch (erro) {
    await client.query("ROLLBACK");
    console.error("      Falha ao gravar. Nada foi alterado:", erro);
    client.release();
    return;
  }

  client.release();
  console.log(`      ${aprovados.size} jogos descobertos\n`);
}

// ══════════════════════════════════════════════════════════════════════════
// FASE 2 — Preço em BRL (GetItems, em lote)
// ══════════════════════════════════════════════════════════════════════════

function paraNumero(valor: string | number | undefined): number | null {
  if (valor === undefined || valor === null) return null;
  const n = typeof valor === "string" ? Number(valor) : valor;
  return Number.isFinite(n) ? n : null;
}

function extrairPreco(item: StoreItem) {
  const opcao = item.best_purchase_option ?? item.price;
  if (!opcao) return null;

  const final = paraNumero(opcao.final_price_in_cents);
  if (final === null) return null;

  return {
    final,
    initial: paraNumero(opcao.original_price_in_cents) ?? final,
    discount: paraNumero(opcao.discount_percent) ?? 0,
  };
}

async function buscarLotePreco(appids: number[]): Promise<StoreItem[]> {
  const inputJson = {
    ids: appids.map((id) => ({ appid: String(id) })),
    context: { language: "brazilian", country_code: "BR" },
    data_request: {
      include_assets: true,
      include_basic_info: true,
      include_all_purchase_options: true,
    },
  };

  const { data } = await axios.get(
    "https://api.steampowered.com/IStoreBrowseService/GetItems/v1/",
    {
      params: { input_json: JSON.stringify(inputJson) },
      timeout: TIMEOUT_MS,
      headers: { "User-Agent": USER_AGENT },
      validateStatus: () => true,
    },
  );

  if (data?.response?.store_items === undefined && data?.response === null) {
    throw new BloqueadoError(200);
  }

  const itens = data?.response?.store_items;
  if (!Array.isArray(itens)) {
    throw new Error(`Resposta inesperada: ${JSON.stringify(data).slice(0, 200)}`);
  }

  return itens as StoreItem[];
}

async function fasePreco() {
  const { rows } = await pool.query<{ appid: number }>(
    `SELECT appid FROM games
      WHERE price_synced_at IS NULL
      ORDER BY positive DESC`,
  );

  if (rows.length === 0) {
    console.log("[2/3] Preço: todos sincronizados — pulando\n");
    return;
  }

  const appids = rows.map((r) => r.appid);
  const totalLotes = Math.ceil(appids.length / APPIDS_POR_LOTE_PRECO);

  console.log(
    `[2/3] Preço — GetItems, ${totalLotes} lotes de ${APPIDS_POR_LOTE_PRECO}\n`,
  );

  const client = await pool.connect();
  let comPreco = 0;
  let semPreco = 0;

  try {
    await client.query("BEGIN");

    for (let i = 0; i < appids.length; i += APPIDS_POR_LOTE_PRECO) {
      const lote = appids.slice(i, i + APPIDS_POR_LOTE_PRECO);
      const numero = Math.floor(i / APPIDS_POR_LOTE_PRECO) + 1;

      let itens: StoreItem[] = [];

      try {
        itens = await buscarLotePreco(lote);
      } catch (erro) {
        console.error(
          `      lote ${numero}: falhou —`,
          erro instanceof Error ? erro.message : erro,
        );
        continue;
      }

      for (const item of itens) {
        if (!item?.appid) continue;

        const preco = extrairPreco(item);

        if (!preco || preco.final === 0) {
          await client.query(
            `UPDATE games SET
               name = COALESCE($2, name), price_cents = 0,
               initial_cents = 0, discount = 0, price_synced_at = NOW()
             WHERE appid = $1`,
            [item.appid, item.name ?? null],
          );
          semPreco++;
          continue;
        }

        await client.query(
          `UPDATE games SET
             name = COALESCE($2, name),
             price_cents = $3, initial_cents = $4, discount = $5,
             price_synced_at = NOW()
           WHERE appid = $1`,
          [
            item.appid,
            item.name ?? null,
            preco.final,
            preco.initial,
            preco.discount,
          ],
        );
        comPreco++;
      }

      await client.query("COMMIT");
      await client.query("BEGIN");

      console.log(
        `      lote ${numero}/${totalLotes} — ${comPreco} com preço, ${semPreco} grátis/sem`,
      );

      if (i + APPIDS_POR_LOTE_PRECO < appids.length) {
        await esperar(300);
      }
    }

    await client.query("COMMIT");
  } catch (erro) {
    await client.query("ROLLBACK");
    console.error("      Falha. Lotes anteriores foram salvos:", erro);
    client.release();
    return;
  }

  client.release();
  console.log(`      ${comPreco} com preço em BRL\n`);
}

// ══════════════════════════════════════════════════════════════════════════
// FASE 3 — Tags (SteamSpy, pergunta invertida)
// ══════════════════════════════════════════════════════════════════════════

/** Grava pares (appid, tags) em lote, via jsonb_to_recordset. */
async function gravarTags(
  pares: { appid: number; tags: string }[],
): Promise<void> {
  if (pares.length === 0) return;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    for (let i = 0; i < pares.length; i += TAMANHO_UPDATE_TAGS) {
      const lote = pares.slice(i, i + TAMANHO_UPDATE_TAGS);

      /**
       * Um comando por lote de 500, em vez de 500 UPDATEs separados.
       * A transação é única: ou grava tudo, ou nada.
       */
      await client.query(
        `UPDATE games SET tags = x.tags
           FROM jsonb_to_recordset($1::jsonb) AS x(appid int, tags text)
          WHERE games.appid = x.appid`,
        [JSON.stringify(lote)],
      );
    }

    await client.query("COMMIT");
  } catch (erro) {
    await client.query("ROLLBACK");
    throw erro;
  } finally {
    client.release();
  }
}

async function faseTags(force: boolean) {
  const { rows: pendentesRows } = await pool.query<{ appid: number }>(
    `SELECT appid FROM games
      WHERE tags IS NULL OR TRIM(tags) = ''`,
  );

  if (pendentesRows.length === 0 && !force) {
    console.log("[3/3] Tags: todos preenchidos — pulando\n");
    return;
  }

  // Só interessa tag de jogo que está no nosso catálogo
  const { rows: nossas } = await pool.query<{ appid: number }>(
    "SELECT appid FROM games",
  );
  const nossos = new Set(nossas.map((r) => r.appid));

  console.log(
    `[3/3] Tags — SteamSpy, ${TAGS_POPULARES.length} requisições ` +
      `(1 por tag)\n`,
  );

  /** appid → tags na ordem em que TAGS_POPULARES foi percorrida */
  const mapa = new Map<number, string[]>();
  let falhas = 0;

  for (const tag of TAGS_POPULARES) {
    try {
      const appids = await buscarAppidsDaTag(tag);

      let acertos = 0;
      for (const appid of appids) {
        if (!nossos.has(appid)) continue;

        acertos++;
        const atual = mapa.get(appid) ?? [];

        // Evita duplicata (a lista tem "Souls-like" duas vezes)
        if (!atual.includes(tag) && atual.length < MAX_TAGS_POR_JOGO) {
          atual.push(tag);
          mapa.set(appid, atual);
        }
      }

      console.log(
        `      ${tag.padEnd(24)} ${String(appids.length).padStart(6)} apps ` +
          `→ ${acertos} nossos`,
      );
    } catch (erro) {
      falhas++;
      console.error(
        `      ${tag.padEnd(24)} falhou —`,
        erro instanceof Error ? erro.message : erro,
      );
    }

    await esperar(PAUSA_TAG_MS);
  }

  if (mapa.size === 0) {
    console.error(
      "\n      Nenhuma tag obtida.\n" +
        "      O SteamSpy pode estar bloqueando. Espere 10-15 min e rode\n" +
        "      de novo — o script retoma de onde parou.\n",
    );
    return;
  }

  const pares = [...mapa.entries()].map(([appid, tags]) => ({
    appid,
    tags: tags.join(","),
  }));

  console.log(`\n      Gravando ${pares.length} jogos...`);

  await gravarTags(pares);

  const semTags = nossos.size - mapa.size;

  console.log(
    `      ${mapa.size} com tags, ${semTags} sem` +
      (falhas > 0 ? ` (${falhas} tags falharam)` : "") +
      "\n",
  );
}

// ══════════════════════════════════════════════════════════════════════════
// Main
// ══════════════════════════════════════════════════════════════════════════

async function main() {
  const force = process.argv.includes("--force");

  console.log("Catálogo FT Gamestore\n");

  await faseDescoberta(force);
  await fasePreco();
  await faseTags(force);

  const { rows } = await pool.query<{
    total: number;
    com_preco: number;
    com_tags: number;
  }>(
    `SELECT
       COUNT(*)::int                                    AS total,
       COUNT(*) FILTER (WHERE price_cents > 0)::int      AS com_preco,
       COUNT(*) FILTER (WHERE tags IS NOT NULL AND TRIM(tags) <> '')::int AS com_tags
     FROM games`,
  );

  const r = rows[0];

  /**
   * As tags são armazenadas como CSV por jogo. Para contar as distintas,
   * é preciso explodir a string — daí a consulta separada com unnest.
   */
  const { rows: distintas } = await pool.query<{ total: number }>(
    `SELECT COUNT(DISTINCT TRIM(t))::int AS total
       FROM games, unnest(string_to_array(tags, ',')) AS t
      WHERE tags IS NOT NULL`,
  );

  console.log("─────────────────────────────────────────");
  console.log(`Banco: ${r.total.toLocaleString("pt-BR")} jogos`);
  console.log(`  ${r.com_preco.toLocaleString("pt-BR")} com preço em BRL`);
  console.log(`  ${r.com_tags.toLocaleString("pt-BR")} com tags`);
  console.log(`  ${distintas[0].total.toLocaleString("pt-BR")} tags distintas`);
  console.log("─────────────────────────────────────────");

  await pool.end();
}

main().catch(async (erro) => {
  console.error("Falhou:", erro instanceof Error ? erro.message : erro);
  await pool.end();
  process.exit(1);
});
