import { Link } from "react-router";
import { ArrowRight, TriangleAlert } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { dataIt } from "@/lib/formato";

export function Intestazione({ nome, children }) {
  const dataOggi = new Date().toLocaleDateString("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="text-xl font-semibold">Ciao {nome}</h2>
        <p className="text-sm text-muted-foreground first-letter:uppercase">
          {dataOggi}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function Riquadro({
  etichetta,
  valore,
  dettaglio,
  a,
  avviso = false,
  children,
}) {
  return (
    <Link to={a} className="group">
      <Card
        className={`h-full transition-colors group-hover:bg-muted/50 ${
          avviso ? "ring-amber-400 dark:ring-amber-700" : ""
        }`}
      >
        <CardContent className="flex flex-col gap-1">
          <span className="text-sm text-muted-foreground">{etichetta}</span>
          <span className="text-3xl font-semibold">{valore}</span>
          {avviso ? (
            <span className="flex items-center gap-1.5 text-sm font-medium text-amber-700 dark:text-amber-400">
              <TriangleAlert className="size-4" aria-hidden="true" />
              {dettaglio}
            </span>
          ) : (
            <span className="text-sm text-muted-foreground">{dettaglio}</span>
          )}
          {children}
        </CardContent>
      </Card>
    </Link>
  );
}

export function ListaDaSeguire({
  titolo,
  righe,
  vuota,
  a,
  principale,
  secondario,
  testoGiorni,
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{titolo}</CardTitle>
        <Link
          to={a}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          Vedi tutte <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </CardHeader>
      <CardContent>
        {righe.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            {vuota}
          </p>
        ) : (
          <ul className="flex flex-col divide-y">
            {righe.map((r) => (
              <li
                key={r.assegnazione_id}
                className="flex items-start justify-between gap-4 py-2"
              >
                <div className="min-w-0">
                  <div className="font-medium">{principale(r)}</div>
                  <div className="truncate text-sm text-muted-foreground">
                    {secondario(r)}
                  </div>
                </div>
                <div className="shrink-0 text-right text-sm">
                  <div>{testoGiorni(r)}</div>
                  <div className="text-muted-foreground">
                    {dataIt(r.data_scadenza)}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
