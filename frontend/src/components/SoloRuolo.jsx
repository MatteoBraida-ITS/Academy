import { useOutletContext } from "react-router";

// Protegge una pagina per ruolo, lato interfaccia. Il controllo vero resta nel backend
// (soloAdmin/richiediRuolo): qui serve solo a non mostrare una pagina inutilizzabile
// a chi scrive l'URL a mano.
//
// Uso in App.jsx:
//   <Route path="/categorie" element={<SoloRuolo ruoli={[RUOLI.ADMIN]}><Categorie /></SoloRuolo>} />
function SoloRuolo({ ruoli, children }) {
  const utente = useOutletContext();

  if (!ruoli.includes(utente.ruolo)) {
    return (
      <p className="text-muted-foreground">
        Non hai i permessi per vedere questa pagina.
      </p>
    );
  }

  // Anche la pagina dentro children può leggere l'utente con useOutletContext().
  return children;
}
export default SoloRuolo;
