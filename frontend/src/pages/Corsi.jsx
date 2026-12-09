import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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

const OPZIONI_ATTIVO = [
  { value: "true", label: "Solo attivi" },
  { value: "false", label: "Solo non attivi" },
];

const FORM_VUOTO = {
  titolo: "",
  descrizione: "",
  categoria_id: null,
  durata_ore: "",
  obbligatorio: false,
  attivo: true,
};

function ore(valore) {
  return `${Number(valore).toLocaleString("it-IT")} h`;
}

function Corsi() {
  const [parametri] = useSearchParams();
  const nuovoIniziale = parametri.get("nuovo") === "1";

  const [corsi, setCorsi] = useState([]);
  const [categorie, setCategorie] = useState([]);
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  const [ricarica, setRicarica] = useState(0);

  const [ricerca, setRicerca] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState(null);
  const [filtroAttivo, setFiltroAttivo] = useState(null);

  const [formAperto, setFormAperto] = useState(nuovoIniziale);
  const [idInModifica, setIdInModifica] = useState(null);
  const [form, setForm] = useState(FORM_VUOTO);
  const [erroreForm, setErroreForm] = useState("");
  const [salvataggio, setSalvataggio] = useState(false);
  const [aperturaForm, setAperturaForm] = useState(nuovoIniziale ? 1 : 0);
  const refForm = useRef(null);
  const refTitolo = useRef(null);

  useEffect(() => {
    if (aperturaForm === 0) return;
    refForm.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    refTitolo.current?.focus({ preventScroll: true });
  }, [aperturaForm]);

  useEffect(() => {
    chiamaApi("/api/categorie")
      .then(setCategorie)
      .catch((err) => toast.error(err.message));
  }, []);

  useEffect(() => {
    let attuale = true;

    chiamaApi(
      `/api/corsi${queryString({
        q: ricerca,
        categoria: filtroCategoria,
        attivo: filtroAttivo,
      })}`,
    )
      .then((dati) => {
        if (attuale) {
          setCorsi(dati);
          setErrore("");
        }
      })
      .catch((err) => attuale && setErrore(err.message))
      .finally(() => attuale && setCaricamento(false));

    return () => {
      attuale = false;
    };
  }, [ricerca, filtroCategoria, filtroAttivo, ricarica]);

  const opzioniCategorie = categorie.map((c) => ({
    value: c.categoria_id,
    label: c.attiva ? c.nome : `${c.nome} (non attiva)`,
  }));

  function aggiornaCampo(campo, valore) {
    setForm((precedente) => ({ ...precedente, [campo]: valore }));
  }

  function apriNuovo() {
    setIdInModifica(null);
    setForm(FORM_VUOTO);
    setErroreForm("");
    setFormAperto(true);
    setAperturaForm((n) => n + 1);
  }

  function apriModifica(corso) {
    setIdInModifica(corso.corso_id);
    setForm({
      titolo: corso.titolo,
      descrizione: corso.descrizione ?? "",
      categoria_id: corso.categoria_id,
      durata_ore: String(corso.durata_ore),
      obbligatorio: corso.obbligatorio,
      attivo: corso.attivo,
    });
    setErroreForm("");
    setFormAperto(true);
    setAperturaForm((n) => n + 1);
  }

  function chiudiForm() {
    setFormAperto(false);
    setIdInModifica(null);
  }

  async function salva(e) {
    e.preventDefault();
    setErroreForm("");
    setSalvataggio(true);

    try {
      if (idInModifica) {
        await chiamaApi(`/api/corsi/${idInModifica}`, {
          method: "PUT",
          body: form,
        });
        toast.success("Corso modificato");
      } else {
        await chiamaApi("/api/corsi", { method: "POST", body: form });
        toast.success("Corso creato");
      }
      chiudiForm();
      setRicarica((n) => n + 1);
    } catch (err) {
      setErroreForm(err.message);
    } finally {
      setSalvataggio(false);
    }
  }

  async function disattiva(corso) {
    try {
      await chiamaApi(`/api/corsi/${corso.corso_id}/disattiva`, {
        method: "PUT",
      });
      toast.success(`Corso "${corso.titolo}" disattivato`);
      setRicarica((n) => n + 1);
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function elimina(corso) {
    try {
      await chiamaApi(`/api/corsi/${corso.corso_id}`, { method: "DELETE" });
      toast.success(`Corso "${corso.titolo}" eliminato`);
      setRicarica((n) => n + 1);
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Catalogo corsi</h2>
        <Button onClick={apriNuovo}>Nuovo corso</Button>
      </div>

      {formAperto && (
        <Card ref={refForm} className="scroll-mt-4">
          <CardHeader>
            <CardTitle>{idInModifica ? "Modifica corso" : "Nuovo corso"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={salva} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="titolo">Titolo</Label>
                <Input
                  id="titolo"
                  ref={refTitolo}
                  value={form.titolo}
                  onChange={(e) => aggiornaCampo("titolo", e.target.value)}
                  maxLength={150}
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="descrizione">Descrizione</Label>
                <Textarea
                  id="descrizione"
                  value={form.descrizione}
                  onChange={(e) => aggiornaCampo("descrizione", e.target.value)}
                  maxLength={1000}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="categoria">Categoria</Label>
                  <SelectSemplice
                    id="categoria"
                    opzioni={opzioniCategorie}
                    value={form.categoria_id}
                    onValueChange={(valore) =>
                      aggiornaCampo("categoria_id", valore)
                    }
                    placeholder="Seleziona una categoria"
                    required
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="durata_ore">Durata prevista (ore)</Label>
                  <Input
                    id="durata_ore"
                    type="number"
                    min="0.1"
                    max="9999.9"
                    step="0.1"
                    value={form.durata_ore}
                    onChange={(e) => aggiornaCampo("durata_ore", e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={form.obbligatorio}
                    onChange={(e) =>
                      aggiornaCampo("obbligatorio", e.target.checked)
                    }
                  />
                  Obbligatorio
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={form.attivo}
                    onChange={(e) => aggiornaCampo("attivo", e.target.checked)}
                  />
                  Attivo (assegnabile ai dipendenti)
                </label>
              </div>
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
        <Input
          className="w-56"
          placeholder="Cerca per titolo..."
          value={ricerca}
          onChange={(e) => setRicerca(e.target.value)}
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
          opzioni={OPZIONI_ATTIVO}
          value={filtroAttivo}
          onValueChange={setFiltroAttivo}
          voceVuota="Tutti gli stati"
        />
        <Button
          variant="outline"
          onClick={() => {
            setRicerca("");
            setFiltroCategoria(null);
            setFiltroAttivo(null);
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
          ) : corsi.length === 0 ? (
            <p className="text-muted-foreground py-8 text-center">
              Nessun corso trovato
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Titolo</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Durata</TableHead>
                  <TableHead>Obbligatorio</TableHead>
                  <TableHead>Stato</TableHead>
                  <TableHead className="text-right">Assegnazioni</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {corsi.map((c) => (
                  <TableRow key={c.corso_id}>
                    <TableCell className="whitespace-normal">
                      <div className="font-medium">{c.titolo}</div>
                      {c.descrizione && (
                        <div className="text-sm text-muted-foreground">
                          {c.descrizione}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>{c.categoria}</TableCell>
                    <TableCell>{ore(c.durata_ore)}</TableCell>
                    <TableCell>{c.obbligatorio ? "Sì" : "No"}</TableCell>
                    <TableCell>
                      <BadgeStato stato={c.attivo ? "Attivo" : "Non attivo"} />
                    </TableCell>
                    <TableCell className="text-right">
                      {c.numero_assegnazioni}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => apriModifica(c)}
                        >
                          Modifica
                        </Button>
                        {c.attivo && (
                          <ConfermaAzione
                            etichetta="Disattiva"
                            variant="outline"
                            titolo={`Disattivare il corso "${c.titolo}"?`}
                            descrizione="Il corso non potrà più essere assegnato. Le assegnazioni esistenti restano valide e potrai riattivarlo dalla modifica."
                            testoConferma="Disattiva"
                            onConferma={() => disattiva(c)}
                          />
                        )}
                        <ConfermaAzione
                          etichetta="Elimina"
                          titolo={`Eliminare il corso "${c.titolo}"?`}
                          descrizione="L'operazione non si può annullare."
                          testoConferma="Elimina"
                          disabled={c.numero_assegnazioni > 0}
                          onConferma={() => elimina(c)}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        I corsi con assegnazioni non si possono eliminare: disattivali per non
        proporli più.
      </p>
    </div>
  );
}
export default Corsi;
