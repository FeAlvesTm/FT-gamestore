import classes from "./CriticsRatingSection.module.css";
import { CircularProgressbar } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";

export function CriticsRatingSection() {
  return (
    <section className={classes.criticsRatingSection}>
      <div className={classes.criticsRatings}>
        <div className={classes.criticsRatingsTitle}>
          <h1>Critics Reviews</h1>
          <div></div>
        </div>
        <div className={classes.criticsScores}>
          <div className={classes.criticsScoresItem}>
            <div className={classes.ratingCircle}>
              <CircularProgressbar value={94} text="94" />
            </div>
            <span>Top Critic Average</span>
          </div>
          <div className={classes.criticsScoresItem}>
            <div className={classes.ratingCircle}>
              <CircularProgressbar value={98} text="98" />
            </div>
            <span>Top Critic Average</span>
          </div>
          <div className={classes.criticsScoresItem}>
            <div className={classes.ratingCircle}>
              <img
                className={classes.criticsRatingImage}
                src="https://images.gog.com/e04a84869d6949930a2a21b1d6e3a2a10da03be6c76b96a58b83566ece38a6e6.webp"
              />
            </div>
            <span>Top Critic Average</span>
          </div>
        </div>
        <div className={classes.criticsCards}>
          <div className={classes.criticCard}>
            <div className={classes.criticCardTitle}>
              <h1>Game Rant</h1>
              <p>by Anthony Taormina</p>
            </div>
            <p className={classes.criticCardReview}>
              Despite eye-catching changes, the heart of this series remains
              gloriously unaltered.
            </p>
          </div>
          <div className={classes.criticCard}>
            <div className={classes.criticCardTitle}>
              <h1>Eurogamer</h1>
              <p>By Christian Donlan</p>
            </div>
            <p className={classes.criticCardReview}>
              Despite eye-catching changes, the heart of this series remains
              gloriously unaltered.
            </p>
          </div>
          <div className={classes.criticCard}>
            <div className={classes.criticCardTitle}>
              <h1>IGN</h1>
              <p>By Jonathon Dornbush</p>
            </div>
            <p className={classes.criticCardReview}>
              Despite eye-catching changes, the heart of this series remains
              gloriously unaltered.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
