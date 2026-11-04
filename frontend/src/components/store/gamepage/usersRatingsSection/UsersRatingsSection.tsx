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

/**
 * Resultado da última busca, guardando junto o `gameId` que o produziu.
 *
 * Guardar o id permite DERIVAR o estado de carregamento em vez de
 * sincronizá-lo com `setState` dentro do efeito — que dispara renders em
 * cascata e é justamente o que a regra do React reclama.
 */
type Resultado =
  | { gameId: number; situacao: "ok"; dados: ResultadoReviews }
  | { gameId: number; situacao: "erro"; dados: null };

/** Quantas reviews mostrar de início. O backend devolve até 100. */
const INICIAL = 5;

/**
 * Set vazio compartilhado. Usado como fallback para não criar um `new Set()`
 * a cada render quando nenhuma review está expandida.
 */
const NENHUMA_EXPANDIDA: ReadonlySet<string> = new Set();

/**
 * "2026-09-27T21:03:41.000Z" → "27/09/2026"
 *
 * Não usamos `toLocaleDateString` direto no JSX porque ele depende do
 * locale do navegador do visitante. Aqui forçamos pt-BR.
 */
function formatarData(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR");
}

/**
 * A Steam não tem nota em estrelas — só recomendação sim/não.
 * Derivamos a nota de 0 a 5 a partir do percentual positivo
 * (89% positivo ≈ 4,5 de 5), que é o mesmo critério que a loja já usava.
 */
function notaDe0a5(percentualPositivo: number): string {
  return ((percentualPositivo / 100) * 5).toFixed(2);
}

/**
 * A Steam devolve o idioma por extenso em inglês ("english", "portuguese").
 * Aqui viramos uma sigla curta para caber abaixo do nome no card.
 * O fallback mostra o valor original em maiúsculas — nunca quebra.
 */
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

  /**
   * Guarda PARA QUAL jogo o "ver todas" foi ativado, não um boolean solto.
   *
   * Assim o estado é derivado (`mostrarTodasPara === gameId`): ao navegar
   * para outro jogo, ele volta a "recolhido" sozinho — sem precisar de
   * `setMostrarTodas(false)` dentro do efeito, que seria outro setState
   * síncrono.
   */
  const [mostrarTodasPara, setMostrarTodasPara] = useState<number | null>(null);

  /**
   * Mesma ideia, agora para as reviews individuais: guarda o `gameId` +
   * o conjunto de ids expandidos. Trocar de jogo zera sozinho, sem
   * `setState` dentro do efeito.
   */

  const [ordem, setOrdem] = useState<OrdemReview>("relevancia");

  const reviewsOrdenadas = useMemo(() => {
    if (!resultado || resultado.situacao !== "ok") return [];
    return ordenarReviews(resultado.dados.reviews, ordem);
  }, [resultado, ordem]);

  const [expandidas, setExpandidas] = useState<{
    gameId: number;
    ids: Set<string>;
  } | null>(null);

  useEffect(() => {
    // Flag de cleanup: evita setState em componente já desmontado
    // (o StrictMode do React dispara o efeito duas vezes em dev)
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

  /**
   * Derivação com `&&` em vez de `?.` de propósito: o TypeScript só
   * consegue estreitar o tipo (provar que `expandidas` não é null) numa
   * comparação direta. Com `expandidas?.gameId === gameId` ele não
   * estreita, e `expandidas.ids` falharia como "possibly null".
   */
  const idsExpandidos: ReadonlySet<string> =
    expandidas && expandidas.gameId === gameId
      ? expandidas.ids
      : NENHUMA_EXPANDIDA;

  const alternarReview = (id: string) => {
    setExpandidas((atual) => {
      // Copy-on-write: clona o Set para o React detectar a mudança,
      // já que mutar o Set no lugar não dispara re-render.
      const base = atual && atual.gameId === gameId ? atual.ids : null;
      const ids = new Set<string>(base ?? []);

      if (ids.has(id)) ids.delete(id);
      else ids.add(id);

      return { gameId, ids };
    });
  };

  // Carregando quando ainda não há resultado OU quando o resultado é de
  // outro jogo (navegar de /games/gamepage/1 para .../2 não remonta o
  // componente). Nenhum setState síncrono necessário.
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

  // Sem reviews em PT-BR não há o que mostrar: evita seção vazia na tela.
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
                    // Perfil privado, conta deletada ou STEAM_API_KEY ausente.
                    // O bloco mantém o tamanho para o layout não pular.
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
