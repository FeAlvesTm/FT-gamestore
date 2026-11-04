import classes from "./Gamepage.module.css";
import { Layout } from "../../layout/Layout";
import { VideoPlayer } from "../../../components/store/gamepage/videoplayer/VideoPlayer";
import { GameInfoSection } from "../../../components/store/gamepage/gameinfosection/GameInfoSection";
import { GameBanner } from "../../../components/store/gamepage/gamebanner/GameBanner";
import { CriticsRatingSection } from "../../../components/store/gamepage/criticsratingsection/CriticsRatingSection";
import { ProductsRecommendationSection } from "../../../components/store/gamepage/productsrecommendationssection/ProductsRecommendationsSection";
import { UsersRatingsSection } from "../../../components/store/gamepage/usersRatingsSection/UsersRatingsSection";
import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { getGameById, type GameDetails } from "../../../services/gamesService";
import { Placeholder } from "../../../components/ui/Placeholder";

/**
 * Resultado da última busca, guardando junto o `gameid` que o produziu.
 *
 * Guardar o id permite DERIVAR o estado de carregamento em vez de
 * sincronizá-lo com `setState` dentro do efeito — que dispara renders
 * em cascata e é justamente o que a regra do React reclama.
 */
type Resultado =
  | { gameid: string; situacao: "ok"; game: GameDetails }
  | { gameid: string; situacao: "erro"; game: null };

export function GamePage() {
  const { gameid } = useParams<{ gameid: string }>();
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [isVideoOpen, setIsVideoOpen] = useState(false);

  useEffect(() => {
    if (!gameid) return;

    // Flag de cleanup: evita setState em componente já desmontado
    // (o StrictMode do React dispara o efeito duas vezes em dev)
    let ativo = true;

    getGameById(gameid)
      .then((dados) => {
        if (ativo) setResultado({ gameid, situacao: "ok", game: dados });
      })
      .catch(() => {
        if (ativo) setResultado({ gameid, situacao: "erro", game: null });
      });

    return () => {
      ativo = false;
    };
  }, [gameid]);

  // Carregando quando ainda não há resultado OU quando o resultado é de
  // outro jogo (caso de navegar de /games/gamepage/1 para .../2, em que o
  // componente não remonta). Nenhum setState síncrono necessário.
  if (!resultado || resultado.gameid !== gameid) {
    return (
      <Layout>
        <div className="w-full px-20 pt-40">
          <Placeholder
            titulo="Carregando dados do jogo..."
            carregando
            className="min-h-[600px]"
          />
        </div>
      </Layout>
    );
  }

  if (resultado.situacao === "erro") {
    return (
      <Layout>
        <div className="w-full px-20 pt-40">
          <Placeholder
            titulo="Não foi possível carregar este jogo."
            detalhe="Verifique o ID na URL"
            className="min-h-[600px]"
          />
        </div>
      </Layout>
    );
  }

  const game = resultado.game;

  return (
    <Layout>
      <main className={classes.gamePage}>
        {game.trailerUrl && (
          <>
            <button
              onClick={() => setIsVideoOpen(true)}
              className={classes.playButton}
              title="Assistir Trailer"
              type="button"
              aria-label="Assistir trailer"
            >
              <span className={classes.playButtonPulse} />
              <svg className={classes.playButtonIcon} viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </button>
            <VideoPlayer
              isOpen={isVideoOpen}
              onClose={() => setIsVideoOpen(false)}
              videoUrl={game.trailerUrl}
            />
          </>
        )}

        <GameBanner gameId={game.id} screenshots={game.screenshots} />
        <GameInfoSection {...game} />
        <CriticsRatingSection gameId={game.id} gameName={game.gameName} />
        <ProductsRecommendationSection />
        <UsersRatingsSection gameId={game.id} />
      </main>
    </Layout>
  );
}
