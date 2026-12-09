import { useEffect, useState } from "react";
import { Link } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import {
  Intestazione,
  ListaDaSeguire,
  Riquadro,
} from "@/components/Cruscotto";
import { chiamaApi } from "@/lib/api";
import { dataIt, scadenzaRelativa } from "@/lib/formato";

function perScadenza(x, y) {
  return x.data_scadenza.localeCompare(y.data_scadenza);
}

function HomeDipendente({ utente }) {
  const [assegnazioni, setAssegnazioni] = useState(null);
  const [errore, setErrore] = useState("");

  useEffect(() => {
    chiamaApi("/api/assegnazioni-corsi")
      .then(setAssegnazioni)
      .catch((err) => setErrore(err.message));
  }, []);

  const lista = assegnazioni ?? [];
  const daCompletare = lista
    .filter((a) => a.stato === "Assegnato" || a.stato === "Scaduto")
    .sort(perScadenza);
  const scaduti = daCompletare.filter((a) => a.stato === "Scaduto");
  const prossima = daCompletare.find((a) => a.stato === "Assegnato");
  const completati = lista.filter((a) => a.stato === "Completato");
  const oreCompletate = completati.reduce((s, a) => s + a.durata_ore, 0);

  return (
    <div className="flex flex-col gap-6">
      <Intestazione nome={utente.nome}>
        <Link to="/miei-corsi" className={buttonVariants()}>
          Vai ai miei corsi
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
                etichetta="Da completare"
                valore={daCompletare.length}
                dettaglio="corsi assegnati o scaduti"
                a="/miei-corsi"
              />
              <Riquadro
                etichetta="Scaduti"
                valore={scaduti.length}
                dettaglio={
                  scaduti.length > 0
                    ? "Da completare al più presto"
                    : "nessuna scadenza superata"
                }
                avviso={scaduti.length > 0}
                a="/miei-corsi?stato=Scaduto"
              />
              <Riquadro
                etichetta="Prossima scadenza"
                valore={prossima ? dataIt(prossima.data_scadenza) : "—"}
                dettaglio={
                  prossima
                    ? `${prossima.corso} · ${scadenzaRelativa(prossima.data_scadenza)}`
                    : "nessun corso in scadenza"
                }
                a="/miei-corsi?stato=Assegnato"
              />
              <Riquadro
                etichetta="Completati"
                valore={completati.length}
                dettaglio={`${oreCompletate.toLocaleString("it-IT")} ore di formazione`}
                a="/miei-corsi?stato=Completato"
              />
            </div>

            <ListaDaSeguire
              titolo="Le tue prossime scadenze"
              righe={daCompletare.slice(0, 5)}
              vuota="Non hai corsi da completare"
              a="/miei-corsi"
              principale={(r) => r.corso}
              secondario={(r) => r.categoria}
              testoGiorni={(r) => scadenzaRelativa(r.data_scadenza)}
            />
          </>
        )
      )}
    </div>
  );
}
export default HomeDipendente;
