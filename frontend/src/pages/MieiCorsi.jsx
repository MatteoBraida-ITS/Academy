import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import BadgeStato from "@/components/BadgeStato";
import ConfermaAzione from "@/components/ConfermaAzione";
import SelectSemplice from "@/components/SelectSemplice";
import { chiamaApi, queryString } from "@/lib/api";
import { dataIt, oggi, scadenzaRelativa } from "@/lib/formato";

const DA_COMPLETARE = "aperti";
const STATI_APERTI = ["Assegnato", "Scaduto"];

const OPZIONI_STATO = [
  { value: DA_COMPLETARE, label: "Da completare" },
  ...["Assegnato", "Scaduto", "Completato", "Annullato"].map((s) => ({
    value: s,
    label: s,
  })),
];

const OPZIONI_SCADENZA = [7, 30, 90].map((n) => ({
  value: n,
  label: `Entro ${n} giorni`,
}));

function dataTraGiorni(n) {
  const d = new Date(Date.parse(oggi()) + n * 86400000);
  return d.toISOString().slice(0, 10);
}

function ore(valore) {
  return `${Number(valore).toLocaleString("it-IT")} h`;
}

function Dato({ etichetta, children }) {
  return (
    <div>
      <div className="text-sm text-muted-foreground">{etichetta}</div>
      <div>{children}</div>
    </div>
  );
}

function PulsanteCompleta({ assegnazione, onCompleta, size = "xs" }) {
  return (
    <ConfermaAzione
      etichetta="Segna come completato"
      variant="default"
      size={size}
      titolo={`Hai completato "${assegnazione.corso}"?`}
      descrizione="Il corso verrà segnato come completato con la data di oggi. L'operazione non si può annullare."
      testoConferma="Sì, l'ho completato"
      onConferma={() => onCompleta(assegnazione)}
    />
  );
}

