import axios from "axios";
import { pool } from "../pool.js";

/**
 * Enriquecimento de gêneros — versão 3.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * O QUE ACONTECEU NA V1 (212 de 2476)
 * ─────────────────────────────────────────────────────────────────────────
 * Funcionou perfeitamente até ~212 jogos e depois deu zero por 2200.
 * Isso não é falta de dado: é BLOQUEIO DE IP da Steam. 6 requisições
 * paralelas com pausa de 250ms estourou o limite.
 *
 * Pior: o `catch { return null }` engoliu o erro — o log não dizia se era
 * 429, 403 ou timeout. Sem saber o status, não dá para diagnosticar.
 *
 * Bloqueio da Steam dura HORAS (relatos de 3h+). Se o script parar com
 * "BLOQUEADO", espere antes de rodar de novo.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * O QUE MUDOU AQUI
 * ─────────────────────────────────────────────────────────────────────────
 * 1. Detecta bloqueio em 429/403 E em 200-com-corpo-inválido (soft block).
 * 2. Para na hora ao detectar bloqueio — continuar martelando prolonga.
 * 3. Retry com backoff exponencial para erros de rede (não para bloqueio).
 * 4. Testa se a Steam aceita vários appids por request. Se aceitar, são
 *    ~227 chamadas em vez de 2264.
 * 5. Uma requisição por vez, com 1500ms de intervalo.
 * 6. É resumível: só processa quem está NULL.
 */

const TIMEOUT_MS = 20_000;
const APPIDS_POR_REQUEST = 10;
const DELAY_MS = 1500;
const MAX_TENTATIVAS = 3;

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

interface DetalhesApp {
  success?: boolean;
  data?: {
    genres?: { id: number; description: string }[];
  };
}

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Erro de bloqueio — interrompe o run inteiro, não é retentável. */
class BloqueadoError extends Error {
  constructor(public status: number) {
    super(`Steam bloqueou (HTTP ${status})`);
    this.name = "BloqueadoError";
  }
}

/**
 * Busca detalhes de um ou vários appids.
 *
 * BUG QUE ISTO CORRIGE: com `validateStatus: () => true` o axios não lança
 * em 4xx. Sem checar o status manualmente, um 429 era tratado como "jogo
 * sem gênero" — e o script seguia martelando os 2200 restantes, todos
 * bloqueados. Era exatamente o padrão "212 com gênero, 2264 sem".
 *
 * NÃO usamos `filters=genres`: o parâmetro não é documentado de forma
 * confiável e, se ignorado, muda o formato da resposta. Melhor payload
 * maior do que comportamento imprevisível.
 */
async function buscarDetalhes(appids: number[]): Promise<Record<string, DetalhesApp>> {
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
      // Não lançar: precisamos LER o status para decidir o que fazer
      validateStatus: () => true,
    },
  );

  // Bloqueio explícito
  if (resposta.status === 429 || resposta.status === 403) {
    throw new BloqueadoError(resposta.status);
  }

  // Bloqueio "soft": 200 com HTML (página de erro) em vez de JSON
  if (typeof resposta.data !== "object" || resposta.data === null) {
    throw new BloqueadoError(resposta.status);
  }

  return resposta.data as Record<string, DetalhesApp>;
}

/** Extrai "Action,RPG,Indie" de um bloco de detalhes, ou null. */
function generosParaString(detalhe: DetalhesApp | undefined): string | null {
  if (!detalhe?.success || !detalhe.data?.genres) return null;

  const nomes = detalhe.data.genres
    .map((g) => g.description.trim())
    .filter(Boolean);

  return nomes.length > 0 ? nomes.join(",") : null;
}

/**
 * Testa se a Steam aceita múltiplos appids numa chamada.
 * A API já suportou e já restringiu isso ao longo dos anos — então
 * testamos em vez de assumir.
 */
async function testarMultiAppid(): Promise<boolean> {
  const teste = [730, 570]; // CS2 e Dota 2 — existem com certeza

  const resposta = await buscarDetalhes(teste);

  const voltaram = Object.keys(resposta).filter((k) => resposta[k]?.success);

  return voltaram.length === teste.length;
}

