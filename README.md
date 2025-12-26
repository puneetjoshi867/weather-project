# Weather Dashboard (uou project)

Backend serves the frontend and proxies weather requests to OpenWeatherMap.

Quick start (backend):

```bash
cd backend
npm install
npm start
# opens at http://localhost:3001
```

API endpoints:
- `GET /api/weather?city=CityName`
- `GET /api/weather/coords?lat=...&lon=...`
- `GET /api/favourites`
- `POST /api/favourites` (JSON `{ "city": "Name" }`)

Put your OpenWeather API key in `backend/.env` as `WEATHER_API_KEY`.

## Netlify deploy (frontend + serverless weather function) ✅

- Push this project to GitHub.
- In Netlify: **New site** → **GitHub** → select the repo.
- Build & deploy settings:
  - Build command: (leave blank)
  - Publish directory: `frontend`
  - Functions directory: `netlify/functions` (configured via `netlify.toml`)
- In Netlify site **Environment** settings, add `WEATHER_API_KEY` = `<your API key>`.
- Deploy — the weather API will be available at `/api/weather` (proxied to the serverless function) and your site will be served by Netlify.

**Notes:**
- `favourites` uses localStorage and works without a backend.
- If you need a persistent SQLite-backed server, deploy the `backend/` to a Node host (Render/Railway) instead of using Netlify functions.
