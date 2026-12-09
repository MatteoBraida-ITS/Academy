import { Badge } from "@/components/ui/badge";

// Colori per ogni stato. Aggiungi qui gli stati della traccia
// (le chiavi devono coincidere con i valori restituiti dall'API).
const COLORI = {
  // Esempi generici
  Attivo: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  "Non attivo": "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  // Possibili stati di una assegnazione
  Assegnato: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  Completato: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  Scaduto: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  Annullato: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
};

function BadgeStato({ stato }) {
  return (
    <Badge className={COLORI[stato] ?? "bg-muted text-foreground"}>
      {stato}
    </Badge>
  );
}
export default BadgeStato;
