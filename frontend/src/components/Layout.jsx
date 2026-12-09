import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import PulsanteTema from "@/components/PulsanteTema";
import { chiamaApi } from "@/lib/api";
import { NOME_APP, vociPerRuolo } from "@/lib/config";

// Struttura comune delle pagine riservate: header con menu e, sotto, la pagina.
// Carica l'utente collegato e lo passa alle pagine con <Outlet context>:
// nelle pagine si legge con  const utente = useOutletContext();
function Layout() {
  const [utente, setUtente] = useState(null);
  const [errore, setErrore] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    // Con 401 chiamaApi cancella il token e torna al login da sola.
    chiamaApi("/api/utenti/me")
      .then(setUtente)
      .catch((err) => setErrore(err.message));
  }, []);

  function esci() {
    localStorage.removeItem("token");
    navigate("/login", { replace: true });
  }

  return (
    <div>
      <header className="flex flex-wrap justify-between items-center border-b px-4 sm:px-6 py-3 gap-2">
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-semibold">{NOME_APP}</h1>
          <nav className="flex flex-wrap gap-4">
            {utente &&
              vociPerRuolo(utente.ruolo).map((voce) => (
                <NavLink
                  key={voce.percorso}
                  to={voce.percorso}
                  className={({ isActive }) =>
                    `text-sm hover:underline underline-offset-4 ${isActive ? "font-semibold" : "text-muted-foreground"}`
                  }
                >
                  {voce.etichetta}
                </NavLink>
              ))}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          {utente && (
            <span className="text-sm text-muted-foreground hidden sm:inline">
              {utente.nome} {utente.cognome} · {utente.ruolo}
            </span>
          )}
          <PulsanteTema />
          <Button variant="outline" onClick={esci}>
            Esci
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-4 sm:p-6">
        {errore && <p className="text-sm text-destructive">{errore}</p>}
        {utente ? (
          <Outlet context={utente} />
        ) : (
          !errore && <p className="text-muted-foreground">Caricamento...</p>
        )}
      </main>
    </div>
  );
}
export default Layout;
