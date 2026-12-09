import express from "express";
import { readFileSync } from "node:fs";
import swaggerUi from "swagger-ui-express";
import YAML from "yaml";
import { pool } from "./lib/db.js";
import { gestoreErrori } from "./lib/errori.js";
import rotteUtenti from "./routes/utenti.js";
import rotteCategorie from "./routes/categorie.js";
import rotteCorsi from "./routes/corsi.js";
import rotteAssegnazioni from "./routes/assegnazioni.js";
import rotteStatistiche from "./routes/statistiche.js";

const PORT = process.env.PORT ?? 3000;

const app = express();

app.use((req, res, next) => {
  const inizio = process.hrtime.bigint();
  res.on("finish", () => {
    const durataMs = Number(process.hrtime.bigint() - inizio) / 1e6;
    const percorso = req.originalUrl.split("?")[0];
    console.log(
      `${new Date().toISOString()} ${req.method} ${percorso} ${res.statusCode} ${durataMs.toFixed(0)}ms utente=${req.utente?.id ?? "-"}`,
    );
  });
  next();
});

app.use(express.json());

const documentoOpenApi = YAML.parse(
  readFileSync(new URL("./openapi.yaml", import.meta.url), "utf8"),
);
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(documentoOpenApi));

app.get("/api/salute", async (req, res) => {
  const { rows } = await pool.query("SELECT 1 AS ok");
  res.json({ database: rows[0].ok === 1 ? "raggiungibile" : "anomalo" });
});

app.use("/api/utenti", rotteUtenti);
app.use("/api/categorie", rotteCategorie);
app.use("/api/corsi", rotteCorsi);
app.use("/api/assegnazioni-corsi", rotteAssegnazioni);
app.use("/api/statistiche", rotteStatistiche);

app.use((req, res) => {
  res.status(404).json({ errore: "Rotta non trovata" });
});

app.use(gestoreErrori);

app.listen(PORT, () => {
  console.log(`API in ascolto sulla porta ${PORT}`);
  console.log(`Documentazione: http://localhost:${PORT}/api/docs`);
});
