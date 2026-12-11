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
