import { Navigate, Routes, Route } from "react-router";
import Login from "@/pages/Login";
import Registrazione from "@/pages/Registrazione";
import Home from "@/pages/Home";
import Categorie from "@/pages/Categorie";
import Corsi from "@/pages/Corsi";
import Assegnazioni from "@/pages/Assegnazioni";
import Statistiche from "@/pages/Statistiche";
import MieiCorsi from "@/pages/MieiCorsi";
import RottaProtetta from "@/components/RottaProtetta";
import SoloRuolo from "@/components/SoloRuolo";
import Layout from "@/components/Layout";
import { RUOLI } from "@/lib/ruoli";

// Elenco delle pagine. Per una nuova pagina:
//   1. crea il file in src/pages/
//   2. aggiungi la <Route> qui (dentro il Layout se è riservata)
//   3. aggiungi la voce del menu in src/lib/config.js
function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/registrazione" element={<Registrazione />} />

      {/* Pagine riservate: servono il login e il Layout con il menu */}
      <Route
        element={
          <RottaProtetta>
            <Layout />
          </RottaProtetta>
        }
      >
        <Route path="/home" element={<Home />} />
        <Route
          path="/categorie"
          element={
            <SoloRuolo ruoli={[RUOLI.ADMIN]}>
              <Categorie />
            </SoloRuolo>
          }
        />
        <Route
          path="/corsi"
          element={
            <SoloRuolo ruoli={[RUOLI.ADMIN]}>
              <Corsi />
            </SoloRuolo>
          }
        />
        <Route
          path="/assegnazioni"
          element={
            <SoloRuolo ruoli={[RUOLI.ADMIN]}>
              <Assegnazioni />
            </SoloRuolo>
          }
        />
        <Route
          path="/statistiche"
          element={
            <SoloRuolo ruoli={[RUOLI.ADMIN]}>
              <Statistiche />
            </SoloRuolo>
          }
        />
        <Route
          path="/miei-corsi"
          element={
            <SoloRuolo ruoli={[RUOLI.UTENTE]}>
              <MieiCorsi />
            </SoloRuolo>
          }
        />
      </Route>

      {/* Qualsiasi altro indirizzo */}
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  );
}

export default App;
