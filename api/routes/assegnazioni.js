import { Router } from "express";
import { pool } from "../lib/db.js";
import { ErroreHttp } from "../lib/errori.js";
import { autentica, soloAdmin, eAdmin } from "../lib/auth.js";
import { intero, data, nonPrima, unoDi, idDaUrl } from "../lib/validazione.js";
import { RUOLI } from "../lib/ruoli.js";

const router = Router();

router.use(autentica);

const STATI = ["Assegnato", "Completato", "Scaduto", "Annullato"];

const STATO_EFFETTIVO = `
  CASE WHEN a.stato = 'Assegnato' AND a.data_scadenza < CURRENT_DATE
       THEN 'Scaduto' ELSE a.stato END`;

const SELECT_ASSEGNAZIONE = `
  SELECT a.assegnazione_id, a.corso_id, c.titolo AS corso,
         c.categoria_id, cat.nome AS categoria, c.durata_ore, c.obbligatorio,
         a.utente_id, u.nome || ' ' || u.cognome AS dipendente,
         a.data_assegnazione, a.data_scadenza, a.data_completamento,
         ${STATO_EFFETTIVO} AS stato
  FROM assegnazioni_corsi a
  JOIN corsi c ON c.corso_id = a.corso_id
  JOIN categorie cat ON cat.categoria_id = c.categoria_id
  JOIN utenti u ON u.utente_id = a.utente_id`;

// Il dipendente legge solo le proprie: per le altre riceve 404, non 403
async function leggiAssegnazione(req, id) {
  const params = [id];
  let condizione = "a.assegnazione_id = $1";

  if (!eAdmin(req)) {
    params.push(req.utente.id);
    condizione += ` AND a.utente_id = $${params.length}`;
  }

  const { rows } = await pool.query(
    `${SELECT_ASSEGNAZIONE} WHERE ${condizione}`,
    params,
  );
  if (rows.length === 0) throw new ErroreHttp(404, "Assegnazione non trovata");
  return rows[0];
}

function validaAssegnazione(corpo = {}) {
  const valori = {
    corso_id: intero(corpo.corso_id, "Il campo corso", { min: 1 }),
    utente_id: intero(corpo.utente_id, "Il campo dipendente", { min: 1 }),
    data_assegnazione: data(
      corpo.data_assegnazione,
      "La data di assegnazione",
      {
        obbligatorio: false,
      },
    ),
    data_scadenza: data(corpo.data_scadenza, "La data di scadenza"),
  };
  nonPrima(
    valori.data_assegnazione,
    valori.data_scadenza,
    "La data di scadenza non può precedere la data di assegnazione",
  );
  return valori;
}

async function verificaCorsoAssegnabile(corsoId) {
  const { rows } = await pool.query(
    "SELECT attivo FROM corsi WHERE corso_id = $1",
    [corsoId],
  );
  if (rows.length === 0)
    throw new ErroreHttp(400, "Il corso indicato non esiste");
  if (!rows[0].attivo) {
    throw new ErroreHttp(
      400,
      "Il corso non è attivo e non può essere assegnato",
    );
  }
}

async function verificaDipendente(utenteId) {
  const { rows } = await pool.query(
    "SELECT ruolo FROM utenti WHERE utente_id = $1",
    [utenteId],
  );
  if (rows.length === 0) {
    throw new ErroreHttp(400, "Il dipendente indicato non esiste");
  }
  if (rows[0].ruolo !== RUOLI.UTENTE) {
    throw new ErroreHttp(
      400,
      "I corsi si possono assegnare solo ai dipendenti",
    );
  }
}

function erroreSalvataggio(err) {
  if (err.code === "23505") {
    return new ErroreHttp(
      409,
      "Il dipendente ha già questo corso assegnato e non ancora completato",
    );
  }
  if (err.constraint === "scadenza_dopo_assegnazione") {
    return new ErroreHttp(
      400,
      "La data di scadenza non può precedere la data di assegnazione",
    );
  }
  if (err.constraint === "completamento_dopo_assegnazione") {
    return new ErroreHttp(
      400,
      "Non si può completare un corso prima della data di assegnazione",
    );
  }
  return err;
}

// Completate e annullate fanno parte dello storico: non si toccano più
function richiediAperta(assegnazione, messaggio) {
  if (!["Assegnato", "Scaduto"].includes(assegnazione.stato)) {
    throw new ErroreHttp(409, `${messaggio} (stato: ${assegnazione.stato})`);
  }
}

