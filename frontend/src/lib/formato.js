// Formattazione per l'interfaccia.

// "2026-05-03" → "03/05/2026". Lavora sulla stringa: niente new Date(),
// che con i fusi orari può spostare il giorno.
export function dataIt(valore) {
  if (!valore) return "—";
  return valore.slice(0, 10).split("-").reverse().join("/");
}

// TIMESTAMPTZ (es. "2026-11-02T16:45:00.000Z") → "02/11/2026" nell'ora locale.
export function dataOraIt(valore) {
  if (!valore) return "—";
  return new Date(valore).toLocaleDateString("it-IT");
}

// "2026-05" → "maggio 2026"
export function meseIt(valore) {
  if (!valore) return "—";
  const [anno, mese] = valore.split("-").map(Number);
  return new Date(anno, mese - 1, 1).toLocaleDateString("it-IT", {
    month: "long",
    year: "numeric",
  });
}

// 66.666 → "66,67%"
export function percentuale(valore) {
  if (valore === null || valore === undefined) return "—";
  return `${Number(valore).toLocaleString("it-IT", { maximumFractionDigits: 2 })}%`;
}

// Data di oggi in formato "AAAA-MM-GG" (valore di default per <input type="date">).
export function oggi() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const gg = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${gg}`;
}

export function giorniTra(da, a) {
  return Math.round((Date.parse(a) - Date.parse(da)) / 86400000);
}

export function giorni(n) {
  return n === 1 ? "1 giorno" : `${n} giorni`;
}

export function scadenzaRelativa(dataScadenza) {
  const n = giorniTra(oggi(), dataScadenza);
  if (n < 0) return `scaduto da ${giorni(-n)}`;
  if (n === 0) return "scade oggi";
  return `scade tra ${giorni(n)}`;
}
