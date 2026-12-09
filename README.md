# Academy aziendale – Percorsi formativi interni

Applicazione web full stack per gestire i corsi interni dell'Academy aziendale:
i **referenti Academy** creano i corsi, li assegnano ai dipendenti e consultano
le statistiche di completamento; i **dipendenti** vedono i propri corsi, le
scadenze e segnano i corsi come completati.

- **Frontend**: React 19 + Vite (CSR), Tailwind CSS v4, shadcn/ui, React Router
- **Backend**: Node.js, Express 5, `pg`, JWT, bcryptjs, rate limit sul login
- **Database**: PostgreSQL 17 in Docker (+ pgAdmin)
- **Test delle API**: `api/mock/mock.http` (estensione REST Client di VS Code)

## Avvio in locale

Requisiti: Docker, Node.js 22+, pnpm.

```bash
# 1. Database: schema e dati di prova vengono caricati al primo avvio
docker compose up -d

# 2. API → http://localhost:3000
cd api
cp .env.example .env
# imposta JWT_SECRET (almeno 32 caratteri), ad esempio:
#   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
pnpm install
pnpm dev

# 3. Frontend → http://localhost:5173
cd frontend
pnpm install
pnpm dev
```

Per ricreare il database con i dati iniziali:

```bash
docker compose down -v && docker compose up -d
```

pgAdmin: http://localhost:5050 (server "app (Docker)" già configurato, password del database `admin`).

## Utenti di test

Password per tutti: **`Password123!`**

| Ruolo             | Email                                                                                                                                                                                         |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Referente Academy | `laura.bianchi@azienda.example`, `marco.ferri@azienda.example`                                                                                                                                |
| Dipendente        | `mario.rossi@azienda.example`, `giulia.verdi@azienda.example`, `luca.esposito@azienda.example`, `sara.colombo@azienda.example`, `paolo.ricci@azienda.example`, `elena.marino@azienda.example` |

Dalla pagina di registrazione si possono creare nuovi utenti, che nascono con ruolo **Dipendente**.

I dati iniziali comprendono 5 categorie, 11 corsi (uno non attivo, uno senza
assegnazioni e quindi eliminabile) e 32 assegnazioni in tutti gli stati,
distribuite su sei mesi. Le date sono **relative al giorno di creazione del
database**, così scadenze e statistiche restano significative in ogni momento.

## Funzionalità

**Referente Academy**

- Cruscotto: assegnazioni in corso, scadute, in scadenza nei prossimi 14 giorni, percentuale di completamento
- Catalogo corsi: elenco con filtri, creazione, modifica, disattivazione, eliminazione
- Assegnazioni: elenco con filtri (dipendente, corso, categoria, stato), assegnazione, modifica, annullamento, eliminazione
- Statistiche: assegnati, completati e percentuale per mese e categoria, con filtri per periodo, categoria e dipendente
- Categorie: gestione delle categorie dei corsi (funzione aggiuntiva)

**Dipendente**

- Cruscotto: corsi da completare, scaduti, prossima scadenza, corsi completati
- I miei corsi: elenco con filtri (stato, categoria, scadenza), dettaglio del corso, "Segna come completato"

## API

Tutte le API richiedono il token JWT (`Authorization: Bearer ...`), tranne login e registrazione.

| Metodo            | Percorso                                                                                         | Chi                                        |
| ----------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------ |
| POST              | `/api/utenti/register`, `/api/utenti/login`                                                      | pubblico                                   |
| GET               | `/api/utenti/me`                                                                                 | tutti                                      |
| GET               | `/api/utenti?ruolo=Dipendente`                                                                   | referente                                  |
| GET               | `/api/categorie`                                                                                 | tutti                                      |
| POST, PUT, DELETE | `/api/categorie`, `/api/categorie/:id`                                                           | referente                                  |
| GET, POST         | `/api/corsi` (filtri `categoria`, `attivo`, `q`)                                                 | referente                                  |
| GET, PUT, DELETE  | `/api/corsi/:id`                                                                                 | referente                                  |
| PUT               | `/api/corsi/:id/disattiva`                                                                       | referente                                  |
| GET               | `/api/assegnazioni-corsi` (filtri `stato`, `categoria`, `corso`, `dipendente`, `scadenza_entro`) | tutti (il dipendente vede solo le proprie) |
| GET               | `/api/assegnazioni-corsi/:id`                                                                    | tutti (il dipendente solo le proprie)      |
| POST              | `/api/assegnazioni-corsi`                                                                        | referente                                  |
| PUT, DELETE       | `/api/assegnazioni-corsi/:id`                                                                    | referente                                  |
| PUT               | `/api/assegnazioni-corsi/:id/completa`                                                           | dipendente assegnatario                    |
| PUT               | `/api/assegnazioni-corsi/:id/annulla`                                                            | referente                                  |
| GET               | `/api/statistiche/academy` (filtri `mese`, `mese_da`, `mese_a`, `categoria`, `dipendente`)       | referente                                  |

Gli errori hanno sempre la forma `{ "errore": "messaggio" }`.

### Test delle API

`api/mock/mock.http` contiene le richieste per ogni endpoint, compresi i casi di
errore (400 validazione, 401, 403, 404, 409). Si apre in VS Code con l'estensione
**REST Client**: eseguire prima "Login admin" e "Login utente", che salvano i token
usati dalle altre richieste.

