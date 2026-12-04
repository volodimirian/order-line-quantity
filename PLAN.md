# Plan: order line quantity (endpoint and screen)

You have 15 minutes: about 9 for the endpoint, about 6 for the screen. Each phase below is one small commit.

## What has to be added

| Where | Now | What it needs |
|---|---|---|
| [src/api/app.ts](src/api/app.ts) (lines 19-21) | The `PATCH /orders/:orderId/lines/:lineId` handler returns 501 | The 5-step check from `SPEC.md`, then the update |
| [src/ui/QuantityEditor.tsx](src/ui/QuantityEditor.tsx) (lines 11-13) | Shows only the line description and ignores `onSave` | The input, Save button, saving state and messages |
| [tests/](tests/) | One test | Optional: your own tests for each phase (`npm test` runs only this folder) |

Don't touch `store.ts`, `types.ts` or `check/`. `ErrorCode` already exists in `types.ts`, so use it.

**Gotchas from the check tests:**
- **The order of checks matters.** A submitted order with `quantity: -1` must return **409**, not 422, so the status check comes before validating the quantity.
- **The quantity must be a real number.** `"12"`, `null`, a missing value, `6.5`, `0` and `1002` must all return `INVALID_QUANTITY`. Use `typeof q === "number" && Number.isInteger(q) && q >= 1 && q <= 999`.
- **A rejected request must change nothing.** The test compares the whole stored order before and after. Do all the checks before changing anything, then save a new order object with `store.set`.
- **The total covers the whole order.** After L2 changes to 50, `totalCents` must be `12*1500 + 50*400`, and `GET` must return the same total.
- **Strict TypeScript.** No `any`: read `req.body?.quantity` as `unknown` and narrow it.

## Phase 0: Baseline (no commit) ✅ Done
Run `npm install` (or `--ignore-scripts`), then `npm test`, which should show 1 passed. Run `npm run check` once to see the starting score: 0/6 and 0/3.

## Phase 1: Endpoint, 404 and 409 ✅ Done (c2b06f4)
- Find the order, then the line. If either is missing, return 404 `NOT_FOUND`.
- If `order.status !== "draft"`, return 409 `ORDER_NOT_EDITABLE`.
- Tests: an unknown order, an unknown line, and the submitted order SO-1002 with both a valid and an invalid quantity.
- Commit: `feat(api): 404 and 409 checks for PATCH order line`

## Phase 2: Endpoint, quantity checks ✅ Done (b239c10)
- Add a small `isValidQuantity(value: unknown): value is number` helper. If it fails, return 422 `INVALID_QUANTITY`.
- If `quantity % line.packSize !== 0`, return 422 `NOT_PACK_MULTIPLE`.
- Tests: the six invalid bodies, plus 13 on a line with a pack size of 6.
- Commit: `feat(api): validate quantity and pack size`

## Phase 3: Endpoint, successful update ✅ Done (542bc0e)
- Build new `lines` with the changed quantity and recompute `totalCents` as the sum of `quantity * unitPriceCents` over all lines.
- Save it with `store.set(order.id, updated)` and return 200 with the updated order.
- Tests: a 200 response whose body and a follow-up `GET` both show the new total, and a store left unchanged after rejected requests.
- Commit: `feat(api): update line quantity and recalculate order total`
- Run `npm run check`. Target: T1 6/6.

## Phase 4: Screen, form and saving state ✅ Done (e4afb17)
- Keep the input value as a string in state, starting at `String(line.quantity)`.
- Use `<label htmlFor="qty">Quantity</label>` with `<input id="qty" type="number">`, plus a Save button.
- On click: set `saving`, then `await onSave(Number(value))`, then clear `saving` in `finally`. Keep the button `disabled={saving}` until then.
- Commit: `feat(ui): QuantityEditor input and save with disabled state`

## Phase 5: Screen, messages ✅ Done (babc1b7)
- Map error codes to the exact `SPEC.md` text. `NOT_PACK_MULTIPLE` uses `line.packSize`, and any other code gets the generic message.
- On `{ok:false}`, set the error and clear "Saved". On `{ok:true}`, set "Saved" and clear the error.
- Show the error with `role="alert"` and "Saved" with `role="status"`, only when each is set.
- If `onSave` throws, show the generic message rather than crashing.
- Commit: `feat(ui): show error and saved messages`
- Run `npm run check`. Target: T2 3/3.

## Phase 6: Final check ✅ Done (T1 6/6, T2 3/3, compiles, no unsafe shortcuts, check files 04d5a2ed)
`npm run typecheck` and `npm run check` should show all ✓, with "Unsafe shortcuts: none" and a check-files hash the same as in Phase 0. Commit only if something changed.

## How to review it
1. **One commit at a time.** Run `git log --oneline`, then `git show <sha>` for each commit, comparing it with the matching row of the `SPEC.md` table.
2. **Endpoint** ([src/api/app.ts](src/api/app.ts)):
   - Do the checks run in the table's order: 404, then 409, then 422 invalid, then 422 pack, then 200?
   - Does anything change before the last check passes?
   - Is the total computed over all lines?
3. **Screen** ([src/ui/QuantityEditor.tsx](src/ui/QuantityEditor.tsx)):
   - Does every message match `SPEC.md` word for word?
   - Is `saving` cleared in `finally`?
   - Can an error and "Saved" ever show at the same time?
4. **Tests:** `npm test` (yours), then `npm run check` (the official score).
5. **Scope:** `git diff --stat 1bb9fcf..HEAD` should only touch `src/` and `tests/` (plus this `PLAN.md`), never `check/`.
