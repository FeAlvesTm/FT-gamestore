import { api } from "./api";

export interface CriticaVeiculo {
  veiculo: string;
  nota: string;
  texto: string;
}

export interface GameCriticsData {
  topCriticScore: number;
  recommendPercent: number;
  reviews: CriticaVeiculo[];
}

export async function fetchGameCritics(
  gameId: number,
  gameName: string,
): Promise<GameCriticsData> {
  const url = gameName
    ? `/games/gamepage/critics-reviews/${gameId}?name=${encodeURIComponent(gameName)}`
    : `/games/gamepage/critics-reviews/${gameId}`;

  const { data } = await api.get<GameCriticsData>(url);
  return data;
}
