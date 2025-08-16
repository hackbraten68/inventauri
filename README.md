# Inventauri – Minimal Inventory SPA (Vite + React + Supabase)

Erweiterung: **Dashboard mit Graphen**, **Most Sold**, **ABC-Analyse** und **Umsatz** (Woche/Monat/Jahr).

## 1) Setup
1. Create a Supabase project → copy Project URL + anon key
2. Run SQL in `supabase/schema.sql` then `supabase/policies.sql` in the SQL editor
3. Copy `.env.example` to `.env.local` and fill:
```
VITE_SUPABASE_URL=... 
VITE_SUPABASE_ANON_KEY=...
```
4. Install & run
```
npm i
npm run dev
```

## 2) Deploy
- **Frontend**: Vercel/Netlify (expose VITE_* envs)
- **DB**: Supabase project → set Auth email/password enabled

## 3) Next Steps
- Add org/tenant model (orgs, memberships, RLS by org)
- Add barcode scanning (quagga2) & PWA
- Add CSV import/export