/** Retry com backoff para erros de rede. Bloqueio NÃO é retentado. */
async function comRetry(
  appids: number[],
): Promise<Record<string, DetalhesApp>> {
  let ultimoErro: unknown;

  for (let tentativa = 1; tentativa <= MAX_TENTATIVAS; tentativa++) {
    try {
      return await buscarDetalhes(appids);
    } catch (erro) {
      // Bloqueio é definitivo: sobe na hora, sem retry
      if (erro instanceof BloqueadoError) throw erro;

      ultimoErro = erro;

      if (tentativa < MAX_TENTATIVAS) {
        const espera = 2000 * 2 ** (tentativa - 1); // 2s, 4s
        console.log(`    erro de rede, tentando de novo em ${espera}ms`);
        await esperar(espera);
      }
    }
  }

  throw ultimoErro;
}

async function main() {
  console.log("Enriquecendo gêneros — modo conservador\n");

  const { rows: pendentes } = await pool.query<{ appid: number }>(
    `SELECT appid FROM games
      WHERE genre IS NULL OR TRIM(genre) = ''
      ORDER BY positive DESC`,
  );

  if (pendentes.length === 0) {
    console.log("Todos os jogos já têm gênero. Nada a fazer.");
    await pool.end();
    return;
  }

  console.log(`${pendentes.length} jogos sem gênero.\n`);
  console.log("Testando suporte a múltiplos appids...");

  let usarLote = false;

  try {
    usarLote = await testarMultiAppid();
  } catch (erro) {
    if (erro instanceof BloqueadoError) {
      console.error(
        `\n  BLOQUEADO pela Steam (HTTP ${erro.status}).\n\n` +
          `  Seu IP está em rate limit. Espere de 2 a 4 horas antes de\n` +
          `  rodar de novo. O script retoma de onde parou.\n`,
      );
      await pool.end();
      process.exit(1);
    }
    // Erro de rede no teste: assume o caminho seguro (1 por vez)
  }

  console.log(
    usarLote
      ? `  Sim — ${APPIDS_POR_REQUEST} appids por request.\n`
      : "  Nao — um appid por request (mais lento).\n",
  );

  await esperar(DELAY_MS);

  const tamanho = usarLote ? APPIDS_POR_REQUEST : 1;
  const appids = pendentes.map((r) => r.appid);

  let atualizados = 0;
  let semGenero = 0;
  let processados = 0;

  for (let i = 0; i < appids.length; i += tamanho) {
    const grupo = appids.slice(i, i + tamanho);

    try {
      const resposta = await comRetry(grupo);

      const encontrados: { appid: number; genero: string }[] = [];

      for (const appid of grupo) {
        const genero = generosParaString(resposta[String(appid)]);
        if (genero) encontrados.push({ appid, genero });
      }

      if (encontrados.length > 0) {
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          for (const r of encontrados) {
            await client.query("UPDATE games SET genre = $1 WHERE appid = $2", [
              r.genero,
              r.appid,
            ]);
          }
          await client.query("COMMIT");
          atualizados += encontrados.length;
        } catch (erro) {
          await client.query("ROLLBACK");
          console.error("  falha ao gravar grupo:", erro);
          semGenero += encontrados.length;
        } finally {
          client.release();
        }
      }

      semGenero += grupo.length - encontrados.length;
      processados += grupo.length;

      if (Math.floor(i / tamanho) % 10 === 0 || processados >= appids.length) {
        console.log(
          `${processados}/${appids.length} — ${atualizados} com genero, ${semGenero} sem`,
        );
      }
    } catch (erro) {
      if (erro instanceof BloqueadoError) {
        console.error(
          `\n  ══════════════════════════════════════════════\n` +
            `  BLOQUEADO pela Steam (HTTP ${erro.status})\n` +
            `  Parou em ${processados}/${appids.length}\n` +
            `  ══════════════════════════════════════════════\n\n` +
            `  PARE AQUI. Rodar agora so prolonga o bloqueio.\n` +
            `  Espere de 2 a 4 horas e rode de novo:\n\n` +
            `      npm run enrich-genres\n\n` +
            `  Ja foram gravados ${atualizados} jogos. O script retoma\n` +
            `  de onde parou, sem refazer nada.\n`,
        );
        await pool.end();
        process.exit(1);
      }

      console.error(`  grupo ${i}: erro inesperado —`, erro);
      semGenero += grupo.length;
      processados += grupo.length;
    }

    if (i + tamanho < appids.length) await esperar(DELAY_MS);
  }

  const { rows: check } = await pool.query<{ total: number; com: number }>(
    "SELECT COUNT(*)::int AS total, COUNT(genre)::int AS com FROM games",
  );

  console.log(`\nConcluido.`);
  console.log(`Banco: ${check[0].com}/${check[0].total} com genero.`);

  await pool.end();
}

main();
