import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { dataIt, oggi } from "@/lib/formato";
import { RUOLI } from "@/lib/ruoli";

const STATI = ["Assegnato", "Completato", "Scaduto", "Annullato"];

const OPZIONI_STATO = STATI.map((s) => ({ value: s, label: s }));

const STATI_APERTI = ["Assegnato", "Scaduto"];

function formVuoto() {
  return {
    utente_id: null,
    corso_id: null,
    data_assegnazione: oggi(),
    data_scadenza: "",
  };
}

function Assegnazioni() {
  const [parametri] = useSearchParams();
  const statoIniziale = STATI.includes(parametri.get("stato"))
    ? parametri.get("stato")
    : null;
  const nuovaIniziale = parametri.get("nuova") === "1";

  const [assegnazioni, setAssegnazioni] = useState([]);
  const [dipendenti, setDipendenti] = useState([]);
  const [corsi, setCorsi] = useState([]);
  const [categorie, setCategorie] = useState([]);
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  const [ricarica, setRicarica] = useState(0);

  const [filtroDipendente, setFiltroDipendente] = useState(null);
  const [filtroCorso, setFiltroCorso] = useState(null);
  const [filtroCategoria, setFiltroCategoria] = useState(null);
  const [filtroStato, setFiltroStato] = useState(statoIniziale);

  const [formAperto, setFormAperto] = useState(nuovaIniziale);
  const [inModifica, setInModifica] = useState(null);
  const [form, setForm] = useState(formVuoto);
  const [erroreForm, setErroreForm] = useState("");
  const [salvataggio, setSalvataggio] = useState(false);
  const [aperturaForm, setAperturaForm] = useState(nuovaIniziale ? 1 : 0);
  const refForm = useRef(null);
  const [precedenti, setPrecedenti] = useState({ chiave: "", righe: [] });

  const chiavePrecedenti =
    form.utente_id && form.corso_id ? `${form.utente_id}-${form.corso_id}` : "";

  useEffect(() => {
    if (!form.utente_id || !form.corso_id) return;
    const chiave = `${form.utente_id}-${form.corso_id}`;
    let attuale = true;

    chiamaApi(
      `/api/assegnazioni-corsi${queryString({
        dipendente: form.utente_id,
        corso: form.corso_id,
      })}`,
    )
      .then((righe) => attuale && setPrecedenti({ chiave, righe }))
      .catch(() => {});

    return () => {
      attuale = false;
    };
  }, [form.utente_id, form.corso_id, ricarica]);

  useEffect(() => {
    Promise.all([
      chiamaApi(`/api/utenti${queryString({ ruolo: RUOLI.UTENTE })}`),
      chiamaApi("/api/corsi"),
      chiamaApi("/api/categorie"),
    ])
      .then(([datiDipendenti, datiCorsi, datiCategorie]) => {
        setDipendenti(datiDipendenti);
        setCorsi(datiCorsi);
        setCategorie(datiCategorie);
      })
      .catch((err) => toast.error(err.message));
  }, []);

  useEffect(() => {
    let attuale = true;

    chiamaApi(
      `/api/assegnazioni-corsi${queryString({
        dipendente: filtroDipendente,
        corso: filtroCorso,
        categoria: filtroCategoria,
        stato: filtroStato,
      })}`,
    )
      .then((dati) => {
        if (attuale) {
          setAssegnazioni(dati);
          setErrore("");
        }
      })
      .catch((err) => attuale && setErrore(err.message))
      .finally(() => attuale && setCaricamento(false));

    return () => {
      attuale = false;
    };
  }, [filtroDipendente, filtroCorso, filtroCategoria, filtroStato, ricarica]);

  useEffect(() => {
    if (aperturaForm === 0) return;
    refForm.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [aperturaForm]);

  const opzioniDipendenti = dipendenti.map((u) => ({
    value: u.id,
    label: `${u.cognome} ${u.nome}`,
  }));

  const opzioniCorsiFiltro = corsi.map((c) => ({
    value: c.corso_id,
    label: c.attivo ? c.titolo : `${c.titolo} (non attivo)`,
  }));

  const opzioniCorsiForm = corsi
    .filter((c) => c.attivo || c.corso_id === inModifica?.corso_id)
    .map((c) => ({
      value: c.corso_id,
      label: c.attivo
        ? `${c.titolo} (${c.categoria})`
        : `${c.titolo} (${c.categoria}, non attivo)`,
    }));

  const opzioniCategorie = categorie.map((c) => ({
    value: c.categoria_id,
    label: c.nome,
  }));

  const righePrecedenti =
    formAperto && precedenti.chiave === chiavePrecedenti
      ? precedenti.righe.filter(
          (r) => r.assegnazione_id !== inModifica?.assegnazione_id,
        )
      : [];
  const precedenteAperta = righePrecedenti.find((r) =>
    STATI_APERTI.includes(r.stato),
  );
  const completamenti = righePrecedenti
    .filter((r) => r.stato === "Completato")
    .map((r) => r.data_completamento)
    .sort();

  function aggiornaCampo(campo, valore) {
    setForm((precedente) => ({ ...precedente, [campo]: valore }));
  }

  function apriNuova() {
    setInModifica(null);
    setForm(formVuoto());
    setErroreForm("");
    setFormAperto(true);
    setAperturaForm((n) => n + 1);
  }

  function apriModifica(assegnazione) {
    setInModifica(assegnazione);
    setForm({
      utente_id: assegnazione.utente_id,
      corso_id: assegnazione.corso_id,
      data_assegnazione: assegnazione.data_assegnazione,
      data_scadenza: assegnazione.data_scadenza,
    });
    setErroreForm("");
    setFormAperto(true);
    setAperturaForm((n) => n + 1);
  }

  function chiudiForm() {
    setFormAperto(false);
    setInModifica(null);
  }

  async function salva(e) {
    e.preventDefault();
    setErroreForm("");
    setSalvataggio(true);

    try {
      if (inModifica) {
        await chiamaApi(
          `/api/assegnazioni-corsi/${inModifica.assegnazione_id}`,
          { method: "PUT", body: form },
        );
        toast.success("Assegnazione modificata");
      } else {
        await chiamaApi("/api/assegnazioni-corsi", {
          method: "POST",
          body: form,
        });
        toast.success("Corso assegnato");
      }
      chiudiForm();
      setRicarica((n) => n + 1);
    } catch (err) {
      setErroreForm(err.message);
    } finally {
      setSalvataggio(false);
    }
  }

  async function annulla(assegnazione) {
    try {
      await chiamaApi(
        `/api/assegnazioni-corsi/${assegnazione.assegnazione_id}/annulla`,
        { method: "PUT" },
      );
      toast.success("Assegnazione annullata");
      setRicarica((n) => n + 1);
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function elimina(assegnazione) {
    try {
      await chiamaApi(
        `/api/assegnazioni-corsi/${assegnazione.assegnazione_id}`,
        { method: "DELETE" },
      );
      toast.success("Assegnazione eliminata");
      setRicarica((n) => n + 1);
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Assegnazioni</h2>
        <Button onClick={apriNuova}>Assegna un corso</Button>
      </div>

      {formAperto && (
        <Card ref={refForm} className="scroll-mt-4">
          <CardHeader>
            <CardTitle>
              {inModifica
                ? `Modifica assegnazione di ${inModifica.dipendente}`
                : "Assegna un corso"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={salva} className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="utente_id">Dipendente</Label>
                  <SelectSemplice
                    id="utente_id"
                    opzioni={opzioniDipendenti}
                    value={form.utente_id}
                    onValueChange={(valore) =>
                      aggiornaCampo("utente_id", valore)
                    }
                    placeholder="Seleziona un dipendente"
                    required
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="corso_id">Corso</Label>
                  <SelectSemplice
                    id="corso_id"
                    opzioni={opzioniCorsiForm}
                    value={form.corso_id}
                    onValueChange={(valore) => aggiornaCampo("corso_id", valore)}
                    placeholder="Seleziona un corso attivo"
                    required
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="data_assegnazione">Data di assegnazione</Label>
                  <Input
                    id="data_assegnazione"
                    type="date"
                    value={form.data_assegnazione}
                    onChange={(e) =>
                      aggiornaCampo("data_assegnazione", e.target.value)
                    }
                    required
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="data_scadenza">Data di scadenza</Label>
                  <Input
                    id="data_scadenza"
                    type="date"
                    min={form.data_assegnazione}
                    value={form.data_scadenza}
                    onChange={(e) =>
                      aggiornaCampo("data_scadenza", e.target.value)
                    }
                    required
                  />
                </div>
              </div>
              {precedenteAperta ? (
                <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
                  {precedenteAperta.dipendente} ha già questo corso aperto
                  (scadenza {dataIt(precedenteAperta.data_scadenza)}): il
                  salvataggio verrà rifiutato.
                </p>
              ) : (
                completamenti.length > 0 && (
                  <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
                    {righePrecedenti[0].dipendente} ha già completato questo
                    corso il {dataIt(completamenti.at(-1))}
                    {completamenti.length > 1 &&
                      ` (${completamenti.length} volte in tutto)`}
                    . Puoi assegnarlo di nuovo, ad esempio per un aggiornamento.
                  </p>
                )
              )}
              {erroreForm && (
                <p className="text-sm text-destructive">{erroreForm}</p>
              )}
              <div className="flex gap-2">
                <Button type="submit" disabled={salvataggio}>
                  {salvataggio ? "Salvataggio..." : "Salva"}
                </Button>
                <Button type="button" variant="outline" onClick={chiudiForm}>
                  Annulla
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        <SelectSemplice
          className="w-52"
          opzioni={opzioniDipendenti}
          value={filtroDipendente}
          onValueChange={setFiltroDipendente}
          voceVuota="Tutti i dipendenti"
        />
        <SelectSemplice
          className="w-64"
          opzioni={opzioniCorsiFiltro}
          value={filtroCorso}
          onValueChange={setFiltroCorso}
          voceVuota="Tutti i corsi"
        />
        <SelectSemplice
          className="w-52"
          opzioni={opzioniCategorie}
          value={filtroCategoria}
          onValueChange={setFiltroCategoria}
          voceVuota="Tutte le categorie"
        />
        <SelectSemplice
          className="w-40"
          opzioni={OPZIONI_STATO}
          value={filtroStato}
          onValueChange={setFiltroStato}
          voceVuota="Tutti gli stati"
        />
        <Button
          variant="outline"
          onClick={() => {
            setFiltroDipendente(null);
            setFiltroCorso(null);
            setFiltroCategoria(null);
            setFiltroStato(null);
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
              Nessuna assegnazione trovata
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Dipendente</TableHead>
                  <TableHead>Corso</TableHead>
                  <TableHead>Assegnata il</TableHead>
                  <TableHead>Scadenza</TableHead>
                  <TableHead>Stato</TableHead>
                  <TableHead>Completata il</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assegnazioni.map((a) => {
                  const aperta = STATI_APERTI.includes(a.stato);
                  return (
                    <TableRow key={a.assegnazione_id}>
                      <TableCell className="font-medium">
                        {a.dipendente}
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        <div>{a.corso}</div>
                        <div className="text-sm text-muted-foreground">
                          {a.categoria}
                        </div>
                      </TableCell>
                      <TableCell>{dataIt(a.data_assegnazione)}</TableCell>
                      <TableCell>{dataIt(a.data_scadenza)}</TableCell>
                      <TableCell>
                        <BadgeStato stato={a.stato} />
                      </TableCell>
                      <TableCell>{dataIt(a.data_completamento)}</TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-2">
                          {aperta && (
                            <>
                              <Button
                                variant="outline"
                                size="xs"
                                onClick={() => apriModifica(a)}
                              >
                                Modifica
                              </Button>
                              <ConfermaAzione
                                etichetta="Annulla"
                                titolo={`Annullare l'assegnazione di "${a.corso}" a ${a.dipendente}?`}
                                descrizione="L'assegnazione resterà nello storico come annullata e non conterà nelle statistiche."
                                testoConferma="Annulla assegnazione"
                                onConferma={() => annulla(a)}
                              />
                            </>
                          )}
                          {a.stato === "Annullato" && (
                            <ConfermaAzione
                              etichetta="Elimina"
                              titolo={`Eliminare l'assegnazione di "${a.corso}" a ${a.dipendente}?`}
                              descrizione="L'assegnazione annullata verrà cancellata definitivamente."
                              testoConferma="Elimina"
                              onConferma={() => elimina(a)}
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
export default Assegnazioni;
