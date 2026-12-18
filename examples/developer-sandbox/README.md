# OhMyTab Developer Options Sandbox Examples

This directory archives legacy HTML/iframe reference widgets from `registry/widgets/` as **Developer Options sandbox samples**:

- [`particle-clock/`](./particle-clock/) — Frameless Canvas orbital clock demonstrating `@ohmytab/widget-sdk` (`omt-sdk.iife.js`) lifecycle pause/resume under background tabs and `prefers-reduced-motion`.
- [`pixel-pomodoro/`](./pixel-pomodoro/) — Frameless retro pixel-art Pomodoro timer demonstrating custom styling and instance-isolated `omt.storage` persistence.

## Purpose

In OhMyTab v0.5.0+, the primary Widget Store moves to declarative, zero-iframe native widgets. Custom HTML/JS/Canvas iframe widgets remain supported strictly as an opt-in **Developer Options** sandbox capability.

Use these samples to test local pack import, sandbox RPC messaging, and permission gating without bundling legacy iframe demos inside the main `registry/widgets/` catalog.