## Scelte progettuali

La traccia indica modello dati ed endpoint come suggerimenti; queste sono le scelte fatte.

**Stati delle assegnazioni**

- Nel database si salvano `Assegnato`, `Completato` e `Annullato`. **`Scaduto` viene
  calcolato** in lettura (assegnazione non completata con scadenza passata), così è
  sempre aggiornato senza processi pianificati. Il valore resta nel `CHECK` della colonna.
- Un corso scaduto si può comunque **completare in ritardo**.
- Si possono modificare e annullare solo le assegnazioni **aperte** (Assegnato o Scaduto):
  quelle completate o annullate fanno parte dello storico (risposta 409).
- `DELETE` di un'assegnazione è permessa **solo se annullata**: il modo normale di
  togliere un'assegnazione è `/annulla`, che la conserva nello storico.

**Autorizzazioni**

- Le regole sono applicate nel backend (anche nelle `WHERE` delle query); l'interfaccia
  nasconde solo le azioni non disponibili.
- Un dipendente che chiede un'assegnazione di un collega riceve **404, non 403**, per non
  rivelare che esiste.
- Solo il **dipendente assegnatario** può segnare un corso come completato.
- Il **catalogo corsi** è riservato al referente: il dipendente vede i dati del corso
  (titolo, descrizione, categoria, durata) dentro le proprie assegnazioni.

**Corsi e assegnazioni**

- Un corso con assegnazioni **non si può eliminare** (vincolo `ON DELETE RESTRICT`, 409):
  si disattiva. Un corso non attivo non viene proposto e non è accettato per nuove assegnazioni.
- Uno stesso corso **non può essere aperto due volte** per lo stesso dipendente (indice
  univoco parziale). Dopo il completamento o l'annullamento si può riassegnare (la traccia
  non lo vieta, ad esempio per aggiornamenti periodici): il form avvisa se il dipendente
  lo ha già completato.
- Modificando un'assegnazione, il corso deve essere attivo solo se viene cambiato: si può
  prorogare la scadenza di un corso disattivato nel frattempo.

**Statistiche**

- Il mese è quello di **assegnazione**; le assegnazioni **annullate non sono conteggiate**.
- Il filtro categoria usa l'**id** della categoria (nella traccia l'esempio usa il nome),
  in coerenza con gli altri filtri. I campi della risposta seguono l'esempio della traccia
  (`numeroAssegnazioni`, `numeroCompletamenti`, `percentualeCompletamento`).

**Tecniche**

- `bcryptjs` al posto di `bcrypt`, per non richiedere la compilazione nativa.
- Test delle API con REST Client (`mock.http`) invece di Swagger.
- PostgreSQL usa il fuso orario `Europe/Rome`, così "oggi" (scadenze, data di
  completamento) coincide con la data italiana.

## Struttura

```
api/
├── server.js            avvio, log delle richieste, registrazione delle rotte, errori
├── lib/                 db, auth (JWT, ruoli, rate limit), validazione, errori, ruoli
├── routes/              utenti, categorie, corsi, assegnazioni, statistiche
└── mock/mock.http       richieste di prova (REST Client)

frontend/src/
├── App.jsx              rotte, pagine protette per ruolo
├── lib/                 api, config (menu per ruolo), formato, ruoli
├── components/          Layout, cruscotti, SelectSemplice, ConfermaAzione, BadgeStato, ui/ (shadcn)
└── pages/               Login, Registrazione, Home, Corsi, Assegnazioni, Statistiche, Categorie, MieiCorsi

db/schema.sql, db/seed.sql
```

## Deploy

Applicazione pubblicata: _URL da inserire_

In produzione `compose.prod.yaml` avvia quattro servizi su una rete Docker interna:

| Servizio | Cosa fa                                                                           |
| -------- | --------------------------------------------------------------------------------- |
| `db`     | PostgreSQL 17 (schema e dati iniziali al primo avvio)                             |
| `api`    | backend Express (`api/Dockerfile`)                                                |
| `web`    | nginx: serve il frontend compilato e inoltra `/api` all'API (`frontend/nginx.conf`) |
| `tunnel` | Cloudflare Tunnel verso `http://web:80`                                           |

Solo `web` è esposto, e solo in locale (`127.0.0.1:8081`); dall'esterno si passa dal tunnel.

Sul server, nella cartella del progetto:

```bash
# 1. Variabili del compose
cp .env.example .env
# compila DB_PASSWORD e TUNNEL_TOKEN (dal tunnel creato su Cloudflare Zero Trust)

# 2. Variabili dell'API (host del database = db, credenziali come nel .env)
cp api/.env.example api/.env
# DATABASE_URL=postgres://<DB_USER>:<DB_PASSWORD>@db:5432/<DB_NAME>
# JWT_SECRET=<almeno 32 caratteri casuali>

# 3. Avvio
docker compose -f compose.prod.yaml up -d --build
```

Nel tunnel su Cloudflare si aggiunge una route con l'hostname pubblico (contenente
nome e cognome) verso `http://web:80`.

Aggiornare dopo un `git pull`: `docker compose -f compose.prod.yaml up -d --build`.
