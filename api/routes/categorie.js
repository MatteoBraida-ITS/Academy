import { Router } from "express";
import { pool } from "../lib/db.js";
import { ErroreHttp } from "../lib/errori.js";
import { autentica, soloAdmin } from "../lib/auth.js";
import { testo, booleano, idDaUrl } from "../lib/validazione.js";

const router = Router();

router.use(autentica);

function validaCategoria(corpo = {}) {
  return {
    nome: testo(corpo.nome, "Il nome", { max: 100 }),
    descrizione: testo(corpo.descrizione, "La descrizione", {
      obbligatorio: false,
      max: 500,
    }),
    attiva: booleano(corpo.attiva, "Il campo attiva", { obbligatorio: false }),
  };
}

router.get("/", async (req, res) => {
  const q = testo(req.query.q, "La ricerca", { obbligatorio: false, max: 100 });
  const attiva = booleano(req.query.attiva, "Il filtro attiva", {
    obbligatorio: false,
  });

  const condizioni = [];
  const params = [];

  if (q) {
    params.push(`%${q}%`);
    condizioni.push(`nome ILIKE $${params.length}`);
  }
  if (attiva !== null) {
    params.push(attiva);
    condizioni.push(`attiva = $${params.length}`);
  }

  const where = condizioni.length ? `WHERE ${condizioni.join(" AND ")}` : "";

  const { rows } = await pool.query(
    `SELECT categoria_id, nome, descrizione, attiva
     FROM categorie
     ${where}
     ORDER BY nome`,
    params,
  );

  res.json(rows);
});

router.get("/:id", async (req, res) => {
  const id = idDaUrl(req);

  const { rows } = await pool.query(
    `SELECT categoria_id, nome, descrizione, attiva
     FROM categorie WHERE categoria_id = $1`,
    [id],
  );

  if (rows.length === 0) throw new ErroreHttp(404, "Categoria non trovata");
  res.json(rows[0]);
});

router.post("/", soloAdmin, async (req, res) => {
  const { nome, descrizione, attiva } = validaCategoria(req.body);

  const { rows } = await pool.query(
    `INSERT INTO categorie (nome, descrizione, attiva)
     VALUES ($1, $2, COALESCE($3, TRUE))
     RETURNING categoria_id, nome, descrizione, attiva`,
    [nome, descrizione, attiva],
  );

  res.status(201).json(rows[0]);
});

router.put("/:id", soloAdmin, async (req, res) => {
  const id = idDaUrl(req);
  const { nome, descrizione, attiva } = validaCategoria(req.body);

  const { rows } = await pool.query(
    `UPDATE categorie
     SET nome = $1, descrizione = $2, attiva = COALESCE($3, attiva)
     WHERE categoria_id = $4
     RETURNING categoria_id, nome, descrizione, attiva`,
    [nome, descrizione, attiva, id],
  );

  if (rows.length === 0) throw new ErroreHttp(404, "Categoria non trovata");
  res.json(rows[0]);
});

router.delete("/:id", soloAdmin, async (req, res) => {
  const id = idDaUrl(req);

  const { rowCount } = await pool.query(
    "DELETE FROM categorie WHERE categoria_id = $1",
    [id],
  );

  if (rowCount === 0) throw new ErroreHttp(404, "Categoria non trovata");
  res.json({ messaggio: "Categoria eliminata" });
});

export default router;
