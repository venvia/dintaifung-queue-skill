# Design Decisions

## In-page JS Query with API Fallback

```
Start → Playwright (one browser session): open queue page → read branch <select> → name→storeId
  → In page JS: fetch POST /Queue/Home/WebApiTest (form field `storeid`)
    → Success: normalize JSON → return (source: "playwright")
    → Fail: Node calls the same endpoint directly → return (source: "api")
```

Why not read the DOM after switching branches: the page renders the default
branch (信義店, 0001) on load, so `#waitTime` / `#dingBlock` are already visible
and a selector wait returns before the AJAX for the chosen branch lands. That
produced the default branch's "無提供內用" and empty numbers. Calling the
endpoint from page JS returns the chosen branch's JSON directly.

Endpoint response, e.g. `[{"store_id":"0015","wait_time":"50","num_1":"1393","num_2":"3294","num_3":"5196","num_4":"7084","togo_numbers":"","last_time":0}]`.
`"-"` and `"-1"` mean the category is not being called.

## TypeScript Strict Mode

- `strict: true`, `lib: ["ES2022", "DOM"]`
- DOM types needed for `frame.evaluate()` callbacks

## CLI via Commander.js

Lightweight, subcommand support, TypeScript friendly.

## State Persistence

Monitor state stored in `.monitor-state.json`:
- Simple: no database needed
- Portable: works anywhere

## No dist in Git

- `dist/` in `.gitignore`
- `package.json` `files` includes `dist/` for npm publish
- Developers use `pnpm start` (tsx) or `pnpm build`
