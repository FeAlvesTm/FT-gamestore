import classes from "./UsersRatingsSection.module.css";
import { useEffect, useState, useMemo } from "react";
import {
  fetchGameReviews,
  type ResultadoReviews,
  type Review,
} from "../../../../services/reviewsService";
import {
  ProgressBar,
  ProgressTrack,
  ProgressIndicator,
} from "../../../ui/Progress";
import { Placeholder } from "../../../ui/Placeholder";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface UsersRatingsSectionProps {
  gameId: number;
}

type Resultado =
  | { gameId: number; situacao: "ok"; dados: ResultadoReviews }
  | { gameId: number; situacao: "erro"; dados: null };

const INICIAL = 5;

const NENHUMA_EXPANDIDA: ReadonlySet<string> = new Set();

function formatarData(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR");
}

function notaDe0a5(percentualPositivo: number): string {
  return ((percentualPositivo / 100) * 5).toFixed(2);
}

const IDIOMA_SIGLA: Record<string, string> = {
  portuguese: "PT-BR",
  brazilian: "PT-BR",
  english: "EN",
  spanish: "ES",
  latam: "ES-419",
  french: "FR",
  german: "DE",
  italian: "IT",
  russian: "RU",
  japanese: "JA",
  korean: "KO",
  schinese: "ZH-CN",
  tchinese: "ZH-TW",
  polish: "PL",
  turkish: "TR",
  thai: "TH",
  ukrainian: "UA",
};

function siglaIdioma(idioma: string): string {
  return IDIOMA_SIGLA[idioma.toLowerCase()] ?? idioma.toUpperCase();
}

type OrdemReview = "relevancia" | "recentes" | "antigas" | "uteis" | "horas";

const OPCOES_ORDEM: { value: OrdemReview; label: string }[] = [
  { value: "relevancia", label: "Relevância" },
  { value: "recentes", label: "Mais Recentes" },
  { value: "antigas", label: "Mais Antigas" },
  { value: "uteis", label: "Mais Úteis" },
  { value: "horas", label: "Mais Horas Jogadas" },
];

function ordenarReviews(reviews: Review[], ordem: OrdemReview): Review[] {
  const reviewsCopy = [...reviews];

  switch (ordem) {
    case "recentes":
      return reviewsCopy.sort(
        (a, b) => new Date(b.data).getTime() - new Date(a.data).getTime(),
      );

    case "antigas":
      return reviewsCopy.sort(
        (a, b) => new Date(a.data).getTime() - new Date(b.data).getTime(),
      );

    case "uteis":
      return reviewsCopy.sort((a, b) => b.util - a.util);

    case "horas":
      return reviewsCopy.sort((a, b) => b.horasJogadas - a.horasJogadas);

    case "relevancia":
      return reviewsCopy;
  }
}

