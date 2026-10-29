import classes from "./WeekOfferGamecard.module.css";
import { Link } from "react-router";
import type { GameOffer } from "../../../../services/gamesService";

interface WeekOfferGameCardProps {
  game: GameOffer;
}

export function WeekOfferGameCard({ game }: WeekOfferGameCardProps) {
  const {
    id,
    gameName,
    price,
    headerImage,
    initialPrice,
    discountPercent,
    genres,
  } = game;

  const generosVisiveis = genres.slice(0, 3);

  return (
    <Link to={`/games/gamepage/${id}`} className={classes.gamecard}>
      <span className={classes.promoBadge}>-{discountPercent}%</span>
      <div className={classes.cardImageContainer}>
        <img src={headerImage} alt={`Capa de ${gameName}`} />
      </div>
      <div className={classes.gameInfoWrapper}>
        <div className={classes.gameInfo}>
          <h1 className={classes.gameTitle}>{gameName}</h1>
          <div className={classes.gameGenres}>
            {generosVisiveis.map((genre) => (
              <p key={genre.id}>{genre.description}</p>
            ))}
          </div>
        </div>
        <div className={classes.gamePrice}>
          <p>{initialPrice}</p>
          <span>{price}</span>
        </div>
      </div>
    </Link>
  );
}
