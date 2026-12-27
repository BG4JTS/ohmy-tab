# Single-File `.js` Widget Starter

A zero-boilerplate sandboxed widget in one JavaScript file. OhMyTab reads the `// ==OhMyTabWidget==` header before execution so users can review metadata and permissions upfront.

## Quick Start

1. Generate your own copy with `pnpm new:widget my-focus --single`, or use [`quick-focus.js`](./quick-focus.js) directly.
2. In OhMyTab, open **Widget Gallery -> Online Market -> + Local Pack -> Import `.js` / `.zip`**.
3. Pick `quick-focus.js` and add it to your desktop grid.

`window.omt` (`init`, `onTheme`, `onResize`, `onLifecycle`, `storage`, `fetch`) is automatically injected into the sandbox.
