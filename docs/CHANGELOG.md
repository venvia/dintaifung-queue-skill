# Changelog

## [Unreleased]

### Fixed
- Queue lookup read the default branch's data (e.g. 新生店 showed 「無提供內用」 with no numbers): now fetches the chosen branch from page JS via the site's own endpoint
- `-1` values (category not calling) are no longer reported as queue numbers
- Direct API call uses form field `storeid` and host `www.dintaifung.tw` (matches the site and its TLS certificate)

### Changed
- `query` opens the browser once instead of twice
- `DINTAIFUNG_CHROMIUM_PATH` lets you use an existing Chromium build

## [1.0.0] — 2026-04-24

### Added
- Full TypeScript rewrite with strict mode
- Commander.js CLI (query/list/monitor subcommands)
- Hybrid query: API-first with Playwright DOM fallback
- Unit tests with Vitest (36 tests)
- Changesets version management
- Development documentation
- pnpm package manager
