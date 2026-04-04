# n8n workflows (spec slice 9)

Portable workflow JSON lives in [`workflows/`](workflows/). Import in n8n: **Workflows → … → Import from File**.

## Environment variables (n8n)

Set these in your n8n instance (UI **Settings → Variables**, Docker `environment`, or process env):

| Variable | Purpose |
|----------|---------|
| `HONO_BASE_URL` | API origin without trailing slash, e.g. `http://host.docker.internal:3000` or your deployed URL |
| `HONO_INGEST_API_KEY` | Same value as backend `API_KEY` (sent as `X-API-Key`) |
| `YOUTUBE_DATA_API_KEY` | [YouTube Data API v3](https://developers.google.com/youtube/v3) key (daily workflow only) |

If `HONO_BASE_URL` is unset, workflows default to `http://localhost:3000` (fine when n8n runs on the same host as the API).

## Workflows

1. **`manual-ingest-sample.json`** — Manual trigger → fixed sample body → `POST /api/v1/ingest`. Use to verify connectivity, auth, and LLM/DB on the backend.
2. **`daily-youtube-to-ingest.json`** — **Cron 02:00 UTC**: search for videos published after the last 24 hours (max 25), fetch `snippet` + `statistics`, map to `IngestRequest` shape, then `POST /api/v1/ingest`. Branches skip the HTTP call when search returns nothing or mapping yields an empty list.

Orchestration only: mapping is limited to field alignment with [`backend/src/schemas.ts`](../backend/src/schemas.ts); trend logic stays in Hono.
