---
name: fusn-icon-refresh
description: Update FUSN logos/icons in apps/web, including header logo, WFUSN icon in SelectToken, top price icon, and cache-busting for immutable image caching.
---

# FUSN Icon Refresh

## Purpose

Use this skill when users ask to replace icons/logos or when icon changes do not appear due to browser cache.

## Source of Truth (Current Convention)

- WFUSN/WPOP should use the same icon as FUSN chain icon.
- Unified icon path: `/images/chains/8379.png?v=1`

## Key Files

### Chain Icon (FUSN)

- `apps/web/public/images/chains/8379.png`
- Used by chain-native icon rendering and by WFUSN/WPOP unified icon rule.

### Header Logos

- `apps/web/public/logo.png` (mobile)
- `apps/web/public/logoWIthText.png` (desktop dark theme)
- `apps/web/public/logoWIthTextBlack.png` (desktop light theme)
- `apps/web/src/config/logo.ts` (`customLogoPaths` if filenames change)

### Browser Tab Icon (Favicon)

- `apps/web/public/favicon.ico`
- `apps/web/src/pages/_document.tsx` (`<link rel="shortcut icon" href="/favicon.ico" />`)
- `apps/web/public/manifest.json` (icons entry includes `favicon.ico`)

Rule: replacing only `favicon.ico` is enough when path is unchanged; if still old, clear browser cache or hard refresh.

### Favicon Scope Difference (Important)

- `apps/web`: uses local favicon path (`/favicon.ico`).
- `apps/aptos`: may use remote favicon URL in `apps/aptos/pages/_document.tsx`.

Rule:
- For `apps/web`, replace `apps/web/public/favicon.ico`.
- For `apps/aptos`, first verify `_document.tsx` favicon href:
  - If remote URL, update href to local `/favicon.ico` before replacing local file.

### WFUSN Icon in SelectToken

- `apps/web/src/config/constants/tokenLists/fusn-default.tokenlist.json`
- `apps/web/src/config/constants/tokenLists/pancake-default.tokenlist.json`
- `apps/web/src/utils/getTokenLogoURL.ts`

Rule: token list `logoURI` and `getTokenLogoURL` fallback must point to the same icon path.

### Header Price Icon (Top Menu)

- `apps/web/src/components/PopPrice/PopPrice.tsx`
Rule: `PopLogo` should use the same FUSN icon path as WFUSN.

## Cache-Busting Rule (Important)

`apps/web/next.config.mjs` sets long-lived `immutable` cache for `/images/*`.
If users still see old icon:
1. Rename file and update all references (preferred), or
2. Add/update query version in URL (e.g. `?v=1` -> `?v=2`).

Note: `favicon.ico` may also be cached aggressively by browsers even without query params.
If favicon does not update, hard refresh and clear site data/cache.

## Validation Checklist

- Search old path and ensure no stale references remain.
- Search new path and confirm expected references.
- Run lints for edited files.
- Tell user to hard refresh (`Cmd+Shift+R`) and reopen token modal if needed.
