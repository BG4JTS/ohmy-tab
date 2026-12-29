---

title: Dotfiles & Privacy FAQ
description: Back up and migrate with Dotfiles JSON, share sanitized omt2: codes, review minimal revocable permissions, and reset local extension storage.
---

# Dotfiles & Privacy FAQ

> **Full Guide Available in Simplified Chinese**: The complete English translation of this page is coming soon. For the complete FAQ, please read the [Simplified Chinese edition (`Dotfiles 备份与隐私 FAQ`)](../zh/user/dotfiles-and-privacy.md). Translation PRs are warmly welcome — see [`CONTRIBUTING.md`](../../CONTRIBUTING.md).

## Key Topics Covered

- **Dotfiles JSON Export & Import**: What syncs inside `ohmytab.dotfiles.json` (theme, layout, Dock, shortcuts, search engines, quick links, notes, todos, timers, weather, wallpaper settings) vs. what stays device-local (L3 offline media library, granted browser permissions, API keys, L1 snapshot).
- **`omt2:` Share Codes & Auto-Sanitization**: How `sanitizeDotfilesForShare` resets `developer` options, clears `ecosystem.lanAllowlist` and `wallpaper.imageProxyBaseUrl`, and strips private local KV keys before sharing. Use `omt-style1:` to share only theme and CSS rules.
- **Minimal, Revocable Permissions & Zero Telemetry**: Required install permissions are only `storage` and `unlimitedStorage`. Optional permissions (`bookmarks`, `topSites`, `favicon`, and per-domain `optional_host_permissions`) are requested strictly on demand and can be revoked inside **Help Center (`?`) → FAQ & Privacy**. See [`PRIVACY.md`](../../PRIVACY.md) for the full policy.
- **Local Storage Architecture & Full Reset**: How L1 (`localStorage`), L2 (`chrome.storage.local`), and L3 (`IndexedDB` / `OPFS`) work (complete key list in [`docs/wiki/_generated/runtime-contracts.md`](../wiki/_generated/runtime-contracts.md)), plus restoring defaults, Safe Style Mode (`Alt+Shift+0`), and full data deletion.

## Related Guides

- [Getting Started in 5 Minutes](./getting-started.md)
- [Wallpaper Engine 3.0 & Troubleshooting](./wallpapers.md)
- [Styling & Custom CSS](./styling-and-css.md)
