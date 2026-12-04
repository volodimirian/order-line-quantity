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
});
