import { useEffect, useState } from "react";
import { Link } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Intestazione,
  ListaDaSeguire,
  Riquadro,
} from "@/components/Cruscotto";
import { chiamaApi } from "@/lib/api";
import { vociPerRuolo } from "@/lib/config";
import { giorni, giorniTra, oggi, percentuale } from "@/lib/formato";

const GIORNI_IN_SCADENZA = 14;

const DESCRIZIONI = {
  "/corsi": "Catalogo dei corsi: creazione, modifica, attivazione e disattivazione.",
  "/assegnazioni":
    "Assegnazione dei corsi ai dipendenti, modifica e annullamento.",
  "/statistiche":
    "Corsi assegnati e completati per mese e categoria, con percentuale.",
  "/categorie": "Categorie usate per organizzare i corsi.",
};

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
      <Intestazione nome={utente.nome}>
        <Link to="/assegnazioni?nuova=1" className={buttonVariants()}>
          Assegna un corso
        </Link>
        <Link
          to="/corsi?nuovo=1"
          className={buttonVariants({ variant: "outline" })}
        >
          Nuovo corso
        </Link>
      </Intestazione>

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
                principale={(r) => r.dipendente}
                secondario={(r) => r.corso}
                testoGiorni={(r) =>
                  `scaduta da ${giorni(giorniTra(r.data_scadenza, giorno))}`
                }
              />
              <ListaDaSeguire
                titolo={`In scadenza nei prossimi ${GIORNI_IN_SCADENZA} giorni`}
                righe={inScadenza.slice(0, 5)}
                vuota="Nessuna scadenza imminente"
                a="/assegnazioni?stato=Assegnato"
                principale={(r) => r.dipendente}
                secondario={(r) => r.corso}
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
