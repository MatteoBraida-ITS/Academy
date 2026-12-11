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

  const dati = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(dati?.errore ?? `Errore ${response.status}`);
  }
  return dati;
}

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
