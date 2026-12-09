# CLAUDE.md

Template full stack (React + Express 5 + PostgreSQL 17) usato come base per la prova d'esame.
Rispondi sempre in **italiano**. Leggi `README.md` prima di modificare il progetto.
Chiedi SEMPRE autorizzazione prima di scrivere codice.

## Convenzioni

- Gestore pacchetti: **pnpm** (sia `api/` sia `frontend/`). Il Dockerfile usa `--frozen-lockfile`: dopo ogni `pnpm add` va committato `pnpm-lock.yaml`.
- Commit in stile Conventional Commits.
- Codice, commenti, messaggi di errore e nomi di variabili in italiano.

## Backend (`api/`)

- ESM, Express 5: le eccezioni nelle rotte async arrivano da sole a `gestoreErrori`. **Niente try/catch nelle rotte**, salvo per dare un messaggio più preciso a un errore specifico.
- Errori voluti: `throw new ErroreHttp(status, "messaggio")` (`lib/errori.js`). Tutte le risposte di errore hanno la forma `{ errore: "..." }`.
- Validazione: sempre con le funzioni di `lib/validazione.js`, che restituiscono il valore pulito o lanciano 400. Per POST e PUT una funzione `validaX(corpo)` condivisa.
- Autorizzazione: `router.use(autentica)` in testa al file, `soloAdmin` sulle rotte di scrittura riservate, `eAdmin(req)` per filtrare i dati dell'utente base. La regola deve stare nel backend (e nel WHERE delle query), non solo nell'interfaccia.
- Query sempre parametrizzate (`$1`, `$2`...). Filtri facoltativi: array `condizioni` + `params`, come in `routes/categorie.js`.
- I nomi dei ruoli si usano solo tramite `RUOLI` (`lib/ruoli.js`).
- `lib/db.js` converte DATE in stringhe `"AAAA-MM-GG"`, NUMERIC e BIGINT (COUNT) in numeri.
- Ogni nuova rotta va provata in `mock/mock.http` (REST Client): niente Swagger/OpenAPI.

## Frontend (`frontend/src/`)

- Chiamate: `chiamaApi(percorso, { method, body })` di `lib/api.js`, che restituisce i dati o lancia `Error(messaggio dell'API)`. `queryString(filtri)` per i filtri.
- Messaggi di conferma con `toast.success(...)` di `sonner`; errori dei form sotto il form, errori di azioni sulla lista con `toast.error(...)`.
- Pagine riservate dentro la rotta del `Layout` in `App.jsx`; quelle per ruolo avvolte in `<SoloRuolo ruoli={[...]}>`. Voci del menu in `lib/config.js`.
- L'utente collegato si legge con `useOutletContext()`.
- Componenti riutilizzabili: `ConfermaAzione`, `SelectSemplice`, `BadgeStato` (colori per stato), formattazione in `lib/formato.js`.
- Componenti shadcn in `components/ui/` (stile `base-rhea`, Base UI): non modificarli; sono esclusi da ESLint.
- Modello di pagina CRUD: `pages/Categorie.jsx`.

## Database (`db/`)

- `schema.sql` e `seed.sql` girano solo a volume vuoto: `docker compose down -v && docker compose up -d`.
- Vincoli nel DB quando possibile: `CHECK` per stati e date, `UNIQUE`, `REFERENCES ... ON DELETE RESTRICT`.
- Nel seed gli id delle tabelle collegate si ricavano con `INSERT ... SELECT` da valori unici.
