# Translator API (Cloudflare Pages Function)

The backend for the EN→LV translator. Deployed as the **`translator-api`** Pages project,
separately from the frontend in the repository root (`en-lv-translator`).

`functions/api/translate.ts` is what actually serves traffic — a Pages Function that proxies
to Claude Haiku. `src/index.ts` and `wrangler.toml` describe a standalone Worker of the same
name that is **not** what is deployed; treat the Pages Function as the live path.

## Deploy

Both Pages projects are **direct upload** — there is no git integration, so a push here
deploys nothing. Deploy explicitly:

```
npx wrangler pages deploy public --project-name=translator-api
```

`ANTHROPIC_API_KEY` is set as a Pages environment variable, not in this repo.

## History

This code lived only in `/root/translator-worker` on the VPS and was untracked until
2026-09-12 — the live source existed on exactly one disk. Moved here so the frontend and
backend are versioned together, the way dochas-times keeps `frontend/` and `worker/`.

Note the key is shared with Receipt Splitter and Dóchas Times. When it runs out of credits
all three break at once, which is why `translate.ts` names that cause explicitly rather
than returning a generic 502 — it went unnoticed for two months.
