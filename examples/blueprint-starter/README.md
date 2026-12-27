# Blueprint Starter (Declarative YAML Widget)

A zero-JavaScript declarative widget blueprint. It runs natively inside OhMyTab with zero iframe overhead and zero network calls.

## Quick Start

1. Copy [`hello-quote.yaml`](./hello-quote.yaml) to `registry/blueprints/<your-id>.yaml` (or run `pnpm new:blueprint <your-id>` to generate and register it automatically).
2. Add the matching JSON spec to `declarativeWidgets` in `registry/catalog.json`.
3. Validate locally:

```bash
pnpm validate:registry
```
