# Consuming Rita From Another Repo

Rita should be usable by an app repo without copying demos, logs, coverage, or
local simulator artifacts. Consumers should depend on the framework API and keep
their own domain vocabulary in their own repo.

## Supported Consumption Path

The current package surface exports from:

```text
dist/core/index.js
dist/core/index.d.ts
```

Build Rita before consuming it:

```bash
npm run build
```

For early internal use, prefer a git dependency or workspace dependency. An npm
publish can come later when the API has survived at least one authored app.

## Consumer Responsibilities

The consuming app should own:

- domain vocabulary
- app-specific entities and value objects
- app-specific policies and use cases
- adapters for its storage and external systems
- deployment and runtime config

Rita owns:

- governed execution primitives
- scope and context promotion
- policy-mediated state evolution
- strict adapter/use-case/repository patterns
- trace/log conventions
- enforcement helpers

## Recommended App Shape

```text
src/
  domain/
  policies/
  usecases/
  adapters/
  projections/
  ports/
  index.ts
```

Start with in-memory adapters and then add durable adapters once the vocabulary
and use cases are stable.

