import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, TriangleAlert } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { chiamaApi } from "@/lib/api";
import { vociPerRuolo } from "@/lib/config";
import { dataIt, oggi, percentuale } from "@/lib/formato";

const GIORNI_IN_SCADENZA = 14;

const DESCRIZIONI = {
  "/corsi": "Catalogo dei corsi: creazione, modifica, attivazione e disattivazione.",
  "/assegnazioni":
    "Assegnazione dei corsi ai dipendenti, modifica e annullamento.",
  "/statistiche":
    "Corsi assegnati e completati per mese e categoria, con percentuale.",
  "/categorie": "Categorie usate per organizzare i corsi.",
};

function giorniTra(da, a) {
  return Math.round((Date.parse(a) - Date.parse(da)) / 86400000);
}

function giorni(n) {
  return n === 1 ? "1 giorno" : `${n} giorni`;
}

function Riquadro({ etichetta, valore, dettaglio, a, avviso = false, children }) {
  return (
    <Link to={a} className="group">
      <Card
        className={`h-full transition-colors group-hover:bg-muted/50 ${
          avviso ? "ring-amber-400 dark:ring-amber-700" : ""
        }`}
      >
        <CardContent className="flex flex-col gap-1">
          <span className="text-sm text-muted-foreground">{etichetta}</span>
          <span className="text-3xl font-semibold">{valore}</span>
          {avviso ? (
            <span className="flex items-center gap-1.5 text-sm font-medium text-amber-700 dark:text-amber-400">
              <TriangleAlert className="size-4" aria-hidden="true" />
              {dettaglio}
            </span>
          ) : (
            <span className="text-sm text-muted-foreground">{dettaglio}</span>
          )}
          {children}
        </CardContent>
      </Card>
    </Link>
  );
}

function ListaDaSeguire({ titolo, righe, vuota, a, testoGiorni }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{titolo}</CardTitle>
        <Link
          to={a}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          Vedi tutte <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </CardHeader>
      <CardContent>
        {righe.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            {vuota}
          </p>
        ) : (
          <ul className="flex flex-col divide-y">
            {righe.map((r) => (
              <li
                key={r.assegnazione_id}
                className="flex items-start justify-between gap-4 py-2"
              >
                <div className="min-w-0">
                  <div className="font-medium">{r.dipendente}</div>
                  <div className="truncate text-sm text-muted-foreground">
                    {r.corso}
                  </div>
                </div>
                <div className="shrink-0 text-right text-sm">
                  <div>{testoGiorni(r)}</div>
                  <div className="text-muted-foreground">
                    {dataIt(r.data_scadenza)}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function HomeReferente({ utente }) {
  const [assegnazioni, setAssegnazioni] = useState(null);
  const [errore, setErrore] = useState("");

  useEffect(() => {
    chiamaApi("/api/assegnazioni-corsi")
      .then(setAssegnazioni)
      .catch((err) => setErrore(err.message));
  }, []);

  const sezioni = vociPerRuolo(utente.ruolo).filter(
    (v) => v.percorso !== "/home",
  );
  const dataOggi = new Date().toLocaleDateString("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const lista = assegnazioni ?? [];
  const giorno = oggi();
  const inCorso = lista.filter((a) => a.stato === "Assegnato");
  const scadute = lista
    .filter((a) => a.stato === "Scaduto")
    .sort((x, y) => x.data_scadenza.localeCompare(y.data_scadenza));
  const inScadenza = inCorso
    .filter((a) => giorniTra(giorno, a.data_scadenza) <= GIORNI_IN_SCADENZA)
    .sort((x, y) => x.data_scadenza.localeCompare(y.data_scadenza));
  const conteggiate = lista.filter((a) => a.stato !== "Annullato");
  const completate = lista.filter((a) => a.stato === "Completato");
  const quota =
    conteggiate.length === 0
      ? 0
      : Math.round((10000 * completate.length) / conteggiate.length) / 100;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Ciao {utente.nome}</h2>
          <p className="text-sm text-muted-foreground first-letter:uppercase">
            {dataOggi}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/assegnazioni?nuova=1" className={buttonVariants()}>
            Assegna un corso
          </Link>
          <Link
            to="/corsi?nuovo=1"
            className={buttonVariants({ variant: "outline" })}
          >
            Nuovo corso
          </Link>
        </div>
      </div>

      {errore && <p className="text-sm text-destructive">{errore}</p>}

      {assegnazioni === null && !errore ? (
        <p className="text-muted-foreground">Caricamento...</p>
      ) : (
        !errore && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Riquadro
                etichetta="In corso"
                valore={inCorso.length}
                dettaglio="assegnazioni da completare"
                a="/assegnazioni?stato=Assegnato"
              />
              <Riquadro
                etichetta="Scadute"
                valore={scadute.length}
                dettaglio={
                  scadute.length > 0
                    ? "Da sollecitare"
                    : "nessuna scadenza superata"
                }
                avviso={scadute.length > 0}
                a="/assegnazioni?stato=Scaduto"
              />
              <Riquadro
                etichetta={`In scadenza entro ${GIORNI_IN_SCADENZA} giorni`}
                valore={inScadenza.length}
                dettaglio="tra quelle in corso"
                a="/assegnazioni?stato=Assegnato"
              />
              <Riquadro
                etichetta="Completamento"
                valore={percentuale(quota)}
                dettaglio={`${completate.length} su ${conteggiate.length} assegnazioni`}
                a="/statistiche"
              >
                <div
                  className="mt-2 h-2 overflow-hidden rounded-full bg-primary/15"
                  role="meter"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={quota}
                  aria-label="Percentuale di completamento"
                >
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${quota}%` }}
                  />
                </div>
              </Riquadro>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <ListaDaSeguire
                titolo="Scadute"
                righe={scadute.slice(0, 5)}
                vuota="Nessuna assegnazione scaduta"
                a="/assegnazioni?stato=Scaduto"
                testoGiorni={(r) =>
                  `scaduta da ${giorni(giorniTra(r.data_scadenza, giorno))}`
                }
              />
              <ListaDaSeguire
                titolo={`In scadenza nei prossimi ${GIORNI_IN_SCADENZA} giorni`}
                righe={inScadenza.slice(0, 5)}
                vuota="Nessuna scadenza imminente"
                a="/assegnazioni?stato=Assegnato"
                testoGiorni={(r) => {
                  const n = giorniTra(giorno, r.data_scadenza);
                  return n === 0 ? "scade oggi" : `scade tra ${giorni(n)}`;
                }}
              />
            </div>
          </>
        )
      )}

      <div className="flex flex-col gap-2">
        <h3 className="font-semibold">Sezioni</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {sezioni.map((s) => (
            <Link key={s.percorso} to={s.percorso}>
              <Card className="h-full transition-colors hover:bg-muted/50">
                <CardHeader>
                  <CardTitle>{s.etichetta}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  {DESCRIZIONI[s.percorso]}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
export default HomeReferente;
