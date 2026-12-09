BEGIN;

DROP TABLE IF EXISTS assegnazioni_corsi;
DROP TABLE IF EXISTS corsi;
DROP TABLE IF EXISTS categorie;
DROP TABLE IF EXISTS utenti;

CREATE TABLE utenti (
    utente_id      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome           VARCHAR(50)  NOT NULL CHECK (btrim(nome) <> ''),
    cognome        VARCHAR(50)  NOT NULL CHECK (btrim(cognome) <> ''),
    email          VARCHAR(100) NOT NULL CHECK (position('@' IN email) > 1),
    password_hash  VARCHAR(255) NOT NULL,
    ruolo          VARCHAR(30)  NOT NULL DEFAULT 'Dipendente'
                   CHECK (ruolo IN ('Dipendente', 'Referente Academy')),
    data_creazione TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX utenti_email_lower_uq ON utenti (lower(email));

CREATE TABLE categorie (
    categoria_id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome           VARCHAR(100) NOT NULL UNIQUE CHECK (btrim(nome) <> ''),
    descrizione    VARCHAR(500),
    attiva         BOOLEAN      NOT NULL DEFAULT TRUE
);

CREATE TABLE corsi (
    corso_id      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titolo        VARCHAR(150) NOT NULL CHECK (btrim(titolo) <> ''),
    descrizione   VARCHAR(1000),
    categoria_id  INTEGER      NOT NULL REFERENCES categorie (categoria_id) ON DELETE RESTRICT,
    durata_ore    NUMERIC(5,1) NOT NULL CHECK (durata_ore > 0),
    obbligatorio  BOOLEAN      NOT NULL DEFAULT FALSE,
    attivo        BOOLEAN      NOT NULL DEFAULT TRUE
);

CREATE INDEX corsi_categoria_idx ON corsi (categoria_id);

CREATE TABLE assegnazioni_corsi (
    assegnazione_id    INTEGER     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    corso_id           INTEGER     NOT NULL REFERENCES corsi (corso_id) ON DELETE RESTRICT,
    utente_id          INTEGER     NOT NULL REFERENCES utenti (utente_id) ON DELETE RESTRICT,
    data_assegnazione  DATE        NOT NULL DEFAULT CURRENT_DATE,
    data_scadenza      DATE        NOT NULL,
    stato              VARCHAR(20) NOT NULL DEFAULT 'Assegnato'
                       CHECK (stato IN ('Assegnato', 'Completato', 'Scaduto', 'Annullato')),
    data_completamento DATE,

    CONSTRAINT scadenza_dopo_assegnazione
        CHECK (data_scadenza >= data_assegnazione),
    CONSTRAINT completamento_dopo_assegnazione
        CHECK (data_completamento >= data_assegnazione),
    CONSTRAINT completamento_coerente_con_stato
        CHECK ((stato = 'Completato') = (data_completamento IS NOT NULL))
);

CREATE INDEX assegnazioni_corso_idx  ON assegnazioni_corsi (corso_id);
CREATE INDEX assegnazioni_utente_idx ON assegnazioni_corsi (utente_id);

CREATE UNIQUE INDEX assegnazioni_aperte_uq
    ON assegnazioni_corsi (utente_id, corso_id)
    WHERE stato = 'Assegnato';

COMMIT;
