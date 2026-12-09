# Template full stack: React + Express + PostgreSQL

Base di partenza per applicazioni web con login, ruoli e CRUD.
Ricavato da app-permessi: stessa struttura, senza la logica dei permessi.

- **Frontend**: React 19 + Vite, Tailwind CSS v4, shadcn/ui, React Router (CSR)
- **Backend**: Express 5, `pg`, JWT, bcrypt, rate limit, Swagger
- **Database**: PostgreSQL 17 in Docker (+ pgAdmin)
- **Produzione**: Docker Compose + nginx + Cloudflare Tunnel

## Avvio in sviluppo

```bash
# 1. Database (schema e seed partono da soli al primo avvio)
docker compose up -d

# 2. API → http://localhost:3000   documentazione → http://localhost:3000/api/docs
cd api
cp .env.example .env     # poi imposta JWT_SECRET (comando nel file)
pnpm install
pnpm dev

# 3. Frontend → http://localhost:5173
cd frontend
pnpm install
pnpm dev
```

Per ricreare il database da zero dopo aver cambiato `schema.sql` o `seed.sql`:

```bash
docker compose down -v && docker compose up -d
```

pgAdmin: http://localhost:5050 (server "app (Docker)" già configurato).

## Utenti di test

Password per tutti: `Password123!`

| Ruolo        | Email                                                                                   |
| ------------ | --------------------------------------------------------------------------------------- |
| Responsabile | `laura.bianchi@azienda.example`, `marco.ferri@azienda.example`                          |
| Dipendente   | `mario.rossi`, `giulia.verdi`, `luca.esposito`, `sara.colombo`, `paolo.ricci`, `elena.marino` (`@azienda.example`) |

## Struttura

```
api/
├── server.js            avvio, log, Swagger, registrazione delle rotte, errori
├── openapi.yaml         documentazione per Swagger UI (/api/docs)
├── lib/
│   ├── ruoli.js         nomi dei ruoli (unico punto da cambiare)
│   ├── db.js            pool PostgreSQL e conversione dei tipi (DATE, NUMERIC, COUNT)
│   ├── auth.js          JWT, bcrypt, autentica, richiediRuolo, soloAdmin, eAdmin, rate limit
│   ├── validazione.js   testo, intero, decimale, booleano, data, mese, unoDi, email, nonPrima, idDaUrl
│   └── errori.js        ErroreHttp + traduzione centrale degli errori PostgreSQL
├── routes/
│   ├── utenti.js        register, login, me, elenco utenti (admin)
│   └── categorie.js     ESEMPIO di CRUD completo da copiare
└── mock/mock.http       richieste per REST Client

frontend/src/
├── App.jsx              rotte
├── lib/
│   ├── ruoli.js         nomi dei ruoli
│   ├── config.js        NOME_APP e voci del menu per ruolo
│   ├── api.js           chiamaApi, fetchConToken, queryString
│   └── formato.js       dataIt, dataOraIt, meseIt, percentuale, oggi
├── components/
│   ├── Layout.jsx       header con menu per ruolo, carica l'utente
│   ├── RottaProtetta.jsx  serve il token
│   ├── SoloRuolo.jsx    pagina visibile solo a certi ruoli
│   ├── ConfermaAzione.jsx  pulsante + finestra di conferma
│   ├── SelectSemplice.jsx  Select di shadcn con opzioni { value, label }
│   ├── BadgeStato.jsx   badge colorato per stato
│   └── ui/              componenti shadcn (+ sonner per i toast, textarea)
└── pages/
    ├── Login.jsx, Registrazione.jsx, Home.jsx
    └── Categorie.jsx    ESEMPIO di pagina CRUD completa da copiare

db/schema.sql, db/seed.sql
```

## Come aggiungere una risorsa (es. corsi)

1. **DB**: tabella in `db/schema.sql` (con `CHECK`, `REFERENCES ... ON DELETE RESTRICT`), dati in `db/seed.sql`, poi `docker compose down -v && docker compose up -d`.
2. **API**: copia `api/routes/categorie.js` in `api/routes/corsi.js`, adatta query e `validaX`, registralo in `server.js` con `app.use("/api/corsi", rotteCorsi)`.
3. **Swagger**: copia il blocco `/api/categorie` in `openapi.yaml`.
4. **Frontend**: copia `pages/Categorie.jsx`, aggiungi la `<Route>` in `App.jsx` e la voce in `lib/config.js`.

### Promemoria per il backend

```js
// Errore voluto: risponde da solo, niente try/catch
throw new ErroreHttp(404, "Corso non trovato");

// Validazioni: restituiscono il valore pulito o rispondono 400
const titolo = testo(req.body.titolo, "Il titolo", { max: 150 });
const durata = decimale(req.body.durata_ore, "La durata", { min: 0.5 });
const inizio = data(req.body.data_assegnazione, "La data di assegnazione");
const fine = data(req.body.data_scadenza, "La data di scadenza");
nonPrima(inizio, fine, "La scadenza non può precedere l'assegnazione");

// Visibilità: l'utente base vede solo le proprie righe
if (!eAdmin(req)) {
  params.push(req.utente.id);
  condizioni.push(`a.utente_id = $${params.length}`);
}
```

Errori PostgreSQL tradotti in automatico da `lib/errori.js`:
`23505` UNIQUE → 409, `23503` FK su DELETE → 409 / su INSERT → 400, `23514` CHECK → 400, `22P02` formato → 400, `22007`/`22008` data → 400.

### Promemoria per il frontend

```jsx
// Chiamata con gestione degli errori in una riga
try {
  await chiamaApi("/api/corsi", { method: "POST", body: form });
  toast.success("Corso creato");
} catch (err) {
  setErroreForm(err.message); // oppure toast.error(err.message)
}

// Filtri in query string (quelli vuoti vengono ignorati)
chiamaApi(`/api/corsi${queryString({ categoria, attivo })}`);
```

## Cambiare i nomi dei ruoli

I nomi compaiono in 4 punti: `api/lib/ruoli.js`, `frontend/src/lib/ruoli.js`,
il `CHECK` e il `DEFAULT` della colonna `ruolo` in `db/schema.sql`, gli utenti in `db/seed.sql`.

## Deploy in produzione

Come app-permessi: sul server servono `.env` in root (`DB_USER`, `DB_PASSWORD`, `DB_NAME`, `TUNNEL_TOKEN`)
e `api/.env` con `DATABASE_URL=postgres://<DB_USER>:<DB_PASSWORD>@db:5432/<DB_NAME>`.

```bash
docker compose -f compose.prod.yaml up -d --build
```

Se sul server gira già app-permessi, i due progetti hanno reti Docker separate:
crea in Cloudflare un **nuovo tunnel** (con il suo `TUNNEL_TOKEN`) e aggiungi la route
con un hostname che contenga nome e cognome (es. `academy-matteo-braida.braidamatteo.com`) → `http://web:80`.
Cambia anche la porta di `web` in `compose.prod.yaml` (es. `127.0.0.1:8081:80`), perché la 8080 è già occupata.
