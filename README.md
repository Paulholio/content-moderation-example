# Content Moderation Example

A Vite + React app that moderates direct image URLs using OpenAI's `omni-moderation-latest` model.

## Prerequisites

- Node.js 18+
- An [OpenAI API key](https://platform.openai.com/api-keys)

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the environment template and add your API key:

   ```bash
   cp .env.example .env
   ```

   Edit `.env` and set `OPENAI_API_KEY`.

## Development

Start the Vite dev server and API server together:

```bash
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:3001 (proxied via Vite at `/api`)

Paste one or more **direct image URLs** (one per line) and click **Moderate**.

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Run frontend + API in development |
| `npm run dev:client` | Vite only |
| `npm run dev:server` | API server only |
| `npm run build` | Type-check and build frontend |
| `npm run start` | Run API server |
| `npm run lint` | ESLint |

## How it works

1. The browser sends image URLs to `POST /api/moderate`.
2. The API server calls OpenAI's moderation endpoint for each URL (up to 3 concurrent requests).
3. Results are returned per URL: pass/flag status, flagged image categories, and scores.
4. If OpenAI cannot fetch an image URL, that row shows an error message. The server does not download images.

## Notes

- Image URLs must be publicly reachable by OpenAI over HTTPS.
- Only direct image URLs are supported (not webpage URLs).
