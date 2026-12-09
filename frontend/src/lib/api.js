// ---------------------------------------------------------------
// Chiamate all'API
// ---------------------------------------------------------------

// fetch con il token, come in app-permessi: restituisce la response.
// Con 401 cancella il token e torna al login.
export async function fetchConToken(percorso, opzioni = {}) {
  const response = await fetch(percorso, {
    ...opzioni,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("token")}`,
      ...opzioni.headers,
    },
  });

  if (response.status === 401) {
    localStorage.removeItem("token");
    window.location.replace("/login");
  }

  return response;
}

// Versione compatta: restituisce direttamente i dati JSON, oppure LANCIA un
// Error con il messaggio dell'API ("errore"). Si usa con try/catch:
//
//   try {
//     const corsi = await chiamaApi("/api/corsi");
//     const nuovo = await chiamaApi("/api/corsi", { method: "POST", body: dati });
//   } catch (err) {
//     setErrore(err.message);   // oppure toast.error(err.message)
//   }
//
// body è un oggetto normale: lo trasforma in JSON chiamaApi.
export async function chiamaApi(percorso, { body, ...opzioni } = {}) {
  let response;
  try {
    response = await fetchConToken(percorso, {
      ...opzioni,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Server non raggiungibile");
  }

  // Alcune risposte (204, errori del proxy) non hanno un corpo JSON.
  const dati = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(dati?.errore ?? `Errore ${response.status}`);
  }
  return dati;
}

// Costruisce "?a=1&b=2" ignorando i filtri vuoti (null, undefined, "").
//   queryString({ stato: "Completato", categoria: null }) → "?stato=Completato"
export function queryString(filtri) {
  const parametri = new URLSearchParams();
  for (const [chiave, valore] of Object.entries(filtri)) {
    if (valore !== null && valore !== undefined && valore !== "") {
      parametri.append(chiave, valore);
    }
  }
  const testo = parametri.toString();
  return testo ? `?${testo}` : "";
}