export function UsersRatingsSection({ gameId }: UsersRatingsSectionProps) {
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [mostrarTodasPara, setMostrarTodasPara] = useState<number | null>(null);
  const [ordem, setOrdem] = useState<OrdemReview>("relevancia");

  const [expandidas, setExpandidas] = useState<{
    gameId: number;
    ids: Set<string>;
  } | null>(null);

  const reviewsOrdenadas = useMemo(() => {
    if (!resultado || resultado.situacao !== "ok") return [];
    return ordenarReviews(resultado.dados.reviews, ordem);
  }, [resultado, ordem]);

  useEffect(() => {
    let ativo = true;

    fetchGameReviews(gameId, "brazilian")
      .then((dados) => {
        if (ativo) setResultado({ gameId, situacao: "ok", dados });
      })
      .catch(() => {
        if (ativo) setResultado({ gameId, situacao: "erro", dados: null });
      });

    return () => {
      ativo = false;
    };
  }, [gameId]);

  const idsExpandidos: ReadonlySet<string> =
    expandidas && expandidas.gameId === gameId
      ? expandidas.ids
      : NENHUMA_EXPANDIDA;

  const alternarReview = (id: string) => {
    setExpandidas((atual) => {
      const base = atual && atual.gameId === gameId ? atual.ids : null;
      const ids = new Set<string>(base ?? []);

      if (ids.has(id)) ids.delete(id);
      else ids.add(id);

      return { gameId, ids };
    });
  };

  if (!resultado || resultado.gameId !== gameId) {
    return (
      <section className={classes.usersRatingsSection}>
        <Placeholder titulo="Carregando avaliações..." carregando />
      </section>
    );
  }

  if (resultado.situacao === "erro") {
    return (
      <section className={classes.usersRatingsSection}>
        <Placeholder
          titulo="Não foi possível carregar as avaliações dos jogadores."
          detalhe="Tente novamente mais tarde"
        />
      </section>
    );
  }

  const { resumo, reviews } = resultado.dados;
  const mostrarTodas = mostrarTodasPara === gameId;
  const visiveis = mostrarTodas
    ? reviewsOrdenadas
    : reviewsOrdenadas.slice(0, INICIAL);
  const percentualNegativo = 100 - resumo.percentualPositivo;

  if (reviews.length === 0) {
    return (
      <section className={classes.usersRatingsSection}>
        <div className={classes.usersRatings}>
          <div className={classes.usersRatingsHeader}>
            <div className={classes.usersRatingsTitle}>
              <h1>Avaliações dos jogadores</h1>
              <div></div>
            </div>
          </div>
          <Placeholder titulo="Ainda não há avaliações em português para este jogo." />
        </div>
      </section>
    );
  }

  return (
    <section className={classes.usersRatingsSection}>
      <div className={classes.usersRatings}>
        <div className={classes.usersRatingsHeader}>
          <div className={classes.usersRatingsTitle}>
            <h1>Avaliações dos jogadores</h1>
            <div></div>
          </div>
          <div className={classes.reviewsToolbar}>
            <Select
              items={OPCOES_ORDEM}
              value={ordem}
              onValueChange={(valor) => setOrdem(valor as OrdemReview)}
            >
              <SelectTrigger className="w-52" aria-label="Ordenar avaliações">
                <SelectValue />
              </SelectTrigger>

              <SelectContent>
                {OPCOES_ORDEM.map((opcao) => (
                  <SelectItem key={opcao.value} value={opcao.value}>
                    {opcao.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className={classes.overallGameRating}>
          <div className={classes.gameReviews}>
            <div className={classes.gameScoreInfo}>
              <div className={classes.gameScoreContainer}>
                <div className={classes.gameScore}>
                  {notaDe0a5(resumo.percentualPositivo)}
                </div>
                <div className={classes.gameMaxScore}>/5</div>
              </div>
              <h1>
                {resumo.notaDescricao} ·{" "}
                {resumo.totalReviews.toLocaleString("pt-BR")} avaliações
              </h1>
            </div>
          </div>

          <div className={classes.gameProgressBars}>
            <div className={classes.progressBarContainer}>
              <ProgressBar value={resumo.percentualPositivo}>
                <ProgressTrack className={classes.tracker}>
                  <ProgressIndicator className={classes.indicator} />
                </ProgressTrack>
              </ProgressBar>
              <h1>{resumo.percentualPositivo}%</h1>
            </div>

            <div className={classes.progressBarContainer}>
              <ProgressBar value={percentualNegativo}>
                <ProgressTrack className={classes.tracker}>
                  <ProgressIndicator className={classes.indicatorNegativo} />
                </ProgressTrack>
              </ProgressBar>
              <h1>{percentualNegativo}%</h1>
            </div>
          </div>
        </div>

        <div className={classes.usersReviews}>
          {visiveis.map((review) => {
            const aberta = idsExpandidos.has(review.id);

            return (
              <div key={review.id} className={classes.userReview}>
                <div className={classes.userReviewProfileCard}>
                  {review.autor.avatar ? (
                    <img
                      src={review.autor.avatar}
                      alt={`Avatar de ${review.autor.nome}`}
                      className={classes.userProfileImage}
                    />
                  ) : (
                    <div
                      className={classes.userProfileImage}
                      aria-hidden="true"
                    />
                  )}
                  <h2>{review.autor.nome}</h2>
                  <p className={classes.authorLang}>
                    {siglaIdioma(review.idioma)}
                  </p>
                </div>

                <div className={classes.userReviewContentCard}>
                  <p>
                    {formatarData(review.data)} · {review.horasJogadas}h jogadas
                  </p>

                  <span>
                    {review.recomendou ? "👍 Recomendou" : "👎 Não recomendou"}
                    {review.util > 0 && ` · ${review.util} acharam útil`}
                  </span>

                  <p className={classes.reviewText}>
                    {aberta && review.textoCompleto
                      ? review.textoCompleto
                      : review.texto}
                  </p>

                  {review.foiTruncado && (
                    <button
                      type="button"
                      className={classes.reviewToggle}
                      onClick={() => alternarReview(review.id)}
                    >
                      {aberta ? "Mostrar menos" : "Ler avaliação completa"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {reviewsOrdenadas.length > INICIAL && (
          <button
            type="button"
            onClick={() => setMostrarTodasPara(mostrarTodas ? null : gameId)}
            className={classes.addReviewButton}
          >
            {mostrarTodas
              ? "Mostrar menos"
              : `Ver todas as ${reviewsOrdenadas.length} avaliações`}
          </button>
        )}
      </div>
    </section>
  );
}
