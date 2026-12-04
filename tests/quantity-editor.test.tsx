// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi, type Mock } from "vitest";
import type { OrderLine } from "../src/api/types";
import { QuantityEditor, type SaveResult } from "../src/ui/QuantityEditor";

afterEach(cleanup);

const line: OrderLine = {
  id: "L1",
  sku: "BALL-5",
  description: "Training ball, size 5",
  packSize: 6,
  unitPriceCents: 1500,
  quantity: 12,
};

type Setup = {
  onSave: Mock<(quantity: number) => Promise<SaveResult>>;
  input: HTMLInputElement;
  button: HTMLButtonElement;
  finish: (result: SaveResult) => Promise<void>;
};

// onSave stays pending until finish() is called, so we can look at the "saving" state.
function setup(): Setup {
  let resolve: (result: SaveResult) => void = () => {};
  const onSave = vi.fn(
    (_quantity: number): Promise<SaveResult> => new Promise<SaveResult>((r) => (resolve = r)),
  );
  render(<QuantityEditor line={line} onSave={onSave} />);
  return {
    onSave,
    input: screen.getByLabelText("Quantity") as HTMLInputElement,
    button: screen.getByRole("button", { name: "Save" }) as HTMLButtonElement,
    finish: (result: SaveResult): Promise<void> => act(async () => resolve(result)),
  };
}

describe("QuantityEditor: form and saving state", () => {
  it("shows a number input labelled Quantity with the current quantity", () => {
    const s = setup();
    expect(s.input.type).toBe("number");
    expect(s.input.value).toBe("12");
  });

  it("calls onSave with the typed quantity as a number", () => {
    const s = setup();
    fireEvent.change(s.input, { target: { value: "18" } });
    fireEvent.click(s.button);
    expect(s.onSave).toHaveBeenCalledWith(18);
  });

  it("disables Save while onSave has not finished, then enables it again", async () => {
    const s = setup();
    fireEvent.click(s.button);
    expect(s.button.disabled).toBe(true);
    await s.finish({ ok: true, line });
    expect(s.button.disabled).toBe(false);
  });

  it("does not send twice while saving", () => {
    const s = setup();
    fireEvent.click(s.button);
    fireEvent.click(s.button);
    expect(s.onSave).toHaveBeenCalledTimes(1);
  });
});

describe("QuantityEditor: messages", () => {
  const cases: [string, string][] = [
    ["INVALID_QUANTITY", "Enter a whole number from 1 to 999."],
    ["NOT_PACK_MULTIPLE", "Quantity must be a multiple of 6."],
    ["ORDER_NOT_EDITABLE", "This order can no longer be changed."],
    ["NOT_FOUND", "Something went wrong. Please try again."],
    ["SOMETHING_ELSE", "Something went wrong. Please try again."],
  ];
  for (const [error, message] of cases) {
    it(`shows the exact spec text for ${error}, with no "Saved"`, async () => {
      const s = setup();
      fireEvent.click(s.button);
      await s.finish({ ok: false, error });
      expect(screen.getByRole("alert").textContent).toBe(message);
      expect(screen.queryByRole("status")).toBeNull();
    });
  }

  it('shows "Saved" on success, with no error', async () => {
    const s = setup();
    fireEvent.click(s.button);
    await s.finish({ ok: true, line });
    expect(screen.getByRole("status").textContent).toBe("Saved");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("an error is replaced by Saved when the next save works", async () => {
    const s = setup();
    fireEvent.click(s.button);
    await s.finish({ ok: false, error: "NOT_PACK_MULTIPLE" });
    fireEvent.click(s.button);
    expect(screen.queryByRole("alert")).toBeNull(); // cleared while the new save runs
    await s.finish({ ok: true, line });
    expect(screen.getByRole("status").textContent).toBe("Saved");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the generic message and re-enables Save when onSave throws", async () => {
    let reject: (reason: Error) => void = () => {};
    const onSave = vi.fn((_quantity: number): Promise<SaveResult> => new Promise<SaveResult>((_r, rej) => (reject = rej)));
    render(<QuantityEditor line={line} onSave={onSave} />);
    const button = screen.getByRole("button", { name: "Save" }) as HTMLButtonElement;
    fireEvent.click(button);
    await act(async () => reject(new Error("network down")));
    expect(screen.getByRole("alert").textContent).toBe("Something went wrong. Please try again.");
    expect(button.disabled).toBe(false);
  });
});
