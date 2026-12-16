# Nutrition Workflow project conventions

Apply these rules throughout the repository when writing, refactoring or reviewing code. Use them for new code and for the parts of existing code touched by the task. Flag violations in code reviews with a concrete location and suggested fix.

## Organize by feature and responsibility

Keep related files together in the folder that owns the feature. Within each folder, separate pure logic, constants and types even when they have only one caller. Use descriptive names such as `diary.utils.ts`, `diary.consts.ts` and `diary.types.ts`. Create files as needed.

| File | Responsibility |
| --- | --- |
| `*.utils.ts` | All pure logic, including calculations, mappings, predicates, formatting, parsing and data transformations. Pass in variable inputs such as the current date. |
| `*.consts.ts` | Fixed values such as limits, defaults, timeouts, prompt text, lookup tables and reusable labels. Prefer `as const` for literal collections. |
| `*.types.ts` | Type aliases, interfaces, component props, request and response contracts, and schema-inferred types. Use type-only imports and exports. |
| `*.schema.ts` | Runtime schemas. Import fixed limits from constants and custom validation predicates from utilities. Derive corresponding types with `z.infer` in the types file. |

Keep runtime configuration in configuration modules. Keep local bindings for computed results inside the function that uses them. A local `const` holding a request result is runtime data.

Split larger groups by purpose, for example `nutrition.utils.ts` and `local-day.utils.ts`. Avoid global catch-all files. Promote code to the narrowest common folder when multiple features share it. Client and server contracts and calculations belong in a framework-independent shared folder. Keep browser code independent of server controllers, stores and services.

## Keep NestJS controllers free of logic

Controllers declare routes, bind parameters with decorators, delegate to one service method and return its result. Keep handlers as direct calls.

```ts
@Post()
save(@Body() meal: ReviewedMeal, @Headers('idempotency-key') key: string) {
  return this.diaryService.save(meal, key);
}
```

- Guards enforce access policies. Pipes and schemas validate and parse incoming data.
- Services own workflow decisions, branching, sequencing and coordination. Delegate pure work to utilities.
- Stores own persistence, queries and conflict handling. API clients own external transport.
- Use exception filters for shared HTTP error translation.

Keep validation branches, calculations, response shaping, direct store calls and error handling out of controllers. Apply this rule to every endpoint, including health checks.

## Separate React rendering from behavior

- Components render JSX and wire events. Give each component one UI responsibility.
- Hooks manage state, effects and asynchronous workflows. Return data and actions. Keep JSX in components.
- API modules handle HTTP requests, headers and response handling. Extract pure transformations into utilities.
- Keep entry points focused on bootstrapping. Keep workflow state with the component or hook that owns its full lifetime.

## Write small, readable TypeScript

- Give each function one purpose and a descriptive name. Keep each step at a consistent level of abstraction. Prefer early returns and named predicates over deep nesting and nested ternaries.
- Prefer `map` for transformations, `filter` for selection, `reduce` for aggregation, `find` for one match, and `some` or `every` for boolean checks. Use `flatMap` when each input produces zero or more outputs.
- Give reducers an explicit initial value and meaningful parameter names. Prefer short, readable operations. Use a loop when it makes early exits or sequential asynchronous work clearer. Avoid side effects in `map`.
- Prefer immutable inputs, `readonly` collections and immutable updates. Avoid unnecessary copies in large reductions.
- Use strict typing, inference for obvious locals, `unknown` with narrowing at external boundaries, and discriminated unions for mutually exclusive states. Avoid `any`, unchecked casts and non-null assertions. Use `satisfies` to check object shapes while preserving inference.
- Reuse existing contracts and utilities. Keep each rule in one place. Avoid speculative abstractions, trivial wrappers and dense one-liners.

## Before finishing

Check file placement, controller delegation, type safety, duplication and function scope. For code changes, run the relevant checks from the repository root and report any unverified behavior.

- Client build — `npm.cmd run build --prefix client`
- Server build — `npm.cmd run build --prefix server`
- Server tests — `npm.cmd test --prefix server`
