# Template System

Static config lives in `app/lib/templates.ts` (no DB).
Downloadable `.xlsx` files live in `public/templates/{slug}.xlsx`.

## 5 Templates

| Slug | Name | Required columns | Row cap |
|------|------|-----------------|---------|
| `ranking` | Ranking | `rank, name, value, unit` | 20 |
| `leaderboard` | Leaderboard | `rank, name, score, category` | 20 |
| `comparison` | Comparison | `name, metric_1, metric_2, metric_3` | 10 |
| `bar-chart-race` | Bar Chart Race | `name, value, year` | 15 names × 20 years |
| `timeline` | Timeline | `year, event, description` | 30 |

## Validation (enforced in `/api/validate-sheet` AND `processes.ts`)

- Required columns must be present with exact header names
- No empty required fields
- `value`, `score`, `rank` → numeric
- `year` → 4-digit integer
- Row cap exceeded → block render with clear error

## Themes (MVP: 3)

| Slug | Description |
|------|-------------|
| `default` | Dark blue |
| `light` | Light/white |
| `neon` | Dark + neon accents |

Palette map lives in `app/lib/themes.ts`.

## Key API Routes

| Route | Purpose |
|-------|---------|
| `POST /api/validate-sheet` | Parse xlsx, validate schema, return `{ valid, errors, rows }` |
| `POST /api/stripe/checkout` | Create Stripe session for `projectId` |
| `POST /api/stripe/webhook` | On payment success → `QUEUED` + enqueue job |
| `GET /api/video-status/[projectId]` | Return `{ status, videoUrl }` |
| `GET /api/download/[projectId]` | Stream MP4 from S3 |

## UI Flow

```
/                        Landing — CTA → /templates
/templates               Template grid (auth required)
/new/[slug]              Step 1: download xlsx → Step 2: upload + configure → Step 3: pay
/projects/[id]/status    Poll status, show progress, download when done
/dashboard               Project list with status badges
/projects/[id]           Detail: player + download + delete
```

Polling interval: 3s. Disabled once status = `COMPLETED` or `FAILED`.
