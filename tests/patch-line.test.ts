import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/api/app";
import { createStore } from "../src/api/store";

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
