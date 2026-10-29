import axios from "axios";
import { Request, Response } from "express";
import pLimit from "p-limit";

const TTL = 10 * 60 * 1000; // 10 minutos

// Fila global de concorrência: no máximo 4 requisições simultâneas
// para a Steam, somando todos os endpoints. Evita bloqueio por IP.
const limite = pLimit(4);

/**
 * Quantos jogos o catálogo devolve.
 *
 * O SteamSpy `top100forever` devolve no máximo 100 jogos — então este é
 * também o teto físico de candidatos disponíveis.
 */
const MAX_JOGOS_CATALOGO = 100;

/**
 * Piso de avaliações positivas para considerar um jogo "grande".
 *
 * Antes era 400.000, o que derrubava quase tudo: o Cyberpunk, com 352 mil
 * positivas, ficava de fora do próprio catálogo. 100.000 positivas ainda
 * descreve um jogo grande e permite chegar perto de 100 itens.
 */
const MIN_POSITIVAS = 10_000;

/**
 * Piso de jogadores simultâneos.
 *
 * Antes era 500, que excluía jogos grandes mas com pico antigo (single
 * player, por exemplo). 50 mantém só o que ainda tem gente jogando agora
 * sem cortar clássico.
 */
const MIN_JOGADORES_ATIVOS = 50;

let cacheBestGames: { dados: unknown[]; expira: number } | null = null;
let cacheBestOffers: { dados: unknown[]; expira: number } | null = null;

const formatarParaReal = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const USER_AGENT_NAVEGADOR =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

/**
 * Formato (parcial) do objeto devolvido por
 * https://store.steampowered.com/api/appdetails?appids=...
 *
 * Tipar aqui é o que evita que `any` se espalhe pelo controller inteiro.
 * Todos os campos são opcionais porque a Steam varia o payload por jogo.
 */
interface DetalhesSteam {
  name: string;
  header_image: string;
  short_description?: string;
  detailed_description?: string;
  about_the_game?: string;
  price_overview?: {
    final: number;
    initial: number;
    discount_percent: number;
  };
  movies?: { hls_h264: string }[];
  screenshots?: { id: number; path_thumbnail: string; path_full: string }[];
  genres?: { id: number; description: string }[];
  categories?: { id: number; description: string }[];
  platforms?: Record<string, boolean>;
  supported_languages?: string;
  pc_requirements?: unknown;
  release_date?: { date: string };
  developers?: string[];
  publishers?: string[];
  recommendations?: { total: number };
}

/**
 * Remove `null` de um array preservando o tipo.
 *
 * Necessário porque um type predicate inline
 * (`filter((x): x is NonNullable<typeof x> => ...)`) faz o TypeScript
 * tratar o parâmetro como `any` — ele referencia o próprio parâmetro,
 * o que é circular — e com `strict: true` isso vira
 * "Parameter implicitly has an 'any' type".
 */
function semNulos<T>(itens: (T | null)[]): T[] {
  return itens.filter((item): item is T => item !== null);
}

/**
 * A Steam devolve `pc_requirements` em dois formatos:
 *  - objeto { minimum, recommended }  (jogos normais)
 *  - array vazio []                   (jogo sem requisitos de PC)
 * Esta função normaliza os dois casos para o mesmo shape.
 */
function normalizarRequisitos(pc: unknown): {
  minimum: string;
  recommended: string;
} {
  if (!pc || Array.isArray(pc)) {
    return { minimum: "", recommended: "" };
  }

  const requisitos = pc as { minimum?: string; recommended?: string };

  return {
    minimum: requisitos.minimum ?? "",
    recommended: requisitos.recommended ?? "",
  };
}

/** Busca os detalhes de um jogo na API da Steam. */
async function buscarDetalhesSteam(
  appId: string,
): Promise<DetalhesSteam | null> {
  const response = await axios.get(
    "https://store.steampowered.com/api/appdetails",
    {
      params: { appids: appId, cc: "BR", l: "brazilian" },
      headers: { "User-Agent": USER_AGENT_NAVEGADOR },
    },
  );

  const gameInfo = response.data[appId] as
    | { success?: boolean; data?: DetalhesSteam }
    | undefined;

  if (!gameInfo?.success || !gameInfo.data) return null;

  return gameInfo.data;
}

export async function getBestGames(req: Request, res: Response) {
  if (cacheBestGames && Date.now() < cacheBestGames.expira) {
    return res.json(cacheBestGames.dados);
  }

  try {
    const steamSpyResponse = await axios.get(
      "https://steamspy.com/api.php?request=top100forever",
    );
    const gamesData = steamSpyResponse.data;

    // A API devolve um objeto; convertemos para array para filtrar e ordenar
    const gamesArray = Object.values(gamesData) as {
      appid: string;
      price: number;
      positive: number;
      ccu: number;
    }[];

    // Critérios: jogo pago, com grande volume de avaliações positivas
    // e jogadores ativos recentemente (ccu = concurrent users)
    const eliteGames = gamesArray.filter(
      (game) =>
        game.positive > MIN_POSITIVAS &&
        game.ccu > MIN_JOGADORES_ATIVOS &&
        game.price > 0,
    );

    eliteGames.sort((a, b) => b.positive - a.positive);

    const appIds = eliteGames
      .slice(0, MAX_JOGOS_CATALOGO)
      .map((game) => game.appid);

    const detailsPromises = appIds.map((appId) =>
      limite(async () => {
        try {
          const data = await buscarDetalhesSteam(appId);
          if (!data) return null;

          // Descarta pacotes/bundles: não têm estrutura de preço padrão
          if (!data.price_overview) return null;

          return {
            id: appId,
            gameName: data.name,
            headerImage: data.header_image,
            price: formatarParaReal.format(data.price_overview.final / 100),
            initialPrice: formatarParaReal.format(
              data.price_overview.initial / 100,
            ),
            discountPercent: data.price_overview.discount_percent,
            genres: data.genres ?? [],
            trailerUrl: data.movies?.[0]?.hls_h264 ?? "",
          };
        } catch {
          return null;
        }
      }),
    );

    const results = await Promise.all(detailsPromises);

    const cleanResults = semNulos(results);

    cacheBestGames = { dados: cleanResults, expira: Date.now() + TTL };

    return res.status(200).json(cleanResults);
  } catch (error) {
    console.error("Erro ao buscar melhores jogos:", error);
    return res.status(500).json({ erro: "Erro ao buscar jogos." });
  }
}

