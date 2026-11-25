import express from "express";
import * as checkoutController from "../controllers/ordersController.js";
import { requireAuth } from "../middlewares/requireAuth.js";

export const ordersRouter = express.Router();

ordersRouter.post(
  "/createOrder",
  requireAuth,
  checkoutController.createMpOrder,
);

ordersRouter.get("/userOrders", requireAuth, checkoutController.getUserOrders);

ordersRouter.get("/status/:codigo", requireAuth, checkoutController.getOrderStatus);

ordersRouter.get("/library", requireAuth, checkoutController.getLibrary);
