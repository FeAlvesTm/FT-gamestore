import { api } from "./api";

export interface Review {
  id: string;
  autor: {
    nome: string;
    avatar: string | null;
  };
  horasJogadas: number;
  idioma: string;
  texto: string;
  textoCompleto?: string;
  foiTruncado: boolean;
  data: string;
  recomendou: boolean;
  util: number;
}

export interface ResumoReviews {
  notaDescricao: string;
  percentualPositivo: number;
  totalReviews: number;
  recentes: number;
}

export interface ResultadoReviews {
  resumo: ResumoReviews;
  reviews: Review[];
  proximoCursor: string | null;
}

export async function fetchGameReviews(
  gameId: number | string,
  idioma?: string,
): Promise<ResultadoReviews> {
  const params = idioma ? { language: idioma } : undefined;

  const { data } = await api.get<ResultadoReviews>(`/games/reviews/${gameId}`, {
    params,
  });

  return data;
}
