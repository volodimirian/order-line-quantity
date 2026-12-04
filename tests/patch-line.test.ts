import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/api/app";
import { createStore } from "../src/api/store";
import type { Order, OrderLine } from "../src/api/types";

const patch = (order: string, line: string, body: object) =>
  request(createApp(createStore())).patch(`/orders/${order}/lines/${line}`).send(body);

describe("PATCH /orders/:orderId/lines/:lineId", () => {
  it("404 when the order does not exist", async () => {
    const r = await patch("SO-9999", "L1", { quantity: 6 });
    expect([r.status, r.body.error]).toEqual([404, "NOT_FOUND"]);
  });

  it("404 when the line does not exist", async () => {
    const r = await patch("SO-1001", "L9", { quantity: 6 });
    expect([r.status, r.body.error]).toEqual([404, "NOT_FOUND"]);
  });

  it("409 when the order is not a draft, even with a valid quantity", async () => {
    const r = await patch("SO-1002", "L1", { quantity: 8 });
    expect([r.status, r.body.error]).toEqual([409, "ORDER_NOT_EDITABLE"]);
  });

  it("409 comes before quantity validation", async () => {
    const r = await patch("SO-1002", "L1", { quantity: -1 });
    expect([r.status, r.body.error]).toEqual([409, "ORDER_NOT_EDITABLE"]);
  });

  const invalidBodies: object[] = [
    {},
    { quantity: null },
    { quantity: "12" },
    { quantity: 6.5 },
    { quantity: 0 },
    { quantity: -6 },
    { quantity: 1000 },
    { quantity: true },
  ];
  for (const body of invalidBodies) {
    it(`422 INVALID_QUANTITY for ${JSON.stringify(body)}`, async () => {
      const r = await patch("SO-1001", "L1", body);
      expect([r.status, r.body.error]).toEqual([422, "INVALID_QUANTITY"]);
    });
  }

  it("accepts the edges 1 and 999 as valid numbers (then checks the pack size)", async () => {
    // L1 has packSize 6, so 1 and 999 pass step 3 and fail step 4.
    const low = await patch("SO-1001", "L1", { quantity: 1 });
    const high = await patch("SO-1001", "L1", { quantity: 999 });
    expect([low.body.error, high.body.error]).toEqual(["NOT_PACK_MULTIPLE", "NOT_PACK_MULTIPLE"]);
  });

  it("422 NOT_PACK_MULTIPLE when the quantity is not a whole number of packs", async () => {
    const r = await patch("SO-1001", "L1", { quantity: 13 });
    expect([r.status, r.body.error]).toEqual([422, "NOT_PACK_MULTIPLE"]);
  });

  it("uses the line's own pack size (L2 is packs of 10)", async () => {
    const r = await patch("SO-1001", "L2", { quantity: 12 });
    expect([r.status, r.body.error]).toEqual([422, "NOT_PACK_MULTIPLE"]);
  });
});

describe("PATCH success and no side effects", () => {
  it("200 with the whole updated order and the total recalculated over every line", async () => {
    const app = createApp(createStore());
    const r = await request(app).patch("/orders/SO-1001/lines/L2").send({ quantity: 50 });
    expect(r.status).toBe(200);
    const body: Order = r.body;
    expect(body.id).toBe("SO-1001");
    expect(body.lines.map((l: OrderLine): number => l.quantity)).toEqual([12, 50]); // L1 untouched
    expect(body.totalCents).toBe(12 * 1500 + 50 * 400);
  });

  it("saves the change: a later GET returns the new quantity and total", async () => {
    const app = createApp(createStore());
    await request(app).patch("/orders/SO-1001/lines/L1").send({ quantity: 18 });
    const again = await request(app).get("/orders/SO-1001");
    const body: Order = again.body;
    expect(body.lines[0].quantity).toBe(18);
    expect(body.totalCents).toBe(18 * 1500 + 20 * 400);
  });

  it("a rejected request leaves the order exactly as before", async () => {
    const store = createStore();
    const app = createApp(store);
    const before = JSON.stringify(store.get("SO-1001"));
    for (const quantity of [13, 0, "12", null, 1000]) {
      const r = await request(app).patch("/orders/SO-1001/lines/L1").send({ quantity });
      expect(r.status).toBe(422);
    }
    expect(JSON.stringify(store.get("SO-1001"))).toBe(before);
  });

  it("a non-draft order is never changed", async () => {
    const store = createStore();
    const app = createApp(store);
    const before = JSON.stringify(store.get("SO-1002"));
    await request(app).patch("/orders/SO-1002/lines/L1").send({ quantity: 12 });
    expect(JSON.stringify(store.get("SO-1002"))).toBe(before);
  });
});
