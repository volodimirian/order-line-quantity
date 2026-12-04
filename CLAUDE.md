# order-line-quantity

What to build is in `SPEC.md`, the task rules are in `README.md`, and the step-by-step plan is in `PLAN.md`.

## Rules for this project

- Never edit anything in `check/`. Run `npm run check` to see the score.
- Work phase by phase as in `PLAN.md`, one small commit per phase. Mark each phase as done in `PLAN.md` once it passes.

## TypeScript: always write explicit types

Describe types explicitly instead of relying on inference:
- Give every function an explicit return type and typed parameters. This includes handlers, callbacks stored in variables, and React components (props interface plus return type).
- Name the shapes data comes in and goes out in, with a `type`/`interface`: request params, request bodies, response bodies, component props, state. Reuse the existing types in `src/api/types.ts` (for example `ErrorCode`) instead of plain `string`.
- Type Express handlers fully: `Request<Params, ResBody, ReqBody>` and `Response<ResBody>`.
- External input (request bodies, JSON) is `unknown` until a type guard narrows it. Never cast it with `as`.
- Never use `any`, `as any`, `@ts-ignore`, `@ts-nocheck` or `@ts-expect-error`. Keep `strict` on.
- After each change, run `npm run typecheck` and `npm test`, and report the result.
