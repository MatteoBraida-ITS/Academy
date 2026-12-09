import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

// Pulsante che apre una finestra di conferma prima di un'azione
// (eliminare, annullare, disattivare, ...).
//
//   <ConfermaAzione
//     etichetta="Elimina"
//     titolo="Eliminare il corso?"
//     descrizione="L'operazione non si può annullare."
//     onConferma={() => elimina(c.corso_id)}
//   />
function ConfermaAzione({
  etichetta,
  titolo,
  descrizione,
  onConferma,
  testoConferma = "Conferma",
  variant = "destructive",
  size = "xs",
  disabled = false,
}) {
  // Aperto/chiuso gestito qui: AlertDialogAction da solo non chiude la finestra.
  const [aperto, setAperto] = useState(false);

  return (
    <AlertDialog open={aperto} onOpenChange={setAperto}>
      <AlertDialogTrigger
        render={<Button variant={variant} size={size} disabled={disabled} />}
      >
        {etichetta}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titolo}</AlertDialogTitle>
          {descrizione && (
            <AlertDialogDescription>{descrizione}</AlertDialogDescription>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Annulla</AlertDialogCancel>
          <AlertDialogAction
            variant={variant}
            onClick={() => {
              setAperto(false);
              onConferma();
            }}
          >
            {testoConferma}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
export default ConfermaAzione;
