import { useId, useState, type ChangeEvent, type ReactElement } from "react";
import type { OrderLine } from "../api/types";

export type SaveResult = { ok: true; line: OrderLine } | { ok: false; error: string };

interface Props {
  line: OrderLine;
  onSave: (quantity: number) => Promise<SaveResult>;
}

// What the buyer sees after a save: nothing yet, an error message, or "Saved".
type Feedback = { kind: "none" } | { kind: "error"; message: string } | { kind: "saved" };

const GENERIC_ERROR = "Something went wrong. Please try again.";

// The texts from SPEC.md. Any code not listed here gets the generic message.
function errorMessage(code: string, packSize: number): string {
  switch (code) {
    case "INVALID_QUANTITY":
      return "Enter a whole number from 1 to 999.";
    case "NOT_PACK_MULTIPLE":
      return `Quantity must be a multiple of ${packSize}.`;
    case "ORDER_NOT_EDITABLE":
      return "This order can no longer be changed.";
    default:
      return GENERIC_ERROR;
  }
}

export function QuantityEditor({ line, onSave }: Props): ReactElement {
  const inputId: string = useId();
  // Kept as the raw text from the input, so the buyer can clear it while typing.
  const [value, setValue] = useState<string>(String(line.quantity));
  const [saving, setSaving] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<Feedback>({ kind: "none" });

  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    setValue(event.target.value);
  };

  const handleSave = async (): Promise<void> => {
    if (saving) return; // never send twice
    setSaving(true);
    setFeedback({ kind: "none" }); // a new attempt clears the old message
    try {
      const result: SaveResult = await onSave(Number(value));
      setFeedback(result.ok ? { kind: "saved" } : { kind: "error", message: errorMessage(result.error, line.packSize) });
    } catch {
      // onSave failed without an answer (for example the network is down).
      setFeedback({ kind: "error", message: GENERIC_ERROR });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <p>{line.description}</p>
      <label htmlFor={inputId}>Quantity</label>
      <input id={inputId} type="number" min={1} max={999} step={line.packSize} value={value} onChange={handleChange} />
      <button type="button" onClick={handleSave} disabled={saving}>
        Save
      </button>
      {feedback.kind === "error" && <p role="alert">{feedback.message}</p>}
      {feedback.kind === "saved" && <p role="status">Saved</p>}
    </div>
  );
}
