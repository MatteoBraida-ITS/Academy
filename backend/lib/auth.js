import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import { RUOLI } from "./ruoli.js";

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? "1h";

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error(
    "JWT_SECRET non è impostata o è troppo corta (minimo 32 caratteri). Vedi .env.example.",
  );
  process.exit(1);
}

export function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export function verificaPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export function creaToken(utente) {
  return jwt.sign(
    { sub: String(utente.utente_id), ruolo: utente.ruolo },
    JWT_SECRET,
    { algorithm: "HS256", expiresIn: JWT_EXPIRES_IN },
  );
}

export function autentica(req, res, next) {
  const intestazione = req.get("Authorization") ?? "";
  const [schema, token] = intestazione.split(" ");

  if (schema !== "Bearer" || !token) {
    res.set("WWW-Authenticate", "Bearer");
    return res.status(401).json({ errore: "Token mancante" });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] });
    req.utente = { id: Number(payload.sub), ruolo: payload.ruolo };
    next();
  } catch (err) {
    res.set("WWW-Authenticate", 'Bearer error="invalid_token"');
    const errore =
      err.name === "TokenExpiredError" ? "Token scaduto" : "Token non valido";
    return res.status(401).json({ errore });
  }
}

export function richiediRuolo(...ruoliAmmessi) {
  return (req, res, next) => {
    if (!req.utente) {
      res.set("WWW-Authenticate", "Bearer");
      return res.status(401).json({ errore: "Token mancante" });
    }
    if (!ruoliAmmessi.includes(req.utente.ruolo)) {
      return res
        .status(403)
        .json({ errore: "Operazione non consentita per il tuo ruolo" });
    }
    next();
  };
}

export const soloAdmin = richiediRuolo(RUOLI.ADMIN);

export function eAdmin(req) {
  return req.utente?.ruolo === RUOLI.ADMIN;
}

const chiaveIp = (req) => ipKeyGenerator(req.get("CF-Connecting-IP") ?? req.ip);

export const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { errore: "Troppi tentativi di accesso, riprova più tardi" },
  keyGenerator: chiaveIp,
});

export const limiteRegistrazione = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    errore: "Troppe registrazioni da questo indirizzo, riprova più tardi",
  },
  keyGenerator: chiaveIp,
});
