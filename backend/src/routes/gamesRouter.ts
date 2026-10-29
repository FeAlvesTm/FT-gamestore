import express from "express";
import * as gamesController from "../controllers/gamesController.js";
import * as criticsReviewsController from "../controllers/criticsReviewsController.js";
import * as reviewsController from "../controllers/reviewsController.js";
import * as catalogController from "../controllers/catalogController.js";

export const gamesRouter = express.Router();

gamesRouter.get("/catalog", catalogController.getCatalog);

gamesRouter.get("/catalog/sync", catalogController.getSyncStatus);
gamesRouter.post("/catalog/sync", catalogController.postSyncAgora);

gamesRouter.get("/", gamesController.getBestGames);
gamesRouter.get("/best-offers", gamesController.getBestOffers);
gamesRouter.get("/gamepage-details/:gameid", gamesController.getGameById);
gamesRouter.get(
  "/gamepage/critics-reviews/:gameId",
  criticsReviewsController.getGameCriticsDynamic,
);
gamesRouter.get("/reviews/:gameid", reviewsController.getGameReviews);
