# Vrancea Time Machine

Aplicație web GIS pentru explorarea istoricului seismic al României, în 2D și în 3D.
Proiect pentru cursul de GIS (ISI), 2026.

## Echipa Zdruncinații

| Nume | Grupa | Rol |
|---|---|---|
| Ana Mardaloescu | 341C5 | Lider de echipă, date și backend |
| Vlad-Ioan Moise | 343C5 | Harta 2D și interfața |
| Alexandru-Nicolae Negru | 345C1 | Autentificare, 3D, dashboard, administrare |

## Ce face aplicația

- Afișează cutremurele pe hartă, cu filtre după magnitudine, adâncime și perioadă
- Time slider pentru evoluția în timp și heatmap de frecvență
- Căutare a cutremurelor dintr-o rază în jurul unei locații
- Vizualizare 3D a hipocentrelor, în funcție de adâncime
- Scor de risc seismic orientativ pentru o locație (nu este o hartă oficială de hazard)
- Utilizatorii cu cont își salvează locații și primesc notificări la cutremure noi
- Raportarea „Am simțit cutremurul”
- Dashboard cu statistici și panou de administrare

## Roluri

- **Vizitator:** vede harta, filtrele, 3D, dashboard-ul și scorul de risc
- **Utilizator:** în plus, își salvează locații, setează notificări și raportează cutremure simțite
- **Administrator:** importă date și gestionează utilizatorii

## Tehnologii

- Frontend: ArcGIS Maps SDK for JavaScript
- Backend: Node.js cu Express
- Bază de date și autentificare: Supabase (PostgreSQL cu PostGIS)
- Sursa datelor: USGS Earthquake Catalog (GeoJSON)
- Grafice: Chart.js

## Structura repository-ului

- `frontend/` – interfața web
- `backend/` – API-ul REST
- `data/` – scripturi de import și date de test
- `docs/` – diagrame (fișierele sursă `.puml` și imaginile din `docs/images/`)

## Cum rulezi proiectul

1. Clonează repository-ul:
   ```
   git clone https://github.com/anamardaloescu2802/vrancea-time-machine.git
   cd vrancea-time-machine
   ```
2. Backend:
   ```
   cd backend
   cp .env.example .env
   npm install
   npm start
   ```
   În `.env` completezi cheile Supabase. Fișierul `.env` nu se urcă în repository.
3. Frontend: se completează după ce există
4. Importul datelor: se completează după ce există scriptul

## Documentație

- Documentație funcțională și tehnică: https://ip.dataecho.ro/share/czxfb5nnbt/p/documentatie-functionala-si-tehnica-hjhjLexLYm
- Diagrame (cod sursă PlantUML): folderul `docs/`
- Demo: se completează după publicare
