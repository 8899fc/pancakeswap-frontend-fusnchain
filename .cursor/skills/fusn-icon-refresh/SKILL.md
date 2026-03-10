---
name: fusn-icon-refresh
description: Updates FUSN branding assets and token icons in the frontend, including header logos, header price icon, WFUSN icon sources, and cache-busting for immutable static assets. Use when the user asks to replace logo/icon images or when image changes do not appear due to browser caching.
---

# FUSN Icon Refresh

## Purpose

Apply a consistent workflow for replacing visual assets in this repo:
- Header logos in `apps/web/public`
- Header price icon in menu price widget
- Token icons used in SelectToken and token rows
- Cache-busting changes when `immutable` caching blocks updates

## Default Workflow

1. Identify which icon type is requested:
   - Header logo
   - Header price icon
   - Token icon (WFUSN/USDT/etc.)
   - Chain icon
   - Favicon/manifest icon
2. Update file references and/or replace static image files.
3. If icon remains old, apply cache-busting.
4. Verify with a quick search and lint check.

## File Map

### Header Logos

- Mobile logo: `apps/web/public/logo.png`
- Desktop dark theme: `apps/web/public/logoWIthText.png`
- Desktop light theme: `apps/web/public/logoWIthTextBlack.png`
- Config path: `apps/web/src/config/logo.ts`

If keeping same filename, replace the image file only.  
If renaming files, update `customLogoPaths` in `apps/web/src/config/logo.ts`.

### WFUSN in SelectToken

Primary sources:
- `apps/web/src/config/constants/tokenLists/fusn-default.tokenlist.json`
- `apps/web/src/utils/getTokenLogoURL.ts`

Current WFUSN token:
- Address: `0x39Da1EdC75798EAB229B7D92593E0a6684645A70`

Preferred update rule:
- Keep `logoURI` and fallback mapping aligned to the same icon filename/base path.

### Header Price Icon (Top Menu)

Primary source:
- `apps/web/src/components/PopPrice/PopPrice.tsx`

Current implementation rule:
- Price icon is rendered by `PopLogo`.
- Prefer image source over hardcoded text badge for branding consistency.

Preferred path:
- `/images/tokens/wpop.png`

If user reports old icon after replacement:
- Append version query (e.g. `/images/tokens/wpop.png?v=2`) in the `src` attribute.

### Token Image Directory

- Local token assets: `apps/web/public/images/tokens/`
- Chain assets: `apps/web/public/images/chains/`

## Cache-Busting Rule (Important)

This project sets long-lived cache headers in `apps/web/next.config.mjs` for `/images/*`.
When replacing an existing file with the same name, browser may keep old image.

Use one of these approaches:

1. Rename icon file (recommended), then update all references.
2. Add a version query suffix to URL (e.g. `?v=2`) in:
   - token list `logoURI`
   - `getTokenLogoURL` return path for mapped tokens

For WFUSN specifically, update both:
- `apps/web/src/config/constants/tokenLists/fusn-default.tokenlist.json`
- `apps/web/src/utils/getTokenLogoURL.ts`

## Validation Checklist

- Search old icon paths and ensure no stale references remain.
- Search new icon path and confirm expected files reference it.
- Run lint diagnostics for edited files.
- If user still sees old icon, tell them to hard refresh and reopen token modal.

## Response Template

When done, report:
- Which files were changed
- Whether cache-busting was applied
- What the user should refresh/restart
