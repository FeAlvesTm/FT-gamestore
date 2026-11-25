import express from "express";
import * as authController from "../controllers/authController.js";
import { requireAuth } from "../middlewares/requireAuth.js";

export const authRouter = express.Router();

authRouter.post("/signup", authController.signup);
authRouter.post("/login", authController.login);
authRouter.get("/me", requireAuth, authController.getUser);
authRouter.patch("/me", requireAuth, authController.updateUser);
authRouter.patch("/password", requireAuth, authController.updatePassword);
authRouter.post("/logout", authController.logout);
