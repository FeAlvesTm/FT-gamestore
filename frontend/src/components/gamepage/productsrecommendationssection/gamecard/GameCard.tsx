import { useRef, useState } from "react";
import classes from "./GameCard.module.css";

interface GameCardProps {
  title: string;
  price: number;
  coverUrl: string;
  trailerUrl: string;
}

export function GameCard({
  title,
  price,
  coverUrl,
  trailerUrl,
}: GameCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const START_OFFSET = 6; // Segundos a pular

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

  return (
    <div className={classes["grid-item"]}>
      <div
        className={classes["grid-item-media"]}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <img
          src={coverUrl}
          alt={title}
          style={{ opacity: isHovered ? 0 : 1, transition: "opacity 0.3s" }}
        />

        <video
          ref={videoRef}
          src={trailerUrl}
          muted
          loop
          playsInline
          style={{ opacity: isHovered ? 1 : 0, transition: "opacity 0.3s" }}
        />
      </div>

      <div className={classes["grid-item-info"]}>
        <h1>{title}</h1>
        <span>R$ {price}</span>
      </div>
    </div>
  );
}
