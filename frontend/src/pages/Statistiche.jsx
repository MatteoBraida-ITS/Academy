import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import SelectSemplice from "@/components/SelectSemplice";
import { chiamaApi, queryString } from "@/lib/api";
import { meseIt, percentuale } from "@/lib/formato";
import { RUOLI } from "@/lib/ruoli";

function ultimiMesi(quanti) {
  const oggi = new Date();
  return Array.from({ length: quanti }, (_, i) => {
    const d = new Date(oggi.getFullYear(), oggi.getMonth() - i, 1);
    const valore = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    return { value: valore, label: meseIt(valore) };
  });
}

const OPZIONI_MESI = ultimiMesi(12);

function percentualeDi(completati, assegnati) {
  return assegnati === 0
    ? 0
    : Math.round((10000 * completati) / assegnati) / 100;
}

function BarraPercentuale({ valore }) {
  return (
    <div className="flex items-center justify-end gap-2">
      <span className="w-16 text-right tabular-nums">
        {percentuale(valore)}
      </span>
      <div
        className="h-2 w-24 overflow-hidden rounded-full bg-primary/15"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={valore}
        aria-label="Percentuale di completamento"
      >
        <div
          className="h-full rounded-full bg-primary"
          style={{ width: `${valore}%` }}
        />
      </div>
    </div>
  );
}

function Statistiche() {
  const [righe, setRighe] = useState([]);
  const [categorie, setCategorie] = useState([]);
  const [dipendenti, setDipendenti] = useState([]);
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");

  const [meseDa, setMeseDa] = useState(null);
  const [meseA, setMeseA] = useState(null);
  const [filtroCategoria, setFiltroCategoria] = useState(null);
  const [filtroDipendente, setFiltroDipendente] = useState(null);

  useEffect(() => {
    Promise.all([
      chiamaApi("/api/categorie"),
      chiamaApi(`/api/utenti${queryString({ ruolo: RUOLI.UTENTE })}`),
    ])
      .then(([datiCategorie, datiDipendenti]) => {
        setCategorie(datiCategorie);
        setDipendenti(datiDipendenti);
      })
      .catch((err) => toast.error(err.message));
  }, []);

  useEffect(() => {
    let attuale = true;

    chiamaApi(
      `/api/statistiche/academy${queryString({
        mese_da: meseDa,
        mese_a: meseA,
        categoria: filtroCategoria,
        dipendente: filtroDipendente,
      })}`,
    )
      .then((dati) => {
        if (attuale) {
          setRighe(dati);
          setErrore("");
        }
      })
      .catch((err) => attuale && setErrore(err.message))
      .finally(() => attuale && setCaricamento(false));

    return () => {
      attuale = false;
    };
  }, [meseDa, meseA, filtroCategoria, filtroDipendente]);

  const opzioniCategorie = categorie.map((c) => ({
    value: c.categoria_id,
    label: c.nome,
  }));

  const opzioniDipendenti = dipendenti.map((u) => ({
    value: u.id,
    label: `${u.cognome} ${u.nome}`,
  }));

  const totaleAssegnati = righe.reduce((s, r) => s + r.numeroAssegnazioni, 0);
  const totaleCompletati = righe.reduce(
    (s, r) => s + r.numeroCompletamenti,
    0,
  );

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold">Statistiche</h2>
        <p className="text-sm text-muted-foreground">
          Corsi assegnati e completati per mese e categoria. Il mese è quello di
          assegnazione; le assegnazioni annullate non sono conteggiate.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <SelectSemplice
          className="w-44"
          opzioni={OPZIONI_MESI}
          value={meseDa}
          onValueChange={setMeseDa}
          voceVuota="Dall'inizio"
        />
        <SelectSemplice
          className="w-44"
          opzioni={OPZIONI_MESI}
          value={meseA}
          onValueChange={setMeseA}
          voceVuota="Fino a oggi"
        />
        <SelectSemplice
          className="w-52"
          opzioni={opzioniCategorie}
          value={filtroCategoria}
          onValueChange={setFiltroCategoria}
          voceVuota="Tutte le categorie"
        />
        <SelectSemplice
          className="w-52"
          opzioni={opzioniDipendenti}
          value={filtroDipendente}
          onValueChange={setFiltroDipendente}
          voceVuota="Tutti i dipendenti"
        />
        <Button
          variant="outline"
          onClick={() => {
            setMeseDa(null);
            setMeseA(null);
            setFiltroCategoria(null);
            setFiltroDipendente(null);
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
          ) : righe.length === 0 ? (
            <p className="text-muted-foreground py-8 text-center">
              Nessun dato per i filtri scelti
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mese</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead className="text-right">Assegnati</TableHead>
                  <TableHead className="text-right">Completati</TableHead>
                  <TableHead className="text-right">
                    % completamento
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {righe.map((r) => (
                  <TableRow key={`${r.mese}-${r.categoria}`}>
                    <TableCell className="capitalize">
                      {meseIt(r.mese)}
                    </TableCell>
                    <TableCell>{r.categoria}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {r.numeroAssegnazioni}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {r.numeroCompletamenti}
                    </TableCell>
                    <TableCell>
                      <BarraPercentuale valore={r.percentualeCompletamento} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow className="font-semibold">
                  <TableCell colSpan={2}>Totale</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {totaleAssegnati}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {totaleCompletati}
                  </TableCell>
                  <TableCell>
                    <BarraPercentuale
                      valore={percentualeDi(totaleCompletati, totaleAssegnati)}
                    />
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
export default Statistiche;