export async function getGameById(req: Request, res: Response) {
  try {
    const { gameid } = req.params;

    const data = await buscarDetalhesSteam(gameid);

    if (!data) {
      return res.status(404).json({ erro: "Jogo não encontrado." });
    }

    const plataformas = data.platforms ?? {};
    const platformsArray = Object.keys(plataformas).filter(
      (key) => plataformas[key] === true,
    );

    // A Steam entrega os idiomas como HTML com <br> e <strong>.
    // Removemos o rodapé de asteriscos e quebramos por vírgula
    // respeitando os parênteses (ex.: "Português - Brasil (Texto)")
    const cleanBaseString = (data.supported_languages ?? "").replace(
      /<br>\s*<strong>\*<\/strong>.*$/i,
      "",
    );

    const languagesArray = cleanBaseString
      .replace(/<strong>\*<\/strong>/g, "")
      .split(/,(?![^()]*\))/)
      .map((lang) => lang.replace(/<[^>]*>?/gm, "").trim());

    return res.status(200).json({
      id: Number(gameid),
      gameName: data.name,
      headerImage: data.header_image,
      description: data.short_description ?? "",
      initialPrice: data.price_overview
        ? formatarParaReal.format(data.price_overview.initial / 100)
        : "Grátis",
      price: data.price_overview
        ? formatarParaReal.format(data.price_overview.final / 100)
        : "Grátis",
      trailerUrl: data.movies?.[0]?.hls_h264 ?? "",
      screenshots: data.screenshots ?? [],
      detailedDescription: data.detailed_description ?? "",
      genres: data.genres ?? [],
      systemRequirements: normalizarRequisitos(data.pc_requirements),
      tags: data.categories ?? [],
      platforms: platformsArray,
      discountPercent: data.price_overview
        ? data.price_overview.discount_percent
        : "",
      releaseDate: data.release_date?.date ?? "Em breve",
      developers: data.developers ?? [],
      publishers: data.publishers ?? [],
      languages: languagesArray,
    });
  } catch (error) {
    console.error("Erro ao buscar jogo:", error);
    return res.status(500).json({ erro: "Erro ao buscar jogo." });
  }
}

export async function getBestOffers(req: Request, res: Response) {
  if (cacheBestOffers && Date.now() < cacheBestOffers.expira) {
    return res.json(cacheBestOffers.dados);
  }

  try {
    // CheapShark: maiores promoções ativas na Steam (storeID = 1),
    // ordenadas por Deal Rating (desconto + relevância do jogo)
    const cheapSharkResponse = await axios.get(
      "https://www.cheapshark.com/api/1.0/deals?storeID=1&sortBy=Deal%20Rating&pageSize=30",
      {
        headers: {
          "User-Agent": "FTGamestore/1.0 (contato@ftgamestore.com)",
        },
      },
    );

    const deals = cheapSharkResponse.data as {
      steamAppID?: string;
      savings: string;
    }[];

    const candidateAppIds = deals
      .filter((deal) => deal.steamAppID && Number(deal.savings) > 0)
      .map((deal) => deal.steamAppID as string);

    // Remove duplicados (DLCs ou edições especiais do mesmo jogo)
    const uniqueAppIds = [...new Set(candidateAppIds)].slice(0, 30);

    const detailsPromises = uniqueAppIds.map((appId) =>
      limite(async () => {
        try {
          const data = await buscarDetalhesSteam(appId);
          if (!data) return null;

          // Descarta bundles e jogos sem preço padrão
          if (!data.price_overview) return null;

          // Garante que a promoção ainda está ativa na Steam do Brasil
          if (data.price_overview.discount_percent === 0) return null;

          // Descarta jogos com pouca representatividade
          const totalAvaliacoes = data.recommendations?.total ?? 0;
          if (totalAvaliacoes < 10000) return null;

          return {
            id: appId,
            gameName: data.name,
            headerImage: data.header_image,
            price: formatarParaReal.format(data.price_overview.final / 100),
            initialPrice: formatarParaReal.format(
              data.price_overview.initial / 100,
            ),
            discountPercent: data.price_overview.discount_percent,
            genres: data.genres ?? [],
            detailedDescription: data.detailed_description ?? "",
            shortDescription: data.short_description ?? "",
            screenshots: data.screenshots ?? [],
            trailerUrl: data.movies?.[0]?.hls_h264 ?? "",
          };
        } catch {
          return null;
        }
      }),
    );

    const results = await Promise.all(detailsPromises);

    const validOffers = semNulos(results);

    validOffers.sort((a, b) => b.discountPercent - a.discountPercent);

    const finalResults = validOffers.slice(0, 15);

    cacheBestOffers = { dados: finalResults, expira: Date.now() + TTL };

    return res.status(200).json(finalResults);
  } catch (error) {
    console.error("Erro ao buscar ofertas:", error);
    return res.status(500).json({ erro: "Erro ao buscar ofertas de jogos." });
  }
}
