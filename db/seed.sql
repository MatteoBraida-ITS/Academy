BEGIN;

-- Password per tutti gli utenti: Password123!
INSERT INTO utenti (nome, cognome, email, password_hash, ruolo) VALUES
    ('Laura',  'Bianchi',  'laura.bianchi@azienda.example',  '$2a$10$G69zyrW2x/6K.rMT706P6eL1UYThpPBtwDDv437y8Wz2RiCgKkHKa', 'Referente Academy'),
    ('Marco',  'Ferri',    'marco.ferri@azienda.example',    '$2a$10$G69zyrW2x/6K.rMT706P6eL1UYThpPBtwDDv437y8Wz2RiCgKkHKa', 'Referente Academy'),
    ('Mario',  'Rossi',    'mario.rossi@azienda.example',    '$2a$10$G69zyrW2x/6K.rMT706P6eL1UYThpPBtwDDv437y8Wz2RiCgKkHKa', 'Dipendente'),
    ('Giulia', 'Verdi',    'giulia.verdi@azienda.example',   '$2a$10$G69zyrW2x/6K.rMT706P6eL1UYThpPBtwDDv437y8Wz2RiCgKkHKa', 'Dipendente'),
    ('Luca',   'Esposito', 'luca.esposito@azienda.example',  '$2a$10$G69zyrW2x/6K.rMT706P6eL1UYThpPBtwDDv437y8Wz2RiCgKkHKa', 'Dipendente'),
    ('Sara',   'Colombo',  'sara.colombo@azienda.example',   '$2a$10$G69zyrW2x/6K.rMT706P6eL1UYThpPBtwDDv437y8Wz2RiCgKkHKa', 'Dipendente'),
    ('Paolo',  'Ricci',    'paolo.ricci@azienda.example',    '$2a$10$G69zyrW2x/6K.rMT706P6eL1UYThpPBtwDDv437y8Wz2RiCgKkHKa', 'Dipendente'),
    ('Elena',  'Marino',   'elena.marino@azienda.example',   '$2a$10$G69zyrW2x/6K.rMT706P6eL1UYThpPBtwDDv437y8Wz2RiCgKkHKa', 'Dipendente');

INSERT INTO categorie (nome, descrizione) VALUES
    ('Sicurezza',            'Salute e sicurezza sul lavoro (D.Lgs. 81/08)'),
    ('Privacy e compliance', 'Protezione dei dati, codice etico e normative aziendali'),
    ('Informatica',          'Strumenti digitali e sicurezza informatica'),
    ('Soft skill',           'Competenze trasversali e relazionali'),
    ('Lingue',               'Corsi di lingua straniera');

-- "Introduzione a SQL" non ha assegnazioni: serve a provare l'eliminazione.
-- "Gestione del tempo" è disattivato ma ha assegnazioni storiche.
INSERT INTO corsi (titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo)
SELECT v.titolo, v.descrizione, c.categoria_id, v.durata_ore, v.obbligatorio, v.attivo
FROM (VALUES
    ('Sicurezza generale dei lavoratori', 'Formazione generale obbligatoria per tutti i lavoratori',          'Sicurezza',            4.0, TRUE,  TRUE),
    ('Antincendio rischio medio',         'Prevenzione incendi, uso degli estintori e gestione dell''emergenza', 'Sicurezza',          8.0, TRUE,  TRUE),
    ('Primo soccorso aziendale',          'Nozioni di primo intervento per gli addetti al primo soccorso',     'Sicurezza',           12.0, FALSE, TRUE),
    ('GDPR per tutti i dipendenti',       'Principi del Regolamento UE 2016/679 e trattamento dei dati',       'Privacy e compliance', 3.0, TRUE,  TRUE),
    ('Codice etico e modello 231',        'Codice etico aziendale e prevenzione dei reati societari',          'Privacy e compliance', 2.0, TRUE,  TRUE),
    ('Excel avanzato',                    'Tabelle pivot, funzioni di ricerca e grafici',                      'Informatica',         10.0, FALSE, TRUE),
    ('Sicurezza informatica e phishing',  'Riconoscere email fraudolente e proteggere le credenziali',         'Informatica',          2.5, TRUE,  TRUE),
    ('Introduzione a SQL',                'Interrogare un database relazionale con SELECT e JOIN',             'Informatica',         16.0, FALSE, TRUE),
    ('Comunicazione efficace',            'Ascolto attivo, feedback e gestione delle riunioni',                'Soft skill',           6.0, FALSE, TRUE),
    ('Gestione del tempo',                'Priorità, pianificazione e riduzione delle interruzioni',           'Soft skill',           4.0, FALSE, FALSE),
    ('Inglese business B2',               'Email, telefonate e presentazioni in inglese',                      'Lingue',              30.0, FALSE, TRUE)
) AS v (titolo, descrizione, categoria, durata_ore, obbligatorio, attivo)
JOIN categorie c ON c.nome = v.categoria;

