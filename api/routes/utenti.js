import { Router } from "express";
import { pool } from "../lib/db.js";
import { ErroreHttp } from "../lib/errori.js";
import { testo, email, unoDi } from "../lib/validazione.js";
import { RUOLI } from "../lib/ruoli.js";
import {
  autentica,
  soloAdmin,
  hashPassword,
  verificaPassword,
  creaToken,
  limiteLogin,
  limiteRegistrazione,
} from "../lib/auth.js";

const router = Router();

function utentePubblico(riga) {
  return {
    id: riga.utente_id,
    nome: riga.nome,
    cognome: riga.cognome,
    email: riga.email,
    ruolo: riga.ruolo,
  };
}

router.post("/register", limiteRegistrazione, async (req, res) => {
  const corpo = req.body ?? {};
  const nome = testo(corpo.nome, "Il nome", { max: 50 });
  const cognome = testo(corpo.cognome, "Il cognome", { max: 50 });
  const mail = email(corpo.email);

  if (typeof corpo.password !== "string" || corpo.password.length < 8) {
    throw new ErroreHttp(400, "La password deve avere almeno 8 caratteri");
  }

  const passwordHash = await hashPassword(corpo.password);

  try {
    const { rows } = await pool.query(
      `INSERT INTO utenti (nome, cognome, email, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING utente_id, nome, cognome, email, ruolo`,
      [nome, cognome, mail, passwordHash],
    );
    res.status(201).json(utentePubblico(rows[0]));
  } catch (err) {
    if (err.code === "23505") {
      throw new ErroreHttp(409, "Email già registrata");
    }
    throw err;
  }
});

router.post("/login", limiteLogin, async (req, res) => {
  const { email: mail, password } = req.body ?? {};

  if (typeof mail !== "string" || typeof password !== "string") {
    throw new ErroreHttp(400, "Email e password sono obbligatorie");
  }

  const { rows } = await pool.query(
    `SELECT utente_id, nome, cognome, email, ruolo, password_hash
     FROM utenti WHERE lower(email) = lower($1)`,
    [mail.trim()],
  );

  const utente = rows[0];

  if (!utente || !(await verificaPassword(password, utente.password_hash))) {
    throw new ErroreHttp(401, "Credenziali non valide");
  }

  res.json({ token: creaToken(utente), utente: utentePubblico(utente) });
});

router.get("/me", autentica, async (req, res) => {
  const { rows } = await pool.query(
    "SELECT utente_id, nome, cognome, email, ruolo FROM utenti WHERE utente_id = $1",
    [req.utente.id],
  );

  if (rows.length === 0) {
    throw new ErroreHttp(401, "Token non valido");
  }

  res.json(utentePubblico(rows[0]));
});

router.get("/", autentica, soloAdmin, async (req, res) => {
  const ruolo = unoDi(req.query.ruolo, "Il ruolo", Object.values(RUOLI), {
    obbligatorio: false,
  });

  const { rows } = await pool.query(
    `SELECT utente_id, nome, cognome, email, ruolo
     FROM utenti
     WHERE ($1::text IS NULL OR ruolo = $1)
     ORDER BY cognome, nome`,
    [ruolo],
  );

  res.json(rows.map(utentePubblico));
});

export default router;
