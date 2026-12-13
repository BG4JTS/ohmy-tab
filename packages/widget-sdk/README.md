# `@ohmytab/widget-sdk`

Zero-dependency TypeScript/ESM & IIFE SDK (`<= 2 KB` gzip) for building sandboxed OhMyTab v0.4.0+ widgets.

## Quick Start

### Via `<script>` (Local `.zip` / Folder / Static HTML)

```html
<link rel="stylesheet" href="./omt-preset.css" />
<script src="./omt-sdk.iife.js"></script>
<script>
  omt.init().then((ctx) => {
    console.log('Mounted', ctx.instanceId, ctx.size, ctx.theme);
  });
</script>
```

### Via ESM / npm

```ts
import { omt } from '@ohmytab/widget-sdk';
import '@ohmytab/widget-sdk/preset.css';

const ctx = await omt.init();
omt.onTheme((theme) => console.log(theme.paradigm, theme.mode));
```

## API

- `omt.init(options?)`: Sends `omt:ready` and resolves with `OmtContext` (`instanceId`, `size`, `locale`, `theme`, `config`, `lifecycle`).
- `omt.getContext()`: Returns the latest `OmtContext` snapshot or `null`.
- `omt.onTheme(cb)`: Subscribes to `omt:theme` updates and auto-applies `--omt-*` tokens to `:root`.
- `omt.onResize(cb)`: Subscribes to `omt:resize` (`{ tileSize, width, height }`).
- `omt.onLifecycle(cb)`: Subscribes to `omt:lifecycle` (`{ visible, reducedMotion }`).
- `omt.onConfig(cb)`: Subscribes to `omt:config` instance configuration changes.
- `omt.storage.get(key) / set(key, value) / remove(key) / clear()`: Instance-isolated KV storage (`512 KB` quota).
- `omt.fetch(url, init?)`: Host-proxied HTTPS `GET`/`HEAD` fetch restricted to `manifest.permissions.domains`.

See [docs/WIDGET-SDK.md](../../docs/WIDGET-SDK.md) for the full developer guide.
