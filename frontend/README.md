# Frontend

Interfața web a aplicației Vrancea Time Machine: Vite + ArcGIS Maps SDK for JavaScript (`@arcgis/core`).

## Pornire

```bash
cd frontend
cp .env.example .env   # completează după nevoie
npm install
npm run dev            # http://localhost:5173
```

Alte comenzi: `npm run build` (build de producție în `dist/`), `npm test` (teste Vitest).

## Variabile de mediu (`.env`)

| Variabilă | Rol |
|---|---|
| `VITE_API_BASE_URL` | URL-ul API-ului Express (implicit `http://localhost:3000`) |
| `VITE_USE_MOCKS` | `true` = date din `src/mocks/`, `false` = API-ul real |
| `VITE_ARCGIS_API_KEY` | opțional; basemap-urile clasice (`topo-vector`, `gray-vector`, `osm`) merg fără cheie |
| `VITE_ARCGIS_BASEMAP` | id-ul basemap-ului (implicit `topo-vector`) |

## Structură

```
src/
  main.js          punctul de intrare
  config.js        configurația din .env
  map/             MapView și layerele hărții
  api/             apelurile către API-ul backend
  mocks/           date mock folosite până sunt gata endpoint-urile
  styles/          CSS
tests/             teste Vitest pentru funcțiile pure
```

Layout-ul urmează documentația: bara de sus, panoul din stânga (filtre, căutare pe rază, legendă), harta în centru, TimeSlider jos.
Sloturile marcate în `index.html` sunt pentru task-urile următoare.
