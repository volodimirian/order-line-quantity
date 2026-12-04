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

const MIN_QUANTITY = 1;
const MAX_QUANTITY = 999;

// A real whole number from 1 to 999: a string like "12", null or 6.5 is not valid.
function isValidQuantity(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= MIN_QUANTITY && value <= MAX_QUANTITY;
}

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

      // 3. The quantity is missing, not a whole number, or outside 1 to 999.
      const quantity: unknown = req.body?.quantity;
      if (!isValidQuantity(quantity)) return fail(422, "INVALID_QUANTITY");

      // 4. The quantity must be a whole number of packs.
      if (quantity % line.packSize !== 0) return fail(422, "NOT_PACK_MULTIPLE");

      // Step 5 (the update) comes in the next phase.
      res.status(501).json({ error: "NOT_IMPLEMENTED" });
    },
  );

  return app;
}
