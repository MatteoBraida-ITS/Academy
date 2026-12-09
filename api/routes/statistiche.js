import { Router } from "express";
import { pool } from "../lib/db.js";
import { autentica, soloAdmin } from "../lib/auth.js";
import { intero, mese, nonPrima } from "../lib/validazione.js";

const router = Router();

router.use(autentica, soloAdmin);

// Mese = mese di assegnazione; le annullate non contano
router.get("/academy", async (req, res) => {
  const meseSingolo = mese(req.query.mese, "Il filtro mese", {
    obbligatorio: false,
  });
  const meseDa = mese(req.query.mese_da, "Il mese di inizio", {
    obbligatorio: false,
  });
  const meseA = mese(req.query.mese_a, "Il mese di fine", {
    obbligatorio: false,
  });
  const categoria = intero(req.query.categoria, "Il filtro categoria", {
    obbligatorio: false,
    min: 1,
  });
  const dipendente = intero(req.query.dipendente, "Il filtro dipendente", {
    obbligatorio: false,
    min: 1,
  });

  nonPrima(meseDa, meseA, "Il mese di fine non può precedere il mese di inizio");

  const condizioni = ["a.stato <> 'Annullato'"];
  const params = [];

  if (meseSingolo) {
    params.push(meseSingolo);
    condizioni.push(`to_char(a.data_assegnazione, 'YYYY-MM') = $${params.length}`);
  }
  if (meseDa) {
    params.push(meseDa);
    condizioni.push(`to_char(a.data_assegnazione, 'YYYY-MM') >= $${params.length}`);
  }
  if (meseA) {
    params.push(meseA);
    condizioni.push(`to_char(a.data_assegnazione, 'YYYY-MM') <= $${params.length}`);
  }
  if (categoria) {
    params.push(categoria);
    condizioni.push(`c.categoria_id = $${params.length}`);
  }
  if (dipendente) {
    params.push(dipendente);
    condizioni.push(`a.utente_id = $${params.length}`);
  }

  const { rows } = await pool.query(
    `SELECT to_char(a.data_assegnazione, 'YYYY-MM') AS mese,
            cat.nome AS categoria,
            count(*) AS "numeroAssegnazioni",
            count(*) FILTER (WHERE a.stato = 'Completato') AS "numeroCompletamenti",
            round(100.0 * count(*) FILTER (WHERE a.stato = 'Completato')
                  / count(*), 2) AS "percentualeCompletamento"
     FROM assegnazioni_corsi a
     JOIN corsi c ON c.corso_id = a.corso_id
     JOIN categorie cat ON cat.categoria_id = c.categoria_id
     WHERE ${condizioni.join(" AND ")}
     GROUP BY 1, cat.nome
     ORDER BY 1, cat.nome`,
    params,
  );

  res.json(rows);
});

export default router;
