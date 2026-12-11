import { RUOLI } from "./ruoli";

export const NOME_APP = "Academy aziendale";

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