-- Date relative al giorno di creazione del database, così i casi restano validi:
--   giorni_fa        → data_assegnazione = oggi - giorni_fa
--   giorni_scadenza  → data_scadenza     = data_assegnazione + giorni_scadenza
--   giorni_compl     → data_completamento = data_assegnazione + giorni_compl (solo se Completato)
-- Le righe "Assegnato" con scadenza passata vengono mostrate come Scaduto.
INSERT INTO assegnazioni_corsi (utente_id, corso_id, data_assegnazione, data_scadenza, stato, data_completamento)
SELECT u.utente_id,
       c.corso_id,
       CURRENT_DATE - v.giorni_fa,
       CURRENT_DATE - v.giorni_fa + v.giorni_scadenza,
       v.stato,
       CURRENT_DATE - v.giorni_fa + v.giorni_compl
FROM (VALUES
    -- Mario Rossi
    ('mario.rossi@azienda.example',   'Sicurezza generale dei lavoratori', 160,  30, 'Completato', 12),
    ('mario.rossi@azienda.example',   'GDPR per tutti i dipendenti',       130,  30, 'Completato', 25),
    ('mario.rossi@azienda.example',   'Excel avanzato',                     70,  60, 'Assegnato',  NULL), -- scaduto
    ('mario.rossi@azienda.example',   'Comunicazione efficace',             45,  60, 'Annullato',  NULL),
    ('mario.rossi@azienda.example',   'Sicurezza informatica e phishing',   20,  30, 'Assegnato',  NULL),
    ('mario.rossi@azienda.example',   'Antincendio rischio medio',           5,  45, 'Assegnato',  NULL),
    -- Giulia Verdi
    ('giulia.verdi@azienda.example',  'Sicurezza generale dei lavoratori', 160,  30, 'Completato', 20),
    ('giulia.verdi@azienda.example',  'Gestione del tempo',                160,  60, 'Completato', 30),
    ('giulia.verdi@azienda.example',  'Antincendio rischio medio',         130,  60, 'Completato', 70), -- completato in ritardo
    ('giulia.verdi@azienda.example',  'GDPR per tutti i dipendenti',       130,  30, 'Assegnato',  NULL), -- scaduto
    ('giulia.verdi@azienda.example',  'Inglese business B2',               100, 120, 'Completato', 95),
    ('giulia.verdi@azienda.example',  'Sicurezza informatica e phishing',   20,  30, 'Completato',  6),
    -- Luca Esposito
    ('luca.esposito@azienda.example', 'Sicurezza generale dei lavoratori', 130,  30, 'Completato', 30),
    ('luca.esposito@azienda.example', 'Primo soccorso aziendale',          100,  60, 'Completato', 55),
    ('luca.esposito@azienda.example', 'Excel avanzato',                     70,  60, 'Completato', 50),
    ('luca.esposito@azienda.example', 'Codice etico e modello 231',         45,  30, 'Assegnato',  NULL), -- scaduto
    ('luca.esposito@azienda.example', 'Sicurezza informatica e phishing',   20,  30, 'Assegnato',  NULL),
    -- Sara Colombo
    ('sara.colombo@azienda.example',  'Gestione del tempo',                130,  60, 'Annullato',  NULL),
    ('sara.colombo@azienda.example',  'Sicurezza generale dei lavoratori', 100,  30, 'Completato', 10),
    ('sara.colombo@azienda.example',  'GDPR per tutti i dipendenti',       100,  30, 'Completato', 15),
    ('sara.colombo@azienda.example',  'Comunicazione efficace',             70,  60, 'Completato', 45),
    ('sara.colombo@azienda.example',  'Inglese business B2',                45, 120, 'Assegnato',  NULL),
    ('sara.colombo@azienda.example',  'Codice etico e modello 231',         20,  30, 'Completato',  3),
    -- Paolo Ricci
    ('paolo.ricci@azienda.example',   'Sicurezza generale dei lavoratori',  70,  30, 'Assegnato',  NULL), -- scaduto
    ('paolo.ricci@azienda.example',   'Antincendio rischio medio',          70,  60, 'Completato', 58),
    ('paolo.ricci@azienda.example',   'Excel avanzato',                     45,  60, 'Annullato',  NULL),
    ('paolo.ricci@azienda.example',   'Sicurezza informatica e phishing',   20,  30, 'Assegnato',  NULL),
    ('paolo.ricci@azienda.example',   'Primo soccorso aziendale',            5,  90, 'Assegnato',  NULL),
    -- Elena Marino
    ('elena.marino@azienda.example',  'Sicurezza generale dei lavoratori',  45,  30, 'Completato',  7),
    ('elena.marino@azienda.example',  'GDPR per tutti i dipendenti',        45,  30, 'Completato', 20),
    ('elena.marino@azienda.example',  'Codice etico e modello 231',         20,  30, 'Assegnato',  NULL),
    ('elena.marino@azienda.example',  'Comunicazione efficace',              5,  60, 'Assegnato',  NULL)
) AS v (email, titolo, giorni_fa, giorni_scadenza, stato, giorni_compl)
JOIN utenti u ON u.email = v.email
JOIN corsi  c ON c.titolo = v.titolo;

COMMIT;