router.get("/", async (req, res) => {
  const stato = unoDi(req.query.stato, "Il filtro stato", STATI, {
    obbligatorio: false,
  });
  const categoria = intero(req.query.categoria, "Il filtro categoria", {
    obbligatorio: false,
    min: 1,
  });
  const corso = intero(req.query.corso, "Il filtro corso", {
    obbligatorio: false,
    min: 1,
  });
  const dipendente = intero(req.query.dipendente, "Il filtro dipendente", {
    obbligatorio: false,
    min: 1,
  });
  const scadenzaEntro = data(req.query.scadenza_entro, "Il filtro scadenza", {
    obbligatorio: false,
  });

  const condizioni = [];
  const params = [];

  if (!eAdmin(req)) {
    params.push(req.utente.id);
    condizioni.push(`a.utente_id = $${params.length}`);
  } else if (dipendente) {
    params.push(dipendente);
    condizioni.push(`a.utente_id = $${params.length}`);
  }

  if (stato) {
    params.push(stato);
    condizioni.push(`${STATO_EFFETTIVO} = $${params.length}`);
  }
  if (categoria) {
    params.push(categoria);
    condizioni.push(`c.categoria_id = $${params.length}`);
  }
  if (corso) {
    params.push(corso);
    condizioni.push(`a.corso_id = $${params.length}`);
  }
  if (scadenzaEntro) {
    params.push(scadenzaEntro);
    condizioni.push(`a.data_scadenza <= $${params.length}`);
  }

  const where = condizioni.length ? `WHERE ${condizioni.join(" AND ")}` : "";

  const { rows } = await pool.query(
    `${SELECT_ASSEGNAZIONE} ${where}
     ORDER BY a.data_scadenza, u.cognome, u.nome`,
    params,
  );

  res.json(rows);
});

router.get("/:id", async (req, res) => {
  res.json(await leggiAssegnazione(req, idDaUrl(req)));
});

router.post("/", soloAdmin, async (req, res) => {
  const { corso_id, utente_id, data_assegnazione, data_scadenza } =
    validaAssegnazione(req.body);

  await verificaCorsoAssegnabile(corso_id);
  await verificaDipendente(utente_id);

  let assegnazioneId;
  try {
    const { rows } = await pool.query(
      `INSERT INTO assegnazioni_corsi
         (corso_id, utente_id, data_assegnazione, data_scadenza)
       VALUES ($1, $2, COALESCE($3::date, CURRENT_DATE), $4)
       RETURNING assegnazione_id`,
      [corso_id, utente_id, data_assegnazione, data_scadenza],
    );
    assegnazioneId = rows[0].assegnazione_id;
  } catch (err) {
    throw erroreSalvataggio(err);
  }

  res.status(201).json(await leggiAssegnazione(req, assegnazioneId));
});

router.put("/:id", soloAdmin, async (req, res) => {
  const id = idDaUrl(req);
  const { corso_id, utente_id, data_assegnazione, data_scadenza } =
    validaAssegnazione(req.body);

  const attuale = await leggiAssegnazione(req, id);
  richiediAperta(attuale, "Si possono modificare solo le assegnazioni aperte");

  if (corso_id !== attuale.corso_id) await verificaCorsoAssegnabile(corso_id);
  await verificaDipendente(utente_id);

  try {
    await pool.query(
      `UPDATE assegnazioni_corsi
       SET corso_id = $1, utente_id = $2,
           data_assegnazione = COALESCE($3::date, data_assegnazione),
           data_scadenza = $4
       WHERE assegnazione_id = $5 AND stato = 'Assegnato'`,
      [corso_id, utente_id, data_assegnazione, data_scadenza, id],
    );
  } catch (err) {
    throw erroreSalvataggio(err);
  }

  res.json(await leggiAssegnazione(req, id));
});

// Solo il dipendente assegnatario; si può completare anche in ritardo
router.put("/:id/completa", async (req, res) => {
  const id = idDaUrl(req);

  if (eAdmin(req)) {
    throw new ErroreHttp(
      403,
      "Solo il dipendente assegnatario può segnare il corso come completato",
    );
  }

  const attuale = await leggiAssegnazione(req, id);
  richiediAperta(attuale, "Si possono completare solo le assegnazioni aperte");

  try {
    await pool.query(
      `UPDATE assegnazioni_corsi
       SET stato = 'Completato', data_completamento = CURRENT_DATE
       WHERE assegnazione_id = $1 AND utente_id = $2 AND stato = 'Assegnato'`,
      [id, req.utente.id],
    );
  } catch (err) {
    throw erroreSalvataggio(err);
  }

  res.json(await leggiAssegnazione(req, id));
});

router.put("/:id/annulla", soloAdmin, async (req, res) => {
  const id = idDaUrl(req);

  const attuale = await leggiAssegnazione(req, id);
  richiediAperta(attuale, "Si possono annullare solo le assegnazioni aperte");

  await pool.query(
    `UPDATE assegnazioni_corsi SET stato = 'Annullato'
     WHERE assegnazione_id = $1 AND stato = 'Assegnato'`,
    [id],
  );

  res.json(await leggiAssegnazione(req, id));
});

// Si eliminano solo le annullate: completamenti e scadenze restano nello storico
router.delete("/:id", soloAdmin, async (req, res) => {
  const id = idDaUrl(req);

  const attuale = await leggiAssegnazione(req, id);
  if (attuale.stato !== "Annullato") {
    throw new ErroreHttp(
      409,
      `Annulla l'assegnazione prima di eliminarla (stato: ${attuale.stato})`,
    );
  }

  await pool.query("DELETE FROM assegnazioni_corsi WHERE assegnazione_id = $1", [
    id,
  ]);

  res.json({ messaggio: "Assegnazione eliminata" });
});

export default router;
