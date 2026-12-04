import { useId, useState, type ChangeEvent, type ReactElement } from "react";
import type { OrderLine } from "../api/types";

export type SaveResult = { ok: true; line: OrderLine } | { ok: false; error: string };

interface Props {
  line: OrderLine;
  onSave: (quantity: number) => Promise<SaveResult>;
}

export function QuantityEditor({ line, onSave }: Props): ReactElement {
  const inputId: string = useId();
  // Kept as the raw text from the input, so the buyer can clear it while typing.
  const [value, setValue] = useState<string>(String(line.quantity));
  const [saving, setSaving] = useState<boolean>(false);

  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    setValue(event.target.value);
  };

  const handleSave = async (): Promise<void> => {
    if (saving) return; // never send twice
    setSaving(true);
    try {
      await onSave(Number(value));
      // Showing the result (error or "Saved") comes in Phase 5.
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
    </div>
  );
}
