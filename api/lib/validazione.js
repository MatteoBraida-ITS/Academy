import { ErroreHttp } from "./errori.js";

function vuoto(valore) {
  return valore === undefined || valore === null || valore === "";
}

function errore(messaggio) {
  return new ErroreHttp(400, messaggio);
}

export function testo(valore, campo, { obbligatorio = true, max = 255 } = {}) {
  if (vuoto(valore)) {
    if (obbligatorio) throw errore(`${campo} è obbligatorio`);
    return null;
  }
  if (typeof valore !== "string") throw errore(`${campo} deve essere un testo`);

  const pulito = valore.trim();
  if (pulito === "") {
    if (obbligatorio) throw errore(`${campo} non può essere vuoto`);
    return null;
  }
  if (pulito.length > max) {
    throw errore(`${campo} può avere al massimo ${max} caratteri`);
  }
  return pulito;
}

export function intero(
  valore,
  campo,
  { obbligatorio = true, min = -Infinity, max = Infinity } = {},
) {
  if (vuoto(valore)) {
    if (obbligatorio) throw errore(`${campo} è obbligatorio`);
    return null;
  }
  const numero = typeof valore === "string" ? Number(valore) : valore;
  if (!Number.isInteger(numero)) {
    throw errore(`${campo} deve essere un numero intero`);
  }
  if (numero < min) throw errore(`${campo} deve essere almeno ${min}`);
  if (numero > max) throw errore(`${campo} può essere al massimo ${max}`);
  return numero;
}

export function decimale(
  valore,
  campo,
  { obbligatorio = true, min = -Infinity, max = Infinity } = {},
) {
  if (vuoto(valore)) {
    if (obbligatorio) throw errore(`${campo} è obbligatorio`);
    return null;
  }
  const numero = typeof valore === "string" ? Number(valore) : valore;
  if (typeof numero !== "number" || !Number.isFinite(numero)) {
    throw errore(`${campo} deve essere un numero`);
  }
  if (numero < min) throw errore(`${campo} deve essere almeno ${min}`);
  if (numero > max) throw errore(`${campo} può essere al massimo ${max}`);
  return numero;
}

export function booleano(valore, campo, { obbligatorio = true } = {}) {
  if (vuoto(valore)) {
    if (obbligatorio) throw errore(`${campo} è obbligatorio`);
    return null;
  }
  if (valore === true || valore === "true") return true;
  if (valore === false || valore === "false") return false;
  throw errore(`${campo} deve essere vero o falso`);
}

export function data(valore, campo, { obbligatorio = true } = {}) {
  if (vuoto(valore)) {
    if (obbligatorio) throw errore(`${campo} è obbligatoria`);
    return null;
  }
  if (typeof valore !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valore)) {
    throw errore(`${campo} deve essere nel formato AAAA-MM-GG`);
  }
  const d = new Date(`${valore}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== valore) {
    throw errore(`${campo} non è una data esistente`);
  }
  return valore;
}

export function mese(valore, campo, { obbligatorio = true } = {}) {
  if (vuoto(valore)) {
    if (obbligatorio) throw errore(`${campo} è obbligatorio`);
    return null;
  }
  if (typeof valore !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(valore)) {
    throw errore(`${campo} deve essere nel formato AAAA-MM`);
  }
  return valore;
}

export function unoDi(valore, campo, ammessi, { obbligatorio = true } = {}) {
  if (vuoto(valore)) {
    if (obbligatorio) throw errore(`${campo} è obbligatorio`);
    return null;
  }
  if (!ammessi.includes(valore)) {
    throw errore(`${campo} deve essere uno tra: ${ammessi.join(", ")}`);
  }
  return valore;
}

export function email(valore, campo = "L'email") {
  const pulita = testo(valore, campo, { max: 100 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(pulita)) {
    throw errore(`${campo} non è valida`);
  }
  return pulita.toLowerCase();
}

export function nonPrima(a, b, messaggio) {
  if (a && b && b < a) throw errore(messaggio);
}

export function idDaUrl(req) {
  return intero(req.params.id, "L'id", { min: 1 });
}
