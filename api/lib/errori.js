export class ErroreHttp extends Error {
  constructor(status, messaggio) {
    super(messaggio);
    this.status = status;
  }
}

function traduciErrorePostgres(err) {
  switch (err.code) {
    case "23505": {
      const campo = err.detail?.match(/\((.+?)\)=/)?.[1];
      return [
        409,
        campo
          ? `Esiste già un elemento con lo stesso valore di "${campo}"`
          : "Esiste già un elemento con questi dati",
      ];
    }
    case "23503":
      return err.detail?.includes("still referenced") ||
        err.detail?.includes("ancora referenziata")
        ? [409, "Impossibile eliminare: ci sono dati collegati"]
        : [400, "Riferimento a un elemento inesistente"];
    case "23514":
      return [400, `Dati non validi (vincolo ${err.constraint})`];
    case "23502":
      return [400, `Campo obbligatorio mancante: ${err.column}`];
    case "22P02":
      return [400, "Formato di un valore non valido"];
    case "22007":
    case "22008":
      return [400, "Data non valida"];
    case "22001":
      return [400, "Un valore supera la lunghezza massima consentita"];
    default:
      return null;
  }
}

export function gestoreErrori(err, req, res, next) {
  if (err instanceof ErroreHttp) {
    return res.status(err.status).json({ errore: err.message });
  }

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ errore: "JSON non valido" });
  }

  const tradotto = traduciErrorePostgres(err);
  if (tradotto) {
    const [status, errore] = tradotto;
    return res.status(status).json({ errore });
  }

  console.error(err);
  res.status(500).json({ errore: "Errore interno del server" });
}
