import classes from "./GameBanner.module.css";
import { useState } from "react";

import type { Screenshot } from "../../../../services/gamesService";

interface GameBannerProps {
  gameId: number;
  screenshots: Screenshot[];
}

export function GameBanner({ gameId, screenshots }: GameBannerProps) {
  const [fallbackStep, setFallbackStep] = useState(0);

  // URLs possíveis
  const highResSrc = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${gameId}/library_hero_2x.jpg`;
  const defaultSrc = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${gameId}/library_hero.jpg`;
  const screenshotSrc = screenshots?.[1]?.path_full ?? "";

  // Define qual src carregar com base no estágio atual
  const currentImageSrc = () => {
    if (fallbackStep === 0) return highResSrc;
    if (fallbackStep === 1) return defaultSrc;
    return screenshotSrc || defaultSrc;
  };

  const handleError = () => {
    if (fallbackStep === 0) {
      setFallbackStep(1);
    } else if (fallbackStep === 1 && screenshotSrc) {
      setFallbackStep(2);
    }
  };

  return (
    <section className={classes.gameBanner}>
      <img
        // 💡 A key={gameId} força o React a destruir e recriar o elemento <img>
        // e resetar o estado interno sempre que o jogo mudar, eliminando o useEffect.
        key={gameId}
        src={currentImageSrc()}
        onError={handleError}
        alt="Game Banner"
      />
      <div className={classes.promotionalBannerOverlay} aria-hidden="true" />
    </section>
  );
}
