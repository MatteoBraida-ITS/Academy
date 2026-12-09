import { RUOLI } from "./ruoli";

// Nome mostrato nell'header e nelle pagine di login e registrazione.
// Il titolo della scheda del browser sta in index.html.
export const NOME_APP = "Academy aziendale";

// Voci del menu. Senza "ruoli" la voce è visibile a tutti gli utenti collegati,
// altrimenti solo ai ruoli elencati. Aggiungi qui le nuove pagine
// (e la rotta corrispondente in App.jsx).
export const VOCI_MENU = [
  { percorso: "/home", etichetta: "Home" },
  { percorso: "/miei-corsi", etichetta: "I miei corsi", ruoli: [RUOLI.UTENTE] },
  { percorso: "/corsi", etichetta: "Corsi", ruoli: [RUOLI.ADMIN] },
  { percorso: "/assegnazioni", etichetta: "Assegnazioni", ruoli: [RUOLI.ADMIN] },
  { percorso: "/statistiche", etichetta: "Statistiche", ruoli: [RUOLI.ADMIN] },
  { percorso: "/categorie", etichetta: "Categorie", ruoli: [RUOLI.ADMIN] },
];

export function vociPerRuolo(ruolo) {
  return VOCI_MENU.filter((v) => !v.ruoli || v.ruoli.includes(ruolo));
}
