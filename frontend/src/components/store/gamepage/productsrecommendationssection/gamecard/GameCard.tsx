import { useRef, useState } from "react";
import classes from "./GameCard.module.css";
import { Link } from "react-router";
import type { GameSummary } from "../../../../../services/gamesService";

interface GameCardProps {
  game: GameSummary;
}

export function GameCard({ game }: GameCardProps) {
  const {
    id,
    gameName,
    price,
    headerImage,
    trailerUrl,
    initialPrice,
    discountPercent,
    genres,
  } = game;

  const [isHovered, setIsHovered] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const START_OFFSET = 6;

  const handleMouseEnter = () => {
    setIsHovered(true);
    if (videoRef.current) {
      videoRef.current.currentTime = START_OFFSET;
      videoRef.current.play().catch(() => {});
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    if (videoRef.current) {
      videoRef.current.pause();
    }
  };

  const generosVisiveis = genres.slice(0, 3);

  return (
    <Link to={`/games/gamepage/${id}`} className={classes["grid-item"]}>
      <div
        className={classes["grid-item-media"]}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <img
          src={headerImage}
          alt={gameName}
          style={{
            opacity: trailerUrl && isHovered ? 0 : 1,
            transition: "opacity 0.3s",
          }}
        />
        {trailerUrl && (
          <video
            ref={videoRef}
            src={trailerUrl}
            muted
            loop
            playsInline
            style={{ opacity: isHovered ? 1 : 0, transition: "opacity 0.3s" }}
          />
        )}
      </div>

      <div className={classes["grid-item-info"]}>
        <div className={classes.gameInfo}>
          <h1>{gameName}</h1>
          <span>
            {generosVisiveis.map((genre, index) => (
              <p key={genre.id}>
                {genre.description}
                {index < generosVisiveis.length - 1 && ", "}
              </p>
            ))}
          </span>
        </div>
        <div className={classes.gamePrice}>
          {discountPercent > 0 && <p>{initialPrice}</p>}
          <span>{price}</span>
        </div>
      </div>
    </Link>
  );
}
