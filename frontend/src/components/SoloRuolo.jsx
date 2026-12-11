import { useOutletContext } from "react-router";

function SoloRuolo({ ruoli, children }) {
  const utente = useOutletContext();

  if (!ruoli.includes(utente.ruolo)) {
    return (
      <p className="text-muted-foreground">
        Non hai i permessi per vedere questa pagina.
      </p>
    );
  }

  return children;
}
export default SoloRuolo;
