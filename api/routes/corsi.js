import { Router } from "express";
import { pool } from "../lib/db.js";
import { ErroreHttp } from "../lib/errori.js";
import {
  testo,
  intero,
  decimale,
  booleano,
  idDaUrl,
} from "../lib/validazione.js";
import { autentica, soloAdmin } from "../lib/auth.js";

const router = Router();

router.use(autentica, soloAdmin);

const SELECT_CORSO = `
  SELECT c.corso_id, c.titolo, c.descrizione, c.categoria_id,
         cat.nome AS categoria, c.durata_ore, c.obbligatorio, c.attivo,
         (SELECT count(*) FROM assegnazioni_corsi a
          WHERE a.corso_id = c.corso_id) AS numero_assegnazioni
  FROM corsi c
  JOIN categorie cat ON cat.categoria_id = c.categoria_id`;

async function leggiCorso(id) {
  const { rows } = await pool.query(`${SELECT_CORSO} WHERE c.corso_id = $1`, [
    id,
  ]);
  if (rows.length === 0) throw new ErroreHttp(404, "Corso non trovato");
  return rows[0];
}

function validaCorso(corpo = {}) {
  return {
    titolo: testo(corpo.titolo, "Il titolo", { max: 150 }),
    descrizione: testo(corpo.descrizione, "La descrizione", {
      max: 1000,
      obbligatorio: false,
    }),
    categoria_id: intero(corpo.categoria_id, "Il campo categoria", { min: 1 }),
    durata_ore: decimale(corpo.durata_ore, "La durata in ore", {
      min: 0.1,
      max: 9999.9,
    }),
    obbligatorio: booleano(corpo.obbligatorio, "Il campo obbligatorio", {
      obbligatorio: false,
    }),
    attivo: booleano(corpo.attivo, "Il campo attivo", { obbligatorio: false }),
  };
}

router.get("/", async (req, res) => {
  const q = testo(req.query.q, "La ricerca", { obbligatorio: false, max: 100 });
  const attivo = booleano(req.query.attivo, "Il filtro attivo", {
    obbligatorio: false,
  });
  const categoria = intero(req.query.categoria, "Il filtro categoria", {
    obbligatorio: false,
    min: 1,
  });

  const condizioni = [];
  const params = [];

  if (q) {
    params.push(`%${q}%`);
    condizioni.push(`c.titolo ILIKE $${params.length}`);
  }
  if (attivo !== null) {
    params.push(attivo);
    condizioni.push(`c.attivo = $${params.length}`);
  }
  if (categoria) {
    params.push(categoria);
    condizioni.push(`c.categoria_id = $${params.length}`);
  }

  const where = condizioni.length ? `WHERE ${condizioni.join(" AND ")}` : "";

  const { rows } = await pool.query(
    `${SELECT_CORSO} ${where} ORDER BY c.titolo`,
    params,
  );

  res.json(rows);
});

router.get("/:id", async (req, res) => {
  res.json(await leggiCorso(idDaUrl(req)));
});

router.post("/", async (req, res) => {
  const {
    titolo,
    descrizione,
    categoria_id,
    durata_ore,
    obbligatorio,
    attivo,
  } = validaCorso(req.body);

  let corsoId;
  try {
    const { rows } = await pool.query(
      `INSERT INTO corsi
         (titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo)
       VALUES ($1, $2, $3, $4, COALESCE($5, FALSE), COALESCE($6, TRUE))
       RETURNING corso_id`,
      [titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo],
    );
    corsoId = rows[0].corso_id;
  } catch (err) {
    if (err.code === "23503") {
      throw new ErroreHttp(400, "La categoria indicata non esiste");
    }
    throw err;
  }

  res.status(201).json(await leggiCorso(corsoId));
});

router.put("/:id", async (req, res) => {
  const id = idDaUrl(req);
  const {
    titolo,
    descrizione,
    categoria_id,
    durata_ore,
    obbligatorio,
    attivo,
  } = validaCorso(req.body);

  let rowCount;
  try {
    ({ rowCount } = await pool.query(
      `UPDATE corsi
       SET titolo = $1, descrizione = $2, categoria_id = $3, durata_ore = $4,
           obbligatorio = COALESCE($5, obbligatorio),
           attivo = COALESCE($6, attivo)
       WHERE corso_id = $7`,
      [titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo, id],
    ));
  } catch (err) {
    if (err.code === "23503") {
      throw new ErroreHttp(400, "La categoria indicata non esiste");
    }
    throw err;
  }

  if (rowCount === 0) throw new ErroreHttp(404, "Corso non trovato");
  res.json(await leggiCorso(id));
});

router.put("/:id/disattiva", async (req, res) => {
  const id = idDaUrl(req);

  const { rowCount } = await pool.query(
    "UPDATE corsi SET attivo = FALSE WHERE corso_id = $1",
    [id],
  );

  if (rowCount === 0) throw new ErroreHttp(404, "Corso non trovato");
  res.json(await leggiCorso(id));
});

router.delete("/:id", async (req, res) => {
  const id = idDaUrl(req);

  let rowCount;
  try {
    ({ rowCount } = await pool.query("DELETE FROM corsi WHERE corso_id = $1", [
      id,
    ]));
  } catch (err) {
    if (err.code === "23503") {
      throw new ErroreHttp(
        409,
        "Il corso ha assegnazioni collegate: disattivalo invece di eliminarlo",
      );
    }
    throw err;
  }

  if (rowCount === 0) throw new ErroreHttp(404, "Corso non trovato");
  res.json({ messaggio: "Corso eliminato" });
});

export default router;
