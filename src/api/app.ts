import express, { type Express, type Request, type Response } from "express";
import type { ErrorCode, Order } from "./types";
import { createStore } from "./store";

type OrderParams = { orderId: string };
type LineParams = { orderId: string; lineId: string };
// The body comes from the client, so nothing is trusted until it is checked.
type PatchLineBody = { quantity?: unknown };
// NOT_IMPLEMENTED is temporary: it goes away when steps 3-5 are in.
type ErrorBody = { error: ErrorCode | "NOT_IMPLEMENTED" };
type OrderResponse = Response<Order | ErrorBody>;

export function createApp(store: Map<string, Order> = createStore()): Express {
  const app: Express = express();
  app.use(express.json());

  app.get("/orders/:orderId", (req: Request<OrderParams>, res: OrderResponse): void => {
    const order: Order | undefined = store.get(req.params.orderId);
    if (!order) {
      res.status(404).json({ error: "NOT_FOUND" });
      return;
    }
    res.json(order);
  });

  // Task 1: implement this endpoint as described in SPEC.md.
  app.patch(
    "/orders/:orderId/lines/:lineId",
    (req: Request<LineParams, Order | ErrorBody, PatchLineBody>, res: OrderResponse): void => {
      const fail = (status: number, error: ErrorCode): void => {
        res.status(status).json({ error });
      };

      // 1. The order or the line does not exist.
      const order: Order | undefined = store.get(req.params.orderId);
      const line = order?.lines.find((l) => l.id === req.params.lineId);
      if (!order || !line) return fail(404, "NOT_FOUND");

      // 2. Only a draft order can be edited (checked before the quantity).
      if (order.status !== "draft") return fail(409, "ORDER_NOT_EDITABLE");

      // Steps 3-5 (quantity checks and the update) come in the next phases.
      res.status(501).json({ error: "NOT_IMPLEMENTED" });
    },
  );

  return app;
}
