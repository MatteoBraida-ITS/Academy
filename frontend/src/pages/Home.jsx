import { Link, useOutletContext } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { vociPerRuolo } from "@/lib/config";
import { RUOLI } from "@/lib/ruoli";

// Dashboard: saluto e scorciatoie alle sezioni disponibili per il ruolo.
// Qui puoi aggiungere riepiloghi diversi per ruolo, ad esempio:
//   {utente.ruolo === RUOLI.UTENTE && <RiepilogoMieiCorsi />}
function Home() {
  const utente = useOutletContext();
  const sezioni = vociPerRuolo(utente.ruolo).filter((v) => v.percorso !== "/home");

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold">Ciao {utente.nome}</h2>
        <p className="text-muted-foreground text-sm">
          {utente.ruolo === RUOLI.ADMIN
            ? "Area di gestione"
            : "La tua area personale"}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sezioni.map((s) => (
          <Link key={s.percorso} to={s.percorso}>
            <Card className="h-full transition-colors hover:bg-muted/50">
              <CardHeader>
                <CardTitle>{s.etichetta}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Vai alla sezione {s.etichetta.toLowerCase()}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
export default Home;
