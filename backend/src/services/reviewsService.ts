import { buscarReviewsBrutas, buscarPerfis } from "./steamReviewsClient.js";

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

export interface OpcoesServicoReviews {
  languages?: string | number;
  numPorPagina?: number;
  cursor?: string;
  idiomaFiltro?: string;
}

const BBCODE_BLOCO =
  /\[\/?(?:h1|h2|h3|p|hr|list|olist|quote|code|spoiler|table|tr|th|td|center|left|right)\b(?:=[^\]]*)?\]/gi;

const BBCODE_INLINE =
  /\[\/?(?:b|i|u|s|strike|\*|url|img|noparse|previewyoutube)\b(?:=[^\]]*)?\]/gi;

function limparBbcode(texto: string): string {
  if (!texto) return "";

  return texto
    .replace(BBCODE_BLOCO, "\n")
    .replace(BBCODE_INLINE, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const LIMITE_TEXTO = 400;

function truncar(texto: string, limite = LIMITE_TEXTO): string {
  if (texto.length <= limite) return texto;

  const corte = texto.lastIndexOf(" ", limite);
  const fim = corte > limite * 0.8 ? corte : limite;

  return texto.slice(0, fim).trimEnd() + "…";
}

function minutosParaHoras(minutos: number | undefined): number {
  if (!minutos || minutos < 0) return 0;
  return Math.round(minutos / 60);
}

function timestampParaISO(segundos: number): string {
  return new Date(segundos * 1000).toISOString();
}

function numeroSeguro(valor: number | string | undefined): number {
  if (valor === undefined) return 0;
  const numero = typeof valor === "string" ? parseFloat(valor) : valor;
  return Number.isFinite(numero) ? numero : 0;
}

export async function obterReviews(
  appid: number,
  opcoes: OpcoesServicoReviews = {},
): Promise<ResultadoReviews> {
  const resposta = await buscarReviewsBrutas({
    appid,
    languages: opcoes.languages,
    numPorPagina: opcoes.numPorPagina,
    cursor: opcoes.cursor,
  });

  const resumoBruto = resposta.response.query_summary;
  const reviewsBrutas = resposta.response.reviews ?? [];

  let validas = reviewsBrutas.filter(
    (r) => !r.refunded && !r.written_during_early_access,
  );

  if (opcoes.idiomaFiltro) {
    validas = validas.filter((r) => r.language === opcoes.idiomaFiltro);
  }

  const ordenadas = [...validas].sort(
    (a, b) =>
      numeroSeguro(b.weighted_vote_score) - numeroSeguro(a.weighted_vote_score),
  );

  const steamids = ordenadas.map((r) => r.author?.steamid).filter(Boolean);
  const perfis = await buscarPerfis(steamids);

  const reviews: Review[] = ordenadas.map((r) => {
    const perfil = perfis.get(r.author.steamid);
    const textoLimpo = limparBbcode(r.review);
    const precisaCortar = textoLimpo.length > LIMITE_TEXTO;

    return {
      id: r.recommendationid,
      autor: {
        nome: perfil?.personaname ?? "Jogador",
        avatar: perfil?.avatarfull ?? null,
      },
      horasJogadas: minutosParaHoras(
        r.author.playtime_at_review ?? r.author.playtime_forever,
      ),
      idioma: r.language,
      texto: truncar(textoLimpo),
      textoCompleto: precisaCortar ? textoLimpo : undefined,
      foiTruncado: precisaCortar,
      data: timestampParaISO(r.timestamp_created),
      recomendou: r.voted_up,
      util: r.votes_up,
    };
  });

  const total = resumoBruto.total_reviews ?? 0;
  const positivas = resumoBruto.total_positive ?? 0;

  return {
    resumo: {
      notaDescricao: resumoBruto.review_score_desc ?? "",
      percentualPositivo: total > 0 ? Math.round((positivas / total) * 100) : 0,
      totalReviews: total,
      recentes: resposta.response.total_matching ?? 0,
    },
    reviews,
    proximoCursor: resposta.response.cursor ?? null,
  };
}