function MieiCorsi() {
  const [parametri] = useSearchParams();
  const statoIniziale = OPZIONI_STATO.some(
    (o) => o.value === parametri.get("stato"),
  )
    ? parametri.get("stato")
    : DA_COMPLETARE;

  const [assegnazioni, setAssegnazioni] = useState([]);
  const [categorie, setCategorie] = useState([]);
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  const [ricarica, setRicarica] = useState(0);

  const [filtroStato, setFiltroStato] = useState(statoIniziale);
  const [filtroCategoria, setFiltroCategoria] = useState(null);
  const [filtroScadenza, setFiltroScadenza] = useState(null);

  const [selezionata, setSelezionata] = useState(null);
  const [aperturaDettaglio, setAperturaDettaglio] = useState(0);
  const refDettaglio = useRef(null);

  useEffect(() => {
    chiamaApi("/api/categorie")
      .then(setCategorie)
      .catch((err) => toast.error(err.message));
  }, []);

  useEffect(() => {
    let attuale = true;

    chiamaApi(
      `/api/assegnazioni-corsi${queryString({
        stato: filtroStato === DA_COMPLETARE ? null : filtroStato,
        categoria: filtroCategoria,
        scadenza_entro: filtroScadenza ? dataTraGiorni(filtroScadenza) : null,
      })}`,
    )
      .then((dati) => {
        if (attuale) {
          setAssegnazioni(
            filtroStato === DA_COMPLETARE
              ? dati.filter((a) => STATI_APERTI.includes(a.stato))
              : dati,
          );
          setErrore("");
        }
      })
      .catch((err) => attuale && setErrore(err.message))
      .finally(() => attuale && setCaricamento(false));

    return () => {
      attuale = false;
    };
  }, [filtroStato, filtroCategoria, filtroScadenza, ricarica]);

  useEffect(() => {
    if (aperturaDettaglio === 0) return;
    refDettaglio.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [aperturaDettaglio]);

  const opzioniCategorie = categorie.map((c) => ({
    value: c.categoria_id,
    label: c.nome,
  }));

  function apriDettaglio(assegnazione) {
    setSelezionata(assegnazione);
    setAperturaDettaglio((n) => n + 1);
  }

  async function completa(assegnazione) {
    try {
      const aggiornata = await chiamaApi(
        `/api/assegnazioni-corsi/${assegnazione.assegnazione_id}/completa`,
        { method: "PUT" },
      );
      toast.success(`"${assegnazione.corso}" segnato come completato`);
      if (selezionata?.assegnazione_id === assegnazione.assegnazione_id) {
        setSelezionata(aggiornata);
      }
      setRicarica((n) => n + 1);
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">I miei corsi</h2>

      {selezionata && (
        <Card ref={refDettaglio} className="scroll-mt-4">
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
            <div className="flex flex-col gap-1">
              <CardTitle>{selezionata.corso}</CardTitle>
              <span className="text-sm text-muted-foreground">
                {selezionata.categoria}
              </span>
            </div>
            <BadgeStato stato={selezionata.stato} />
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {selezionata.descrizione_corso && (
              <p className="whitespace-pre-line">
                {selezionata.descrizione_corso}
              </p>
            )}
            <div className="grid gap-4 sm:grid-cols-3">
              <Dato etichetta="Durata prevista">
                {ore(selezionata.durata_ore)}
              </Dato>
              <Dato etichetta="Obbligatorio">
                {selezionata.obbligatorio ? "Sì" : "No"}
              </Dato>
              <Dato etichetta="Assegnato il">
                {dataIt(selezionata.data_assegnazione)}
              </Dato>
              <Dato etichetta="Scadenza">
                {dataIt(selezionata.data_scadenza)}
                {STATI_APERTI.includes(selezionata.stato) && (
                  <span className="text-sm text-muted-foreground">
                    {" "}
                    ({scadenzaRelativa(selezionata.data_scadenza)})
                  </span>
                )}
              </Dato>
              <Dato etichetta="Completato il">
                {dataIt(selezionata.data_completamento)}
              </Dato>
            </div>
            <div className="flex gap-2">
              {STATI_APERTI.includes(selezionata.stato) && (
                <PulsanteCompleta
                  assegnazione={selezionata}
                  onCompleta={completa}
                  size="default"
                />
              )}
              <Button variant="outline" onClick={() => setSelezionata(null)}>
                Chiudi
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        <SelectSemplice
          className="w-44"
          opzioni={OPZIONI_STATO}
          value={filtroStato}
          onValueChange={setFiltroStato}
          voceVuota="Tutti gli stati"
        />
        <SelectSemplice
          className="w-52"
          opzioni={opzioniCategorie}
          value={filtroCategoria}
          onValueChange={setFiltroCategoria}
          voceVuota="Tutte le categorie"
        />
        <SelectSemplice
          className="w-44"
          opzioni={OPZIONI_SCADENZA}
          value={filtroScadenza}
          onValueChange={setFiltroScadenza}
          voceVuota="Qualsiasi scadenza"
        />
        <Button
          variant="outline"
          onClick={() => {
            setFiltroStato(DA_COMPLETARE);
            setFiltroCategoria(null);
            setFiltroScadenza(null);
          }}
        >
          Azzera filtri
        </Button>
      </div>

      <Card>
        <CardContent>
          {errore ? (
            <p className="text-sm text-destructive py-4">{errore}</p>
          ) : caricamento ? (
            <p className="text-muted-foreground py-8 text-center">
              Caricamento...
            </p>
          ) : assegnazioni.length === 0 ? (
            <p className="text-muted-foreground py-8 text-center">
              {filtroStato === DA_COMPLETARE &&
              !filtroCategoria &&
              !filtroScadenza
                ? "Non hai corsi da completare"
                : "Nessun corso trovato"}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Corso</TableHead>
                  <TableHead>Durata</TableHead>
                  <TableHead>Assegnato il</TableHead>
                  <TableHead>Scadenza</TableHead>
                  <TableHead>Stato</TableHead>
                  <TableHead>Completato il</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assegnazioni.map((a) => {
                  const aperta = STATI_APERTI.includes(a.stato);
                  return (
                    <TableRow key={a.assegnazione_id}>
                      <TableCell className="whitespace-normal">
                        <div className="font-medium">{a.corso}</div>
                        <div className="text-sm text-muted-foreground">
                          {a.categoria}
                        </div>
                      </TableCell>
                      <TableCell>{ore(a.durata_ore)}</TableCell>
                      <TableCell>{dataIt(a.data_assegnazione)}</TableCell>
                      <TableCell>
                        <div>{dataIt(a.data_scadenza)}</div>
                        {aperta && (
                          <div className="text-sm text-muted-foreground">
                            {scadenzaRelativa(a.data_scadenza)}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <BadgeStato stato={a.stato} />
                      </TableCell>
                      <TableCell>{dataIt(a.data_completamento)}</TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => apriDettaglio(a)}
                          >
                            Dettaglio
                          </Button>
                          {aperta && (
                            <PulsanteCompleta
                              assegnazione={a}
                              onCompleta={completa}
                            />
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
export default MieiCorsi;
