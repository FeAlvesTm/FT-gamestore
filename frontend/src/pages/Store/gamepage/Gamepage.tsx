import classes from "./Gamepage.module.css";

import { Header } from "../../../components/mainpage/Header.tsx";
import { VideoPlayer } from "../../../components/gamepage/videoplayer/VideoPlayer.tsx";
import { GameInfoSection } from "../../../components/gamepage/gameinfosection/GameInfoSection.tsx";
import { GameBanner } from "../../../components/gamepage/gamebanner/GameBanner.tsx";
import { CriticsRatingSection } from "../../../components/gamepage/criticsratingsection/CriticsRatingSection.tsx";
import { ProductsRecommendationSection } from "../../../components/gamepage/productsrecommendationssection/ProductsRecommendationsSection.tsx";
import { UsersRatingsSection } from "../../../components/gamepage/usersRatingsSection/UsersRatingsSection.tsx";

import { useState } from "react";

export default function Gamepage() {
  const [isVideoOpen, setIsVideoOpen] = useState(false);
  const trailerUrl =
    "https://video.akamai.steamstatic.com/store_trailers/1593500/407499/b52ca4e830b9763bb0a54b7d2aa8fcc266c575c1/1750708238/hls_264_master.m3u8?t=1634742053";

  return (
    <>
      <main className={classes.gamePage}>
        <Header />
        <button
          onClick={() => setIsVideoOpen(true)}
          className={classes.playButton}
          title="Assistir Trailer"
        >
          <span className={classes.playButtonPulse} />
          <svg className={classes.playButtonIcon} viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
        </button>
        <VideoPlayer
          isOpen={isVideoOpen}
          onClose={() => setIsVideoOpen(false)}
          videoUrl={trailerUrl}
        />

        <GameBanner />
        <GameInfoSection />
        <CriticsRatingSection />
        <ProductsRecommendationSection />
        <UsersRatingsSection />
      </main>
    </>
  );
}
