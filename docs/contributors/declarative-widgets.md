---

title: Declarative YAML Widgets Guide
description: Build native, zero-JavaScript OhMyTab Bento widgets with Valibot-validated YAML blueprints.
---

# Declarative YAML Widgets Guide

> **Full Chinese Guide Available**: The complete, up-to-date guide is currently maintained in Simplified Chinese: [声明式 YAML 小组件开发指南 (ZH)](../zh/contributors/declarative-widgets.md). Translation PRs are welcome!

## Key Topics Covered

- **5-minute quick start**: Scaffolding with `pnpm new:blueprint <id>`, minimal offline YAML blueprint based on `examples/blueprint-starter/hello-quote.yaml`, and validation via `pnpm validate:registry`.
- **Spec v1 & responsive sizing**: Top-level fields in `src/widgets/declarative/schema.ts`, size adaptation across `2x1` / `2x2` / `4x2` / `4x3`, and layout bounds (max depth `10`, max nodes `120`).
- **Block reference**: Layout, Display, Collection, Interactive, and Productivity blocks under `src/widgets/declarative/blocks/`.
- **7 data pipelines**: `static`, `http-json`, `rss-atom`, `ical`, `local-kv` (64 KB isolated quota + built-in bindings), `browser` (optional permissions), and offline `system` sources, backed by a 64-entry LRU cache and SSRF domain guards (`src/widgets/declarative/data-pipeline.ts`).
- **Zero-`eval` expressions & actions**: Interpolation, `calc(...)`, built-in pipes (`compactNumber`, `fixed`, `relativeTime`, `pickByDay`, `pickByIndex`, `split`, etc.), and interactive KV actions (`src/widgets/declarative/expr-engine.ts`).
- **Ecosystem adapters**: Importing Glance YAML, Homepage `services.yaml` / `bookmarks.yaml`, Adaptive Cards, and RSS/OPML subscriptions (`src/widgets/declarative/adapters/`).

For full sandboxed HTML/JS/CSS widgets, see [WIDGET-SDK.md](../WIDGET-SDK.md).
