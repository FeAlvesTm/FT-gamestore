import { api } from "./api";

/**
 * Rótulo genérico — serve para tag no catálogo e para gênero na página
 * do jogo. A forma é a mesma: `{ id, description }`.
 */
export interface Tag {
  id: number;
  description: string;
}

/** @deprecated use `Tag`. Mantido porque `GameDetails` ainda usa. */
export type Genre = Tag;

export interface Screenshot {
  id: number;
  path_thumbnail: string;
  path_full: string;
}

export interface SystemRequirements {
  minimum: string;
  recommended: string;
}

export interface GameSummary {
  id: number;
  gameName: string;
  headerImage: string;
  price: string;
  initialPrice: string;
  discountPercent: number;
  trailerUrl: string;
  /** Tags da comunidade Steam. No catálogo vêm do banco; na home, dos gêneros da API. */
  tags: Tag[];
}

export interface GameOffer extends GameSummary {
  shortDescription: string;
  screenshots: Screenshot[];
}

export interface CatalogPage {
  items: GameSummary[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface GameDetails extends GameSummary {
  description: string;
  detailedDescription: string;
  screenshots: Screenshot[];
  systemRequirements: SystemRequirements;
  releaseDate: string;
  developers: string[];
  publishers: string[];
  languages: string[];
  platforms: string[];
  /** Gêneros da Steam (12 fixos) — a página do jogo os exibe separados das tags. */
  genres: Tag[];
  categories: Tag[];
}

export async function getBestGames(): Promise<GameSummary[]> {
  const { data } = await api.get<GameSummary[]>("/games");
  return data;
}

export async function getBestOffers(): Promise<GameOffer[]> {
  const { data } = await api.get<GameOffer[]>("/games/best-offers");
  return data;
}

export async function getGameById(id: string | number): Promise<GameDetails> {
  const { data } = await api.get<GameDetails>(`/games/gamepage-details/${id}`);
  return data;
}

export async function getCatalogGames(
  page = 1,
  limit = 15,
): Promise<CatalogPage> {
  const { data } = await api.get<CatalogPage>("/games/catalog", {
    params: { page, limit },
  });
  return data;
}

export async function getAllCatalogGames(
  onProgress?: (carregados: number, total: number) => void,
): Promise<GameSummary[]> {
  const LIMITE = 60;

  const CONCORRENCIA = 6;

  const MAX_PAGINAS = 200;

  const primeira = await getCatalogGames(1, LIMITE);

  const acumulado: GameSummary[] = [...primeira.items];
  onProgress?.(acumulado.length, primeira.total);

  const totalPaginas = Math.min(primeira.totalPages, MAX_PAGINAS);

  const restantes: number[] = [];
  for (let p = 2; p <= totalPaginas; p++) restantes.push(p);

  for (let i = 0; i < restantes.length; i += CONCORRENCIA) {
    const lote = restantes.slice(i, i + CONCORRENCIA);

    const paginas = await Promise.all(
      lote.map((p) => getCatalogGames(p, LIMITE)),
    );

    for (const pg of paginas) acumulado.push(...pg.items);

    onProgress?.(acumulado.length, primeira.total);
  }

  return acumulado;
}
