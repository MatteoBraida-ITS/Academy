// ---------------------------------------------------------------
// ESEMPIO COMPLETO DI PAGINA CRUD: categorie
// ---------------------------------------------------------------
// Da copiare per le altre risorse. Contiene:
//   - caricamento della lista con filtri (ricerca + select)
//   - stati di caricamento, errore ed elenco vuoto
//   - form unico per creare e modificare
//   - eliminazione con finestra di conferma
//   - messaggi di conferma ed errore con i toast

import { useEffect, useState } from "react";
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

const OPZIONI_ATTIVA = [
  { value: "true", label: "Solo attive" },
  { value: "false", label: "Solo non attive" },
];

const FORM_VUOTO = { nome: "", descrizione: "", attiva: true };

function Categorie() {
  // Lista e stato della pagina
  const [categorie, setCategorie] = useState([]);
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  const [ricarica, setRicarica] = useState(0); // +1 per ricaricare la lista

  // Filtri
  const [ricerca, setRicerca] = useState("");
  const [filtroAttiva, setFiltroAttiva] = useState(null);

  // Form: formAperto mostra la card, idInModifica = null significa "nuova"
  const [formAperto, setFormAperto] = useState(false);
  const [idInModifica, setIdInModifica] = useState(null);
  const [form, setForm] = useState(FORM_VUOTO);
  const [erroreForm, setErroreForm] = useState("");
  const [salvataggio, setSalvataggio] = useState(false);

  // Carica la lista quando cambiano i filtri o dopo un salvataggio.
  useEffect(() => {
    // "attuale" evita che una risposta vecchia (es. mentre si digita)
    // sovrascriva quella più recente.
    let attuale = true;

    chiamaApi(`/api/categorie${queryString({ q: ricerca, attiva: filtroAttiva })}`)
      .then((dati) => {
        if (attuale) {
          setCategorie(dati);
          setErrore("");
        }
      })
      .catch((err) => attuale && setErrore(err.message))
      .finally(() => attuale && setCaricamento(false));

    return () => {
      attuale = false;
    };
  }, [ricerca, filtroAttiva, ricarica]);

  // Aggiorna un campo del form: aggiornaCampo("nome", e.target.value)
  function aggiornaCampo(campo, valore) {
    setForm((precedente) => ({ ...precedente, [campo]: valore }));
  }

  function apriNuova() {
    setIdInModifica(null);
    setForm(FORM_VUOTO);
    setErroreForm("");
    setFormAperto(true);
  }

  function apriModifica(categoria) {
    setIdInModifica(categoria.categoria_id);
    setForm({
      nome: categoria.nome,
      descrizione: categoria.descrizione ?? "",
      attiva: categoria.attiva,
    });
    setErroreForm("");
    setFormAperto(true);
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
        await chiamaApi(`/api/categorie/${idInModifica}`, {
          method: "PUT",
          body: form,
        });
        toast.success("Categoria modificata");
      } else {
        await chiamaApi("/api/categorie", { method: "POST", body: form });
        toast.success("Categoria creata");
      }
      chiudiForm();
      setRicarica((n) => n + 1);
    } catch (err) {
      setErroreForm(err.message);
    } finally {
      setSalvataggio(false);
    }
  }

  async function elimina(id) {
    try {
      await chiamaApi(`/api/categorie/${id}`, { method: "DELETE" });
      toast.success("Categoria eliminata");
      setRicarica((n) => n + 1);
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Categorie</h2>
        <Button onClick={apriNuova}>Nuova categoria</Button>
      </div>

      {formAperto && (
        <Card>
          <CardHeader>
            <CardTitle>
              {idInModifica ? "Modifica categoria" : "Nuova categoria"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={salva} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="nome">Nome</Label>
                <Input
                  id="nome"
                  value={form.nome}
                  onChange={(e) => aggiornaCampo("nome", e.target.value)}
                  maxLength={100}
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="descrizione">Descrizione</Label>
                <Textarea
                  id="descrizione"
                  value={form.descrizione}
                  onChange={(e) => aggiornaCampo("descrizione", e.target.value)}
                  maxLength={500}
                />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={form.attiva}
                  onChange={(e) => aggiornaCampo("attiva", e.target.checked)}
                />
                Attiva
              </label>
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

      {/* Filtri */}
      <div className="flex flex-wrap gap-2">
        <Input
          className="w-56"
          placeholder="Cerca per nome..."
          value={ricerca}
          onChange={(e) => setRicerca(e.target.value)}
        />
        <SelectSemplice
          className="w-48"
          opzioni={OPZIONI_ATTIVA}
          value={filtroAttiva}
          onValueChange={setFiltroAttiva}
          placeholder="Tutte"
        />
        <Button
          variant="outline"
          onClick={() => {
            setRicerca("");
            setFiltroAttiva(null);
          }}
        >
          Azzera filtri
        </Button>
      </div>

      {/* Lista */}
      <Card>
        <CardContent>
          {errore ? (
            <p className="text-sm text-destructive py-4">{errore}</p>
          ) : caricamento ? (
            <p className="text-muted-foreground py-8 text-center">
              Caricamento...
            </p>
          ) : categorie.length === 0 ? (
            <p className="text-muted-foreground py-8 text-center">
              Nessuna categoria trovata
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Descrizione</TableHead>
                  <TableHead>Stato</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categorie.map((c) => (
                  <TableRow key={c.categoria_id}>
                    <TableCell className="font-medium">{c.nome}</TableCell>
                    <TableCell className="whitespace-normal text-muted-foreground">
                      {c.descrizione ?? "—"}
                    </TableCell>
                    <TableCell>
                      <BadgeStato stato={c.attiva ? "Attivo" : "Non attivo"} />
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
                        <ConfermaAzione
                          etichetta="Elimina"
                          titolo={`Eliminare la categoria "${c.nome}"?`}
                          descrizione="L'operazione non si può annullare. Se la categoria è già usata, l'eliminazione verrà rifiutata."
                          onConferma={() => elimina(c.categoria_id)}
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
    </div>
  );
}
export default Categorie;
