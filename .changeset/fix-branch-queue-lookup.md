---
"dintaifung-queue-skill": patch
---

Fix queue lookup returning the default branch's data: fetch the chosen branch from page JS via the site's own endpoint, ignore `-1` numbers, use `storeid`/`www.dintaifung.tw` for the direct API, open the browser once per query, and support `DINTAIFUNG_CHROMIUM_PATH`.
